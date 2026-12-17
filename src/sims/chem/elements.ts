/* Periodic table data.
   Z | symbol | Russian name | atomic mass | Pauling electronegativity | first ionisation energy (kJ/mol) | category
   Values: IUPAC standard atomic weights (rounded), Pauling EN and IE1 from the CRC Handbook.
   "-" = no reliable value. */

export type Cat = 'alkali' | 'alkaline' | 'transition' | 'post' | 'metalloid' | 'nonmetal' | 'halogen' | 'noble' | 'lanthanide' | 'actinide' | 'unknown'

export const CAT_NAME: Record<Cat, string> = {
  alkali: 'Щелочные металлы',
  alkaline: 'Щёлочноземельные металлы',
  transition: 'Переходные металлы',
  post: 'Постпереходные металлы',
  metalloid: 'Полуметаллы',
  nonmetal: 'Неметаллы',
  halogen: 'Галогены',
  noble: 'Благородные газы',
  lanthanide: 'Лантаноиды',
  actinide: 'Актиноиды',
  unknown: 'Свойства мало изучены',
}

export const CAT_COLOR: Record<Cat, string> = {
  alkali: '#e5735c',
  alkaline: '#e9a04f',
  transition: '#d9b54a',
  post: '#8fb07a',
  metalloid: '#5fae9b',
  nonmetal: '#4f9bd1',
  halogen: '#7a86d6',
  noble: '#a77bc9',
  lanthanide: '#d58bb0',
  actinide: '#c98a8a',
  unknown: '#9aa1b0',
}

const RAW = `1|H|Водород|1.008|2.20|1312|nonmetal
2|He|Гелий|4.0026|-|2372|noble
3|Li|Литий|6.94|0.98|520|alkali
4|Be|Бериллий|9.0122|1.57|900|alkaline
5|B|Бор|10.81|2.04|801|metalloid
6|C|Углерод|12.011|2.55|1086|nonmetal
7|N|Азот|14.007|3.04|1402|nonmetal
8|O|Кислород|15.999|3.44|1314|nonmetal
9|F|Фтор|18.998|3.98|1681|halogen
10|Ne|Неон|20.180|-|2081|noble
11|Na|Натрий|22.990|0.93|496|alkali
12|Mg|Магний|24.305|1.31|738|alkaline
13|Al|Алюминий|26.982|1.61|578|post
14|Si|Кремний|28.085|1.90|787|metalloid
15|P|Фосфор|30.974|2.19|1012|nonmetal
16|S|Сера|32.06|2.58|1000|nonmetal
17|Cl|Хлор|35.45|3.16|1251|halogen
18|Ar|Аргон|39.948|-|1521|noble
19|K|Калий|39.098|0.82|419|alkali
20|Ca|Кальций|40.078|1.00|590|alkaline
21|Sc|Скандий|44.956|1.36|633|transition
22|Ti|Титан|47.867|1.54|659|transition
23|V|Ванадий|50.942|1.63|651|transition
24|Cr|Хром|51.996|1.66|653|transition
25|Mn|Марганец|54.938|1.55|717|transition
26|Fe|Железо|55.845|1.83|763|transition
27|Co|Кобальт|58.933|1.88|760|transition
28|Ni|Никель|58.693|1.91|737|transition
29|Cu|Медь|63.546|1.90|745|transition
30|Zn|Цинк|65.38|1.65|906|transition
31|Ga|Галлий|69.723|1.81|579|post
32|Ge|Германий|72.630|2.01|762|metalloid
33|As|Мышьяк|74.922|2.18|947|metalloid
34|Se|Селен|78.971|2.55|941|nonmetal
35|Br|Бром|79.904|2.96|1140|halogen
36|Kr|Криптон|83.798|3.00|1351|noble
37|Rb|Рубидий|85.468|0.82|403|alkali
38|Sr|Стронций|87.62|0.95|550|alkaline
39|Y|Иттрий|88.906|1.22|600|transition
40|Zr|Цирконий|91.224|1.33|640|transition
41|Nb|Ниобий|92.906|1.6|652|transition
42|Mo|Молибден|95.95|2.16|684|transition
43|Tc|Технеций|98|1.9|702|transition
44|Ru|Рутений|101.07|2.2|710|transition
45|Rh|Родий|102.91|2.28|720|transition
46|Pd|Палладий|106.42|2.20|804|transition
47|Ag|Серебро|107.87|1.93|731|transition
48|Cd|Кадмий|112.41|1.69|868|transition
49|In|Индий|114.82|1.78|558|post
50|Sn|Олово|118.71|1.96|709|post
51|Sb|Сурьма|121.76|2.05|834|metalloid
52|Te|Теллур|127.60|2.1|869|metalloid
53|I|Иод|126.90|2.66|1008|halogen
54|Xe|Ксенон|131.29|2.6|1170|noble
55|Cs|Цезий|132.91|0.79|376|alkali
56|Ba|Барий|137.33|0.89|503|alkaline
57|La|Лантан|138.91|1.10|538|lanthanide
58|Ce|Церий|140.12|1.12|534|lanthanide
59|Pr|Празеодим|140.91|1.13|527|lanthanide
60|Nd|Неодим|144.24|1.14|533|lanthanide
61|Pm|Прометий|145|1.13|540|lanthanide
62|Sm|Самарий|150.36|1.17|545|lanthanide
63|Eu|Европий|151.96|1.2|547|lanthanide
64|Gd|Гадолиний|157.25|1.20|593|lanthanide
65|Tb|Тербий|158.93|1.2|566|lanthanide
66|Dy|Диспрозий|162.50|1.22|573|lanthanide
67|Ho|Гольмий|164.93|1.23|581|lanthanide
68|Er|Эрбий|167.26|1.24|589|lanthanide
69|Tm|Тулий|168.93|1.25|597|lanthanide
70|Yb|Иттербий|173.05|1.1|603|lanthanide
71|Lu|Лютеций|174.97|1.27|524|lanthanide
72|Hf|Гафний|178.49|1.3|659|transition
73|Ta|Тантал|180.95|1.5|728|transition
74|W|Вольфрам|183.84|2.36|759|transition
75|Re|Рений|186.21|1.9|756|transition
76|Os|Осмий|190.23|2.2|814|transition
77|Ir|Иридий|192.22|2.20|865|transition
78|Pt|Платина|195.08|2.28|864|transition
79|Au|Золото|196.97|2.54|890|transition
80|Hg|Ртуть|200.59|2.00|1007|transition
81|Tl|Таллий|204.38|1.62|589|post
82|Pb|Свинец|207.2|1.87|716|post
83|Bi|Висмут|208.98|2.02|703|post
84|Po|Полоний|209|2.0|812|post
85|At|Астат|210|2.2|899|halogen
86|Rn|Радон|222|2.2|1037|noble
87|Fr|Франций|223|0.79|393|alkali
88|Ra|Радий|226|0.9|509|alkaline
89|Ac|Актиний|227|1.1|499|actinide
90|Th|Торий|232.04|1.3|587|actinide
91|Pa|Протактиний|231.04|1.5|568|actinide
92|U|Уран|238.03|1.38|598|actinide
93|Np|Нептуний|237|1.36|605|actinide
94|Pu|Плутоний|244|1.28|585|actinide
95|Am|Америций|243|1.13|578|actinide
96|Cm|Кюрий|247|1.28|581|actinide
97|Bk|Берклий|247|1.3|601|actinide
98|Cf|Калифорний|251|1.3|608|actinide
99|Es|Эйнштейний|252|1.3|619|actinide
100|Fm|Фермий|257|1.3|627|actinide
101|Md|Менделевий|258|1.3|635|actinide
102|No|Нобелий|259|1.3|642|actinide
103|Lr|Лоуренсий|266|1.3|470|actinide
104|Rf|Резерфордий|267|-|580|transition
105|Db|Дубний|268|-|-|transition
106|Sg|Сиборгий|269|-|-|transition
107|Bh|Борий|270|-|-|transition
108|Hs|Хассий|277|-|-|transition
109|Mt|Мейтнерий|278|-|-|unknown
110|Ds|Дармштадтий|281|-|-|unknown
111|Rg|Рентгений|282|-|-|unknown
112|Cn|Коперниций|285|-|-|unknown
113|Nh|Нихоний|286|-|-|unknown
114|Fl|Флеровий|289|-|-|unknown
115|Mc|Московий|290|-|-|unknown
116|Lv|Ливерморий|293|-|-|unknown
117|Ts|Теннессин|294|-|-|unknown
118|Og|Оганесон|294|-|-|unknown`

export interface Element {
  z: number
  sym: string
  name: string
  mass: number
  en: number | null
  ie: number | null
  cat: Cat
  period: number
  group: number | null
  row: number // display row 1..7, 9 = lanthanides, 10 = actinides
  col: number // display column 1..18
}

function place(z: number): { period: number; group: number | null; row: number; col: number } {
  const starts = [1, 3, 11, 19, 37, 55, 87, 119]
  const period = starts.findIndex((s, i) => z >= s && z < starts[i + 1]) + 1
  const i = z - starts[period - 1]
  if (period === 1) return { period, group: z === 1 ? 1 : 18, row: 1, col: z === 1 ? 1 : 18 }
  if (period <= 3) { const g = i < 2 ? i + 1 : i + 11; return { period, group: g, row: period, col: g } }
  if (period <= 5) return { period, group: i + 1, row: period, col: i + 1 }
  // periods 6, 7 with f-block
  if (i < 2) return { period, group: i + 1, row: period, col: i + 1 }
  if (i < 17) return { period, group: null, row: period === 6 ? 9 : 10, col: i + 1 } // 57–71 / 89–103 → cols 3..17
  const g = i - 13
  return { period, group: g, row: period, col: g }
}

export const ELEMENTS: Element[] = RAW.split('\n').map((line) => {
  const [z, sym, name, mass, en, ie, cat] = line.split('|')
  const Z = +z
  return { z: Z, sym, name, mass: +mass, en: en === '-' ? null : +en, ie: ie === '-' ? null : +ie, cat: cat as Cat, ...place(Z) }
})

/* ---------- electron configuration (Madelung rule + known exceptions) ---------- */

export const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p']
const CAP: Record<string, number> = { s: 2, p: 6, d: 10, f: 14 }

const EXC: Record<number, Record<string, number>> = {
  24: { '4s': -1, '3d': 1 }, 29: { '4s': -1, '3d': 1 },
  41: { '5s': -1, '4d': 1 }, 42: { '5s': -1, '4d': 1 }, 44: { '5s': -1, '4d': 1 }, 45: { '5s': -1, '4d': 1 },
  46: { '5s': -2, '4d': 2 }, 47: { '5s': -1, '4d': 1 },
  57: { '4f': -1, '5d': 1 }, 58: { '4f': -1, '5d': 1 }, 64: { '4f': -1, '5d': 1 },
  78: { '6s': -1, '5d': 1 }, 79: { '6s': -1, '5d': 1 },
  89: { '5f': -1, '6d': 1 }, 90: { '5f': -2, '6d': 2 }, 91: { '5f': -1, '6d': 1 }, 92: { '5f': -1, '6d': 1 }, 93: { '5f': -1, '6d': 1 }, 96: { '5f': -1, '6d': 1 },
  103: { '6d': -1, '7p': 1 },
}

export function configuration(z: number): [string, number][] {
  const occ: Record<string, number> = {}
  let left = z
  for (const o of ORDER) {
    if (left <= 0) break
    const n = Math.min(CAP[o[1]], left)
    occ[o] = n
    left -= n
  }
  const ex = EXC[z]
  if (ex) for (const [k, d] of Object.entries(ex)) occ[k] = (occ[k] ?? 0) + d
  // display in order of n then l (standard textbook order)
  const lOrder = 'spdf'
  return Object.entries(occ)
    .filter(([, n]) => n > 0)
    .sort((a, b) => +a[0][0] - +b[0][0] || lOrder.indexOf(a[0][1]) - lOrder.indexOf(b[0][1]))
}

export function configTex(z: number, short = true) {
  const nobles = [2, 10, 18, 36, 54, 86]
  const core = short ? [...nobles].reverse().find((n) => n < z) : undefined
  const full = configuration(z)
  let parts = full
  if (core) {
    const coreSet = new Map(configuration(core))
    parts = full.filter(([o, n]) => !(coreSet.get(o) === n && !isValenceOf(z, o)))
  }
  const coreSym = core ? ELEMENTS[core - 1].sym : ''
  return (core ? `[\\mathrm{${coreSym}}]\\,` : '') + parts.map(([o, n]) => `${o}^{${n}}`).join('\\,')
}

// after a noble-gas core, d/f subshells of the core are still printed if they changed
function isValenceOf(z: number, orb: string) {
  const full = new Map(configuration(z))
  const nobles = [2, 10, 18, 36, 54, 86]
  const core = [...nobles].reverse().find((n) => n < z)!
  const c = new Map(configuration(core))
  return c.get(orb) !== full.get(orb)
}

export function shells(z: number) {
  const out: number[] = []
  for (const [o, n] of configuration(z)) {
    const k = +o[0] - 1
    out[k] = (out[k] ?? 0) + n
  }
  return Array.from(out, (v) => v ?? 0)
}
