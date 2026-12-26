import { course } from './course.ts'
import type { CharacterId, Lang, Mood } from './types'
import data from './rig.json'

/** Điểm nối cổ, tính theo tỉ lệ bề ngang và bề cao của khung tranh. */
interface Joint { x: number; y: number }
interface Body extends Joint { scale: number; tilt: number; outfit: string; spots: string[] }
interface Rig { heads: Partial<Record<Mood, Joint>>; bodies: Record<string, Body> }
/** Do tools/rig.py ghi ra cùng lúc với tranh. Khóa `tang_…` là cùng nhân vật đó trong bối cảnh thời Đường. */
export const RIG: Record<string, Rig | undefined> = data

export type Look = { key: string; whole: string } | { key: string; head: string; body: string; from: Joint; to: Body }

/** Thân 7 và 8 mặc lại hai bộ đã có trong dáng khác, để đổi tư thế trong một đêm mà không phải thay áo. */
const TWIN: Partial<Record<string, Record<string, string>>> = { harriet: { 1: '7', 6: '8' }, theo: { 2: '7', 4: '8' }, nadia: { 1: '7', 5: '8' }, hale: { 1: '7', 3: '8' } }
/** Thân số 1 đến 6 là đêm 1 đến 5 rồi ngày phá án: mỗi đêm một bộ khác nhau. Bộ nào chưa vẽ thì mặc lại lần lượt những bộ đã có. */
export function look(who: CharacterId, mood: Mood, day: number, otherPose = false, lang: Lang = course.lang): Look {
  const tang = `tang_${who}`, id = lang === 'zh' && RIG[tang] ? tang : who, rig = RIG[id]
  const from = rig?.heads[mood] ?? rig?.heads.neutral
  if (!rig || !from) { const whole = who === 'caller' ? 'caller' : `${who}_${mood}`; return { key: whole, whole } }
  const nights = Object.keys(rig.bodies).filter((k) => Number(k) <= 6).sort()
  const night = nights[(Math.min(Math.max(day, 1), 6) - 1) % nights.length]!
  const twin = TWIN[id]?.[night], body = otherPose && twin && rig.bodies[twin] ? twin : night
  const face = rig.heads[mood] ? mood : 'neutral'
  return { key: `${id}_${face}_${body}`, head: `${id}_head_${face}`, body: `${id}_body_${body}`, from, to: rig.bodies[body]! }
}
/** Mọi tranh nhân vật mà một khóa có thể gọi tới. */
export const portraitsOf = (lang: Lang) => (['harriet', 'theo', 'nadia', 'hale', 'caller'] as const).flatMap((who) =>
  [1, 2, 3, 4, 5, 6].flatMap((day) => (['neutral', 'up', 'down'] as const).flatMap((mood) => [false, true].flatMap((p) => { const l = look(who, mood, day, p, lang); return 'whole' in l ? [l.whole] : [l.head, l.body, `${l.body}_back`] }))))
