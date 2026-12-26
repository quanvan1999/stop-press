import { useEffect, useRef, useState } from 'react'
import { fx, stopVoice } from '../engine/audio'
import { setMicLevel } from '../motion/voice'
import { Icon } from './bits'

type State = 'idle' | 'asking' | 'recording' | 'ready' | 'denied'

/** Thu âm ngay trong trình duyệt. Bản thu nằm trong bộ nhớ của trang, không gửi đi đâu và mất khi rời màn. */
export function Recorder({ maxSeconds, onReady }: { maxSeconds: number; onReady: () => void }) {
  const [state, setState] = useState<State>('idle')
  const [secs, setSecs] = useState(0)
  const [playing, setPlaying] = useState(false)
  const url = useRef<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const cleanup = useRef<() => void>(() => {})
  const player = useRef<HTMLAudioElement | null>(null)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; cleanup.current(); player.current?.pause(); if (url.current) URL.revokeObjectURL(url.current) } }, [])
  useEffect(() => {
    if (state !== 'recording') return
    const id = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [state])
  useEffect(() => { if (state === 'recording' && secs >= maxSeconds) rec.current?.stop() }, [secs, state, maxSeconds])

  const start = async () => {
    stopVoice(); player.current?.pause(); setState('asking')
    let stream: MediaStream
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { if (alive.current) setState('denied'); return }
    if (!alive.current) return stream.getTracks().forEach((t) => t.stop())
    const r = new MediaRecorder(stream), chunks: Blob[] = []
    const ac = new AudioContext(), an = ac.createAnalyser()
    an.fftSize = 512
    ac.createMediaStreamSource(stream).connect(an)
    const data = new Uint8Array(an.fftSize), levels: number[] = []
    let raf = 0, last = 0
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw)
      if (t - last < 50) return
      last = t
      an.getByteTimeDomainData(data)
      let peak = 0
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128)
      levels.push(peak); setMicLevel(Math.min(1, peak * 1.8))
      const c = canvas.current, g = c?.getContext('2d')
      if (!c || !g) return
      c.width = c.clientWidth * 2; c.height = c.clientHeight * 2
      const n = Math.floor(c.width / 8), show = levels.slice(-n)
      g.fillStyle = '#c23721'
      show.forEach((l, i) => { const h = Math.max(3, Math.min(1, l * 1.8) * c.height); g.fillRect(i * 8, (c.height - h) / 2, 4, h) })
    }
    raf = requestAnimationFrame(draw)
    cleanup.current = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); void ac.close(); setMicLevel(0); cleanup.current = () => {} }
    r.ondataavailable = (e) => chunks.push(e.data)
    r.onstop = () => {
      cleanup.current()
      if (!alive.current) return
      if (url.current) URL.revokeObjectURL(url.current)
      url.current = URL.createObjectURL(new Blob(chunks, { type: r.mimeType }))
      setState('ready'); onReady()
    }
    rec.current = r
    fx('tick'); setSecs(0); setState('recording'); r.start()
  }
  const play = () => {
    if (playing) return player.current?.pause()
    stopVoice()
    const a = new Audio(url.current!)
    player.current = a
    a.onplay = () => setPlaying(true)
    a.onpause = a.onended = () => setPlaying(false)
    void a.play()
  }
  return (
    <div className={`recorder r-${state}`}>
      <canvas ref={canvas} aria-hidden="true" />
      {state === 'denied' && <p>Trình duyệt chưa cho dùng micro. Bạn vẫn có thể đọc to theo mẫu rồi đi tiếp.</p>}
      <div className="row">
        {state === 'recording'
          ? <button type="button" className="mic on" onClick={() => rec.current?.stop()} aria-label="Dừng thu"><Icon name="stop" size={30} fill /></button>
          : <button type="button" className="mic" onClick={start} disabled={state === 'asking'} aria-label={state === 'ready' ? 'Thu lại' : 'Thu âm'}><Icon name="mic" size={30} /></button>}
        {state === 'ready' && <button type="button" className="chip" onClick={play}><Icon name={playing ? 'stop' : 'play'} size={18} fill />{playing ? 'Dừng' : 'Nghe giọng mình'}</button>}
      </div>
      <p className="mic-label">{state === 'recording' ? `Đang thu, ${secs} giây` : state === 'ready' ? 'Chạm micro để thu lại' : state === 'asking' ? 'Chờ bạn cho phép dùng micro' : 'Chạm micro để thu'}</p>
    </div>
  )
}

export function SelfCheck({ items }: { items: string[] }) {
  return <fieldset className="selfcheck"><legend>Tự nghe và đánh dấu</legend>{items.map((t) => <label key={t}><input type="checkbox" /><span>{t}</span></label>)}</fieldset>
}
