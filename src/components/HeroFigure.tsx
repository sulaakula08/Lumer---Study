import { useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Stick, webglOK } from './Scene3D'

/* The home-page plate: a water molecule with leader-line callouts that
   track the atoms as the model turns toward the pointer. */

const O = new THREE.Vector3(0, 0.35, 0)
const ang = (104.5 / 2) * (Math.PI / 180)
const H1 = new THREE.Vector3(Math.sin(ang) * 1.9, 0.35 - Math.cos(ang) * 1.9, 0)
const H2 = new THREE.Vector3(-Math.sin(ang) * 1.9, 0.35 - Math.cos(ang) * 1.9, 0)
const LP1 = new THREE.Vector3(0.55, 1.15, 0.75)
const LP2 = new THREE.Vector3(-0.55, 1.15, -0.75)
const ARC = new THREE.Vector3(0, -0.45, 0)

export const CALLOUTS = [
  { at: O, side: 'right' as const, y: 0.2, gap: 34, color: '#d23a2f', title: 'Кислород, δ−', text: 'Электроотрицательность 3,44 — тянет электроны на себя.' },
  { at: LP1, side: 'left' as const, y: 0.08, gap: 10, color: '#e9b949', title: 'Неподелённая пара', text: 'Занимает больше места, чем связь, и сжимает угол.' },
  { at: ARC, side: 'left' as const, y: 0.86, gap: 6, color: '#8a93a6', title: 'Угол 104,5°', text: 'Меньше тетраэдрических 109,5° из-за двух пар.' },
  { at: H1, side: 'right' as const, y: 0.8, gap: 22, color: '#c9ced8', title: 'Водород, δ+', text: 'Отсюда водородные связи между молекулами.' },
]

function Molecule({ anchors }: { anchors: React.RefObject<{ x: number; y: number }[]> }) {
  const g = useRef<THREE.Group>(null)
  const { camera, size, pointer } = useThree()
  useFrame((st, dt) => {
    const grp = g.current
    if (!grp) return
    const t = st.clock.elapsedTime
    const tx = pointer.x * 0.5 + Math.sin(t * 0.35) * 0.35
    const ty = -pointer.y * 0.25
    grp.rotation.y += (tx - grp.rotation.y) * Math.min(1, dt * 2)
    grp.rotation.x += (ty - grp.rotation.x) * Math.min(1, dt * 2)
    grp.updateMatrixWorld()
    const arr = anchors.current
    if (!arr) return
    CALLOUTS.forEach((c, i) => {
      const p = c.at.clone().applyMatrix4(grp.matrixWorld).project(camera)
      arr[i] = { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height }
    })
  })
  const arcPts = Array.from({ length: 24 }, (_, i) => {
    const a = -ang + (2 * ang * i) / 23
    return new THREE.Vector3(Math.sin(a) * 0.8, 0.35 - Math.cos(a) * 0.8, 0)
  })
  return (
    <group ref={g}>
      <mesh position={O} castShadow>
        <sphereGeometry args={[0.72, 64, 64]} />
        <meshPhysicalMaterial color="#d23a2f" roughness={0.28} clearcoat={0.6} />
      </mesh>
      {[H1, H2].map((h, i) => (
        <group key={i}>
          <Stick a={O} b={h} r={0.11} color="#c9ced8" />
          <mesh position={h} castShadow>
            <sphereGeometry args={[0.44, 48, 48]} />
            <meshPhysicalMaterial color="#f3f4f6" roughness={0.3} clearcoat={0.5} />
          </mesh>
        </group>
      ))}
      {[LP1, LP2].map((l, i) => {
        const dir = l.clone().sub(O).normalize()
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
        return (
          <mesh key={i} position={O.clone().addScaledVector(dir, 0.85)} quaternion={q} scale={[0.42, 0.75, 0.42]}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshPhysicalMaterial color="#f0c35a" emissive="#b8860b" emissiveIntensity={0.25} transparent opacity={0.32} roughness={0.15} clearcoat={1} depthWrite={false} />
          </mesh>
        )
      })}
      {arcPts.slice(1).map((p, i) => <Stick key={i} a={arcPts[i]} b={p} r={0.018} color="#8a93a6" />)}
    </group>
  )
}

export function HeroFigure() {
  const anchors = useRef<{ x: number; y: number }[]>([])
  const lines = useRef<(SVGPathElement | null)[]>([])
  const box = useRef<HTMLDivElement>(null)
  const labels = useRef<(HTMLDivElement | null)[]>([])

  // draw leader lines each frame from label edge to the projected anchor
  const raf = useRef(0)
  const loop = () => {
    const b = box.current
    if (b) {
      CALLOUTS.forEach((c, i) => {
        const a = anchors.current[i]
        const l = labels.current[i]
        const path = lines.current[i]
        if (!a || !l || !path) return
        const lx = c.side === 'left' ? l.offsetLeft + l.offsetWidth + 10 : l.offsetLeft - 10
        const ly = l.offsetTop + 12
        const elbow = c.side === 'left' ? lx + 22 : lx - 22
        // end the leader a little before the anchor so it points at the part without a marker
        const dx = a.x - elbow, dy = a.y - ly, L = Math.hypot(dx, dy) || 1
        const stop = Math.min(c.gap, L * 0.4)
        path.setAttribute('d', `M${lx},${ly} H${elbow} L${a.x - (dx / L) * stop},${a.y - (dy / L) * stop}`)
      })
    }
    raf.current = requestAnimationFrame(loop)
  }
  const start = (el: HTMLDivElement | null) => {
    box.current = el
    cancelAnimationFrame(raf.current)
    if (el) raf.current = requestAnimationFrame(loop)
  }

  if (!webglOK()) return null

  return (
    <div ref={start} className="relative h-full min-h-[420px] w-full">
      <Canvas camera={{ position: [0, 0.2, 7.6], fov: 40 }} shadows dpr={[1, 2]} className="!absolute inset-0">
        <ambientLight intensity={0.55} />
        <directionalLight position={[-4, 6, 5]} intensity={1.6} castShadow />
        <directionalLight position={[5, -2, -3]} intensity={0.3} color="#9fc3ff" />
        <Molecule anchors={anchors} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.1, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <shadowMaterial opacity={0.12} />
        </mesh>
      </Canvas>
      <style>{'@keyframes hero-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'}</style>
      <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden>
        {CALLOUTS.map((_, i) => (
          <g key={i}>
            <path ref={(el) => { lines.current[i] = el }} fill="none" stroke="var(--c-fg)" strokeOpacity=".55" strokeWidth="1" strokeLinecap="round"
              style={{ animation: `hero-in .7s ${0.35 + i * 0.12}s both` }} />
          </g>
        ))}
      </svg>
      {CALLOUTS.map((c, i) => (
        <div
          key={i}
          ref={(el) => { labels.current[i] = el }}
          className={`pointer-events-none absolute z-20 w-[min(190px,32%)] ${c.side === 'left' ? 'left-0 text-right' : 'right-0'}`}
          style={{ top: `${c.y * 100}%`, animation: `hero-in .6s ${0.25 + i * 0.12}s both`, textShadow: '0 0 6px var(--c-bg), 0 0 12px var(--c-bg), 0 0 2px var(--c-bg)' }}
        >
          <div className="font-serif text-[17px] font-semibold leading-tight">
            <span className="mr-1.5 inline-block h-[7px] w-[7px] translate-y-[-2px] rounded-full align-middle" style={{ background: c.color }} />
            {c.title}
          </div>
          <div className="ui mt-0.5 text-[13px] leading-snug text-muted">{c.text}</div>
        </div>
      ))}
    </div>
  )
}
