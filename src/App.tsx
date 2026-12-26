import { useEffect, useState } from 'react'
import { Backdrop } from './ui/Duo'
import { stopVoice } from './engine/audio'
import { type Phase, useGame, useLang } from './engine/store'
import { Case } from './screens/Case'
import { Desk } from './screens/Desk'
import { Ending } from './screens/Ending'
import { Headline } from './screens/Headline'
import { Lead } from './screens/Lead'
import { Mail } from './screens/Mail'
import { OnAir } from './screens/OnAir'
import { Press } from './screens/Press'
import { Stories } from './screens/Stories'
import { Title } from './screens/Title'
import { Pronounce } from './ui/Say'

const SCREENS: Record<Phase, () => React.ReactNode> = { desk: Desk, mail: Mail, stories: Stories, headline: Headline, air: OnAir, lead: Lead, press: Press, case: Case, ending: Ending }

/** Mỗi việc có một căn phòng riêng: xếp chữ tiêu đề ở phòng xếp chữ, đọc tin ở phòng thu. */
const ROOMS: Partial<Record<Phase, string>> = { headline: 'scene_composing', air: 'scene_studio' }

export function App() {
  const [inside, setInside] = useState(false)
  const lang = useLang((s) => s.lang)
  // Đổi thứ tiếng thì dựng lại căn phòng từ đầu, vì mọi chữ trong đó đều đổi.
  return inside ? <Room key={lang} /> : <Title onEnter={() => setInside(true)} />
}

function Room() {
  const phase = useGame((s) => s.phase)
  const caseStep = useGame((s) => (s.phase === 'case' ? s.caseProgress.step : null))
  useEffect(() => { stopVoice(); scrollTo(0, 0) }, [phase])
  const Screen = SCREENS[phase]
  return <main className={`stage stage-${phase}`} key={phase}>{phase !== 'desk' && phase !== 'press' && <Backdrop src={caseStep === 'air' ? 'scene_studio' : ROOMS[phase]} someone={phase === 'lead' || phase === 'ending' || caseStep === 'score'} />}<Screen /><Pronounce key={phase} /></main>
}
