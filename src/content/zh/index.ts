import type { Course } from '../types'
import { CASE } from './casefile.ts'
import { ISSUES } from './issues.ts'
import { LEXICON } from './lexicon.ts'
import { PAPER } from './paper.ts'
import { SLIPS } from './slips.ts'
import { VOICES } from './voices.ts'
import { WORDS } from './words.ts'
import { WORLD } from './world.ts'

export const COURSE: Course = {
  lang: 'zh', tag: 'zh-Hans', label: 'tiếng Trung', joiner: '',
  words: WORDS, issues: ISSUES, file: CASE, paper: PAPER, voices: VOICES, lexicon: LEXICON, slips: SLIPS, world: WORLD,
}
