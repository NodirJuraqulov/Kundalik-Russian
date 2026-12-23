import { kindOfKey, type Item } from '../core/items'

export const BACKUP_APP = 'kundalik-ingliz'
export const BACKUP_VERSION = 1

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string
  items: Item[]
  settings?: Record<string, unknown>
}

export function buildBackup(items: readonly Item[], settings?: Record<string, unknown>, now = new Date()): BackupFile {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), items: items.slice(), settings }
}

export class BackupError extends Error {}

function isItem(x: unknown): x is Item {
  if (!x || typeof x !== 'object') return false
  const i = x as Record<string, unknown>
  return typeof i.key === 'string' && i.key.includes(':') && typeof i.updatedAt === 'number' && Number.isFinite(i.updatedAt) && 'data' in i
}

/** Import faylini tekshirish va itemlarni qaytarish. Noto'g'ri yozuvlar tashlab yuboriladi. */
export function parseBackup(text: string): { items: Item[]; settings?: Record<string, unknown>; skipped: number } {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new BackupError('Fayl JSON formatida emas.')
  }
  if (!json || typeof json !== 'object') throw new BackupError('Fayl tuzilishi noto‘g‘ri.')
  const f = json as Partial<BackupFile>
  if (f.app !== BACKUP_APP) throw new BackupError('Bu fayl Kundalik Ingliz zaxira nusxasi emas.')
  if (typeof f.version !== 'number' || f.version > BACKUP_VERSION) throw new BackupError('Zaxira nusxasi versiyasi qo‘llab-quvvatlanmaydi.')
  if (!Array.isArray(f.items)) throw new BackupError('Faylda progress topilmadi.')
  const items: Item[] = []
  let skipped = 0
  for (const raw of f.items) {
    if (isItem(raw)) items.push({ key: raw.key, kind: kindOfKey(raw.key), data: raw.data, updatedAt: raw.updatedAt, ...(raw.deleted ? { deleted: true } : {}) })
    else skipped += 1
  }
  return { items, settings: f.settings && typeof f.settings === 'object' ? f.settings : undefined, skipped }
}

export function backupFileName(now = new Date()): string {
  const d = now.toISOString().slice(0, 10)
  return `kundalik-ingliz-${d}.json`
}
