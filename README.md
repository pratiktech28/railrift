# Railrift — Sunset Express

**[Play in your browser](https://railrift.vercel.app/)** · Three.js · WebGL 2 · JavaScript

Race along three elevated tracks above a city at sunset. Follow the coin trail and outrun the rail patrol. The rear-view mirror shows the chasing officer, the express and the gap in metres.

<p align="center"><a href="https://railrift.vercel.app/"><img src="cover.webp" width="480" alt="Railrift cover art with the runner and the express at sunset"></a></p>

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Start | Space or Play | Play |
| Switch tracks | ← / → or A / D | Swipe sideways |
| Jump | ↑, W or Space | Swipe up or tap the track |
| Slide | ↓ or S | Swipe down |
| Pause or resume | P or Escape | Pause or Resume |

Jump over pipes and low roadwork barriers, slide under shutters, lasers and signs, and switch tracks to avoid crates and trains. The officer starts just behind you. Clean running opens the gap faster as speed builds. A hit brings the officer close and turns the mirror red for nine seconds. Another unprotected hit during that window ends the run. A shield absorbs one hit. Turbo clears the danger timer and opens the gap faster.

## Score and soundtrack

Choose **Sunset** for shifting golden-hour light or **Neon** for a cool night run. Each metre scores one point and every earned coin adds ten points, including checkpoint bonuses. Spending coins on gear never reduces your record. The speed curve starts at 12.7 m/s and approaches 29 m/s before Turbo.

**Adrenaline** is an original 48-second drum-and-bass loop at 160 BPM. It loads during the menu and starts on Play. A cyan speaker ring indicates playback. Tap the speaker to mute or re-enable the music and effects together. A Retry label appears if playback fails. Pause freezes the beat, Resume continues it, and a fresh run starts from the downbeat.

## Rewards

- Earn 20 coins every 100 m, another 15 for a clean section and 60 extra at each 500 m milestone.
- Each gate has a nine-pickup trail. Purple gems replace one coin every fourth gate and pay 15 coins, or 30 with Double coins. A booster follows every second gate starting at gate three.
- Double coins doubles track pickups for nine seconds. Magnet attracts coins for eight seconds. Shield absorbs one hit. Turbo smashes through obstacles for five seconds.
- Open **Gear** to spend coins on Glacier (100), Voltage (300) or Gold rush (650). Switch from Auto to Sharp for a higher rendering resolution.
- Best score, distance, lighting, wallet, outfits and preferences are saved in the current browser for this site. Clearing site data clears progress.

## City rendering

Four original facade textures share one WebP atlas. The renderer starts with locally drawn windows, then replaces them with the detailed brick, glass, balcony and hotel textures after decoding. Roof equipment, balconies, rails and signals use instanced geometry across two repeating sections. Body parts and particles share draws by geometry and shading. The main camera and mirror share one transform update, and the mirror uses a simplified deck.

## Run locally

Use Node.js 22 or 24, npm, a POSIX shell and a browser with WebGL 2. The example uses Python 3 as a local static server.

```sh
git clone https://github.com/pratiktech28/railrift.git
cd railrift
npm ci
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost:8080](http://localhost:8080/). Rebuild after changing the source. You can also open the built `dist/index.html` with the other assets beside it.

## Verify changes

After building, run the Chromium checks for touch, keyboard, collision handling, rewards and saved gear.

```sh
node --test
npx playwright install chromium
npm test
node audio-check.cjs
```

For an existing Chromium install, set `CHROME_BIN` to its executable. The tests inject controls into an in-memory build so you can advance the game clock deterministically.

## Code map

| File | Responsibility |
| --- | --- |
| `main.js` | Input, fixed-step simulation, collisions, rewards and menus |
| `scoring.js`, `soundtrack.js` | Score calculation and background playback |
| `upgrades.js` | Speed curve, lane patterns, power-ups and outfits |
| `chase.js` | Police pursuit, recovery window and lane tracking |
| `world.js` | Track, character, trains, effects and rear-view camera |
| `graphics.js` | Worker rendering, frame queue and main-thread fallback |
| `index.html`, `style.css` | Responsive menus and HUD |
| `build.sh`, `pack.cjs` | Bundle JavaScript, inline styles and copy static assets |
| `qa.cjs`, `features.cjs` | Browser regression checks |

## Deployment

Use `npm run build` as the build command and `dist` as the static output directory. No API keys or backend are required. The build includes third-party engine and font notices in `dist/licenses.txt`.
