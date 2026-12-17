import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { Scene3D, Part, PartMaterial, type PartInfo } from '../../components/Scene3D'
import { Segmented, Slider } from '../../components/Controls'

const INFO: Record<string, PartInfo> = {
  membrane: { id: 'membrane', name: 'Плазматическая мембрана', info: 'Двойной слой липидов с белками. Отделяет клетку от среды и избирательно пропускает вещества.' },
  wall: { id: 'wall', name: 'Клеточная стенка', info: 'Жёсткий каркас из целлюлозы снаружи мембраны. Держит форму растительной клетки.' },
  nucleus: { id: 'nucleus', name: 'Ядро', info: 'Хранит ДНК — наследственную информацию. Окружено двойной мембраной с порами.' },
  nucleolus: { id: 'nucleolus', name: 'Ядрышко', info: 'Участок ядра, где собираются субъединицы рибосом.' },
  mito: { id: 'mito', name: 'Митохондрии', info: 'Энергетические станции: при клеточном дыхании синтезируют АТФ. Имеют свою ДНК.' },
  er: { id: 'er', name: 'Эндоплазматическая сеть', info: 'Система каналов. Шероховатая ЭПС с рибосомами синтезирует белки, гладкая — липиды.' },
  golgi: { id: 'golgi', name: 'Аппарат Гольджи', info: 'Стопка плоских цистерн. Сортирует, упаковывает и отправляет вещества в пузырьках.' },
  ribo: { id: 'ribo', name: 'Рибосомы', info: 'Мельчайшие немембранные органоиды, на которых синтезируется белок.' },
  lyso: { id: 'lyso', name: 'Лизосомы', info: 'Пузырьки с ферментами. Переваривают пищевые частицы и старые органоиды.' },
  centriole: { id: 'centriole', name: 'Клеточный центр', info: 'Две центриоли. Участвуют в образовании веретена деления.' },
  chloro: { id: 'chloro', name: 'Хлоропласты', info: 'Пластиды с хлорофиллом. Здесь идёт фотосинтез: из CO₂ и воды на свету образуется глюкоза.' },
  vacuole: { id: 'vacuole', name: 'Центральная вакуоль', info: 'Большой пузырь с клеточным соком. Запасает вещества и создаёт давление (тургор).' },
}

const ANIMAL = ['membrane', 'nucleus', 'nucleolus', 'mito', 'er', 'golgi', 'ribo', 'lyso', 'centriole']
const PLANT = ['wall', 'membrane', 'nucleus', 'nucleolus', 'mito', 'er', 'golgi', 'ribo', 'chloro', 'vacuole']

export default function Cell3D() {
  const [type, setType] = useState<'animal' | 'plant'>('animal')
  const [cut, setCut] = useState(0.35)
  const [explode, setExplode] = useState(0)
  const ids = type === 'animal' ? ANIMAL : PLANT
  const parts = ids.map((i) => INFO[i])

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-bio)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={type} onChange={setType} options={[{ value: 'animal', label: 'Животная клетка' }, { value: 'plant', label: 'Растительная клетка' }]} />
      </div>
      <Scene3D
        key={type}
        camera={[0, 3.5, 9.5]}
        parts={parts}
        quizKey={`cell-${type}`}
        accent="var(--ink-bio)"
        tour={[
          { pos: [0, 2, 10], caption: 'Снаружи клетку ограничивает мембрана' + (type === 'plant' ? ', а у растений ещё и клеточная стенка.' : '.') },
          { pos: [0, 1.5, 4.5], target: [0, 0.2, 0], caption: 'В центре — ядро с ядрышком. Это «библиотека» с ДНК.' },
          { pos: [3.5, 1, 4], target: [1.8, -0.5, 0.5], caption: 'Митохондрии вырабатывают энергию в виде АТФ.' },
          { pos: [-3.5, 2, 4], target: [-1.6, 0.4, 0], caption: 'ЭПС и аппарат Гольджи — конвейер синтеза и упаковки белков.' },
          ...(type === 'plant' ? [{ pos: [1, 4, 5] as [number, number, number], target: [0, 0, 0] as [number, number, number], caption: 'Хлоропласты и крупная вакуоль есть только у растений.' }] : []),
        ]}
      >
        <Cell type={type} cut={cut} explode={explode} />
      </Scene3D>
      <div className="grid gap-4 rounded-md border border-line bg-panel p-4 sm:grid-cols-2">
        <Slider label="Разрез (плоскость сечения)" value={cut} min={-1.5} max={4} step={0.05} onChange={setCut} />
        <Slider label="Разнести органоиды" value={explode} min={0} max={1} step={0.02} onChange={setExplode} />
        <div className="text-sm text-muted sm:col-span-2">Нажмите на органоид, чтобы прочитать о нём. «Викторина» спрашивает названия — нажимайте на нужную часть.</div>
      </div>
    </div>
  )
}

function Cell({ type, cut, explode }: { type: 'animal' | 'plant'; cut: number; explode: number }) {
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, -1), cut), [cut])
  const clip = [plane]
  const e = (p: [number, number, number], k = 1): [number, number, number] => [p[0] * (1 + explode * 0.9 * k), p[1] * (1 + explode * 0.9 * k) + explode * 0.4, p[2] * (1 + explode * 0.9 * k)]
  const plant = type === 'plant'

  const mitos: [number, number, number, number][] = plant
    ? [[2.2, -0.8, 0.8, 0.6], [-2.3, -0.9, -0.4, 2.1], [1.4, 1.1, -1.1, 1.2]]
    : [[1.9, -0.6, 0.6, 0.6], [-1.6, -1.3, 0.9, 2.1], [0.8, 1.4, -1.1, 1.2], [-0.4, -1.7, -0.9, 0.2]]

  return (
    <group>
      {plant ? (
        <>
          <Part id="wall" anchor={[0, 2.45, 1.6]}>
            <RoundedBox args={[6.8, 4.8, 4.8]} radius={0.5} smoothness={4} scale={1 + explode * 0.25}>
              <PartMaterial color="#7fae5a" transparent opacity={0.35} clippingPlanes={clip} side={THREE.DoubleSide} depthWrite={false} />
            </RoundedBox>
          </Part>
          <Part id="membrane" anchor={[2.9, 1.8, 1.2]}>
            <RoundedBox args={[6.4, 4.4, 4.4]} radius={0.45} smoothness={4} scale={1 + explode * 0.2}>
              <PartMaterial color="#c9e7a8" transparent opacity={0.22} clippingPlanes={clip} side={THREE.DoubleSide} depthWrite={false} />
            </RoundedBox>
          </Part>
        </>
      ) : (
        <Part id="membrane" anchor={[0, 2.85, 1.2]}>
          <mesh scale={[3.2 * (1 + explode * 0.2), 2.7 * (1 + explode * 0.2), 2.9 * (1 + explode * 0.2)]}>
            <sphereGeometry args={[1, 64, 48]} />
            <PartMaterial color="#f2b8a8" transparent opacity={0.28} clippingPlanes={clip} side={THREE.DoubleSide} depthWrite={false} transmission={0.2} />
          </mesh>
        </Part>
      )}

      {/* nucleus */}
      <group position={e(plant ? [-1.2, 0.3, 0.2] : [-0.3, 0.3, 0], 0.4)}>
        <Part id="nucleus" anchor={[0, 1.15, 0]}>
          <mesh>
            <sphereGeometry args={[1, 48, 48]} />
            <PartMaterial color="#8d6cc9" transparent opacity={0.6} clippingPlanes={clip} side={THREE.DoubleSide} />
          </mesh>
        </Part>
        <Part id="nucleolus" anchor={[0.25, 0.55, 0.4]}>
          <mesh position={[0.2, 0.05, 0.2]}>
            <sphereGeometry args={[0.36, 32, 32]} />
            <PartMaterial color="#4b2f7d" />
          </mesh>
        </Part>
      </group>

      {/* ER: wavy sheets around the nucleus */}
      <Part id="er" anchor={plant ? [-2.4, 1.3, 0] : [-1.9, 1.2, 0]} position={e(plant ? [-1.2, 0.3, 0.2] : [-0.3, 0.3, 0], 0.6)}>
        {[1.35, 1.6, 1.85].map((r, i) => (
          <mesh key={r} rotation={[Math.PI / 2 + i * 0.15, 0.3 * i, 0.4]}>
            <torusGeometry args={[r, 0.06, 10, 80, Math.PI * 1.15]} />
            <PartMaterial color="#6fa8dc" />
          </mesh>
        ))}
      </Part>

      {/* Golgi: stacked curved cisternae */}
      <Part id="golgi" anchor={[0, 0.7, 0]} position={e(plant ? [1.4, 1.2, 0.8] : [1.6, 0.9, -0.4])} rotation={[0.2, 0.6, 0.3]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, i * 0.16, 0]} scale={[1 - i * 0.08, 0.35, 1 - i * 0.08]}>
            <torusGeometry args={[0.55, 0.14, 10, 40, Math.PI * 1.2]} />
            <PartMaterial color="#e8a33d" />
          </mesh>
        ))}
      </Part>

      {/* mitochondria */}
      <Part id="mito" anchor={[mitos[0][0], mitos[0][1] + 0.5, mitos[0][2]]}>
        {mitos.map(([x, y, z, r], i) => (
          <group key={i} position={e([x, y, z])} rotation={[r, r * 0.7, r * 1.3]}>
            <mesh>
              <capsuleGeometry args={[0.24, 0.62, 10, 20]} />
              <PartMaterial color="#e06a5a" />
            </mesh>
            {[-0.2, 0, 0.2].map((c) => (
              <mesh key={c} position={[0, c, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.18, 0.025, 6, 20]} />
                <meshStandardMaterial color="#b13f33" />
              </mesh>
            ))}
          </group>
        ))}
      </Part>

      <Ribosomes explode={explode} plant={plant} />

      {!plant && (
        <>
          <Part id="lyso" anchor={[-1.8, 1.5, 1]}>
            {[[-1.8, 1, 1], [1.1, -1.6, 1.1], [2.2, 0.6, 1.2]].map((p, i) => (
              <mesh key={i} position={e(p as [number, number, number])}>
                <sphereGeometry args={[0.22, 24, 24]} />
                <PartMaterial color="#b45cc4" />
              </mesh>
            ))}
          </Part>
          <Part id="centriole" anchor={[0.4, 0.5, 0]} position={e([0.9, -0.3, 1.5])}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.1, 0.1, 0.45, 9]} />
              <PartMaterial color="#5b8f6a" />
            </mesh>
            <mesh position={[0.25, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.45, 9]} />
              <PartMaterial color="#5b8f6a" />
            </mesh>
          </Part>
        </>
      )}

      {plant && (
        <>
          <Part id="vacuole" anchor={[1, 1.3, 0.5]} position={e([1, -0.4, -0.5], 0.4)}>
            <mesh scale={[2, 1.4, 1.5]}>
              <sphereGeometry args={[1, 48, 32]} />
              <PartMaterial color="#9ad0f5" transparent opacity={0.4} depthWrite={false} />
            </mesh>
          </Part>
          <Part id="chloro" anchor={[-2.4, -1, 1.3]}>
            {[[-2.3, -1.2, 1.2], [2.4, 1.3, 1.4], [-2.4, 1.3, -1.2], [2.5, -1.4, -1.3], [0, -1.6, 1.5]].map((p, i) => (
              <group key={i} position={e(p as [number, number, number])} rotation={[i, i * 0.5, i * 0.3]}>
                <mesh scale={[0.6, 0.28, 0.38]}>
                  <sphereGeometry args={[1, 32, 24]} />
                  <PartMaterial color="#3d9a40" />
                </mesh>
                {[-0.25, 0, 0.25].map((x) => (
                  <mesh key={x} position={[x, 0, 0]}>
                    <cylinderGeometry args={[0.12, 0.12, 0.22, 14]} />
                    <meshStandardMaterial color="#1f6b26" />
                  </mesh>
                ))}
              </group>
            ))}
          </Part>
        </>
      )}
      <Cytoplasm plant={plant} />
    </group>
  )
}

function Ribosomes({ explode, plant }: { explode: number; plant: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const N = 160
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = []
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 1.1
      const s = Math.sqrt(1 - u * u)
      out.push(new THREE.Vector3(Math.cos(th) * s * r * (plant ? 1.4 : 1.1), u * r * 0.85, Math.sin(th) * s * r))
    }
    return out
  }, [plant])
  useFrame(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    pts.forEach((p, i) => {
      o.position.copy(p).multiplyScalar(1 + explode * 0.9)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <Part id="ribo" anchor={[pts[0].x, pts[0].y + 0.2, pts[0].z]}>
      <instancedMesh ref={ref} args={[undefined, undefined, N]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <PartMaterial color="#334155" />
      </instancedMesh>
    </Part>
  )
}

function Cytoplasm({ plant }: { plant: boolean }) {
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const n = 500
    const p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      p[i * 3] = (Math.random() - 0.5) * (plant ? 6 : 5.4)
      p[i * 3 + 1] = (Math.random() - 0.5) * (plant ? 4 : 4.4)
      p[i * 3 + 2] = (Math.random() - 0.5) * (plant ? 4 : 4.8)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [plant])
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.1) * 0.1 })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.03} color="#c0a89a" transparent opacity={0.5} depthWrite={false} />
    </points>
  )
}
