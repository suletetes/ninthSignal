# Ninth Signal browser edition

[Play the public demo](https://ninth-signal.pages.dev/)

Open the link online once. Wait for **Offline ready** before disconnecting.
Pass the device between players or play all nine turns yourself. Open the
spectator link in the same browser profile to follow progress in a second tab.
After the ninth turn, **Export proof** downloads a JSON file that can be checked
from the repository root with `node scripts/verify.mjs path/to/ninth-signal.json`.

Each browser profile has its own IndexedDB mission and retains the latest
completed mission after handoff. Clearing site storage clears progress.
Different devices do not share a mission. The service worker caches the
interface and engine. The first visit and downloading updates require internet.

The browser generates and verifies answers locally. Its export checks internal
consistency, not authorship or tamper resistance. Use the local Node/SQLite
kiosk for operator access, event records, backups and server-side decisions.
The web build shares the UI and puzzle engine with that kiosk but has no
server API or administrator login.

## Rebuild

From this directory, run `npm ci` and `npm run build`. The build bundles
the browser adapter with the shared client and maps the engine's Node hash
interface to a browser SHA-256 library. Only publish the contents of
`web/dist` to the Cloudflare Pages project named `ninth-signal` on branch
`main`. Keep the repository root, data, development tools and test exports
outside the deployment.

## Live checks

With the matching Playwright Chromium installed, run
`npm test -- https://ninth-signal.pages.dev` after building. The script
compares the public JS with the build, plays a mission in an isolated profile,
simulates a network disconnect and runs the original CLI verifier on the
export. It also checks narrow-screen touch input and keyboard interaction.
Screenshots and test exports stay in the ignored artifacts directory.
