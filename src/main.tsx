import '@fontsource/league-gothic/latin.css'
import '@fontsource/league-gothic/latin-ext.css'
import '@fontsource/league-gothic/vietnamese.css'
import '@fontsource-variable/newsreader/wght.css'
import '@fontsource-variable/newsreader/wght-italic.css'
import '@fontsource/courier-prime/latin-400.css'
import '@fontsource/courier-prime/latin-700.css'
import '@fontsource/unifrakturcook/latin-700.css'
import '@fontsource/mansalva/latin.css'
import '@fontsource/mansalva/vietnamese.css'
import './styles/game.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { warmAudio } from './engine/audio'
import { course, loadCourse, openCourse, savedLang } from './content/course'

// Mực loang và nút lún đều bắt đầu từ đúng chỗ ngón tay chạm.
addEventListener('pointerdown', (e) => {
  const b = e.target instanceof Element ? e.target.closest('button') : null
  if (!b) return
  const r = b.getBoundingClientRect()
  b.style.setProperty('--px', `${e.clientX - r.left}px`); b.style.setProperty('--py', `${e.clientY - r.top}px`)
}, { capture: true, passive: true })

openCourse(await loadCourse(savedLang()))
document.documentElement.dataset.course = course.lang
warmAudio()
createRoot(document.getElementById('root')!).render(<App />)
