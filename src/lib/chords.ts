const NATURAL_NOTES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const CHORD_PATTERN = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?)(.*))?$/i

function pitchClass(note: string) {
  const [letter, accidental = ''] = note.toUpperCase().match(/^([A-G])([#B]?)$/)?.slice(1) ?? []
  if (!letter) return null

  const natural = NATURAL_NOTES[letter]
  return (natural + (accidental === '#' ? 1 : accidental === 'B' ? -1 : 0) + 12) % 12
}

function transposeNote(note: string, semitones: number, preferFlats: boolean) {
  const pitch = pitchClass(note)
  if (pitch === null) return note

  const transposed = (pitch + semitones % 12 + 12) % 12
  return (preferFlats ? FLAT_NOTES : SHARP_NOTES)[transposed]
}

export function prefersFlatKey(key: string) {
  return key.includes('b') || key === 'F'
}

export function transposeChordSymbol(
  chord: string,
  semitones: number,
  preferFlats = false,
) {
  if (semitones % 12 === 0) return chord

  const match = CHORD_PATTERN.exec(chord)
  if (!match) return chord

  const [, root, rootAccidental, quality, bass, bassAccidental, bassQuality = ''] = match
  const transposedRoot = transposeNote(`${root}${rootAccidental}`, semitones, preferFlats)

  if (!bass) return `${transposedRoot}${quality}`

  const transposedBass = transposeNote(`${bass}${bassAccidental}`, semitones, preferFlats)
  return `${transposedRoot}${quality}/${transposedBass}${bassQuality}`
}

export function transposeChordProgression(
  chords: string,
  semitones: number,
  preferFlats = false,
) {
  if (semitones % 12 === 0 || !chords) return chords
  return chords.replace(/\S+/g, (token) => {
    const punctuation = token.match(/^(.+?)([,;|.]+)$/)
    if (!punctuation) return transposeChordSymbol(token, semitones, preferFlats)

    return `${transposeChordSymbol(punctuation[1], semitones, preferFlats)}${punctuation[2]}`
  })
}
