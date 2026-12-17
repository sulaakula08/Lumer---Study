import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Scene3D } from '../../components/Scene3D'
import { Readout, Segmented, Slider, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'

/* Polyhedra that fold from their nets. Each face hinges on an edge of its
   parent face; folding by (π − dihedral angle) closes the solid. */

type V2 = [number, number]
interface Face { pts: V2[]; parent: number; hinge?: [V2, V2]; fold: number }
interface Solid { name: string; faces: Face[]; V: number; E: number; F: number; area: string; volume: string; areaN: (p: Dims) => number; volN: (p: Dims) => number }
interface Dims { a: number; b: number; h: number }

const S3 = Math.sqrt(3)
const DIH_TET = Math.acos(1 / 3)
const DIH_OCT = Math.PI - DIH_TET
const DIH_PYR = Math.acos(1 / S3)

const mirrorTri = (e1: V2, e2: V2, opp: V2): V2 => [e1[0] + e2[0] - opp[0], e1[1] + e2[1] - opp[1]]
const outward = (e1: V2, e2: V2, inside: V2, d: number): V2 => {
  const m: V2 = [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2]
  let n: V2 = [-(e2[1] - e1[1]), e2[0] - e1[0]]
  const L = Math.hypot(n[0], n[1])
  n = [n[0] / L, n[1] / L]
  if ((inside[0] - m[0]) * n[0] + (inside[1] - m[1]) * n[1] > 0) n = [-n[0], -n[1]]
  return [m[0] + n[0] * d, m[1] + n[1] * d]
}

function makeSolid(kind: string, { a, b, h }: Dims): Solid {
  if (kind === 'box' || kind === 'cube') {
    const L = a, W = kind === 'cube' ? a : b, H = kind === 'cube' ? a : h
    const R = Math.PI / 2
    const faces: Face[] = [
      { pts: [[0, 0], [L, 0], [L, W], [0, W]], parent: -1, fold: 0 },
      { pts: [[0, -H], [L, -H], [L, 0], [0, 0]], parent: 0, hinge: [[0, 0], [L, 0]], fold: R },
      { pts: [[0, W], [L, W], [L, W + H], [0, W + H]], parent: 0, hinge: [[0, W], [L, W]], fold: R },
      { pts: [[-H, 0], [0, 0], [0, W], [-H, W]], parent: 0, hinge: [[0, 0], [0, W]], fold: R },
      { pts: [[L, 0], [L + H, 0], [L + H, W], [L, W]], parent: 0, hinge: [[L, 0], [L, W]], fold: R },
      { pts: [[0, W + H], [L, W + H], [L, 2 * W + H], [0, 2 * W + H]], parent: 2, hinge: [[0, W + H], [L, W + H]], fold: R },
    ]
    return kind === 'cube'
      ? { name: 'Куб', faces, V: 8, E: 12, F: 6, area: 'S = 6a^2', volume: 'V = a^3', areaN: (p) => 6 * p.a ** 2, volN: (p) => p.a ** 3 }
      : { name: 'Прямоугольный параллелепипед', faces, V: 8, E: 12, F: 6, area: 'S = 2(ab + bc + ac)', volume: 'V = abc', areaN: (p) => 2 * (p.a * p.b + p.b * p.h + p.a * p.h), volN: (p) => p.a * p.b * p.h }
  }
  if (kind === 'tetra') {
    const A: V2 = [0, 0], B: V2 = [a, 0], C: V2 = [a / 2, (a * S3) / 2]
    const f = Math.PI - DIH_TET
    return {
      name: 'Правильный тетраэдр', V: 4, E: 6, F: 4, area: 'S = \\sqrt3\\,a^2', volume: 'V = \\dfrac{a^3\\sqrt2}{12}', areaN: (p) => S3 * p.a ** 2, volN: (p) => (p.a ** 3 * Math.SQRT2) / 12,
      faces: [
        { pts: [A, B, C], parent: -1, fold: 0 },
        { pts: [A, B, mirrorTri(A, B, C)], parent: 0, hinge: [A, B], fold: f },
        { pts: [B, C, mirrorTri(B, C, A)], parent: 0, hinge: [B, C], fold: f },
        { pts: [C, A, mirrorTri(C, A, B)], parent: 0, hinge: [C, A], fold: f },
      ],
    }
  }
  if (kind === 'pyramid') {
    const sq: V2[] = [[0, 0], [a, 0], [a, a], [0, a]]
    const cen: V2 = [a / 2, a / 2]
    const f = Math.PI - DIH_PYR
    const faces: Face[] = [{ pts: sq, parent: -1, fold: 0 }]
    for (let i = 0; i < 4; i++) {
      const e1 = sq[i], e2 = sq[(i + 1) % 4]
      faces.push({ pts: [e1, e2, outward(e1, e2, cen, (a * S3) / 2)], parent: 0, hinge: [e1, e2], fold: f })
    }
    return { name: 'Правильная четырёхугольная пирамида (все рёбра равны)', faces, V: 5, E: 8, F: 5, area: 'S = a^2 + \\sqrt3\\,a^2', volume: 'V = \\tfrac13 a^2 h,\\ h = \\tfrac{a}{\\sqrt2}', areaN: (p) => p.a ** 2 * (1 + S3), volN: (p) => (p.a ** 3) / (3 * Math.SQRT2) }
  }
  if (kind === 'prism3') {
    const R = (2 * Math.PI) / 3 // π − 60°
    const faces: Face[] = [
      { pts: [[a, 0], [2 * a, 0], [2 * a, h], [a, h]], parent: -1, fold: 0 },
      { pts: [[0, 0], [a, 0], [a, h], [0, h]], parent: 0, hinge: [[a, 0], [a, h]], fold: R },
      { pts: [[2 * a, 0], [3 * a, 0], [3 * a, h], [2 * a, h]], parent: 0, hinge: [[2 * a, 0], [2 * a, h]], fold: R },
      { pts: [[a, 0], [2 * a, 0], [1.5 * a, (-a * S3) / 2]], parent: 0, hinge: [[a, 0], [2 * a, 0]], fold: Math.PI / 2 },
      { pts: [[a, h], [2 * a, h], [1.5 * a, h + (a * S3) / 2]], parent: 0, hinge: [[a, h], [2 * a, h]], fold: Math.PI / 2 },
    ]
    return { name: 'Правильная треугольная призма', faces, V: 6, E: 9, F: 5, area: 'S = 3ah + \\tfrac{\\sqrt3}{2}a^2', volume: 'V = \\tfrac{\\sqrt3}{4}a^2 h', areaN: (p) => 3 * p.a * p.h + (S3 / 2) * p.a ** 2, volN: (p) => (S3 / 4) * p.a ** 2 * p.h }
  }
  // octahedron: fan of 4 triangles around N, a flap on each
  const f = Math.PI - DIH_OCT
  const N: V2 = [0, 0]
  const E: V2[] = [0, 1, 2, 3, 4].map((i) => [a * Math.cos(Math.PI / 6 + (i * Math.PI) / 3), a * Math.sin(Math.PI / 6 + (i * Math.PI) / 3)] as V2)
  const faces: Face[] = [
    { pts: [N, E[1], E[2]], parent: -1, fold: 0 },
    { pts: [N, E[0], E[1]], parent: 0, hinge: [N, E[1]], fold: f },
    { pts: [N, E[2], E[3]], parent: 0, hinge: [N, E[2]], fold: f },
    { pts: [N, E[3], E[4]], parent: 2, hinge: [N, E[3]], fold: f },
  ]
  for (let i = 0; i < 4; i++) {
    const tri = faces[i]
    const e1 = tri.pts[1], e2 = tri.pts[2]
    faces.push({ pts: [e1, e2, mirrorTri(e1, e2, N)], parent: i, hinge: [e1, e2], fold: f })
  }
  return { name: 'Правильный октаэдр', faces, V: 6, E: 12, F: 8, area: 'S = 2\\sqrt3\\,a^2', volume: 'V = \\dfrac{a^3\\sqrt2}{3}', areaN: (p) => 2 * S3 * p.a ** 2, volN: (p) => (p.a ** 3 * Math.SQRT2) / 3 }
}

const KINDS = [
  { value: 'cube', label: 'Куб' },
  { value: 'box', label: 'Параллелепипед' },
  { value: 'prism3', label: 'Призма' },
  { value: 'pyramid', label: 'Пирамида' },
  { value: 'tetra', label: 'Тетраэдр' },
  { value: 'octa', label: 'Октаэдр' },
]

export default function Polyhedra3D() {
  const [kind, setKind] = useState('cube')
  const [folded, setFolded] = useState(false)
  const [manual, setManual] = useState<number | null>(null)
  const [dims, setDims] = useState<Dims>({ a: 2, b: 1.5, h: 2.5 })
  const [edges, setEdges] = useState(true)
  const solid = useMemo(() => makeSolid(kind, dims), [kind, dims])
  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-math)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={kind} onChange={(k) => { setKind(k); setFolded(false); setManual(null) }} options={KINDS} />
        <button className="btn btn-primary" onClick={() => { setManual(null); setFolded((f) => !f) }}>{folded ? 'Развернуть' : 'Свернуть развёртку'}</button>
      </div>
      <Scene3D camera={[5, 7, 9]} accent="var(--ink-math)" overlay={<div className="rounded border border-line bg-panel/90 px-3 py-2 text-sm backdrop-blur">{solid.name}</div>}>
        <NetScene solid={solid} folded={folded} manual={manual} edges={edges} />
      </Scene3D>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid content-start gap-4 rounded-md border border-line bg-panel p-4">
          <Slider label="Свернуть вручную" value={manual ?? (folded ? 1 : 0)} min={0} max={1} step={0.01} onChange={(v) => setManual(v)} />
          <Slider label="ребро a" value={dims.a} min={1} max={3} step={0.25} onChange={(v) => setDims((d) => ({ ...d, a: v }))} />
          {kind === 'box' && <Slider label="ребро b" value={dims.b} min={0.75} max={3} step={0.25} onChange={(v) => setDims((d) => ({ ...d, b: v }))} />}
          {(kind === 'box' || kind === 'prism3') && <Slider label="высота h" value={dims.h} min={0.75} max={3.5} step={0.25} onChange={(v) => setDims((d) => ({ ...d, h: v }))} />}
          <Toggle checked={edges} onChange={setEdges} label="Подсветить рёбра" />
        </div>
        <div className="grid content-start gap-3">
          <div className="grid grid-cols-3 gap-2">
            <Readout label="вершин V" value={solid.V} />
            <Readout label="рёбер E" value={solid.E} />
            <Readout label="граней F" value={solid.F} />
          </div>
          <div className="grid gap-2 rounded-md border border-line bg-panel p-4 text-[16px]">
            <Tex block tex={`V - E + F = ${solid.V} - ${solid.E} + ${solid.F} = ${solid.V - solid.E + solid.F}`} />
            <div className="text-sm text-muted">Формула Эйлера: для любого выпуклого многогранника получается 2.</div>
            <Tex block tex={`${solid.area} \\approx ${solid.areaN(dims).toFixed(2).replace('.', '{,}')}`} />
            <Tex block tex={`${solid.volume} \\approx ${solid.volN(dims).toFixed(2).replace('.', '{,}')}`} />
            <div className="text-sm text-muted">Площадь поверхности — это площадь развёртки: сверните и разверните фигуру, площадь не меняется.</div>
          </div>
        </div>
      </div>
    </div>
  )
}

const COLORS = ['#c8553d', '#2a7f9e', '#d9a441', '#5b8c5a', '#8a5aa8', '#3d6fb6', '#c06f8e', '#6f7f8f']

function NetScene({ solid, folded, manual, edges }: { solid: Solid; folded: boolean; manual: number | null; edges: boolean }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([])
  const group = useRef<THREE.Group>(null)
  const t = useRef(0)

  const geos = useMemo(() => solid.faces.map((f) => {
    const g = new THREE.BufferGeometry()
    const pos: number[] = []
    for (let i = 1; i < f.pts.length - 1; i++) for (const p of [f.pts[0], f.pts[i], f.pts[i + 1]]) pos.push(p[0], 0, p[1])
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.computeVertexNormals()
    return g
  }), [solid])
  const edgeGeos = useMemo(() => solid.faces.map((f) => {
    const g = new THREE.BufferGeometry()
    const pos: number[] = []
    f.pts.forEach((p, i) => { const q = f.pts[(i + 1) % f.pts.length]; pos.push(p[0], 0.002, p[1], q[0], 0.002, q[1]) })
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    return g
  }), [solid])
  const signs = useMemo(() => solid.faces.map((f) => {
    if (!f.hinge) return 1
    const [A, B] = f.hinge
    const ux = B[0] - A[0], uz = B[1] - A[1]
    const c = f.pts.reduce<V2>((s, p) => [s[0] + p[0] / f.pts.length, s[1] + p[1] / f.pts.length], [0, 0])
    const vx = c[0] - A[0], vz = c[1] - A[1]
    return uz * vx - ux * vz > 0 ? 1 : -1
  }), [solid])

  const tmp = useMemo(() => ({ v: new THREE.Vector3(), box: new THREE.Box3() }), [])

  useFrame((_, dt) => {
    const target = manual ?? (folded ? 1 : 0)
    if (manual !== null) t.current = target
    else t.current += (target - t.current) * Math.min(1, dt * 2.4)
    const k = t.current
    const mats: THREE.Matrix4[] = []
    solid.faces.forEach((f, i) => {
      const m = new THREE.Matrix4()
      if (f.parent >= 0 && f.hinge) {
        const [A, B] = f.hinge
        const axis = new THREE.Vector3(B[0] - A[0], 0, B[1] - A[1]).normalize()
        const T1 = new THREE.Matrix4().makeTranslation(A[0], 0, A[1])
        const Rm = new THREE.Matrix4().makeRotationAxis(axis, signs[i] * f.fold * k)
        const T2 = new THREE.Matrix4().makeTranslation(-A[0], 0, -A[1])
        m.copy(mats[f.parent]).multiply(T1).multiply(Rm).multiply(T2)
      }
      mats.push(m)
      const mesh = meshes.current[i]
      if (mesh) { mesh.matrix.copy(m); mesh.matrixWorldNeedsUpdate = true }
    })
    // keep the figure centred
    tmp.box.makeEmpty()
    solid.faces.forEach((f, i) => f.pts.forEach((p) => { tmp.v.set(p[0], 0, p[1]).applyMatrix4(mats[i]); tmp.box.expandByPoint(tmp.v) }))
    const c = tmp.box.getCenter(new THREE.Vector3())
    if (group.current) group.current.position.set(-c.x, -tmp.box.min.y - 1, -c.z)
  })

  return (
    <group ref={group}>
      {solid.faces.map((f, i) => (
        <mesh key={`${solid.name}-${i}`} ref={(m) => { meshes.current[i] = m }} geometry={geos[i]} matrixAutoUpdate={false} castShadow>
          <meshStandardMaterial color={COLORS[i % COLORS.length]} side={THREE.DoubleSide} roughness={0.55} metalness={0.05} polygonOffset polygonOffsetFactor={1} />
          {edges && (
            <lineSegments geometry={edgeGeos[i]}>
              <lineBasicMaterial color="#1b1b1b" />
            </lineSegments>
          )}
        </mesh>
      ))}
    </group>
  )
}
