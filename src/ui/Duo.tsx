import { type ReactNode, useRef } from 'react'
import { course } from '../content/course'
import type { CharacterId, Mood } from '../content/types'
import { fx } from '../engine/audio'
import { useEnter } from '../motion/core'
import { below, useLoud } from '../motion/props'
import { Ink, Portrait, useWide } from './Ink'

/**
 * Căn phòng phía sau. Màn hẹp để gần đen cho dễ đọc; màn rộng còn chỗ trống nên để thấy rõ phòng.
 * `someone`: có người đứng bên trái, nên máy ảnh lia sang phải để đồng hồ tường không mọc thành vầng sáng sau đầu họ.
 */
export function Backdrop({ src = 'scene_newsroom', someone }: { src?: string; someone?: boolean }) {
  const bright = useWide(), pan = bright && someone
  return <div className="backdrop" aria-hidden="true"><Ink src={src} alt="" night={bright ? 0.62 : 1} focus={pan ? [0.9, 0.7] : [0.5, bright ? 0.7 : 0.5]} zoom={pan ? 1.4 : 1} fade={bright ? [2, 3, 2, 3] : [0.25, 1.15, 2, 3]} /></div>
}

/**
 * Màn rộng chia hai: người hoặc vật ở một bên, việc phải làm ở bên kia. Màn hẹp chỉ là một cột như cũ.
 * Lúc vào màn, người bước vào từ mép gần nhất, giấy tờ thì được đẩy từ dưới bàn lên. Màn nào tự diễn thì đặt `still`.
 */
export function Duo({ side, children, always, still }: { side: ReactNode; children: ReactNode; always?: boolean; still?: boolean }) {
  const wide = useWide()
  const from = useRef<HTMLDivElement>(null), work = useRef<HTMLDivElement>(null)
  useEnter(work, (tl, el) => {
    if (still) return
    const s = from.current
    if (s && !s.querySelector('.studio')) {
      if (wide) tl.from(s, { x: () => (s.getBoundingClientRect().left < innerWidth / 3 ? -1 : 1) * innerWidth * 0.55, duration: 0.85 }, 0)
      else tl.from(s.firstElementChild, { yPercent: 106, duration: 0.6 }, 0.34) // đứng dậy từ sau tờ giấy, khi tờ giấy đã nằm yên
    }
    const kids = [...el.children].filter((k) => !k.matches('.pins, .actions, .dock, .on-dark'))
    kids.forEach((k, i) => { tl.from(k, { y: () => innerHeight * 0.85, rotation: i % 2 ? 5 : -4, duration: 0.7, clearProps: 'transform' }, 0.12 + i * 0.1) })
    // Chữ viết thẳng lên bóng tối thì không bay được như giấy: nó hiện ra từ trái sang như có người đang kẻ.
    tl.from(el.querySelectorAll(':scope > .on-dark'), { clipPath: 'inset(-10% 100% -10% 0)', duration: 0.55, ease: 'power2.inOut', clearProps: 'clipPath' }, 0.1)
    tl.from(el.querySelectorAll('.actions, .dock'), { y: below, duration: 0.55, clearProps: 'transform' }, 0.4)
  })
  return <>{(wide || always) && <div ref={from} className="duo-side">{side}</div>}<div ref={work} className="duo-work">{children}</div></>
}

export function Standing({ who, mood, otherPose, talking }: { who: CharacterId; mood: Mood; otherPose?: boolean; talking?: boolean }) {
  return <Portrait who={who} mood={mood} otherPose={otherPose} talking={talking} className="standing" />
}

/** Phòng thu: đèn chớp vài nhịp rồi mới sáng hẳn; micro và vòng sóng rung theo tiếng đang phát hoặc giọng người chơi. */
export function Studio() {
  const root = useRef<HTMLDivElement>(null), rings = useRef<HTMLDivElement>(null)
  useEnter(root, (tl) => {
    tl.from('.studio-mic', { y: () => -innerHeight * 0.8, rotation: -9, duration: 0.8 })
      .fromTo('.studio-mic', { rotation: 0 }, { rotation: 5, duration: 1.5, ease: 'sway', immediateRender: false }, 0.6)
      .set('.onair-lamp', { '--lit': 0 }, 0)
      .add(() => fx('tick'), 0.7)
    ;[1, 0, 1, 0.2, 0, 1].forEach((v, i) => { tl.set('.onair-lamp', { '--lit': v }, 0.7 + [0, 0.05, 0.16, 0.2, 0.27, 0.4][i]!) })
  })
  useLoud(rings, true, (el, v) => {
    const mic = el.parentElement!.querySelector<HTMLElement>('.mic-body')!
    mic.style.transform = v ? `translateY(${(-v * 6).toFixed(1)}px) scale(${(1 + v * 0.03).toFixed(4)})` : ''
    ;[...el.children].forEach((c, i) => { const k = Math.max(0, v * 1.25 - i * 0.24); (c as HTMLElement).style.transform = `scale(${(0.72 + i * 0.3 + k * 0.34).toFixed(3)})`; (c as HTMLElement).style.opacity = k > 0.02 ? '1' : '0' })
  })
  return (
    <div className="studio" ref={root}>
      <div className="mic-rings" ref={rings} aria-hidden="true"><i /><i /><i /></div>
      <div className="mic-body"><Ink src="prop_mic" alt={course.world.air.stage} className="studio-mic" fit="contain" focus={[0.5, 1]} /></div>
      <span className="onair-lamp" lang={course.tag} aria-hidden="true">{course.world.air.lamp}</span>
    </div>
  )
}
