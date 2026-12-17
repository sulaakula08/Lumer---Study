import { motion } from 'framer-motion'
import type { VideoLesson } from './types'
import { Show, TexAt, TitleCard, Txt, W, lerp, smooth } from './kit'

const CH = 'var(--ink-chem)'
const E = 'var(--s1)'

/** Bohr-style atom: nucleus with symbol, rings, and `outer` electrons on the last ring. */
function Atom({ x, y, sym, rings, outer, color, r0 = 30, skip = -1, charge }: { x: number; y: number; sym: string; rings: number; outer: number; color: string; r0?: number; skip?: number; charge?: string }) {
  const R = r0 + rings * 22
  return (
    <g>
      {Array.from({ length: rings }, (_, i) => (
        <circle key={i} cx={x} cy={y} r={r0 + (i + 1) * 22} fill="none" stroke="var(--c-border)" strokeWidth={1.4} strokeDasharray={i === rings - 1 ? undefined : '3 4'} />
      ))}
      <circle cx={x} cy={y} r={r0} fill={color} opacity={0.9} />
      <Txt x={x} y={y + 1} size={22} weight={700} color="#fff">{sym}</Txt>
      <g>
        <animateTransform attributeName="transform" type="rotate" from={`0 ${x} ${y}`} to={`360 ${x} ${y}`} dur="40s" repeatCount="indefinite" />
        {Array.from({ length: outer }, (_, i) => {
          if (i === skip) return null
          const a = (i / Math.max(outer, 1)) * Math.PI * 2 - Math.PI / 2
          return <circle key={i} cx={x + R * Math.cos(a)} cy={y + R * Math.sin(a)} r={6} fill={E} />
        })}
      </g>
      {charge && (
        <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
          <circle cx={x + R * 0.78} cy={y - R * 0.78} r={18} fill="var(--c-panel)" stroke={color} strokeWidth={2} />
          <Txt x={x + R * 0.78} y={y - R * 0.78 + 1} size={20} weight={700} color={color}>{charge}</Txt>
        </motion.g>
      )}
    </g>
  )
}

/** A floating ion bubble. */
function Ion({ x, y, label, color, r = 22, drift = true, faded = false, seed = 0 }: { x: number; y: number; label: string; color: string; r?: number; drift?: boolean; faded?: boolean; seed?: number }) {
  return (
    <motion.g
      initial={false}
      animate={{ x, y, opacity: faded ? 0.35 : 1 }}
      transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.g animate={drift ? { x: [0, 6, -4, 0], y: [0, -5, 4, 0] } : { x: 0, y: 0 }} transition={{ duration: 4 + (seed % 3), repeat: Infinity, ease: 'easeInOut', delay: seed * 0.3 }}>
        <circle r={r} fill={color} opacity={0.9} />
        <text fontSize={r * 0.62} fill="#fff" textAnchor="middle" dominantBaseline="middle" fontWeight={700} className="ui">{label}</text>
      </motion.g>
    </motion.g>
  )
}

function Beaker({ x, y, w = 300, h = 260, liquid = 'var(--s1)', level = 0.72, alpha = 0.16 }: { x: number; y: number; w?: number; h?: number; liquid?: string; level?: number; alpha?: number }) {
  const top = y + h * (1 - level)
  return (
    <g>
      <motion.path d={`M${x + 4},${top} H${x + w - 4} V${y + h - 16} Q${x + w - 4},${y + h - 2} ${x + w - 20},${y + h - 2} H${x + 20} Q${x + 4},${y + h - 2} ${x + 4},${y + h - 16} Z`} initial={false} animate={{ fill: liquid, fillOpacity: alpha }} transition={{ duration: 2 }} />
      <path d={`M${x - 10},${y} H${x} V${y + h - 16} Q${x},${y + h + 2} ${x + 20},${y + h + 2} H${x + w - 20} Q${x + w},${y + h + 2} ${x + w},${y + h - 16} V${y} H${x + w + 10}`} fill="none" stroke="var(--c-fg)" strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  )
}

/* ───────────────────────── 1. Химическая связь ───────────────────────── */

export const vBonding: VideoLesson = {
  id: 'v-bonding', subject: 'chemistry', grade: 9, lesson: 'chem-bonding',
  title: 'Химическая связь: кто кому отдаёт электроны',
  summary: 'Ионная и ковалентная связь на анимации: натрий и хлор, водород и хлороводород.',
  scenes: [
    {
      title: 'Зачем атомы соединяются',
      cues: [
        'Почему атомы соединяются друг с другом?',
        'Каждый атом стремится получить устойчивую внешнюю оболочку — как у благородного газа: обычно восемь электронов.',
      ],
      Visual: ({ cue }) => (
        <g>
          <motion.g animate={{ y: cue >= 1 ? -95 : 0, opacity: cue >= 1 ? 0.3 : 1 }} transition={{ duration: 0.9 }}>
            <TitleCard kicker="Химия · 9 класс" title="Химическая связь" sub="ионная · ковалентная" color={CH} />
          </motion.g>
          <Show on={cue >= 1} dy={20}>
            <Atom x={W / 2} y={300} sym="Ne" rings={2} outer={8} color="var(--s3)" r0={24} />
            <Txt x={W / 2 + 140} y={300} size={18} color="var(--s3)" weight={700} anchor="start">8 — устойчиво</Txt>
          </Show>
        </g>
      ),
    },
    {
      title: 'Ионная связь',
      cues: [
        'У натрия на внешнем слое один электрон, а у хлора — семь.',
        'Натрию проще отдать свой единственный электрон, а хлору — забрать его.',
        'Натрий становится положительным ионом, а хлор — отрицательным хлорид-ионом.',
        'Разноимённые ионы притягиваются. Это ионная связь — именно так устроена поваренная соль.',
      ],
      Visual: ({ cue, t }) => {
        const close = cue >= 3 ? smooth(Math.min(1, t * 1.5)) : 0
        const nx = lerp(220, 300, close), cx = lerp(560, 490, close)
        const moving = cue === 1
        const p = moving ? smooth(Math.min(1, t * 1.2)) : cue >= 2 ? 1 : 0
        const R1 = 30 + 3 * 22
        const ex = lerp(nx, cx - 30 - 3 * 22, p)
        const ey = 230 - R1 + Math.sin(p * Math.PI) * -60 + p * R1
        return (
          <g>
            <Atom x={nx} y={230} sym="Na" rings={3} outer={1} color="var(--s2)" skip={p > 0 ? 0 : -1} charge={cue >= 2 ? '+' : undefined} />
            <Atom x={cx} y={230} sym="Cl" rings={3} outer={cue >= 2 ? 8 : 7} color="var(--s3)" charge={cue >= 2 ? '−' : undefined} />
            {p > 0 && p < 1 && <circle cx={ex} cy={ey} r={7} fill={E} stroke="#fff" strokeWidth={2} />}
            <Show on={cue >= 0}>
              <Txt x={nx} y={352} size={18} weight={600}>натрий · 1 e⁻ снаружи</Txt>
              <Txt x={cx} y={352} size={18} weight={600}>хлор · 7 e⁻ снаружи</Txt>
            </Show>
            <Show on={cue >= 3} delay={0.8}>
              <TexAt x={W / 2} y={60} tex={String.raw`\mathrm{Na^{+}\ +\ Cl^{-}\ \longrightarrow\ NaCl}`} size={30} color={CH} />
              <motion.path d={`M${W / 2 - 40},230 H${W / 2 + 40}`} stroke="var(--s4)" strokeWidth={3} strokeDasharray="4 6" animate={{ strokeDashoffset: [0, -20] }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} />
            </Show>
          </g>
        )
      },
    },
    {
      title: 'Ковалентная связь',
      cues: [
        'А если атомы одинаковые? Отдавать электрон никто не хочет.',
        'Тогда атомы делят электроны поровну: два атома водорода образуют общую электронную пару.',
        'Это ковалентная неполярная связь — как в молекулах водорода, кислорода, азота.',
        'У хлороводорода общая пара смещена к хлору: он более электроотрицательный. Такая связь — ковалентная полярная.',
      ],
      Visual: ({ cue, t }) => {
        const join = cue >= 1 ? (cue === 1 ? smooth(Math.min(1, t * 1.4)) : 1) : 0
        const polar = cue >= 3
        const hx1 = lerp(260, 330, join), hx2 = lerp(540, 470, join)
        return (
          <g>
            {!polar ? (
              <g>
                <circle cx={hx1} cy={220} r={70} fill="var(--s1)" fillOpacity={0.1} stroke="var(--s1)" strokeWidth={1.5} />
                <circle cx={hx2} cy={220} r={70} fill="var(--s1)" fillOpacity={0.1} stroke="var(--s1)" strokeWidth={1.5} />
                <circle cx={hx1} cy={220} r={20} fill="var(--s1)" /><Txt x={hx1} y={221} size={18} weight={700} color="#fff">H</Txt>
                <circle cx={hx2} cy={220} r={20} fill="var(--s1)" /><Txt x={hx2} y={221} size={18} weight={700} color="#fff">H</Txt>
                <circle cx={lerp(hx1 + 70, W / 2, join)} cy={lerp(220, 210, join)} r={7} fill="var(--s4)" />
                <circle cx={lerp(hx2 - 70, W / 2, join)} cy={lerp(220, 230, join)} r={7} fill="var(--s4)" />
                <Show on={cue >= 2}>
                  <TexAt x={W / 2} y={360} tex={String.raw`\mathrm{H\!:\!H \quad\ H{-}H \quad\ O{=}O \quad\ N{\equiv}N}`} size={30} w={620} />
                  <Txt x={W / 2} y={80} size={20} weight={700} color="var(--s1)">общая пара — посередине</Txt>
                </Show>
              </g>
            ) : (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
                <circle cx={320} cy={220} r={62} fill="var(--s1)" fillOpacity={0.08} stroke="var(--s1)" strokeWidth={1.5} />
                <circle cx={480} cy={220} r={92} fill="var(--s3)" fillOpacity={0.12} stroke="var(--s3)" strokeWidth={1.5} />
                <circle cx={320} cy={220} r={20} fill="var(--s1)" /><Txt x={320} y={221} size={18} weight={700} color="#fff">H</Txt>
                <circle cx={480} cy={220} r={30} fill="var(--s3)" /><Txt x={480} y={221} size={20} weight={700} color="#fff">Cl</Txt>
                <motion.g initial={{ x: 0 }} animate={{ x: 40 }} transition={{ duration: 1.5, delay: 0.5 }}>
                  <circle cx={400} cy={210} r={7} fill="var(--s4)" />
                  <circle cx={400} cy={230} r={7} fill="var(--s4)" />
                </motion.g>
                <Txt x={300} y={130} size={26} weight={700} color="var(--s1)">δ+</Txt>
                <Txt x={510} y={110} size={26} weight={700} color="var(--s3)">δ−</Txt>
                <Txt x={W / 2} y={360} size={20} weight={600}>пара смещена к более электроотрицательному атому</Txt>
              </motion.g>
            )}
          </g>
        )
      },
    },
    {
      title: 'Как отличить',
      cues: [
        'Итог. Металл плюс неметалл — обычно ионная связь: хлорид натрия, оксид кальция.',
        'Одинаковые неметаллы — ковалентная неполярная: хлор, кислород.',
        'Разные неметаллы — ковалентная полярная: вода, хлороводород. Проверьте себя в интерактивном уроке!',
      ],
      Visual: ({ cue }) => {
        const cards = [
          { t: 'Ионная', s: 'металл + неметалл', ex: String.raw`\mathrm{NaCl,\ CaO}`, c: 'var(--s2)' },
          { t: 'Ковалентная неполярная', s: 'одинаковые неметаллы', ex: String.raw`\mathrm{Cl_2,\ O_2}`, c: 'var(--s1)' },
          { t: 'Ковалентная полярная', s: 'разные неметаллы', ex: String.raw`\mathrm{H_2O,\ HCl}`, c: 'var(--s3)' },
        ]
        return (
          <g>
            {cards.map((k, i) => (
              <motion.g key={i} initial={false} animate={cue >= i ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ type: 'spring', stiffness: 140, damping: 16 }}>
                <rect x={40 + i * 245} y={110} width={225} height={230} rx={16} fill="var(--c-panel-2)" stroke={k.c} strokeWidth={2} />
                <rect x={40 + i * 245} y={110} width={225} height={8} rx={4} fill={k.c} />
                <Txt x={152 + i * 245} y={160} size={i ? 16 : 22} weight={700} color={k.c}>{k.t}</Txt>
                <Txt x={152 + i * 245} y={205} size={15} color="var(--c-muted)">{k.s}</Txt>
                <TexAt x={152 + i * 245} y={270} tex={k.ex} size={28} w={220} />
              </motion.g>
            ))}
          </g>
        )
      },
    },
  ],
}

/* ───────────────────────── 2. Ионный обмен ───────────────────────── */

const ag = 'var(--s4)', no3 = 'var(--s2)', na = 'var(--s1)', cl = 'var(--s3)'

export const vIonExchange: VideoLesson = {
  id: 'v-ion-exchange', subject: 'chemistry', grade: 9, lesson: 'chem-ionexchange',
  title: 'Реакции ионного обмена: что происходит в пробирке',
  summary: 'Диссоциация, осадок хлорида серебра, ионы-«зрители», полное и краткое ионные уравнения.',
  scenes: [
    {
      title: 'Растворение соли',
      cues: [
        'Что на самом деле происходит, когда мы сливаем два раствора?',
        'Когда соль растворяется в воде, она распадается на ионы. Хлорид натрия даёт ионы натрия и хлорид-ионы.',
        'Это называется электролитической диссоциацией.',
      ],
      Visual: ({ cue }) => {
        const pos = [[330, 280], [420, 330], [470, 250], [360, 360], [520, 340], [300, 340]]
        return (
          <g>
            {cue === 0 ? (
              <TitleCard kicker="Химия · 9 класс" title="Ионный обмен" sub="осадок · газ · вода" color={CH} />
            ) : (
              <g>
                <Beaker x={250} y={160} />
                {pos.map(([x, y], i) => {
                  const crystal = [370 + (i % 3) * 30, 372 + Math.floor(i / 3) * 30]
                  const at = cue >= 1 ? [x, y] : crystal
                  return <Ion key={i} x={at[0]} y={at[1]} label={i % 2 ? 'Cl⁻' : 'Na⁺'} color={i % 2 ? cl : na} seed={i} drift={cue >= 1} />
                })}
                <Show on={cue >= 1} delay={0.8}>
                  <TexAt x={W / 2} y={80} tex={String.raw`\mathrm{NaCl \ \longrightarrow\ Na^{+} + Cl^{-}}`} size={32} color={CH} />
                </Show>
                <Show on={cue >= 2}><Txt x={W / 2} y={125} size={17} color="var(--c-muted)">электролитическая диссоциация</Txt></Show>
              </g>
            )}
          </g>
        )
      },
    },
    {
      title: 'Выпадает осадок',
      cues: [
        'Сольём растворы нитрата серебра и хлорида натрия.',
        'Ионы серебра встречают хлорид-ионы и связываются в нерастворимый хлорид серебра — выпадает белый творожистый осадок.',
        'А ионы натрия и нитрат-ионы так и остаются в растворе. В реакции они не участвуют — это ионы-зрители.',
      ],
      Visual: ({ cue }) => {
        const pairs = [0, 1, 2]
        const react = cue >= 1
        return (
          <g>
            <Beaker x={220} y={110} w={360} h={250} level={0.8} />
            {react && (
              <motion.ellipse cx={400} cy={346} rx={0} ry={10} fill="#f4f1ea" initial={{ rx: 0 }} animate={{ rx: 130 }} transition={{ duration: 2, delay: 1.2 }} />
            )}
            {pairs.map((i) => {
              const ax = 280 + i * 100, ay = 180 + (i % 2) * 30
              const px = 340 + i * 45, py = 334 - (i % 2) * 10
              return (
                <g key={i}>
                  <Ion x={react ? px - 12 : ax} y={react ? py : ay} label="Ag⁺" color={ag} r={20} seed={i} drift={!react} />
                  <Ion x={react ? px + 12 : ax + 40} y={react ? py : ay + 85} label="Cl⁻" color={cl} r={20} seed={i + 3} drift={!react} />
                  <Ion x={ax + 20} y={ay + 55 + (react ? -20 : 0)} label="NO₃⁻" color={no3} r={22} seed={i + 6} faded={cue >= 2} />
                  <Ion x={ax - 25} y={ay + 110 + (react ? -30 : 0)} label="Na⁺" color={na} r={20} seed={i + 9} faded={cue >= 2} />
                </g>
              )
            })}
            <Show on={cue >= 1} delay={1.6}>
              <TexAt x={W / 2} y={70} tex={String.raw`\mathrm{Ag^{+} + Cl^{-} \longrightarrow AgCl\!\downarrow}`} size={30} color={CH} />
            </Show>
            <Show on={cue >= 2}>
              <Txt x={680} y={240} size={17} weight={700} color="var(--c-muted)" anchor="middle">ионы-зрители</Txt>
              <Txt x={680} y={265} size={15} color="var(--c-muted)" anchor="middle">Na⁺ и NO₃⁻</Txt>
            </Show>
          </g>
        )
      },
    },
    {
      title: 'Ионные уравнения',
      cues: [
        'Запишем полное ионное уравнение: все растворимые вещества — в виде ионов.',
        'Ионы-зрители есть и слева, и справа. Сокращаем их.',
        'Остаётся краткое ионное уравнение: ион серебра плюс хлорид-ион дают хлорид серебра.',
        'Запомните: реакция обмена идёт до конца, если выпадает осадок, выделяется газ или образуется вода.',
      ],
      Visual: ({ cue }) => {
        const x = (s: string) => (cue >= 1 ? String.raw`\cancel{${s}}` : s)
        return (
          <g>
            <Show on><TexAt x={W / 2} y={70} tex={String.raw`\mathrm{AgNO_3 + NaCl \longrightarrow AgCl\!\downarrow + NaNO_3}`} size={28} color="var(--c-muted)" w={760} /></Show>
            <Show on={cue >= 0} delay={0.3}>
              <TexAt x={W / 2} y={160} tex={String.raw`\mathrm{Ag^{+} + ${x('NO_3^{-}')} + ${x('Na^{+}')} + Cl^{-} \longrightarrow AgCl\!\downarrow + ${x('Na^{+}')} + ${x('NO_3^{-}')}}`} size={26} w={780} />
            </Show>
            <Show on={cue >= 2} dy={16}>
              <rect x={W / 2 - 210} y={205} width={420} height={80} rx={14} fill="color-mix(in oklab, var(--ink-chem) 12%, transparent)" stroke={CH} strokeWidth={1.5} />
              <TexAt x={W / 2} y={246} tex={String.raw`\mathrm{Ag^{+} + Cl^{-} \longrightarrow AgCl\!\downarrow}`} size={32} />
            </Show>
            {['осадок ↓', 'газ ↑', 'вода H₂O'].map((s, i) => (
              <Show key={s} on={cue >= 3} delay={i * 0.3}>
                <rect x={130 + i * 190} y={325} width={160} height={58} rx={29} fill="var(--c-panel-2)" stroke={['var(--s4)', 'var(--s1)', 'var(--s3)'][i]} strokeWidth={2} />
                <Txt x={210 + i * 190} y={355} size={20} weight={700}>{s}</Txt>
              </Show>
            ))}
          </g>
        )
      },
    },
  ],
}

/* ───────────────────────── 3. ОВР ───────────────────────── */

export const vRedox: VideoLesson = {
  id: 'v-redox', subject: 'chemistry', grade: 9, lesson: 'chem-redox',
  title: 'Окислительно-восстановительные реакции',
  summary: 'Степени окисления, цинк в растворе медного купороса и электронный баланс.',
  scenes: [
    {
      title: 'Степень окисления',
      cues: [
        'Окислительно-восстановительные реакции — это реакции, в которых электроны переходят от одних атомов к другим.',
        'Чтобы следить за электронами, используют степень окисления — условный заряд атома, как если бы все связи были ионными.',
        'У простых веществ она равна нулю. А в соединении сумма степеней окисления всегда равна нулю.',
      ],
      Visual: ({ cue }) => (
        <g>
          <motion.g animate={{ y: cue >= 1 ? -95 : 0, opacity: cue >= 1 ? 0.3 : 1 }} transition={{ duration: 0.9 }}>
            <TitleCard kicker="Химия · 9 класс" title="ОВР" sub="окислитель · восстановитель · баланс" color={CH} />
          </motion.g>
          <Show on={cue >= 1}>
            <TexAt x={W / 2} y={250} tex={String.raw`\overset{0}{\mathrm{Zn}} \qquad \overset{0}{\mathrm{O_2}} \qquad \overset{+2}{\mathrm{Cu}}\overset{+6}{\mathrm{S}}\overset{-2}{\mathrm{O_4}}`} size={38} w={700} />
          </Show>
          <Show on={cue >= 2}>
            <TexAt x={W / 2} y={350} tex={String.raw`(+2) + (+6) + 4\cdot(-2) = 0 \ \checkmark`} size={28} color={CH} w={700} />
          </Show>
        </g>
      ),
    },
    {
      title: 'Цинк и медь',
      cues: [
        'Опустим цинковую пластинку в синий раствор сульфата меди.',
        'Атом цинка отдаёт два электрона и становится ионом цинка. Отдача электронов — это окисление, а цинк — восстановитель.',
        'Ион меди принимает эти два электрона и превращается в атом меди. Это восстановление, а ион меди — окислитель.',
        'Пластинка покрывается красной медью, а синий раствор постепенно бледнеет.',
      ],
      Visual: ({ cue, t }) => {
        const p = cue === 1 ? smooth(Math.min(1, t * 1.3)) : cue >= 2 ? 1 : 0
        const q = cue === 2 ? smooth(Math.min(1, t * 1.3)) : cue >= 3 ? 1 : 0
        const blue = cue >= 3 ? 0.05 : 0.22
        return (
          <g>
            <Beaker x={120} y={130} w={300} h={270} liquid="#2e7dd7" alpha={blue} />
            <rect x={245} y={90} width={48} height={280} rx={4} fill="#9aa3ad" />
            <motion.rect x={243} y={190} width={52} height={180} rx={4} fill="#c0602e" initial={false} animate={{ opacity: cue >= 3 ? 0.9 : 0 }} transition={{ duration: 2.5 }} />
            <Txt x={269} y={75} size={16} weight={700}>Zn</Txt>
            {/* zoom bubble */}
            <circle cx={600} cy={240} r={150} fill="var(--c-panel-2)" stroke="var(--c-border)" strokeWidth={2} />
            <line x1={295} y1={260} x2={452} y2={226} stroke="var(--c-border)" strokeDasharray="4 4" />
            <g>
              <circle cx={530} cy={240} r={32} fill="#9aa3ad" />
              <Txt x={530} y={241} size={18} weight={700} color="#fff">{p >= 1 ? 'Zn²⁺' : 'Zn'}</Txt>
              <circle cx={680} cy={240} r={30} fill={q >= 1 ? '#c0602e' : '#2e7dd7'} />
              <Txt x={680} y={241} size={18} weight={700} color="#fff">{q >= 1 ? 'Cu' : 'Cu²⁺'}</Txt>
              {[0, 1].map((i) => {
                const sx = 530 + 44, sy = 225 + i * 30
                const mx = 605, my = 160 + i * 160
                const fx = 680 - 42, fy = 225 + i * 30
                const pos = q > 0 ? { x: lerp(mx, fx, q), y: lerp(my, fy, q) } : { x: lerp(sx, mx, p), y: lerp(sy, my, p) }
                return <circle key={i} cx={pos.x} cy={pos.y} r={8} fill={E} stroke="#fff" strokeWidth={2} opacity={cue >= 1 ? 1 : 0} />
              })}
            </g>
            <Show on={cue >= 1} delay={0.4}>
              <Txt x={530} y={300} size={15} weight={700} color="var(--bad)">окисление</Txt>
              <Txt x={530} y={320} size={13} color="var(--c-muted)">восстановитель</Txt>
            </Show>
            <Show on={cue >= 2} delay={0.4}>
              <Txt x={680} y={300} size={15} weight={700} color="var(--good)">восстановление</Txt>
              <Txt x={680} y={320} size={13} color="var(--c-muted)">окислитель</Txt>
            </Show>
            <Show on={cue >= 3} delay={0.8}>
              <TexAt x={W / 2} y={428} tex={String.raw`\mathrm{Zn + CuSO_4 \longrightarrow ZnSO_4 + Cu}`} size={24} color={CH} w={600} />
            </Show>
          </g>
        )
      },
    },
    {
      title: 'Электронный баланс',
      cues: [
        'Запишем электронный баланс.',
        { say: 'Цинк ноль минус два электрона — цинк плюс два. Это процесс окисления.', cap: 'Zn⁰ − 2e⁻ → Zn⁺² — окисление' },
        { say: 'Медь плюс два плюс два электрона — медь ноль. Это восстановление.', cap: 'Cu⁺² + 2e⁻ → Cu⁰ — восстановление' },
        'Отдано столько же электронов, сколько принято, — значит, коэффициенты равны единице.',
        'Подсказка для запоминания: восстановитель отдаёт электроны, окислитель — отнимает. Потренируйтесь в уроке!',
      ],
      Visual: ({ cue }) => (
        <g>
          <Show on><Txt x={W / 2} y={60} size={30} serif weight={600}>Электронный баланс</Txt></Show>
          <Show on={cue >= 1} dx={-20} dy={0}>
            <TexAt x={250} y={150} tex={String.raw`\overset{0}{\mathrm{Zn}} - 2e^- \longrightarrow \overset{+2}{\mathrm{Zn}}`} size={32} w={420} />
            <Txt x={560} y={150} size={18} weight={700} color="var(--bad)" anchor="start">окисление</Txt>
          </Show>
          <Show on={cue >= 2} dx={-20} dy={0}>
            <TexAt x={250} y={235} tex={String.raw`\overset{+2}{\mathrm{Cu}} + 2e^- \longrightarrow \overset{0}{\mathrm{Cu}}`} size={32} w={420} />
            <Txt x={560} y={235} size={18} weight={700} color="var(--good)" anchor="start">восстановление</Txt>
          </Show>
          <Show on={cue >= 3}>
            <line x1={480} x2={480} y1={115} y2={270} stroke="var(--c-border)" strokeWidth={2} />
            <Txt x={505} y={150} size={22} weight={700} color={CH}>1</Txt>
            <Txt x={505} y={235} size={22} weight={700} color={CH}>1</Txt>
            <Txt x={460} y={192} size={18} color="var(--c-muted)" anchor="end">2e⁻ = 2e⁻</Txt>
          </Show>
          <Show on={cue >= 4}>
            <rect x={130} y={320} width={540} height={80} rx={14} fill="color-mix(in oklab, var(--ink-chem) 12%, transparent)" stroke={CH} strokeWidth={1.5} />
            <Txt x={W / 2} y={347} size={19} weight={700}>Восстановитель — отдаёт e⁻ (окисляется)</Txt>
            <Txt x={W / 2} y={375} size={19} weight={700}>Окислитель — отнимает e⁻ (восстанавливается)</Txt>
          </Show>
        </g>
      ),
    },
  ],
}

export const CHEM_VIDEOS = [vBonding, vIonExchange, vRedox]
