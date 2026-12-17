import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Label } from '../../components/Label3D'
import * as THREE from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { Scene3D, Arrow3 } from '../../components/Scene3D'
import { Readout, Segmented, Slider, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'

interface Charge { id: number; q: number; p: THREE.Vector3 }

const K = 1 // field in "units": E = kq/r², V = kq/r
const BOUND = 6

function fieldAt(p: THREE.Vector3, charges: Charge[], out = new THREE.Vector3()) {
  out.set(0, 0, 0)
  const d = new THREE.Vector3()
  for (const c of charges) {
    d.subVectors(p, c.p)
    const r2 = Math.max(d.lengthSq(), 1e-4)
    out.addScaledVector(d, (K * c.q) / (r2 * Math.sqrt(r2)))
  }
  return out
}

function potentialAt(x: number, y: number, z: number, charges: Charge[]) {
  let v = 0
  for (const c of charges) {
    const r = Math.max(0.08, Math.hypot(x - c.p.x, y - c.p.y, z - c.p.z))
    v += (K * c.q) / r
  }
  return v
}

function traceLines(charges: Charge[], perUnit: number) {
  const lines: THREE.Vector3[][] = []
  const pos = charges.filter((c) => c.q > 0)
  const seeds = pos.length ? pos : charges.filter((c) => c.q < 0)
  const dirSign = pos.length ? 1 : -1
  const E = new THREE.Vector3()
  for (const c of seeds) {
    const n = Math.round(perUnit * Math.abs(c.q))
    for (let i = 0; i < n; i++) {
      // Fibonacci sphere for even seeding
      const y = 1 - (2 * (i + 0.5)) / n
      const rr = Math.sqrt(1 - y * y)
      const th = i * 2.399963
      const p = c.p.clone().add(new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr).multiplyScalar(0.18))
      const pts = [p.clone()]
      for (let s = 0; s < 500; s++) {
        fieldAt(p, charges, E)
        if (E.lengthSq() < 1e-10) break
        const h = 0.06
        const k1 = E.clone().normalize().multiplyScalar(h * dirSign)
        const mid = p.clone().addScaledVector(k1, 0.5)
        fieldAt(mid, charges, E)
        p.addScaledVector(E.normalize(), h * dirSign)
        pts.push(p.clone())
        if (p.length() > BOUND) break
        if (charges.some((o) => o !== c && o.p.distanceTo(p) < 0.15)) break
      }
      if (pts.length > 2) lines.push(pts)
    }
  }
  return lines
}

export default function Fields3D() {
  const [mode, setMode] = useState<'electric' | 'magnetic'>('electric')
  const [charges, setCharges] = useState<Charge[]>([
    { id: 1, q: 1, p: new THREE.Vector3(-1.5, 0, 0) },
    { id: 2, q: -1, p: new THREE.Vector3(1.5, 0, 0) },
  ])
  const [density, setDensity] = useState(14)
  const [slice, setSlice] = useState(true)
  const [iso, setIso] = useState(0.8)
  const [showIso, setShowIso] = useState(false)
  const [probe, setProbe] = useState<THREE.Vector3 | null>(null)
  const [current, setCurrent] = useState(1)

  const lines = useMemo(() => traceLines(charges, density), [charges, density])

  const preset = (name: string) => {
    let id = 1
    const C = (q: number, x: number, y = 0, z = 0) => ({ id: id++, q, p: new THREE.Vector3(x, y, z) })
    if (name === 'dipole') setCharges([C(1, -1.5), C(-1, 1.5)])
    if (name === 'like') setCharges([C(1, -1.5), C(1, 1.5)])
    if (name === 'single') setCharges([C(1, 0)])
    if (name === 'quad') setCharges([C(1, -1.4, 1.4), C(-1, 1.4, 1.4), C(-1, -1.4, -1.4), C(1, 1.4, -1.4)])
    if (name === 'big') setCharges([C(2, -1.5), C(-1, 1.5)])
  }

  const add = (q: number) => setCharges((cs) => [...cs, { id: Math.max(0, ...cs.map((c) => c.id)) + 1, q, p: new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, 0) }])

  const probeE = probe ? fieldAt(probe, charges, new THREE.Vector3()) : null
  const probeV = probe ? potentialAt(probe.x, probe.y, probe.z, charges) : null

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-phys)' }}>
      <Segmented value={mode} onChange={setMode} options={[{ value: 'electric', label: 'Электрическое поле' }, { value: 'magnetic', label: 'Магнитное поле тока' }]} />
      {mode === 'electric' ? (
        <>
          <Scene3D
            camera={[0, 3, 9]}
            accent="var(--ink-phys)"
            shadows={false}
            tour={[
              { pos: [0, 0.5, 8.5], caption: 'Линии начинаются на положительном заряде и заканчиваются на отрицательном.' },
              { pos: [0, 8, 0.01], caption: 'Сверху видно: где линии гуще — там поле сильнее.' },
              { pos: [6, 2, 4], caption: 'Цветной срез — потенциал: красный — положительный, синий — отрицательный.' },
            ]}
            overlay={<div className="ui rounded border border-line bg-panel/90 px-3 py-2 text-xs text-muted backdrop-blur">Перетаскивайте заряды мышью. Нажмите на пустую плоскость, чтобы измерить поле в точке.</div>}
          >
            <ElectricScene charges={charges} setCharges={setCharges} lines={lines} slice={slice} iso={showIso ? iso : null} probe={probe} setProbe={setProbe} />
          </Scene3D>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="grid gap-3 rounded-md border border-line bg-panel p-4">
              <div className="flex flex-wrap gap-1.5">
                <button className="btn btn-sm" onClick={() => add(1)}>+ Положительный</button>
                <button className="btn btn-sm" onClick={() => add(-1)}>− Отрицательный</button>
                <button className="btn btn-sm" onClick={() => setCharges((c) => c.slice(0, -1))} disabled={charges.length <= 1}>Убрать последний</button>
              </div>
              <div className="flex flex-wrap gap-1.5 text-sm">
                <span className="self-center text-muted">Наборы:</span>
                {[['dipole', 'Диполь'], ['like', 'Одноимённые'], ['single', 'Один заряд'], ['big', '+2 и −1'], ['quad', 'Квадруполь']].map(([k, n]) => (
                  <button key={k} className="btn btn-sm" onClick={() => preset(k)}>{n}</button>
                ))}
              </div>
              <Slider label="Густота линий" value={density} min={6} max={28} onChange={setDensity} />
            </div>
            <div className="grid content-start gap-3 rounded-md border border-line bg-panel p-4">
              <Toggle checked={slice} onChange={setSlice} label="Срез потенциала в плоскости z = 0" />
              <Toggle checked={showIso} onChange={setShowIso} label="Эквипотенциальная поверхность" />
              {showIso && <Slider label="Уровень потенциала φ" value={iso} min={-2} max={2} step={0.05} onChange={(v) => setIso(Math.abs(v) < 0.1 ? 0.1 * Math.sign(v || 1) : v)} />}
              {probe && probeE && (
                <div className="grid grid-cols-3 gap-2">
                  <Readout label="|E| в точке" value={probeE.length().toFixed(3)} unit="у.е." />
                  <Readout label="φ в точке" value={probeV!.toFixed(3)} unit="у.е." />
                  <Readout label="Зарядов" value={charges.length} />
                </div>
              )}
              <div className="text-xs text-muted">Единицы условные: k = 1, заряд ±1. Поле убывает как 1/r², потенциал — как 1/r.</div>
            </div>
          </div>
        </>
      ) : (
        <>
          <Scene3D
            camera={[5, 4, 7]}
            accent="var(--ink-phys)"
            shadows={false}
            tour={[
              { pos: [0, 9, 0.01], caption: 'Сверху видно: линии магнитного поля — замкнутые окружности вокруг провода.' },
              { pos: [6, 1, 5], caption: 'Правило правой руки: большой палец — по току, согнутые пальцы показывают направление B.' },
            ]}
          >
            <MagneticScene current={current} />
          </Scene3D>
          <div className="grid gap-3 rounded-md border border-line bg-panel p-4 md:grid-cols-2">
            <div className="grid gap-3">
              <Slider label="Сила тока I" value={current} min={-3} max={3} step={0.5} unit=" А (знак — направление)" onChange={(v) => setCurrent(v === 0 ? 0.5 : v)} />
              <div className="text-sm text-muted">Стрелки компасов показывают направление B, их длина — модуль поля. Поле прямого провода убывает с расстоянием: <Tex tex={String.raw`B = \dfrac{\mu_0 I}{2\pi r}`} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Readout label="B на r = 1 см" value={((4e-7 * Math.PI * Math.abs(current)) / (2 * Math.PI * 0.01) * 1e6).toFixed(1)} unit="мкТл" />
              <Readout label="B на r = 3 см" value={((4e-7 * Math.PI * Math.abs(current)) / (2 * Math.PI * 0.03) * 1e6).toFixed(1)} unit="мкТл" />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function ElectricScene({
  charges, setCharges, lines, slice, iso, probe, setProbe,
}: {
  charges: Charge[]
  setCharges: (f: (c: Charge[]) => Charge[]) => void
  lines: THREE.Vector3[][]
  slice: boolean
  iso: number | null
  probe: THREE.Vector3 | null
  setProbe: (p: THREE.Vector3 | null) => void
}) {
  const { controls } = useThree() as unknown as { controls: { enabled: boolean } | null }
  const drag = useRef<{ id: number; plane: THREE.Plane } | null>(null)

  const down = (c: Charge) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    ;(e.target as Element)?.setPointerCapture?.(e.pointerId)
    drag.current = { id: c.id, plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), -c.p.z) }
    if (controls) controls.enabled = false
  }
  const move = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return
    const hit = new THREE.Vector3()
    if (e.ray.intersectPlane(drag.current.plane, hit)) {
      hit.clampLength(0, 4.5)
      const id = drag.current.id
      setCharges((cs) => cs.map((c) => (c.id === id ? { ...c, p: hit.clone() } : c)))
    }
  }
  const up = () => {
    drag.current = null
    if (controls) controls.enabled = true
  }

  return (
    <group onPointerMove={move} onPointerUp={up}>
      {lines.map((pts, i) => (
        <Line key={i} points={pts} color="#e8b04a" lineWidth={1.4} transparent opacity={0.85} />
      ))}
      {lines.map((pts, i) => {
        const k = Math.floor(pts.length * 0.45)
        if (k < 2) return null
        const a = pts[k], b = pts[k + 1] ?? pts[k]
        return <Arrow3 key={'a' + i} from={a} vec={b.clone().sub(a).normalize().multiplyScalar(0.22)} color="#e8b04a" r={0.018} />
      })}
      {charges.map((c) => (
        <group key={c.id} position={c.p}>
          <mesh onPointerDown={down(c)} onPointerOver={() => (document.body.style.cursor = 'grab')} onPointerOut={() => (document.body.style.cursor = '')}>
            <sphereGeometry args={[0.16 + 0.06 * Math.abs(c.q), 32, 32]} />
            <meshStandardMaterial color={c.q > 0 ? '#e24b4b' : '#3a7bd5'} emissive={c.q > 0 ? '#7a1010' : '#0d2a5c'} roughness={0.3} />
          </mesh>
          <Label center position={[0, 0, 0]} style={{ pointerEvents: 'none' }}>
            <div className="text-sm font-bold text-white">{c.q > 0 ? '+' : '−'}{Math.abs(c.q) > 1 ? Math.abs(c.q) : ''}</div>
          </Label>
        </group>
      ))}
      {slice && <PotentialSlice charges={charges} onPick={setProbe} />}
      {!slice && (
        <mesh onClick={(e) => { e.stopPropagation(); setProbe(e.point.clone()) }} visible={false}>
          <planeGeometry args={[12, 12]} />
        </mesh>
      )}
      {iso !== null && <IsoSurface charges={charges} level={iso} />}
      {probe && (
        <group>
          <mesh position={probe}>
            <sphereGeometry args={[0.06, 16, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <Arrow3 from={probe} vec={fieldAt(probe, charges, new THREE.Vector3()).clone().normalize().multiplyScalar(Math.min(2, 0.4 + Math.log1p(fieldAt(probe, charges, new THREE.Vector3()).length())))} color="#ffffff" r={0.03} />
        </group>
      )}
    </group>
  )
}

/* Potential on the z = 0 plane as a diverging texture (blue − gray − red)
   with equipotential contour lines. */
function PotentialSlice({ charges, onPick }: { charges: Charge[]; onPick: (p: THREE.Vector3) => void }) {
  const N = 160
  const S = 10
  const tex = useMemo(() => {
    const data = new Uint8Array(N * N * 4)
    const V = new Float32Array(N * N)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = (i / (N - 1) - 0.5) * S, y = (j / (N - 1) - 0.5) * S
        V[j * N + i] = potentialAt(x, y, 0, charges)
      }
    const step = 0.25
    const lvl = (v: number) => Math.floor(Math.sign(v) * Math.log1p(Math.abs(v) * 4) / step)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const v = V[j * N + i]
        const t = Math.tanh(v * 0.9) // -1..1
        // diverging: red(+) / neutral gray / blue(−)
        const neutral = [120, 124, 132]
        const pos = [214, 69, 65]
        const neg = [52, 120, 214]
        const c = t >= 0 ? pos : neg
        const a = Math.abs(t)
        let r = neutral[0] + (c[0] - neutral[0]) * a
        let g = neutral[1] + (c[1] - neutral[1]) * a
        let b = neutral[2] + (c[2] - neutral[2]) * a
        const L = lvl(v)
        const edge = (i + 1 < N && lvl(V[j * N + i + 1]) !== L) || (j + 1 < N && lvl(V[(j + 1) * N + i]) !== L)
        if (edge && Math.abs(v) < 30) { r = g = b = 245 }
        const k = (j * N + i) * 4
        data[k] = r; data[k + 1] = g; data[k + 2] = b
        data[k + 3] = edge ? 230 : 120
      }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat)
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearFilter
    t.colorSpace = THREE.SRGBColorSpace
    t.needsUpdate = true
    return t
  }, [charges])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <mesh onClick={(e) => { e.stopPropagation(); onPick(e.point.clone()) }}>
      <planeGeometry args={[S, S]} />
      <meshBasicMaterial map={tex} transparent side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  )
}

function IsoSurface({ charges, level }: { charges: Charge[]; level: number }) {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: level > 0 ? '#ff7b72' : '#6aa8ff', transparent: true, opacity: 0.35, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }), [level])
  const mc = useMemo(() => {
    const m = new MarchingCubes(56, mat, false, false, 120000)
    m.scale.setScalar(5)
    return m
  }, [mat])
  useEffect(() => {
    const res = mc.resolution
    const sign = Math.sign(level)
    mc.reset()
    for (let z = 0; z < res; z++)
      for (let y = 0; y < res; y++)
        for (let x = 0; x < res; x++) {
          const wx = ((x / res) * 2 - 1) * 5, wy = ((y / res) * 2 - 1) * 5, wz = ((z / res) * 2 - 1) * 5
          mc.field[x + y * res + z * res * res] = Math.min(50, sign * potentialAt(wx, wy, wz, charges))
        }
    mc.isolation = Math.abs(level)
    mc.update()
  }, [mc, charges, level])
  useEffect(() => () => { mc.geometry.dispose(); mat.dispose() }, [mc, mat])
  return <primitive object={mc} />
}

function MagneticScene({ current }: { current: number }) {
  const dir = Math.sign(current)
  const mag = Math.abs(current)
  const rings = [0.7, 1.3, 2.1, 3.1]
  const heights = [-1.8, 0, 1.8]
  const phase = useRef(0)
  const dots = useRef<THREE.InstancedMesh>(null)
  useFrame((_, dt) => {
    phase.current += dt * mag * 0.6 * dir
    const m = dots.current
    if (!m) return
    const o = new THREE.Object3D()
    let i = 0
    for (let k = 0; k < 14; k++) {
      o.position.set(0, ((k / 14 + phase.current * 0.3) % 1 + 1) % 1 * 6 - 3, 0.0)
      o.updateMatrix()
      m.setMatrixAt(i++, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  const compasses = useMemo(() => {
    const out: { p: THREE.Vector3; d: THREE.Vector3; s: number }[] = []
    for (let x = -3; x <= 3; x += 1)
      for (let z = -3; z <= 3; z += 1) {
        const r = Math.hypot(x, z)
        if (r < 0.6 || r > 3.6) continue
        // B = μ0 I / 2πr, direction φ̂ = (−z, 0, x)/r for current along +y
        const d = new THREE.Vector3(-z, 0, x).normalize().multiplyScalar(dir)
        out.push({ p: new THREE.Vector3(x, -0.6, z), d, s: Math.min(0.9, 0.9 / r) * (0.6 + mag / 6) })
      }
    return out
  }, [dir, mag])
  return (
    <group>
      {/* wire */}
      <mesh>
        <cylinderGeometry args={[0.08, 0.08, 6.4, 24]} />
        <meshStandardMaterial color="#c77b30" metalness={0.8} roughness={0.25} />
      </mesh>
      <instancedMesh ref={dots} args={[undefined, undefined, 14]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshBasicMaterial color="#ffd166" />
      </instancedMesh>
      <Arrow3 from={[0.45, -1, 0]} vec={[0, 2 * dir, 0]} color="#ffd166" r={0.05} />
      <Label position={[0.7, 1.2 * dir, 0]} style={{ pointerEvents: 'none' }}><div className="ui whitespace-nowrap text-xs font-semibold text-[#ffd166]">I</div></Label>
      {heights.map((h) =>
        rings.map((r) => {
          const pts = Array.from({ length: 65 }, (_, i) => new THREE.Vector3(Math.cos((i / 64) * Math.PI * 2) * r, h, Math.sin((i / 64) * Math.PI * 2) * r))
          return <Line key={h + ':' + r} points={pts} color="#7fb6ff" lineWidth={1.4} transparent opacity={0.4 + 0.5 / r} />
        }),
      )}
      {heights.map((h) =>
        rings.map((r) => {
          const a = 0.8
          const p = new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r)
          const d = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.3 * dir)
          return <Arrow3 key={'b' + h + r} from={p} vec={d} color="#7fb6ff" r={0.02} />
        }),
      )}
      {compasses.map((c, i) => (
        <group key={i} position={c.p}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.32, 24]} />
            <meshStandardMaterial color="#1b2230" transparent opacity={0.7} />
          </mesh>
          <Arrow3 from={c.d.clone().multiplyScalar(-c.s / 2)} vec={c.d.clone().multiplyScalar(c.s)} color="#e24b4b" r={0.025} />
        </group>
      ))}
      <RightHand dir={dir} />
    </group>
  )
}

/* A simple right hand: thumb along the current, four fingers curling around. */
function RightHand({ dir }: { dir: number }) {
  return (
    <group position={[3.6, 0.3, -2.4]} scale={0.8}>
      <mesh>
        <boxGeometry args={[0.7, 0.9, 0.35]} />
        <meshStandardMaterial color="#e0b494" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.85 * dir, 0]}>
        <capsuleGeometry args={[0.12, 0.7, 8, 16]} />
        <meshStandardMaterial color="#e0b494" roughness={0.6} />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, 0.3 - k * 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.075, 10, 24, Math.PI * 1.4]} />
          <meshStandardMaterial color="#d6a684" roughness={0.6} />
        </mesh>
      ))}
      <Label position={[0, -1, 0]} center style={{ pointerEvents: 'none' }}><div className="ui whitespace-nowrap text-[11px] text-white/80">правая рука</div></Label>
    </group>
  )
}
