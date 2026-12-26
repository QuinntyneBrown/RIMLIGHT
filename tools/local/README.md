# Local install

macOS only. Needs Node.js 22.15 or newer.

| Command | Result |
| --- | --- |
| `npm run build:local` | Installs dependencies if the lockfile changed, then builds `frontend/dist/` |
| `npm run install:local` | Builds, installs and checks [https://rimlight.local](https://rimlight.local/) |
| `npm run uninstall:local` | Removes everything below. Saved profiles stay in the browser. |

## What it adds

| Item | Location |
| --- | --- |
| Game, game server, room server and certificate | `~/Library/Application Support/RIMLIGHT/` |
| Server, started at login on loopback ports 4610 and 4611 | `~/Library/LaunchAgents/local.rimlight.serve.plist` |
| Certificate trust, for this account only | Login keychain |
| The name `rimlight.local` | A marked block in `/etc/hosts` |
| Ports 443 and 80 on `127.0.0.71` and `fd72:696d:6c69::1`, restored at startup | `/etc/pf.anchors/local.rimlight.forward` and `/Library/LaunchDaemons/local.rimlight.forward.plist` |

The game has its own loopback addresses, so it runs beside other local sites on port 443. Only this Mac can reach it, so Online rooms at rimlight.local join windows and browsers on this Mac. To play with other devices, run `npm start` from the repository root instead. The key that signed the certificate is deleted immediately, so the trusted certificate cannot vouch for any other site. The installer renews the certificate when fewer than 30 days remain.

Later installs show no dialogs unless one of these items has changed. The server log is `~/Library/Logs/RIMLIGHT.log`.
