/**
 * Lịch ôn: mỗi từ quay lại sau 1, 3 và 7 ngày kể từ hôm học.
 * GAPS là khoảng cách giữa hai lần ôn liền nhau (1, +2, +4).
 */
export const GAPS = [1, 2, 4] as const
export const MAIL_LIMIT = 6
export const KNOWN_STAGE = GAPS.length

export interface WordState {
  /** Bước ôn kế tiếp: 0, 1, 2. Bằng 3 nghĩa là đã nhớ. */
  stage: number
  due: number
  lapses: number
}
export type Deck = Record<string, WordState>

export function learn(deck: Deck, ids: string[], today: number): Deck {
  const next = { ...deck }
  for (const id of ids) next[id] ??= { stage: 0, due: today + GAPS[0], lapses: 0 }
  return next
}

export function answer(deck: Deck, id: string, right: boolean, today: number): Deck {
  const s = deck[id]
  if (!s) return deck
  if (!right) return { ...deck, [id]: { ...s, due: today + 1, lapses: s.lapses + 1 } }
  const stage = Math.min(s.stage + 1, KNOWN_STAGE)
  const gap = GAPS[stage]
  return { ...deck, [id]: { ...s, stage, due: gap === undefined ? Number.MAX_SAFE_INTEGER : today + gap } }
}

/** Từ dùng sai trong bản tin: kéo lịch ôn về ngày mai, không đổi bước. */
export function slip(deck: Deck, id: string, today: number): Deck {
  const s = deck[id]
  if (!s) return deck
  return { ...deck, [id]: { stage: Math.min(s.stage, KNOWN_STAGE - 1), due: Math.min(s.due, today + 1), lapses: s.lapses + 1 } }
}

export function due(deck: Deck, today: number): string[] {
  return Object.entries(deck)
    .filter(([, s]) => s.stage < KNOWN_STAGE && s.due <= today)
    .sort(([, a], [, b]) => b.lapses - a.lapses || a.due - b.due)
    .map(([id]) => id)
}

/** Ngày thường tối đa 6 từ. Nghỉ lâu hoặc ngày phá án thì ôn hết phần tồn. */
export function mailbag(deck: Deck, today: number, opts: { lastPlayed: number | null; caseDay: boolean }): string[] {
  const all = due(deck, today)
  const away = opts.lastPlayed !== null && today - opts.lastPlayed >= 3
  return opts.caseDay || away ? all : all.slice(0, MAIL_LIMIT)
}

export const isKnown = (s: WordState | undefined) => s !== undefined && s.stage >= KNOWN_STAGE
