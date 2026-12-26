import { type MouseEvent, useEffect, useId, useRef, useState } from 'react'
import type { CallData, ChartData, Evidence as Ev, NoteData, PhotoData, Speaker } from '../content/types'
import { course } from '../content/course'
import { fx, speak, stopVoice } from '../engine/audio'
import { useGame } from '../engine/store'
import { appear, gsap, useEnter, useGSAP } from '../motion/core'
import { shake, useLoud } from '../motion/props'
import { Spoken, Wave } from '../motion/voice'
import { Icon } from './bits'
import { T } from './Say'
import { Ink, Portrait, calm } from './Ink'

export function Chart({ data }: { data: ChartData }) {
  const max = Math.max(...data.bars.map((b) => b.value))
  const long = data.bars.length > 2
  const root = useRef<HTMLElement>(null)
  // Cột mực mọc lên từng cột; số chỉ đóng xuống khi cột đã chạm đỉnh.
  useEnter(root, (tl) => {
    data.bars.forEach((_, i) => {
      const bar = root.current!.querySelectorAll('.bar-ink')[i]!, at = 0.45 + i * 0.2
      tl.from(bar, { clipPath: 'inset(100% -40px 0 -40px)', duration: 0.5, ease: 'power3.out' }, at)
      appear(tl, bar.querySelector('b'), { scale: 1.9, duration: 0.16, ease: 'slam' }, at + 0.34)
    })
  })
  return (
    <figure ref={root} className="chart sheet" aria-label={`${data.title}: ${data.bars.map((b) => `${b.label} ${b.display}`).join(', ')}`}>
      <figcaption>{data.title}</figcaption>
      <div className={`bars ${long ? 'bars-3' : ''}`} aria-hidden="true">
        {data.bars.map((b) => (
          <div key={b.label} className="bar">
            <div className="bar-room"><div className={`bar-ink ${b.hot ? 'hot' : ''}`} style={{ height: `${(b.value / max) * 100}%` }}><b>{b.display}</b></div></div>
            <span>{b.label}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}

function Photo({ data, found, onFound }: { data: PhotoData; found: boolean; onFound?: () => void }) {
  const [miss, setMiss] = useState(0)
  const [cross, setCross] = useState<{ x: number; y: number } | null>(null)
  const print = useRef<HTMLDivElement>(null)
  // Tìm thấy: ống kính chụm vào đúng chỗ đó trong lúc bút sáp khoanh tròn, rồi lùi ra.
  useGSAP(() => {
    if (calm() || !data.find) return
    if (found) {
      gsap.fromTo('.grease path', { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.62, ease: 'power2.inOut' })
      gsap.timeline().set('.ink', { transformOrigin: `${data.find.x}% ${data.find.y}%` }).to('.ink', { scale: 1.14, duration: 0.3, ease: 'power2.out' }).to('.ink', { scale: 1, duration: 0.7, ease: 'power2.inOut' }, 0.62)
    }
  }, { scope: print, dependencies: [found] })
  useGSAP(() => { if (cross && !calm()) gsap.timeline().fromTo('.miss path', { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.13, stagger: 0.1, ease: 'none' }).to('.miss path', { drawSVG: '100% 100%', duration: 0.12, stagger: 0.08, ease: 'none' }, 0.95) }, { scope: print, dependencies: [cross], revertOnUpdate: true })
  const look = (e: MouseEvent<HTMLButtonElement>) => {
    if (!data.find || found) return
    const r = e.currentTarget.getBoundingClientRect()
    // Bấm bằng bàn phím không có tọa độ, coi như đã tìm thấy để không ai bị kẹt.
    if (e.detail === 0) return onFound?.()
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100
    if (Math.hypot(x - data.find.x, (y - data.find.y) * (r.height / r.width)) <= data.find.r) { fx('right'); onFound?.() } else { fx('tick'); setMiss(miss + 1); setCross({ x, y }); shake(e.currentTarget.closest('.photo'), 5) }
  }
  const ring = data.find && (found || miss >= 3)
  return (
    <figure className="photo">
      <div className="photo-print" ref={print}>
        <Ink src={data.src} alt={data.alt} reveal />
        {data.find && <button type="button" className="photo-hit" onClick={look} aria-label={data.find.prompt} disabled={found} />}
        {ring && <svg className={`grease ${found ? '' : 'hinting'}`} viewBox="0 0 100 100" style={{ left: `${data.find!.x}%`, top: `${data.find!.y}%`, width: `${data.find!.r * 2.2}%` }} aria-hidden="true"><path d="M52 7C24 5 5 26 8 52s24 43 48 40 40-26 36-50S70 9 44 12" /></svg>}
        {cross && !found && <svg className="grease miss" viewBox="0 0 100 100" style={{ left: `${cross.x}%`, top: `${cross.y}%`, width: '9%' }} aria-hidden="true"><path d="M14 12 88 90" /><path d="M86 14 12 88" /></svg>}
      </div>
      <figcaption>{data.caption}{data.find && <b aria-live="polite">{found ? data.find.found : miss >= 1 && miss < 3 ? 'Chưa phải. Tìm thứ gì màu đỏ.' : data.find.prompt}</b>}</figcaption>
    </figure>
  )
}

export function Note({ data }: { data: NoteData }) {
  const root = useRef<HTMLDivElement>(null)
  // Chữ viết tay hiện theo nét bút từ trái sang; chữ đánh máy hiện từng dòng dứt khoát; bảng thông báo thì in sẵn.
  useEnter(root, (tl, el) => {
    if (data.style === 'notice') return
    const hand = data.style === 'hand'
    tl.fromTo(el.children, { clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% -4% -10% 0)', duration: hand ? 0.6 : 0.34, ease: hand ? 'power1.inOut' : 'steps(18)', stagger: hand ? 0.42 : 0.3, clearProps: 'clipPath' }, 0.45)
  })
  return (
    <div ref={root} className={`note note-${data.style} sheet`} lang={course.tag}>
      {data.title && <strong><T text={data.title} /></strong>}
      {data.lines.map((l) => <p key={l}><T text={l} /></p>)}
      {data.sign && <em><T text={data.sign} /></em>}
    </div>
  )
}

/** Máy điện thoại: reo thì rung cả máy, đang nói thì ống nghe nhấc lên và rung theo giọng, nói xong thì gác xuống. */
function Phone({ live, ringing }: { live: boolean; ringing?: boolean }) {
  const ear = useRef<HTMLDivElement>(null)
  useLoud(ear, live, (el, v) => { el.style.transform = v ? `rotate(${(v * Math.sin(performance.now() / 45) * 2.4 - v * 3).toFixed(2)}deg)` : '' })
  return (
    <div className={`phone ${ringing ? 'rings' : ''} ${live ? 'off-hook' : ''}`} role="img" aria-label={course.world.call.alt}>
      <Ink src="prop_phone_base" alt="" fit="contain" focus={[0.5, 1]} pitch={2.3} />
      <div className="handset"><div ref={ear}><Ink src="prop_phone_handset" alt="" fit="contain" focus={[0.5, 1]} pitch={2.3} /></div></div>
      {ringing && <svg className="ring-lines" viewBox="0 0 60 60" aria-hidden="true"><path d="M8 40-2 47M6 24H-6M10 8 1 0M52 40l10 7M54 24h12M50 8l9-8" /></svg>}
    </div>
  )
}

/** Chuông đồng treo trước cửa: có khách thì cả quả chuông đung đưa, khách nói thì tua đỏ lay theo giọng. Vẽ bằng nét và chấm để từng bộ phận tự chuyển động. */
function Bell({ live, ringing }: { live: boolean; ringing?: boolean }) {
  const tail = useRef<SVGGElement>(null), dots = useId()
  useLoud(tail, live, (el, v) => { el.style.transform = v ? `rotate(${(Math.sin(performance.now() / 95) * v * 13).toFixed(2)}deg)` : '' })
  return (
    <div className={`bell ${ringing ? 'rings' : ''}`} role="img" aria-label={course.world.call.alt}>
      <svg viewBox="0 0 120 128" aria-hidden="true">
        <defs><pattern id={dots} width="4.200" height="4.200" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="2.100" cy="2.100" r="1.250" /></pattern></defs>
        <path className="beam" d="M14 5h92l-6 9H20z" />
        <g className="swing">
          <path className="cord" d="M60 12v15" />
          <g ref={tail} className="tail"><path className="cord" d="M60 72v24" /><path className="tassel" d="M55 94h10l4 27-4-3-3 5-2-5-3 5-2-5-5 3z" /></g>
          <path className="hook" d="M50 34c0-13 20-13 20 0" />
          <path className="body" d="M42 35c5-5 31-5 36 0 4 14 4 29 11 46-9 4-13-1-19 2-5 3-15 3-20 0-6-3-10 2-19-2 7-17 7-32 11-46z" />
          <path className="shade" fill={`url(#${dots})`} d="M66 33c5 0 9 1 12 2 4 14 4 29 11 46-9 4-13-1-19 2 1-16 0-34-4-50z" />
          <path className="line" d="M39 48c12 5 30 5 42 0M36 63c14 5 34 5 48 0" />
          {[[48, 57], [60, 59], [72, 57]].map(([x, y]) => <circle key={x} className="stud" cx={x} cy={y} r="2.600" />)}
        </g>
        {ringing && <path className="bell-waves" d="M17 48q-8 15-2 31M7 42Q-5 64 4 88M103 48q8 15 2 31M113 42q12 22 3 46" />}
      </svg>
    </div>
  )
}

export function CallerCard({ speaker, live, ringing }: { speaker: Speaker; live: boolean; ringing?: boolean }) {
  const caller = course.world.call.prop === 'bell' ? <Bell live={live} ringing={ringing} /> : <Phone live={live} ringing={ringing} />
  return (
    <div className={`caller ${live ? 'live' : ''}`}>
      {/* Người lạ thì chỉ thấy cái máy điện thoại hoặc cái chuông cửa. */}
      <div className="caller-face">{speaker.portrait ? <Portrait who={speaker.portrait} mood={speaker.mood} close talking={live} /> : caller}</div>
      <div className="caller-id"><b>{speaker.name}</b><span>{speaker.role}</span></div>
      {speaker.portrait && caller}
    </div>
  )
}

export interface CallState { showText: boolean; slowKey: boolean; maxListens?: number }
function Call({ data, state }: { data: CallData; state: CallState }) {
  const readCalls = useGame((s) => s.settings.readCalls)
  const [line, setLine] = useState<number | null>(null)
  const [heard, setHeard] = useState(0)
  const [answered, setAnswered] = useState(false)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; fx(course.world.call.ring); return () => { alive.current = false; stopVoice() } }, [])
  const left = state.maxListens === undefined ? Infinity : state.maxListens - heard
  const play = async () => {
    if (line !== null) return stopVoice()
    fx(answered ? 'tick' : 'pickup')
    setAnswered(true); setHeard(heard + 1); setLine(0)
    await speak(data.lines.map((l) => l.audio), { onLine: (i) => alive.current && setLine(i) })
    if (alive.current) setLine(null)
  }
  const slow = async () => {
    setLine(data.keyLine)
    await speak([data.lines[data.keyLine]!.audio], { rate: 0.75 })
    if (alive.current) setLine(null)
  }
  const visible = state.showText || readCalls
  return (
    <div className="call sheet">
      <CallerCard speaker={data.speaker} live={line !== null} ringing={!answered && line === null} />
      <div className="call-lines" lang={course.tag}>
        {data.lines.map((l, i) => {
          const show = visible || (state.slowKey && i === data.keyLine)
          return <p key={l.audio} className={`${line === i ? 'now' : ''} ${show ? '' : 'masked'} ${state.slowKey && i === data.keyLine ? 'keyline' : ''}`}>{show ? <Spoken id={l.audio} text={l.text} /> : <Wave id={l.audio} />}</p>
        })}
      </div>
      <div className="call-ctl">
        {state.slowKey
          ? <button type="button" className="chip chip-red" onClick={slow} disabled={line !== null}><Icon name="slow" size={18} />Nghe chậm câu này</button>
          : <button type="button" className={`chip ${answered ? '' : 'chip-red ringing'}`} onClick={play} disabled={line === null && left <= 0}><span key={line !== null ? 'stop' : answered ? 'again' : 'pick'} className="turned"><Icon name={line !== null ? 'stop' : 'play'} size={18} fill />{line !== null ? 'Dừng' : !answered ? course.world.call.answer : left <= 0 ? 'Hết lượt nghe' : 'Nghe lại'}{state.maxListens !== undefined && line === null && left > 0 && <small>còn {left} lần</small>}</span></button>}
        {!visible && <button type="button" className="chip chip-quiet" onClick={() => useGame.getState().setSetting('readCalls', true)}>Không tiện nghe</button>}
        {readCalls && !state.showText && <button type="button" className="chip chip-quiet" onClick={() => useGame.getState().setSetting('readCalls', false)}>Ẩn lời thoại</button>}
      </div>
    </div>
  )
}

export function Evidence({ data, found, onFound, call }: { data: Ev; found: boolean; onFound: () => void; call: CallState }) {
  switch (data.type) {
    case 'chart': return <Chart data={data} />
    case 'photo': return <Photo data={data} found={found} onFound={onFound} />
    case 'note': return <Note data={data} />
    case 'call': return <Call data={data} state={call} />
  }
}
