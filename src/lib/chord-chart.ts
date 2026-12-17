import { expandTabsToSpaces } from './chord-editor'

function splitLines(value: string) {
  return value.replace(/\r\n?/g, '\n').split('\n')
}

export function buildChordChart(chords: string, lyrics: string) {
  const chordLines = splitLines(expandTabsToSpaces(chords))
  const lyricLines = splitLines(lyrics)
  const lineCount = Math.max(chordLines.length, lyricLines.length)

  return Array.from(
    { length: lineCount },
    (_, index) => `${chordLines[index] ?? ''}\n${lyricLines[index] ?? ''}`,
  ).join('\n')
}

export function parseChordChart(chart: string) {
  const lines = splitLines(chart)
  if (lines.length % 2 === 1 && lines.at(-1) === '') lines.pop()

  const chords: string[] = []
  const lyrics: string[] = []

  for (let index = 0; index < lines.length; index += 2) {
    chords.push(expandTabsToSpaces(lines[index] ?? ''))
    lyrics.push(lines[index + 1] ?? '')
  }

  return {
    chords: chords.join('\n'),
    lyrics: lyrics.join('\n'),
  }
}
