import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildTezkor } from '../../src/core/session/build'
import { currentStep } from '../../src/core/session/runner'
import { getLocal, LOCAL, wipeAll } from '../../src/data/db'
import { useSession } from '../../src/stores/session'
import { makeContext } from './fixtures'

const tick = () => new Promise((r) => setTimeout(r, 30))

describe('sessiya do‘koni — IndexedDB orqali davom ettirish', () => {
  beforeEach(async () => {
    await wipeAll()
    useSession.setState({ active: null, summary: null, loaded: false })
  })

  it('javoblar saqlanadi va qayta yuklanganda tiklanadi', async () => {
    const s = buildTezkor(await makeContext())
    useSession.getState().start(s)
    const st = currentStep(s)!
    useSession.getState().answer({ stepId: st.id, correct: true, xp: 4 })
    useSession.getState().next(1000)
    await tick()
    // "Sahifa yangilandi"
    useSession.setState({ active: null, summary: null, loaded: false })
    await useSession.getState().load()
    const restored = useSession.getState().active
    expect(restored?.id).toBe(s.id)
    expect(restored?.index).toBe(1)
    expect(restored?.xp).toBe(4)
  })

  it('tugagan sessiya o‘chiriladi va xulosa ko‘rsatiladi', async () => {
    const s = buildTezkor(await makeContext())
    useSession.getState().start({ ...s, steps: s.steps.slice(0, 1) })
    const st = s.steps[0]!
    useSession.getState().answer({ stepId: st.id, correct: true, xp: 2 })
    useSession.getState().next(500)
    await tick()
    expect(useSession.getState().active).toBeNull()
    expect(useSession.getState().summary?.finished).toBe(true)
    expect(await getLocal(LOCAL.activeSession)).toBeUndefined()
  })
})
