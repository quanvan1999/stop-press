export type CharacterId = 'harriet' | 'theo' | 'nadia' | 'hale' | 'caller'
export type Mood = 'neutral' | 'up' | 'down'

/** Người gọi không có chân dung riêng thì chỉ có tên và nghề. */
export interface Speaker {
  name: string
  role: string
  portrait?: CharacterId
  mood?: Mood
}

export interface Line {
  /** Tên file âm thanh, không có đuôi. */
  audio: string
  text: string
}

export interface ChartData {
  type: 'chart'
  title: string
  unit: string
  bars: { label: string; value: number; display: string; hot?: boolean }[]
}
export interface PhotoData {
  type: 'photo'
  src: string
  alt: string
  caption: string
  /** Vùng cần tìm trong ảnh (phần trăm), dùng cho tin "soi ảnh". */
  find?: { x: number; y: number; r: number; prompt: string; found: string }
}
export interface NoteData {
  type: 'note'
  style: 'typed' | 'hand' | 'notice'
  title?: string
  lines: string[]
  sign?: string
}
export interface CallData {
  type: 'call'
  speaker: Speaker
  lines: Line[]
  /** Câu chứa đáp án: sai thì phát lại đúng câu này, chậm hơn. */
  keyLine: number
}
export type Evidence = ChartData | PhotoData | NoteData | CallData

export interface Card {
  text: string
  vi: string
}

export interface Blank {
  answer: string
  /** Từ mục tiêu mà chỗ trống này luyện. */
  word?: string
  /** Có `typed` thì người chơi tự gõ, `accept` là các cách viết được nhận. */
  typed?: { hint: string; accept: string[] }
}

export interface Story {
  id: string
  slug: string
  evidence: Evidence
  /** Dùng {0}, {1} cho chỗ trống. */
  copy: string
  blanks: Blank[]
  cards: Card[]
  /** Phản ứng của độc giả khi đăng sai, theo thẻ. */
  wrong: Record<string, string>
  /** Giải thích ngắn khi đăng đúng. */
  why: string
}

export interface Headline {
  tokens: string[]
  /** Các thứ tự khác cũng đúng ngữ pháp, tính theo vị trí trong `tokens`. */
  alsoRight?: number[][]
  audio: string
  vi: string
  grammar: { rule: string; a: string; b: string; note: string }
}

export interface OnAir {
  mode: 'shadow' | 'answer'
  question?: Line
  model: Line
  useWord: string
}

export interface Clue {
  id: string
  title: string
  body: string
  vi: string
  photo?: string
  kind: 'typed' | 'hand'
}

export interface Lead {
  id: 'a' | 'b'
  title: string
  tease: string
  /** Người đưa manh mối. Không ghi thì Theo tự mang về. */
  from?: 'nadia' | 'hale'
  clue: Clue
}

export interface Issue {
  day: number
  rank: string
  dateline: string
  weekday: string
  brief: string
  newWords: string[]
  stories: Story[]
  headline: Headline
  onAir: OnAir
  frontPhoto: { src: string; caption: string }
  /** Tin vặt lấp chỗ trên trang nhất. */
  weather: string
  leadPrompt: string
  leads: [Lead, Lead]
  fixedClue: Clue
  /** Mẩu giấy nặc danh cuối ngày. */
  cliffhanger: { text: string; vi: string }
  assist: { glosses: 'shown' | 'tap'; clockSeconds?: number; callText: 'shown' | 'after'; maxListens?: number }
}

export interface Review {
  from: string
  text: string
  answer: string
  /** Bước 1–2 có thẻ để chọn, bước 3 tự gõ. */
  options?: string[]
  fact?: string
  hint?: string
  accept?: string[]
}

export interface Word {
  id: string
  /** Từ hoặc cụm từ cần học. */
  term: string
  /** Cách đọc: phiên âm quốc tế cho tiếng Anh, pinyin có dấu cho tiếng Trung. */
  say: string
  vi: string
  tip: string
  day: number
  /** Nhận ra từ này trong bài viết tự do. */
  match: RegExp
  reviews: [Review, Review, Review]
}

export type TFNG = 'True' | 'False' | 'Not Given'
export interface Statement { text: string; answer: TFNG; why: string }
export interface GapItem { hint: string; accept: string[]; word?: string }
export interface ChoiceItem { q: string; options: string[]; answer: string; why: string }

/** Hồ sơ phá án cuối chương. Mỗi vị trí trong bài có hai câu: câu thứ hai dùng khi làm lại phần sai. */
export interface CaseFile {
  reading: { title: string; paragraphs: string[]; items: [Statement, Statement][] }
  interview: { lines: (Line & { who: 'theo' | 'hale' })[]; items: [ChoiceItem, ChoiceItem][] }
  gaps: { text: string; item: GapItem }[][]
  verdict: { q: string; options: { text: string; right: boolean; reply: string }[] }[]
  writing: { chart: ChartData; prompt: string; placeholder: string; suggest: string[]; samples: string[] }
  air: { prompt: string; cues: string[]; model: Line }
  tape: string
  /** `close` dùng khi chưa có bài của người chơi. */
  front: { dateline: string; headline: string; deck: string; lede: string; close: string; caption: string }
  ending: { complete: string[]; incomplete: string; secret: { audio: string[]; lines: string[]; vi: string } }
}

/** Chữ in sẵn trên tờ báo, phong bì và vài câu dẫn đổi theo thứ tiếng đang học. */
export interface Paper {
  name: string
  game: string
  edition: [string, string]
  price: [string, string]
  place: string
  city: string
  /** Chữ in trước và sau số báo. */
  issueNo: [string, string]
  /** Chữ luôn nhô cao trong các mẩu giấy nặc danh: đó là manh mối. */
  raised: string
  corrected: string
  weather: string
  byline: string
  envelope: [string, string, string]
  cancel: string
  postage: string
  /** Vụ án và cây cầu, gọi theo tiếng Việt. */
  caseName: string
  verdicts: Record<TFNG, string>
  tfHelp: string
  openHint: string
  typeHelp?: string
}

export type Lang = 'en' | 'zh'
/** Do tools/timing.py đo: `e` là độ to (một chữ số hex mỗi 50 ms), `w` là lúc mỗi từ bắt đầu, tính bằng phần trăm giây. */
export interface Timing { e: string; w: number[] }
export interface Slip { find: RegExp; unless?: RegExp; tip: string }

/** Bối cảnh của khóa: cùng một vụ án, nhưng tên người, đồ vật trong phòng và lời trên nút đổi theo thời đại. */
export interface World {
  /** `said` là tên ghi trong lời thoại, viết bằng thứ tiếng đang học. */
  cast: Record<Exclude<CharacterId, 'caller'>, { name: string; said: string; job: string }>
  /** Viết ngay sau ngày và tháng. */
  year: string
  caseBrief: string
  air: { title: string; done: string; lamp: string; stage: string }
  call: { prop: 'phone' | 'bell'; alt: string; answer: string; ring: 'ring' | 'chime'; hint: string }
  record: { kind: 'tape' | 'scroll'; title: string; play: string }
  print: string
  sfx: string
  ribbon: string
}

/** Một khóa học: cùng cốt truyện, khác thứ tiếng và khác bối cảnh. */
export interface Course {
  lang: Lang
  /** Mã ngôn ngữ cho thuộc tính `lang` của HTML: chọn phông chữ và giọng đọc màn hình. */
  tag: string
  label: string
  joiner: string
  words: Word[]
  issues: Issue[]
  file: CaseFile
  paper: Paper
  voices: Record<string, Timing | undefined>
  /** Mỗi dòng: từ|cách đọc|nghĩa. */
  lexicon: string
  slips: Slip[]
  world: World
}
