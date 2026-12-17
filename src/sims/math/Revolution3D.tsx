import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { Scene3D } from '../../components/Scene3D'
import { Readout, Segmented, Slider, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'

const FUNCS = {
  sqrt: { label: '√x', tex: 'f(x)=\\sqrt{x}', f: (x: number) => Math.sqrt(x), a: 0, b: 4 },
  quad: { label: 'x²/2', tex: 'f(x)=\\tfrac{x^2}{2}', f: (x: number) => (x * x) / 2, a: 0, b: 2.4 },
  sin: { label: 'sin x + 1', tex: 'f(x)=\\sin x+1', f: (x: number) => Math.sin(x) + 1, a: 0, b: Math.PI },
  cone: { label: 'x/2', tex: 'f(x)=\\tfrac{x}{2}', f: (x: number) => x / 2, a: 0, b: 4 },
  cyl: { label: '1,5', tex: 'f(x)=1{,}5', f: () => 1.5, a: 0, b: 3 },
}
type FK = keyof typeof FUNCS

function simpson(g: (x: number) => number, a: number, b: number, n = 400) {
  const h = (b - a) / n
  let s = g(a) + g(b)
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * g(a + i * h)
  return (s * h) / 3
}

export default function Revolution3D() {
  const [fk, setFk] = useState<FK>('sqrt')
  const [axis, setAxis] = useState<'x' | 'y'>('x')
  const [turn, setTurn] = useState(270)
  const [n, setN] = useState(8)
  const [slices, setSlices] = useState(true)
  const [solid, setSolid] = useState(true)
  const [spread, setSpread] = useState(0)
  const F = FUNCS[fk]
  const { a, b } = F

  const exact = axis === 'x' ? Math.PI * simpson((x) => F.f(x) ** 2, a, b) : 2 * Math.PI * simpson((x) => x * F.f(x), a, b)
  const dx = (b - a) / n
  let approx = 0
  for (let i = 0; i < n; i++) {
    const xm = a + (i + 0.5) * dx
    approx += axis === 'x' ? Math.PI * F.f(xm) ** 2 * dx : 2 * Math.PI * xm * F.f(xm) * dx
  }

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={fk} onChange={setFk} options={(Object.keys(FUNCS) as FK[]).map((k) => ({ value: k, label: FUNCS[k].label }))} />
        <Segmented value={axis} onChange={setAxis} options={[{ value: 'x', label: 'Вокруг оси Ox (диски)' }, { value: 'y', label: 'Вокруг оси Oy (оболочки)' }]} />
      </div>
      <Scene3D
        camera={[3, 5, 10]}
        accent="var(--ink-math)"
        tour={[
          { pos: [0, 0.01, 10], caption: 'Сначала это плоская фигура под графиком функции.' },
          { pos: [4, 5, 9], caption: 'Поворачиваем её вокруг оси — получается тело вращения.' },
          { pos: [9, 2, 2], caption: 'Тело режем на тонкие слои. Сумма их объёмов при n → ∞ даёт интеграл.' },
        ]}
        overlay={<div className="rounded border border-line bg-panel/90 px-3 py-2 text-base backdrop-blur"><Tex tex={F.tex} /></div>}
      >
        <RevolveScene fk={fk} axis={axis} turn={turn} n={n} slices={slices} solid={solid} spread={spread} />
      </Scene3D>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-3 rounded-md border border-line bg-panel p-4">
          <Slider label="Угол поворота" value={turn} min={0} max={360} unit="°" onChange={setTurn} />
          <Slider label="Число слоёв n" value={n} min={1} max={60} onChange={setN} />
          <Slider label="Разнести слои" value={spread} min={0} max={1} step={0.05} onChange={setSpread} />
          <div className="flex flex-wrap gap-4">
            <Toggle checked={solid} onChange={setSolid} label="Тело" />
            <Toggle checked={slices} onChange={setSlices} label={axis === 'x' ? 'Диски' : 'Оболочки'} />
          </div>
        </div>
        <div className="grid content-start gap-2 rounded-md border border-line bg-panel p-4">
          <div className="grid grid-cols-3 gap-2">
            <Readout label={`Сумма ${n} слоёв`} value={approx.toFixed(3)} />
            <Readout label="Точный объём" value={exact.toFixed(3)} />
            <Readout label="Ошибка" value={`${(Math.abs(approx - exact) / exact * 100).toFixed(2)}%`} />
          </div>
          <Tex block tex={axis === 'x' ? `V = \\pi\\int_{${a}}^{${b === Math.PI ? '\\pi' : String(b).replace('.', '{,}')}} f(x)^2\\,dx` : `V = 2\\pi\\int_{${a}}^{${b === Math.PI ? '\\pi' : String(b).replace('.', '{,}')}} x\\,f(x)\\,dx`} />
          <div className="text-sm text-muted">
            {axis === 'x'
              ? 'Каждый слой — диск радиуса f(x) и толщины Δx. Его объём πf(x)²Δx.'
              : 'Каждый слой — тонкий цилиндр радиуса x, высоты f(x) и толщины Δx. Его объём 2πx·f(x)·Δx.'}
          </div>
        </div>
      </div>
    </div>
  )
}

function RevolveScene({ fk, axis, turn, n, slices, solid, spread }: { fk: FK; axis: 'x' | 'y'; turn: number; n: number; slices: boolean; solid: boolean; spread: number }) {
  const F = FUNCS[fk]
  const { a, b } = F
  const cx = axis === 'x' ? (a + b) / 2 : 0
  const phi = (turn / 360) * Math.PI * 2

  const lathe = useMemo(() => {
    const pts: THREE.Vector2[] = []
    const N = 80
    if (axis === 'x') {
      pts.push(new THREE.Vector2(0.0001, a))
      for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N; pts.push(new THREE.Vector2(Math.max(0.0001, F.f(x)), x)) }
      pts.push(new THREE.Vector2(0.0001, b))
    } else {
      pts.push(new THREE.Vector2(Math.max(0.0001, a), 0))
      pts.push(new THREE.Vector2(b, 0))
      for (let i = N; i >= 0; i--) { const x = a + ((b - a) * i) / N; pts.push(new THREE.Vector2(Math.max(0.0001, x), F.f(x))) }
      pts.push(new THREE.Vector2(Math.max(0.0001, a), 0))
    }
    return new THREE.LatheGeometry(pts, 96, axis === 'x' ? -Math.PI / 2 : Math.PI / 2, Math.max(0.001, phi))
  }, [fk, axis, phi, a, b, F])

  const region = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(a, 0)
    for (let i = 0; i <= 80; i++) { const x = a + ((b - a) * i) / 80; s.lineTo(x, F.f(x)) }
    s.lineTo(b, 0)
    s.lineTo(a, 0)
    return new THREE.ShapeGeometry(s)
  }, [fk, a, b, F])

  const curve = useMemo(() => Array.from({ length: 81 }, (_, i) => { const x = a + ((b - a) * i) / 80; return new THREE.Vector3(x, F.f(x), 0) }), [fk, a, b, F])

  const dx = (b - a) / n
  const slabs = useMemo(() => {
    if (!slices) return []
    return Array.from({ length: n }, (_, i) => {
      const xm = a + (i + 0.5) * dx
      if (axis === 'x') return { xm, geo: new THREE.CylinderGeometry(F.f(xm), F.f(xm), dx * 0.96, 48, 1, false, -Math.PI / 2, Math.max(0.001, phi)) }
      const r0 = xm - dx * 0.48, r1 = xm + dx * 0.48, hgt = F.f(xm)
      const g = new THREE.LatheGeometry([new THREE.Vector2(Math.max(0.0001, r0), 0), new THREE.Vector2(r1, 0), new THREE.Vector2(r1, hgt), new THREE.Vector2(Math.max(0.0001, r0), hgt), new THREE.Vector2(Math.max(0.0001, r0), 0)], 64, Math.PI / 2, Math.max(0.001, phi))
      return { xm, geo: g }
    })
  }, [slices, n, dx, a, axis, phi, F])

  const ramp = (i: number) => new THREE.Color().setHSL(0.98 - (i / Math.max(1, n - 1)) * 0.12, 0.6, 0.5)

  // Lathe spins about local +Y. For the x-axis case rotate local Y onto world X.
  const solidGroupRot: [number, number, number] = axis === 'x' ? [0, 0, -Math.PI / 2] : [0, 0, 0]
  const mid = (a + b) / 2

  return (
    <group position={[-cx, axis === 'x' ? 0 : -1, 0]}>
      {/* axes */}
      <Line points={[[-1, 0, 0], [b + 1.2, 0, 0]]} color="#8a93a6" lineWidth={1} />
      <Line points={[[0, axis === 'x' ? -3 : -0.5, 0], [0, 3.2, 0]]} color="#8a93a6" lineWidth={1} />
      <Line points={axis === 'x' ? [[-1, 0, 0], [b + 1.2, 0, 0]] : [[0, -0.5, 0], [0, 3.6, 0]]} color="#c1121f" lineWidth={2.5} />
      {/* flat region */}
      <mesh geometry={region} position={[0, 0, 0.002]}>
        <meshBasicMaterial color="#c1121f" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Line points={curve} color="#c1121f" lineWidth={2.5} />
      {/* solid */}
      <group rotation={solidGroupRot}>
        {solid && turn > 0 && (
          <mesh geometry={lathe} castShadow>
            <meshPhysicalMaterial color="#d9485a" roughness={0.35} clearcoat={0.4} transparent opacity={slices ? 0.22 : 0.85} side={THREE.DoubleSide} depthWrite={!slices} />
          </mesh>
        )}
        {slabs.map((s, i) => (
          <mesh
            key={i}
            geometry={s.geo}
            position={axis === 'x' ? [0, s.xm + (s.xm - mid) * spread * 0.8, 0] : [0, i * spread * 0.25, 0]}
            castShadow
          >
            <meshStandardMaterial color={ramp(i)} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
