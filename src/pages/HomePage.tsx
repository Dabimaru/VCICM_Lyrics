import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import SongChart from '../components/SongChart'
import { prefersFlatKey, transposeChordSymbol } from '../lib/chords'
import type { Song } from '../lib/database.types'
import { estimatePrintFontSize, type PrintMode } from '../lib/print-layout'
import { getSongSections } from '../lib/song-sections'
import { supabase } from '../lib/supabase'

function HomePage() {
  const [songs, setSongs] = useState<Song[]>([])
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [transposeSemitones, setTransposeSemitones] = useState(0)
  const [printMode, setPrintMode] = useState<PrintMode>('lyrics-and-chords')
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState<string | null>(null)
  const configured = Boolean(supabase)

  useEffect(() => {
    const client = supabase
    if (!client) {
      setLoading(false)
      return
    }

    let active = true

    async function loadSongs(client: NonNullable<typeof supabase>) {
      setLoading(true)
      const { data, error: queryError } = await client
        .from('songs')
        .select('*')
        .order('title', { ascending: true })

      if (!active) return

      if (queryError) {
        setError(queryError.message)
      } else {
        setSongs(data ?? [])
        setError(null)
      }
      setLoading(false)
    }

    void loadSongs(client)

    return () => {
      active = false
    }
  }, [])

  const filteredSongs = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return songs

    return songs.filter((song) => {
      const sectionText = getSongSections(song)
        .map((section) => `${section.type} ${section.chords} ${section.lyrics}`)
        .join(' ')
      return `${song.title} ${sectionText}`.toLocaleLowerCase().includes(query)
    })
  }, [search, songs])

  useEffect(() => {
    if (!filteredSongs.length) {
      setSelectedSongId(null)
      return
    }

    if (!filteredSongs.some((song) => song.id === selectedSongId)) {
      setSelectedSongId(filteredSongs[0].id)
    }
  }, [filteredSongs, selectedSongId])

  useEffect(() => {
    setTransposeSemitones(0)
  }, [selectedSongId])

  const selectedSong = filteredSongs.find((song) => song.id === selectedSongId)
  const selectedSections = selectedSong ? getSongSections(selectedSong) : []
  const preferFlats = selectedSong ? prefersFlatKey(selectedSong.song_key) : false
  const displayedKey = selectedSong
    ? transposeChordSymbol(selectedSong.song_key, transposeSemitones, preferFlats)
    : ''

  function printSong(mode: PrintMode) {
    setPrintMode(mode)
    window.requestAnimationFrame(() => window.print())
  }

  return (
    <main className={`min-h-screen ${printMode === 'lyrics-only' ? 'print-lyrics-only' : ''}`}>
      <header className="no-print mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link to="/" className="flex items-center gap-3 no-underline">
          <span className="grid size-10 place-items-center rounded-full bg-[#386e5b] text-sm font-bold tracking-wide text-white">
            V
          </span>
          <span className="text-sm font-semibold tracking-[0.12em] text-[#292923]">
            VCICM <span className="font-normal text-[#77766e]">LYRICS</span>
          </span>
        </Link>
        <Link
          to="/admin"
          className="rounded-full border border-[#dddbd3] px-4 py-2 text-sm font-medium text-[#55554e] transition hover:border-[#386e5b] hover:text-[#386e5b]"
        >
          Admin
        </Link>
      </header>

      <section className="print-page mx-auto max-w-7xl px-5 pb-12 pt-8 sm:px-8 sm:pt-14 lg:px-12">
        <div className="no-print mb-9 max-w-2xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#8b7651]">
            Songs for worship
          </p>
          <h1 className="font-serif text-4xl leading-tight tracking-tight text-[#25251f] sm:text-5xl">
            Sing together.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-[#77766e]">
            Find the words, follow along, and make every song part of the moment.
          </p>
        </div>

        <div className="print-layout grid gap-5 lg:grid-cols-[minmax(280px,0.78fr)_minmax(0,1.5fr)] print:block">
          <section className="no-print overflow-hidden rounded-2xl border border-[#e7e5dd] bg-white/80">
            <div className="border-b border-[#eeece6] p-4 sm:p-5">
              <label htmlFor="song-search" className="sr-only">
                Search songs and lyrics
              </label>
              <div className="relative">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#89877f]"
                >
                  <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" />
                  <path
                    d="m16 16 4 4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
                <input
                  id="song-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search songs, sections, or chords"
                  className="w-full rounded-xl border border-[#e7e5dd] bg-[#faf9f6] py-3 pl-10 pr-3 text-sm text-[#25251f] outline-none transition placeholder:text-[#aaa89f] focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
                />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#9a988e]">
                Songbook <span className="ml-1 font-normal tracking-normal">({songs.length})</span>
              </p>
            </div>

            <div className="max-h-[min(60vh,620px)] overflow-y-auto p-2">
              {loading ? (
                <p className="px-3 py-6 text-sm text-[#77766e]">Loading songs…</p>
              ) : error ? (
                <p role="alert" className="m-2 rounded-xl bg-[#fff3f0] p-3 text-sm text-[#9a3e32]">
                  Could not load songs: {error}
                </p>
              ) : !configured ? (
                <p className="px-3 py-6 text-sm leading-6 text-[#77766e]">
                  Connect a Supabase project to load the songbook. Setup instructions are in the
                  project README.
                </p>
              ) : filteredSongs.length === 0 ? (
                <p className="px-3 py-6 text-sm text-[#77766e]">
                  {songs.length ? 'No songs match your search.' : 'No songs have been added yet.'}
                </p>
              ) : (
                filteredSongs.map((song, index) => (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => setSelectedSongId(song.id)}
                    aria-pressed={song.id === selectedSongId}
                    className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                      song.id === selectedSongId
                        ? 'bg-[#edf3ef] text-[#2e604c]'
                        : 'text-[#55554e] hover:bg-[#f5f4ef]'
                    }`}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-xs text-[#8a887f]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{song.title}</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="size-4 shrink-0"
                    >
                      <path
                        d="m7.5 4 6 6-6 6"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                ))
              )}
            </div>
          </section>

          <section
            aria-live="polite"
            className="print-song min-h-[420px] rounded-2xl border border-[#e7e5dd] bg-white px-6 py-7 shadow-[0_12px_40px_-32px_rgba(47,54,45,0.35)] sm:px-10 sm:py-10 lg:min-h-[590px]"
            style={{
              '--print-font-size': `${estimatePrintFontSize(selectedSections, printMode)}pt`,
            } as CSSProperties}
          >
            {selectedSong ? (
              <>
                <div className="song-header mb-8 flex flex-wrap items-start justify-between gap-5 border-b border-[#eeece6] pb-6">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8b7651]">
                      VCICM songbook
                    </p>
                    <h2 className="font-serif text-3xl leading-tight tracking-tight text-[#292923] sm:text-4xl">
                      {selectedSong.title}
                    </h2>
                  </div>
                  <div className="no-print flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#f2f4ee] px-3 py-2 text-sm font-semibold text-[#386e5b]">
                      Key: {displayedKey}
                    </span>
                    <button
                      type="button"
                      aria-label="Transpose down one semitone"
                      title="Transpose down one semitone"
                      onClick={() => setTransposeSemitones((value) => value - 1)}
                      className="grid size-9 place-items-center rounded-full border border-[#dddbd3] text-lg text-[#55554e] hover:border-[#386e5b] hover:text-[#386e5b]"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      aria-label="Transpose up one semitone"
                      title="Transpose up one semitone"
                      onClick={() => setTransposeSemitones((value) => value + 1)}
                      className="grid size-9 place-items-center rounded-full border border-[#dddbd3] text-lg text-[#55554e] hover:border-[#386e5b] hover:text-[#386e5b]"
                    >
                      +
                    </button>
                    {transposeSemitones !== 0 && (
                      <button
                        type="button"
                        onClick={() => setTransposeSemitones(0)}
                        className="rounded-full px-3 py-2 text-xs font-medium text-[#77766e] hover:bg-[#f5f4ef]"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => printSong('lyrics-and-chords')}
                      className="rounded-full bg-[#386e5b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2f604e]"
                    >
                      Print lyrics + chords
                    </button>
                    <button
                      type="button"
                      onClick={() => printSong('lyrics-only')}
                      className="rounded-full border border-[#cbd9d0] px-4 py-2 text-sm font-semibold text-[#386e5b] hover:bg-[#edf3ef]"
                    >
                      Print lyrics only
                    </button>
                  </div>
                </div>
                <SongChart
                  sections={selectedSections}
                  transposeSemitones={transposeSemitones}
                  songKey={selectedSong.song_key}
                />
              </>
            ) : (
              <div className="grid min-h-[360px] place-items-center text-center">
                <p className="max-w-sm text-sm leading-6 text-[#89877f]">
                  {loading
                    ? 'Your songbook is on its way.'
                    : 'Choose a song from the list to see its lyrics here.'}
                </p>
              </div>
            )}
          </section>
        </div>
      </section>

      <footer className="no-print mx-auto flex max-w-7xl items-center justify-between border-t border-[#e7e5dd] px-5 py-5 text-xs text-[#929087] sm:px-8 lg:px-12">
        <span>VCICM Lyrics</span>
        <span>A songbook for the community</span>
      </footer>
    </main>
  )
}

export default HomePage
