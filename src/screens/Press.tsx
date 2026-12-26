import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { course, issue, word } from '../content/course'
import { fx } from '../engine/audio'
import { stars } from '../engine/grade'
import { useGame } from '../engine/store'
import { Button, Stars } from '../ui/bits'
import { Backdrop, Duo, Standing } from '../ui/Duo'
import { art, loadImage } from '../gfx/glsl'
import { mountRollers } from '../gfx/rollers'
import { FrontPage } from '../ui/FrontPage'
import { Ink, useWide } from '../ui/Ink'
import { T } from '../ui/Say'
import { appear, calm, curtainUp, gsap, useEnter, useGSAP } from '../motion/core'
import { jolt, scraps, sweep } from '../motion/props'
import { travel } from '../motion/wipe'
import { Pins } from './Board'

/** Tờ báo được giật khỏi máy và ném ra sạp. */
export function throwPaper(then: () => void) {
  const page = document.querySelector('.press .spin')
  if (!page || calm()) return then()
  gsap.to('.screen-press .actions', { y: 170, duration: 0.24, ease: 'power2.in' })
  gsap.timeline({ onComplete: then }).to(page, { y: '+=26', scale: '*=.96', duration: 0.16, ease: 'power2.out' }).to(page, { x: innerWidth * 0.5, y: -innerHeight * 1.15, rotation: 46, scale: '*=.6', duration: 0.42, ease: 'power2.in' })
}

/** Máy chạy bấy nhiêu giây trước khi tờ báo bay ra: đủ để thấy máy tăng tốc, chưa đủ để thấy lặp. */
const RUN = 2.05
/** Cuộn giấy chạy qua trục máy in, nhanh dần, rồi một tờ báo xoay ra giữa màn hình. */
export function PressRun({ page, photo, onDone }: { page: ReactNode; photo: string; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const rollers = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const bays = useWide() ? [0, -1, 1] : [0]
  // Tranh và chữ phải có đủ trước khi máy chạy, nếu không khung ảnh trên giấy sẽ trống rồi mới hiện.
  useEffect(() => {
    let live = true
    Promise.all([loadImage(art(photo)), loadImage(art('press_frame')), document.fonts.ready])
      .catch((e: unknown) => console.error('Thiếu tranh cho máy in', e))
      
      .then(curtainUp).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (live) setReady(true) })))
    return () => { live = false }
  }, [photo])
  useGSAP(() => {
    if (!ready) return
    // Trang báo dài hơn màn hình thì thu cả tờ lại cho vừa, chứ không cắt.
    const sheet = root.current!.querySelector<HTMLElement>('.spin')!
    const fit = Math.min(1, (root.current!.clientHeight - 28) / sheet.offsetHeight)
    if (calm()) { gsap.set('.machine', { autoAlpha: 0 }); gsap.set(sheet, { scale: fit, autoAlpha: 1 }); onDone(); return }
    const steel = mountRollers(rollers.current!)
    fx('press')
    const strips = root.current!.querySelectorAll<HTMLElement>('.web-strip')
    const one = strips[0]!.firstElementChild!.getBoundingClientRect().height
    const run = { y: 0 }
    let beat = 0
    gsap.timeline({ onComplete: onDone })
      .to(run, { y: one * 7, duration: RUN, ease: 'power2.in', onUpdate: () => {
        gsap.set(strips, { y: -(run.y % one) }); steel.draw(run.y / 60)
        // Mỗi tờ đi hết một vòng trục thì cả máy nện xuống một cái, càng nhanh càng dồn.
        const page = Math.floor(run.y / one)
        if (page > beat) { beat = page; gsap.fromTo('.machine', { y: 1 + page * 0.5 }, { y: 0, duration: 0.14, ease: 'power2.out', overwrite: 'auto' }) }
      } })
      .to('.machine', { x: 1.5, duration: 0.05, yoyo: true, repeat: Math.floor((RUN - 0.4) / 0.05), ease: 'none' }, 0.3)
      .set('.spin', { autoAlpha: 1 }, RUN - 0.1)
      .set('.machine', { autoAlpha: 0 }, RUN + 0.12)
      .fromTo('.spin', { scale: 0.04, rotation: -1080 }, { scale: fit, rotation: -2.2, duration: 0.95, ease: 'power3.out' }, RUN - 0.1)
      .add(() => fx('stamp'), '-=0.28')
      .fromTo('.press-boom', { scale: 0.3, autoAlpha: 1 }, { scale: 1.9, duration: 0.5, ease: 'power3.out', immediateRender: false }, '<').to('.press-boom', { autoAlpha: 0, duration: 0.2 }, '<.28')
      .to('.spin', { y: 5, duration: 0.05, yoyo: true, repeat: 3 }, '-=0.26')
    steel.draw(0)
    return () => steel.destroy()
  }, { scope: root, dependencies: [ready] })
  return (
    <div className="press" ref={root}>
      <div className="machine" aria-hidden="true">
        {/* Màn rộng thấy cả dãy máy: hai máy bên cạnh cùng chạy, nằm trong bóng tối. Trục thép xuyên suốt cả dãy. */}
        {bays.map((b) => <div key={b} className="bay" style={{ '--bay': b } as CSSProperties}><div className="web"><div className="web-strip">{[0, 1, 2].map((i) => <div key={i} className="web-page">{page}</div>)}</div></div></div>)}
        <canvas ref={rollers} className="rollers" />
        {bays.map((b) => <div key={b} className={`bay ${b ? 'bay-far' : ''}`} style={{ '--bay': b } as CSSProperties}><Ink src="press_frame" alt="" className="housing housing-l" focus={[0, 0.5]} /><Ink src="press_frame" alt="" className="housing housing-r" focus={[1, 0.5]} /></div>)}
      </div>
      <svg className="press-boom" viewBox="-100 -100 200 200" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, r = 74 + ((i * 37) % 22); return <path key={i} d={`M${Math.cos(a) * 56} ${Math.sin(a) * 56}L${Math.cos(a) * r} ${Math.sin(a) * r}`} /> })}</svg>
      <div className="spin waiting">{page}</div>
    </div>
  )
}

/** Ba ngôi sao được đóng xuống từng cái, tờ kết quả giật theo mỗi cú nện. */
function Verdict({ n }: { n: 1 | 2 | 3 }) {
  const root = useRef<HTMLDivElement>(null)
  useEnter(root, (tl, el) => {
    const sheet = el.closest('.sheet')
    el.querySelectorAll('.stars > span').forEach((s, i) => {
      const at = 0.5 + i * 0.17
      if (i >= n) return
      appear(tl, s, { scale: 2.3, rotation: -40, duration: 0.14, ease: 'slam' }, at).add(() => { fx('stamp', 1 + i * 0.12); jolt(sheet, 0.6) }, at + 0.14)
    })
    if (n === 3) tl.add(() => scraps(el), 0.5 + 0.17 * 3)
    tl.from(sheet!.querySelectorAll('.tonight li'), { clipPath: 'inset(0 100% 0 0)', duration: 0.5, ease: 'power2.inOut', stagger: 0.1, clearProps: 'clipPath' }, 0.72)
  })
  return <div ref={root}><Stars n={n} /></div>
}

export function Press() {
  const { day, results, finishIssue, readers } = useGame()
  const data = issue(day)
  const from = useGame((s) => data.leads.find((l) => l.id === s.leads[day])?.from)
  const [step, setStep] = useState<'run' | 'page' | 'result' | 'board'>('run')
  const [typed, setTyped] = useState(false)
  const first = results.filter((r) => r.solved && r.tries === 1).length
  const n = stars(first, data.stories.length)
  const root = useRef<HTMLDivElement>(null)
  if (step === 'run' || step === 'page') {
    return (
      <div className="screen screen-press">
        <PressRun photo={data.frontPhoto.src} page={<FrontPage day={day} />} onDone={() => { setStep('page') }} />
        <footer className={`actions ${step === 'run' ? 'hide' : ''}`}><Button kind="red" disabled={step === 'run'} onClick={() => { fx('fanfare'); throwPaper(() => setStep('result')) }}>Đưa báo ra sạp</Button></footer>
      </div>
    )
  }
  if (step === 'result') {
    return (
      <div className="screen narrow duo screen-result" ref={root}>
        <Backdrop someone />
        <Duo key="result" side={<Standing otherPose who="harriet" mood={n === 1 ? 'neutral' : 'up'} />}>
        <div className="sheet pad result">
          <p className="kicker">Số {day}, {data.weekday}</p>
          <Verdict n={n} />
          <h1>{n === 3 ? 'Không phải sửa chữ nào' : n === 2 ? 'Một số báo chắc tay' : 'Báo ra đúng giờ'}</h1>
          <p>{first} trên {data.stories.length} tin đúng ngay lần đầu. Tờ báo có {readers.toLocaleString('vi-VN')} độc giả.</p>
          <h2>Từ mới đêm nay</h2>
          <ul className="tonight">{data.newWords.map((id) => <li key={id}><b lang={course.tag}><T text={word(id).term} /></b><span>{word(id).vi}</span></li>)}</ul>
          <p className="fine">Ba từ này sẽ quay lại trong thư độc giả sau 1, 3 và 7 ngày.</p>
        </div>
        <footer className="actions"><Button kind="red" onClick={() => { fx('paper'); sweep(root.current, () => setStep('board')) }}>Ghim manh mối mới</Button></footer>
        </Duo>
      </div>
    )
  }
  return (
    <div className="screen narrow duo screen-pin">
      <Backdrop someone />
      <Duo key="pin" side={<Standing who={from ?? 'theo'} mood={from ? 'neutral' : day >= 4 ? 'down' : 'up'} />}>
      <h1 className="on-dark">Có người vừa nhét giấy dưới cửa</h1>
      <Pins through={day} live onTyped={() => setTyped(true)} />
      <footer className={`actions ${typed ? '' : 'hide'}`}><Button kind="red" disabled={!typed} onClick={() => { fx('ding'); travel(() => finishIssue(n), 'night') }}>Tắt đèn, về nhà</Button></footer>
      </Duo>
    </div>
  )
}
