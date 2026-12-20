XX! Championship

XX! Championship is a community-driven Project SEKAI: Colorful Stage! multiplayer server for Sonolus.

It brings together competitive matches, seasonal tournaments, custom rooms, ranked play, player rankings, community announcements, and championship results in one place.

Links

- Sonolus Server: https://xx.axxia163292.workers.dev
- Server Website: https://xx.axxia163292.workers.dev
- Discord Community: https://discord.gg/9zgRFWaeU

Features

Multiplayer

Play with other Sonolus players in real-time multiplayer rooms.

- Custom Rooms for casual play and private sessions.
- Ranked Match rooms for competitive battles.
- Tournament Rooms for organized championship rounds.
- Live room status, player lists, selected charts, and results.
- PP-based or Ranked Match scoring, depending on the room mode.

Ranked Match

Compete in ranked battles and build your seasonal ranking.

- Ranked tiers from Master to Beginner.
- Official and custom chart pools.
- Chart difficulties from Hard to Append.
- Chart constants and rating information.
- Match outcomes, wins, losses, and player performance records.
- Seasonal player rankings and performance leaderboards.

Ranked Match scoring uses chart PP and match results. Battle points are calculated from Perfect, Great, and Good judgments, with Perfect count and combo used as tiebreakers.

XX! Championship

The server supports organized championship formats.

- Group Stage rooms.
- Final rooms with Upper and Middle Brackets, plus an independent Lower Bracket.
- The Middle Bracket is an optional second song set. Without it, Upper and Middle use the same songs.
- Manually assigned finals divisions based on qualification performance.
- Six-song Lower Bracket Finals held after the Upper and optional Middle Bracket rounds.
- Tournament rounds and warmups.
- Rewinds and freeplay rounds.
- Preconfigured championship chart pools.
- Round history and accumulated tournament scores.

Community

The community website provides features outside Sonolus.

- Announcements and news.
- Community posts.
- Published tournament results.
- Post likes and comments.
- Staff Chat for authorized staff members.
- Discord community access.

Charts and Content

Chart information and custom content are managed through Google Sheets and cached in Cloudflare R2.

- Custom level catalog.
- Playlists and chart metadata.
- Ranked Match chart pools.
- Chart constants, difficulty, and note count.
- Championship editions and chart selections.

Technology

XX! Championship runs on Cloudflare Workers.

- TypeScript server.
- Cloudflare Durable Objects for multiplayer rooms, lobby, chat, and ranking data.
- Cloudflare R2 for community content and cached server assets.
- Sonolus server API integration.
- Google Sheets content synchronization.
- Cloudflare observability, invocation logs, and traces.

Project Structure

- "src/index.ts" — Worker entry point, Sonolus API, website routes, community posts, server catalog, and refresh endpoints.
- "src/frontend.ts" — Community website rendering and configuration.
- "src/room.ts" — Multiplayer room state, tournament rounds, match results, and scoring.
- "src/lobby.ts" — Lobby state, community posts, and shared server data.
- "src/chat.ts" — Staff Chat persistence and messaging.
- "src/rankma-index.ts" — Ranked Match data storage and player ranking records.
- "src/ranking.ts" — Ranked Match PP, seasonal ranking, battle outcomes, and performance calculations.
- "src/pp.ts" — PP calculation.
- "src/scoring.ts" — Match scoring, result comparison, and tournament score rules.
- "src/sheets.ts" — Google Sheets import, chart metadata, custom levels, playlists, and ranked chart pools.
- "src/forms.ts" — Sonolus room creation forms and settings.
- "src/config.ts" — Server settings, scoring modes, tiers, staff handles, and championship configuration.
- "src/crypto.ts" — Sonolus signature verification and session token handling.
- "src/types.ts" — Shared TypeScript types.

Setup

Requirements:

- Node.js
- npm
- A Cloudflare account
- Cloudflare Workers and Durable Objects
- Cloudflare R2 buckets named "community" and "sonolus-assets"

Install dependencies:

npm install

Log in to Cloudflare:

npx wrangler login

Configure the session secret:

npx wrangler secret put SESSION_SECRET

Run locally:

npm run dev

Check TypeScript:

npm run check

Deploy:

npm run deploy

Ranked Asset Refresh

Ranked chart pools and related assets are refreshed through the protected "/refresh" endpoint.

The GitHub Actions workflow refreshes custom charts, official chart pools for each tier, and lobby assets on a scheduled basis.

Configure the "RANKING_ADMIN_KEY" GitHub Actions secret before running the refresh workflow.

Community

XX! Championship is built for the Sonolus and Project SEKAI community.

Join the Discord to follow announcements, participate in events, share results, and connect with other players.

https://discord.gg/9zgRFWaeU
## XX! Live

Open Championship → Live. The host (163292) gets the director controls and other accounts get the spectator view.
Each seasonal edition uses one program and recording across the last scheduled group and the scheduled finals brackets. Earlier groups are host-only local video productions; they cannot publish a public program. Test sessions use separate IDs, can use a public UntitledCharts chart, do not require a scheduled group, and never change official results.
The program has waiting artwork with schedule, roster and pool-format slides, song announcement, gameplay, waiting for results, results, standings and phase-results overview. Replay duration is inferred from loaded players; the public delayed replay targets five minutes from the original round start (estimated from the official completion time and measured replay duration). Earlier group videos can automatically continue through the replay rounds while recording. A participant can
request replay mode before the current round goes on air. Replay collection
requires the matching public leaderboard attempt and snapshots replay data in R2.

For live media, create a Cloudflare Realtime SFU application and configure Worker
secrets `REALTIME_APP_ID` and `REALTIME_APP_SECRET` (never commit these). In Studio,
choose 720p or 1080p, arrange up to six sources, then Start broadcast. All
spectators receive the single composed output. Record full broadcast saves the
same composition plus the audio mix locally; stop the recording to finalize it,
then download it. Starting a broadcast automatically starts a local recording; stopping the broadcast finalizes it. In Android the system file picker saves the recording.

Ultimate editions have one public live-only finals broadcast, with six slots (Winter, Spring, Summer, Fall, Loved, Ultimate). Eligible finalists are the X and Wildcard participants. Prepare the next song in the Ultimate multiplayer room, then use Reveal room song in Live Studio. The animated picker uses that room's actual selected chart; it does not draw an independent song. Test broadcasts use a configured chart or a seasonal test song without changing the official room. After the reveal, use New Music for the preview and Gameplay for the feeds. Results are taken from the room and accumulated as PP.

Android native screen capture uses MediaProjection and publishes 720p30 video
with a foreground notification. It does not publish internal game audio yet.
Handcams can send microphone audio. Replay program output mixes one shared song
track but not individual Watch-engine sound effects. iOS browser users can use
handcam or replays; system screen capture requires a signed native iOS extension.
Test actual mobile devices, WebRTC connections, canvas replay rendering, and
recording before an official event. Receiver buffers and per-source offsets help
align live streams but cannot guarantee frame-perfect gameplay synchronization.
