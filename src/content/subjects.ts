import type { Grade, Subject, SubjectId } from './types'

export const SUBJECTS: Subject[] = [
  { id: 'physics', name: 'Физика', short: 'Физ', tagline: 'Движение, ток, поля — всё можно запустить и измерить.', color: 'var(--ink-phys)', emoji: '' },
  { id: 'math', name: 'Математика', short: 'Мат', tagline: 'Алгебра в движении: уравнения, неравенства и функции, которые можно двигать руками.', color: 'var(--ink-math)', emoji: '' },
  { id: 'chemistry', name: 'Химия', short: 'Хим', tagline: 'Реакции, ионы, решётки и молекулы — опыты, которые можно провести самому.', color: 'var(--ink-chem)', emoji: '' },
  { id: 'biology', name: 'Биология', short: 'Био', tagline: 'Клетка в разрезе, ДНК, которую расплетаете вы, и законы Менделя.', color: 'var(--ink-bio)', emoji: '' },
]

export const subjectById = (id: string) => SUBJECTS.find((s) => s.id === id)

export const GRADES: Grade[] = [9, 10, 11]

export interface Topic {
  title: string
  lesson?: string // full interactive lesson
  lab?: string // related simulation for free exploration
}

/* General school syllabus (grades 9–11), compiled from the typical
   Russian / Kazakhstani programmes. */
export const SYLLABUS: Record<SubjectId, Record<Grade, Topic[]>> = {
  physics: {
    9: [
      { title: 'Перемещение, скорость, ускорение' },
      { title: 'Равноускоренное движение и свободное падение', lab: 'projectile' },
      { title: 'Движение тела, брошенного под углом к горизонту', lesson: 'phys-projectile' },
      { title: 'Законы Ньютона' },
      { title: 'Импульс. Закон сохранения импульса' },
      { title: 'Механические колебания и волны. Звук' },
      { title: 'Электромагнитное поле (обзор)', lab: 'fields' },
      { title: 'Строение атома и атомного ядра' },
    ],
    10: [
      { title: 'Кинематика и динамика (углублённо)', lab: 'projectile' },
      { title: 'Законы сохранения в механике' },
      { title: 'Основы молекулярно-кинетической теории' },
      { title: 'Газовые законы и термодинамика' },
      { title: 'Электростатика. Закон Кулона', lab: 'fields' },
      { title: 'Законы постоянного тока', lesson: 'phys-circuit' },
      { title: 'Электрический ток в различных средах' },
    ],
    11: [
      { title: 'Электрическое и магнитное поле', lesson: 'phys-fields' },
      { title: 'Электромагнитная индукция' },
      { title: 'Электромагнитные колебания. Переменный ток', lab: 'circuit' },
      { title: 'Электромагнитные волны и оптика' },
      { title: 'Элементы теории относительности' },
      { title: 'Квантовая физика. Фотоэффект' },
      { title: 'Физика атомного ядра' },
    ],
  },
  math: {
    9: [
      { title: 'Квадратичная функция и преобразования графиков', lesson: 'math-functions', lab: 'functions' },
      { title: 'Квадратные уравнения. Теорема Виета', lesson: 'math-quadratic', lab: 'quadratic' },
      { title: 'Квадратные неравенства', lesson: 'math-quad-ineq', lab: 'quadratic' },
      { title: 'Рациональные неравенства. Метод интервалов', lesson: 'math-intervals', lab: 'intervals' },
      { title: 'Системы уравнений и неравенств', lesson: 'math-systems', lab: 'systems' },
      { title: 'Арифметическая и геометрическая прогрессии', lesson: 'math-progressions', lab: 'progressions' },
      { title: 'Элементы статистики и теории вероятностей', lesson: 'math-probability', lab: 'probability' },
      { title: 'Подобие треугольников', lab: 'triangle' },
      { title: 'Теоремы синусов и косинусов', lesson: 'math-triangles', lab: 'triangle' },
      { title: 'Векторы на плоскости', lesson: 'math-vectors', lab: 'triangle' },
    ],
    10: [
      { title: 'Тригонометрическая окружность и функции', lesson: 'math-trig', lab: 'unitcircle' },
      { title: 'Тригонометрические уравнения', lesson: 'math-trig-eq', lab: 'unitcircle' },
      { title: 'Предел и непрерывность функции', lab: 'derivative' },
      { title: 'Производная и касательная', lesson: 'math-derivative', lab: 'derivative' },
      { title: 'Исследование функции с помощью производной', lab: 'derivative' },
      { title: 'Стереометрия: прямые и плоскости в пространстве', lab: 'polyhedra' },
      { title: 'Многогранники', lesson: 'math-polyhedra', lab: 'polyhedra' },
    ],
    11: [
      { title: 'Показательная и логарифмическая функции', lesson: 'math-explog', lab: 'explog' },
      { title: 'Показательные и логарифмические уравнения и неравенства', lesson: 'math-explog-eq', lab: 'explog' },
      { title: 'Первообразная и интеграл', lab: 'revolution' },
      { title: 'Объёмы тел вращения', lesson: 'math-revolution', lab: 'revolution' },
      { title: 'Цилиндр, конус, шар', lab: 'revolution' },
      { title: 'Комбинаторика и вероятность', lesson: 'math-combinatorics', lab: 'probability' },
    ],
  },
  chemistry: {
    9: [
      { title: 'Периодический закон и строение атома', lesson: 'chem-ptable' },
      { title: 'Химическая связь', lesson: 'chem-bonding', lab: 'molecule' },
      { title: 'Электролитическая диссоциация', lesson: 'chem-dissociation', lab: 'ions' },
      { title: 'Реакции ионного обмена', lesson: 'chem-ionexchange', lab: 'ions' },
      { title: 'Окислительно-восстановительные реакции', lesson: 'chem-redox', lab: 'redox' },
      { title: 'Металлы и их соединения', lesson: 'chem-metals', lab: 'testtubes' },
      { title: 'Неметаллы и качественные реакции', lesson: 'chem-nonmetals', lab: 'testtubes' },
      { title: 'Расчёты по уравнениям реакций', lesson: 'chem-stoich', lab: 'stoich' },
    ],
    10: [
      { title: 'Теория строения органических веществ', lesson: 'chem-organic-theory', lab: 'organic' },
      { title: 'Гибридизация и форма молекул', lesson: 'chem-molecule', lab: 'molecule' },
      { title: 'Алканы и циклоалканы', lesson: 'chem-alkanes', lab: 'organic' },
      { title: 'Алкены, алкины, арены', lesson: 'chem-unsaturated', lab: 'organic' },
      { title: 'Спирты и фенолы', lesson: 'chem-alcohols', lab: 'organic' },
      { title: 'Альдегиды и карбоновые кислоты', lesson: 'chem-carbonyl', lab: 'organic' },
      { title: 'Углеводы, жиры, белки', lesson: 'chem-biomolecules', lab: 'organic' },
    ],
    11: [
      { title: 'Строение атома: орбитали и квантовые числа', lesson: 'chem-orbitals', lab: 'orbitals' },
      { title: 'Периодическая система (углублённо)', lesson: 'chem-periodic', lab: 'ptable' },
      { title: 'Химическая связь и строение вещества', lesson: 'chem-structure', lab: 'crystal' },
      { title: 'Кристаллические решётки', lesson: 'chem-crystals', lab: 'crystal' },
      { title: 'Скорость реакции и химическое равновесие', lesson: 'chem-kinetics', lab: 'kinetics' },
      { title: 'Растворы, гидролиз и электролиз', lesson: 'chem-electrolysis', lab: 'electrolysis' },
    ],
  },
  biology: {
    9: [
      { title: 'Клетка — единица жизни', lesson: 'bio-cell' },
      { title: 'Химический состав клетки' },
      { title: 'Обмен веществ и энергии' },
      { title: 'Деление клетки: митоз и мейоз' },
      { title: 'Размножение и индивидуальное развитие' },
      { title: 'Основы генетики', lab: 'punnett' },
      { title: 'Эволюция и экосистемы' },
    ],
    10: [
      { title: 'Белки и нуклеиновые кислоты', lab: 'dna' },
      { title: 'Строение клетки (углублённо)', lab: 'cell' },
      { title: 'Фотосинтез и клеточное дыхание', lab: 'cell' },
      { title: 'Законы Менделя', lesson: 'bio-punnett' },
      { title: 'Сцепленное наследование. Генетика пола' },
      { title: 'Изменчивость' },
    ],
    11: [
      { title: 'Реализация наследственной информации', lesson: 'bio-dna' },
      { title: 'Биотехнология и генная инженерия', lab: 'dna' },
      { title: 'Эволюционное учение' },
      { title: 'Происхождение человека' },
      { title: 'Экология популяций и сообществ' },
      { title: 'Биосфера' },
    ],
  },
}
