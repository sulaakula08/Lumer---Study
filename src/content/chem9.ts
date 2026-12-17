import type { Lesson } from './types'
import { molarMass, ftex } from '../sims/chem/chem'

/* Chemistry, grade 9: bonding, electrolytes, ion exchange, redox, metals,
   non-metals, calculations by equations. */

const r = String.raw
const rnd = (lo: number, hi: number, step = 1) => lo + Math.round((Math.random() * (hi - lo)) / step) * step
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const dec = (v: number, d = 2) => (+v.toFixed(d)).toString().replace('.', '{,}')
const M = (f: string) => molarMass(f)
const t = ftex

export const chemBonding: Lesson = {
  id: 'chem-bonding', subject: 'chemistry', grade: 9,
  title: 'Химическая связь', summary: 'Ионная, ковалентная и металлическая связь: что решает разница электроотрицательностей.',
  difficulty: 1, minutes: 25, sim: 'molecule', is3D: true,
  guiding: 'Почему поваренная соль — твёрдый кристалл, а хлор и вода при той же температуре — газ и жидкость?',
  predict: {
    prompt: 'Какая связь в молекуле HCl?',
    options: ['ковалентная неполярная', 'ковалентная полярная', 'ионная', 'металлическая'],
    correct: 1,
    reveal: 'Ковалентная полярная: общая электронная пара смещена к более электроотрицательному хлору (3,16 против 2,20 у водорода).',
  },
  explore: [
    'Соберите H₂O и посмотрите на стрелку дипольного момента: куда она направлена?',
    'Соберите CO₂: связи полярны, но молекула в целом неполярна. Почему?',
    'Сравните CH₄ и NH₃: у какой молекулы есть неподелённая пара?',
    'Откройте модель «Кристаллические решётки» и сравните NaCl с алмазом.',
  ],
  theory: [
    r`**Химическая связь** возникает, когда атомы образуют общие электронные пары или обмениваются электронами, чтобы получить устойчивую оболочку (чаще всего — восемь внешних электронов, **октет**).`,
    r`**Ковалентная связь** — общая электронная пара. Если атомы одинаковые ($\mathrm{H_2}$, $\mathrm{Cl_2}$, $\mathrm{O_2}$), пара посередине — связь **неполярная**. Если разные ($\mathrm{HCl}$, $\mathrm{H_2O}$), пара смещена к более электроотрицательному атому — связь **полярная**, на атомах частичные заряды $\delta+$ и $\delta-$.`,
    r`**Ионная связь** — притяжение ионов. Металл отдаёт электроны и становится катионом, неметалл принимает и становится анионом: $\mathrm{Na^0 - e^- \rightarrow Na^+}$, $\mathrm{Cl^0 + e^- \rightarrow Cl^-}$. Ориентир: разница электроотрицательностей $\Delta\chi > 1{,}7$.`,
    r`**Металлическая связь** — катионы металла в «облаке» общих свободных электронов. Отсюда блеск, пластичность и электропроводность металлов.`,
    r`Шкала по $\Delta\chi$: $0$ — неполярная, $0 < \Delta\chi < 1{,}7$ — полярная, $\Delta\chi > 1{,}7$ — ионная. Это ориентир, а не закон: граница размыта.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Определите тип связи в веществах: $\mathrm{N_2}$, $\mathrm{NH_3}$, $\mathrm{KF}$, $\mathrm{Fe}$.`,
    steps: [
      { text: r`$\mathrm{N_2}$: атомы одинаковые, $\Delta\chi = 0$ — ковалентная неполярная (тройная связь $\mathrm{N\equiv N}$).` },
      { text: r`$\mathrm{NH_3}$: $\Delta\chi = 3{,}04 - 2{,}20 = 0{,}84$ — ковалентная полярная.` },
      { text: r`$\mathrm{KF}$: $\Delta\chi = 3{,}98 - 0{,}82 = 3{,}16 > 1{,}7$ — ионная.` },
      { text: r`$\mathrm{Fe}$: простое вещество-металл — металлическая связь.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Электроотрицательности: $\chi(\mathrm{O}) = 3{,}44$, $\chi(\mathrm{H}) = 2{,}20$, $\chi(\mathrm{Mg}) = 1{,}31$.`,
    steps: [
      { text: r`$\Delta\chi$ в связи O–H равна`, blank: { answer: 1.24 } },
      { text: r`$\Delta\chi$ в MgO равна`, blank: { answer: 2.13 } },
      { text: r`Сколько общих электронных пар в молекуле $\mathrm{N_2}$?`, blank: { answer: 3 } },
    ],
  },
  quiz: [
    { id: 'chem-bonding:q1', kind: 'mc', prompt: 'В каком веществе связь ионная?', options: ['HCl', 'CaCl₂', 'Cl₂', 'CCl₄'], correct: 1, hints: ['Ищите металл + неметалл.'], solution: 'CaCl₂: кальций — металл, хлор — неметалл, Δχ ≈ 2,2.' },
    { id: 'chem-bonding:q2', kind: 'mc', prompt: 'Ковалентная неполярная связь в молекуле…', options: ['H₂O', 'NH₃', 'O₂', 'HF'], correct: 2, hints: ['Неполярная — между одинаковыми атомами.'], solution: 'O₂: два одинаковых атома кислорода.' },
    { id: 'chem-bonding:q3', kind: 'order', prompt: 'Расположите связи по возрастанию полярности:', items: ['H–H', 'H–C', 'H–N', 'H–O', 'H–F'], hints: ['Сравните электроотрицательности C, N, O, F.'], solution: 'Δχ: 0 < 0,35 < 0,84 < 1,24 < 1,78.' },
    { id: 'chem-bonding:q4', kind: 'numeric', prompt: 'Сколько электронов недостаёт атому хлора до октета?', answer: 1, hints: ['У хлора 7 внешних электронов.'], solution: '8 − 7 = 1: поэтому хлор легко принимает один электрон.' },
    { id: 'chem-bonding:q5', kind: 'mc', prompt: 'Почему металлы проводят электрический ток?', options: ['в них есть ионы обоих знаков', 'в них есть свободные электроны', 'у них полярные связи', 'они твёрдые'], correct: 1, hints: ['Что переносит заряд в проводе?'], solution: 'Металлическая связь: общие электроны свободно движутся между катионами.' },
  ],
  gens: [
    {
      id: 'chem-bonding:g1',
      make: () => {
        const pairs: [string, number, string, number][] = [['Na', 0.93, 'Cl', 3.16], ['H', 2.2, 'O', 3.44], ['C', 2.55, 'O', 3.44], ['K', 0.82, 'F', 3.98], ['H', 2.2, 'S', 2.58], ['Mg', 1.31, 'O', 3.44], ['N', 3.04, 'H', 2.2], ['Ca', 1.0, 'Cl', 3.16]]
        const [a, xa, b, xb] = pick(pairs)
        const d = Math.abs(xb - xa)
        const kind = d > 1.7 ? 2 : d > 0.4 ? 1 : 0
        return {
          id: 'chem-bonding:g1', kind: 'mc',
          prompt: r`$\chi(\mathrm{${a}}) = ${dec(xa)}$, $\chi(\mathrm{${b}}) = ${dec(xb)}$. Какая связь между ${a} и ${b}?`,
          options: ['ковалентная неполярная (или почти неполярная)', 'ковалентная полярная', 'ионная'], correct: kind,
          hints: [r`Найдите $\Delta\chi$ и сравните с 1,7.`],
          solution: r`$\Delta\chi = ${dec(d)}$ — ${['почти неполярная', 'полярная ковалентная', 'ионная'][kind]}.`,
        }
      },
    },
  ],
}

export const chemDissociation: Lesson = {
  id: 'chem-dissociation', subject: 'chemistry', grade: 9,
  title: 'Электролитическая диссоциация', summary: 'Почему раствор соли проводит ток, а раствор сахара — нет. Сильные и слабые электролиты.',
  difficulty: 1, minutes: 25, sim: 'ions', is3D: false,
  guiding: 'Дистиллированная вода почти не проводит ток. Почему стоит бросить в неё щепотку соли — и лампа загорается?',
  predict: {
    prompt: 'Раствор какого вещества НЕ будет проводить ток?',
    options: ['поваренной соли', 'соляной кислоты', 'сахара', 'гидроксида натрия'],
    correct: 2,
    reveal: 'Сахара: его молекулы в воде не распадаются на ионы. Переносить заряд нечему.',
  },
  explore: [
    'В режиме «Диссоциация» включите ток для NaCl, затем для сахарозы. Сравните лампу.',
    'Посмотрите на уксусную кислоту: сколько молекул распалось на ионы? Следите несколько секунд.',
    'Включите ток и проследите, куда идут катионы, а куда анионы.',
    'Сравните CaCl₂ и NaCl: сколько ионов даёт одна формульная единица?',
  ],
  theory: [
    r`**Электролиты** — вещества, растворы или расплавы которых проводят ток: соли, кислоты, щёлочи. **Неэлектролиты** — сахар, спирт, кислород: их молекулы остаются целыми.`,
    r`**Электролитическая диссоциация** — распад электролита на ионы под действием полярных молекул воды (теория Аррениуса). Ионы окружены молекулами воды — гидратированы.`,
    r`**Кислоты** при диссоциации дают катионы водорода: $\mathrm{HCl \rightarrow H^+ + Cl^-}$. **Основания** (щёлочи) — гидроксид-ионы: $\mathrm{NaOH \rightarrow Na^+ + OH^-}$. **Соли** — катионы металла и анионы кислотного остатка: $\mathrm{Al_2(SO_4)_3 \rightarrow 2Al^{3+} + 3SO_4^{2-}}$.`,
    r`**Степень диссоциации** $\alpha = \dfrac{n_{\text{расп}}}{n_{\text{общ}}}$. Сильные электролиты ($\alpha \approx 1$): почти все соли, $\mathrm{HCl, HNO_3, H_2SO_4}$, щёлочи. Слабые ($\alpha \ll 1$): $\mathrm{CH_3COOH}$, $\mathrm{H_2CO_3}$, $\mathrm{NH_3\cdot H_2O}$, вода. У слабых диссоциация обратима: $\rightleftarrows$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Сколько моль ионов образуется при полной диссоциации 0,2 моль $\mathrm{Fe_2(SO_4)_3}$?`,
    steps: [
      { text: r`$\mathrm{Fe_2(SO_4)_3 \rightarrow 2Fe^{3+} + 3SO_4^{2-}}$ — из одной формульной единицы 5 ионов.` },
      { text: r`$n(\text{ионов}) = 0{,}2 \cdot 5 = 1$ моль.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Из 200 молекул слабой кислоты на ионы распались 6.`,
    steps: [
      { text: r`Степень диссоциации $\alpha$ (в долях) =`, blank: { answer: 0.03 } },
      { text: r`То же в процентах =`, blank: { answer: 3, unit: '%' } },
      { text: r`Сколько ионов образуется при диссоциации одной формульной единицы $\mathrm{K_3PO_4}$?`, blank: { answer: 4 } },
    ],
  },
  quiz: [
    { id: 'chem-dissociation:q1', kind: 'mc', prompt: 'Какое вещество — слабый электролит?', options: ['HNO₃', 'KOH', 'CH₃COOH', 'NaCl'], correct: 2, hints: ['Уксусная кислота в модели распадается частично.'], solution: 'Уксусная кислота: α ≈ 1–4%.' },
    { id: 'chem-dissociation:q2', kind: 'mc', prompt: 'Какие ионы образуются при диссоциации любой кислоты?', options: ['OH⁻', 'H⁺', 'Na⁺', 'Cl⁻'], correct: 1, hints: ['Именно они дают кислый вкус и меняют цвет индикатора.'], solution: 'Катионы водорода H⁺.' },
    { id: 'chem-dissociation:q3', kind: 'numeric', prompt: 'Сколько ионов даёт одна формульная единица Ca(NO₃)₂?', answer: 3, hints: ['Ca(NO₃)₂ → Ca²⁺ + 2NO₃⁻'], solution: '1 + 2 = 3.' },
    { id: 'chem-dissociation:q4', kind: 'mc', prompt: 'К какому электроду движутся катионы?', options: ['к аноду (+)', 'к катоду (−)', 'стоят на месте', 'к обоим'], correct: 1, hints: ['Разноимённые заряды притягиваются.'], solution: 'Катионы (+) идут к катоду (−).' },
    { id: 'chem-dissociation:q5', kind: 'numeric', prompt: 'В растворе 0,5 моль Na₂SO₄. Сколько моль ионов Na⁺?', answer: 1, unit: 'моль', hints: ['Na₂SO₄ → 2Na⁺ + SO₄²⁻'], solution: '0,5 · 2 = 1 моль.' },
  ],
  gens: [
    {
      id: 'chem-dissociation:g1',
      make: () => {
        const s = pick<[string, number, string]>([['NaCl', 2, 'Na^+ + Cl^-'], ['CaCl2', 3, 'Ca^{2+} + 2Cl^-'], ['AlCl3', 4, 'Al^{3+} + 3Cl^-'], ['Na2SO4', 3, '2Na^+ + SO_4^{2-}'], ['K3PO4', 4, '3K^+ + PO_4^{3-}'], ['Fe2(SO4)3', 5, '2Fe^{3+} + 3SO_4^{2-}']])
        const n = rnd(1, 9) / 10
        return {
          id: 'chem-dissociation:g1', kind: 'numeric',
          prompt: r`Сколько моль ионов образуется при полной диссоциации $${dec(n, 1)}$ моль $${t(s[0])}$?`,
          answer: n * s[1], unit: 'моль',
          hints: [r`Запишите уравнение диссоциации и сосчитайте ионы.`],
          solution: r`$${t(s[0])} \rightarrow \mathrm{${s[2]}}$: ${s[1]} иона, $n = ${dec(n, 1)}\cdot ${s[1]} = ${dec(n * s[1], 1)}$ моль.`,
        }
      },
    },
    {
      id: 'chem-dissociation:g2',
      make: () => {
        const N = pick([100, 200, 500, 1000]), k = rnd(2, 30)
        return {
          id: 'chem-dissociation:g2', kind: 'numeric',
          prompt: `Из ${N} молекул электролита на ионы распались ${k}. Найдите степень диссоциации в процентах.`,
          answer: (k / N) * 100, unit: '%',
          hints: [r`$\alpha = \dfrac{n_{\text{расп}}}{n_{\text{общ}}}\cdot 100\%$`],
          solution: r`$\alpha = \dfrac{${k}}{${N}}\cdot 100\% = ${dec((k / N) * 100, 1)}\%$.`,
        }
      },
    },
  ],
}

export const chemIonExchange: Lesson = {
  id: 'chem-ionexchange', subject: 'chemistry', grade: 9,
  title: 'Реакции ионного обмена', summary: 'Когда реакция в растворе идёт до конца: осадок, газ или вода. Полные и сокращённые ионные уравнения.',
  difficulty: 2, minutes: 30, sim: 'ions', is3D: false,
  guiding: 'Если слить растворы NaCl и KNO₃, ничего не произойдёт. А если BaCl₂ и Na₂SO₄ — выпадет белый осадок. В чём разница?',
  predict: {
    prompt: 'Что произойдёт при сливании растворов AgNO₃ и NaCl?',
    options: ['ничего', 'выделится газ', 'выпадет белый осадок', 'раствор станет синим'],
    correct: 2,
    reveal: 'Выпадет белый творожистый осадок AgCl: ионы Ag⁺ и Cl⁻ связываются в нерастворимое вещество.',
  },
  explore: [
    'Режим «Смешай растворы»: Na₂SO₄ + BaCl₂. Какие ионы остались свободными после реакции?',
    'Прилейте HCl к Na₂CO₃: что образуется и куда девается?',
    'Слейте NaCl и KNO₃. Почему сокращённого уравнения нет?',
    'Найдите в таблице растворимости все нерастворимые соли серебра.',
    'Получите голубой осадок Cu(OH)₂ и бурый Fe(OH)₃.',
  ],
  theory: [
    r`В растворе электролиты существуют в виде ионов, поэтому реакция между ними — это **обмен ионами**. Реакция идёт до конца, если ионы связываются в вещество, которое уходит из раствора: **осадок** ↓, **газ** ↑ или **слабый электролит** (обычно вода).`,
    r`Пример: $\mathrm{BaCl_2 + Na_2SO_4 \rightarrow BaSO_4\downarrow + 2NaCl}$. Полное ионное уравнение: $\mathrm{Ba^{2+} + 2Cl^- + 2Na^+ + SO_4^{2-} \rightarrow BaSO_4\downarrow + 2Na^+ + 2Cl^-}$.`,
    r`Ионы $\mathrm{Na^+}$ и $\mathrm{Cl^-}$ есть в обеих частях — это **ионы-наблюдатели**, их сокращают. Остаётся **сокращённое ионное уравнение** $\mathrm{Ba^{2+} + SO_4^{2-} \rightarrow BaSO_4\downarrow}$ — суть реакции: любой растворимый сульфат даст осадок с любой растворимой солью бария.`,
    r`В ионном виде **не расписывают**: осадки, газы, воду, слабые электролиты, оксиды. Растворимость проверяют по таблице растворимости.`,
    r`Нейтрализация: $\mathrm{H^+ + OH^- \rightarrow H_2O}$. Кислота с карбонатом: $\mathrm{2H^+ + CO_3^{2-} \rightarrow CO_2\uparrow + H_2O}$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Составьте ионные уравнения реакции $\mathrm{CuSO_4 + NaOH}$.`,
    steps: [
      { text: r`Молекулярное: $\mathrm{CuSO_4 + 2NaOH \rightarrow Cu(OH)_2\downarrow + Na_2SO_4}$. По таблице $\mathrm{Cu(OH)_2}$ нерастворим.` },
      { text: r`Полное ионное: $\mathrm{Cu^{2+} + SO_4^{2-} + 2Na^+ + 2OH^- \rightarrow Cu(OH)_2\downarrow + 2Na^+ + SO_4^{2-}}$.` },
      { text: r`Сокращаем наблюдателей: $\mathrm{Cu^{2+} + 2OH^- \rightarrow Cu(OH)_2\downarrow}$ — голубой осадок.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`$\mathrm{K_2CO_3 + 2HCl \rightarrow 2KCl + CO_2\uparrow + H_2O}$.`,
    steps: [
      { text: r`Сколько ионов $\mathrm{H^+}$ в сокращённом уравнении?`, blank: { answer: 2 } },
      { text: r`Сумма коэффициентов в сокращённом уравнении $\mathrm{2H^+ + CO_3^{2-} \rightarrow CO_2 + H_2O}$ =`, blank: { answer: 5 } },
    ],
  },
  quiz: [
    { id: 'chem-ionexchange:q1', kind: 'mc', prompt: 'Какая пара растворов даст осадок?', options: ['KNO₃ и NaCl', 'BaCl₂ и K₂SO₄', 'NaOH и KCl', 'HNO₃ и NaNO₃'], correct: 1, hints: ['Ищите в таблице растворимости «Н».'], solution: 'BaSO₄ нерастворим.' },
    { id: 'chem-ionexchange:q2', kind: 'mc', prompt: 'Сокращённое уравнение H⁺ + OH⁻ → H₂O соответствует реакции…', options: ['HCl + NaOH', 'H₂SO₄ + Ba(OH)₂', 'HCl + Cu(OH)₂', 'H₂CO₃ + NaOH'], correct: 0, hints: ['Остальные варианты дают осадок, нерастворимое основание или слабую кислоту.'], solution: 'Только HCl + NaOH: обе — сильные электролиты, продукт — вода.' },
    { id: 'chem-ionexchange:q3', kind: 'mc', prompt: 'Какой ион обнаруживают раствором AgNO₃?', options: ['SO₄²⁻', 'Cl⁻', 'NO₃⁻', 'Na⁺'], correct: 1, hints: ['AgCl — белый творожистый осадок.'], solution: 'Хлорид-ион Cl⁻.' },
    { id: 'chem-ionexchange:q4', kind: 'numeric', prompt: 'Сумма коэффициентов в сокращённом уравнении Fe³⁺ + 3OH⁻ → Fe(OH)₃↓', answer: 5, hints: ['1 + 3 + 1'], solution: '1 + 3 + 1 = 5.' },
    { id: 'chem-ionexchange:q5', kind: 'mc', prompt: 'Почему при сливании NaCl и KNO₃ реакция не идёт?', options: ['вещества не растворимы', 'не образуется осадок, газ или вода', 'нужно нагревание', 'нужен катализатор'], correct: 1, hints: ['Все возможные продукты растворимы.'], solution: 'Все ионы остаются в растворе — признака реакции нет.' },
  ],
  gens: [
    {
      id: 'chem-ionexchange:g1',
      make: () => {
        const q = pick<[string, string, number, string]>([
          ['BaCl2', 'Na2SO4', 0, 'BaSO₄↓'], ['AgNO3', 'KCl', 0, 'AgCl↓'], ['Na2CO3', 'HCl', 1, 'CO₂↑'], ['NaOH', 'HNO3', 2, 'H₂O'], ['KNO3', 'NaCl', 3, '—'], ['CuSO4', 'KOH', 0, 'Cu(OH)₂↓'], ['NaCl', 'Ba(NO3)2', 3, '—'], ['K2CO3', 'H2SO4', 1, 'CO₂↑'],
        ])
        return {
          id: 'chem-ionexchange:g1', kind: 'mc',
          prompt: r`Что произойдёт при сливании растворов $${t(q[0])}$ и $${t(q[1])}$?`,
          options: ['выпадет осадок', 'выделится газ', 'образуется вода', 'реакция не пойдёт'], correct: q[2],
          hints: ['Поменяйте ионы местами и проверьте продукты по таблице растворимости.'],
          solution: q[2] === 3 ? 'Все продукты растворимы — реакция не идёт.' : `Образуется ${q[3]}.`,
        }
      },
    },
  ],
}

export const chemRedox: Lesson = {
  id: 'chem-redox', subject: 'chemistry', grade: 9,
  title: 'Окислительно-восстановительные реакции', summary: 'Степени окисления, окислитель и восстановитель, метод электронного баланса.',
  difficulty: 2, minutes: 35, sim: 'redox', is3D: false,
  guiding: 'Ржавление железа, горение, работа батарейки и дыхание — что в них общего?',
  predict: {
    prompt: 'В реакции Zn + 2HCl → ZnCl₂ + H₂ цинк…',
    options: ['принимает электроны', 'отдаёт электроны', 'не меняет степень окисления', 'становится анионом'],
    correct: 1,
    reveal: 'Отдаёт: Zn⁰ − 2e⁻ → Zn⁺². Цинк окисляется, он — восстановитель.',
  },
  explore: [
    'Расставьте степени окисления в реакции цинка с кислотой и проверьте.',
    'Найдите восстановитель и окислитель в реакции железа с CuSO₄.',
    'Составьте электронный баланс для горения алюминия: откуда коэффициенты 4 и 3?',
    'Попробуйте реакцию меди с азотной кислотой (●●●).',
  ],
  theory: [
    r`**Степень окисления** — условный заряд атома, если считать все связи ионными. Правила: у простого вещества $0$; кислород обычно $-2$, водород $+1$, металлы IA $+1$, IIA $+2$, алюминий $+3$; сумма в молекуле $0$, в ионе — заряд иона.`,
    r`**Окислительно-восстановительные реакции** (ОВР) — реакции, в которых степени окисления меняются. **Окисление** — отдача электронов, степень окисления растёт. **Восстановление** — приём электронов, степень окисления падает.`,
    r`**Восстановитель** отдаёт электроны (и сам окисляется), **окислитель** принимает (и сам восстанавливается). Типичные восстановители: металлы, $\mathrm{H_2}$, $\mathrm{C}$, $\mathrm{CO}$. Окислители: $\mathrm{O_2}$, галогены, $\mathrm{HNO_3}$, $\mathrm{KMnO_4}$.`,
    r`**Электронный баланс**: число отданных электронов равно числу принятых. Находят НОК чисел электронов, множители — коэффициенты перед окислителем и восстановителем. Остальное подбирают по атомам.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Расставьте коэффициенты методом электронного баланса: $\mathrm{Al + O_2 \rightarrow Al_2O_3}$.`,
    steps: [
      { text: r`$\mathrm{Al^0 - 3e^- \rightarrow Al^{+3}}$ — окисление, алюминий — восстановитель.` },
      { text: r`$\mathrm{O_2^0 + 4e^- \rightarrow 2O^{-2}}$ — восстановление, кислород — окислитель.` },
      { text: r`НОК(3, 4) = 12: множители $4$ у Al и $3$ у $\mathrm{O_2}$.` },
      { text: r`$\mathrm{4Al + 3O_2 \rightarrow 2Al_2O_3}$.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Найдите степени окисления.`,
    steps: [
      { text: r`Степень окисления серы в $\mathrm{H_2SO_4}$:`, blank: { answer: 6 } },
      { text: r`Степень окисления марганца в $\mathrm{KMnO_4}$:`, blank: { answer: 7 } },
      { text: r`Степень окисления азота в $\mathrm{NH_3}$:`, blank: { answer: -3 } },
    ],
  },
  quiz: [
    { id: 'chem-redox:q1', kind: 'numeric', prompt: 'Степень окисления хрома в K₂Cr₂O₇:', answer: 6, hints: ['2·(+1) + 2x + 7·(−2) = 0'], solution: '2 + 2x − 14 = 0 → x = +6.' },
    { id: 'chem-redox:q2', kind: 'mc', prompt: 'Окислитель в реакции Fe + CuSO₄ → FeSO₄ + Cu:', options: ['Fe', 'Cu²⁺ (CuSO₄)', 'SO₄²⁻', 'FeSO₄'], correct: 1, hints: ['Кто принимает электроны?'], solution: 'Cu⁺² + 2e⁻ → Cu⁰: медь понижает степень окисления — окислитель CuSO₄.' },
    { id: 'chem-redox:q3', kind: 'mc', prompt: 'Какая реакция НЕ окислительно-восстановительная?', options: ['2H₂ + O₂ → 2H₂O', 'NaOH + HCl → NaCl + H₂O', 'Zn + 2HCl → ZnCl₂ + H₂', 'Fe + S → FeS'], correct: 1, hints: ['Найдите, где степени окисления не меняются.'], solution: 'Нейтрализация: все степени окисления сохраняются.' },
    { id: 'chem-redox:q4', kind: 'numeric', prompt: 'Сколько электронов принимает N⁺⁵ при переходе в N⁺²?', answer: 3, hints: ['5 − 2'], solution: '3 электрона.' },
    { id: 'chem-redox:q5', kind: 'numeric', prompt: 'Коэффициент перед O₂ в уравнении 4NH₃ + ?O₂ → 4NO + 6H₂O', answer: 5, hints: ['Сосчитайте атомы кислорода справа: 4 + 6.'], solution: '10 атомов O справа → 5O₂.' },
  ],
  gens: [
    {
      id: 'chem-redox:g1',
      make: () => {
        const q = pick<[string, string, number, string]>([
          ['H2SO4', 'S', 6, '2·(+1) + x + 4·(−2) = 0'], ['HNO3', 'N', 5, '+1 + x + 3·(−2) = 0'], ['KMnO4', 'Mn', 7, '+1 + x + 4·(−2) = 0'], ['K2Cr2O7', 'Cr', 6, '2 + 2x − 14 = 0'], ['NH3', 'N', -3, 'x + 3·(+1) = 0'],
          ['H2S', 'S', -2, '2·(+1) + x = 0'], ['SO2', 'S', 4, 'x + 2·(−2) = 0'], ['Fe2O3', 'Fe', 3, '2x + 3·(−2) = 0'], ['P2O5', 'P', 5, '2x + 5·(−2) = 0'], ['NaClO3', 'Cl', 5, '+1 + x − 6 = 0'], ['CH4', 'C', -4, 'x + 4 = 0'], ['MnO2', 'Mn', 4, 'x − 4 = 0'],
        ])
        return {
          id: 'chem-redox:g1', kind: 'numeric',
          prompt: r`Найдите степень окисления ${q[1]} в $${t(q[0])}$.`,
          answer: q[2], tol: 0.001,
          hints: ['Сумма степеней окисления в молекуле равна нулю; O = −2, H = +1.'],
          solution: `${q[3]} → ${q[1]} ${q[2] > 0 ? '+' : ''}${q[2]}.`,
        }
      },
    },
  ],
}

export const chemMetals: Lesson = {
  id: 'chem-metals', subject: 'chemistry', grade: 9,
  title: 'Металлы и их соединения', summary: 'Ряд активности, реакции с водой, кислотами и солями; щелочные металлы, кальций, алюминий, железо.',
  difficulty: 2, minutes: 30, sim: 'testtubes', is3D: false,
  guiding: 'Почему железный гвоздь в растворе медного купороса покрывается красным налётом, а медная проволока в растворе цинковой соли остаётся чистой?',
  predict: {
    prompt: 'Что будет, если опустить медную пластинку в соляную кислоту?',
    options: ['бурно выделится водород', 'медленно выделится водород', 'ничего не произойдёт', 'пластинка растворится'],
    correct: 2,
    reveal: 'Ничего: медь стоит в ряду активности после водорода и не вытесняет его из кислот.',
  },
  explore: [
    'Опустите цинк в CuSO₄: что появилось на пластинке и что стало с цветом раствора?',
    'Сравните цинк, железо и магний в соляной кислоте: где пузырьков больше?',
    'Бросьте натрий в раствор CuSO₄. Почему медь не выделилась?',
    'Попробуйте медь в растворе AgNO₃.',
  ],
  theory: [
    r`Атомы металлов легко **отдают** внешние электроны — все металлы **восстановители**. Чем левее металл в **ряду активности** (ряду напряжений), тем он активнее: $\mathrm{K, Ca, Na, Mg, Al, Zn, Fe, Pb, (H_2), Cu, Hg, Ag, Au}$.`,
    r`**С водой** при обычных условиях реагируют щелочные и щёлочноземельные металлы: $\mathrm{2Na + 2H_2O \rightarrow 2NaOH + H_2\uparrow}$. **С кислотами** (кроме $\mathrm{HNO_3}$ и конц. $\mathrm{H_2SO_4}$) — металлы, стоящие до водорода: $\mathrm{Zn + 2HCl \rightarrow ZnCl_2 + H_2\uparrow}$.`,
    r`**С растворами солей**: более активный металл вытесняет менее активный: $\mathrm{Fe + CuSO_4 \rightarrow FeSO_4 + Cu}$. Исключение — металлы, реагирующие с водой: натрий в растворе соли реагирует с водой.`,
    r`Важные соединения: $\mathrm{NaOH}$ (едкий натр), $\mathrm{CaCO_3}$ (мел, мрамор), $\mathrm{Ca(OH)_2}$ (гашёная известь), $\mathrm{Al_2O_3}$ — амфотерный оксид, $\mathrm{Fe_2O_3}$ — ржавчина. Алюминий и его оксид реагируют и с кислотами, и со щелочами — это **амфотерность**.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Какую массу меди можно получить, опустив избыток железа в раствор, содержащий 16 г $\mathrm{CuSO_4}$?`,
    steps: [
      { text: r`$\mathrm{Fe + CuSO_4 \rightarrow FeSO_4 + Cu}$: $n(\mathrm{Cu}) = n(\mathrm{CuSO_4})$.` },
      { text: r`$n(\mathrm{CuSO_4}) = \dfrac{16}{160} = 0{,}1$ моль.` },
      { text: r`$m(\mathrm{Cu}) = 0{,}1 \cdot 64 = 6{,}4$ г.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`13 г цинка растворили в избытке соляной кислоты: $\mathrm{Zn + 2HCl \rightarrow ZnCl_2 + H_2}$.`,
    steps: [
      { text: r`$n(\mathrm{Zn})$ =`, blank: { answer: 0.2, unit: 'моль' } },
      { text: r`$V(\mathrm{H_2})$ при н. у. =`, blank: { answer: 4.48, unit: 'л' } },
    ],
  },
  quiz: [
    { id: 'chem-metals:q1', kind: 'mc', prompt: 'Какой металл вытесняет медь из раствора CuSO₄?', options: ['Ag', 'Au', 'Zn', 'Hg'], correct: 2, hints: ['Нужен металл левее меди.'], solution: 'Цинк стоит левее меди.' },
    { id: 'chem-metals:q2', kind: 'mc', prompt: 'Какой металл реагирует с водой при комнатной температуре?', options: ['Fe', 'K', 'Cu', 'Zn'], correct: 1, hints: ['Щелочные металлы.'], solution: 'Калий: 2K + 2H₂O → 2KOH + H₂.' },
    { id: 'chem-metals:q3', kind: 'order', prompt: 'Расположите металлы по убыванию активности:', items: ['K', 'Mg', 'Zn', 'Fe', 'Cu', 'Ag'], hints: ['Это ряд напряжений слева направо.'], solution: 'K > Mg > Zn > Fe > Cu > Ag.' },
    { id: 'chem-metals:q4', kind: 'numeric', prompt: 'Какой объём (л, н. у.) водорода выделится при реакции 0,5 моль Mg с избытком HCl?', answer: 11.2, unit: 'л', hints: ['Mg + 2HCl → MgCl₂ + H₂'], solution: 'n(H₂) = 0,5 моль, V = 0,5 · 22,4 = 11,2 л.' },
    { id: 'chem-metals:q5', kind: 'mc', prompt: 'Амфотерный гидроксид — это…', options: ['NaOH', 'Ca(OH)₂', 'Al(OH)₃', 'KOH'], correct: 2, hints: ['Реагирует и с кислотами, и со щелочами.'], solution: 'Al(OH)₃.' },
  ],
  gens: [
    {
      id: 'chem-metals:g1',
      make: () => {
        const [m, v, Mm] = pick<[string, number, number]>([['Zn', 2, 65], ['Mg', 2, 24], ['Fe', 2, 56], ['Al', 3, 27], ['Ca', 2, 40]])
        const mass = rnd(2, 30)
        const n = mass / Mm
        const nH2 = (n * v) / 2
        return {
          id: 'chem-metals:g1', kind: 'numeric',
          prompt: r`${mass} г ${m} растворили в избытке соляной кислоты. Какой объём водорода (н. у.) выделился?`,
          answer: nH2 * 22.4, unit: 'л',
          hints: [r`$n(\mathrm{H_2}) = n(\mathrm{${m}})\cdot\dfrac{${v}}{2}$`, r`$V = n\cdot 22{,}4$`],
          solution: r`$n(\mathrm{${m}}) = \dfrac{${mass}}{${Mm}} = ${dec(n, 3)}$ моль; $n(\mathrm{H_2}) = ${dec(nH2, 3)}$ моль; $V = ${dec(nH2 * 22.4, 2)}$ л.`,
        }
      },
    },
    {
      id: 'chem-metals:g2',
      make: () => {
        const m = rnd(8, 64, 8)
        const n = m / 160
        return {
          id: 'chem-metals:g2', kind: 'numeric',
          prompt: r`Железную пластинку опустили в раствор, содержащий ${m} г $\mathrm{CuSO_4}$. Какая масса меди выделится?`,
          answer: n * 64, unit: 'г',
          hints: [r`$\mathrm{Fe + CuSO_4 \rightarrow FeSO_4 + Cu}$, $M(\mathrm{CuSO_4}) = 160$`],
          solution: r`$n = \dfrac{${m}}{160} = ${dec(n, 3)}$ моль; $m(\mathrm{Cu}) = ${dec(n, 3)}\cdot 64 = ${dec(n * 64, 2)}$ г.`,
        }
      },
    },
  ],
}

export const chemNonmetals: Lesson = {
  id: 'chem-nonmetals', subject: 'chemistry', grade: 9,
  title: 'Неметаллы и их соединения', summary: 'Галогены, сера, азот, фосфор, углерод, кремний; кислоты и качественные реакции на анионы.',
  difficulty: 2, minutes: 30, sim: 'testtubes', is3D: false,
  guiding: 'В четырёх пробирках без этикеток — растворы NaCl, Na₂SO₄, Na₂CO₃ и NaOH. Как узнать, где что, имея всего несколько реактивов?',
  predict: {
    prompt: 'Каким реактивом можно отличить Na₂SO₄ от NaCl?',
    options: ['фенолфталеином', 'BaCl₂', 'водой', 'NaOH'],
    correct: 1,
    reveal: 'BaCl₂: с сульфатом выпадет белый осадок BaSO₄, с хлоридом ничего не произойдёт.',
  },
  explore: [
    'Режим «Определи вещество»: определите все четыре пробирки и получите 20 XP.',
    'Какой реактив даёт «вскипание» и с каким веществом?',
    'Чем отличаются осадки BaSO₄ и BaCO₃ (подсказка — в описании)?',
    'Найдите способ распознать соль аммония.',
  ],
  theory: [
    r`Неметаллы стоят в правом верхнем углу таблицы. У них много внешних электронов, высокая электроотрицательность — в реакциях с металлами они **окислители**: $\mathrm{2Na + Cl_2 \rightarrow 2NaCl}$. С кислородом и фтором неметаллы могут быть и восстановителями: $\mathrm{S + O_2 \rightarrow SO_2}$.`,
    r`**Галогены** $\mathrm{F_2, Cl_2, Br_2, I_2}$ — самые активные неметаллы; активность падает вниз по группе, поэтому хлор вытесняет иод: $\mathrm{Cl_2 + 2KI \rightarrow 2KCl + I_2}$.`,
    r`Кислородные соединения неметаллов — **кислотные оксиды** и **кислоты**: $\mathrm{SO_3 \rightarrow H_2SO_4}$, $\mathrm{N_2O_5 \rightarrow HNO_3}$, $\mathrm{P_2O_5 \rightarrow H_3PO_4}$, $\mathrm{CO_2 \rightarrow H_2CO_3}$. Аммиак $\mathrm{NH_3}$ — газ с резким запахом, раствор имеет щелочную среду.`,
    r`**Качественные реакции**: $\mathrm{Cl^-}$ — с $\mathrm{Ag^+}$ белый творожистый осадок; $\mathrm{SO_4^{2-}}$ — с $\mathrm{Ba^{2+}}$ белый осадок, не растворимый в кислотах; $\mathrm{CO_3^{2-}}$ — с кислотой «вскипание» ($\mathrm{CO_2}$, мутнеет известковая вода); $\mathrm{NH_4^+}$ — со щёлочью при нагревании запах аммиака.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Сколько литров $\mathrm{CO_2}$ (н. у.) выделится при действии избытка соляной кислоты на 25 г мела $\mathrm{CaCO_3}$?`,
    steps: [
      { text: r`$\mathrm{CaCO_3 + 2HCl \rightarrow CaCl_2 + CO_2\uparrow + H_2O}$.` },
      { text: r`$n(\mathrm{CaCO_3}) = \dfrac{25}{100} = 0{,}25$ моль $= n(\mathrm{CO_2})$.` },
      { text: r`$V = 0{,}25\cdot 22{,}4 = 5{,}6$ л.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Какую массу $\mathrm{BaSO_4}$ получат, прилив избыток $\mathrm{BaCl_2}$ к раствору с 14,2 г $\mathrm{Na_2SO_4}$?`,
    steps: [
      { text: r`$M(\mathrm{Na_2SO_4})$ =`, blank: { answer: 142, unit: 'г/моль' } },
      { text: r`$n(\mathrm{BaSO_4})$ =`, blank: { answer: 0.1, unit: 'моль' } },
      { text: r`$m(\mathrm{BaSO_4})$ =`, blank: { answer: 23.3, unit: 'г' } },
    ],
  },
  quiz: [
    { id: 'chem-nonmetals:q1', kind: 'mc', prompt: 'Какой галоген самый активный?', options: ['I₂', 'Br₂', 'Cl₂', 'F₂'], correct: 3, hints: ['Активность падает вниз по группе.'], solution: 'Фтор.' },
    { id: 'chem-nonmetals:q2', kind: 'mc', prompt: 'Реактив на карбонат-ион:', options: ['AgNO₃', 'кислота', 'фенолфталеин', 'BaCl₂ и вода'], correct: 1, hints: ['«Вскипание».'], solution: 'Кислота: 2H⁺ + CO₃²⁻ → CO₂↑ + H₂O.' },
    { id: 'chem-nonmetals:q3', kind: 'mc', prompt: 'Какой оксид — кислотный?', options: ['Na₂O', 'CaO', 'SO₃', 'MgO'], correct: 2, hints: ['Оксиды неметаллов.'], solution: 'SO₃ → H₂SO₄.' },
    { id: 'chem-nonmetals:q4', kind: 'numeric', prompt: 'Массовая доля серы в SO₂ (%)', answer: 50, unit: '%', hints: ['M(SO₂) = 64'], solution: '32 / 64 · 100% = 50%.' },
    { id: 'chem-nonmetals:q5', kind: 'mc', prompt: 'Хлор вытесняет иод из KI, потому что…', options: ['хлор легче', 'хлор активнее (выше электроотрицательность)', 'иод — металл', 'KI нерастворим'], correct: 1, hints: ['Сравните положение в группе.'], solution: 'Более активный галоген вытесняет менее активный.' },
  ],
  gens: [
    {
      id: 'chem-nonmetals:g1',
      make: () => {
        const m = rnd(5, 50, 5)
        return {
          id: 'chem-nonmetals:g1', kind: 'numeric',
          prompt: r`На ${m} г $\mathrm{CaCO_3}$ подействовали избытком соляной кислоты. Найдите объём $\mathrm{CO_2}$ (н. у.).`,
          answer: (m / 100) * 22.4, unit: 'л',
          hints: [r`$M(\mathrm{CaCO_3}) = 100$ г/моль; $n(\mathrm{CO_2}) = n(\mathrm{CaCO_3})$`],
          solution: r`$n = ${dec(m / 100, 2)}$ моль, $V = ${dec((m / 100) * 22.4, 2)}$ л.`,
        }
      },
    },
    {
      id: 'chem-nonmetals:g2',
      make: () => {
        const f = pick(['SO2', 'SO3', 'NH3', 'CO2', 'P2O5', 'HNO3', 'H2SO4', 'H3PO4'])
        const comp: Record<string, string> = { SO2: 'S', SO3: 'S', NH3: 'N', CO2: 'C', P2O5: 'P', HNO3: 'N', H2SO4: 'S', H3PO4: 'P' }
        const el = comp[f]
        const nEl = f === 'P2O5' ? 2 : 1
        const Ar: Record<string, number> = { S: 32, N: 14, C: 12, P: 31 }
        const w = ((nEl * Ar[el]) / M(f)) * 100
        return {
          id: 'chem-nonmetals:g2', kind: 'numeric',
          prompt: r`Найдите массовую долю элемента ${el} в $${t(f)}$ (в процентах).`,
          answer: w, unit: '%',
          hints: [r`$\omega = \dfrac{n\cdot A_r}{M_r}\cdot 100\%$`],
          solution: r`$M_r = ${M(f)}$; $\omega = \dfrac{${nEl * Ar[el]}}{${M(f)}}\cdot 100\% = ${dec(w, 1)}\%$.`,
        }
      },
    },
  ],
}

export const chemStoich: Lesson = {
  id: 'chem-stoich', subject: 'chemistry', grade: 9,
  title: 'Расчёты по уравнениям реакций', summary: 'Количество вещества, молярная масса и объём, избыток и недостаток, выход продукта.',
  difficulty: 2, minutes: 35, sim: 'stoich', is3D: false,
  guiding: 'Сколько воды получится, если сжечь 4 г водорода? Почему ответ не 4 + 32 = 36 г и не 4 г?',
  predict: {
    prompt: 'При сжигании 4 г водорода образуется воды…',
    options: ['4 г', '18 г', '36 г', '2 г'],
    correct: 2,
    reveal: '36 г: 4 г H₂ — это 2 моль; по уравнению 2H₂ + O₂ → 2H₂O воды тоже 2 моль, то есть 2 · 18 = 36 г.',
  },
  explore: [
    'Режим «Расставь коэффициенты»: решите хотя бы пять уравнений без подсказки.',
    'Режим «Расчёт по уравнению»: горение метана — найдите массу CO₂ из 16 г CH₄.',
    'Включите задачу на избыток: что будет, если O₂ взять меньше, чем нужно?',
    'Режим «Молярная масса»: проверьте, какая доля массы медного купороса приходится на воду.',
  ],
  theory: [
    r`**Количество вещества** $n$ измеряют в молях. 1 моль содержит $N_A = 6{,}02\cdot 10^{23}$ частиц. **Молярная масса** $M$ (г/моль) численно равна относительной молекулярной массе: $M(\mathrm{H_2O}) = 2 + 16 = 18$.`,
    r`Связи: $n = \dfrac{m}{M} = \dfrac{V}{V_m} = \dfrac{N}{N_A}$, где $V_m = 22{,}4$ л/моль для газа при нормальных условиях.`,
    r`**Коэффициенты** в уравнении показывают отношение **количеств веществ**: в $\mathrm{2H_2 + O_2 \rightarrow 2H_2O}$ на 2 моль водорода расходуется 1 моль кислорода. Схема решения: масса → моли → (через коэффициенты) моли → масса или объём.`,
    r`**Избыток и недостаток**: если даны количества двух реагентов, делят каждое $n$ на свой коэффициент. Меньшее частное — вещество в **недостатке**, расчёт ведут по нему.`,
    r`**Выход продукта** $\eta = \dfrac{m_{\text{практ}}}{m_{\text{теор}}}\cdot 100\%$. **Массовая доля** элемента $\omega = \dfrac{n\cdot A_r}{M_r}$.`,
  ],
  worked: {
    title: 'Разобранный пример',
    problem: r`Какая масса оксида алюминия образуется при сгорании 10,8 г алюминия? $\mathrm{4Al + 3O_2 \rightarrow 2Al_2O_3}$.`,
    steps: [
      { text: r`$n(\mathrm{Al}) = \dfrac{10{,}8}{27} = 0{,}4$ моль.` },
      { text: r`$n(\mathrm{Al_2O_3}) = 0{,}4\cdot\dfrac{2}{4} = 0{,}2$ моль.` },
      { text: r`$M(\mathrm{Al_2O_3}) = 102$ г/моль, $m = 0{,}2\cdot 102 = 20{,}4$ г.` },
    ],
  },
  faded: {
    title: 'Решите сами',
    problem: r`Сожгли 8 г метана: $\mathrm{CH_4 + 2O_2 \rightarrow CO_2 + 2H_2O}$.`,
    steps: [
      { text: r`$n(\mathrm{CH_4})$ =`, blank: { answer: 0.5, unit: 'моль' } },
      { text: r`$n(\mathrm{O_2})$ =`, blank: { answer: 1, unit: 'моль' } },
      { text: r`$V(\mathrm{O_2})$ при н. у. =`, blank: { answer: 22.4, unit: 'л' } },
      { text: r`$m(\mathrm{H_2O})$ =`, blank: { answer: 18, unit: 'г' } },
    ],
  },
  quiz: [
    { id: 'chem-stoich:q1', kind: 'numeric', prompt: 'Молярная масса H₂SO₄ (г/моль):', answer: 98, hints: ['2 + 32 + 4·16'], solution: '98 г/моль.' },
    { id: 'chem-stoich:q2', kind: 'numeric', prompt: 'Сколько моль в 44,8 л CO₂ (н. у.)?', answer: 2, unit: 'моль', hints: ['n = V / 22,4'], solution: '44,8 / 22,4 = 2 моль.' },
    { id: 'chem-stoich:q3', kind: 'numeric', prompt: 'Сумма коэффициентов в уравнении горения пропана C₃H₈ + O₂ → CO₂ + H₂O', answer: 13, hints: ['C₃H₈ + 5O₂ → 3CO₂ + 4H₂O'], solution: '1 + 5 + 3 + 4 = 13.' },
    { id: 'chem-stoich:q4', kind: 'mc', prompt: 'Смешали 2 моль H₂ и 2 моль O₂ и подожгли. Что в избытке?', options: ['H₂', 'O₂', 'ничего', 'вода'], correct: 1, hints: ['2H₂ + O₂: на 2 моль H₂ нужен 1 моль O₂.'], solution: 'Нужен 1 моль O₂, а есть 2 — кислород в избытке.' },
    { id: 'chem-stoich:q5', kind: 'numeric', prompt: 'Теоретически можно получить 50 г продукта, а получили 40 г. Выход (%)?', answer: 80, unit: '%', hints: ['η = m_практ / m_теор · 100%'], solution: '40 / 50 · 100% = 80%.' },
  ],
  gens: [
    {
      id: 'chem-stoich:g1',
      make: () => {
        const rx = pick<{ eq: string; a: string; b: string; ka: number; kb: number }>([
          { eq: '4Al + 3O_2 \\rightarrow 2Al_2O_3', a: 'Al', b: 'Al2O3', ka: 4, kb: 2 },
          { eq: 'CH_4 + 2O_2 \\rightarrow CO_2 + 2H_2O', a: 'CH4', b: 'CO2', ka: 1, kb: 1 },
          { eq: '2H_2 + O_2 \\rightarrow 2H_2O', a: 'H2', b: 'H2O', ka: 2, kb: 2 },
          { eq: 'CaCO_3 \\rightarrow CaO + CO_2', a: 'CaCO3', b: 'CaO', ka: 1, kb: 1 },
          { eq: '2Mg + O_2 \\rightarrow 2MgO', a: 'Mg', b: 'MgO', ka: 2, kb: 2 },
          { eq: 'Fe_2O_3 + 3H_2 \\rightarrow 2Fe + 3H_2O', a: 'Fe2O3', b: 'Fe', ka: 1, kb: 2 },
        ])
        const m = rnd(4, 60, 2)
        const nA = m / M(rx.a)
        const nB = (nA * rx.kb) / rx.ka
        return {
          id: 'chem-stoich:g1', kind: 'numeric',
          prompt: r`$\mathrm{${rx.eq}}$. Какую массу $${t(rx.b)}$ можно получить из ${m} г $${t(rx.a)}$?`,
          answer: nB * M(rx.b), unit: 'г',
          hints: [r`$n = \dfrac{m}{M}$, затем умножьте на $\dfrac{${rx.kb}}{${rx.ka}}$.`],
          solution: r`$n(${t(rx.a)}) = \dfrac{${m}}{${M(rx.a)}} = ${dec(nA, 3)}$; $n(${t(rx.b)}) = ${dec(nB, 3)}$ моль; $m = ${dec(nB, 3)}\cdot ${M(rx.b)} = ${dec(nB * M(rx.b), 2)}$ г.`,
        }
      },
    },
    {
      id: 'chem-stoich:g2',
      make: () => {
        const f = pick(['H2O', 'CO2', 'NaCl', 'CaCO3', 'H2SO4', 'NaOH', 'CuSO4', 'Fe2O3', 'NH3', 'KMnO4'])
        const n = rnd(1, 30) / 10
        return {
          id: 'chem-stoich:g2', kind: 'numeric',
          prompt: r`Найдите массу $${dec(n, 1)}$ моль $${t(f)}$.`,
          answer: n * M(f), unit: 'г',
          hints: [r`$m = n\cdot M$; сначала найдите $M(${t(f)})$.`],
          solution: r`$M = ${M(f)}$ г/моль; $m = ${dec(n, 1)}\cdot ${M(f)} = ${dec(n * M(f), 1)}$ г.`,
        }
      },
    },
    {
      id: 'chem-stoich:g3',
      make: () => {
        const mt = rnd(20, 100), eta = rnd(60, 95)
        const mp = (mt * eta) / 100
        return {
          id: 'chem-stoich:g3', kind: 'numeric',
          prompt: `Теоретически можно получить ${mt} г продукта, практически получили ${dec(mp, 1).replace('{,}', ',')} г. Найдите выход продукта (%).`,
          answer: eta, unit: '%',
          hints: [r`$\eta = \dfrac{m_{\text{практ}}}{m_{\text{теор}}}\cdot 100\%$`],
          solution: r`$\eta = \dfrac{${dec(mp, 1)}}{${mt}}\cdot 100\% = ${eta}\%$.`,
        }
      },
    },
  ],
}

export const CHEM9 = [chemBonding, chemDissociation, chemIonExchange, chemRedox, chemMetals, chemNonmetals, chemStoich]
