import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label } from '../../components/Label3D'
import * as THREE from 'three'
import { Scene3D, Part, PartMaterial, Stick, type PartInfo } from '../../components/Scene3D'
import { Segmented, Slider } from '../../components/Controls'
import { actions } from '../../lib/progress'

/* DNA → mRNA → protein.
   Coding strand is generated as AUG + sense codons + stop. The student
   transcribes the template strand, then the ribosome reads codons. */

const CODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'
const IDX: Record<string, number> = { U: 0, C: 1, A: 2, G: 3 }
export const AA: Record<string, string> = {
  F: 'Фен', L: 'Лей', S: 'Сер', Y: 'Тир', C: 'Цис', W: 'Три', P: 'Про', H: 'Гис', Q: 'Глн', R: 'Арг', I: 'Иле',
  M: 'Мет', T: 'Тре', N: 'Асн', K: 'Лиз', V: 'Вал', A: 'Ала', D: 'Асп', E: 'Глу', G: 'Гли', '*': 'стоп',
}
export const AA_FULL: Record<string, string> = {
  F: 'фенилаланин', L: 'лейцин', S: 'серин', Y: 'тирозин', C: 'цистеин', W: 'триптофан', P: 'пролин', H: 'гистидин', Q: 'глутамин', R: 'аргинин', I: 'изолейцин',
  M: 'метионин', T: 'треонин', N: 'аспарагин', K: 'лизин', V: 'валин', A: 'аланин', D: 'аспарагиновая кислота', E: 'глутаминовая кислота', G: 'глицин', '*': 'стоп-кодон',
}
export const translate = (codon: string) => CODE[16 * IDX[codon[0]] + 4 * IDX[codon[1]] + IDX[codon[2]]]

const BASE_COLOR: Record<string, string> = { A: '#e5735c', T: '#4f9bd1', U: '#a77bc9', G: '#d9b54a', C: '#5fae9b' }
const DNA_PAIR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }
const RNA_OF_TEMPLATE: Record<string, string> = { A: 'U', T: 'A', G: 'C', C: 'G' }

function makeGene(): string {
  const bases = 'UCAG'
  const sense: string[] = []
  while (sense.length < 5) {
    const c = bases[(Math.random() * 4) | 0] + bases[(Math.random() * 4) | 0] + bases[(Math.random() * 4) | 0]
    if (translate(c) !== '*' && c !== 'AUG') sense.push(c)
  }
  const stops = ['UAA', 'UAG', 'UGA']
  return 'AUG' + sense.join('') + stops[(Math.random() * 3) | 0]
}

const PARTS: PartInfo[] = [
  { id: 'backbone', name: 'Сахарофосфатный остов', info: 'Чередование дезоксирибозы и фосфата. Две такие цепи идут антипараллельно: 5′→3′ и 3′→5′.' },
  { id: 'A', name: 'Аденин (A)', info: 'Пурин. В ДНК всегда пара A–T: две водородные связи.' },
  { id: 'T', name: 'Тимин (T)', info: 'Пиримидин. Только в ДНК; в РНК его заменяет урацил (U).' },
  { id: 'G', name: 'Гуанин (G)', info: 'Пурин. Пара G–C держится тремя водородными связями — она прочнее.' },
  { id: 'C', name: 'Цитозин (C)', info: 'Пиримидин. Комплементарен гуанину.' },
]

export default function DNA3D() {
  const [stage, setStage] = useState<'helix' | 'transcribe' | 'translate'>('helix')
  const [mrna, setMrna] = useState(() => 'AUGGCUUGGAAACCCGAUUAA')
  const coding = mrna.replace(/U/g, 'T')
  const template = coding.split('').map((b) => DNA_PAIR[b]).join('')
  const [unzip, setUnzip] = useState(0)
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState<string | null>(null)
  const [codonIdx, setCodonIdx] = useState(0)
  const [protein, setProtein] = useState<string[]>([])
  const [options, setOptions] = useState<string[]>([])
  const [auto, setAuto] = useState(false)
  const [speed, setSpeed] = useState(1)
  const codons = useMemo(() => mrna.match(/.{3}/g) ?? [], [mrna])
  const finished = codonIdx >= codons.length || protein[protein.length - 1] === '*'

  const newGene = () => { setMrna(makeGene()); setTyped(''); setCodonIdx(0); setProtein([]); setWrong(null) }

  // options for the current codon: correct amino acid + 3 decoys
  useEffect(() => {
    if (finished) return
    const right = translate(codons[codonIdx])
    const pool = Object.keys(AA).filter((k) => k !== right)
    const decoys = pool.sort(() => Math.random() - 0.5).slice(0, 3)
    setOptions([right, ...decoys].sort(() => Math.random() - 0.5))
  }, [codonIdx, codons, finished])

  const transcribe = (b: string) => {
    const i = typed.length
    if (i >= template.length) return
    if (RNA_OF_TEMPLATE[template[i]] === b) {
      setTyped(typed + b)
      setWrong(null)
      if (typed.length + 1 === template.length) actions.addXp(15)
    } else setWrong(`Напротив ${template[i]} в РНК ставится ${RNA_OF_TEMPLATE[template[i]]}, а не ${b}. ${template[i] === 'A' ? 'Помните: в РНК вместо T — U.' : ''}`)
  }

  const pick = (aa: string) => {
    if (finished) return
    if (aa === translate(codons[codonIdx])) {
      setProtein((p) => [...p, aa])
      setCodonIdx((c) => c + 1)
      setWrong(null)
      if (aa === '*') actions.addXp(15)
    } else setWrong(`Кодон ${codons[codonIdx]} кодирует ${AA_FULL[translate(codons[codonIdx])]}. Найдите его в таблице генетического кода.`)
  }

  useEffect(() => {
    if (!auto || stage !== 'translate' || finished) return
    const t = setTimeout(() => pick(translate(codons[codonIdx])), 1100 / speed)
    return () => clearTimeout(t)
  })
  useEffect(() => {
    if (!auto || stage !== 'transcribe' || typed.length >= template.length) return
    const t = setTimeout(() => transcribe(RNA_OF_TEMPLATE[template[typed.length]]), 350 / speed)
    return () => clearTimeout(t)
  })

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-bio)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={stage} onChange={(s) => { setStage(s); setWrong(null); setAuto(false) }} options={[{ value: 'helix', label: '1. Двойная спираль' }, { value: 'transcribe', label: '2. Транскрипция' }, { value: 'translate', label: '3. Трансляция' }]} />
        <button className="btn btn-sm" onClick={newGene}>Новый ген</button>
      </div>

      <Scene3D
        camera={stage === 'helix' ? [0, 0, 11] : [0, 1, 10]}
        parts={stage === 'helix' ? PARTS : []}
        quizKey="dna"
        accent="var(--ink-bio)"
        shadows={false}
        autoRotate={stage === 'helix'}
        key={stage}
        tour={stage === 'helix' ? [
          { pos: [0, 0, 11], caption: 'Двойная спираль: два остова снаружи, пары оснований внутри, как ступеньки.' },
          { pos: [4, 0, 2], caption: 'A всегда напротив T, G — напротив C. Это комплементарность.' },
          { pos: [0, 9, 0.5], caption: 'Сверху видно: на один виток приходится 10 пар оснований.' },
        ] : undefined}
      >
        {stage === 'helix' && <Helix coding={coding} template={template} unzip={unzip} />}
        {stage === 'transcribe' && <TranscriptionScene coding={coding} template={template} typed={typed} />}
        {stage === 'translate' && <TranslationScene codons={codons} idx={codonIdx} protein={protein} />}
      </Scene3D>

      {stage === 'helix' && (
        <div className="grid gap-3 rounded-md border border-line bg-panel p-4 sm:grid-cols-2">
          <Slider label="Расплести (фермент геликаза)" value={unzip} min={0} max={1} step={0.01} onChange={setUnzip} />
          <div className="text-sm text-muted">Включите «Подписи» или «Викторину», чтобы проверить, знаете ли вы азотистые основания. Расплетание — первый шаг и репликации, и транскрипции.</div>
        </div>
      )}

      {stage === 'transcribe' && (
        <div className="grid gap-3 rounded-md border border-line bg-panel p-4">
          <SeqRow label="Матричная цепь ДНК 3′→5′" seq={template} cursor={typed.length} />
          <SeqRow label="мРНК 5′→3′" seq={typed.padEnd(template.length, '·')} rna />
          <div className="flex flex-wrap items-center gap-2">
            <span className="ui text-sm text-muted">Следующий нуклеотид мРНК:</span>
            {['A', 'U', 'G', 'C'].map((b) => (
              <button key={b} className="btn min-w-12 font-mono text-base" style={{ borderColor: BASE_COLOR[b] }} onClick={() => transcribe(b)} disabled={typed.length >= template.length}>{b}</button>
            ))}
            <button className={`btn btn-sm ${auto ? 'btn-on' : ''}`} onClick={() => setAuto(!auto)}>{auto ? 'Пауза' : 'Авто'}</button>
            <div className="w-40"><Slider label="Скорость" value={speed} min={0.5} max={4} step={0.5} unit="×" onChange={setSpeed} /></div>
            <button className="btn btn-sm" onClick={() => { setTyped(''); setWrong(null) }}>Заново</button>
          </div>
          {wrong && <div className="ui rounded border border-bad px-3 py-2 text-sm text-bad">{wrong}</div>}
          {typed.length === template.length && <div className="ui pop rounded border border-good px-3 py-2 text-sm">мРНК готова. Она выходит из ядра к рибосоме — переходите к шагу 3.</div>}
        </div>
      )}

      {stage === 'translate' && (
        <div className="grid gap-3 rounded-md border border-line bg-panel p-4 md:grid-cols-[1fr_auto]">
          <div className="grid gap-3">
            <SeqRow label="мРНК по кодонам" seq={codons.join(' ')} rna cursor={finished ? -1 : codonIdx * 4} span={3} />
            <div className="ui text-sm">
              Белок: <b>{protein.length ? protein.map((p) => AA[p]).join(' – ') : '…'}</b>
            </div>
            {!finished ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="ui text-sm text-muted">Кодон <b className="font-mono text-fg">{codons[codonIdx]}</b> кодирует:</span>
                {options.map((o) => <button key={o} className="btn btn-sm" onClick={() => pick(o)}>{AA[o]}</button>)}
                <button className={`btn btn-sm ${auto ? 'btn-on' : ''}`} onClick={() => setAuto(!auto)}>{auto ? 'Пауза' : 'Авто'}</button>
              </div>
            ) : (
              <div className="ui pop rounded border border-good px-3 py-2 text-sm">Стоп-кодон: рибосома отпускает готовый белок из {protein.filter((p) => p !== '*').length} аминокислот.</div>
            )}
            {wrong && <div className="ui rounded border border-bad px-3 py-2 text-sm text-bad">{wrong}</div>}
            <button className="btn btn-sm w-fit" onClick={() => { setCodonIdx(0); setProtein([]); setWrong(null) }}>Начать заново</button>
          </div>
          <CodonTable highlight={finished ? null : codons[codonIdx]} />
        </div>
      )}
    </div>
  )
}

function SeqRow({ label, seq, cursor = -1, rna = false, span = 1 }: { label: string; seq: string; cursor?: number; rna?: boolean; span?: number }) {
  return (
    <div>
      <div className="ui mb-1 text-xs text-muted">{label}</div>
      <div className="overflow-x-auto">
        <div className="flex w-max font-mono text-[15px]">
          {seq.split('').map((b, i) => (
            <span
              key={i}
              className={`inline-flex h-8 w-6 items-center justify-center ${i >= cursor && i < cursor + span && cursor >= 0 ? 'rounded-sm bg-[color-mix(in_oklab,var(--accent)_22%,transparent)] font-bold' : ''}`}
              style={{ color: BASE_COLOR[b] ?? 'var(--c-muted)', borderBottom: rna || b === ' ' || b === '·' ? undefined : `2px solid ${BASE_COLOR[b]}` }}
            >
              {b}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function CodonTable({ highlight }: { highlight: string | null }) {
  const B = ['U', 'C', 'A', 'G']
  return (
    <div className="overflow-x-auto">
      <table className="ui border-collapse text-[11px]">
        <thead>
          <tr><th className="p-1 text-muted">1 \ 2</th>{B.map((b) => <th key={b} className="p-1 font-mono" style={{ color: BASE_COLOR[b] }}>{b}</th>)}</tr>
        </thead>
        <tbody>
          {B.map((a) => (
            <tr key={a}>
              <th className="p-1 font-mono" style={{ color: BASE_COLOR[a] }}>{a}</th>
              {B.map((b) => (
                <td key={b} className="border border-line p-1 align-top">
                  {B.map((c) => {
                    const cod = a + b + c
                    const on = cod === highlight
                    return (
                      <div key={c} className={`whitespace-nowrap px-0.5 ${on ? 'rounded-sm bg-[var(--accent)] text-[var(--c-bg)]' : ''}`}>
                        <span className="font-mono">{cod}</span> {AA[translate(cod)]}
                      </div>
                    )
                  })}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Helix({ coding, template, unzip }: { coding: string; template: string; unzip: number }) {
  const N = coding.length
  const rise = 0.34
  const R = 1
  const items = useMemo(() => Array.from({ length: N }, (_, i) => i), [N])
  return (
    <group rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]}>
      {items.map((i) => {
        const y = (i - (N - 1) / 2) * rise
        const a = (i * 2 * Math.PI) / 10
        const open = Math.max(0, Math.min(1, (unzip * (N + 6) - i) / 6))
        const sep = open * 1.4
        const p1 = new THREE.Vector3(Math.cos(a) * (R + sep), y, Math.sin(a) * (R + sep))
        const p2 = new THREE.Vector3(Math.cos(a + Math.PI * 0.8) * (R + sep), y, Math.sin(a + Math.PI * 0.8) * (R + sep))
        const m1 = p1.clone().lerp(p2, 0.5 - 0.03 - open * 0.25)
        const m2 = p2.clone().lerp(p1, 0.5 - 0.03 - open * 0.25)
        const b1 = coding[i], b2 = template[i]
        return (
          <group key={i}>
            <Part id="backbone" anchor={p1.toArray()}>
              <mesh position={p1}><sphereGeometry args={[0.17, 16, 16]} /><PartMaterial color="#c8ccd6" /></mesh>
              <mesh position={p2}><sphereGeometry args={[0.17, 16, 16]} /><PartMaterial color="#9aa3b5" /></mesh>
            </Part>
            <Part id={b1} anchor={m1.toArray()}>
              <Stick a={p1} b={m1} r={0.09} color={BASE_COLOR[b1]} />
              <mesh position={m1}><sphereGeometry args={[0.1, 10, 10]} /><PartMaterial color={BASE_COLOR[b1]} /></mesh>
            </Part>
            <Part id={b2} anchor={m2.toArray()}>
              <Stick a={p2} b={m2} r={0.09} color={BASE_COLOR[b2]} />
              <mesh position={m2}><sphereGeometry args={[0.1, 10, 10]} /><PartMaterial color={BASE_COLOR[b2]} /></mesh>
            </Part>
            {open < 0.5 && <Stick a={m1} b={m2} r={0.02} color="#e2e8f0" opacity={0.6 - open} />}
          </group>
        )
      })}
      <BackboneLines N={N} rise={rise} R={R} unzip={unzip} />
    </group>
  )
}

function BackboneLines({ N, rise, R, unzip }: { N: number; rise: number; R: number; unzip: number }) {
  const strand = (off: number) => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < N; i++) {
      const y = (i - (N - 1) / 2) * rise
      const a = (i * 2 * Math.PI) / 10 + off
      const open = Math.max(0, Math.min(1, (unzip * (N + 6) - i) / 6))
      const r = R + open * 1.4
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
    }
    return pts
  }
  const s1 = strand(0), s2 = strand(Math.PI * 0.8)
  return (
    <>
      {s1.slice(1).map((p, i) => <Stick key={'a' + i} a={s1[i]} b={p} r={0.06} color="#c8ccd6" />)}
      {s2.slice(1).map((p, i) => <Stick key={'b' + i} a={s2[i]} b={p} r={0.06} color="#9aa3b5" />)}
    </>
  )
}

function Nuc({ p, base, label }: { p: [number, number, number]; base: string; label?: boolean }) {
  return (
    <group position={p}>
      <mesh>
        <boxGeometry args={[0.42, 0.55, 0.3]} />
        <meshStandardMaterial color={BASE_COLOR[base]} roughness={0.5} />
      </mesh>
      {label && <Label center position={[0, 0, 0.2]} style={{ pointerEvents: 'none' }}><div className="ui text-[11px] font-bold text-white">{base}</div></Label>}
    </group>
  )
}

function TranscriptionScene({ coding, template, typed }: { coding: string; template: string; typed: string }) {
  const N = template.length
  const x = (i: number) => (i - (N - 1) / 2) * 0.48
  const pol = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (pol.current) pol.current.position.x += (x(Math.max(0, typed.length - 0.5)) - pol.current.position.x) * Math.min(1, dt * 6)
  })
  return (
    <group>
      {coding.split('').map((b, i) => <Nuc key={'c' + i} p={[x(i), 1.6, 0]} base={b} label />)}
      {template.split('').map((b, i) => <Nuc key={'t' + i} p={[x(i), -0.2, 0]} base={b} label />)}
      {typed.split('').map((b, i) => <Nuc key={'r' + i} p={[x(i), -1.0, 0.25]} base={b} label />)}
      <Stick a={[x(0) - 0.3, 1.95, 0]} b={[x(N - 1) + 0.3, 1.95, 0]} r={0.05} color="#c8ccd6" />
      <Stick a={[x(0) - 0.3, -0.55, 0]} b={[x(N - 1) + 0.3, -0.55, 0]} r={0.05} color="#9aa3b5" />
      {typed.length > 0 && <Stick a={[x(0) - 0.3, -1.35, 0.25]} b={[x(typed.length - 1) + 0.3, -1.35, 0.25]} r={0.05} color="#a77bc9" />}
      <group ref={pol} position={[x(0), -0.6, 0.4]}>
        <mesh scale={[0.9, 0.8, 0.6]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshPhysicalMaterial color="#5a9e6f" transparent opacity={0.35} roughness={0.2} depthWrite={false} />
        </mesh>
        <Label position={[0, -1.1, 0]} center style={{ pointerEvents: 'none' }}><div className="ui whitespace-nowrap text-xs text-muted">РНК-полимераза</div></Label>
      </group>
      <Label position={[x(0) - 0.6, 1.6, 0]} center style={{ pointerEvents: 'none' }}><div className="ui whitespace-nowrap text-xs text-muted">кодирующая</div></Label>
      <Label position={[x(0) - 0.6, -0.2, 0]} center style={{ pointerEvents: 'none' }}><div className="ui whitespace-nowrap text-xs text-muted">матричная</div></Label>
      <Label position={[x(0) - 0.6, -1.0, 0]} center style={{ pointerEvents: 'none' }}><div className="ui whitespace-nowrap text-xs text-muted">мРНК</div></Label>
    </group>
  )
}

function TranslationScene({ codons, idx, protein }: { codons: string[]; idx: number; protein: string[] }) {
  const seq = codons.join('')
  const N = seq.length
  const x = (i: number) => (i - (N - 1) / 2) * 0.42
  const ribo = useRef<THREE.Group>(null)
  const target = x(Math.min(idx, codons.length - 1) * 3 + 1)
  useFrame((_, dt) => {
    if (ribo.current) ribo.current.position.x += (target - ribo.current.position.x) * Math.min(1, dt * 4)
  })
  return (
    <group position={[0, -0.6, 0]}>
      {seq.split('').map((b, i) => <Nuc key={i} p={[x(i), 0, 0]} base={b} label />)}
      <Stick a={[x(0) - 0.3, -0.35, 0]} b={[x(N - 1) + 0.3, -0.35, 0]} r={0.05} color="#a77bc9" />
      <group ref={ribo} position={[x(1), 0, 0]}>
        <mesh position={[0, -0.75, 0]} scale={[1.3, 0.6, 0.9]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshPhysicalMaterial color="#6b7fa8" transparent opacity={0.55} roughness={0.3} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.95, 0]} scale={[1.5, 0.95, 1]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshPhysicalMaterial color="#8a9cc4" transparent opacity={0.45} roughness={0.3} depthWrite={false} />
        </mesh>
        <Label position={[0, -1.6, 0]} center style={{ pointerEvents: 'none' }}><div className="ui whitespace-nowrap text-xs text-muted">рибосома</div></Label>
        {/* growing chain */}
        {protein.filter((p) => p !== '*').map((p, i, arr) => (
          <group key={i} position={[-(arr.length - 1 - i) * 0.55 - 0.2, 2.1 + Math.sin(i) * 0.25, 0]}>
            <mesh>
              <sphereGeometry args={[0.24, 24, 24]} />
              <meshStandardMaterial color={['#e5735c', '#d9b54a', '#5fae9b', '#4f9bd1', '#a77bc9', '#e9a04f'][i % 6]} roughness={0.4} />
            </mesh>
            <Label center position={[0, 0.42, 0]} style={{ pointerEvents: 'none' }}><div className="ui text-[11px] font-semibold text-fg">{AA[p]}</div></Label>
          </group>
        ))}
      </group>
    </group>
  )
}
