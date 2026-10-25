# DakarLife

Mobile-first browser life simulation set in Dakar. The app runs as a complete local demo without credentials and is ready to connect to Supabase.

## Run

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` to enable Supabase. Apply `supabase/schema.sql` in the Supabase SQL editor. Without those variables, player actions persist in `localStorage` for an instant playable demo.

For an optimized local game with durable earned luxury progression, run `npm run build` followed by `npm run start:local`. Open `/game` and choose **La belle vie** for 40 challenges, the collection and leaderboards. See [the economy and deployment guide](docs/progression-economy.md) for the additional Supabase migration, Wave setup, reward rules and browser checks. Real payments are disabled in local mode.

## Furniture studio

Open /dev/furniture to browse 94 furnishings with model thumbnails, arrange a room, and save it to the project with **Save room**. **Codex** uses your own local Codex CLI sign-in for reviewed, undoable layout and finish changes. See [partner setup and studio controls](docs/furniture-studio.md).

Homes have connected, furnished rooms and a roofless indoor camera. See [home controls and layout](docs/home-interiors.md), or open `/dev/home` for a preview.

## Production notes

- Never expose the Wave secret in the browser. Create checkout sessions in a server route and credit VCFA only after a signed webhook is verified.
- Schedule needs decay and daily rent with Supabase Cron or a server-side job. The UI values are intentionally local in demo mode.
- RLS is included for player-owned records. Add rate limits and content moderation before opening chat publicly.
