import { expandTabsToSpaces } from '../lib/chord-editor'
import { prefersFlatKey, transposeChordProgression } from '../lib/chords'
import type { SongSection } from '../lib/song-sections'

type SongChartProps = {
  sections: SongSection[]
  transposeSemitones?: number
  songKey?: string
}

function SongChart({
  sections,
  transposeSemitones = 0,
  songKey = 'C',
}: SongChartProps) {
  const preferFlats = prefersFlatKey(songKey)
  const visibleSections = sections.filter(
    (section) => section.chords.trim() || section.lyrics.trim(),
  )

  if (visibleSections.length === 0) {
    return (
      <p className="text-sm leading-6 text-[#89877f]">
        Paste lyrics into the editor to preview the song layout.
      </p>
    )
  }

  return (
    <div className="song-chart space-y-7">
      {visibleSections.map((section) => {
        const chordLines = expandTabsToSpaces(
          transposeChordProgression(section.chords, transposeSemitones, preferFlats),
        ).split('\n')
        const lyricLines = section.lyrics.replace(/\r\n?/g, '\n').split('\n')
        const lineCount = Math.max(chordLines.length, lyricLines.length)

        return (
          <section className="song-section" key={section.id}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#8b7651]">
              {section.type}
            </h3>
            {section.chords.trim() ? (
              <div className="overflow-x-auto">
                <div className="w-max min-w-full">
                  {Array.from({ length: lineCount }, (_, lineIndex) => {
                    const chordLine = chordLines[lineIndex] ?? ''
                    const lyricLine = lyricLines[lineIndex] ?? ''
                    const isBlankLine = !chordLine && !lyricLine

                    return (
                      <div
                        className={isBlankLine ? 'song-line-pair mb-3' : 'song-line-pair'}
                        key={lineIndex}
                      >
                        <div className="song-chord-line whitespace-pre font-mono text-sm font-semibold leading-6 text-[#386e5b]">
                          {chordLine || '\u00a0'}
                        </div>
                        <div className="song-lyric-line whitespace-pre font-mono text-sm leading-6 text-[#55554e]">
                          {lyricLine || '\u00a0'}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <p className="song-plain-lyrics whitespace-pre-wrap font-serif text-lg leading-9 text-[#55554e]">
                {section.lyrics}
              </p>
            )}
          </section>
        )
      })}
    </div>
  )
}

export default SongChart
