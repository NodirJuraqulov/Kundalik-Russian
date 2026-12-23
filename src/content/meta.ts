import type { StageInfo, TopicId, TopicInfo } from './types'

export const STAGES: StageInfo[] = [
  { id: 1, title: 'Boshlang‘ich', subtitle: 'Eng kerakli so‘zlar va oddiy gaplar', emoji: '🌱', from: 1, to: 25 },
  { id: 2, title: 'Kundalik', subtitle: 'Ish, uy, do‘kon va yo‘lda erkin', emoji: '☕', from: 26, to: 50 },
  { id: 3, title: 'Erkin', subtitle: 'Fikr, reja va hikoya aytish', emoji: '🗣️', from: 51, to: 75 },
  { id: 4, title: 'Kino va jonli nutq', subtitle: 'Tez nutq va filmlardagi kabi suhbatlar', emoji: '🎬', from: 76, to: 100 },
]

export const TOPICS: Record<TopicId, TopicInfo> = {
  basics: { id: 'basics', title: 'Asosiy so‘zlar', emoji: '👋', hue: 'brand' },
  chunks: { id: 'chunks', title: 'Tayyor iboralar', emoji: '💬', hue: 'sky' },
  people: { id: 'people', title: 'Odamlar va oila', emoji: '👨‍👩‍👧', hue: 'berry' },
  home: { id: 'home', title: 'Uy-joy', emoji: '🏠', hue: 'sun' },
  food: { id: 'food', title: 'Ovqat va ichimlik', emoji: '🍲', hue: 'brand' },
  routine: { id: 'routine', title: 'Kundalik ishlar', emoji: '⏰', hue: 'leaf' },
  time: { id: 'time', title: 'Vaqt va sana', emoji: '📅', hue: 'sky' },
  shopping: { id: 'shopping', title: 'Bozor, xarid va pul', emoji: '🛒', hue: 'sun' },
  transport: { id: 'transport', title: 'Transport va yo‘l', emoji: '🚕', hue: 'plum' },
  work: { id: 'work', title: 'Ish va ofis', emoji: '💼', hue: 'leaf' },
  tech: { id: 'tech', title: 'Telefon va internet', emoji: '💻', hue: 'sky' },
  feelings: { id: 'feelings', title: 'His-tuyg‘u va fikr', emoji: '💛', hue: 'berry' },
  health: { id: 'health', title: 'Sog‘liq va dorixona', emoji: '🩺', hue: 'leaf' },
  weather: { id: 'weather', title: 'Ob-havo', emoji: '🌤️', hue: 'sky' },
  city: { id: 'city', title: 'Shahar va joylar', emoji: '🏙️', hue: 'plum' },
  plans: { id: 'plans', title: 'Reja va uchrashuv', emoji: '🗓️', hue: 'brand' },
  motion: { id: 'motion', title: 'Harakat fe’llari', emoji: '🚶', hue: 'plum' },
  describing: { id: 'describing', title: 'Tasvirlash', emoji: '🎨', hue: 'sun' },
  travel: { id: 'travel', title: 'Sayohat va hujjatlar', emoji: '✈️', hue: 'sky' },
  freetime: { id: 'freetime', title: 'Bo‘sh vaqt', emoji: '🎧', hue: 'berry' },
}

export function stageOfLesson(n: number): 1 | 2 | 3 | 4 {
  if (n <= 25) return 1
  if (n <= 50) return 2
  if (n <= 75) return 3
  return 4
}
