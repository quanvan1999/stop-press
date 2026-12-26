import type { Slip } from '../types'

/**
 * Mẫu câu của vài lỗi hay gặp. Nguyên tắc: thà bỏ sót còn hơn chê oan một câu đúng.
 * `unless` là những câu đúng tình cờ khớp mẫu, ví dụ "there were rises in…" hay "15,000 car journeys".
 * Không dùng lookbehind vì Safari trước 16.4 không đọc được.
 */
export const SLIPS: Slip[] = [
  { find: /\b(?:is|are|was|were)\s+(?:(?:rise|fall|rose|fell)\b|(?:rises|falls)(?=\s+\w+ly\b))/i, tip: 'Sau is, are, was, were không dùng rise hay fall như vậy. Viết: traffic rose, hoặc traffic has risen.' },
  { find: /\b(?:has|have|had)\s+(?:rise|rose|fall|fell)\b/i, unless: /\bthat\s+(?:[\w,]+\s+){1,4}(?:has|have|had)\s+(?:rose|fell)\b/i, tip: 'Sau has, have phải là V3: has risen, has fallen.' },
  { find: /\b(?:did|does|do)\s*(?:not|n['’]t)\s+(?:rose|risen|fell|fallen|rises|falls)\b(?!\s+in\b)/i, unless: /n['’]t\s+Rose\b/, tip: 'Sau did not, does not dùng động từ nguyên mẫu: did not rise, did not fall.' },
  { find: /(?:^|[.!?]\s+|\b(?:so|because)\s+)(?:the\s+)?(?:traffic|it)(?:\s+on\s+mill\s+bridge)?\s+(?:risen|fallen)\b/i, tip: 'Risen và fallen cần has đứng trước: traffic has risen.' },
  { find: /(?:^|[.!?]\s+|\b(?:so|because)\s+)(?:(?:the\s+)?traffic\s+on\s+mill\s+bridge|traffic|it|the\s+traffic(?=\s+(?:rise|fall)\s+\w+ly\b))\s+(?:rise|fall)\b/i, tip: 'Traffic là số ít: traffic rises, hoặc traffic rose nếu chuyện đã qua.' },
  { find: /\b(?!1\s)\d[\d.,]*\s+car(?=\s*(?:[.,;!?]|$)|\s+(?:a|per|every|each|on|in|now|used|crossed|were|are)\b)/i, tip: 'Nhiều xe thì phải thêm s: 8,000 cars.' },
  { find: /\bin\s+\d{1,2}\s+(?:january|february|march|april)\b(?!\s+(?:letters|reports|issues|editions|meetings|calls)\b)/i, tip: 'Ngày cụ thể đi với on: on 24 March. Chỉ có tháng thì dùng in: in March.' },
]
