import { useState } from 'react'
import type { Lang } from '../content/types'
import { fx } from '../engine/audio'
import { prepareLang, useLang } from '../engine/store'

const CHOICES: { lang: Lang; name: string; sample: string; tag: string }[] = [
  { lang: 'en', name: 'Tiếng Anh', sample: 'Aa', tag: 'en' },
  { lang: 'zh', name: 'Tiếng Trung', sample: '文', tag: 'zh-Hans' },
]

/** Hai thẻ chọn thứ tiếng muốn học. `swap` nhận hàm đổi khóa và tự quyết định đổi vào lúc nào của chuyển cảnh. */
export function LangTags({ swap }: { swap: (change: () => void) => void }) {
  const lang = useLang((s) => s.lang)
  const [asked, setAsked] = useState<Lang | null>(null)
  const [failed, setFailed] = useState(false)
  const choose = async (next: Lang) => {
    if (next === lang || asked) return
    fx('place'); setAsked(next); setFailed(false)
    try { const change = await prepareLang(next); swap(() => { change(); setAsked(null) }) } catch (e) { console.error('Không tải được khóa học', e); setAsked(null); setFailed(true) }
  }
  return (
    <div className="lang-tags" role="radiogroup" aria-label="Thứ tiếng muốn học">
      {CHOICES.map((c) => (
        <button key={c.lang} type="button" role="radio" aria-checked={(asked ?? lang) === c.lang} className="lang-tag" onClick={() => void choose(c.lang)}>
          <i lang={c.tag} aria-hidden="true">{c.sample}</i><span>{c.name}</span>
        </button>
      ))}
      {failed && <p role="alert">Chưa tải được. Bạn kiểm tra mạng rồi thử lại nhé.</p>}
    </div>
  )
}
