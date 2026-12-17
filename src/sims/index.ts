import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { SubjectId } from '../content/types'

export interface SimMeta {
  id: string
  title: string
  subject: SubjectId
  is3D: boolean
  blurb: string
  C: LazyExoticComponent<ComponentType>
}

export const SIMS: SimMeta[] = [
  { id: 'projectile', title: 'Бросок под углом', subject: 'physics', is3D: false, blurb: 'Траектория, векторы скорости, графики и игра «Попади в цель».', C: lazy(() => import('./physics/Projectile')) },
  { id: 'circuit', title: 'Конструктор цепей', subject: 'physics', is3D: false, blurb: 'Собирайте цепи из источников, резисторов, ламп и ключей.', C: lazy(() => import('./physics/Circuit')) },
  { id: 'fields', title: 'Электрическое и магнитное поле', subject: 'physics', is3D: true, blurb: 'Заряды в пространстве, линии поля и эквипотенциали.', C: lazy(() => import('./physics/Fields3D')) },
  { id: 'functions', title: 'Преобразования графиков', subject: 'math', is3D: false, blurb: 'Сдвиги, растяжения и отражения функций.', C: lazy(() => import('./math/FunctionExplorer')) },
  { id: 'derivative', title: 'Производная и касательная', subject: 'math', is3D: false, blurb: 'Секущая превращается в касательную при h → 0.', C: lazy(() => import('./math/Derivative')) },
  { id: 'revolution', title: 'Тела вращения', subject: 'math', is3D: true, blurb: 'Фигура вращается в тело, объём — сумма дисков.', C: lazy(() => import('./math/Revolution3D')) },
  { id: 'quadratic', title: 'Квадратные уравнения и неравенства', subject: 'math', is3D: false, blurb: 'Дискриминант, Виета, полный квадрат в картинках и тренажёр.', C: lazy(() => import('./math/Quadratic')) },
  { id: 'systems', title: 'Системы уравнений и неравенств', subject: 'math', is3D: false, blurb: 'Прямые, параболы и окружности пересекаются; подстановка шаг за шагом.', C: lazy(() => import('./math/Systems')) },
  { id: 'intervals', title: 'Метод интервалов', subject: 'math', is3D: false, blurb: 'Корни на прямой, «змейка» знаков и ответ в виде промежутков.', C: lazy(() => import('./math/Intervals')) },
  { id: 'progressions', title: 'Прогрессии', subject: 'math', is3D: false, blurb: 'Трюк Гаусса, ряд, заполняющий квадрат, и игра «Продолжи ряд».', C: lazy(() => import('./math/Progressions')) },
  { id: 'unitcircle', title: 'Тригонометрическая окружность', subject: 'math', is3D: false, blurb: 'Синус и косинус разворачиваются в волны; решение sin x = a.', C: lazy(() => import('./math/UnitCircle')) },
  { id: 'explog', title: 'Показательная функция и логарифм', subject: 'math', is3D: false, blurb: 'Отражение в y = x, уравнения и настоящая логарифмическая линейка.', C: lazy(() => import('./math/ExpLog')) },
  { id: 'probability', title: 'Вероятность и статистика', subject: 'math', is3D: false, blurb: 'Доска Гальтона, закон больших чисел и комбинаторика.', C: lazy(() => import('./math/Probability')) },
  { id: 'triangle', title: 'Треугольник и векторы', subject: 'math', is3D: false, blurb: 'Теоремы синусов и косинусов, описанная окружность, операции с векторами.', C: lazy(() => import('./math/Triangle')) },
  { id: 'polyhedra', title: 'Многогранники и развёртки', subject: 'math', is3D: true, blurb: 'Развёртка сворачивается в куб, призму, пирамиду; формула Эйлера.', C: lazy(() => import('./math/Polyhedra3D')) },
  { id: 'ptable', title: 'Периодическая таблица', subject: 'chemistry', is3D: true, blurb: 'Все 118 элементов, тренды, 3D-ландшафт и модель атома.', C: lazy(() => import('./chem/PeriodicTable')) },
  { id: 'molecule', title: 'Конструктор молекул', subject: 'chemistry', is3D: true, blurb: 'Форма молекулы по теории отталкивания электронных пар.', C: lazy(() => import('./chem/Molecule3D')) },
  { id: 'orbitals', title: 'Атомные орбитали', subject: 'chemistry', is3D: true, blurb: 'Облака s, p, d и заполнение по правилам.', C: lazy(() => import('./chem/Orbitals3D')) },
  { id: 'stoich', title: 'Уравнения и расчёты', subject: 'chemistry', is3D: false, blurb: 'Расставьте коэффициенты, посчитайте массы по уравнению и найдите избыток.', C: lazy(() => import('./chem/Stoich')) },
  { id: 'ions', title: 'Ионы в растворе', subject: 'chemistry', is3D: false, blurb: 'Диссоциация, реакции обмена с осадком и газом, таблица растворимости.', C: lazy(() => import('./chem/Ions')) },
  { id: 'redox', title: 'Окислительно-восстановительные реакции', subject: 'chemistry', is3D: false, blurb: 'Степени окисления, переход электронов и электронный баланс.', C: lazy(() => import('./chem/Redox')) },
  { id: 'electrolysis', title: 'Электролиз', subject: 'chemistry', is3D: false, blurb: 'Ионы идут к электродам, продукты по правилам, расчёт по Фарадею.', C: lazy(() => import('./chem/Electrolysis')) },
  { id: 'kinetics', title: 'Скорость реакции и равновесие', subject: 'chemistry', is3D: false, blurb: 'Частицы сталкиваются: температура, катализатор, энергия активации и принцип Ле Шателье.', C: lazy(() => import('./chem/Kinetics')) },
  { id: 'crystal', title: 'Кристаллические решётки', subject: 'chemistry', is3D: true, blurb: 'NaCl, металлы, алмаз, графит и сухой лёд: ячейка, соседи и свойства.', C: lazy(() => import('./chem/Crystal3D')) },
  { id: 'organic', title: 'Органические молекулы', subject: 'chemistry', is3D: true, blurb: 'Гомологические ряды в 3D, функциональные группы и игра «Назови вещество».', C: lazy(() => import('./chem/Organic3D')) },
  { id: 'testtubes', title: 'Пробирки', subject: 'chemistry', is3D: false, blurb: 'Ряд активности металлов и качественные реакции: определите вещества сами.', C: lazy(() => import('./chem/TestTubes')) },
  { id: 'cell', title: 'Строение клетки', subject: 'biology', is3D: true, blurb: 'Животная и растительная клетка в разрезе.', C: lazy(() => import('./bio/Cell3D')) },
  { id: 'dna', title: 'От ДНК к белку', subject: 'biology', is3D: true, blurb: 'Двойная спираль, транскрипция и трансляция.', C: lazy(() => import('./bio/DNA3D')) },
  { id: 'punnett', title: 'Решётка Пеннета', subject: 'biology', is3D: false, blurb: 'Скрещивания, прогноз расщепления и опыт на 1000 потомков.', C: lazy(() => import('./bio/Punnett')) },
]

export const simById = (id: string) => SIMS.find((s) => s.id === id)
