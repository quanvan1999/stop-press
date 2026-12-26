import type { Look } from '../content/wardrobe'
import { art, loadImage } from './glsl'

/** Ghép một nhân vật: lòng cổ áo, rồi đầu và cổ, rồi thân áo phủ lên chỗ nối. */
export async function figure(look: Look): Promise<HTMLImageElement | HTMLCanvasElement> {
  if ('whole' in look) return loadImage(art(look.whole))
  const [head, body, back] = await Promise.all([loadImage(art(look.head)), loadImage(art(look.body)), loadImage(art(`${look.body}_back`))])
  const c = document.createElement('canvas')
  c.width = body.width; c.height = body.height
  const g = c.getContext('2d')
  if (!g) throw new Error('Trình duyệt không mở được canvas 2D')
  g.drawImage(back, 0, 0)
  g.save()
  g.translate(look.to.x * c.width, look.to.y * c.height)
  g.rotate((look.to.tilt * Math.PI) / 180)
  g.scale(look.to.scale, look.to.scale)
  g.drawImage(head, -look.from.x * head.width, -look.from.y * head.height)
  g.restore()
  g.drawImage(body, 0, 0)
  return c
}
