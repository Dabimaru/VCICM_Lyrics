import {
  useEffect,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { Link } from 'react-router-dom'
import SongChart from '../components/SongChart'
import { ADMIN_AUTH_EMAIL, ADMIN_USERNAME, getAuthEmailForUsername } from '../lib/admin-auth'
import { buildChordChart, parseChordChart } from '../lib/chord-chart'
import { insertTabAtSelection } from '../lib/chord-editor'
import {
  createSongSection,
  getSongSections,
  SONG_SECTION_TYPES,
  type SongSection,
  type SongSectionType,
} from '../lib/song-sections'
import type { Song } from '../lib/database.types'
import { supabase } from '../lib/supabase'

const SONG_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const

type EditableSongSection = SongSection & { chart: string }

function createEditableSongSection(type: SongSectionType): EditableSongSection {
  return { ...createSongSection(type), chart: '' }
}

function handleChordTabKeyDown(
  event: KeyboardEvent<HTMLTextAreaElement>,
  value: string,
  onChange: (value: string) => void,
) {
  if (event.key !== 'Tab' || event.shiftKey) return

  event.preventDefault()
  const textarea = event.currentTarget
  const { selectionStart, selectionEnd } = textarea
  const insertion = insertTabAtSelection(value, selectionStart, selectionEnd)
  onChange(insertion.value)
  window.requestAnimationFrame(() => {
    textarea.setSelectionRange(insertion.cursor, insertion.cursor)
  })
}

function handleChartPaste(
  event: ClipboardEvent<HTMLTextAreaElement>,
  chart: string,
  onChange: (value: string) => void,
) {
  const pastedText = event.clipboardData.getData('text/plain')
  const textarea = event.currentTarget
  const replacesEntireChart =
    textarea.selectionStart === 0 && textarea.selectionEnd === textarea.value.length

  if (!pastedText || (chart.trim() && !replacesEntireChart)) return

  event.preventDefault()
  const lyrics = pastedText.replace(/\r\n?/g, '\n').replace(/\n$/, '')
  onChange(buildChordChart('', lyrics))
  window.requestAnimationFrame(() => textarea.setSelectionRange(0, 0))
}

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(Boolean(supabase))
  const configured = Boolean(supabase)
  const [songs, setSongs] = useState<Song[]>([])
  const [songsLoading, setSongsLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [title, setTitle] = useState('')
  const [songKey, setSongKey] = useState('C')
  const [sections, setSections] = useState<EditableSongSection[]>(() => [
    createEditableSongSection('Verse 1'),
  ])
  const [newSectionType, setNewSectionType] = useState<SongSectionType>('Verse 1')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false)
      return
    }

    let active = true

    void supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return
        if (sessionError) setError(sessionError.message)
        setSession(data.session)
        setAuthLoading(false)
      })
      .catch((sessionError: unknown) => {
        if (!active) return
        setError(sessionError instanceof Error ? sessionError.message : 'Could not load session.')
        setAuthLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setError(null)
      setAuthLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!session || session.user.email?.toLowerCase() !== ADMIN_AUTH_EMAIL || !client) {
      setSongs([])
      return
    }

    let active = true

    async function loadSongs(client: NonNullable<typeof supabase>) {
      setSongsLoading(true)
      const { data, error: queryError } = await client
        .from('songs')
        .select('*')
        .order('title', { ascending: true })

      if (!active) return

      if (queryError) {
        setError(queryError.message)
      } else {
        setSongs(data ?? [])
      }
      setSongsLoading(false)
    }

    void loadSongs(client)

    return () => {
      active = false
    }
  }, [session, refreshKey])

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    setBusy(true)
    setError(null)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: getAuthEmailForUsername(username),
      password,
    })
    if (signInError) setError(signInError.message)
    setBusy(false)
  }

  async function handleSignOut() {
    if (!supabase) return
    setBusy(true)
    setError(null)
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) setError(signOutError.message)
    setBusy(false)
  }

  function resetForm() {
    setTitle('')
    setSongKey('C')
    setSections([createEditableSongSection('Verse 1')])
    setEditingId(null)
  }

  function updateSection(id: string, updates: Partial<Omit<EditableSongSection, 'id'>>) {
    setSections((current) =>
      current.map((section) => (section.id === id ? { ...section, ...updates } : section)),
    )
  }

  function addSection() {
    setSections((current) => [...current, createEditableSongSection(newSectionType)])
  }

  function moveSection(id: string, direction: -1 | 1) {
    setSections((current) => {
      const currentIndex = current.findIndex((section) => section.id === id)
      const targetIndex = currentIndex + direction
      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= current.length) return current

      const reordered = [...current]
      const currentSection = reordered[currentIndex]
      reordered[currentIndex] = reordered[targetIndex]
      reordered[targetIndex] = currentSection
      return reordered
    })
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    const savedSections = sections.map(({ chart, ...section }) => ({
      ...section,
      ...parseChordChart(chart),
    }))
    const compiledLyrics = savedSections
      .map((section) => section.lyrics)
      .filter((sectionLyrics) => sectionLyrics.trim())
      .join('\n\n')

    if (!title.trim()) {
      setError('Enter a song title before saving.')
      return
    }

    if (!compiledLyrics.trim()) {
      setError('Add lyrics to at least one section before saving.')
      return
    }

    setBusy(true)
    setError(null)
    setNotice(null)
    const song = {
      title: title.trim(),
      song_key: songKey,
      sections: savedSections,
      lyrics: compiledLyrics,
    }
    const result = editingId
      ? await supabase.from('songs').update(song).eq('id', editingId).select('id').single()
      : await supabase.from('songs').insert(song).select('id').single()

    if (result.error) {
      setError(result.error.message)
    } else {
      setNotice(editingId ? 'Song updated.' : 'Song added.')
      resetForm()
      setRefreshKey((key) => key + 1)
    }
    setBusy(false)
  }

  async function handleDelete(song: Song) {
    if (!supabase || !window.confirm(`Delete “${song.title}”? This cannot be undone.`)) return

    setBusy(true)
    setError(null)
    setNotice(null)
    const { error: deleteError } = await supabase.from('songs').delete().eq('id', song.id)

    if (deleteError) {
      setError(deleteError.message)
    } else {
      if (editingId === song.id) resetForm()
      setNotice('Song deleted.')
      setRefreshKey((key) => key + 1)
    }
    setBusy(false)
  }

  function beginEdit(song: Song) {
    setEditingId(song.id)
    setTitle(song.title)
    setSongKey(song.song_key)
    const savedSections = getSongSections(song)
    setSections(
      savedSections.length > 0
        ? savedSections.map((section) => ({
            ...section,
            id: section.id || crypto.randomUUID(),
            chart: buildChordChart(section.chords, section.lyrics),
          }))
        : [createEditableSongSection('Verse 1')],
    )
    setNotice(null)
    setError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const previewSections = sections.map(({ chart, ...section }) => ({
    ...section,
    ...parseChordChart(chart),
  }))

  return (
    <main className="min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3 no-underline">
          <span className="grid size-10 place-items-center rounded-full bg-[#386e5b] text-sm font-bold tracking-wide text-white">
            V
          </span>
          <span className="text-sm font-semibold tracking-[0.12em] text-[#292923]">
            VCICM <span className="font-normal text-[#77766e]">LYRICS</span>
          </span>
        </Link>
        <Link to="/" className="text-sm font-medium text-[#557460] hover:text-[#2e604c]">
          Back to songbook
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <div className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#8b7651]">
            Songbook tools
          </p>
          <h1 className="font-serif text-4xl tracking-tight text-[#25251f]">Admin</h1>
        </div>

        {!configured ? (
          <div className="max-w-xl rounded-2xl border border-[#e7e5dd] bg-white p-6 text-sm leading-6 text-[#77766e]">
            Supabase is not configured. Add the project URL and public anon key to your environment
            file, then follow the setup steps in the README.
          </div>
        ) : authLoading ? (
          <p className="text-sm text-[#77766e]">Checking admin session…</p>
        ) : !session ? (
          <form
            onSubmit={handleSignIn}
            className="max-w-md rounded-2xl border border-[#e7e5dd] bg-white p-6 shadow-[0_12px_40px_-32px_rgba(47,54,45,0.35)] sm:p-8"
          >
            <h2 className="font-serif text-2xl text-[#292923]">Admin sign in</h2>
            <p className="mt-2 text-sm leading-6 text-[#77766e]">
              Sign in with the admin account provided for this songbook.
            </p>
            <label htmlFor="admin-username" className="mt-6 block text-sm font-medium text-[#55554e]">
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#e7e5dd] bg-[#faf9f6] px-3.5 py-3 text-sm outline-none focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
            />
            <label
              htmlFor="admin-password"
              className="mt-4 block text-sm font-medium text-[#55554e]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#e7e5dd] bg-[#faf9f6] px-3.5 py-3 text-sm outline-none focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
            />
            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-[#fff3f0] p-3 text-sm text-[#9a3e32]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="mt-6 w-full rounded-xl bg-[#386e5b] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2f604e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        ) : session.user.email?.toLowerCase() !== ADMIN_AUTH_EMAIL ? (
          <div className="max-w-md rounded-2xl border border-[#e7e5dd] bg-white p-6">
            <p role="alert" className="text-sm leading-6 text-[#9a3e32]">
              This account is not authorized to manage the songbook.
            </p>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={busy}
              className="mt-5 rounded-xl border border-[#e7e5dd] px-4 py-2 text-sm font-medium text-[#68675f] hover:border-[#c8c6bc] disabled:opacity-60"
            >
              Sign out
            </button>
          </div>
        ) : (
          <>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <section className="rounded-2xl border border-[#e7e5dd] bg-white p-5 shadow-[0_12px_40px_-32px_rgba(47,54,45,0.35)] sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl text-[#292923]">
                    {editingId ? 'Edit song' : 'Add a song'}
                  </h2>
                  <p className="mt-1 text-xs text-[#89877f]">{ADMIN_USERNAME}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={busy}
                  className="rounded-full border border-[#e7e5dd] px-3 py-2 text-xs font-medium text-[#68675f] hover:border-[#c8c6bc] disabled:opacity-60"
                >
                  Sign out
                </button>
              </div>

              <form onSubmit={(event) => void handleSave(event)}>
                <label htmlFor="song-title" className="block text-sm font-medium text-[#55554e]">
                  Song title
                </label>
                <input
                  id="song-title"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#e7e5dd] bg-[#faf9f6] px-3.5 py-3 text-sm outline-none focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
                />
                <label htmlFor="song-key" className="mt-4 block text-sm font-medium text-[#55554e]">
                  Original key
                </label>
                <select
                  id="song-key"
                  value={songKey}
                  onChange={(event) => setSongKey(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#e7e5dd] bg-[#faf9f6] px-3.5 py-3 text-sm outline-none focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
                >
                  {SONG_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>

                <div className="mt-6 space-y-4">
                  {sections.map((section, index) => (
                    <section
                      key={section.id}
                      className="rounded-xl border border-[#e7e5dd] bg-[#fdfcf9] p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <label
                          htmlFor={`section-type-${section.id}`}
                          className="text-sm font-semibold text-[#383831]"
                        >
                          Section {index + 1}
                        </label>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => moveSection(section.id, -1)}
                            disabled={busy || index === 0}
                            aria-label={`Move ${section.type} up`}
                            className="text-xs font-medium text-[#68675f] hover:text-[#386e5b] disabled:opacity-40"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(section.id, 1)}
                            disabled={busy || index === sections.length - 1}
                            aria-label={`Move ${section.type} down`}
                            className="text-xs font-medium text-[#68675f] hover:text-[#386e5b] disabled:opacity-40"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSections((current) =>
                                current.filter((currentSection) => currentSection.id !== section.id),
                              )
                            }
                            disabled={busy}
                            className="text-xs font-medium text-[#9a3e32] hover:underline disabled:opacity-60"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      <select
                        id={`section-type-${section.id}`}
                        value={section.type}
                        onChange={(event) => {
                          const type = SONG_SECTION_TYPES.find(
                            (sectionType) => sectionType === event.target.value,
                          )
                          if (type) updateSection(section.id, { type })
                        }}
                        className="mt-2 w-full rounded-lg border border-[#e7e5dd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
                      >
                        {SONG_SECTION_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <label
                        htmlFor={`section-chart-${section.id}`}
                        className="mt-4 block text-xs font-semibold uppercase tracking-wide text-[#386e5b]"
                      >
                        Chords + lyrics
                      </label>
                      <p className="mt-1 text-xs leading-5 text-[#89877f]">
                        Paste lyrics here. Blank chord rows are added above each line; press Tab to
                        position chords.
                      </p>
                      <textarea
                        id={`section-chart-${section.id}`}
                        rows={Math.max(8, section.chart.split('\n').length)}
                        value={section.chart}
                        onChange={(event) =>
                          updateSection(section.id, { chart: event.target.value })
                        }
                        onKeyDown={(event) =>
                          handleChordTabKeyDown(event, section.chart, (chart) =>
                            updateSection(section.id, { chart }),
                          )
                        }
                        onPaste={(event) =>
                          handleChartPaste(event, section.chart, (chart) =>
                            updateSection(section.id, { chart }),
                          )
                        }
                        placeholder={'G\t\t\tC\nThe Lord bless you and keep you\nAm7\nMake His face shine'}
                        wrap="off"
                        spellCheck={false}
                        style={{ tabSize: 4 }}
                        className="mt-2 w-full resize-y whitespace-pre rounded-lg border border-[#e7e5dd] bg-white px-3 py-2.5 font-mono text-sm leading-6 outline-none focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
                      />
                    </section>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <label htmlFor="new-section-type" className="sr-only">
                    Section type to add
                  </label>
                  <select
                    id="new-section-type"
                    value={newSectionType}
                    onChange={(event) => {
                      const type = SONG_SECTION_TYPES.find(
                        (sectionType) => sectionType === event.target.value,
                      )
                      if (type) setNewSectionType(type)
                    }}
                    className="rounded-xl border border-[#e7e5dd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#8dac9d] focus:ring-2 focus:ring-[#dce9e2]"
                  >
                    {SONG_SECTION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addSection}
                    disabled={busy}
                    className="rounded-xl border border-[#cbd9d0] px-4 py-2.5 text-sm font-medium text-[#386e5b] hover:bg-[#edf3ef] disabled:opacity-60"
                  >
                    Add section
                  </button>
                </div>
                {error && (
                  <p role="alert" className="mt-4 rounded-xl bg-[#fff3f0] p-3 text-sm text-[#9a3e32]">
                    {error}
                  </p>
                )}
                {notice && (
                  <p role="status" className="mt-4 rounded-xl bg-[#edf3ef] p-3 text-sm text-[#2e604c]">
                    {notice}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-[#386e5b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2f604e] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add song'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      disabled={busy}
                      className="rounded-xl border border-[#e7e5dd] px-5 py-3 text-sm font-medium text-[#68675f] hover:border-[#c8c6bc]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="rounded-2xl border border-[#e7e5dd] bg-white p-5 shadow-[0_12px_40px_-32px_rgba(47,54,45,0.35)] sm:p-7 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
              <div className="mb-6 flex items-end justify-between gap-4 border-b border-[#eeece6] pb-5">
                <div className="min-w-0">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8b7651]">
                    Live preview
                  </p>
                  <h2 className="truncate font-serif text-2xl text-[#292923]">
                    {title.trim() || 'Song title preview'}
                  </h2>
                </div>
                <span className="shrink-0 rounded-full bg-[#f2f4ee] px-3 py-2 text-sm font-semibold text-[#386e5b]">
                  Key: {songKey}
                </span>
              </div>
              <SongChart sections={previewSections} songKey={songKey} />
            </section>
          </div>

          <section className="mt-6 rounded-2xl border border-[#e7e5dd] bg-white p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl text-[#292923]">Songbook</h2>
                <p className="mt-1 text-sm text-[#89877f]">{songs.length} songs</p>
              </div>
              {songsLoading && <span className="text-xs text-[#89877f]">Refreshing…</span>}
            </div>
            {songsLoading && songs.length === 0 ? (
              <p className="py-6 text-sm text-[#77766e]">Loading songs…</p>
            ) : songs.length === 0 ? (
              <p className="rounded-xl bg-[#faf9f6] px-4 py-6 text-sm leading-6 text-[#77766e]">
                No songs yet. Add the first song using the form.
              </p>
            ) : (
              <ul className="divide-y divide-[#eeece6]">
                {songs.map((song) => (
                  <li key={song.id} className="flex items-center justify-between gap-4 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#383831]">{song.title}</p>
                      <p className="mt-1 truncate text-xs text-[#89877f]">
                        {song.lyrics.replace(/\s+/g, ' ').slice(0, 100)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => beginEdit(song)}
                        disabled={busy}
                        className="rounded-lg border border-[#e7e5dd] px-3 py-2 text-xs font-medium text-[#55554e] hover:border-[#8dac9d] hover:text-[#386e5b] disabled:opacity-60"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(song)}
                        disabled={busy}
                        className="rounded-lg border border-[#f0dfda] px-3 py-2 text-xs font-medium text-[#9a3e32] hover:bg-[#fff3f0] disabled:opacity-60"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          </>
        )}
      </section>
    </main>
  )
}

export default AdminPage
