import type { Step } from '../../core/session/types'
import { MultipleChoice, Listening } from './exercises/Choice'
import { Flashcard } from './exercises/Flashcard'
import { Match } from './exercises/Match'
import { PatternIntro, Produce, SceneExercise } from './exercises/PatternSteps'
import { Dialogue, RuToUz, Gap, UzToRu, WordOrder } from './exercises/Sentences'
import { Speak } from './exercises/Speak'
import { TypeAnswer } from './exercises/TypeAnswer'
import type { Submission } from './exercises/types'

export function StepView({ step, submit, locked }: { step: Step; submit: (s: Submission) => void; locked: boolean }) {
  const p = { submit, locked }
  switch (step.kind) {
    case 'flashcard':
      return <Flashcard step={step} {...p} />
    case 'mc':
      return <MultipleChoice step={step} {...p} />
    case 'listening':
      return <Listening step={step} {...p} />
    case 'type':
      return <TypeAnswer step={step} {...p} />
    case 'match':
      return <Match step={step} {...p} />
    case 'order':
      return <WordOrder step={step} {...p} />
    case 'gap':
      return <Gap step={step} {...p} />
    case 'uz-ru':
      return <UzToRu step={step} {...p} />
    case 'ru-uz':
      return <RuToUz step={step} {...p} />
    case 'dialogue':
      return <Dialogue step={step} {...p} />
    case 'speak':
      return <Speak step={step} {...p} />
    case 'pattern':
      return <PatternIntro step={step} {...p} />
    case 'produce':
      return <Produce step={step} {...p} />
    case 'scene':
      return <SceneExercise step={step} {...p} />
  }
}
