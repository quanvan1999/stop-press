import type { Paper } from '../types'

export const PAPER: Paper = {
  name: 'The Ellery Post', game: 'Stop Press',
  edition: ['Late', 'Edition'], price: ['Price', '3d.'], place: 'Ellery Harbour', city: 'Ellery',
  issueNo: ['No. ', ''], raised: 'e', corrected: 'Corrected', weather: 'Weather', byline: 'By the Night Editor',
  envelope: ['The Night Editor', 'The Ellery Post', 'Ellery Harbour'], cancel: 'Night mail', postage: '2½d',
  caseName: 'Vụ Northgate',
  verdicts: { True: 'True', False: 'False', 'Not Given': 'Not Given' },
  tfHelp: 'Đúng theo bài thì chọn True. Trái với bài thì chọn False. Bài không nhắc tới thì chọn Not Given.',
  openHint: 'Bắt đầu bằng chủ ngữ: ai hoặc cái gì?',
}
