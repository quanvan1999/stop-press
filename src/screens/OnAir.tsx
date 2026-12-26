import { useState } from 'react'
import { course, issue, word } from '../content/course'
import { fx, speak, stopVoice } from '../engine/audio'
import { useGame } from '../engine/store'
import { Button, Folio, Icon } from '../ui/bits'
import { Duo, Studio } from '../ui/Duo'
import { T } from '../ui/Say'
import { Spoken } from '../motion/voice'
import { travel } from '../motion/wipe'
import { Recorder, SelfCheck } from '../ui/Recorder'

export function OnAir() {
  const day = useGame((s) => s.day)
  const setPhase = useGame((s) => s.setPhase)
  const air = issue(day).onAir
  const answer = air.mode === 'answer'
  const [ready, setReady] = useState(false)
  const next = () => { stopVoice(); fx('paper'); travel(() => setPhase('lead')) }
  return (
    <div className="screen narrow duo duo-flip screen-air">
      <Folio title={course.world.air.title} onBack={() => travel(() => setPhase('desk'), 'back')} />
      <Duo always side={<Studio />}>
      <div className="sheet pad">
        <p className="kicker">{answer ? 'Trả lời câu hỏi, dùng cụm từ gợi ý' : 'Nghe mẫu, rồi đọc theo'}</p>
        <p className="say" lang={course.tag}>{answer ? <Spoken id={air.question!.audio} text={air.question!.text} /> : <Spoken id={air.model.audio} text={air.model.text} />}</p>
        {answer && <p className="use">Dùng: <b lang={course.tag}><T text={word(air.useWord).term} /></b></p>}
        <div className="row">
          <button type="button" className="chip" onClick={() => speak([answer ? air.question!.audio : air.model.audio])}><Icon name="play" size={18} fill />{answer ? 'Nghe câu hỏi' : 'Nghe mẫu'}</button>
          {!answer && <button type="button" className="chip" onClick={() => speak([air.model.audio], { rate: 0.75 })}><Icon name="slow" size={18} />Nghe chậm</button>}
          {answer && ready && <button type="button" className="chip" onClick={() => speak([air.model.audio])}><Icon name="play" size={18} fill />So với mẫu</button>}
        </div>
        {answer && ready && <p className="model" lang={course.tag}><Spoken id={air.model.audio} text={air.model.text} /></p>}
      </div>
      <Recorder key={day} maxSeconds={20} onReady={() => setReady(true)} />
      {ready && <SelfCheck items={[`Có dùng “${word(air.useWord).term}”`, 'Không ngắt quãng nhiều', 'Người nghe hiểu ý chính']} />}
      <footer className="actions"><Button kind={ready ? 'red' : 'plain'} onClick={next}>{ready ? course.world.air.done : 'Bỏ qua phần nói'}</Button></footer>
      </Duo>
    </div>
  )
}
