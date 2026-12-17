import { expandTabsToSpaces } from './chord-editor'
import type { SongSection } from './song-sections'

export type PrintMode = 'lyrics-and-chords' | 'lyrics-only'

const A4_CONTENT_WIDTH_POINTS = ((210 - 25.4 * 2) * 72) / 25.4
const A4_CONTENT_HEIGHT_POINTS = ((297 - 25.4 * 2) * 72) / 25.4
const MAX_PRINT_FONT_SIZE = 20
const MIN_PRINT_FONT_SIZE = 8

export function estimatePrintFontSize(sections: SongSection[], mode: PrintMode) {
  const visibleSections = sections.filter(
    (section) => section.chords.trim() || section.lyrics.trim(),
  )
  let lineRows = 0
  let longestLine = 1

  for (const section of visibleSections) {
    const lyricLines = section.lyrics.replace(/\r\n?/g, '\n').split('\n')
    const chordLines = expandTabsToSpaces(section.chords).split('\n')

    if (mode === 'lyrics-and-chords' && section.chords.trim()) {
      const chartLineCount = Math.max(lyricLines.length, chordLines.length)
      lineRows += chartLineCount * 2
      longestLine = Math.max(
        longestLine,
        ...lyricLines.map((line) => line.length),
        ...chordLines.map((line) => line.length),
      )
    } else {
      lineRows += lyricLines.length
      longestLine = Math.max(longestLine, ...lyricLines.map((line) => line.length))
    }
  }

  const reservedHeight = 58 + visibleSections.length * 18
  const availableHeight = Math.max(1, A4_CONTENT_HEIGHT_POINTS - reservedHeight)
  const heightLimitedSize = availableHeight / (Math.max(1, lineRows) * 1.3)
  const widthLimitedSize = A4_CONTENT_WIDTH_POINTS / (longestLine * 0.6)

  return Math.max(
    MIN_PRINT_FONT_SIZE,
    Math.floor(Math.min(MAX_PRINT_FONT_SIZE, heightLimitedSize, widthLimitedSize)),
  )
}
