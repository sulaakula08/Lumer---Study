import type { Lesson } from './types'

/* Mathematics, grades 10–11: trigonometry, trigonometric equations,
   polyhedra, exponential & logarithmic functions and equations, combinatorics. */

const r = String.raw
const rnd = (lo: number, hi: number, step = 1) => lo + Math.round((Math.random() * (hi - lo)) / step) * step
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const dec = (v: number, d = 2) => (+v.toFixed(d)).toString().replace('.', '{,}')
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1))
const C = (n: number, k: number) => Math.round(fact(n) / (fact(k) * fact(n - k)))

export const mathTrig: Lesson = {
  id: 'math-trig', subject: 'math', grade: 10,
  title: 'Тригонометрическая окружность', summary: 'Радианы, синус и косинус как координаты точки, табличные значения, графики и формулы приведения.',
  difficulty: 2, minutes: 30, sim: 'unitcircle', is3D: false,
  guiding: 'Почему синус 30° равен ½, а синус 150° — тоже ½? Где на окружности это видно?',
  predict: {
    prompt: 'Чему равен cos 180°?',
    options: ['0', '1', '−1', '½'],
    correct: 2,
    reveal: '−1: точка, повёрнутая на 180°, — это (−1; 0). Косинус — её абсцисса.',
  },
  explore: [
    'Запустите вращение и проследите, как высота точки рисует синусоиду.',
    'Поставьте точку на 30° и 150°: что у них общего?',
    'Включите линию тангенсов: почему при 90° тангенс не существует?',
    'Сыграйте в «Найди угол» — пять верных ответов подряд.',
  ],
  theory: [
    r`**Радиан** — угол, опирающийся на дугу длиной в радиус. $180^\circ = \pi$ рад, поэтому $1^\circ = \frac{\pi}{180}$, $30^\circ = \frac{\pi}{6}$, $45^\circ = \frac{\pi}{4}$, $60^\circ = \frac{\pi}{3}$, $90^\circ = \frac{\pi}{2}$.`,
    r`На **единичной окружности** точка, повёрнутая на угол $\alpha$ от $(1; 0)$ против часовой стрелки, имеет координаты $(\cos\alpha;\ \sin\alpha)$. Поэтому $\sin^2\alpha + \cos^2\alpha = 1$ и $-1 \le \sin\alpha,\cos\alpha \le 1$.`,
    r`$\operatorname{tg}\alpha = \dfrac{\sin\alpha}{\cos\alpha}$ — ордината точки пересечения луча с прямой $x = 1$. Не существует при $\alpha = \frac{\pi}{2} + \pi n$.`,
    r`**Табличные значения:** $\sin\frac{\pi}{6} = \frac12$, $\sin\frac{\pi}{4} = \frac{\sqrt2}{2}$, $\sin\frac{\pi}{3} = \frac{\sqrt3}{2}$; для косинуса — в обратном порядке. Знаки: в I четверти всё положительно, во II — только синус, в III — тангенс, в IV — косинус.`,
    r`**Периодичность и симметрия:** $\sin(\alpha + 2\pi) = \sin\alpha$, $\sin(\pi - \alpha) = \sin\alpha$, $\cos(-\alpha) = \cos\alpha$, $\sin(-\alpha) = -\sin\alpha$. Отсюда все **формулы приведения**.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Известно $\sin\alpha = \frac35$, $\alpha \in \left(\frac{\pi}{2};\ \pi\right)$. Найдите $\cos\alpha$ и $\operatorname{tg}\alpha$.`,
    steps: [
      { text: r`$\cos^2\alpha = 1 - \frac{9}{25} = \frac{16}{25}$, $\cos\alpha = \pm\frac45$.` },
      { text: r`Во II четверти косинус отрицателен: $\cos\alpha = -\frac45$.` },
      { text: r`$\operatorname{tg}\alpha = \dfrac{3/5}{-4/5} = -\frac34$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Переведите и вычислите.`,
    steps: [
      { text: r`$135^\circ$ в радианах — это $k\pi$, где $k$ =`, blank: { answer: 0.75 } },
      { text: r`$\cos\frac{2\pi}{3}$ =`, blank: { answer: -0.5 } },
      { text: r`$\sin^2 17^\circ + \cos^2 17^\circ$ =`, blank: { answer: 1 } },
    ],
  },
  quiz: [
    { id: 'math-trig:q1', kind: 'numeric', prompt: 'sin 150° = ?', answer: 0.5, hints: ['sin(180° − α) = sin α'], solution: 'sin 30° = 0,5.' },
    { id: 'math-trig:q2', kind: 'mc', prompt: 'В какой четверти sin α > 0 и cos α < 0?', options: ['I', 'II', 'III', 'IV'], correct: 1, hints: ['Точка выше оси Ox и левее оси Oy.'], solution: 'II четверть.' },
    { id: 'math-trig:q3', kind: 'numeric', prompt: 'Сколько градусов в π/5 радиан?', answer: 36, hints: ['π = 180°'], solution: '180/5 = 36°.' },
    { id: 'math-trig:q4', kind: 'mc', prompt: 'Период функции y = sin x:', options: ['π', '2π', 'π/2', '1'], correct: 1, hints: ['Полный оборот.'], solution: '2π.' },
    { id: 'math-trig:q5', kind: 'numeric', prompt: 'cos α = 0,6, α в IV четверти. sin α = ?', answer: -0.8, hints: ['sin² = 1 − cos²; в IV четверти синус отрицателен.'], solution: '−0,8.' },
  ],
  gens: [
    {
      id: 'math-trig:g1',
      make: () => {
        const k = pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) * 30
        const deg = pick([k, 45, 135, 225, 315])
        const f = pick(['sin', 'cos'])
        const v = f === 'sin' ? Math.sin((deg * Math.PI) / 180) : Math.cos((deg * Math.PI) / 180)
        return {
          id: 'math-trig:g1', kind: 'numeric',
          prompt: r`Вычислите $${'\\' + f}\,${deg}^\circ$ (с точностью до сотых).`,
          answer: Math.abs(v) < 1e-9 ? 0 : v, tol: 0.01,
          hints: ['Отметьте угол на окружности, найдите табличный угол и знак четверти.'],
          solution: r`$${'\\' + f}\,${deg}^\circ \approx ${dec(Math.abs(v) < 1e-9 ? 0 : v, 3)}$.`,
        }
      },
    },
    {
      id: 'math-trig:g2',
      make: () => {
        const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]])
        const q = pick([2, 3, 4])
        const cosS = q === 2 || q === 3 ? -1 : 1
        return {
          id: 'math-trig:g2', kind: 'numeric',
          prompt: r`$\sin\alpha = ${q >= 3 ? '-' : ''}\frac{${a}}{${c}}$, угол $\alpha$ в ${['', 'I', 'II', 'III', 'IV'][q]} четверти. Найдите $\cos\alpha$ (до сотых).`,
          answer: (cosS * b) / c, tol: 0.01,
          hints: [r`$\cos^2\alpha = 1 - \sin^2\alpha$`, 'Знак косинуса определяется четвертью.'],
          solution: r`$\cos\alpha = ${cosS < 0 ? '-' : ''}\frac{${b}}{${c}} \approx ${dec((cosS * b) / c)}$.`,
        }
      },
    },
  ],
}

export const mathTrigEq: Lesson = {
  id: 'math-trig-eq', subject: 'math', grade: 10,
  title: 'Тригонометрические уравнения', summary: 'sin x = a, cos x = a, tg x = a; арксинус и арккосинус; сведение к квадратным уравнениям.',
  difficulty: 3, minutes: 35, sim: 'unitcircle', is3D: false,
  guiding: 'У уравнения sin x = ½ бесконечно много корней. Как записать их все одной формулой?',
  predict: {
    prompt: 'Сколько корней у уравнения sin x = 0,5 на отрезке [0; 2π]?',
    options: ['один', 'два', 'четыре', 'бесконечно много'],
    correct: 1,
    reveal: 'Два: π/6 и 5π/6. Горизонталь y = ½ пересекает окружность в двух точках.',
  },
  explore: [
    'Режим «Решение уравнений», sin x = a: двигайте a от −1 до 1. Сколько точек на окружности?',
    'Сделайте a = 1,2: почему решений нет?',
    'cos x = a: почему решения симметричны относительно оси Ox?',
    'tg x = a: почему период π, а не 2π?',
  ],
  theory: [
    r`$\arcsin a$ — угол из $\left[-\frac{\pi}{2};\ \frac{\pi}{2}\right]$, синус которого равен $a$; $\arccos a$ — угол из $[0;\ \pi]$, косинус которого $a$; $\operatorname{arctg} a$ — угол из $\left(-\frac{\pi}{2};\ \frac{\pi}{2}\right)$.`,
    r`$\sin x = a$, $|a| \le 1$: $\;x = (-1)^n\arcsin a + \pi n$ (две серии: $\arcsin a + 2\pi n$ и $\pi - \arcsin a + 2\pi n$). При $|a| > 1$ решений нет.`,
    r`$\cos x = a$, $|a| \le 1$: $\;x = \pm\arccos a + 2\pi n$. $\quad\operatorname{tg} x = a$: $\;x = \operatorname{arctg} a + \pi n$. Везде $n \in \mathbb Z$.`,
    r`Частные случаи: $\sin x = 0 \Rightarrow x = \pi n$; $\sin x = 1 \Rightarrow x = \frac{\pi}{2} + 2\pi n$; $\cos x = 0 \Rightarrow x = \frac{\pi}{2} + \pi n$; $\cos x = 1 \Rightarrow x = 2\pi n$.`,
    r`Сложные уравнения сводят к простейшим: **замена** ($2\sin^2 x - \sin x - 1 = 0$, $t = \sin x$), **разложение на множители**, **однородные** ($\sin x = \sqrt3\cos x \Rightarrow \operatorname{tg} x = \sqrt3$). Не забывайте проверять $|t| \le 1$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Решите $2\cos^2 x + \cos x - 1 = 0$.`,
    steps: [
      { text: r`Замена $t = \cos x$: $2t^2 + t - 1 = 0$, $D = 9$, $t_1 = \frac12$, $t_2 = -1$.` },
      { text: r`$\cos x = \frac12 \Rightarrow x = \pm\frac{\pi}{3} + 2\pi n$.` },
      { text: r`$\cos x = -1 \Rightarrow x = \pi + 2\pi n$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`$\sin x = -\frac{\sqrt2}{2}$ на отрезке $[0;\ 2\pi]$.`,
    steps: [
      { text: r`$\arcsin\left(-\frac{\sqrt2}{2}\right)$ в градусах =`, blank: { answer: -45 } },
      { text: r`Меньший корень на $[0; 2\pi]$ (в градусах) =`, blank: { answer: 225 } },
      { text: r`Больший корень (в градусах) =`, blank: { answer: 315 } },
    ],
  },
  quiz: [
    { id: 'math-trig-eq:q1', kind: 'mc', prompt: 'Решите cos x = 0.', options: ['x = πn', 'x = π/2 + πn', 'x = 2πn', 'x = π/2 + 2πn'], correct: 1, hints: ['Точки (0; 1) и (0; −1).'], solution: 'x = π/2 + πn.' },
    { id: 'math-trig-eq:q2', kind: 'mc', prompt: 'Уравнение sin x = 1,5…', options: ['x = arcsin 1,5', 'не имеет решений', 'x = π/2', 'x = 1,5 + 2πn'], correct: 1, hints: ['|sin x| ≤ 1.'], solution: 'Решений нет.' },
    { id: 'math-trig-eq:q3', kind: 'numeric', prompt: 'arccos(−½) в градусах:', answer: 120, hints: ['Угол из [0°; 180°].'], solution: '120°.' },
    { id: 'math-trig-eq:q4', kind: 'numeric', prompt: 'Сколько корней у tg x = 1 на [0; 2π]?', answer: 2, hints: ['π/4 и 5π/4.'], solution: '2.' },
    { id: 'math-trig-eq:q5', kind: 'mc', prompt: 'После замены t = sin x уравнение 2sin²x − 3sin x + 1 = 0 даёт t = 1 и t = ½. Какие серии решений?', options: ['π/2 + 2πn и (−1)ⁿπ/6 + πn', 'πn', 'только π/2 + 2πn', '±π/3 + 2πn'], correct: 0, hints: ['Решите sin x = 1 и sin x = ½.'], solution: 'x = π/2 + 2πn; x = (−1)ⁿ·π/6 + πn.' },
  ],
  gens: [
    {
      id: 'math-trig-eq:g1',
      make: () => {
        const f = pick(['sin', 'cos'])
        const [vt, v] = pick<[string, number]>([['\\frac12', 0.5], ['-\\frac12', -0.5], ['\\frac{\\sqrt2}{2}', Math.SQRT2 / 2], ['\\frac{\\sqrt3}{2}', Math.sqrt(3) / 2], ['-\\frac{\\sqrt3}{2}', -Math.sqrt(3) / 2], ['0', 0]])
        const sols: number[] = []
        for (let d = 0; d <= 360; d += 15) {
          const val = f === 'sin' ? Math.sin((d * Math.PI) / 180) : Math.cos((d * Math.PI) / 180)
          if (Math.abs(val - v) < 1e-9) sols.push(d)
        }
        return {
          id: 'math-trig-eq:g1', kind: 'numeric',
          prompt: r`Найдите наименьший положительный корень уравнения $${'\\' + f} x = ${vt}$. Ответ дайте в градусах.`,
          answer: sols.find((d) => d > 0)!, tol: 0.001,
          hints: [f === 'sin' ? r`$x = (-1)^n\arcsin a + \pi n$` : r`$x = \pm\arccos a + 2\pi n$`, 'Отметьте точки на окружности.'],
          solution: `Корни на [0°; 360°]: ${sols.join('°, ')}°. Наименьший положительный — ${sols.find((d) => d > 0)}°.`,
        }
      },
    },
    {
      id: 'math-trig-eq:g2',
      make: () => {
        const f = pick(['sin', 'cos'])
        const [vt, v] = pick<[string, number]>([['\\frac12', 0.5], ['-\\frac12', -0.5], ['\\frac{\\sqrt2}{2}', Math.SQRT2 / 2], ['1', 1], ['-1', -1], ['0', 0], ['2', 2]])
        let n = 0
        for (let d = 0; d <= 360; d += 15) {
          const val = f === 'sin' ? Math.sin((d * Math.PI) / 180) : Math.cos((d * Math.PI) / 180)
          if (Math.abs(val - v) < 1e-9) n++
        }
        return {
          id: 'math-trig-eq:g2', kind: 'numeric',
          prompt: r`Сколько корней имеет уравнение $${'\\' + f} x = ${vt}$ на отрезке $[0;\ 2\pi]$?`,
          answer: n, tol: 0.001,
          hints: ['Проведите горизонталь (для синуса) или вертикаль (для косинуса) и посчитайте точки; не забудьте концы отрезка.'],
          solution: `${n}.`,
        }
      },
    },
  ],
}

export const mathPolyhedra: Lesson = {
  id: 'math-polyhedra', subject: 'math', grade: 10,
  title: 'Многогранники', summary: 'Призма, параллелепипед, пирамида, правильные многогранники; развёртки, площадь поверхности, формула Эйлера.',
  difficulty: 2, minutes: 25, sim: 'polyhedra', is3D: true,
  guiding: 'Из плоского листа картона можно сложить коробку. Какие плоские фигуры складываются в куб, а какие — нет?',
  predict: {
    prompt: 'Чему равно V − E + F для любого выпуклого многогранника?',
    options: ['0', '1', '2', 'зависит от многогранника'],
    correct: 2,
    reveal: 'Всегда 2 — формула Эйлера. Для куба: 8 − 12 + 6 = 2.',
  },
  explore: [
    'Сверните развёртку куба и разверните обратно ползунком «Свернуть вручную».',
    'Посчитайте V, E, F для каждой фигуры и проверьте формулу Эйлера.',
    'Октаэдр: какая грань складывается последней?',
    'Измените высоту призмы: как меняются площадь поверхности и объём?',
  ],
  theory: [
    r`**Многогранник** — тело, ограниченное многоугольниками (гранями). Стороны граней — **рёбра**, их концы — **вершины**. Для выпуклых многогранников верна **формула Эйлера** $V - E + F = 2$.`,
    r`**Призма**: два равных основания в параллельных плоскостях, боковые грани — параллелограммы. Прямая призма: $S_{\text{бок}} = P_{\text{осн}}\cdot h$, $V = S_{\text{осн}}\cdot h$. **Параллелепипед** — призма с параллелограммом в основании; прямоугольный: $V = abc$, диагональ $d = \sqrt{a^2 + b^2 + c^2}$.`,
    r`**Пирамида**: основание — многоугольник, боковые грани — треугольники с общей вершиной. $V = \frac13 S_{\text{осн}}\cdot h$. У правильной пирамиды $S_{\text{бок}} = \frac12 P_{\text{осн}}\cdot l$, где $l$ — апофема.`,
    r`**Правильных многогранников** всего пять: тетраэдр, куб, октаэдр, додекаэдр, икосаэдр. Грани — равные правильные многоугольники, в каждой вершине сходится одинаковое число рёбер.`,
    r`**Площадь поверхности** равна площади развёртки — при сворачивании площадь не меняется.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Прямоугольный параллелепипед $3\times 4\times 12$. Найдите диагональ, площадь поверхности и объём.`,
    steps: [
      { text: r`$d = \sqrt{9 + 16 + 144} = \sqrt{169} = 13$.` },
      { text: r`$S = 2(3\cdot 4 + 4\cdot 12 + 3\cdot 12) = 2(12 + 48 + 36) = 192$.` },
      { text: r`$V = 3\cdot 4\cdot 12 = 144$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Правильная четырёхугольная пирамида: сторона основания 6, высота 4.`,
    steps: [
      { text: r`Объём =`, blank: { answer: 48 } },
      { text: r`Апофема $l = \sqrt{4^2 + 3^2}$ =`, blank: { answer: 5 } },
      { text: r`Площадь боковой поверхности =`, blank: { answer: 60 } },
    ],
  },
  quiz: [
    { id: 'math-polyhedra:q1', kind: 'numeric', prompt: 'Сколько рёбер у треугольной призмы?', answer: 9, hints: ['3 в каждом основании + 3 боковых.'], solution: '9.' },
    { id: 'math-polyhedra:q2', kind: 'numeric', prompt: 'У многогранника 12 вершин и 30 рёбер. Сколько граней?', answer: 20, hints: ['V − E + F = 2'], solution: 'F = 2 − 12 + 30 = 20 (икосаэдр).' },
    { id: 'math-polyhedra:q3', kind: 'numeric', prompt: 'Объём куба с ребром 5:', answer: 125, hints: ['a³'], solution: '125.' },
    { id: 'math-polyhedra:q4', kind: 'mc', prompt: 'Сколько существует правильных многогранников?', options: ['3', '5', '7', 'бесконечно много'], correct: 1, hints: ['Платоновы тела.'], solution: 'Пять.' },
    { id: 'math-polyhedra:q5', kind: 'numeric', prompt: 'Площадь поверхности куба с ребром 3:', answer: 54, hints: ['6a²'], solution: '54.' },
  ],
  gens: [
    {
      id: 'math-polyhedra:g1',
      make: () => {
        const a = rnd(2, 10), b = rnd(2, 10), c = rnd(2, 10)
        const ask = pick(['V', 'S', 'd'])
        const v = ask === 'V' ? a * b * c : ask === 'S' ? 2 * (a * b + b * c + a * c) : Math.sqrt(a * a + b * b + c * c)
        return {
          id: 'math-polyhedra:g1', kind: 'numeric',
          prompt: `Прямоугольный параллелепипед с рёбрами ${a}, ${b}, ${c}. Найдите ${ask === 'V' ? 'объём' : ask === 'S' ? 'площадь полной поверхности' : 'диагональ (до сотых)'}.`,
          answer: v, tol: 0.01,
          hints: [ask === 'V' ? 'V = abc' : ask === 'S' ? 'S = 2(ab + bc + ac)' : 'd = √(a² + b² + c²)'],
          solution: `Ответ: ${String(+v.toFixed(2)).replace('.', ',')}.`,
        }
      },
    },
    {
      id: 'math-polyhedra:g2',
      make: () => {
        const a = rnd(2, 12, 2), h = rnd(3, 12)
        return {
          id: 'math-polyhedra:g2', kind: 'numeric',
          prompt: r`Правильная четырёхугольная пирамида: сторона основания ${a}, высота ${h}. Найдите объём.`,
          answer: (a * a * h) / 3, tol: 0.01,
          hints: [r`$V = \frac13 S_{\text{осн}} h$`],
          solution: r`$V = \frac13\cdot ${a * a}\cdot ${h} = ${dec((a * a * h) / 3)}$.`,
        }
      },
    },
  ],
}

export const mathExpLog: Lesson = {
  id: 'math-explog', subject: 'math', grade: 11,
  title: 'Показательная и логарифмическая функции', summary: 'Степень с действительным показателем, свойства aˣ и logₐx, взаимно обратные функции, свойства логарифмов.',
  difficulty: 2, minutes: 30, sim: 'explog', is3D: false,
  guiding: 'Что такое log₂ 8 и почему график логарифма — зеркальное отражение показательной функции?',
  predict: {
    prompt: 'log₂ 32 = ?',
    options: ['16', '5', '6', '2,5'],
    correct: 1,
    reveal: '5, потому что 2⁵ = 32. Логарифм — это показатель степени.',
  },
  explore: [
    'Нажмите «Отразить относительно y = x» и проследите за отмеченными точками.',
    'Сделайте основание меньше 1: как изменилась монотонность обеих функций?',
    'Логарифмическая линейка: умножьте 2 на 3, сдвигая шкалы.',
    'Устный счёт: десять логарифмов подряд без ошибок.',
  ],
  theory: [
    r`**Показательная функция** $y = a^x$ ($a > 0$, $a \ne 1$): определена при всех $x$, принимает только положительные значения, проходит через $(0; 1)$. При $a > 1$ возрастает, при $0 < a < 1$ убывает.`,
    r`**Логарифм** $\log_a b$ ($a > 0$, $a \ne 1$, $b > 0$) — показатель степени, в которую надо возвести $a$, чтобы получить $b$: $a^{\log_a b} = b$. Особые: $\lg b = \log_{10} b$, $\ln b = \log_e b$.`,
    r`**Свойства:** $\log_a(xy) = \log_a x + \log_a y$; $\log_a\frac{x}{y} = \log_a x - \log_a y$; $\log_a x^k = k\log_a x$; переход к новому основанию $\log_a x = \dfrac{\log_c x}{\log_c a}$.`,
    r`$y = \log_a x$ — функция, **обратная** к $y = a^x$: их графики симметричны относительно прямой $y = x$. Область определения логарифма $(0; +\infty)$, значений — все действительные числа.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Вычислите $\log_6 4 + \log_6 9 - \log_3 \sqrt3$.`,
    steps: [
      { text: r`$\log_6 4 + \log_6 9 = \log_6 36 = 2$.` },
      { text: r`$\log_3\sqrt3 = \log_3 3^{1/2} = \frac12$.` },
      { text: r`Ответ: $2 - \frac12 = 1{,}5$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Вычислите.`,
    steps: [
      { text: r`$\log_3 81$ =`, blank: { answer: 4 } },
      { text: r`$\log_2\frac18$ =`, blank: { answer: -3 } },
      { text: r`$5^{\log_5 7}$ =`, blank: { answer: 7 } },
      { text: r`$\lg 2 + \lg 50$ =`, blank: { answer: 2 } },
    ],
  },
  quiz: [
    { id: 'math-explog:q1', kind: 'numeric', prompt: 'log₅ 125 = ?', answer: 3, hints: ['5³ = 125'], solution: '3.' },
    { id: 'math-explog:q2', kind: 'mc', prompt: 'Какая функция убывает?', options: ['y = 2ˣ', 'y = 0,5ˣ', 'y = log₃ x', 'y = eˣ'], correct: 1, hints: ['Основание меньше 1.'], solution: 'y = 0,5ˣ.' },
    { id: 'math-explog:q3', kind: 'mc', prompt: 'Область определения y = log₂(x − 3):', options: ['x > 0', 'x > 3', 'x ≥ 3', 'все x'], correct: 1, hints: ['Под логарифмом — положительное число.'], solution: 'x > 3.' },
    { id: 'math-explog:q4', kind: 'numeric', prompt: 'log₂ 12 − log₂ 3 = ?', answer: 2, hints: ['Разность логарифмов — логарифм частного.'], solution: 'log₂ 4 = 2.' },
    { id: 'math-explog:q5', kind: 'mc', prompt: 'Графики y = 3ˣ и y = log₃ x симметричны относительно…', options: ['оси Ox', 'оси Oy', 'прямой y = x', 'начала координат'], correct: 2, hints: ['Взаимно обратные функции.'], solution: 'Прямой y = x.' },
  ],
  gens: [
    {
      id: 'math-explog:g1',
      make: () => {
        const a = pick([2, 3, 4, 5, 10])
        const k = rnd(-3, a === 2 ? 7 : 4)
        const arg = k >= 0 ? String(a ** k) : `\\frac{1}{${a ** -k}}`
        return {
          id: 'math-explog:g1', kind: 'numeric',
          prompt: r`Вычислите $\log_{${a}} ${arg}$.`,
          answer: k, tol: 0.001,
          hints: [r`В какую степень надо возвести ${a}?`],
          solution: r`$${a}^{${k}} = ${arg}$, значит ответ ${k}.`,
        }
      },
    },
    {
      id: 'math-explog:g2',
      make: () => {
        const a = pick([2, 3, 5, 6, 10])
        const m = rnd(1, 3), n = rnd(1, 3)
        const x = pick([2, 3, 4, 5, 7])
        const y = a ** (m + n) / x
        const yt = Number.isInteger(y) ? String(y) : `\\frac{${a ** (m + n)}}{${x}}`
        return {
          id: 'math-explog:g2', kind: 'numeric',
          prompt: r`Вычислите $\log_{${a}} ${x} + \log_{${a}} ${yt}$.`,
          answer: m + n, tol: 0.001,
          hints: [r`$\log_a x + \log_a y = \log_a(xy)$`],
          solution: r`$\log_{${a}}(${x}\cdot ${yt}) = \log_{${a}} ${a ** (m + n)} = ${m + n}$.`,
        }
      },
    },
  ],
}

export const mathExpLogEq: Lesson = {
  id: 'math-explog-eq', subject: 'math', grade: 11,
  title: 'Показательные и логарифмические уравнения', summary: 'Приведение к одному основанию, замена переменной, ОДЗ и потенцирование; простейшие неравенства.',
  difficulty: 3, minutes: 35, sim: 'explog', is3D: false,
  guiding: 'Как решить 4ˣ − 3·2ˣ − 4 = 0? И почему у log₂(x − 1) + log₂(x + 1) = 3 один корень, а не два?',
  predict: {
    prompt: 'Решите 2ˣ = 1/8.',
    options: ['x = 3', 'x = −3', 'x = 1/3', 'нет решений'],
    correct: 1,
    reveal: '1/8 = 2⁻³, поэтому x = −3.',
  },
  explore: [
    'Режим «Уравнения», aˣ = b: сделайте b отрицательным — почему решений нет?',
    'logₐ x = c: двигайте c и смотрите, как x = aᶜ уходит к нулю при c < 0.',
    'Сравните a > 1 и a < 1: как меняется знак неравенства при «снятии» основания?',
  ],
  theory: [
    r`**Простейшее показательное уравнение** $a^x = b$: при $b > 0$ единственный корень $x = \log_a b$; при $b \le 0$ корней нет. Удобно приводить обе части к одному основанию: $a^{f(x)} = a^{g(x)} \iff f(x) = g(x)$.`,
    r`**Замена:** $4^x - 3\cdot 2^x - 4 = 0$, $t = 2^x > 0$: $t^2 - 3t - 4 = 0$, $t = 4$ или $t = -1$ (не подходит, $t > 0$). $2^x = 4 \Rightarrow x = 2$.`,
    r`**Логарифмическое уравнение** $\log_a f(x) = \log_a g(x) \iff f(x) = g(x) > 0$. Сначала запишите **ОДЗ**: выражения под логарифмом положительны. Корни, не входящие в ОДЗ, — посторонние.`,
    r`**Неравенства:** при $a > 1$ функции $a^x$ и $\log_a x$ возрастают — знак сохраняется: $a^{f} > a^{g} \iff f > g$. При $0 < a < 1$ функции убывают — **знак меняется** на противоположный.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Решите $\log_2(x - 1) + \log_2(x + 1) = 3$.`,
    steps: [
      { text: r`ОДЗ: $x - 1 > 0$ и $x + 1 > 0 \Rightarrow x > 1$.` },
      { text: r`$\log_2\big((x - 1)(x + 1)\big) = 3 \Rightarrow x^2 - 1 = 8 \Rightarrow x = \pm 3$.` },
      { text: r`$x = -3$ не входит в ОДЗ. Ответ: $x = 3$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Решите уравнения.`,
    steps: [
      { text: r`$3^{2x - 1} = 27$, $x$ =`, blank: { answer: 2 } },
      { text: r`$\log_5(2x + 3) = 2$, $x$ =`, blank: { answer: 11 } },
      { text: r`$9^x - 4\cdot 3^x + 3 = 0$, больший корень $x$ =`, blank: { answer: 1 } },
    ],
  },
  quiz: [
    { id: 'math-explog-eq:q1', kind: 'numeric', prompt: '5ˣ⁺¹ = 125. x = ?', answer: 2, hints: ['125 = 5³'], solution: 'x + 1 = 3, x = 2.' },
    { id: 'math-explog-eq:q2', kind: 'numeric', prompt: 'log₃ x = −2. x = ?', answer: 0.1111, tol: 0.01, hints: ['x = 3⁻²'], solution: '1/9.' },
    { id: 'math-explog-eq:q3', kind: 'mc', prompt: 'Решите 0,5ˣ > 4.', options: ['x > 2', 'x < −2', 'x > −2', 'x < 2'], correct: 1, hints: ['4 = 0,5⁻²; основание меньше 1 — знак меняется.'], solution: 'x < −2.' },
    { id: 'math-explog-eq:q4', kind: 'mc', prompt: 'Сколько корней у 2ˣ = −4?', options: ['0', '1', '2', 'бесконечно много'], correct: 0, hints: ['2ˣ > 0 всегда.'], solution: 'Ни одного.' },
    { id: 'math-explog-eq:q5', kind: 'numeric', prompt: 'lg(x + 2) = lg(2x − 1). x = ?', answer: 3, hints: ['x + 2 = 2x − 1, проверьте ОДЗ.'], solution: 'x = 3; 5 > 0 ✓.' },
  ],
  gens: [
    {
      id: 'math-explog-eq:g1',
      make: () => {
        const a = pick([2, 3, 5])
        const k = rnd(-2, a === 2 ? 6 : 4)
        const m = pick([1, 2, 3]), b = rnd(-3, 3)
        // a^(m x + b) = a^k → x = (k - b)/m
        const val = k >= 0 ? String(a ** k) : `\\frac{1}{${a ** -k}}`
        const lin = `${m === 1 ? '' : m}x ${b === 0 ? '' : b > 0 ? `+ ${b}` : `- ${-b}`}`
        return {
          id: 'math-explog-eq:g1', kind: 'numeric',
          prompt: r`Решите уравнение $${a}^{${lin.trim()}} = ${val}$.`,
          answer: (k - b) / m, tol: 0.001,
          hints: [r`Запишите правую часть как степень ${a}.`],
          solution: r`$${val} = ${a}^{${k}}$, значит $${lin.trim()} = ${k}$, $x = ${dec((k - b) / m, 3)}$.`,
        }
      },
    },
    {
      id: 'math-explog-eq:g2',
      make: () => {
        const a = pick([2, 3, 5]), c = rnd(1, a === 2 ? 5 : 3), m = pick([1, 2, 3]), b = rnd(-5, 5)
        // log_a(m x + b) = c → x = (a^c - b)/m
        const x = (a ** c - b) / m
        return {
          id: 'math-explog-eq:g2', kind: 'numeric',
          prompt: r`Решите уравнение $\log_{${a}}(${m === 1 ? '' : m}x ${b === 0 ? '' : b > 0 ? `+ ${b}` : `- ${-b}`}) = ${c}$.`,
          answer: x, tol: 0.001,
          hints: [r`$\log_a f = c \iff f = a^c$`],
          solution: r`$${m === 1 ? '' : m}x ${b === 0 ? '' : b > 0 ? `+ ${b}` : `- ${-b}`} = ${a ** c}$, $x = ${dec(x, 3)}$ (под логарифмом $${a ** c} > 0$ ✓).`,
        }
      },
    },
  ],
}

export const mathCombinatorics: Lesson = {
  id: 'math-combinatorics', subject: 'math', grade: 11,
  title: 'Комбинаторика и вероятность', summary: 'Правило умножения, перестановки, размещения, сочетания, схема Бернулли.',
  difficulty: 2, minutes: 30, sim: 'probability', is3D: false,
  guiding: 'Сколькими способами можно выбрать 3 дежурных из 25 учеников? А назначить старосту, заместителя и казначея?',
  predict: {
    prompt: 'Сколько разных «слов» можно составить, переставляя буквы А, Б, В, Г?',
    options: ['4', '16', '24', '256'],
    correct: 2,
    reveal: '4! = 24: на первое место 4 варианта, на второе 3, на третье 2, на четвёртое 1.',
  },
  explore: [
    'Режим «Комбинаторика»: сравните размещения и сочетания из 5 по 3. Во сколько раз они различаются?',
    'Доска Гальтона: сопоставьте высоту столбиков с числами Cₙᵏ.',
    'Поменяйте p на доске — куда сдвигается «горб»?',
  ],
  theory: [
    r`**Правило умножения:** если первое действие можно выполнить $m$ способами, а второе — $n$ способами, то оба — $m\cdot n$ способами.`,
    r`**Перестановки** $P_n = n!$ — способы упорядочить $n$ элементов. **Размещения** $A_n^k = \dfrac{n!}{(n-k)!}$ — выбрать $k$ из $n$ с учётом порядка. **Сочетания** $C_n^k = \dfrac{n!}{k!(n-k)!}$ — без учёта порядка.`,
    r`Свойства сочетаний: $C_n^k = C_n^{n-k}$, $C_n^k + C_n^{k+1} = C_{n+1}^{k+1}$ (треугольник Паскаля), $\sum_k C_n^k = 2^n$.`,
    r`**Схема Бернулли:** вероятность ровно $k$ успехов в $n$ независимых испытаниях с вероятностью успеха $p$: $P_n(k) = C_n^k p^k (1-p)^{n-k}$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Монету бросают 5 раз. Найдите вероятность ровно трёх орлов.`,
    steps: [
      { text: r`$n = 5$, $k = 3$, $p = \frac12$.` },
      { text: r`$C_5^3 = \dfrac{5!}{3!\,2!} = 10$.` },
      { text: r`$P = 10\cdot\left(\frac12\right)^5 = \frac{10}{32} = 0{,}3125$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`В классе 25 учеников.`,
    steps: [
      { text: r`Сколькими способами выбрать старосту и заместителя?`, blank: { answer: 600 } },
      { text: r`Сколькими способами выбрать двух дежурных?`, blank: { answer: 300 } },
    ],
  },
  quiz: [
    { id: 'math-combinatorics:q1', kind: 'numeric', prompt: '5! = ?', answer: 120, hints: ['1·2·3·4·5'], solution: '120.' },
    { id: 'math-combinatorics:q2', kind: 'numeric', prompt: 'C₆² = ?', answer: 15, hints: ['6·5/2'], solution: '15.' },
    { id: 'math-combinatorics:q3', kind: 'mc', prompt: 'Выбрать 3 книги из 10, чтобы взять в поездку. Это…', options: ['перестановки', 'размещения', 'сочетания', 'правило сложения'], correct: 2, hints: ['Важен ли порядок?'], solution: 'Сочетания: порядок не важен.' },
    { id: 'math-combinatorics:q4', kind: 'numeric', prompt: 'Сколько четырёхзначных PIN-кодов из цифр 0–9 (цифры могут повторяться)?', answer: 10000, hints: ['Правило умножения: 10·10·10·10.'], solution: '10 000.' },
    { id: 'math-combinatorics:q5', kind: 'numeric', prompt: 'Вероятность выбросить шестёрку хотя бы раз за 2 броска кубика (до сотых):', answer: 0.31, tol: 0.03, hints: ['1 − P(ни разу) = 1 − (5/6)²'], solution: '11/36 ≈ 0,31.' },
  ],
  gens: [
    {
      id: 'math-combinatorics:g1',
      make: () => {
        const n = rnd(5, 12), k = rnd(2, 4)
        const kind = pick(['A', 'C'])
        const v = kind === 'A' ? fact(n) / fact(n - k) : C(n, k)
        return {
          id: 'math-combinatorics:g1', kind: 'numeric',
          prompt: kind === 'A'
            ? `Сколькими способами можно распределить ${k} разных призовых места между ${n} участниками?`
            : `Сколькими способами можно выбрать ${k} человек из ${n} в команду (порядок не важен)?`,
          answer: v, tol: 0.001,
          hints: [kind === 'A' ? r`Размещения: $A_n^k = \frac{n!}{(n-k)!}$` : r`Сочетания: $C_n^k = \frac{n!}{k!(n-k)!}$`],
          solution: kind === 'A' ? r`$A_{${n}}^{${k}} = ${v}$.` : r`$C_{${n}}^{${k}} = ${v}$.`,
        }
      },
    },
    {
      id: 'math-combinatorics:g2',
      make: () => {
        const n = rnd(3, 6), k = rnd(0, n)
        const P = C(n, k) / 2 ** n
        return {
          id: 'math-combinatorics:g2', kind: 'numeric',
          prompt: `Монету бросают ${n} раз. Найдите вероятность того, что орёл выпадет ровно ${k} раз. Ответ округлите до тысячных.`,
          answer: Math.round(P * 1000) / 1000, tol: 0.01,
          hints: [r`$P_n(k) = C_n^k\left(\frac12\right)^n$`],
          solution: r`$C_{${n}}^{${k}} = ${C(n, k)}$, $P = \frac{${C(n, k)}}{${2 ** n}} \approx ${dec(P, 3)}$.`,
        }
      },
    },
  ],
}

export const MATH1011 = [mathTrig, mathTrigEq, mathPolyhedra, mathExpLog, mathExpLogEq, mathCombinatorics]
