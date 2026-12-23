import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { XP } from '../../core/xp'
import { cue } from '../../services/feedback'
import { useContent } from '../../stores/content'
import { useDerived } from '../../stores/derived'
import { addActivity, completeScene } from '../../stores/progress'
import { burstConfetti, toast } from '../../stores/ui'
import { Page, PageHeader } from '../../ui/Page'
import { RouteFallback } from '../../app/Splash'
import { ScenePlayer } from './ScenePlayer'

export default function ScenePage() {
  const { id } = useParams()
  const scenes = useContent((s) => s.scenes)
  const navigate = useNavigate()
  const d = useDerived()
  useEffect(() => {
    void useContent.getState().ensureScenes()
  }, [])
  if (!scenes) return <RouteFallback />
  const scene = scenes.find((s) => s.id === id)
  if (!scene) return <Navigate to="/kino" replace />
  const prev = d.scenes[scene.id]

  return (
    <Page width="reading">
      <PageHeader back="/kino" eyebrow={`${scene.emoji} ${scene.place}`} title={scene.title} subtitle={prev ? `Avval ko‘rgansiz · eng yaxshi natija ${prev.best}/${prev.total}` : undefined} />
      <ScenePlayer
        scene={scene}
        onComplete={(score, total) => {
          const first = !prev
          completeScene(scene.id, score, total)
          const xp = (first ? XP.sceneDone : Math.round(XP.sceneDone / 2)) + score * 2
          addActivity({ xp, answered: total, correct: score })
          cue('complete')
          if (score === total) burstConfetti()
          toast(`Sahna saqlandi: +${xp} XP`, 'success')
          navigate('/kino')
        }}
      />
    </Page>
  )
}
