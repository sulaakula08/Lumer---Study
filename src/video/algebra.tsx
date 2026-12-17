import { motion } from 'framer-motion'
import type { VideoLesson } from './types'
import { Axes, Dot, Draw, Show, TexAt, TitleCard, Txt, W, frame, lerp, smooth } from './kit'

const M = 'var(--ink-math)'
const A = 'var(--s1)'
const B = 'var(--s3)'
const num = (v: number, d = 1) => (+v.toFixed(d)).toString().replace('.', '{,}')

/* ───────────────────────── 1. Квадратные уравнения ───────────────────────── */

export const vQuadratic: VideoLesson = {
  id: 'v-quadratic', subject: 'math', grade: 9, lesson: 'math-quadratic',
  title: 'Квадратные уравнения: всё главное',
  summary: 'Парабола и корни, дискриминант в движении, формула корней и теорема Виета.',
  scenes: [
    {
      title: 'Знакомство',
      cues: [
        'Привет! Сегодня разберёмся с квадратными уравнениями — быстро и наглядно.',
        { say: 'Квадратное уравнение выглядит так: а икс квадрат, плюс бэ икс, плюс цэ, равно нулю. Главное условие — а не равно нулю.', cap: 'Квадратное уравнение: ax² + bx + c = 0, где a ≠ 0.' },
      ],
      Visual: ({ cue }) => (
        <g>
          <motion.g animate={{ y: cue >= 1 ? -70 : 0, opacity: cue >= 1 ? 0.35 : 1 }} transition={{ duration: 0.9 }}>
            <TitleCard kicker="Алгебра · 9 класс" title="Квадратные уравнения" sub="дискриминант · формула корней · Виета" color={M} />
          </motion.g>
          <Show on={cue >= 1} dy={20}>
            <TexAt x={W / 2} y={330} tex={String.raw`{\color{#ff6b6b}a}x^2 + {\color{#338ced}b}x + {\color{#00a888}c} = 0`} size={44} />
            <TexAt x={W / 2} y={395} tex={String.raw`a \neq 0`} size={24} color="var(--c-muted)" />
          </Show>
        </g>
      ),
    },
    {
      title: 'Корни на графике',
      cues: [
        { say: 'Каждому такому уравнению соответствует парабола: игрек равно а икс квадрат плюс бэ икс плюс цэ.', cap: 'Каждому уравнению соответствует парабола y = ax² + bx + c.' },
        'Решить уравнение — значит найти, где парабола пересекает ось икс.',
        { say: 'Например, у параболы икс квадрат минус пять икс плюс шесть таких точек две: икс равно двум и икс равно трём.', cap: 'У параболы y = x² − 5x + 6 две такие точки: x = 2 и x = 3.' },
      ],
      Visual: ({ cue }) => {
        const x0 = -1.5, x1 = 6.5, y0 = -1.5, y1 = 8
        const { X, Y, path } = frame(x0, x1, y0, y1)
        return (
          <g>
            <Axes X={X} Y={Y} x0={x0} x1={x1} y0={y0} y1={y1} />
            <Draw d={path((x) => x * x - 5 * x + 6)} on color={M} w={3.5} dur={1.6} />
            <Show on={cue >= 1}>
              <motion.line x1={X(x0)} x2={X(x1)} y1={Y(0)} y2={Y(0)} stroke={A} strokeWidth={5} strokeLinecap="round" animate={{ opacity: [0.25, 0.7, 0.25] }} transition={{ duration: 1.6, repeat: Infinity }} />
              <Txt x={X(x1) - 6} y={Y(0) - 18} anchor="end" color={A} size={15} weight={700}>y = 0</Txt>
            </Show>
            <Dot x={X(2)} y={Y(0)} r={9} color={A} on={cue >= 2} />
            <Dot x={X(3)} y={Y(0)} r={9} color={A} on={cue >= 2} />
            <Show on={cue >= 2} delay={0.3}>
              <TexAt x={X(2) - 8} y={Y(0) + 36} tex="x_1 = 2" size={22} align="end" w={160} />
              <TexAt x={X(3) + 8} y={Y(0) + 36} tex="x_2 = 3" size={22} align="start" w={160} />
            </Show>
            <TexAt x={X(4.6)} y={Y(7)} tex="y = x^2 - 5x + 6" size={24} color={M} />
          </g>
        )
      },
    },
    {
      title: 'Дискриминант',
      cues: [
        { say: 'Сколько будет корней, подскажет дискриминант: дэ равно бэ квадрат минус четыре а цэ.', cap: 'Число корней подскажет дискриминант: D = b² − 4ac.' },
        { say: 'Возьмём параболу икс квадрат минус четыре икс плюс цэ и будем поднимать её, увеличивая цэ.', cap: 'Возьмём параболу y = x² − 4x + c и будем поднимать её, увеличивая c.' },
        'Пока дискриминант положительный — корней два.',
        'Ровно ноль — парабола касается оси. Корень один.',
        'Отрицательный — парабола висит над осью, и корней нет.',
      ],
      Visual: ({ cue, t }) => {
        const x0 = -1.2, x1 = 5.2, y0 = -5, y1 = 9
        const { X, Y, path } = frame(x0, x1, y0, y1, { l: 60, r: 500, t: 40, b: 410 })
        const s = smooth(t)
        const c = cue <= 0 ? 0 : cue === 1 ? lerp(0, 2, s) : cue === 2 ? 2 : cue === 3 ? lerp(2, 4, s) : lerp(4, 6.5, s)
        const D = 16 - 4 * c
        const col = D > 0.05 ? 'var(--good)' : D < -0.05 ? 'var(--bad)' : 'var(--s4)'
        const roots = D >= -0.001 ? [2 - Math.sqrt(Math.max(0, D)) / 2, 2 + Math.sqrt(Math.max(0, D)) / 2] : []
        return (
          <g>
            <Axes X={X} Y={Y} x0={x0} x1={x1} y0={y0} y1={y1} />
            <path d={path((x) => x * x - 4 * x + c)} fill="none" stroke={M} strokeWidth={3.5} />
            {roots.map((r, i) => <circle key={i} cx={X(r)} cy={Y(0)} r={8} fill={col} />)}
            <TexAt x={650} y={70} tex="D = b^2 - 4ac" size={30} />
            <Show on={cue >= 1}>
              <TexAt x={650} y={140} tex={`y = x^2 - 4x + ${num(c)}`} size={24} color={M} />
              <TexAt x={650} y={205} tex={`D = 16 - 4\\cdot ${num(c)} = ${num(D)}`} size={24} />
              <motion.rect x={545} y={250} width={210} height={70} rx={10} fill="none" stroke={col} strokeWidth={2} animate={{ stroke: col }} />
              <Txt x={650} y={285} size={22} weight={700} color={col}>
                {D > 0.05 ? 'D > 0 · два корня' : D < -0.05 ? 'D < 0 · корней нет' : 'D = 0 · один корень'}
              </Txt>
            </Show>
          </g>
        )
      },
    },
    {
      title: 'Формула корней',
      cues: [
        'Если дискриминант не отрицательный, корни находятся по формуле:',
        { say: 'икс равен: минус бэ, плюс-минус корень из дэ, делённое на два а.', cap: 'x = (−b ± √D) / 2a' },
        { say: 'Решим уравнение: два икс квадрат минус три икс минус два равно нулю.', cap: 'Решим: 2x² − 3x − 2 = 0.' },
        { say: 'Дискриминант: девять плюс шестнадцать — двадцать пять. Корень из него — пять.', cap: 'D = 9 + 16 = 25, √D = 5.' },
        { say: 'Икс равен: три плюс-минус пять, делённое на четыре. Получаем два и минус одну вторую.', cap: 'x = (3 ± 5)/4 → x₁ = 2, x₂ = −½.' },
      ],
      Visual: ({ cue }) => (
        <g>
          <Show on={cue >= 0}><Txt x={W / 2} y={60} size={18} color="var(--c-muted)">формула корней</Txt></Show>
          <Show on={cue >= 1} dy={16}>
            <rect x={W / 2 - 200} y={82} width={400} height={96} rx={14} fill="color-mix(in oklab, var(--ink-math) 10%, transparent)" stroke={M} strokeWidth={1.5} />
            <TexAt x={W / 2} y={130} tex={String.raw`x_{1,2} = \dfrac{-b \pm \sqrt{D}}{2a}`} size={36} />
          </Show>
          <Show on={cue >= 2}><TexAt x={W / 2} y={232} tex="2x^2 - 3x - 2 = 0" size={30} color={M} /></Show>
          <Show on={cue >= 3}><TexAt x={W / 2} y={295} tex={String.raw`D = (-3)^2 - 4\cdot 2\cdot(-2) = 25,\quad \sqrt D = 5`} size={26} w={700} /></Show>
          <Show on={cue >= 4}>
            <TexAt x={W / 2} y={365} tex={String.raw`x = \dfrac{3 \pm 5}{4}\ \Rightarrow\ {\color{#00a888}x_1 = 2},\ \ {\color{#00a888}x_2 = -\tfrac12}`} size={28} w={700} />
          </Show>
        </g>
      ),
    },
    {
      title: 'Теорема Виета',
      cues: [
        'А для приведённого уравнения есть короткий путь — теорема Виета.',
        { say: 'Если икс квадрат плюс пэ икс плюс ку равно нулю, то сумма корней равна минус пэ, а произведение — ку.', cap: 'x² + px + q = 0  ⇒  x₁ + x₂ = −p,  x₁·x₂ = q' },
        { say: 'Для уравнения икс квадрат минус семь икс плюс десять ищем два числа: в сумме семь, в произведении десять.', cap: 'x² − 7x + 10 = 0: сумма 7, произведение 10.' },
        'Это два и пять! Уравнение решено устно, без дискриминанта.',
        'Теперь попробуйте сами — в интерактивном уроке и тренажёре. Удачи!',
      ],
      Visual: ({ cue }) => (
        <g>
          <Show on={cue >= 0}><Txt x={W / 2} y={60} size={34} serif weight={600}>Теорема Виета</Txt></Show>
          <Show on={cue >= 1}>
            <TexAt x={W / 2} y={125} tex="x^2 + px + q = 0" size={28} color="var(--c-muted)" />
            <TexAt x={W / 2} y={180} tex={String.raw`x_1 + x_2 = -p \qquad x_1 \cdot x_2 = q`} size={32} w={600} />
          </Show>
          <Show on={cue >= 2}><TexAt x={W / 2} y={250} tex="x^2 - 7x + 10 = 0" size={28} color={M} /></Show>
          {[2, 5].map((n, i) => (
            <motion.g key={n} initial={false} animate={cue >= 3 ? { opacity: 1, y: 0, rotate: 0 } : { opacity: 0, y: 30, rotate: i ? 8 : -8 }} transition={{ type: 'spring', stiffness: 160, damping: 14, delay: i * 0.25 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <rect x={W / 2 - 130 + i * 160} y={295} width={100} height={80} rx={14} fill="var(--c-panel-2)" stroke={B} strokeWidth={2.5} />
              <Txt x={W / 2 - 80 + i * 160} y={336} size={40} serif weight={700}>{n}</Txt>
            </motion.g>
          ))}
          <Show on={cue >= 3} delay={0.7}>
            <Txt x={W / 2} y={405} size={18} color={B} weight={600}>2 + 5 = 7 ✓     2 · 5 = 10 ✓</Txt>
          </Show>
        </g>
      ),
    },
  ],
}

/* ───────────────────────── 2. Метод интервалов ───────────────────────── */

const IL = { x0: -6.5, x1: 7.5, l: 50, r: 750, y: 250 }
const IX = (x: number) => IL.l + ((x - IL.x0) / (IL.x1 - IL.x0)) * (IL.r - IL.l)

export const vIntervals: VideoLesson = {
  id: 'v-intervals', subject: 'math', grade: 9, lesson: 'math-intervals',
  title: 'Метод интервалов: змейка знаков',
  summary: 'Нули числителя и знаменателя, чередование знаков и ловушка с чётной степенью.',
  scenes: [
    {
      title: 'Задача',
      cues: [
        'Метод интервалов — главный инструмент для неравенств с дробями и скобками.',
        { say: 'Решим неравенство: икс плюс три, умножить на икс минус один в квадрате, делённое на икс минус четыре, больше или равно нулю.', cap: 'Решим: (x + 3)(x − 1)² / (x − 4) ≥ 0' },
      ],
      Visual: ({ cue }) => (
        <g>
          <motion.g animate={{ y: cue >= 1 ? -80 : 0, opacity: cue >= 1 ? 0.3 : 1 }} transition={{ duration: 0.9 }}>
            <TitleCard kicker="Алгебра · 9 класс" title="Метод интервалов" sub="как решить любое рациональное неравенство" color={M} />
          </motion.g>
          <Show on={cue >= 1} dy={20}>
            <TexAt x={W / 2} y={340} tex={String.raw`\dfrac{(x+3)(x-1)^2}{x-4} \ \ge\ 0`} size={42} />
          </Show>
        </g>
      ),
    },
    {
      title: 'Нули на прямой',
      cues: [
        'Сначала найдём, где множители обращаются в ноль: минус три, один и четыре. Отметим их на прямой.',
        'Нули числителя закрашиваем — знак нестрогий, значит, они входят в ответ.',
        'А нуль знаменателя всегда выкалываем: на ноль делить нельзя.',
      ],
      Visual: ({ cue }) => (
        <g>
          <TexAt x={W / 2} y={70} tex={String.raw`\dfrac{(x+3)(x-1)^2}{x-4} \ge 0`} size={28} color="var(--c-muted)" />
          <Draw d={`M${IL.l},${IL.y}H${IL.r}`} on w={2} color="var(--c-muted)" dur={0.8} />
          <path d={`M${IL.r - 10},${IL.y - 6}L${IL.r},${IL.y}L${IL.r - 10},${IL.y + 6}`} fill="none" stroke="var(--c-muted)" strokeWidth={2} />
          {[-3, 1, 4].map((p, i) => {
            const den = p === 4
            const filled = cue >= 1 && !den
            const hollow = cue >= 2 && den
            const col = den && cue >= 2 ? 'var(--bad)' : filled ? M : 'var(--c-fg)'
            return (
              <g key={p}>
                <Dot x={IX(p)} y={IL.y} r={9} color={col} hollow={hollow || (!filled && !den) || (den && cue < 2)} on={cue >= 0} />
                <Show on delay={0.2 + i * 0.25}><Txt x={IX(p)} y={IL.y + 34} size={20} weight={700}>{p}</Txt></Show>
              </g>
            )
          })}
          <Show on={cue >= 1}><Txt x={IX(-1)} y={IL.y + 90} size={16} color={M}>● нули числителя — входят</Txt></Show>
          <Show on={cue >= 2}><Txt x={IX(4.6)} y={IL.y + 90} size={16} color="var(--bad)">○ нуль знаменателя — выколот</Txt></Show>
        </g>
      ),
    },
    {
      title: 'Змейка знаков',
      cues: [
        'Теперь знаки. Справа от четвёрки все скобки положительны — ставим плюс.',
        'Через четвёрку знак меняется: минус.',
        'А через единицу — нет! Скобка в квадрате не меняет знак, змейка отскакивает от оси.',
        'Через минус три знак снова меняется — плюс.',
      ],
      Visual: ({ cue }) => {
        const y = IL.y
        const segs = [
          `M${IX(7.2)},${y - 70} Q${IX(5)},${y - 75} ${IX(4)},${y}`,
          `M${IX(4)},${y} Q${IX(2.5)},${y + 110} ${IX(1)},${y}`,
          `M${IX(1)},${y} Q${IX(-1)},${y + 110} ${IX(-3)},${y}`,
          `M${IX(-3)},${y} Q${IX(-4.6)},${y - 110} ${IX(-6.2)},${y - 70}`,
        ]
        const signs: [number, string, number][] = [[5.8, '+', -1], [2.5, '−', 1], [-1, '−', 1], [-4.8, '+', -1]]
        return (
          <g>
            <line x1={IL.l} x2={IL.r} y1={y} y2={y} stroke="var(--c-muted)" strokeWidth={2} />
            {[-3, 1].map((p) => <circle key={p} cx={IX(p)} cy={y} r={8} fill={M} />)}
            <circle cx={IX(4)} cy={y} r={8} fill="var(--c-panel)" stroke="var(--bad)" strokeWidth={2.5} />
            {[-3, 1, 4].map((p) => <Txt key={p} x={IX(p)} y={y + 30} size={18} weight={700}>{p}</Txt>)}
            {segs.map((d, i) => <Draw key={i} d={d} on={cue >= i} color={A} w={3.5} dur={1.1} />)}
            {signs.map(([x, s, dir], i) => (
              <Show key={i} on={cue >= i} delay={0.6}>
                <Txt x={IX(x)} y={y + dir * 70} size={40} weight={700} color={s === '+' ? 'var(--good)' : 'var(--bad)'}>{s}</Txt>
              </Show>
            ))}
            <Show on={cue === 2} delay={0.9}>
              <motion.circle cx={IX(1)} cy={y} r={26} fill="none" stroke="var(--s4)" strokeWidth={3} animate={{ r: [22, 32, 22] }} transition={{ duration: 1.2, repeat: Infinity }} />
              <TexAt x={IX(1)} y={y - 60} tex="(x-1)^2 \ge 0" size={22} color="var(--s4)" w={220} />
            </Show>
          </g>
        )
      },
    },
    {
      title: 'Ответ',
      cues: [
        'Нам нужны промежутки с плюсом и закрашенные точки.',
        'Ответ: от минус бесконечности до минус трёх включительно, отдельная точка один, и от четырёх до бесконечности.',
        'Запомните: точку один часто теряют. Знак ноль тоже удовлетворяет неравенству «больше или равно»!',
      ],
      Visual: ({ cue }) => {
        const y = 210
        return (
          <g>
            <line x1={IL.l} x2={IL.r} y1={y} y2={y} stroke="var(--c-muted)" strokeWidth={2} />
            <motion.rect y={y - 14} height={28} rx={6} fill="var(--good)" opacity={0.25} initial={false} animate={{ x: IL.l, width: cue >= 0 ? IX(-3) - IL.l : 0 }} transition={{ duration: 1 }} />
            <motion.rect y={y - 14} height={28} rx={6} fill="var(--good)" opacity={0.25} initial={false} animate={{ x: IX(4), width: cue >= 0 ? IL.r - IX(4) : 0 }} transition={{ duration: 1, delay: 0.3 }} />
            {[-3, 1].map((p) => <circle key={p} cx={IX(p)} cy={y} r={9} fill="var(--good)" />)}
            <circle cx={IX(4)} cy={y} r={9} fill="var(--c-panel)" stroke="var(--bad)" strokeWidth={2.5} />
            {[-3, 1, 4].map((p) => <Txt key={p} x={IX(p)} y={y + 32} size={18} weight={700}>{p}</Txt>)}
            <Show on={cue >= 1} dy={16}>
              <TexAt x={W / 2} y={330} tex={String.raw`x \in (-\infty;\,-3] \,\cup\, \{1\} \,\cup\, (4;\,+\infty)`} size={34} w={760} />
            </Show>
            <Show on={cue >= 2}>
              <motion.circle cx={IX(1)} cy={y} r={20} fill="none" stroke="var(--s4)" strokeWidth={3} animate={{ r: [18, 28, 18] }} transition={{ duration: 1.2, repeat: Infinity }} />
              <Txt x={IX(1)} y={y - 46} size={16} color="var(--s4)" weight={700}>не потеряйте!</Txt>
            </Show>
          </g>
        )
      },
    },
  ],
}

/* ───────────────────────── 3. Прогрессии ───────────────────────── */

export const vProgressions: VideoLesson = {
  id: 'v-progressions', subject: 'math', grade: 9, lesson: 'math-progressions',
  title: 'Прогрессии и трюк Гаусса',
  summary: 'Сумма арифметической прогрессии на картинке и бесконечная сумма, которая равна единице.',
  scenes: [
    {
      title: 'Легенда',
      cues: [
        'Есть легенда: учитель дал классу задание сложить все числа от одного до ста, чтобы занять урок.',
        'А маленький Карл Гаусс ответил через минуту: пять тысяч пятьдесят. Как он это сделал?',
      ],
      Visual: ({ cue }) => (
        <g>
          <TitleCard kicker="Алгебра · 9 класс" title="Прогрессии" sub="арифметическая и геометрическая" color={M} on={cue === 0} />
          <Show on={cue >= 1}>
            <TexAt x={W / 2} y={190} tex="1 + 2 + 3 + \ldots + 100 = \ ?" size={40} w={700} />
            <motion.g initial={false} animate={{ scale: cue >= 1 ? 1 : 0.6, opacity: cue >= 1 ? 1 : 0 }} transition={{ delay: 1.2, type: 'spring' }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <Txt x={W / 2} y={290} size={54} serif weight={700} color={M}>5050</Txt>
            </motion.g>
          </Show>
        </g>
      ),
    },
    {
      title: 'Трюк Гаусса',
      cues: [
        'Возьмём поменьше: сумма от одного до десяти. Нарисуем столбики высотой один, два, три — и так далее.',
        'Скопируем эту лесенку и перевернём её вверх ногами.',
        'Поставим копию сверху. Каждый столбец теперь высотой ровно одиннадцать!',
        'Столбцов десять, значит, вместе сто десять. Это удвоенная сумма, а сама сумма — пятьдесят пять.',
        'Для ста чисел так же: сто один умножить на сто и разделить пополам — пять тысяч пятьдесят.',
      ],
      Visual: ({ cue }) => {
        const u = 26, bw = 30, gap = 6, left = 110, base = 390
        return (
          <g>
            {Array.from({ length: 10 }, (_, i) => {
              const h = (i + 1) * u
              const x = left + i * (bw + gap)
              return (
                <g key={i}>
                  <motion.rect x={x} width={bw} rx={3} fill={A} initial={false} animate={{ y: base - h, height: h }} transition={{ delay: i * 0.08, duration: 0.6 }} />
                  <Txt x={x + bw / 2} y={base + 16} size={13} color="var(--c-muted)">{i + 1}</Txt>
                  <motion.rect
                    x={x}
                    width={bw}
                    height={(10 - i) * u}
                    rx={3}
                    fill={M}
                    initial={false}
                    animate={cue >= 2 ? { y: base - h - (10 - i) * u, x: 0, opacity: 1 } : cue >= 1 ? { y: base - (10 - i) * u, x: 400, opacity: 1 } : { y: base - (10 - i) * u, x: 400, opacity: 0 }}
                    transition={{ duration: 0.9, delay: cue >= 2 ? i * 0.06 : 0, ease: [0.22, 1, 0.36, 1] }}
                  />
                </g>
              )
            })}
            <Show on={cue >= 2} delay={1}>
              <line x1={left - 14} x2={left - 14} y1={base} y2={base - 11 * u} stroke="var(--c-fg)" strokeWidth={1.5} />
              <Txt x={left - 30} y={base - 5.5 * u} size={20} weight={700}>11</Txt>
            </Show>
            <Show on={cue >= 3}>
              <TexAt x={620} y={150} tex={String.raw`2S = 11 \cdot 10 = 110`} size={28} w={320} />
              <TexAt x={620} y={210} tex={String.raw`S = 55`} size={34} color={M} w={320} />
            </Show>
            <Show on={cue >= 4}>
              <TexAt x={620} y={300} tex={String.raw`S_{100} = \dfrac{101\cdot 100}{2} = 5050`} size={26} w={340} />
              <TexAt x={620} y={370} tex={String.raw`S_n = \dfrac{a_1 + a_n}{2}\cdot n`} size={26} color={M} w={340} />
            </Show>
          </g>
        )
      },
    },
    {
      title: 'Арифметическая прогрессия',
      cues: [
        'Такая последовательность называется арифметической прогрессией: каждое число больше предыдущего на одно и то же число дэ.',
        { say: 'Энный член находим так: а энное равно а первое плюс эн минус один, умноженное на дэ.', cap: 'aₙ = a₁ + (n − 1)·d' },
        'Например, в ряду три, семь, одиннадцать, пятнадцать разность четыре, а двадцатый член — семьдесят девять.',
      ],
      Visual: ({ cue }) => {
        const vals = [3, 7, 11, 15, 19]
        return (
          <g>
            {vals.map((v, i) => (
              <g key={v}>
                <Show on={cue >= 0} delay={i * 0.18}>
                  <rect x={130 + i * 115} y={110} width={80} height={64} rx={12} fill="var(--c-panel-2)" stroke={A} strokeWidth={2} />
                  <Txt x={170 + i * 115} y={143} size={30} serif weight={700}>{v}</Txt>
                </Show>
                {i < vals.length - 1 && (
                  <Show on={cue >= 0} delay={0.9 + i * 0.18}>
                    <Draw d={`M${180 + i * 115},104 Q${227 + i * 115},60 ${265 + i * 115},104`} on={cue >= 0} color={M} w={2} delay={0.9 + i * 0.18} dur={0.5} />
                    <Txt x={227 + i * 115} y={66} size={16} color={M} weight={700}>+4</Txt>
                  </Show>
                )}
              </g>
            ))}
            <Show on={cue >= 1}><TexAt x={W / 2} y={250} tex={String.raw`a_n = a_1 + (n-1)\,d`} size={40} /></Show>
            <Show on={cue >= 2}><TexAt x={W / 2} y={345} tex={String.raw`a_{20} = 3 + 19\cdot 4 = 79`} size={32} color={M} /></Show>
          </g>
        )
      },
    },
    {
      title: 'Бесконечная сумма',
      cues: [
        'В геометрической прогрессии каждый член умножается на одно и то же число ку.',
        'Возьмём одну вторую, одну четвёртую, одну восьмую. Закрасим половину квадрата, потом четверть, потом восьмую…',
        'Кусочки становятся всё меньше, а квадрат заполняется почти целиком.',
        { say: 'Поэтому бесконечная сумма равна ровно единице. Формула: бэ первое, делённое на один минус ку.', cap: 'S = b₁ / (1 − q) = ½ / (1 − ½) = 1' },
      ],
      Visual: ({ cue, t }) => {
        const S = 320, x0 = 90, y0 = 65
        const n = cue < 1 ? 0 : cue === 1 ? 1 + Math.floor(t * 4) : cue === 2 ? 5 + Math.floor(t * 6) : 11
        const rects: { x: number; y: number; w: number; h: number }[] = []
        let x = x0, y = y0, w = S, h = S
        for (let i = 0; i < n; i++) {
          if (i % 2 === 0) { rects.push({ x, y, w: w / 2, h }); x += w / 2; w /= 2 } else { rects.push({ x, y, w, h: h / 2 }); y += h / 2; h /= 2 }
        }
        const sum = 1 - 0.5 ** n
        const cols = [A, B, M, 'var(--s4)', 'var(--s2)']
        const labels = ['½', '¼', '⅛', '1/16']
        return (
          <g>
            <rect x={x0} y={y0} width={S} height={S} fill="none" stroke="var(--c-fg)" strokeWidth={2} />
            {rects.map((r, i) => (
              <motion.g key={i} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                <rect x={r.x + 1.5} y={r.y + 1.5} width={Math.max(0, r.w - 3)} height={Math.max(0, r.h - 3)} rx={Math.min(6, r.w / 6)} fill={cols[i % cols.length]} opacity={0.85} />
                {i < 4 && <Txt x={r.x + r.w / 2} y={r.y + r.h / 2} size={24 - i * 4} weight={700} color="#fff">{labels[i]}</Txt>}
              </motion.g>
            ))}
            <Show on={cue >= 0}><TexAt x={600} y={110} tex={String.raw`b_n = b_1\,q^{\,n-1}`} size={32} w={340} /></Show>
            <Show on={cue >= 1}>
              <TexAt x={600} y={190} tex={String.raw`\tfrac12 + \tfrac14 + \tfrac18 + \ldots`} size={30} w={340} />
              <TexAt x={600} y={255} tex={`S_{${n}} \\approx ${num(sum, 4)}`} size={30} color={M} w={340} />
            </Show>
            <Show on={cue >= 3}>
              <rect x={445} y={300} width={310} height={84} rx={14} fill="color-mix(in oklab, var(--ink-math) 10%, transparent)" stroke={M} strokeWidth={1.5} />
              <TexAt x={600} y={342} tex={String.raw`S = \dfrac{b_1}{1-q} = \dfrac{1/2}{1 - 1/2} = 1`} size={26} w={320} />
            </Show>
          </g>
        )
      },
    },
  ],
}

export const ALGEBRA_VIDEOS = [vQuadratic, vIntervals, vProgressions]
