import { useState } from 'react'
import { course, issue } from '../content/course'
import { fx } from '../engine/audio'
import { useGame } from '../engine/store'
import { Button, Folio } from '../ui/bits'
import { Duo, Standing } from '../ui/Duo'
import { Portrait, useWide } from '../ui/Ink'
import { travel } from '../motion/wipe'

export function Lead() {
  const day = useGame((s) => s.day)
  const { chooseLead, setPhase } = useGame.getState()
  const data = issue(day)
  const wide = useWide()
  const mood = day >= 4 ? 'down' : day % 2 ? 'up' : 'neutral'
  const [pick, setPick] = useState<'a' | 'b' | null>(null)
  return (
    <div className="screen narrow duo screen-lead">
      <Folio title="Hướng điều tra" onBack={() => travel(() => setPhase('desk'), 'back')} />
      <Duo side={<Standing who="theo" mood={mood} />}>
      <div className="boss boss-theo">
        {!wide && <Portrait who="theo" mood={mood} className="boss-face" />}
        <div className="bubble"><b>{course.world.cast.theo.name}</b><p>{data.leadPrompt} Chỉ kịp đi một nơi trước giờ in thôi.</p></div>
      </div>
      <div className={`leads ${pick ? 'chosen' : ''}`} role="radiogroup" aria-label={data.leadPrompt}>
        {data.leads.map((l) => (
          <button key={l.id} type="button" role="radio" aria-checked={pick === l.id} className={`lead sheet ${pick === l.id ? 'picked' : ''}`} onClick={() => { fx('place'); setPick(l.id) }}>
            <svg className="tick" viewBox="0 0 48 40" aria-hidden="true"><path pathLength="1" d="M4 22 17 35 45 4" /></svg><b>{l.title}</b><span>{l.tease}</span>
          </button>
        ))}
      </div>
      <footer className="actions"><Button kind="red" disabled={!pick} onClick={() => { if (!pick) return; fx('paper'); travel(() => { chooseLead(pick); setPhase('press') }, 'down') }}>{course.world.print}</Button></footer>
      </Duo>
    </div>
  )
}
