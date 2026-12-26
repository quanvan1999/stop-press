import { useEffect, useMemo, useRef, useState } from 'react'
import { PASS_RATIO, course, word } from '../content/course'
import type { CaseFile, CharacterId, Mood, TFNG } from '../content/types'
import { fx, speak, stopVoice } from '../engine/audio'
import { accepts, countSentences, proofread } from '../engine/grade'
import { type CaseStep, useGame } from '../engine/store'
import { Button, Folio, Icon } from '../ui/bits'
import { Duo, Standing, Studio } from '../ui/Duo'
import { Chart } from '../ui/Evidence'
import { Gap } from '../ui/Copy'
import { Masthead } from '../ui/FrontPage'
import { Ink, Portrait } from '../ui/Ink'
import { Recorder, SelfCheck } from '../ui/Recorder'
import { T } from '../ui/Say'
import { appear, calm, gsap, useEnter } from '../motion/core'
import { below, jolt, shake, sweep, useLoud } from '../motion/props'
import { Spoken } from '../motion/voice'
import { travel } from '../motion/wipe'
import { PressRun, throwPaper } from './Press'

const STEPS: CaseStep[] = ['reading', 'interview', 'gaps', 'score', 'verdict', 'writing', 'air', 'press']
const TITLES: Record<Exclude<CaseStep, 'interview'>, string> = { reading: 'Đọc hồ sơ', gaps: 'Báo cáo bị xé', score: 'Kiểm hồ sơ', verdict: 'Kết luận', writing: 'Bài điều tra', air: 'Bản tin sáng', press: 'Số đặc biệt' }
const keysOf = (f: CaseFile) => [...f.reading.items.map((_, i) => `r${i}`), ...f.interview.items.map((_, i) => `i${i}`), ...f.gaps.map((_, i) => `g${i}`)]

interface SectionProps { todo: number[]; variant: 0 | 1; onDone: (marks: Record<number, boolean>) => void }

/** Chấm từng câu một, mỗi câu một nhịp, để mắt kịp theo và từng tờ giấy chỉ dài ra khi tới lượt nó. */
function useGrading(total: number) {
  const [graded, setGraded] = useState(0)
  const run = useRef<gsap.core.Timeline | null>(null)
  useEffect(() => () => { run.current?.kill() }, [])
  const start = () => {
    if (calm()) return setGraded(total)
    run.current = gsap.timeline()
    for (let k = 1; k <= total; k++) run.current.add(() => { setGraded(k); fx('stamp', 0.95 + k * 0.05) }, (k - 1) * 0.32)
  }
  return { graded, start, done: graded >= total }
}

function Verdictlet({ ok, why, answer }: { ok: boolean; why: string; answer?: string }) {
  return <div className="why-room"><p className={`why ${ok ? 'ok' : 'no'}`}><Icon name={ok ? 'check' : 'close'} size={18} /><span>{!ok && answer && <b lang={course.tag}>{answer}. </b>}{why}</span></p></div>
}

function Reading({ todo, variant, onDone }: SectionProps) {
  const READING = course.file.reading
  const [picks, setPicks] = useState<Record<number, TFNG>>({})
  const [checked, setChecked] = useState(false)
  const { graded, start, done } = useGrading(todo.length)
  const item = (i: number) => READING.items[i]![variant]
  return (
    <>
      <article className="sheet pad file" lang={course.tag}><h2><T text={READING.title} /></h2>{READING.paragraphs.map((p) => <p key={p}><T text={p} /></p>)}</article>
      <div className="questions">
        <p className="on-dark lead-in">{course.paper.tfHelp}</p>
        {todo.map((i, k) => { const shown = k < graded; return (
          <div key={i} className="q sheet">
            <p lang={course.tag}><T text={item(i).text} /></p>
            <div className="opts" role="radiogroup" aria-label={item(i).text} lang={course.tag}>{(['True', 'False', 'Not Given'] as TFNG[]).map((t) => <button key={t} type="button" role="radio" aria-checked={picks[i] === t} disabled={checked} className={`opt ${picks[i] === t ? 'picked' : ''} ${shown && item(i).answer === t ? 'answer' : ''}`} onClick={() => { fx('tick'); setPicks({ ...picks, [i]: t }) }}>{course.paper.verdicts[t]}</button>)}</div>
            {shown && <Verdictlet ok={picks[i] === item(i).answer} why={item(i).why} />}
          </div>
        ) })}
      </div>
      <footer className="actions">{checked
        ? <Button kind="red" disabled={!done} onClick={() => onDone(Object.fromEntries(todo.map((i) => [i, picks[i] === item(i).answer])))}>Phần tiếp theo</Button>
        : <Button kind="red" disabled={todo.some((i) => !picks[i])} onClick={() => { setChecked(true); start() }}>Kiểm tra</Button>}</footer>
    </>
  )
}

/** Người đang nói được in lưới mịn và nhún theo giọng; người đang nghe lùi lại thành lưới chấm thô. */
function Face({ who, mood, rolling, talking }: { who: CharacterId; mood?: Mood; rolling: boolean; talking: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useLoud(box, talking, (el, v) => { el.style.transform = v ? `translateY(${(-v * 4).toFixed(2)}px)` : '' })
  return <div ref={box} className={`face ${talking ? 'talk' : ''}`}><Portrait close who={who} mood={mood} talking={talking} pitch={rolling && !talking ? 4.6 : 2.3} /></div>
}

/** Đồng hồ âm lượng của máy ghi âm: kim nhảy theo tiếng trong băng. */
function Meter({ on }: { on: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useLoud(box, on, (el, v) => { el.querySelector<SVGElement>('.needle')!.style.rotate = `${(-46 + Math.min(1, v * 1.15) * 92).toFixed(1)}deg` })
  return (
    <div ref={box} className="meter" aria-hidden="true"><svg viewBox="0 0 96 44">
      <path d="M12 24A44 44 0 0 1 84 24" /><path className="hot" d="M66 12.500A44 44 0 0 1 84 24" />
      {[-46, -28, -10, 8, 26, 44].map((a) => <path key={a} d="M48-1v5" transform={`rotate(${a} 48 42)`} />)}
      <path className="needle" d="M48 40V6" /><circle cx="48" cy="40" r="4" />
    </svg></div>
  )
}

function Interview({ todo, variant, onDone }: SectionProps) {
  const INTERVIEW = course.file.interview
  const [line, setLine] = useState<number | null>(null)
  const [heard, setHeard] = useState(false)
  const [picks, setPicks] = useState<Record<number, string>>({})
  const [checked, setChecked] = useState(false)
  const readCalls = useGame((s) => s.settings.readCalls)
  const show = checked || readCalls
  const { graded, start, done } = useGrading(todo.length)
  const item = (i: number) => INTERVIEW.items[i]![variant]
  const play = async () => {
    if (line !== null) { stopVoice(); setLine(null); return }
    fx('tick'); setLine(0)
    await speak(INTERVIEW.lines.map((l) => l.audio), { onLine: setLine, pause: 420 })
    setLine(null); setHeard(true)
  }
  const who = line === null ? 'hale' : INTERVIEW.lines[line]!.who
  return (
    <>
      <div className="interview sheet">
        <p className="tape-label">{course.file.tape}</p>
        <div className={`faces ${line !== null ? 'rolling' : ''}`}><Face who="theo" rolling={line !== null} talking={line !== null && who === 'theo'} /><Face who="hale" rolling={line !== null} talking={line !== null && who === 'hale'} mood={line !== null && line >= 5 ? 'down' : 'neutral'} /></div>
        {course.world.record.kind === 'scroll' ? <Scroll on={line !== null} done={line === null ? (heard ? 1 : 0) : (line + 1) / INTERVIEW.lines.length} /> : <div className="reel"><Reel on={line !== null} /><div className="tape"><Meter on={line !== null} /><div className="reel-bar"><i style={{ transform: `scaleX(${line === null ? (heard ? 1 : 0) : (line + 1) / INTERVIEW.lines.length})` }} /></div></div><Reel on={line !== null} /></div>}
        <div className="row"><button type="button" className={`chip ${heard || line !== null ? '' : 'chip-red'}`} onClick={play}><Icon name={line !== null ? 'stop' : 'play'} size={18} fill />{line !== null ? 'Dừng' : heard ? 'Nghe lại' : course.world.record.play}</button>
          {!show && <button type="button" className="chip chip-quiet" onClick={() => useGame.getState().setSetting('readCalls', true)}>Không tiện nghe</button>}</div>
        {show && <div className="transcript" lang={course.tag}>{INTERVIEW.lines.map((l, i) => <p key={l.audio} className={line === i ? 'now' : ''}><b>{course.world.cast[l.who].said}</b> <Spoken id={l.audio} text={l.text} /></p>)}</div>}
      </div>
      <div className="questions">
        {todo.map((i, k) => { const shown = k < graded; return (
          <div key={i} className="q sheet"><p>{item(i).q}</p>
            <div className="opts opts-col" role="radiogroup" aria-label={item(i).q} lang={course.tag}>{item(i).options.map((t) => <button key={t} type="button" role="radio" aria-checked={picks[i] === t} disabled={checked} className={`opt ${picks[i] === t ? 'picked' : ''} ${shown && item(i).answer === t ? 'answer' : ''}`} onClick={() => { fx('tick'); setPicks({ ...picks, [i]: t }) }}>{t}</button>)}</div>
            {shown && <Verdictlet ok={picks[i] === item(i).answer} why={item(i).why} />}</div>
        ) })}
      </div>
      <footer className="actions">{checked
        ? <Button kind="red" disabled={!done} onClick={() => { stopVoice(); onDone(Object.fromEntries(todo.map((i) => [i, picks[i] === item(i).answer]))) }}>Phần tiếp theo</Button>
        : <Button kind="red" disabled={todo.some((i) => !picks[i])} onClick={() => { stopVoice(); setLine(null); setChecked(true); start() }}>Kiểm tra</Button>}</footer>
    </>
  )
}

function Gaps({ todo, variant, onDone }: SectionProps) {
  const GAPS = course.file.gaps
  const [text, setText] = useState<Record<number, string>>({})
  const [checked, setChecked] = useState(false)
  const g = (i: number) => GAPS[i]![variant]!
  const ok = (i: number) => accepts(text[i] ?? '', g(i).item.accept)
  const check = () => {
    fx('stamp'); setChecked(true)
    useGame.getState().slipWords(todo.filter((i) => !ok(i)).flatMap((i) => g(i).item.word ?? []))
  }
  return (
    <>
      <div className="sheet pad torn">
        <p className="kicker">Khôi phục từng chỗ bị xé. Chữ cái đầu vẫn còn. {course.paper.typeHelp}</p>
        <ol>{todo.map((i) => { const [a, b] = g(i).text.split('___') as [string, string]; return (
          <li key={i}><p className="copy-text" lang={course.tag}><T text={a} /><Gap answer={g(i).item.accept[0]!} hint={g(i).item.hint} value={text[i] ?? ''} locked={checked} bad={checked && !ok(i)} label={`Chỗ trống ${i + 1}`} onChange={(v) => { fx('key2'); setText({ ...text, [i]: v }) }} /><T text={b} /></p>
            {checked && !ok(i) && <p className="why no"><Icon name="close" size={18} /><span>Bạn viết “{text[i]}”. Từ này sẽ quay lại hộp thư.</span></p>}</li>) })}</ol>
      </div>
      <footer className="actions">{checked
        ? <Button kind="red" onClick={() => onDone(Object.fromEntries(todo.map((i) => [i, ok(i)])))}>Phần tiếp theo</Button>
        : <Button kind="red" disabled={todo.some((i) => !text[i]?.trim())} onClick={check}>Kiểm tra</Button>}</footer>
    </>
  )
}

function Verdict({ onDone }: { onDone: () => void }) {
  const VERDICT = course.file.verdict
  const [picks, setPicks] = useState<Record<number, number>>({})
  const right = VERDICT.every((v, i) => picks[i] !== undefined && v.options[picks[i]!]!.right)
  return (
    <>
      <div className="verdict-photos"><Ink src="photo_ribbon" alt="Lễ khánh thành 3/3" reveal /><Ink src="photo_page7" alt="Trang 7" reveal /></div>
      <div className="questions">{VERDICT.map((v, i) => {
        const p = picks[i]
        return <div key={v.q} className="q sheet"><p>{v.q}</p>
          <div className="opts opts-col" role="radiogroup" aria-label={v.q}>{v.options.map((o, j) => <button key={o.text} type="button" role="radio" aria-checked={p === j} className={`opt ${p === j ? (o.right ? 'answer' : 'picked') : ''}`} onClick={(e) => { fx(o.right ? 'right' : 'hangup'); const q = e.currentTarget.closest('.q'); if (o.right) jolt(q, 0.5); else shake(q); setPicks({ ...picks, [i]: j }) }}>{o.text}</button>)}</div>
          {p !== undefined && <Verdictlet ok={v.options[p]!.right} why={v.options[p]!.reply} />}</div>
      })}</div>
      <footer className="actions"><Button kind="red" disabled={!right} onClick={() => { fx('stamp'); onDone() }}>Viết bài điều tra</Button></footer>
    </>
  )
}

function Writing({ onDone }: { onDone: (article: string) => void }) {
  const WRITING = course.file.writing
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  const used = useMemo(() => { const flat = text.replace(/\s+/g, ' '); return course.words.filter((w) => w.match.test(flat)) }, [text])
  const sentences = countSentences(text)
  const ok = used.length >= 3 && sentences >= 2
  const [slips, setSlips] = useState<ReturnType<typeof proofread>>([])
  // Máy chỉ nhắc, không cấm: đã đọc lời nhắc mà vẫn thấy câu của mình đúng thì được nộp.
  const submit = () => {
    const found = proofread(text, course.slips)
    if (found.length > 0 && slips.length === 0) { setSlips(found); return fx('hangup') }
    setSlips([])
    fx('stamp'); setSent(true)
  }
  return (
    <>
      <Chart data={WRITING.chart} />
      <div className="sheet pad writing">
        <p>{WRITING.prompt}</p>
        <textarea lang={course.tag} value={text} readOnly={sent} rows={5} maxLength={420} onChange={(e) => { setText(e.target.value); setSlips([]) }} placeholder={WRITING.placeholder} aria-label="Bài viết của bạn" />
        <p className="tally"><span className={used.length >= 3 ? 'ok' : ''}>{used.length} trên 3 cụm từ</span><span className={sentences >= 2 ? 'ok' : ''}>{sentences} trên 2 câu</span></p>
        <ul className="suggest" lang={course.tag}>{WRITING.suggest.map((id) => <li key={id} className={used.some((w) => w.id === id) ? 'on' : ''}><T text={word(id).term} /></li>)}{used.filter((w) => !WRITING.suggest.includes(w.id)).map((w) => <li key={w.id} className="on"><T text={w.term} /></li>)}</ul>
        {slips.length > 0 && <div className="proofs" role="alert"><b>{course.world.cast.harriet.name.split(' ')[0]} khoanh lại {slips.length} chỗ, xem thử nhé</b>{slips.map((s) => <p key={s.tip}><mark lang={course.tag}>{s.found}</mark> {s.tip}</p>)}</div>}
        {sent && <div className="model-block"><b>Bài mẫu để so</b>{WRITING.samples.map((s) => <p key={s} lang={course.tag}><T text={s} /></p>)}<small>Bài của bạn sẽ lên trang nhất đúng như đã viết. Game chỉ bắt được vài lỗi hay gặp, chưa chấm hết ngữ pháp, nên hãy so từng câu với bài mẫu.</small></div>}
      </div>
      <footer className="actions">{sent ? <><Button onClick={() => setSent(false)}>Sửa lại</Button><Button kind="red" onClick={() => onDone(text.trim())}>Đọc bản tin sáng</Button></> : <Button kind="red" disabled={!ok} onClick={submit}>{slips.length > 0 ? 'Giữ nguyên, vẫn nộp' : 'Nộp bài'}</Button>}</footer>
    </>
  )
}

function FinalAir({ onDone }: { onDone: () => void }) {
  const FINAL_AIR = course.file.air
  const [ready, setReady] = useState(false)
  return (
    <Duo always side={<Studio />}>
      <div className="sheet pad"><p className="kicker">{FINAL_AIR.prompt}</p><ul className="cues" lang={course.tag}>{FINAL_AIR.cues.map((c) => <li key={c}><T text={c} /></li>)}</ul>
        {ready && <><button type="button" className="chip" onClick={() => speak([FINAL_AIR.model.audio])}><Icon name="play" size={18} fill />So với mẫu</button><p className="model" lang={course.tag}><Spoken id={FINAL_AIR.model.audio} text={FINAL_AIR.model.text} /></p></>}</div>
      <Recorder maxSeconds={45} onReady={() => setReady(true)} />
      {ready && <SelfCheck items={['Đã dùng cả ba gợi ý', 'Nói liền mạch, ít ngắt quãng', 'Người nghe hiểu vì sao cầu đóng']} />}
      <footer className="actions"><Button kind={ready ? 'red' : 'plain'} onClick={() => { stopVoice(); onDone() }}>{ready ? course.world.print : 'Bỏ qua phần nói'}</Button></footer>
    </Duo>
  )
}

/** Cuộn băng có quán tính: bật thì quay nhanh dần, tắt thì trôi thêm một đoạn rồi mới đứng. */
function Reel({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null), spin = useRef<gsap.core.Tween | null>(null)
  useEffect(() => { if (calm()) return; spin.current = gsap.to(ref.current, { rotation: 360, duration: 1.8, ease: 'none', repeat: -1 }).timeScale(0); return () => { spin.current?.kill() } }, [])
  useEffect(() => { if (spin.current) gsap.to(spin.current, { timeScale: on ? 1 : 0, duration: on ? 0.7 : 1.3, ease: 'power2.out', overwrite: true }) }, [on])
  return <i ref={ref} />
}

/** Cuộn giấy chép lời: hai trục lăn, bút chạy theo lời kể và nhấn theo giọng, nét mực dài dần tới hết buổi. */
function Scroll({ on, done }: { on: boolean; done: number }) {
  const root = useRef<HTMLDivElement>(null), brush = useRef<HTMLDivElement>(null), roll = useRef<gsap.core.Tween | null>(null)
  useEffect(() => { if (calm()) return; roll.current = gsap.to(root.current!.querySelectorAll('.rod'), { backgroundPositionX: '-24px', duration: 1.1, ease: 'none', repeat: -1 }).timeScale(0); return () => { roll.current?.kill() } }, [])
  useEffect(() => { if (roll.current) gsap.to(roll.current, { timeScale: on ? 1 : 0, duration: on ? 0.7 : 1.3, ease: 'power2.out', overwrite: true }) }, [on])
  useLoud(brush, on, (el, v) => { const t = performance.now(); el.style.transform = v ? `translate(${(Math.sin(t / 70) * v * 5).toFixed(1)}px, ${(Math.cos(t / 52) * v * 7).toFixed(1)}px) rotate(${(Math.sin(t / 90) * v * 7).toFixed(1)}deg)` : '' })
  return (
    <div className={`scroll ${on ? 'rolling' : ''}`} ref={root} style={{ '--done': done } as React.CSSProperties} aria-hidden="true">
      <i className="rod" />
      <div className="strip"><svg className="strokes" viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M4 22q6-16 11-2t10 1 7-12 8 13 12-3 6-9 9 11 11-2 9-10 8 12 12 0 7-11 10 9 12 3 6-13 9 12 12-1 9-9 8 11 12-2 7-10 9 10 11 1 8-12 9 13 12-3 7-8 8 9 9 1" /></svg>
        <div className="brush-at"><div ref={brush} className="brush"><svg viewBox="0 0 26 74"><path className="hair" d="M8 50c-1 9 1 16 4 23 5-6 7-14 7-23z" /><path className="cap" d="M7 42h13v9H7z" /><path className="stem" d="M9 2h9l1 40H8z" /></svg></div></div></div>
      <i className="rod" />
    </div>
  )
}

export function FinalFront() {
  const FINAL_FRONT = course.file.front
  const article = useGame((s) => s.caseProgress.article)
  return (
    <article className="front front-final" lang={course.tag} aria-label="Trang nhất số đặc biệt">
      <Masthead dateline={FINAL_FRONT.dateline} no={6} />
      <h1 className="front-head"><T text={FINAL_FRONT.headline} /></h1>
      <p className="deck"><T text={FINAL_FRONT.deck} /></p>
      <div className="front-top"><figure><Ink src="photo_ribbon" alt={course.world.ribbon} pitch={2.5} /><figcaption><T text={FINAL_FRONT.caption} /></figcaption></figure>
        <div className="front-side"><p className="lede"><T text={FINAL_FRONT.lede} /></p></div></div>
      <div className="front-grid"><p><T text={course.file.reading.paragraphs[1]!} /></p>{article ? <div className="by-you"><b>{course.paper.byline}</b><p>{article}</p></div> : <p><T text={FINAL_FRONT.close} /></p>}</div>
    </article>
  )
}

export function Case() {
  const { caseProgress: p, setCase, setPhase, finishCase } = useGame()
  const [printed, setPrinted] = useState(false)
  const KEYS = keysOf(course.file), pass = Math.ceil(KEYS.length * PASS_RATIO)
  const variant = (p.round % 2) as 0 | 1
  const root = useRef<HTMLDivElement>(null)
  const id = `${p.step}-${p.round}`
  /** Gạt giấy tờ của phần này đi rồi mới bày phần sau. */
  const turn = (act: () => void) => sweep(root.current, () => { act(); scrollTo(0, 0) })
  useEnter(root, (tl, el) => {
    if (el.querySelector('.duo-work')) return
    const kids = [...el.children].flatMap((k) => (k.matches('.folio, .actions') ? [] : k.matches('.questions') ? [...k.children] : [k])).filter((k) => k.getBoundingClientRect().top < innerHeight)
    kids.forEach((k, i) => { tl.from(k, { y: () => innerHeight * 0.85, rotation: i % 2 ? 4 : -3, duration: 0.7, clearProps: 'transform' }, 0.05 + i * 0.09) })
    tl.from('.actions', { y: below, duration: 0.5, clearProps: 'transform' }, 0.35)
  }, [id])
  const [counted, setCounted] = useState(true)
  const tally = useRef<HTMLSpanElement>(null)
  useEnter(tally, (tl, el) => {
    const n = { v: 0 }, to = Number(el.textContent), sheet = el.closest('.sheet')
    el.textContent = '0'
    setCounted(false)
    const words = sheet!.querySelectorAll('h1, h1 + p')
    tl.to(n, { v: to, duration: 0.1 * to, ease: 'power1.inOut', onUpdate: () => { const t = String(Math.round(n.v)); if (el.textContent !== t) { el.textContent = t; fx('tick', 0.9 + n.v * 0.05) } }, onComplete: () => { fx('stamp'); jolt(sheet); setCounted(true) } }, 0.6)
      .fromTo(el, { scale: 1 }, { scale: 1.35, duration: 0.1, ease: 'power2.out' }).to(el, { scale: 1, duration: 0.6, ease: 'elastic.out(1,.4)' })
    // Lời kết luận chỉ được đóng xuống sau khi con số đã dừng.
    appear(tl, words, { scale: 1.5, duration: 0.17, ease: 'slam', stagger: 0.16 }, 0.6 + 0.1 * to + 0.16)
  }, [id])
  const prefix = { reading: 'r', interview: 'i', gaps: 'g' } as const
  const todo = (s: keyof typeof prefix) => KEYS.filter((k) => k[0] === prefix[s] && (p.round === 0 || !p.marks[k])).map((k) => Number(k.slice(1)))
  const record = (s: keyof typeof prefix) => (m: Record<number, boolean>) => {
    const marks = { ...p.marks }
    for (const [i, ok] of Object.entries(m)) marks[prefix[s] + i] = ok
    let next = STEPS[STEPS.indexOf(s) + 1]!
    // Khi làm lại, bỏ qua phần không còn câu sai.
    while (p.round > 0 && next in prefix && !KEYS.some((k) => k[0] === prefix[next as keyof typeof prefix] && !marks[k])) next = STEPS[STEPS.indexOf(next) + 1]!
    fx('paper'); turn(() => setCase({ marks, step: next }))
  }
  const go = (step: CaseStep) => () => (step === 'press' ? travel(() => setCase({ step }), 'down') : turn(() => setCase({ step })))
  const score = KEYS.filter((k) => p.marks[k]).length
  const enough = score >= pass
  const redo = () => {
    const first = KEYS.find((k) => !p.marks[k])!
    turn(() => setCase({ round: p.round + 1, step: first[0] === 'r' ? 'reading' : first[0] === 'i' ? 'interview' : 'gaps' }))
  }
  if (p.step === 'press') return (
    <div className="screen screen-press"><PressRun photo="photo_ribbon" page={<FinalFront />} onDone={() => setPrinted(true)} />
      <footer className={`actions ${printed ? '' : 'hide'}`}><Button kind="red" disabled={!printed} onClick={() => { fx('fanfare'); throwPaper(() => travel(() => finishCase(enough), 'back')) }}>Đưa báo ra sạp</Button></footer></div>
  )
  return (
    <div ref={root} className={`screen narrow screen-case ${p.step === 'air' ? 'duo duo-flip' : p.step === 'score' ? 'duo screen-score' : ''}`}>
      <Folio title={p.step === 'interview' ? course.world.record.title : TITLES[p.step]} step={{ at: STEPS.indexOf(p.step), of: STEPS.length - 1 }} onBack={() => travel(() => setPhase('desk'), 'back')} />
      {p.step === 'reading' && <Reading key={id} todo={todo('reading')} variant={variant} onDone={record('reading')} />}
      {p.step === 'interview' && <Interview key={id} todo={todo('interview')} variant={variant} onDone={record('interview')} />}
      {p.step === 'gaps' && <Gaps key={id} todo={todo('gaps')} variant={variant} onDone={record('gaps')} />}
      {p.step === 'score' && <Duo always side={<Standing who="nadia" mood={!counted ? 'neutral' : enough ? 'up' : 'down'} />}>
        <div className="sheet pad result"><p className="kicker">Đọc, nghe và điền từ</p><p className="big-score"><span ref={tally}>{score}</span><small> trên {KEYS.length}</small></p>
          <h1>{enough ? 'Hồ sơ đủ để kết luận' : 'Hồ sơ còn thiếu vài mảnh'}</h1>
          <p>{enough ? 'Đạt trên 70%. Ta đã có thể nói thẳng ai làm và vì sao.' : `Cần ${pass} câu đúng để mở đoạn kết bí mật. Bạn có thể làm lại phần sai với câu hỏi khác, hoặc cứ đi tiếp.`}</p></div>
        <footer className="actions">{!enough && <Button onClick={go('verdict')}>Cứ đi tiếp</Button>}<Button kind="red" onClick={enough ? go('verdict') : redo}>{enough ? 'Kết luận vụ án' : 'Làm lại phần sai'}</Button></footer></Duo>}
      {p.step === 'verdict' && <Verdict onDone={go('writing')} />}
      {p.step === 'writing' && <Writing onDone={(article) => turn(() => setCase({ article, step: 'air' }))} />}
      {p.step === 'air' && <FinalAir onDone={go('press')} />}
    </div>
  )
}
