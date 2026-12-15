# ShowKit site

Public website for [ShowKit](https://github.com/NunesDanielPT/launcher-catalog) and its apps, with an admin panel to edit everything. Portuguese and English.

Node 22, no dependencies. Content is a JSON file and images live in a folder, both in one Docker volume.

## Run it

```bash
ADMIN_PASSWORD='at-least-10-characters' docker compose up -d --build
```

The site answers on port `8096`, and the panel is at `/admin/`. The stack uses the external Docker network `networksv2026`; change it in `docker-compose.yml` if yours has another name.

| Variable | What it does |
|---|---|
| `ADMIN_PASSWORD` | First password. Only read on the first start. Change it later in the panel |
| `ADMIN_PASSWORD_RESET` | Set to `1` for one start to go back to `ADMIN_PASSWORD` if you forget the password, then remove it |
| `SITE_URL` | Public address, used in search results and share cards |
| `GITHUB_TOKEN` | Optional, raises the GitHub request limit |
| `PORT` | Host port, `8096` by default |

Without Docker: `ADMIN_PASSWORD=... node server.js`, then open `http://localhost:8080`.

## Admin panel

- Add, duplicate, hide, reorder and delete apps
- Edit texts in Portuguese and English, colours, icons, images, features, compatibility, requirements and shortcuts
- Edit the scroll animation steps, the network addresses, the weight of each app and the before/after image pairs
- Edit the home page, its sections, the filters and the compatibility list
- Live preview for desktop and phone. Nothing changes on the site until you publish
- Undo, drafts kept in the browser, and the last 60 published versions
- Import apps that are in the ShowKit catalog but not on the site yet

Versions, dates, release notes and installer links are read from GitHub Releases every 30 minutes.

## Files

| Path | What |
|---|---|
| `server.js` | Pages, API, sessions, GitHub releases |
| `clean.js` | Validates everything the panel saves, and merges content updates |
| `seed/` | Content and images used on the first start |
| `seed/base/` | Earlier editions of that content, one file per edition |
| `public/js/wall.js` | LED wall renderer (WebGL2) |
| `public/js/programs.js` | What plays on the LED wall for each app |
| `public/js/scenes.js` | Drawings that follow the scroll on each app page |
| `public/js/motion.js` | Animations on or off: follows the system, with a switch on the site |
| `public/js/demos.js` | Interactive demos |
| `public/admin/` | Admin panel |
| `test/` | `npm test` |

## Content updates

When a new version of this repo brings new texts or images, an installed site picks them up on the next start. Anything you changed, hid, reordered or deleted in the panel stays as you left it, and the previous content is kept under *Versões anteriores*.

To ship a new edition: copy the current `seed/content.json` to `seed/base/N.json`, where `N` is the next number, then edit `seed/content.json`.

## Backup

Everything is in the `showkit-site-data` volume: `content.json`, `media/` and `history/`.

Fonts: Anybody and Instrument Sans, both under the SIL Open Font License.

Created by **Daniel Nunes**, [github.com/NunesDanielPT](https://github.com/NunesDanielPT)
