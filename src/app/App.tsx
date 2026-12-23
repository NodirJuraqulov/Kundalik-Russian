import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CelebrationHost, ConfettiHost, Toaster } from '../ui/Hosts'
import { AchievementsWatcher } from './AchievementsWatcher'
import { AppShell } from './AppShell'
import { Splash, RouteFallback } from './Splash'
import { UpdatePrompt } from './UpdatePrompt'
import { useBootstrap } from './useBootstrap'

// Har bir sahifa alohida chunk. Joriy manzilning chunki IndexedDB ochilishi bilan parallel yuklanadi —
// shunda birinchi ekran "IDB → keyin JS" zanjirini kutmaydi.
const routes = {
  today: () => import('../features/today/TodayPage'),
  learn: () => import('../features/learn/LearnPage'),
  topic: () => import('../features/learn/TopicPage'),
  patterns: () => import('../features/patterns/PatternsPage'),
  studio: () => import('../features/patterns/StudioPage'),
  notebook: () => import('../features/patterns/NotebookPage'),
  kino: () => import('../features/kino/KinoPage'),
  scene: () => import('../features/kino/ScenePage'),
  me: () => import('../features/me/MePage'),
  settings: () => import('../features/me/SettingsPage'),
  session: () => import('../features/session/SessionPage'),
}

function routeFor(path: string): keyof typeof routes {
  const [first = '', second] = path.split('/').filter(Boolean)
  if (first === 'learn') return second === 'topic' ? 'topic' : 'learn'
  if (first === 'kino') return second ? 'scene' : 'kino'
  if (first in routes && first !== 'today') return first as keyof typeof routes
  return 'today'
}
if (typeof window !== 'undefined') void routes[routeFor(window.location.pathname)]()

const TodayPage = lazy(routes.today)
const LearnPage = lazy(routes.learn)
const TopicPage = lazy(routes.topic)
const PatternsPage = lazy(routes.patterns)
const StudioPage = lazy(routes.studio)
const NotebookPage = lazy(routes.notebook)
const KinoPage = lazy(routes.kino)
const ScenePage = lazy(routes.scene)
const MePage = lazy(routes.me)
const SettingsPage = lazy(routes.settings)
const SessionPage = lazy(routes.session)

export function App() {
  const ready = useBootstrap()
  if (!ready) return <Splash />
  return (
    <BrowserRouter>
      <Suspense fallback={<Splash />}>
        <Routes>
          <Route path="/session" element={<SessionPage />} />
          <Route element={<AppShell />}>
            <Route index element={<Lazy><TodayPage /></Lazy>} />
            <Route path="learn" element={<Lazy><LearnPage /></Lazy>} />
            <Route path="learn/lesson/:n" element={<Lazy><LearnPage /></Lazy>} />
            <Route path="learn/topic/:topic" element={<Lazy><TopicPage /></Lazy>} />
            <Route path="patterns" element={<Lazy><PatternsPage /></Lazy>} />
            <Route path="patterns/:id" element={<Lazy><PatternsPage /></Lazy>} />
            <Route path="studio" element={<Lazy><StudioPage /></Lazy>} />
            <Route path="notebook" element={<Lazy><NotebookPage /></Lazy>} />
            <Route path="kino" element={<Lazy><KinoPage /></Lazy>} />
            <Route path="kino/:id" element={<Lazy><ScenePage /></Lazy>} />
            <Route path="me" element={<Lazy><MePage /></Lazy>} />
            <Route path="settings" element={<Lazy><SettingsPage /></Lazy>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
      <ConfettiHost />
      <CelebrationHost />
      <UpdatePrompt />
      <AchievementsWatcher />
    </BrowserRouter>
  )
}

function Lazy({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>
}
