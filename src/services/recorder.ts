/** MediaRecorder orqali o'zini yozib olish (SpeechRecognition bo'lmasa fallback). */
export function recorderSupported(): boolean {
  return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
}

function pickMime(): string | undefined {
  const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']
  return types.find((t) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(t))
}

export interface RecordingHandle {
  stop(): Promise<Blob>
  cancel(): void
}

export async function startRecording(maxMs = 15000): Promise<RecordingHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const mime = pickMime()
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
  const chunks: BlobPart[] = []
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }
  const stopTracks = () => stream.getTracks().forEach((t) => t.stop())
  let resolveStop: ((b: Blob) => void) | null = null
  rec.onstop = () => {
    stopTracks()
    resolveStop?.(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }))
  }
  rec.start()
  const timer = setTimeout(() => rec.state === 'recording' && rec.stop(), maxMs)
  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        clearTimeout(timer)
        resolveStop = resolve
        if (rec.state === 'recording') rec.stop()
        else resolve(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }))
      }),
    cancel: () => {
      clearTimeout(timer)
      resolveStop = null
      if (rec.state === 'recording') rec.stop()
      stopTracks()
    },
  }
}

export function playBlob(blob: Blob): HTMLAudioElement {
  const url = URL.createObjectURL(blob)
  const audio = new Audio(url)
  audio.onended = () => URL.revokeObjectURL(url)
  void audio.play().catch(() => URL.revokeObjectURL(url))
  return audio
}
