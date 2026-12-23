import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { CloudUpload, Download, LogIn, LogOut, RefreshCw, Trash2, Upload } from 'lucide-react'
import { buildBackup, backupFileName, BackupError, parseBackup } from '../../data/backup'
import { wipeAll } from '../../data/db'
import { isSyncConfigured } from '../../data/sync/config'
import { disableReminder, enableReminder, reminderSupport } from '../../services/reminder'
import { russianVoices, waitForVoices, type VoiceInfo } from '../../services/speech'
import { useSpeak } from '../../hooks/useSpeak'
import { useProgress } from '../../stores/progress'
import { useSession } from '../../stores/session'
import { DEFAULT_SETTINGS, settingsSnapshot, useSettings, type DailyGoal, type SpeakerGenderSetting, type Theme } from '../../stores/settings'
import { useSync } from '../../stores/sync'
import { toast } from '../../stores/ui'
import { resetSeenAchievements } from '../../app/achievements'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { Page, PageHeader } from '../../ui/Page'
import { Sheet } from '../../ui/Sheet'
import { Segmented, Switch } from '../../ui/Switch'

function Section({ title, children, description }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {description && <p className="mt-1 text-sm text-ink-2">{description}</p>}
      <div className="mt-3 divide-y divide-line">{children}</div>
    </Card>
  )
}

function Row({ label, children, hint }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-bold">{label}</p>
        {hint && <p className="text-sm text-ink-3">{hint}</p>}
      </div>
      <div className="sm:w-72">{children}</div>
    </div>
  )
}

export default function SettingsPage() {
  const s = useSettings()
  const { say } = useSpeak()
  const navigate = useNavigate()
  const [voices, setVoices] = useState<VoiceInfo[]>([])
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const support = reminderSupport()

  useEffect(() => {
    void waitForVoices().then(() => setVoices(russianVoices()))
  }, [])

  const exportData = () => {
    const items = Object.values(useProgress.getState().items)
    const blob = new Blob([JSON.stringify(buildBackup(items, settingsSnapshot() as unknown as Record<string, unknown>), null, 1)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = backupFileName()
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('Zaxira nusxa yuklab olindi.', 'success')
  }

  const importData = async (file: File) => {
    try {
      const { items, settings, skipped } = parseBackup(await file.text())
      const changed = await useProgress.getState().mergeIn(items)
      if (settings) {
        const allowed = Object.keys(DEFAULT_SETTINGS)
        const patch = Object.fromEntries(Object.entries(settings).filter(([k]) => allowed.includes(k)))
        s.set({ ...patch, onboarded: true })
      }
      await resetSeenAchievements()
      toast(`Import qilindi: ${changed} ta yozuv yangilandi${skipped ? `, ${skipped} ta noto‘g‘ri yozuv tashlab ketildi` : ''}.`, 'success')
    } catch (e) {
      toast(e instanceof BackupError ? e.message : 'Faylni o‘qib bo‘lmadi.', 'error')
    }
  }

  const toggleReminder = async (on: boolean) => {
    if (!on) {
      await disableReminder()
      s.set({ reminder: false })
      return
    }
    const r = await enableReminder()
    if (r === 'enabled') {
      s.set({ reminder: true })
      toast('Eslatma yoqildi. Kuniga ko‘pi bilan bir marta, faqat mashq qilinmagan kunlari.', 'success')
    } else if (r === 'denied') toast('Bildirishnomaga ruxsat berilmadi.', 'error')
    else toast('Bu brauzer fon eslatmalarini qo‘llamaydi.', 'info')
  }

  const reset = async () => {
    useSession.getState().discard()
    await wipeAll()
    await useProgress.getState().replaceAll([])
    s.reset()
    setConfirmReset(false)
    toast('Progress tozalandi. Yangi boshlanish!', 'success')
    navigate('/')
  }

  return (
    <Page width="narrow">
      <PageHeader back="/me" title="Sozlamalar" />
      <div className="flex flex-col gap-5">
        <Section title="Ko‘rinish">
          <Row label="Mavzu">
            <Segmented<Theme>
              label="Mavzu"
              value={s.theme}
              onChange={(theme) => s.set({ theme })}
              options={[
                { value: 'system', label: 'Avto' },
                { value: 'light', label: 'Yorug‘' },
                { value: 'dark', label: 'Tungi' },
              ]}
            />
          </Row>
          <Switch checked={s.showShortcuts} onChange={(v) => s.set({ showShortcuts: v })} label="Klaviatura yorliqlarini ko‘rsatish" description="Kompyuterda: Space, 1–4, Enter, R, S" />
        </Section>

        <Section title="Mashg‘ulot">
          <Row label="Kunlik maqsad" hint="Faqat yo‘l-yo‘riq uchun — jazo yo‘q.">
            <Segmented<DailyGoal>
              label="Kunlik maqsad"
              value={s.dailyGoal}
              onChange={(dailyGoal) => s.set({ dailyGoal })}
              options={[
                { value: 3, label: '3 daq' },
                { value: 10, label: '10 daq' },
                { value: 25, label: '25 daq' },
              ]}
            />
          </Row>
          <Switch checked={s.sound} onChange={(v) => s.set({ sound: v })} label="Ovoz effektlari" description="To‘g‘ri/xato javob tovushlari" />
          <Switch checked={s.haptics} onChange={(v) => s.set({ haptics: v })} label="Tebranish" description="Telefonda yengil tebranish (qo‘llasa)" />
        </Section>

        <Section title="Rus tili">
          <Row label="O‘zingiz haqingizda gapirganda" hint="Misollar shu shaklda ko‘rsatiladi. Javobda ikkala shakl ham qabul qilinadi.">
            <Segmented<SpeakerGenderSetting>
              label="Я был yoki Я была"
              value={s.gender}
              onChange={(gender) => s.set({ gender })}
              options={[
                { value: 'm', label: 'Я был' },
                { value: 'f', label: 'Я была' },
              ]}
            />
          </Row>
          <Switch checked={s.stressMarks} onChange={(v) => s.set({ stressMarks: v })} label="Urg‘u belgilari" description="Masalan: молоко́. To‘g‘ri talaffuz uchun foydali" />
          <Switch checked={s.cyrKeyboard} onChange={(v) => s.set({ cyrKeyboard: v })} label="Ekrandagi kirill klaviaturasi" description="O‘chirilsa, telefon klaviaturasi ishlatiladi" />
        </Section>

        <Section title="Talaffuz">
          <Row label="Nutq tezligi">
            <Segmented
              label="Nutq tezligi"
              value={s.speechRate}
              onChange={(speechRate) => s.set({ speechRate })}
              options={[
                { value: 1, label: 'Odatiy (1x)' },
                { value: 0.7, label: 'Sekin (0.7x)' },
              ]}
            />
          </Row>
          <Row label="Ovoz" hint={voices.length ? 'Eng tabiiy ovozlar yuqorida.' : 'Ruscha ovoz topilmadi — qurilma sozlamalaridan yuklab oling.'}>
            <div className="flex gap-2">
              <select
                aria-label="Ovozni tanlash"
                value={s.voiceUri ?? ''}
                onChange={(e) => s.set({ voiceUri: e.target.value || null })}
                className="min-h-12 w-full min-w-0 rounded-[14px] border-2 border-line bg-surface px-3 font-semibold outline-none focus:border-sky"
              >
                <option value="">Avtomatik (eng yaxshisi)</option>
                {voices.map((v) => (
                  <option key={v.uri} value={v.uri}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <Button variant="soft" onClick={() => say('Здравствуйте! Рад{|а} вас видеть. Как у вас дела?')}>
                Sinash
              </Button>
            </div>
          </Row>
        </Section>

        <Section title="Eslatma" description="Standart holatda o‘chiq. Faqat o‘rnatilgan ilovada va brauzer qo‘llasa ishlaydi (Android/Chrome). iPhone va Firefox fon eslatmalarini qo‘llamaydi.">
          <Switch
            checked={s.reminder}
            onChange={(v) => void toggleReminder(v)}
            disabled={support !== 'ok'}
            label="Kunlik yumshoq eslatma"
            description={support === 'ok' ? 'Mashq qilinmagan kunlari, 9:00–21:00 oralig‘ida' : support === 'not-installed' ? 'Avval ilovani bosh ekranga o‘rnating' : 'Bu brauzerda mavjud emas'}
          />
        </Section>

        <Section title="Zaxira nusxa" description="Barcha progress shu qurilmada saqlanadi. Vaqti-vaqti bilan JSON fayl sifatida yuklab oling.">
          <div className="grid gap-2 py-3 sm:grid-cols-2">
            <Button variant="secondary" icon={<Download />} onClick={exportData} data-testid="export">
              Eksport (JSON)
            </Button>
            <Button variant="secondary" icon={<Upload />} onClick={() => fileRef.current?.click()}>
              Import
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              data-testid="import-input"
              aria-label="Zaxira faylini tanlash"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void importData(f)
                e.target.value = ''
              }}
            />
          </div>
          <p className="py-2 text-sm text-ink-3">Import mavjud progress bilan birlashtiriladi: har bir yozuvning eng yangi versiyasi saqlanadi.</p>
        </Section>

        {isSyncConfigured && <SyncSection />}

        <Section title="Xavfli hudud">
          <div className="py-3">
            <Button variant="danger" icon={<Trash2 />} onClick={() => setConfirmReset(true)}>
              Progressni tozalash
            </Button>
          </div>
        </Section>

        <p className="text-center text-sm text-ink-3">Kundalik Rus · v{__APP_VERSION__} · ma’lumotlaringiz faqat sizda</p>
      </div>

      <Sheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Hammasini tozalaymizmi?"
        footer={
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              Bekor qilish
            </Button>
            <Button variant="danger" onClick={() => void reset()}>
              Ha, tozalash
            </Button>
          </div>
        }
      >
        <p className="text-ink-2">So‘zlar, gaplar, streak va XP shu qurilmadan o‘chiriladi. Avval zaxira nusxa olishni tavsiya qilamiz.</p>
      </Sheet>
    </Page>
  )
}

type AuthMode = 'signin' | 'signup'

function SyncSection() {
  const sync = useSync()
  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true)
    try {
      await fn()
      toast(ok, 'success')
      setPassword('')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Xatolik yuz berdi.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const addr = email.trim()
    if (!addr.includes('@') || password.length < 8) return
    void run(
      () => (mode === 'signin' ? sync.signIn(addr, password) : sync.signUp(addr, password)),
      mode === 'signin' ? 'Kirdingiz! Progress sinxronlanmoqda.' : 'Hisob yaratildi! Progress bulutga yuklanmoqda.',
    )
  }

  const forgot = () => {
    const addr = email.trim()
    if (!addr.includes('@')) {
      toast('Avval email manzilingizni yozing.', 'info')
      return
    }
    void run(() => sync.resetPassword(addr), 'Parolni tiklash havolasi emailingizga yuborildi.')
  }

  const inputClass = 'min-h-12 w-full rounded-[14px] border-2 border-line bg-surface-2 px-3 font-semibold outline-none focus:border-sun'

  if (sync.recovery && sync.status !== 'signed-out') {
    return (
      <Section title="Sinxronizatsiya" description="Yangi parol o‘rnating.">
        <form
          className="flex flex-col gap-2 py-3 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            if (password.length >= 8) void run(() => sync.setNewPassword(password), 'Yangi parol saqlandi.')
          }}
        >
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Yangi parol (kamida 8 belgi)" aria-label="Yangi parol" autoComplete="new-password" className={inputClass} />
          <Button type="submit" icon={<LogIn />} disabled={busy || password.length < 8}>
            Saqlash
          </Button>
        </form>
      </Section>
    )
  }

  return (
    <Section title="Sinxronizatsiya" description="Telefon, planshet va kompyuterda bir xil progress. Bir marta kiring — qolganini ilova o‘zi qiladi.">
      {sync.status === 'signed-out' ? (
        <form className="flex flex-col gap-3 py-3" onSubmit={submit}>
          <Segmented<AuthMode>
            label="Kirish turi"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'signin', label: 'Kirish' },
              { value: 'signup', label: 'Yangi hisob' },
            ]}
          />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@misol.uz" aria-label="Email" autoComplete="email" className={inputClass} />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'signup' ? 'Parol o‘ylab toping (kamida 8 belgi)' : 'Parol'}
            aria-label="Parol"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            className={inputClass}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" icon={mode === 'signin' ? <LogIn /> : <CloudUpload />} disabled={busy || password.length < 8 || !email.includes('@')}>
              {mode === 'signin' ? 'Kirish' : 'Hisob yaratish'}
            </Button>
            {mode === 'signin' && (
              <button type="button" className="min-h-11 text-sm font-bold text-brand-ink underline-offset-4 hover:underline" onClick={forgot} disabled={busy}>
                Parolni unutdingizmi?
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3 py-3">
          <p className="font-semibold">
            {sync.email} {sync.status === 'syncing' && '· sinxronlanmoqda…'}
          </p>
          <p className="text-sm text-ink-3">
            {sync.lastSyncAt ? `Oxirgi sinxronizatsiya: ${new Date(sync.lastSyncAt).toLocaleString('uz-UZ')}` : 'Hali sinxronlanmagan'}
            {sync.status === 'error' && sync.error && <span className="block text-berry-ink">Xato: {sync.error}</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<RefreshCw />} disabled={sync.status === 'syncing'} onClick={() => void sync.syncNow()}>
              Hozir sinxronlash
            </Button>
            <Button variant="ghost" icon={<LogOut />} onClick={() => void sync.signOut()}>
              Chiqish
            </Button>
          </div>
        </div>
      )}
    </Section>
  )
}
