export const SONG_SECTION_TYPES = [
  'Intro',
  'Verse 1',
  'Verse 2',
  'Verse 3',
  'Pre-Chorus',
  'Chorus',
  'Bridge',
  'Outro',
] as const

export type SongSectionType = (typeof SONG_SECTION_TYPES)[number]

export type SongSection = {
  id: string
  type: SongSectionType
  chords: string
  lyrics: string
}

export function createSongSection(type: SongSectionType): SongSection {
  return {
    id: crypto.randomUUID(),
    type,
    chords: '',
    lyrics: '',
  }
}

export function getSongSections(song: { lyrics: string; sections: SongSection[] }): SongSection[] {
  if (Array.isArray(song.sections) && song.sections.length > 0) {
    return song.sections
  }

  return song.lyrics.trim()
    ? [{ id: 'legacy-verse-1', type: 'Verse 1', chords: '', lyrics: song.lyrics }]
    : []
}
