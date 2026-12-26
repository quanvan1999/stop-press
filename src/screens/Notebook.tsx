import { course } from '../content/course'
import { speak } from '../engine/audio'
import { KNOWN_STAGE } from '../engine/srs'
import { useGame } from '../engine/store'
import { Icon } from '../ui/bits'
import { Spoken } from '../motion/voice'
import { Panel } from '../ui/Panel'

export function Notebook({ onClose }: { onClose: () => void }) {
  const deck = useGame((s) => s.deck)
  const today = useGame((s) => s.today())
  const mine = course.words.filter((w) => deck[w.id])
  const when = (id: string) => {
    const s = deck[id]!
    if (s.stage >= KNOWN_STAGE) return 'Đã nhớ'
    const d = s.due - today
    return d <= 0 ? 'Ôn hôm nay' : d === 1 ? 'Ôn ngày mai' : `Ôn sau ${d} ngày`
  }
  return (
    <Panel title="Sổ từ" onClose={onClose} className="panel-book">
      {mine.length === 0 && <p className="empty">Từ bạn học trong mỗi số báo sẽ được ghi vào đây, kèm ngày ôn.</p>}
      <ul className="words">
        {mine.map((w) => (
          <li key={w.id}>
            <button type="button" className="icon-btn" onClick={() => speak([`w_${w.id}`])} aria-label={`Nghe ${w.term}`}><Icon name="play" fill /></button>
            <div><b lang={course.tag}><Spoken id={`w_${w.id}`} text={w.term} /></b> <span className="ipa">{w.say}</span><p>{w.vi}</p><small>{w.tip}</small></div>
            <div className="word-state"><span className="steps" role="img" aria-label={`Đã ôn đúng ${deck[w.id]!.stage} trên 3 lần`}>{[0, 1, 2].map((i) => <i key={i} className={i < deck[w.id]!.stage ? 'on' : ''} />)}</span><small>{when(w.id)}</small></div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
