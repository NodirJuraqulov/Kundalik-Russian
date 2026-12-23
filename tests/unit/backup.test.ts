import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, buildBackup, parseBackup } from '../../src/data/backup'
import type { Item } from '../../src/core/items'

const items: Item[] = [
  { key: 'w:hello', kind: 'card', data: { interval: 3 }, updatedAt: 1 },
  { key: 's:1', kind: 'sentence', data: { id: '1', text: 'Hi' }, updatedAt: 2, deleted: true },
]

describe('zaxira nusxa', () => {
  it('eksport → import — aynan qaytadi', () => {
    const file = buildBackup(items, { theme: 'dark' }, new Date('2026-03-18T10:00:00Z'))
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.items).toEqual(items)
    expect(parsed.settings).toEqual({ theme: 'dark' })
    expect(parsed.skipped).toBe(0)
  })
  it('noto‘g‘ri yozuvlar tashlanadi, kind kalitdan qayta tiklanadi', () => {
    const file = { ...buildBackup(items), items: [...items, { nope: 1 }, { key: 'nocolon', updatedAt: 1, data: 1 }, { key: 'day:x', kind: 'card', updatedAt: 5, data: {} }] }
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.skipped).toBe(2)
    expect(parsed.items.find((i) => i.key === 'day:x')?.kind).toBe('day')
  })
  it('begona fayllar rad etiladi', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError)
    expect(() => parseBackup('{"app":"other","version":1,"items":[]}')).toThrow(/zaxira/)
    expect(() => parseBackup('{"app":"kundalik-ingliz","version":99,"items":[]}')).toThrow(/versiya/)
    expect(() => parseBackup('{"app":"kundalik-ingliz","version":1}')).toThrow(BackupError)
  })
  it('fayl nomi sanali', () => {
    expect(backupFileName(new Date('2026-03-18T10:00:00Z'))).toBe('kundalik-ingliz-2026-03-18.json')
  })
})
