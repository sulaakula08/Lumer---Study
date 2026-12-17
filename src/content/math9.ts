import type { Lesson } from './types'

/* Mathematics, grade 9 — algebra first: quadratic equations and inequalities,
   the method of intervals, systems, progressions, probability; then geometry. */

const r = String.raw
const rnd = (lo: number, hi: number, step = 1) => lo + Math.round((Math.random() * (hi - lo)) / step) * step
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const dec = (v: number, d = 2) => (+v.toFixed(d)).toString().replace('.', '{,}')
const sgn = (v: number) => (v < 0 ? `- ${Math.abs(v)}` : `+ ${v}`)
const par = (v: number) => (v < 0 ? `(${v})` : `${v}`)
const poly = (a: number, b: number, c: number) =>
  `${a === 1 ? '' : a === -1 ? '-' : a}x^2 ${b === 0 ? '' : `${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`} ${c === 0 ? '' : sgn(c)}`.replace(/\s+/g, ' ').trim()

export const mathQuadratic: Lesson = {
  id: 'math-quadratic', subject: 'math', grade: 9,
  title: 'Квадратные уравнения и теорема Виета', summary: 'Дискриминант, формула корней, разложение на множители и подбор корней по Виета.',
  difficulty: 2, minutes: 30, sim: 'quadratic', is3D: false,
  guiding: 'Почему у одних квадратных уравнений два корня, у других один, а у третьих нет вовсе? Что это значит для параболы?',
  predict: {
    prompt: 'Сколько корней у уравнения x² + 2x + 5 = 0?',
    options: ['два', 'один', 'ни одного', 'бесконечно много'],
    correct: 2,
    reveal: 'Ни одного: D = 4 − 20 = −16 < 0. Парабола y = x² + 2x + 5 целиком лежит выше оси Ox.',
  },
  explore: [
    'Меняйте c и следите, как парабола поднимается: в какой момент два корня сливаются в один?',
    'Включите пример x² − 5x + 6: проверьте Виета — сумма корней 5, произведение 6.',
    'Режим «Полный квадрат»: соберите квадрат из x² + 6x и найдите, какого угла не хватает.',
    'Решите пять уравнений подряд в тренажёре.',
  ],
  theory: [
    r`**Квадратное уравнение** — уравнение вида $ax^2 + bx + c = 0$, где $a \ne 0$. Его корни — абсциссы точек, где парабола $y = ax^2 + bx + c$ пересекает ось $Ox$.`,
    r`**Дискриминант** $D = b^2 - 4ac$. Если $D > 0$ — два корня, $D = 0$ — один корень, $D < 0$ — действительных корней нет.`,
    r`**Формула корней:** $$x_{1,2} = \frac{-b \pm \sqrt{D}}{2a}.$$ Она получается выделением полного квадрата: $ax^2 + bx + c = a\left(x + \frac{b}{2a}\right)^2 - \frac{D}{4a}$.`,
    r`**Теорема Виета:** если $x_1, x_2$ — корни, то $x_1 + x_2 = -\frac{b}{a}$, $x_1 x_2 = \frac{c}{a}$. Для приведённого уравнения $x^2 + px + q = 0$: сумма $-p$, произведение $q$ — корни часто подбираются устно.`,
    r`**Разложение на множители:** $ax^2 + bx + c = a(x - x_1)(x - x_2)$. Неполные уравнения решают без дискриминанта: $x^2 - 9 = 0 \Rightarrow x = \pm 3$; $x^2 - 5x = 0 \Rightarrow x(x - 5) = 0$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Решите уравнение $2x^2 - 3x - 2 = 0$.`,
    steps: [
      { text: r`$a = 2,\ b = -3,\ c = -2$. $D = 9 - 4\cdot 2\cdot(-2) = 9 + 16 = 25$.` },
      { text: r`$\sqrt D = 5$, $x_{1,2} = \dfrac{3 \pm 5}{4}$.` },
      { text: r`$x_1 = 2$, $x_2 = -\dfrac12$. Проверка по Виета: $2 - \frac12 = \frac32 = -\frac{b}{a}$ ✓, $2\cdot(-\frac12) = -1 = \frac{c}{a}$ ✓.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`$x^2 - 7x + 10 = 0$.`,
    steps: [
      { text: r`Дискриминант $D$ =`, blank: { answer: 9 } },
      { text: r`Больший корень $x_1$ =`, blank: { answer: 5 } },
      { text: r`Меньший корень $x_2$ =`, blank: { answer: 2 } },
    ],
  },
  quiz: [
    { id: 'math-quadratic:q1', kind: 'numeric', prompt: 'Найдите дискриминант уравнения 3x² − 4x + 1 = 0.', answer: 4, hints: ['D = b² − 4ac'], solution: '16 − 12 = 4.' },
    { id: 'math-quadratic:q2', kind: 'mc', prompt: 'Сумма корней уравнения x² − 8x + 12 = 0 равна…', options: ['−8', '8', '12', '−12'], correct: 1, hints: ['Виета: x₁ + x₂ = −p.'], solution: '8 (корни 2 и 6).' },
    { id: 'math-quadratic:q3', kind: 'mc', prompt: 'При каком c уравнение x² + 6x + c = 0 имеет ровно один корень?', options: ['c = 6', 'c = 9', 'c = 36', 'c = −9'], correct: 1, hints: ['D = 0.'], solution: '36 − 4c = 0 → c = 9: x² + 6x + 9 = (x + 3)².' },
    { id: 'math-quadratic:q4', kind: 'numeric', prompt: 'Найдите больший корень уравнения x² − 2x − 15 = 0.', answer: 5, hints: ['Подберите по Виета: произведение −15, сумма 2.'], solution: 'Корни 5 и −3.' },
    { id: 'math-quadratic:q5', kind: 'mc', prompt: 'Разложите на множители x² − x − 6.', options: ['(x − 3)(x + 2)', '(x + 3)(x − 2)', '(x − 6)(x + 1)', '(x − 1)(x + 6)'], correct: 0, hints: ['Корни 3 и −2.'], solution: '(x − 3)(x + 2).' },
  ],
  gens: [
    {
      id: 'math-quadratic:g1',
      make: () => {
        let x1 = rnd(-9, 9), x2 = rnd(-9, 9)
        if (x1 === x2) x2 = x1 + rnd(1, 5)
        const a = pick([1, 1, 1, 2, -1])
        const b = -a * (x1 + x2), c = a * x1 * x2
        const big = Math.max(x1, x2)
        return {
          id: 'math-quadratic:g1', kind: 'numeric',
          prompt: r`Найдите больший корень уравнения $${poly(a, b, c)} = 0$.`,
          answer: big, tol: 0.001,
          hints: [r`$D = b^2 - 4ac$`, r`$x = \frac{-b \pm \sqrt D}{2a}$`],
          solution: r`$D = ${b * b - 4 * a * c}$, корни $${Math.min(x1, x2)}$ и $${big}$.`,
        }
      },
    },
    {
      id: 'math-quadratic:g2',
      make: () => {
        const x1 = rnd(-8, 8), x2 = rnd(-8, 8)
        const p = -(x1 + x2), q = x1 * x2
        const askSum = Math.random() < 0.5
        return {
          id: 'math-quadratic:g2', kind: 'numeric',
          prompt: r`Не решая уравнение $${poly(1, p, q)} = 0$, найдите ${askSum ? 'сумму' : 'произведение'} его корней.`,
          answer: askSum ? x1 + x2 : q, tol: 0.001,
          hints: [r`Теорема Виета: $x_1 + x_2 = -p$, $x_1x_2 = q$.`],
          solution: askSum ? r`$x_1 + x_2 = ${-p}$.` : r`$x_1x_2 = ${q}$.`,
        }
      },
    },
  ],
}

export const mathQuadIneq: Lesson = {
  id: 'math-quad-ineq', subject: 'math', grade: 9,
  title: 'Квадратные неравенства', summary: 'Решение с помощью параболы: корни, направление ветвей, нужный кусок оси.',
  difficulty: 2, minutes: 25, sim: 'quadratic', is3D: false,
  guiding: 'Как по одному рисунку параболы сразу увидеть, при каких x выражение x² − 4 отрицательно?',
  predict: {
    prompt: 'Решение неравенства x² − 4 < 0:',
    options: ['x < 2', 'x > 2 или x < −2', '−2 < x < 2', 'нет решений'],
    correct: 2,
    reveal: '(−2; 2): парабола y = x² − 4 с ветвями вверх ниже оси Ox только между корнями.',
  },
  explore: [
    'Режим «Квадратное неравенство»: переключайте знак > и ≥ — как меняются точки на оси?',
    'Сделайте a отрицательным: ветви вниз — какие интервалы теперь в ответе?',
    'Подберите c так, чтобы неравенство x² + 2x + c > 0 выполнялось при всех x.',
  ],
  theory: [
    r`**Квадратное неравенство**: $ax^2 + bx + c > 0$ (или $<, \ge, \le$). Решают через график: находят корни, рисуют схематично параболу и выбирают части оси $Ox$, где график выше (для $>$) или ниже (для $<$).`,
    r`Если $a > 0$ и $D > 0$: $ax^2 + bx + c > 0$ при $x < x_1$ или $x > x_2$; $< 0$ при $x_1 < x < x_2$ — «между корнями».`,
    r`Если $D < 0$ и $a > 0$, парабола целиком выше оси: неравенство $> 0$ верно при всех $x$, а $< 0$ не имеет решений. Если $D = 0$: $(x - x_0)^2 > 0$ при всех $x \ne x_0$.`,
    r`Знак нестрогий ($\ge, \le$) — корни **входят** в ответ (закрашенные точки, квадратные скобки). Строгий — корни **выколоты** (круглые скобки).`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Решите неравенство $-x^2 + 2x + 3 \ge 0$.`,
    steps: [
      { text: r`Корни $-x^2 + 2x + 3 = 0 \iff x^2 - 2x - 3 = 0$: $x = -1$ и $x = 3$.` },
      { text: r`$a = -1 < 0$ — ветви вниз, парабола выше оси между корнями.` },
      { text: r`Знак нестрогий, корни входят: $x \in [-1;\ 3]$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`$x^2 - 5x + 4 > 0$.`,
    steps: [
      { text: r`Меньший корень =`, blank: { answer: 1 } },
      { text: r`Больший корень =`, blank: { answer: 4 } },
      { text: r`Сколько целых чисел НЕ входит в ответ?`, blank: { answer: 4 } },
    ],
  },
  quiz: [
    { id: 'math-quad-ineq:q1', kind: 'mc', prompt: 'Решите x² − 9 ≥ 0.', options: ['[−3; 3]', '(−∞; −3] ∪ [3; +∞)', '(−3; 3)', 'x ≥ 3'], correct: 1, hints: ['Ветви вверх, выше оси — снаружи корней.'], solution: '(−∞; −3] ∪ [3; +∞).' },
    { id: 'math-quad-ineq:q2', kind: 'mc', prompt: 'Неравенство x² + x + 1 < 0…', options: ['верно при всех x', 'не имеет решений', 'верно при x < 0', 'верно при x = −1'], correct: 1, hints: ['D = 1 − 4 < 0, a > 0.'], solution: 'Парабола целиком выше оси — решений нет.' },
    { id: 'math-quad-ineq:q3', kind: 'numeric', prompt: 'Сколько целых решений у неравенства x² − 4x − 5 ≤ 0?', answer: 7, hints: ['Корни −1 и 5, ответ [−1; 5].'], solution: '−1, 0, 1, 2, 3, 4, 5 — семь чисел.' },
    { id: 'math-quad-ineq:q4', kind: 'mc', prompt: 'Решите (x − 2)² > 0.', options: ['x > 2', 'x ≠ 2', 'нет решений', 'все x'], correct: 1, hints: ['Квадрат положителен везде, кроме нуля.'], solution: 'x ≠ 2.' },
    { id: 'math-quad-ineq:q5', kind: 'numeric', prompt: 'Найдите наибольшее целое решение неравенства x² < 10.', answer: 3, hints: ['−√10 < x < √10 ≈ 3,16.'], solution: '3.' },
  ],
  gens: [
    {
      id: 'math-quad-ineq:g1',
      make: () => {
        const x1 = rnd(-7, 3), x2 = x1 + rnd(2, 8)
        const b = -(x1 + x2), c = x1 * x2
        const sign = pick(['<', '\\le'])
        const count = x2 - x1 + (sign === '\\le' ? 1 : -1)
        return {
          id: 'math-quad-ineq:g1', kind: 'numeric',
          prompt: r`Сколько целых чисел удовлетворяют неравенству $${poly(1, b, c)} ${sign} 0$?`,
          answer: count, tol: 0.001,
          hints: ['Найдите корни: ответ — промежуток между ними.', sign === '<' ? 'Корни выколоты.' : 'Корни входят в ответ.'],
          solution: r`Корни $${x1}$ и $${x2}$; ответ $${sign === '<' ? `(${x1};\\ ${x2})` : `[${x1};\\ ${x2}]`}$ — ${count} целых.`,
        }
      },
    },
  ],
}

export const mathIntervals: Lesson = {
  id: 'math-intervals', subject: 'math', grade: 9,
  title: 'Метод интервалов', summary: 'Рациональные неравенства: нули числителя и знаменателя, чередование знаков, чётные степени.',
  difficulty: 3, minutes: 30, sim: 'intervals', is3D: false,
  guiding: 'Как решить неравенство (x + 3)(x − 1)²/(x − 4) ≥ 0, не перебирая бесконечно много чисел?',
  predict: {
    prompt: 'Меняется ли знак выражения (x − 1)² при переходе через x = 1?',
    options: ['да, всегда', 'нет: квадрат не меняет знак', 'только если x > 0', 'зависит от неравенства'],
    correct: 1,
    reveal: 'Нет: (x − 1)² ≥ 0 по обе стороны от 1. Через корень чётной степени знак не меняется — «змейка» отскакивает от оси.',
  },
  explore: [
    'В конструкторе поставьте у множителя степень 2 и посмотрите, как «змейка» отскакивает от оси.',
    'Перенесите множитель в знаменатель: почему точка стала выколотой даже при знаке ≥?',
    'Включите график функции: совпадают ли знаки с «змейкой»?',
    'Решите три неравенства подряд в тренажёре.',
  ],
  theory: [
    r`Выражение $\dfrac{(x - x_1)(x - x_2)\dots}{(x - x_3)\dots}$ может менять знак только в своих **нулях** и там, где **не определено**. Между этими точками знак постоянен.`,
    r`**Алгоритм:** 1) привести неравенство к виду $f(x) \vee 0$ и разложить на множители; 2) отметить на прямой нули числителя и знаменателя; 3) найти знак на крайнем правом интервале; 4) двигаться влево, меняя знак через корни нечётной степени и сохраняя через корни чётной; 5) выбрать нужные интервалы.`,
    r`Нули **знаменателя** всегда выколоты (на ноль делить нельзя). Нули **числителя** входят в ответ при нестрогом знаке.`,
    r`Типичная ошибка — умножить неравенство на знаменатель: его знак неизвестен, поэтому так делать нельзя. Переносите всё в одну часть и приводите к общему знаменателю.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Решите $\dfrac{x - 2}{x + 1} \le 0$.`,
    steps: [
      { text: r`Нуль числителя $x = 2$ (закрашен, знак нестрогий), нуль знаменателя $x = -1$ (выколот).` },
      { text: r`При больших $x$ дробь положительна: знаки справа налево $+,\ -,\ +$.` },
      { text: r`Нужен знак «$-$»: $x \in (-1;\ 2]$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`$(x + 4)(x - 1)(x - 5) < 0$.`,
    steps: [
      { text: r`Знак на интервале $(5; +\infty)$: введите 1 для «+» или −1 для «−»`, blank: { answer: 1 } },
      { text: r`Знак на интервале $(1; 5)$:`, blank: { answer: -1 } },
      { text: r`Сколько целых чисел из отрезка $[-10; 10]$ входит в ответ?`, blank: { answer: 9 } },
    ],
  },
  quiz: [
    { id: 'math-intervals:q1', kind: 'mc', prompt: 'Решите (x − 3)(x + 2) > 0.', options: ['(−2; 3)', '(−∞; −2) ∪ (3; +∞)', 'x > 3', '(−∞; 3)'], correct: 1, hints: ['Знаки справа налево: +, −, +.'], solution: '(−∞; −2) ∪ (3; +∞).' },
    { id: 'math-intervals:q2', kind: 'mc', prompt: 'Почему нуль знаменателя всегда выколот?', options: ['так договорились', 'при этом x выражение не определено', 'там знак меняется', 'он всегда отрицательный'], correct: 1, hints: ['На ноль делить нельзя.'], solution: 'В этой точке выражение не существует.' },
    { id: 'math-intervals:q3', kind: 'mc', prompt: 'Решите x²(x − 1) ≥ 0.', options: ['[1; +∞)', '{0} ∪ [1; +∞)', '[0; 1]', 'x ≥ 0'], correct: 1, hints: ['x = 0 — корень чётной степени, но он входит при ≥.'], solution: 'x = 0 даёт 0 ≥ 0 — верно; плюс [1; +∞).' },
    { id: 'math-intervals:q4', kind: 'numeric', prompt: 'Сколько целых решений у (x + 2)/(x − 3) < 0?', answer: 4, hints: ['Ответ (−2; 3): обе границы выколоты.'], solution: 'В интервал (−2; 3) попадают −1, 0, 1, 2 — четыре числа.' },
    { id: 'math-intervals:q5', kind: 'mc', prompt: 'Можно ли решить x/(x − 1) > 2, умножив обе части на (x − 1)?', options: ['да, всегда', 'нет: знак (x − 1) неизвестен', 'да, если x > 0', 'да, если раскрыть скобки'], correct: 1, hints: ['При умножении на отрицательное число знак меняется.'], solution: 'Нет. Переносим 2 влево: (2 − x)/(x − 1) > 0 → x ∈ (1; 2).' },
  ],
  gens: [
    {
      id: 'math-intervals:g1',
      make: () => {
        const a = rnd(-6, 0), b = a + rnd(2, 7)
        const den = Math.random() < 0.5
        const strict = Math.random() < 0.5
        // (x - a)(x - b) < 0 or (x - a)/(x - b) ≤ 0 → between the roots
        const left = a, right = b
        const inclL = !strict, inclR = !strict && !den
        const count = right - left - 1 + (inclL ? 1 : 0) + (inclR ? 1 : 0)
        const f = (v: number) => (v === 0 ? 'x' : `(x ${v > 0 ? '-' : '+'} ${Math.abs(v)})`)
        const expr = den ? `\\dfrac{${f(a)}}{${f(b)}}` : `${f(a)}${f(b)}`
        return {
          id: 'math-intervals:g1', kind: 'numeric',
          prompt: r`Сколько целых чисел удовлетворяют неравенству $${expr} ${strict ? '<' : '\\le'} 0$?`,
          answer: count, tol: 0.001,
          hints: ['Отметьте нули на прямой и расставьте знаки справа налево.', den ? 'Нуль знаменателя выколот всегда.' : 'Обе точки — нули числителя.'],
          solution: r`Ответ: $${inclL ? '[' : '('}${left};\ ${right}${inclR ? ']' : ')'}$ — ${count} целых.`,
        }
      },
    },
  ],
}

export const mathSystems: Lesson = {
  id: 'math-systems', subject: 'math', grade: 9,
  title: 'Системы уравнений', summary: 'Подстановка, сложение и графический способ; системы с квадратными уравнениями.',
  difficulty: 2, minutes: 30, sim: 'systems', is3D: false,
  guiding: 'Сумма двух чисел 10, произведение 21. Как найти числа — и сколько может быть ответов?',
  predict: {
    prompt: 'Сколько решений может иметь система «прямая и окружность»?',
    options: ['только одно', '0, 1 или 2', 'всегда 2', 'бесконечно много'],
    correct: 1,
    reveal: 'Прямая может пройти мимо (0), коснуться (1) или пересечь окружность (2).',
  },
  explore: [
    'Выберите прямую и окружность и двигайте сдвиг b: когда решений два, один, ни одного?',
    'Сделайте две параллельные прямые — сколько решений?',
    'Тренажёр «Подстановка и сложение»: решите систему и откройте шаги решения.',
    'Режим «Системы неравенств»: найдите область, где y > x + 1 и внутри окружности.',
  ],
  theory: [
    r`**Решение системы** с двумя переменными — пара $(x;\ y)$, которая обращает в верные равенства оба уравнения. Графически — точка пересечения графиков.`,
    r`**Подстановка:** из одного уравнения выражают переменную и подставляют в другое. Удобно, если коэффициент при переменной равен $\pm 1$.`,
    r`**Сложение:** умножают уравнения на числа так, чтобы коэффициенты при одной переменной стали противоположными, и складывают.`,
    r`Две прямые: пересекаются — одно решение; параллельны — нет решений; совпадают — бесконечно много. Если в системе есть квадратное уравнение, решений может быть до четырёх (окружность и парабола).`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`$\begin{cases} x + y = 10 \\ xy = 21 \end{cases}$`,
    steps: [
      { text: r`Из первого $y = 10 - x$. Подставляем: $x(10 - x) = 21 \Rightarrow x^2 - 10x + 21 = 0$.` },
      { text: r`$x_1 = 3,\ x_2 = 7$; тогда $y_1 = 7,\ y_2 = 3$.` },
      { text: r`Ответ: $(3;\ 7)$ и $(7;\ 3)$ — два решения.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`$\begin{cases} 2x + y = 7 \\ x - y = 2 \end{cases}$`,
    steps: [
      { text: r`Сложите уравнения: $3x = $`, blank: { answer: 9 } },
      { text: r`$x$ =`, blank: { answer: 3 } },
      { text: r`$y$ =`, blank: { answer: 1 } },
    ],
  },
  quiz: [
    { id: 'math-systems:q1', kind: 'numeric', prompt: 'x + y = 5, x − y = 1. Найдите x.', answer: 3, hints: ['Сложите уравнения.'], solution: '2x = 6, x = 3.' },
    { id: 'math-systems:q2', kind: 'mc', prompt: 'Сколько решений у системы y = 2x + 1 и y = 2x − 3?', options: ['одно', 'два', 'ни одного', 'бесконечно много'], correct: 2, hints: ['Сравните наклоны.'], solution: 'Прямые параллельны — решений нет.' },
    { id: 'math-systems:q3', kind: 'numeric', prompt: 'Сколько решений у системы x² + y² = 25, y = 5?', answer: 1, hints: ['Прямая y = 5 касается окружности радиуса 5.'], solution: 'Касание в точке (0; 5).' },
    { id: 'math-systems:q4', kind: 'mc', prompt: 'Какая пара — решение системы y = x², y = x + 2?', options: ['(1; 1)', '(2; 4)', '(0; 2)', '(−2; 4)'], correct: 1, hints: ['Проверьте оба уравнения.'], solution: '(2; 4): 4 = 2², 4 = 2 + 2. Ещё решение (−1; 1).' },
    { id: 'math-systems:q5', kind: 'numeric', prompt: '3x + 2y = 12, x = 2. Найдите y.', answer: 3, hints: ['Подставьте x.'], solution: '6 + 2y = 12, y = 3.' },
  ],
  gens: [
    {
      id: 'math-systems:g1',
      make: () => {
        const x = rnd(-6, 6), y = rnd(-6, 6)
        let a1 = 0, b1 = 0, a2 = 0, b2 = 0
        do { a1 = rnd(-4, 4); b1 = pick([1, -1, 2, 3]); a2 = rnd(-4, 4); b2 = rnd(-4, 4) } while (!a1 || !a2 || !b2 || a1 * b2 - a2 * b1 === 0)
        const t = (k: number, v: string, first = false) => `${k < 0 ? '-' : first ? '' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}`
        const askX = Math.random() < 0.5
        return {
          id: 'math-systems:g1', kind: 'numeric',
          prompt: r`Решите систему и найдите ${askX ? 'x' : 'y'}: $\begin{cases} ${t(a1, 'x', true)} ${t(b1, 'y')} = ${a1 * x + b1 * y} \\ ${t(a2, 'x', true)} ${t(b2, 'y')} = ${a2 * x + b2 * y} \end{cases}$`,
          answer: askX ? x : y, tol: 0.001,
          hints: ['Выразите переменную с коэффициентом ±1 или сложите уравнения, домножив их.'],
          solution: r`$x = ${x},\ y = ${y}$.`,
        }
      },
    },
    {
      id: 'math-systems:g2',
      make: () => {
        const a = rnd(1, 9), b = rnd(1, 9)
        return {
          id: 'math-systems:g2', kind: 'numeric',
          prompt: r`Сумма двух чисел равна ${a + b}, а их произведение ${a * b}. Найдите большее из чисел.`,
          answer: Math.max(a, b), tol: 0.001,
          hints: [r`По Виета числа — корни $t^2 - ${a + b}t + ${a * b} = 0$.`],
          solution: r`Числа ${Math.min(a, b)} и ${Math.max(a, b)}.`,
        }
      },
    },
  ],
}

export const mathProgressions: Lesson = {
  id: 'math-progressions', subject: 'math', grade: 9,
  title: 'Арифметическая и геометрическая прогрессии', summary: 'Формулы n-го члена и суммы, трюк Гаусса, бесконечно убывающая прогрессия.',
  difficulty: 2, minutes: 30, sim: 'progressions', is3D: false,
  guiding: 'Чему равна сумма 1 + 2 + 3 + … + 100? А сумма ½ + ¼ + ⅛ + … до бесконечности?',
  predict: {
    prompt: 'Сумма 1/2 + 1/4 + 1/8 + 1/16 + … (бесконечно) равна…',
    options: ['бесконечности', '1', '2', 'нельзя сказать'],
    correct: 1,
    reveal: 'Ровно 1: S = b₁/(1 − q) = (1/2)/(1 − 1/2) = 1. В модели части заполняют квадрат площади 1.',
  },
  explore: [
    'Арифметическая: нажмите «Трюк Гаусса» и объясните, почему S = (a₁ + aₙ)·n/2.',
    'Геометрическая с q = ½: посмотрите, как ряд заполняет квадрат.',
    'Поставьте q = 2: почему у суммы нет предела?',
    'Сыграйте в «Продолжи ряд» — найдите ловушку, где ряд не прогрессия.',
  ],
  theory: [
    r`**Арифметическая прогрессия:** каждый член больше предыдущего на одно и то же число $d$ (разность). $a_n = a_1 + (n - 1)d$, $\;S_n = \dfrac{a_1 + a_n}{2}\cdot n = \dfrac{2a_1 + (n-1)d}{2}\cdot n$.`,
    r`Характеристическое свойство: $a_n = \dfrac{a_{n-1} + a_{n+1}}{2}$ — каждый член равен среднему арифметическому соседей.`,
    r`**Геометрическая прогрессия:** каждый член в $q$ раз больше предыдущего ($b_1 \ne 0,\ q \ne 0$). $b_n = b_1 q^{n-1}$, $\;S_n = \dfrac{b_1(q^n - 1)}{q - 1}$ при $q \ne 1$. Свойство: $b_n^2 = b_{n-1}b_{n+1}$.`,
    r`**Бесконечно убывающая** геометрическая прогрессия ($|q| < 1$) имеет сумму $S = \dfrac{b_1}{1 - q}$. Так, $0{,}(3) = 0{,}3 + 0{,}03 + \ldots = \dfrac{0{,}3}{1 - 0{,}1} = \dfrac13$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Найдите сумму первых 20 членов арифметической прогрессии $3,\ 7,\ 11,\ \dots$`,
    steps: [
      { text: r`$a_1 = 3$, $d = 4$, $a_{20} = 3 + 19\cdot 4 = 79$.` },
      { text: r`$S_{20} = \dfrac{3 + 79}{2}\cdot 20 = 41\cdot 20 = 820$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Геометрическая прогрессия: $b_1 = 2$, $q = 3$.`,
    steps: [
      { text: r`$b_4$ =`, blank: { answer: 54 } },
      { text: r`$S_4$ =`, blank: { answer: 80 } },
    ],
  },
  quiz: [
    { id: 'math-progressions:q1', kind: 'numeric', prompt: 'Сумма чисел от 1 до 100:', answer: 5050, hints: ['(1 + 100)·100/2'], solution: '5050.' },
    { id: 'math-progressions:q2', kind: 'numeric', prompt: 'a₁ = 5, d = −2. Найдите a₁₀.', answer: -13, hints: ['a₁ + 9d'], solution: '5 − 18 = −13.' },
    { id: 'math-progressions:q3', kind: 'numeric', prompt: 'Сумма бесконечно убывающей прогрессии 6, 2, 2/3, …', answer: 9, hints: ['q = 1/3, S = b₁/(1 − q).'], solution: '6/(2/3) = 9.' },
    { id: 'math-progressions:q4', kind: 'mc', prompt: 'Какая последовательность — геометрическая прогрессия?', options: ['1, 4, 9, 16', '2, 6, 18, 54', '3, 6, 9, 12', '1, 2, 4, 7'], correct: 1, hints: ['Отношение соседних членов постоянно.'], solution: '2, 6, 18, 54: q = 3.' },
    { id: 'math-progressions:q5', kind: 'numeric', prompt: 'Между числами 4 и 16 вставьте одно число, чтобы получилась геометрическая прогрессия с положительными членами.', answer: 8, hints: ['b² = 4·16'], solution: '√64 = 8.' },
  ],
  gens: [
    {
      id: 'math-progressions:g1',
      make: () => {
        const a1 = rnd(-10, 15), d = pick([-3, -2, 2, 3, 4, 5, 7]), n = rnd(8, 30)
        const an = a1 + (n - 1) * d
        const askSum = Math.random() < 0.5
        return {
          id: 'math-progressions:g1', kind: 'numeric',
          prompt: askSum
            ? r`Арифметическая прогрессия: $a_1 = ${a1}$, $d = ${d}$. Найдите сумму первых ${n} членов.`
            : r`Арифметическая прогрессия: $a_1 = ${a1}$, $d = ${d}$. Найдите $a_{${n}}$.`,
          answer: askSum ? ((a1 + an) * n) / 2 : an, tol: 0.001,
          hints: [r`$a_n = a_1 + (n-1)d$`, r`$S_n = \frac{a_1 + a_n}{2}\cdot n$`],
          solution: askSum ? r`$a_{${n}} = ${an}$, $S_{${n}} = \frac{${a1} + ${par(an)}}{2}\cdot ${n} = ${((a1 + an) * n) / 2}$.` : r`$a_{${n}} = ${a1} + ${n - 1}\cdot ${par(d)} = ${an}$.`,
        }
      },
    },
    {
      id: 'math-progressions:g2',
      make: () => {
        const b1 = rnd(1, 5), q = pick([2, 3, -2]), n = rnd(4, 7)
        const S = (b1 * (q ** n - 1)) / (q - 1)
        return {
          id: 'math-progressions:g2', kind: 'numeric',
          prompt: r`Геометрическая прогрессия: $b_1 = ${b1}$, $q = ${q}$. Найдите сумму первых ${n} членов.`,
          answer: S, tol: 0.001,
          hints: [r`$S_n = \frac{b_1(q^n - 1)}{q - 1}$`],
          solution: r`$S_{${n}} = \frac{${b1}\cdot(${par(q)}^{${n}} - 1)}{${q} - 1} = ${S}$.`,
        }
      },
    },
  ],
}

export const mathProbability9: Lesson = {
  id: 'math-probability', subject: 'math', grade: 9,
  title: 'Элементы статистики и теории вероятностей', summary: 'Классическая вероятность, частота, среднее и медиана, закон больших чисел.',
  difficulty: 1, minutes: 25, sim: 'probability', is3D: false,
  guiding: 'Монету бросили 10 раз, выпало 7 орлов. Значит ли это, что вероятность орла 0,7?',
  predict: {
    prompt: 'Монету бросили 10 раз — 7 орлов. Что получится при 10 000 бросков?',
    options: ['около 7000 орлов', 'около 5000 орлов', 'ровно 5000', 'нельзя предсказать'],
    correct: 1,
    reveal: 'Около 5000: частота при большом числе испытаний приближается к вероятности 0,5. В короткой серии разброс большой.',
  },
  explore: [
    'Закон больших чисел: бросьте монету 10 раз, потом +1000. Где оказалась частота?',
    'Переключитесь на кубик: к какому числу стремится частота шестёрки?',
    'Доска Гальтона: почему в средних лунках шариков больше всего?',
  ],
  theory: [
    r`**Классическая вероятность** события $A$: $P(A) = \dfrac{m}{n}$, где $n$ — число всех равновозможных исходов, $m$ — число благоприятных. $0 \le P(A) \le 1$.`,
    r`**Противоположное событие** $\bar A$: $P(\bar A) = 1 - P(A)$. Для **несовместных** событий $P(A + B) = P(A) + P(B)$, для **независимых** $P(AB) = P(A)\cdot P(B)$.`,
    r`**Относительная частота** $W = \dfrac{k}{N}$ — доля опытов, где событие произошло. По **закону больших чисел** при росте $N$ частота приближается к вероятности.`,
    r`**Статистика ряда данных:** среднее арифметическое — сумма, делённая на количество; **медиана** — середина упорядоченного ряда; **мода** — самое частое значение; **размах** — разность наибольшего и наименьшего.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Бросают два кубика. Какова вероятность, что сумма очков равна 8?`,
    steps: [
      { text: r`Всего исходов $6\cdot 6 = 36$.` },
      { text: r`Благоприятные: $(2;6), (3;5), (4;4), (5;3), (6;2)$ — 5 исходов.` },
      { text: r`$P = \dfrac{5}{36} \approx 0{,}14$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Ряд данных: 3, 7, 2, 9, 4, 7, 5.`,
    steps: [
      { text: r`Среднее арифметическое =`, blank: { answer: 5.286, tol: 0.01 } },
      { text: r`Медиана =`, blank: { answer: 5 } },
      { text: r`Размах =`, blank: { answer: 7 } },
    ],
  },
  quiz: [
    { id: 'math-probability:q1', kind: 'numeric', prompt: 'В урне 3 красных и 7 синих шаров. Вероятность достать красный?', answer: 0.3, hints: ['m/n'], solution: '3/10 = 0,3.' },
    { id: 'math-probability:q2', kind: 'numeric', prompt: 'Вероятность выбросить на кубике число больше 4?', answer: 0.3333, tol: 0.01, hints: ['Благоприятны 5 и 6.'], solution: '2/6 = 1/3.' },
    { id: 'math-probability:q3', kind: 'numeric', prompt: 'Монету бросают дважды. Вероятность двух орлов?', answer: 0.25, hints: ['Независимые события: ½ · ½.'], solution: '0,25.' },
    { id: 'math-probability:q4', kind: 'numeric', prompt: 'Медиана ряда 1, 3, 3, 8, 10, 12:', answer: 5.5, hints: ['Чётное число членов — среднее двух средних.'], solution: '(3 + 8)/2 = 5,5.' },
    { id: 'math-probability:q5', kind: 'numeric', prompt: 'P(A) = 0,35. Найдите P(не A).', answer: 0.65, hints: ['1 − P(A)'], solution: '0,65.' },
  ],
  gens: [
    {
      id: 'math-probability:g1',
      make: () => {
        const red = rnd(1, 9), blue = rnd(1, 12), green = rnd(0, 6)
        const n = red + blue + green
        const col = pick<[string, number]>([['красный', red], ['синий', blue], ['не синий', red + green]])
        return {
          id: 'math-probability:g1', kind: 'numeric',
          prompt: `В коробке ${red} красных, ${blue} синих и ${green} зелёных шаров. Наугад достают один. Найдите вероятность, что он ${col[0]}. Ответ округлите до сотых.`,
          answer: Math.round((col[1] / n) * 100) / 100, tol: 0.02,
          hints: [r`$P = \frac{m}{n}$, всего ${n} шаров.`],
          solution: r`$P = \frac{${col[1]}}{${n}} \approx ${dec(col[1] / n)}$.`,
        }
      },
    },
    {
      id: 'math-probability:g2',
      make: () => {
        const s = rnd(2, 12)
        const m = 6 - Math.abs(s - 7)
        return {
          id: 'math-probability:g2', kind: 'numeric',
          prompt: `Бросают два кубика. Какова вероятность, что сумма очков равна ${s}? Ответ округлите до сотых.`,
          answer: Math.round((m / 36) * 100) / 100, tol: 0.03,
          hints: ['Всего 36 исходов. Выпишите пары с нужной суммой.'],
          solution: r`Благоприятных пар ${m}, $P = \frac{${m}}{36} \approx ${dec(m / 36)}$.`,
        }
      },
    },
  ],
}

export const mathTriangles: Lesson = {
  id: 'math-triangles', subject: 'math', grade: 9,
  title: 'Теоремы синусов и косинусов', summary: 'Решение произвольных треугольников, площадь через синус, описанная окружность.',
  difficulty: 2, minutes: 30, sim: 'triangle', is3D: false,
  guiding: 'Теорема Пифагора работает только для прямоугольных треугольников. Чем её заменить для любого треугольника?',
  predict: {
    prompt: 'Стороны 5 и 8, угол между ними 60°. Третья сторона…',
    options: ['13', '7', '√89', '3'],
    correct: 1,
    reveal: 'c² = 25 + 64 − 2·5·8·½ = 49, c = 7. Это теорема косинусов.',
  },
  explore: [
    'Перетащите вершину C так, чтобы угол C стал 90°: во что превращается теорема косинусов?',
    'Сделайте угол тупым: какой знак у косинуса и что стало с центром описанной окружности?',
    'Режим «Теорема синусов»: проверьте, что все три отношения равны 2R.',
    'Решите три задачи в тренажёре «Реши треугольник».',
  ],
  theory: [
    r`**Теорема косинусов:** $a^2 = b^2 + c^2 - 2bc\cos A$. Квадрат стороны равен сумме квадратов двух других минус удвоенное произведение их на косинус угла между ними. При $A = 90^\circ$ — теорема Пифагора.`,
    r`**Теорема синусов:** $\dfrac{a}{\sin A} = \dfrac{b}{\sin B} = \dfrac{c}{\sin C} = 2R$, где $R$ — радиус описанной окружности.`,
    r`**Площадь:** $S = \tfrac12 ab\sin C$. По трём сторонам — **формула Герона** $S = \sqrt{p(p-a)(p-b)(p-c)}$, $p$ — полупериметр.`,
    r`По косинусу видно тип угла: $\cos A > 0$ — острый, $= 0$ — прямой, $< 0$ — тупой. Значит, угол $A$ тупой, если $a^2 > b^2 + c^2$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`В треугольнике $a = 10$, $\angle A = 30^\circ$, $\angle B = 45^\circ$. Найдите $b$ и $R$.`,
    steps: [
      { text: r`По теореме синусов $b = \dfrac{a\sin B}{\sin A} = \dfrac{10\cdot\frac{\sqrt2}{2}}{\frac12} = 10\sqrt2 \approx 14{,}14$.` },
      { text: r`$2R = \dfrac{a}{\sin A} = 20$, $R = 10$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Стороны треугольника 3, 5, 7.`,
    steps: [
      { text: r`Косинус наибольшего угла $\cos C = \dfrac{9 + 25 - 49}{30}$ =`, blank: { answer: -0.5 } },
      { text: r`Наибольший угол (в градусах) =`, blank: { answer: 120 } },
      { text: r`Площадь $\tfrac12\cdot 3\cdot 5\cdot\sin 120^\circ \approx$`, blank: { answer: 6.495, tol: 0.01 } },
    ],
  },
  quiz: [
    { id: 'math-triangles:q1', kind: 'numeric', prompt: 'b = 3, c = 4, ∠A = 90°. Найдите a.', answer: 5, hints: ['cos 90° = 0.'], solution: '5.' },
    { id: 'math-triangles:q2', kind: 'mc', prompt: 'Стороны 4, 5, 7. Треугольник…', options: ['остроугольный', 'прямоугольный', 'тупоугольный', 'не существует'], correct: 2, hints: ['Сравните 7² и 4² + 5².'], solution: '49 > 41 — угол против 7 тупой.' },
    { id: 'math-triangles:q3', kind: 'numeric', prompt: 'a = 6, ∠A = 30°. Найдите радиус описанной окружности.', answer: 6, hints: ['2R = a / sin A'], solution: '2R = 12, R = 6.' },
    { id: 'math-triangles:q4', kind: 'numeric', prompt: 'Площадь треугольника со сторонами 6 и 8 и углом 30° между ними:', answer: 12, hints: ['½ab sin C'], solution: '½·6·8·½ = 12.' },
    { id: 'math-triangles:q5', kind: 'numeric', prompt: 'Площадь треугольника со сторонами 13, 14, 15 (Герон):', answer: 84, hints: ['p = 21'], solution: '√(21·8·7·6) = 84.' },
  ],
  gens: [
    {
      id: 'math-triangles:g1',
      make: () => {
        const b = rnd(2, 10), c = rnd(2, 10), A = pick([60, 120, 90])
        const a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos((A * Math.PI) / 180))
        return {
          id: 'math-triangles:g1', kind: 'numeric',
          prompt: r`В треугольнике $b = ${b}$, $c = ${c}$, $\angle A = ${A}^\circ$. Найдите сторону $a$ (до сотых).`,
          answer: a, tol: 0.01,
          hints: [r`$a^2 = b^2 + c^2 - 2bc\cos A$`, r`$\cos 60^\circ = \frac12,\ \cos 120^\circ = -\frac12$`],
          solution: r`$a = \sqrt{${b * b} + ${c * c} - 2\cdot ${b}\cdot ${c}\cdot\cos ${A}^\circ} \approx ${dec(a)}$.`,
        }
      },
    },
    {
      id: 'math-triangles:g2',
      make: () => {
        const a = rnd(2, 12), b = rnd(2, 12), C = pick([30, 90, 150])
        const S = 0.5 * a * b * Math.sin((C * Math.PI) / 180)
        return {
          id: 'math-triangles:g2', kind: 'numeric',
          prompt: r`Две стороны треугольника ${a} и ${b}, угол между ними $${C}^\circ$. Найдите площадь.`,
          answer: S, tol: 0.01,
          hints: [r`$S = \frac12 ab\sin C$`],
          solution: r`$S = \frac12\cdot ${a}\cdot ${b}\cdot\sin ${C}^\circ = ${dec(S)}$.`,
        }
      },
    },
  ],
}

export const mathVectors: Lesson = {
  id: 'math-vectors', subject: 'math', grade: 9,
  title: 'Векторы на плоскости', summary: 'Координаты, сложение и вычитание, умножение на число, скалярное произведение и угол.',
  difficulty: 2, minutes: 25, sim: 'triangle', is3D: false,
  guiding: 'Самолёт летит на север со скоростью 800 км/ч, ветер дует на восток со скоростью 60 км/ч. Куда и как быстро он на самом деле движется?',
  predict: {
    prompt: 'Скалярное произведение векторов (3; 4) и (4; −3) равно…',
    options: ['0', '25', '24', '−7'],
    correct: 0,
    reveal: '3·4 + 4·(−3) = 0: векторы перпендикулярны.',
  },
  explore: [
    'Режим «Векторы», операция a + b: проследите оба пути по сторонам параллелограмма.',
    'Операция a · b: подберите вектор b так, чтобы произведение стало нулём.',
    'k · a: что происходит при k = −1?',
  ],
  theory: [
    r`**Вектор** — направленный отрезок. Координаты вектора $\overrightarrow{AB} = (x_B - x_A;\ y_B - y_A)$, длина $|\vec a| = \sqrt{x^2 + y^2}$.`,
    r`**Сложение** — по правилу треугольника или параллелограмма, в координатах покоординатно: $\vec a + \vec b = (x_1 + x_2;\ y_1 + y_2)$. **Умножение на число** $k\vec a = (kx;\ ky)$.`,
    r`**Скалярное произведение** $\vec a\cdot\vec b = |\vec a|\,|\vec b|\cos\varphi = x_1x_2 + y_1y_2$. Отсюда угол: $\cos\varphi = \dfrac{\vec a\cdot\vec b}{|\vec a|\,|\vec b|}$.`,
    r`Векторы **перпендикулярны** $\iff \vec a\cdot\vec b = 0$. **Коллинеарны** $\iff$ координаты пропорциональны: $\frac{x_1}{x_2} = \frac{y_1}{y_2}$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Найдите угол между векторами $\vec a = (1;\ 1)$ и $\vec b = (0;\ 2)$.`,
    steps: [
      { text: r`$\vec a\cdot\vec b = 0 + 2 = 2$, $|\vec a| = \sqrt2$, $|\vec b| = 2$.` },
      { text: r`$\cos\varphi = \dfrac{2}{2\sqrt2} = \dfrac{\sqrt2}{2}$, $\varphi = 45^\circ$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`$\vec a = (6;\ 8)$, $\vec b = (-3;\ 4)$.`,
    steps: [
      { text: r`$|\vec a|$ =`, blank: { answer: 10 } },
      { text: r`$\vec a\cdot\vec b$ =`, blank: { answer: 14 } },
      { text: r`Абсцисса вектора $\vec a - 2\vec b$ =`, blank: { answer: 12 } },
    ],
  },
  quiz: [
    { id: 'math-vectors:q1', kind: 'numeric', prompt: 'Длина вектора (5; 12):', answer: 13, hints: ['√(x² + y²)'], solution: '13.' },
    { id: 'math-vectors:q2', kind: 'mc', prompt: 'A(1; 2), B(4; 6). Координаты вектора AB:', options: ['(5; 8)', '(3; 4)', '(−3; −4)', '(4; 3)'], correct: 1, hints: ['Конец минус начало.'], solution: '(3; 4).' },
    { id: 'math-vectors:q3', kind: 'numeric', prompt: 'При каком m векторы (2; m) и (3; −6) перпендикулярны?', answer: 1, hints: ['6 − 6m = 0'], solution: 'm = 1.' },
    { id: 'math-vectors:q4', kind: 'mc', prompt: 'Какие векторы коллинеарны?', options: ['(1; 2) и (2; 1)', '(2; −4) и (−1; 2)', '(1; 0) и (0; 1)', '(3; 3) и (3; −3)'], correct: 1, hints: ['Координаты пропорциональны.'], solution: '(2; −4) = −2·(−1; 2).' },
    { id: 'math-vectors:q5', kind: 'numeric', prompt: 'Скорость самолёта 800 км/ч на север, ветер 60 км/ч на восток. Скорость относительно земли (км/ч)?', answer: 802.25, tol: 0.002, hints: ['Длина суммы перпендикулярных векторов.'], solution: '√(800² + 60²) ≈ 802,2 км/ч.' },
  ],
  gens: [
    {
      id: 'math-vectors:g1',
      make: () => {
        const a = [rnd(-6, 6), rnd(-6, 6)], b = [rnd(-6, 6), rnd(-6, 6)]
        return {
          id: 'math-vectors:g1', kind: 'numeric',
          prompt: r`Найдите скалярное произведение векторов $\vec a = (${a[0]};\ ${a[1]})$ и $\vec b = (${b[0]};\ ${b[1]})$.`,
          answer: a[0] * b[0] + a[1] * b[1], tol: 0.001,
          hints: [r`$x_1x_2 + y_1y_2$`],
          solution: r`$${a[0]}\cdot ${par(b[0])} + ${a[1]}\cdot ${par(b[1])} = ${a[0] * b[0] + a[1] * b[1]}$.`,
        }
      },
    },
    {
      id: 'math-vectors:g2',
      make: () => {
        const [x, y, L] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]])
        const sx = pick([1, -1]), sy = pick([1, -1])
        const ax = rnd(-5, 5), ay = rnd(-5, 5)
        return {
          id: 'math-vectors:g2', kind: 'numeric',
          prompt: r`Найдите длину вектора $\overrightarrow{AB}$, если $A(${ax};\ ${ay})$, $B(${ax + sx * x};\ ${ay + sy * y})$.`,
          answer: L, tol: 0.001,
          hints: ['Найдите координаты вектора: конец минус начало.'],
          solution: r`$\overrightarrow{AB} = (${sx * x};\ ${sy * y})$, $|\overrightarrow{AB}| = \sqrt{${x * x} + ${y * y}} = ${L}$.`,
        }
      },
    },
  ],
}

export const MATH9 = [mathQuadratic, mathQuadIneq, mathIntervals, mathSystems, mathProgressions, mathProbability9, mathTriangles, mathVectors]
