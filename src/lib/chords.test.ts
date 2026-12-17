import { describe, expect, it } from 'vitest'
import { buildChordChart, parseChordChart } from './chord-chart'
import { expandTabsToSpaces, insertTabAtSelection } from './chord-editor'
import { transposeChordProgression, transposeChordSymbol } from './chords'

describe('transposeChordSymbol', () => {
  it('transposes common chord qualities and seventh chords', () => {
    expect(transposeChordSymbol('Cmaj7', 2)).toBe('Dmaj7')
    expect(transposeChordSymbol('F#m7b5', 1)).toBe('Gm7b5')
    expect(transposeChordSymbol('Bb7sus4', 2, true)).toBe('C7sus4')
  })

  it('transposes slash-chord roots and bass notes', () => {
    expect(transposeChordSymbol('C/E', 2)).toBe('D/F#')
    expect(transposeChordSymbol('Bb/D', -2, true)).toBe('Ab/C')
  })

  it('uses the requested flat notation and handles negative semitones', () => {
    expect(transposeChordSymbol('C', 1, true)).toBe('Db')
    expect(transposeChordSymbol('C', -1)).toBe('B')
  })

  it('leaves non-chord tokens unchanged and preserves progression spacing', () => {
    expect(transposeChordSymbol('N.C.', 2)).toBe('N.C.')
    expect(transposeChordProgression('C  G/B\nAm7 Fmaj7', 2)).toBe('D  A/C#\nBm7 Gmaj7')
    expect(transposeChordProgression('C, G/B, Am7.', 2)).toBe('D, A/C#, Bm7.')
    expect(transposeChordProgression('C\t\t\tG\n\tAm7', 2)).toBe('D\t\t\tA\n\tBm7')
  })

  it('inserts a tab at the current selection so chords can be aligned', () => {
    expect(insertTabAtSelection('CG Am', 1, 1)).toEqual({ value: 'C   G Am', cursor: 4 })
    expect(insertTabAtSelection('C G Am', 1, 2)).toEqual({ value: 'C   G Am', cursor: 4 })
  })

  it('normalizes tab stops to the same spaces in editors and rendered charts', () => {
    expect(expandTabsToSpaces('G\t\tC\n\tAm7')).toBe('G       C\n    Am7')
  })

  it('converts between one chord-over-lyric editor and stored aligned lines', () => {
    const chart = buildChordChart('C\t\tG\nAm7', 'First line\nSecond line')
    expect(chart).toBe('C       G\nFirst line\nAm7\nSecond line')
    expect(parseChordChart(chart)).toEqual({
      chords: 'C       G\nAm7',
      lyrics: 'First line\nSecond line',
    })
  })

  it('adds empty chord rows when lyrics are pasted into the combined editor', () => {
    expect(buildChordChart('', 'First line\nSecond line')).toBe('\nFirst line\n\nSecond line')
  })
})
