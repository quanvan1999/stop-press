import { course, issue } from '../content/course'
import { useGame } from '../engine/store'
import { filled } from './Copy'
import { Ink } from './Ink'
import { T } from './Say'

export function Masthead({ dateline, no }: { dateline: string; no: number }) {
  const p = course.paper
  return (
    <div className="masthead">
      <div className="mh-ears"><span>{p.edition[0]}<br />{p.edition[1]}</span><h2>{p.name}</h2><span>{p.price[0]}<br />{p.price[1]}</span></div>
      <div className="mh-rule"><span>{p.issueNo[0]}{21460 + no}{p.issueNo[1]}</span><span>{dateline}</span><span>{p.place}</span></div>
    </div>
  )
}

/** Trang nhất dàn từ các tin trong đêm. Tin nào tổng biên tập phải sửa giúp thì in kèm dấu đính chính. */
export function FrontPage({ day }: { day: number }) {
  const i = issue(day)
  const results = useGame((s) => s.results)
  const story = (n: number) => {
    const s = i.stories[n]!
    return <>{results.some((r) => r.id === s.id && !r.solved) && <b className="corrected">{course.paper.corrected}</b>}<T text={filled(s.copy, s.blanks.map((b) => b.answer))} /></>
  }
  const weather = <p className="brief"><b>{course.paper.weather}</b><T text={i.weather} /></p>
  // Tin đầu dài thì cột phải đã đầy, tin thời tiết chuyển sang lấp chỗ dưới ảnh.
  const longLede = i.stories[0]!.copy.length > 100
  return (
    <article className="front" lang={course.tag} aria-label="Trang nhất">
      <Masthead dateline={i.dateline} no={day} />
      <h1 className="front-head"><T text={i.headline.tokens.join(course.joiner)} /></h1>
      <div className="front-top">
        <figure><Ink src={i.frontPhoto.src} alt={i.frontPhoto.caption} pitch={2.5} /><figcaption><T text={i.frontPhoto.caption} /></figcaption>{longLede && weather}</figure>
        <div className="front-side"><p className={`lede ${i.stories[0]!.copy.length < 30 ? 'short' : ''}`}>{story(0)}</p>{!longLede && weather}</div>
      </div>
      <div className="front-grid">
        <p>{story(1)}</p><p>{story(2)}</p><p>{story(3)}</p><p>{story(4)}</p>
      </div>
    </article>
  )
}
