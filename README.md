# DakarLife

Mobile-first browser life simulation set in Dakar. The app runs as a complete local demo without credentials and is ready to connect to Supabase.

Open **Ma vie à Dakar** in the game for six career paths, mentor stories, owned businesses, recurring neighborhood events, personal/community projects and shared home visits. This expansion saves in your browser; friends exchange home invitations for asynchronous visits and project help. See [the journey guide](docs/dakar-journey.md) for rules and validation.

## Run

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` to enable Supabase. Apply `supabase/schema.sql` in the Supabase SQL editor. Without those variables, player actions persist in `localStorage` for an instant playable demo.

For an optimized local game with durable earned luxury progression, run `npm run build` followed by `npm run start:local`. Open `/game` and choose **La belle vie** for 40 challenges, the collection and leaderboards. See [the economy and deployment guide](docs/progression-economy.md) for the additional Supabase migration, Wave setup, reward rules and browser checks. Real payments are disabled in local mode.

## Production notes

- Never expose the Wave secret in the browser. Create checkout sessions in a server route and credit VCFA only after a signed webhook is verified.
- Schedule needs decay and daily rent with Supabase Cron or a server-side job. The UI values are intentionally local in demo mode.
- RLS is included for player-owned records. Add rate limits and content moderation before opening chat publicly.

Cumulative branch changes versus main: [docs/branch-changes.md](docs/branch-changes.md).
