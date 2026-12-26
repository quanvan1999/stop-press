import { type ChangeEvent, type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { CASE_DAY, loadCourse } from '../content/course'
import type { Lang } from '../content/types'
import { fx } from '../engine/audio'
import { type Backup, BackupError, LANGS, MAX_BYTES, type Run, fileName, pack, unpack } from '../engine/backup'
import { prepareRestore, savedRuns, useLang } from '../engine/store'
import { calm, gsap } from '../motion/core'
import { Fold } from '../motion/props'
import { travel } from '../motion/wipe'
import { Button } from '../ui/bits'

const NAMES: Record<Lang, string> = { en: 'Tiếng Anh', zh: 'Tiếng Trung' }

let lastUrl = ''
function download(name: string, text: string) {
  // Địa chỉ của tệp phải sống tới khi trình duyệt tải xong, nên chỉ thu hồi khi xuất tệp kế tiếp.
  if (lastUrl) URL.revokeObjectURL(lastUrl)
  lastUrl = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = lastUrl; a.download = name
  a.click()
}

/** Thứ vừa hiện ra ở mép dưới thì kéo bảng lên cùng nhịp với ngăn đang mở, để người chơi thấy trọn nó mà không phải tự cuộn. */
function useReveal(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current!, panel = el.closest('.panel')!
    const over = el.getBoundingClientRect().bottom + 20 - innerHeight
    if (over > 0) gsap.to(panel, { scrollTop: panel.scrollTop + over, duration: calm() ? 0 : 0.3, ease: 'paper' })
  }, [ref])
}

function Note({ bad, text }: { bad: boolean; text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useReveal(ref)
  return <p ref={ref} role={bad ? 'alert' : 'status'} className={bad ? 'saves-note bad' : 'saves-note'}>{text}</p>
}

function RunCell({ run, none }: { run: Run | undefined; none: string }) {
  if (!run) return <td className="none">{none}</td>
  return <td><b>{run.caseSolved !== null ? 'Đã phá án' : run.day === CASE_DAY ? 'Hồ sơ phá án' : `Số ${run.day}`}</b><span>{run.readers.toLocaleString('vi-VN')} độc giả</span><span>{Object.keys(run.deck).length} từ trong sổ</span></td>
}

/** Tờ đối chiếu: bản trong tệp đặt cạnh bản đang chơi, để không ai lỡ tay đè bản mới bằng bản cũ. */
function Compare({ backup, failed, onKeep, onReplace }: { backup: Backup; failed: boolean; onKeep: () => void; onReplace: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [mine] = useState(savedRuns)
  const missing = LANGS.filter((l) => !backup.saves[l] && mine[l])
  useLayoutEffect(() => ref.current!.focus({ preventScroll: true }), [])
  useReveal(ref)
  return (
    <div className="compare" ref={ref} tabIndex={-1} role="group" aria-label="So bản lưu với bản đang chơi">
      <p>Bản lưu lúc {new Date(backup.savedAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', year: 'numeric' })}</p>
      <table>
        <thead><tr><td /><th scope="col">Trong tệp</th><th scope="col">Đang chơi</th></tr></thead>
        <tbody>{LANGS.filter((l) => backup.saves[l] || mine[l]).map((l) => (
          <tr key={l}><th scope="row">{NAMES[l]}</th><RunCell run={backup.saves[l]} none="Không có" /><RunCell run={mine[l]} none="Chưa chơi" /></tr>
        ))}</tbody>
      </table>
      <p>Bản trong tệp sẽ thay hẳn bản đang chơi.{missing.length > 0 && ` Riêng ${missing.map((l) => NAMES[l].replace('T', 't')).join(', ')} không có trong tệp nên giữ nguyên.`}</p>
      {failed && <p role="alert" className="bad">Chưa thay được, tiến độ của bạn vẫn nguyên. Bạn kiểm tra mạng rồi thử lại nhé.</p>}
      <div className="row"><Button onClick={onKeep}>Giữ bản đang chơi</Button><Button kind="red" onClick={onReplace}>Thay bằng bản này</Button></div>
    </div>
  )
}

export function Saves({ onDone }: { onDone: () => void }) {
  const lang = useLang((s) => s.lang)
  const picker = useRef<HTMLInputElement>(null), busy = useRef(false)
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null)
  const [picked, setPicked] = useState<Backup | null>(null)
  const [failed, setFailed] = useState(false)

  const save = () => {
    const name = fileName()
    download(name, pack(savedRuns(), lang))
    fx('place')
    setNote({ bad: false, text: `Đang tải về ${name}. Tệp này có đủ tiến độ, manh mối và sổ từ của mọi thứ tiếng bạn đã chơi.` })
  }
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // Để chọn lại đúng tệp đó vẫn được tính là chọn mới.
    if (!file) return
    setNote(null)
    try {
      if (file.size > MAX_BYTES) throw new BackupError('Tệp này quá lớn, không phải bản lưu của trò chơi.')
      const backup = await unpack(await file.text(), loadCourse)
      fx('paper'); setFailed(false); setPicked(backup)
    } catch (err) {
      if (!(err instanceof BackupError)) console.error('Không đọc được bản lưu', err)
      setNote({ bad: true, text: `${err instanceof BackupError ? err.message : 'Chưa mở được tệp. Bạn kiểm tra mạng rồi thử lại nhé.'} Tiến độ của bạn vẫn nguyên.` })
    }
  }
  const replace = async () => {
    if (!picked || busy.current) return
    busy.current = true
    const fail = (e: unknown) => { console.error('Không thay được bản lưu', e); busy.current = false; setFailed(true) }
    try {
      const change = await prepareRestore(picked)
      travel(() => { try { change(); onDone() } catch (e) { fail(e) } }, 'down')
    } catch (e) { fail(e) }
  }

  return (
    <section className="lang-row saves">
      <b>Bản lưu</b><small>Cất tiến độ vào một tệp để phòng khi mất, hoặc để chơi tiếp trên máy khác.</small>
      <Fold>
        {picked ? <Compare backup={picked} failed={failed} onKeep={() => { fx('paper'); setPicked(null) }} onReplace={() => void replace()} />
          : <><div className="row"><Button onClick={save}>Xuất bản lưu</Button><Button onClick={() => picker.current!.click()}>Nhập bản lưu</Button></div>
            {note && <Note key={note.text} {...note} />}</>}
      </Fold>
      <input ref={picker} type="file" accept=".json,application/json,text/plain" hidden aria-label="Chọn tệp bản lưu" onChange={(e) => void read(e)} />
    </section>
  )
}
