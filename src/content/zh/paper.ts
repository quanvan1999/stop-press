import type { Paper } from '../types'

export const PAPER: Paper = {
  name: '海州夜报', game: '号外',
  edition: ['夜间', '最后版'], price: ['每份', '三文'], place: '海州城', city: '海州',
  issueNo: ['第', '号'], raised: '的', corrected: '更正', weather: '天气', byline: '夜班编辑',
  envelope: ['海州城', '海州夜报社', '夜班编辑 收'], cancel: '夜间驿递', postage: '八文',
  caseName: 'Vụ cầu Bắc Môn',
  verdicts: { True: '对', False: '错', 'Not Given': '没提到' },
  tfHelp: 'Đúng theo bài thì chọn 对. Trái với bài thì chọn 错. Bài không nhắc tới thì chọn 没提到.',
  openHint: 'Mảnh đầu tiên nói về ai, cái gì hoặc lúc nào?',
  typeHelp: 'Gõ chữ Hán, hoặc gõ pinyin không cần dấu.',
}
