import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/* HTML labels pinned to points in a 3D scene.

   drei's <Html> mounts a separate React root inside the canvas wrapper and
   unmounts it during render when the scene goes away, which React 19 reports
   ("synchronously unmount a root", then a removeChild error). Here the label
   content is rendered by the page's own React tree, in an overlay above the
   canvas; inside the canvas only an empty group remains, which projects its
   world position to screen each frame and moves the overlay element. */

type Entry = { id: number; node: ReactNode; center: boolean; className?: string; style?: CSSProperties }

export type LabelStore = ReturnType<typeof createLabelStore>

export function createLabelStore() {
  let entries = new Map<number, Entry>()
  let snapshot: Entry[] = []
  const els = new Map<number, HTMLDivElement>()
  const listeners = new Set<() => void>()
  const emit = () => {
    snapshot = [...entries.values()]
    listeners.forEach((l) => l())
  }
  return {
    els,
    set(e: Entry) {
      entries = new Map(entries).set(e.id, e)
      emit()
    },
    remove(id: number) {
      if (!entries.has(id)) return
      entries = new Map(entries)
      entries.delete(id)
      emit()
    },
    subscribe(l: () => void) {
      listeners.add(l)
      return () => { listeners.delete(l) }
    },
    get: () => snapshot,
  }
}

export const LabelCtx = createContext<LabelStore | null>(null)

/** Create a store for one canvas. Render <LabelLayer> next to the canvas and wrap the scene in <LabelCtx.Provider>. */
export function useLabelStore() {
  const [store] = useState(createLabelStore)
  return store
}

/** The overlay that shows the labels. Place it in the same positioned box as the canvas. */
export function LabelLayer({ store, className = 'z-[5]' }: { store: LabelStore; className?: string }) {
  const entries = useSyncExternalStore(store.subscribe, store.get, store.get)
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {entries.map((e) => (
        <div
          key={e.id}
          ref={(el) => {
            if (el) store.els.set(e.id, el)
            else store.els.delete(e.id)
          }}
          className={`absolute left-0 top-0 ${e.className ?? ''}`}
          style={{ ...e.style, visibility: 'hidden', willChange: 'transform' }}
        >
          {e.node}
        </div>
      ))}
    </div>
  )
}

let seq = 0

/** Drop-in replacement for the subset of drei <Html> this site uses. */
export function Label({
  position = [0, 0, 0],
  center = false,
  className,
  style,
  children,
}: {
  position?: [number, number, number] | THREE.Vector3
  center?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  const store = useContext(LabelCtx)
  const id = useMemo(() => ++seq, [])
  const g = useRef<THREE.Group>(null)
  const v = useMemo(() => new THREE.Vector3(), [])

  useLayoutEffect(() => {
    store?.set({ id, node: children, center, className, style })
  })
  useEffect(() => () => store?.remove(id), [store, id])

  useFrame(({ camera, size }) => {
    const el = store?.els.get(id)
    if (!el || !g.current) return
    g.current.getWorldPosition(v).project(camera)
    const off = v.z < -1 || v.z > 1
    el.style.visibility = off ? 'hidden' : 'visible'
    if (off) return
    const x = ((v.x + 1) / 2) * size.width
    const y = ((1 - v.y) / 2) * size.height
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)${center ? ' translate(-50%, -50%)' : ''}`
  })

  const pos = position instanceof THREE.Vector3 ? position.toArray() : position
  return <group ref={g} position={pos as [number, number, number]} />
}
