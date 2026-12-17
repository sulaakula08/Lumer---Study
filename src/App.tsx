import { lazy, Suspense, useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { SUBJECTS } from './content/subjects'
import { Mark, Nav } from './components/Nav'

const Home = lazy(() => import('./pages/Home'))
const SubjectPage = lazy(() => import('./pages/Subject'))
const LessonPage = lazy(() => import('./pages/Lesson'))
const Lab = lazy(() => import('./pages/Lab'))
const Practice = lazy(() => import('./pages/Practice'))
const Review = lazy(() => import('./pages/Review'))
const Formulas = lazy(() => import('./pages/Formulas'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const VideoPage = lazy(() => import('./pages/Video'))

function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-[max(4vw,16px)] py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2"><Mark size={22} /><span className="font-serif text-xl font-semibold">Lumen</span></div>
          <p className="mt-3 max-w-sm text-[15px] text-muted">Интерактивные уроки физики, математики, химии и биологии для 9–11 классов. Прогресс хранится только в вашем браузере.</p>
        </div>
        <div className="ui grid content-start gap-1.5 text-sm">
          <div className="mb-1 font-semibold">Предметы</div>
          {SUBJECTS.map((s) => <Link key={s.id} to={`/s/${s.id}`} className="text-muted hover:text-fg">{s.name}</Link>)}
        </div>
        <div className="ui grid content-start gap-1.5 text-sm">
          <div className="mb-1 font-semibold">Инструменты</div>
          <Link to="/lab" className="text-muted hover:text-fg">3D-лаборатория</Link>
          <Link to="/practice" className="text-muted hover:text-fg">Практика</Link>
          <Link to="/review" className="text-muted hover:text-fg">Повторение</Link>
          <Link to="/formulas" className="text-muted hover:text-fg">Справочник формул</Link>
          <Link to="/progress" className="text-muted hover:text-fg">Прогресс</Link>
        </div>
      </div>
    </footer>
  )
}

export function Loading() {
  return (
    <div className="ui flex min-h-[40vh] items-center justify-center gap-3 text-sm text-muted">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-[var(--c-fg)]" />
      Загружаем…
    </div>
  )
}

export default function App() {
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="flex min-h-full flex-col">
      <Nav />
      <main className="flex-1">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/s/:subject" element={<SubjectPage />} />
            <Route path="/l/:id" element={<LessonPage />} />
            <Route path="/v/:id" element={<VideoPage />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/lab/:id" element={<Lab />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/review" element={<Review />} />
            <Route path="/formulas" element={<Formulas />} />
            <Route path="/progress" element={<Dashboard />} />
            <Route path="*" element={<div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-4xl">Страница не найдена</h1><Link to="/" className="btn mt-6">На главную</Link></div>} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
