import { useState } from 'react'
import { type Settings, useGame } from '../engine/store'
import { course } from '../content/course'
import { travel } from '../motion/wipe'
import { Button } from '../ui/bits'
import { LangTags } from '../ui/LangTags'
import { Panel } from '../ui/Panel'
import { Saves } from './Saves'

type Row = { key: keyof Settings; label: string; note: string }
const rows = (): Row[] => [
  { key: 'music', label: 'Nhạc và tiếng bến cảng', note: 'Tự nhỏ lại khi có người nói.' },
  { key: 'sfx', label: 'Tiếng động', note: course.world.sfx },
  { key: 'clock', label: 'Đồng hồ giờ chót', note: 'Tắt đi vẫn qua màn bình thường.' },
  { key: 'readCalls', label: 'Đọc thay vì nghe', note: 'Hiện lời thoại khi bạn không tiện bật tiếng.' },
]
export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const settings = useGame((s) => s.settings)
  const { setSetting, reset } = useGame.getState()
  const [sure, setSure] = useState(false)
  return (
    <Panel title="Cài đặt" onClose={onClose}>
      <div className="lang-row"><b>Thứ tiếng đang học</b><small>Mỗi thứ tiếng có tiến độ và sổ từ riêng, đổi qua lại không mất gì.</small>
        <LangTags swap={(change) => travel(() => { change(); const g = useGame.getState(); g.start(); g.setPhase('desk') }, 'down')} /></div>
      <ul className="settings">{rows().map((r) => (
        <li key={r.key}><label><span><b>{r.label}</b><small>{r.note}</small></span><input type="checkbox" role="switch" checked={settings[r.key]} onChange={(e) => setSetting(r.key, e.target.checked)} /></label></li>
      ))}</ul>
      <Saves onDone={onClose} />
      <div className="danger">
        {sure ? <><p>Xóa toàn bộ tiến độ {course.label} và chơi lại từ số 1?</p><div className="row"><Button onClick={() => setSure(false)}>Giữ lại</Button><Button kind="red" onClick={() => { reset(); onClose() }}>Xóa tiến độ</Button></div></>
          : <Button kind="quiet" onClick={() => setSure(true)}>Chơi lại từ đầu</Button>}
        <p className="fine">Tiến độ chỉ lưu trên trình duyệt này. Xóa dữ liệu duyệt web là mất, nên thỉnh thoảng hãy xuất bản lưu.</p>
      </div>
    </Panel>
  )
}
