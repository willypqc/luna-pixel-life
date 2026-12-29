# luna-pixel-life
## Luna Live V4

Run `python3 -m http.server 8100` and open http://localhost:8100.
The previous room is available at /classic.html.

The full-screen scene runs locally. Simulated viewers use preset Indonesian
replies. There is no shared chat server. Willy is the
demo viewer. Use !rain, !storm, !snow, !clear or !help. Weather changes
automatically every 3–6 minutes. Music and ambience start automatically when permitted, or after the first interaction. Use the speaker to mute.
The stage respects prefers-reduced-motion.

Smoke test in landscape and portrait. Send all four commands, wait for the
weather transition, check that rain fades out in clear weather, toggle sound
and verify the chat input remains visible.

### Cloudflare Workers AI
GitHub Pages runs lightweight scripted replies until a Worker URL is configured.
From the repository root run `sh backend/build.sh` then `npx wrangler deploy`
with a Workers Free account. The workers.dev site enables AI automatically.
To use it from GitHub Pages set the empty endpoint in live.js to the deployed
HTTPS URL ending in /chat. No browser API keys. When enabled, ordinary chat
and six recent exchanges go to Cloudflare. Commands stay local.
The Worker limits calls by IP. Use the free plan to avoid paid overages.
