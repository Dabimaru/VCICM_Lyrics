# VCICM Lyrics

A simple lyrics songbook with a public, no-login browsing page and a Supabase-authenticated admin page for managing songs.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- Supabase Auth and Postgres
- Node.js for local development and builds

## Local development

1. Install Node.js 20.19+.
2. Install dependencies with `npm install`.
3. Sign in to the Supabase CLI with `npm run supabase:login`. Use a Supabase CLI access token, not the public browser key.
4. Link this workspace to the project with `npm run supabase:link`. The CLI needs the project's database password to link.
5. Apply the checked-in database migration with `npm run db:push`. This pushes it to the linked remote project and creates the `songs` table, its policies, and its update trigger; there is no need to paste SQL into the dashboard.
6. In Supabase Auth settings, disable public sign-ups. Create one confirmed admin user with the email `admin122026@vcicm-lyrics.invalid` and a strong password. The sign-in page accepts the username `admin122026` and maps it to this Auth email.
7. A local `.env.local` is configured for the supplied project. For a different project, copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to its URL and public anon/publishable key.
8. Start the app with `npm run dev`.

The public songbook is at `/`; the admin sign-in and song management screen is at `/admin`.

## Vercel deployment

The app includes this project's public Supabase URL and publishable key as fallbacks, so a Vercel build can connect to live songs without `.env.local`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel's project environment settings to override them for another project; changes take effect after a new deployment. The publishable key is intended for browser use and is protected by the database's row-level security. Never use a Supabase `service_role` key in this app.

Connect Vercel to the GitHub repository `Dabimaru/VCICM_Lyrics` with `main` as the production branch to deploy automatically on pushes.

## Song content

- Each song has an original key and an ordered set of sections: Intro, Verse 1–3, Pre-Chorus, Chorus, Bridge, and Outro. Admins can add, remove, reorder, and repeat these sections.
- Each section has one combined **Chords + lyrics** editor. Paste plain lyrics into an empty editor and it creates a blank chord row above each lyric line. Type chords on those rows and press **Tab** to align them horizontally. Chord symbols support qualities such as minor, major 7, dominant 7, diminished, suspended, and slash chords (for example `F#m7b5` or `G7/B`).
- The admin editor shows a live preview beside the form using the same layout as the public songbook.
- Public readers can transpose by semitone with the `−` and `+` buttons. The displayed key and chord progressions change together; saved chords remain unchanged.
- **Print lyrics + chords** and **Print lyrics only** open the browser print dialog for the selected song only, on A4 paper with 1-inch margins. The title is centered, lyrics remain left-aligned, and the print text size adapts to the song length and line width. Section labels are bold and chord colors are preserved where supported by the printer. Choose “Save as PDF” in the print destination to create a PDF.

## Security notes

- The app uses the Supabase public anon/publishable key in the browser. Row Level Security in [`supabase/migrations/20261217143000_create_songs.sql`](./supabase/migrations/20261217143000_create_songs.sql) allows public reads and restricts writes to authenticated sessions.
- The database write policies allow only the configured admin Auth email in `supabase/migrations/20261217144100_restrict_admin_writes.sql`; other authenticated accounts cannot manage songs.
- Keep public sign-ups disabled and use a strong, unique admin password. The UI checks the account and Supabase Auth validates the password; database RLS is the final write-access boundary.
- Never put a Supabase service-role key in the frontend or in a `VITE_` environment variable.
- Lyrics are rendered as plain text, not HTML.
- Existing songs are migrated into a Verse 1 section, and new key/section columns are added by `supabase/migrations/20261217150000_add_song_sections_and_keys.sql`.

## Commands

- `npm run dev` — local development server
- `npm run build` — type-check and create production build
- `npm run lint` — run Oxlint
- `npm run preview` — preview the production build
- `npm run supabase:login` — authenticate the Supabase CLI
- `npm run supabase:link` — link the local project to the configured Supabase project
- `npm run db:push` — apply pending migrations to the linked project
- `npm test` — run chord transposition tests

The browser publishable key cannot run database DDL. The one-time CLI login/link steps are required so the migration can be applied with database-level permissions.
