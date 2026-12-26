import { useRef, useState } from 'react'
import { CASE_DAY, LAST_ISSUE, course } from '../content/course'
import { fx } from '../engine/audio'
import { isKnown, mailbag } from '../engine/srs'
import { issueIsOpen, useGame } from '../engine/store'
import { Button, Icon, Readers } from '../ui/bits'
import { Ink, Portrait, useWide } from '../ui/Ink'
import { appear, useEnter } from '../motion/core'
import { below, useParallax } from '../motion/props'
import { travel } from '../motion/wipe'
import { Board } from './Board'
import { Notebook } from './Notebook'
import { SettingsPanel } from './Settings'

type Panel = 'board' | 'book' | 'settings' | null

export function Desk() {
  const g = useGame()
  const [panel, setPanel] = useState<Panel>(null)
  const today = g.today()
  const wide = useWide()
  const over = g.caseSolved !== null
  const caseDay = g.day === CASE_DAY && !over
  const world = course.world
  const data = course.issues[g.day - 1]
  const open = issueIsOpen(g, today)
  const letters = g.mailDoneOn === today ? 0 : g.mail.length > 0 ? g.mail.length - g.cursor : mailbag(g.deck, today, { lastPlayed: g.lastPlayed, caseDay: g.day >= CASE_DAY }).length
  const canWrite = open && !over && letters === 0
  const known = course.words.filter((w) => isKnown(g.deck[w.id])).length
  const clues = Object.keys(g.history).length * 2

  const brief = over
    ? `${course.paper.caseName} đã khép lại. Hộp thư vẫn mở mỗi khi có từ đến hạn ôn.`
    : caseDay ? `Đêm nay không có tin mới. Chỉ có một bài duy nhất: toàn bộ sự thật. Đọc hồ sơ, ${world.caseBrief} rồi viết bài điều tra.`
      : !open ? 'Báo đã lên xe. Về ngủ đi, tối mai tòa soạn mở cửa lại.' : data!.brief

  const root = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null), boss = useRef<HTMLDivElement>(null)
  useParallax(room, -16)
  useParallax(boss, 12)
  // Việc của đêm nay lên bàn trước, vì đó là thứ cần bấm. Harriet vào sau: màn hẹp thì đứng dậy từ sau tờ phiếu, màn rộng thì bước ra từ bên trái.
  useEnter(root, (tl) => {
    tl.from('.assignment', { y: below, rotation: 9, duration: 0.6 }, 0)
      .from('.desk-low > .btn', { y: below, duration: 0.55 }, 0.08)
      .from('.desk-top > *', { y: -90, duration: 0.5, stagger: 0.07 }, 0.12)
      .from('.boss-face', wide ? { x: () => -innerWidth * 0.6, duration: 0.8 } : { yPercent: 104, duration: 0.6 }, wide ? 0.16 : 0.32)
      .from('.objects button', { y: below, rotation: (i: number) => (i % 2 ? 8 : -8), duration: 0.5, stagger: 0.07 }, 0.48)
      .from('.chapter', { y: below, duration: 0.45 }, 0.62)
    appear(tl, '.bubble', { scale: 0.3, transformOrigin: '0% 80%', duration: 0.5, ease: 'back.out(1.9)' }, 0.68)
    appear(tl, '.as-no b', { scale: 1.35, duration: 0.15, ease: 'slam' }, 0.62)
    tl.from('.todo li', { clipPath: 'inset(0 100% 0 0)', duration: 0.45, ease: 'power2.inOut', stagger: 0.12, clearProps: 'clipPath' }, 0.55)
  }, [g.day, g.dayOffset])

  const openPanel = (p: Panel) => { fx('paper'); setPanel(p) }
  const main = letters > 0
    ? <Button kind="red" onClick={() => { fx('paper'); travel(() => g.openMail()) }}>Mở {letters} thư độc giả</Button>
    : canWrite ? <Button kind="red" onClick={() => { fx('paper'); travel(() => (g.work ? g.setPhase(g.work) : g.startWork())) }}>{g.work ? 'Viết tiếp' : caseDay ? 'Mở hồ sơ phá án' : `Bắt tay viết số ${g.day}`}</Button>
      : <Button kind="red" onClick={() => { fx('ding'); travel(() => g.skipToTomorrow(), 'night') }}>Chơi thử: sang ngày mai luôn</Button>

  return (
    <div className="screen screen-desk" ref={root}>
      <div className="desk-scene" ref={room}><Ink src="scene_newsroom" alt="Tòa soạn ban đêm nhìn ra bến cảng" focus={[0.5, 0.35]} fade={wide ? [0.5, 1.15, 0.45, 1.1] : [0.42, 0.98, 2, 3]} /></div>
      <div className="desk-top">
        <Readers />
        <button type="button" className="icon-btn" onClick={() => openPanel('settings')} aria-label="Cài đặt"><Icon name="gear" /></button>
      </div>
      <div className="boss" ref={boss}>
        <Portrait who="harriet" mood={over ? 'up' : !open ? 'up' : g.day === 5 ? 'down' : 'neutral'} className="boss-face" />
        <div className="bubble"><b>{world.cast.harriet.name}</b><p>{brief}</p></div>
      </div>

      <div className="desk-low">
        <div className="assignment sheet">
          <div className="as-no"><small>Số</small><b>{over ? '✓' : g.day}</b></div>
          <div className="as-body">
            <h1>{over ? 'Đã phá án' : caseDay ? 'Hồ sơ phá án' : !open ? 'Hẹn tối mai' : data!.rank}</h1>
            <p>{over ? `Nhớ được ${known} trên ${course.words.length} từ` : caseDay ? `Thứ Ba, 30/3${world.year}` : `${data!.weekday}, ${24 + g.day}/3${world.year}`}</p>
            <ol className="todo">
              {(g.day > 1 || letters > 0) && <li className={letters === 0 ? 'done' : 'now'}>{letters > 0 ? `Trả lời ${letters} thư độc giả` : 'Hộp thư đã trống'}</li>}
              {!over && <li className={open && letters === 0 ? 'now' : ''}>{!open ? `Số ${g.day} mở vào ngày mai` : caseDay ? 'Đọc, nghe, viết và kết luận' : `Viết năm tin, chốt tiêu đề, ${world.air.title.toLowerCase()}`}</li>}
            </ol>
          </div>
        </div>
        {main}
        <nav className="objects" aria-label="Đồ trên bàn">
          <button type="button" onClick={() => openPanel('board')}><Icon name="pin" /><span>Manh mối</span><small>{clues}</small></button>
          <button type="button" onClick={() => openPanel('book')}><Icon name="book" /><span>Sổ từ</span><small>{Object.keys(g.deck).length}</small></button>
          {g.caseSolved !== null && <button type="button" onClick={() => travel(() => g.setPhase('ending'))}><Icon name="readers" /><span>Bài điều tra</span></button>}
        </nav>
        <p className="chapter">Chương 1: Cây cầu ba tuần. Đã in {Math.min(g.day - 1, LAST_ISSUE)} trên {CASE_DAY} số.</p>
      </div>
      {panel === 'board' && <Board onClose={() => setPanel(null)} />}
      {panel === 'book' && <Notebook onClose={() => setPanel(null)} />}
      {panel === 'settings' && <SettingsPanel onClose={() => setPanel(null)} />}
    </div>
  )
}
