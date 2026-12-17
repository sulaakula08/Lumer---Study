import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Label, LabelCtx, LabelLayer, useLabelStore } from './Label3D'
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import * as THREE from 'three'
import { actions } from '../lib/progress'

/* ------------------------------------------------------------------
   Scene3D: a shared 3D viewport. Every model gets:
   orbit / zoom / pan, reset view, arrow-key rotation, fullscreen,
   labels on/off, quiz mode (click the named part), info cards anchored
   to parts in 3D, and an optional guided camera tour.
------------------------------------------------------------------- */

export interface PartInfo {
  id: string
  name: string
  info: string
}

export interface TourStop {
  pos: [number, number, number]
  target?: [number, number, number]
  caption: string
}

interface Ctx {
  hovered: string | null
  selected: string | null
  labels: boolean
  quiz: boolean
  setHovered: (id: string | null) => void
  click: (id: string) => void
  parts: Record<string, PartInfo>
  flash: { id: string; ok: boolean } | null
}

const PartsCtx = createContext<Ctx | null>(null)
const PartIdCtx = createContext<string | null>(null)

export function webglOK() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/** Wrap meshes that form one clickable part. */
export function Part({
  id,
  anchor = [0, 0, 0],
  children,
  position,
  rotation,
  scale,
}: {
  id: string
  anchor?: [number, number, number]
  children: ReactNode
  position?: [number, number, number] | THREE.Vector3
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
}) {
  const ctx = useContext(PartsCtx)
  const info = ctx?.parts[id]
  const showLabel = !!ctx && !ctx.quiz && (ctx.labels || ctx.selected === id || ctx.hovered === id)
  const selected = ctx?.selected === id && !ctx.quiz
  return (
    <PartIdCtx.Provider value={id}>
      <group
        position={position as never}
        rotation={rotation}
        scale={scale as never}
        onPointerOver={(e) => {
          e.stopPropagation()
          ctx?.setHovered(id)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          ctx?.setHovered(null)
          document.body.style.cursor = ''
        }}
        onClick={(e) => {
          e.stopPropagation()
          ctx?.click(id)
        }}
      >
        {children}
        {info && showLabel && (
          <Label position={anchor} center style={{ pointerEvents: 'none' }}>
            <div
              className={`whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-semibold shadow-lg backdrop-blur ${
                selected ? 'border-[var(--accent)] bg-[color-mix(in_oklab,var(--c-panel)_92%,transparent)]' : 'border-line bg-[color-mix(in_oklab,var(--c-panel)_80%,transparent)]'
              }`}
              style={{ transform: 'translateY(-14px)' }}
            >
              {info.name}
              {selected && <div className="mt-1 max-w-[240px] whitespace-normal text-[11px] font-normal leading-snug text-muted">{info.info}</div>}
            </div>
          </Label>
        )}
      </group>
    </PartIdCtx.Provider>
  )
}

/** Material that glows when its part is hovered or selected. */
export function PartMaterial({
  color,
  emissive,
  ...rest
}: { color: THREE.ColorRepresentation; emissive?: THREE.ColorRepresentation } & Partial<THREE.MeshPhysicalMaterialParameters>) {
  const ctx = useContext(PartsCtx)
  const id = useContext(PartIdCtx)
  const flash = ctx?.flash?.id === id ? ctx?.flash : null
  const lit = !!id && !!ctx && (ctx.hovered === id || (!ctx.quiz && ctx.selected === id))
  const em = flash ? (flash.ok ? '#22c55e' : '#ef4444') : lit ? (emissive ?? color) : '#000000'
  return <meshPhysicalMaterial color={color} emissive={em} emissiveIntensity={flash ? 0.8 : lit ? 0.35 : 0} roughness={0.45} clearcoat={0.3} {...rest} />
}

function CameraRig({
  tour,
  step,
  resetKey,
  home,
  controls,
  keyRot,
}: {
  tour?: TourStop[]
  step: number | null
  resetKey: number
  home: [number, number, number]
  controls: React.RefObject<any>
  keyRot: React.RefObject<{ az: number; pol: number }>
}) {
  const { camera } = useThree()
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)

  useEffect(() => {
    if (step !== null && tour?.[step]) {
      goal.current = { pos: new THREE.Vector3(...tour[step].pos), target: new THREE.Vector3(...(tour[step].target ?? [0, 0, 0])) }
    }
  }, [step, tour])

  useEffect(() => {
    if (resetKey > 0) goal.current = { pos: new THREE.Vector3(...home), target: new THREE.Vector3(0, 0, 0) }
  }, [resetKey, home])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    const k = keyRot.current
    if (k && (k.az || k.pol)) {
      c.setAzimuthalAngle(c.getAzimuthalAngle() + k.az * dt * 1.6)
      c.setPolarAngle(Math.min(Math.PI - 0.05, Math.max(0.05, c.getPolarAngle() + k.pol * dt * 1.2)))
    }
    if (goal.current) {
      const t = 1 - Math.pow(0.002, dt)
      camera.position.lerp(goal.current.pos, t)
      c.target.lerp(goal.current.target, t)
      c.update()
      if (camera.position.distanceTo(goal.current.pos) < 0.02) goal.current = null
    }
  })
  return null
}

export function Scene3D({
  children,
  camera = [0, 2, 8],
  fov = 45,
  parts = [],
  tour,
  overlay,
  bottom,
  height = 460,
  autoRotate = false,
  shadows = true,
  env = true,
  quizKey,
  fallback,
  accent,
  target = [0, 0, 0],
}: {
  children: ReactNode
  camera?: [number, number, number]
  fov?: number
  parts?: PartInfo[]
  tour?: TourStop[]
  overlay?: ReactNode
  bottom?: ReactNode
  height?: number | string
  autoRotate?: boolean
  shadows?: boolean
  env?: boolean
  quizKey?: string
  fallback?: ReactNode
  accent?: string
  target?: [number, number, number]
}) {
  const [ok] = useState(webglOK)
  const [hovered, setHovered] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [labels, setLabels] = useState(false)
  const [quiz, setQuiz] = useState(false)
  const [qTarget, setQTarget] = useState<string | null>(null)
  const [qScore, setQScore] = useState({ right: 0, total: 0 })
  const [flash, setFlash] = useState<{ id: string; ok: boolean } | null>(null)
  const [tourStep, setTourStep] = useState<number | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const [full, setFull] = useState(false)
  const controls = useRef<any>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const keyRot = useRef({ az: 0, pol: 0 })
  const labelStore = useLabelStore()

  const partMap = useMemo(() => Object.fromEntries(parts.map((p) => [p.id, p])), [parts])

  const nextTarget = useCallback(
    (exclude?: string) => {
      const pool = parts.filter((p) => p.id !== exclude)
      return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null
    },
    [parts],
  )

  const click = useCallback(
    (id: string) => {
      if (quiz) {
        if (!qTarget) return
        const right = id === qTarget
        setFlash({ id, ok: right })
        setTimeout(() => setFlash(null), 600)
        setQScore((s) => ({ right: s.right + (right ? 1 : 0), total: s.total + 1 }))
        if (right) {
          actions.addXp(5)
          setTimeout(() => setQTarget(nextTarget(id)), 450)
        }
      } else {
        setSelected((s) => (s === id ? null : id))
      }
    },
    [quiz, qTarget, nextTarget],
  )

  useEffect(() => {
    if (quiz && qScore.total >= 8 && quizKey) actions.setScore(`quiz3d:${quizKey}`, qScore.right / qScore.total)
  }, [quiz, qScore, quizKey])

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === wrap.current)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const startQuiz = () => {
    setQuiz(true)
    setSelected(null)
    setQScore({ right: 0, total: 0 })
    setQTarget(nextTarget())
  }

  const onKey = (e: React.KeyboardEvent, down: boolean) => {
    const map: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const v = map[e.key]
    if (!v) return
    e.preventDefault()
    if (down) {
      if (v[0]) keyRot.current.az = v[0]
      if (v[1]) keyRot.current.pol = v[1]
    } else {
      if (v[0]) keyRot.current.az = 0
      if (v[1]) keyRot.current.pol = 0
    }
  }

  const ctx: Ctx = { hovered, selected, labels, quiz, setHovered, click, parts: partMap, flash }

  if (!ok)
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-line bg-panel p-6 text-center" style={{ minHeight: 260 }}>
        
        <div className="font-semibold">Ваш браузер не поддерживает WebGL</div>
        <div className="max-w-md text-sm text-muted">3D-модель недоступна. Ниже — упрощённое описание того, что она показывает.</div>
        {fallback}
        {parts.length > 0 && (
          <ul className="mt-2 grid w-full max-w-lg gap-2 text-left text-sm sm:grid-cols-2">
            {parts.map((p) => (
              <li key={p.id} className="rounded-lg border border-line bg-panel-2 p-2">
                <b>{p.name}</b>
                <div className="text-muted">{p.info}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    )

  return (
    <div
      ref={wrap}
      className="relative overflow-hidden rounded-md border border-line bg-panel-2"
      style={{ height: full ? '100vh' : height, ['--accent' as string]: accent }}
      tabIndex={0}
      aria-label="3D-модель. Стрелки — вращение, колесо — масштаб."
      onKeyDown={(e) => onKey(e, true)}
      onKeyUp={(e) => onKey(e, false)}
    >
      <PartsCtx.Provider value={ctx}>
        <Canvas
          dpr={[1, Math.min(2, window.devicePixelRatio || 1)]}
          camera={{ position: camera, fov }}
          shadows={shadows}
          gl={{ antialias: true }}
          onCreated={({ gl }) => { gl.localClippingEnabled = true }}
          onPointerMissed={() => !quiz && setSelected(null)}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[5, 8, 5]} intensity={1.3} castShadow={shadows} shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-6, -2, -4]} intensity={0.35} color="#8fb8ff" />
          <Suspense fallback={null}>
            {env && (
              // studio lighting built locally: no HDR download, works offline
              <Environment resolution={128} environmentIntensity={0.5}>
                <Lightformer form="rect" intensity={2.2} position={[0, 5, -4]} scale={[10, 4, 1]} />
                <Lightformer form="rect" intensity={1.2} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
                <Lightformer form="rect" intensity={0.8} color="#bcd4ff" position={[6, 0, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
                <Lightformer form="ring" intensity={1.5} position={[2, 4, 6]} scale={2} />
              </Environment>
            )}
            {/* re-provide context inside the R3F reconciler */}
            <LabelCtx.Provider value={labelStore}>
              <PartsCtx.Provider value={ctx}>{children}</PartsCtx.Provider>
            </LabelCtx.Provider>
            {shadows && <ContactShadows position={[0, -2.6, 0]} opacity={0.35} scale={14} blur={2.4} far={5} />}
          </Suspense>
          <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} autoRotate={autoRotate && tourStep === null} autoRotateSpeed={0.6} target={target} />
          <CameraRig tour={tour} step={tourStep} resetKey={resetKey} home={camera} controls={controls} keyRot={keyRot} />
        </Canvas>
        {/* label content is rendered here, by the page's React tree, so parts' contexts apply */}
        <LabelLayer store={labelStore} />
      </PartsCtx.Provider>

      {/* toolbar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
        <div className="pointer-events-auto flex flex-wrap gap-1.5">
          <button className="btn btn-sm" onClick={() => { setTourStep(null); setResetKey((k) => k + 1) }} title="Сбросить вид">Сбросить вид</button>
          {parts.length > 0 && (
            <>
              <button className={`btn btn-sm ${labels && !quiz ? 'btn-on' : ''}`} onClick={() => { setQuiz(false); setLabels((l) => !l) }}>Подписи</button>
              <button className={`btn btn-sm ${quiz ? 'btn-on' : ''}`} onClick={() => (quiz ? setQuiz(false) : startQuiz())}>Викторина</button>
            </>
          )}
          {tour && tour.length > 0 && (
            <button className={`btn btn-sm ${tourStep !== null ? 'btn-on' : ''}`} onClick={() => setTourStep(tourStep === null ? 0 : null)}>
              Экскурсия
            </button>
          )}
        </div>
        <div className="pointer-events-auto flex gap-1.5">
          <button
            className="btn btn-sm"
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen?.())}
            title="Во весь экран"
          >
            {full ? '⤡' : '⤢'}
          </button>
        </div>
      </div>

      {overlay && <div className="pointer-events-none absolute left-3 top-14 max-w-[min(320px,70%)] [&>*]:pointer-events-auto">{overlay}</div>}

      {quiz && qTarget && (
        <div className="absolute inset-x-0 top-14 flex justify-center px-3">
          <div className="pop rounded border border-[var(--accent)] bg-panel/95 px-4 py-2 text-center shadow-xl backdrop-blur">
            <div className="text-[11px] uppercase tracking-wider text-muted">Нажмите на</div>
            <div className="text-lg font-bold">{partMap[qTarget]?.name}</div>
            <div className="text-xs text-muted">
              Верно: {qScore.right} из {qScore.total}
            </div>
          </div>
        </div>
      )}

      {tourStep !== null && tour && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center px-3">
          <div className="pop flex max-w-xl items-center gap-3 rounded border border-line bg-panel/95 px-4 py-2.5 shadow-xl backdrop-blur">
            <span className="chip">{tourStep + 1}/{tour.length}</span>
            <span className="text-sm">{tour[tourStep].caption}</span>
            <div className="flex gap-1">
              <button className="btn btn-sm" disabled={tourStep === 0} onClick={() => setTourStep(tourStep - 1)}>←</button>
              {tourStep < tour.length - 1 ? (
                <button className="btn btn-sm btn-primary" onClick={() => setTourStep(tourStep + 1)}>→</button>
              ) : (
                <button className="btn btn-sm btn-primary" onClick={() => setTourStep(null)}>Готово</button>
              )}
            </div>
          </div>
        </div>
      )}

      {bottom && tourStep === null && <div className="absolute inset-x-0 bottom-0 p-3">{bottom}</div>}

      <div className="pointer-events-none absolute bottom-2 right-3 hidden text-[10px] text-muted sm:block">
        {tourStep === null && !bottom && 'Тяни — вращать · колесо — масштаб · ПКМ — сдвиг · ← → ↑ ↓'}
      </div>
    </div>
  )
}

/** Small helper: a cylinder between two points. */
export function Stick({
  a,
  b,
  r = 0.06,
  color = '#cbd5e1',
  opacity = 1,
}: {
  a: THREE.Vector3 | [number, number, number]
  b: THREE.Vector3 | [number, number, number]
  r?: number
  color?: THREE.ColorRepresentation
  opacity?: number
}) {
  const { pos, quat, len } = useMemo(() => {
    const A = a instanceof THREE.Vector3 ? a : new THREE.Vector3(...a)
    const B = b instanceof THREE.Vector3 ? b : new THREE.Vector3(...b)
    const dir = new THREE.Vector3().subVectors(B, A)
    const len = dir.length()
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
    return { pos: A.clone().add(B).multiplyScalar(0.5), quat, len }
  }, [a, b])
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 16]} />
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.1} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  )
}

/** Arrow from origin along a vector. */
export function Arrow3({
  from,
  vec,
  color = '#fff',
  r = 0.035,
}: {
  from: THREE.Vector3 | [number, number, number]
  vec: THREE.Vector3 | [number, number, number]
  color?: THREE.ColorRepresentation
  r?: number
}) {
  const { pos, quat, len } = useMemo(() => {
    const A = from instanceof THREE.Vector3 ? from : new THREE.Vector3(...from)
    const V = vec instanceof THREE.Vector3 ? vec : new THREE.Vector3(...vec)
    const len = V.length()
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V.clone().normalize())
    return { pos: A, quat, len }
  }, [from, vec])
  if (len < 1e-4) return null
  const head = Math.min(0.28, len * 0.35)
  return (
    <group position={pos} quaternion={quat}>
      <mesh position={[0, (len - head) / 2, 0]}>
        <cylinderGeometry args={[r, r, len - head, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, len - head / 2, 0]}>
        <coneGeometry args={[r * 3, head, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  )
}
