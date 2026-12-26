import { useEffect, useRef, useState } from 'react'
import { course } from '../content/course'
import { fx, speak, stopVoice } from '../engine/audio'
import { useGame } from '../engine/store'
import { Button, Folio, Icon } from '../ui/bits'
import { Duo, Standing } from '../ui/Duo'
import { Portrait, useWide } from '../ui/Ink'
import { Spoken } from '../motion/voice'
import { travel } from '../motion/wipe'
import { FinalFront } from './Case'

export function Ending() {
  const ENDING = course.file.ending
  const { caseSolved, setPhase, setCase, caseProgress } = useGame()
  const [step, setStep] = useState<'after' | 'secret'>('after')
  const [line, setLine] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const alive = useRef(true)
  const wide = useWide()
  const mood = line >= 3 ? 'up' : line >= 1 ? 'down' : 'neutral'
  useEffect(() => { alive.current = true; return () => { alive.current = false; stopVoice() } }, [])
  const play = async () => {
    setPlaying(true)
    await speak(ENDING.secret.audio, { onLine: (i) => alive.current && setLine((l) => Math.max(l, i)), pause: 650 })
    if (alive.current) { setLine(ENDING.secret.lines.length - 1); setPlaying(false) }
  }
  if (step === 'after') return (
    <div className="screen narrow duo screen-ending">
      <Folio title="Sáng hôm sau" onBack={() => travel(() => setPhase('desk'), 'back')} />
      <Duo side={<Standing who={caseSolved ? 'nadia' : 'theo'} mood={caseSolved ? 'up' : 'down'} />}>
      <div className="ending-front"><FinalFront /></div>
      <div className="sheet pad">{caseSolved ? ENDING.complete.map((t) => <p key={t}>{t}</p>) : <p>{ENDING.incomplete}</p>}</div>
      <footer className="actions">{caseSolved
        ? <Button kind="red" onClick={() => { fx('paper'); travel(() => { setStep('secret'); void play() }, 'down') }}>Mở ngăn kéo cuối cùng</Button>
        : <><Button onClick={() => travel(() => setPhase('desk'), 'back')}>Về bàn làm việc</Button><Button kind="red" onClick={() => travel(() => { const bad = Object.entries(caseProgress.marks).find(([, ok]) => !ok)?.[0]; setCase({ round: caseProgress.round + 1, step: bad?.[0] === 'r' ? 'reading' : bad?.[0] === 'i' ? 'interview' : 'gaps' }); setPhase('case') })}>Bổ sung hồ sơ</Button></>}</footer>
      </Duo>
    </div>
  )
  return (
    <div className="screen narrow duo screen-secret">
      <Duo side={<Standing who="harriet" mood={mood} talking={playing} />}>
      {!wide && <div className="secret-face"><Portrait who="harriet" mood={mood} talking={playing} /></div>}
      <div className="secret-lines" lang={course.tag} aria-live="polite">{ENDING.secret.lines.slice(0, line + 1).map((t, i) => <p key={t} className={i === line ? 'now' : ''}><Spoken id={ENDING.secret.audio[i]!} text={t} /></p>)}</div>
      {line >= ENDING.secret.lines.length - 1 && !playing && <div className="sheet pad secret-vi"><p>{ENDING.secret.vi}</p><p className="to-be">Hết chương 1</p></div>}
      <footer className="actions"><Button onClick={() => (playing ? stopVoice() : void play())}><Icon name={playing ? 'stop' : 'play'} size={18} fill />{playing ? 'Dừng' : 'Nghe lại'}</Button><Button kind="red" onClick={() => travel(() => setPhase('desk'), 'night')}>Về bàn làm việc</Button></footer>
      </Duo>
    </div>
  )
}
