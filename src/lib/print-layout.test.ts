import { describe, expect, it } from 'vitest'
import { estimatePrintFontSize } from './print-layout'
import type { SongSection } from './song-sections'

const verse: SongSection = {
  id: 'verse-1',
  type: 'Verse 1',
  chords: 'C       G\nAm      F',
  lyrics: 'Short line\nAnother line',
}

describe('estimatePrintFontSize', () => {
  it('uses a larger font for short songs and reduces it for long lines', () => {
    const shortSongSize = estimatePrintFontSize([verse], 'lyrics-and-chords')
    const longLine = {
      ...verse,
      chords: '',
      lyrics: 'A lyric line that is long enough to need a smaller printed font size'.repeat(2),
    }

    expect(shortSongSize).toBeGreaterThan(estimatePrintFontSize([longLine], 'lyrics-only'))
    expect(shortSongSize).toBeLessThanOrEqual(20)
  })

  it('accounts for the extra chord rows when choosing a print size', () => {
    const withChords = estimatePrintFontSize([verse], 'lyrics-and-chords')
    const lyricsOnly = estimatePrintFontSize([verse], 'lyrics-only')

    expect(withChords).toBeLessThanOrEqual(lyricsOnly)
  })

  it('reduces the font size when a song has many lines', () => {
    const longSong = {
      ...verse,
      chords: Array(24).fill('C').join('\n'),
      lyrics: Array(24).fill('A lyric line').join('\n'),
    }

    expect(estimatePrintFontSize([longSong], 'lyrics-and-chords')).toBeLessThan(
      estimatePrintFontSize([verse], 'lyrics-and-chords'),
    )
  })
})
