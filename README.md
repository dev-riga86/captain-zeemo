# Captain Zeemo

Home of the **Captain Zeemo** game series. Everything is original, kid-safe, and uses only our own or properly licensed art and audio.

## Layout

| Folder | What's in it |
|---|---|
| `zero-chill/` | **Captain Zeemo: Zero Chill**, the first game (Phaser 4 + TypeScript + Vite, PWA, landscape) |
| `assets/` | Shared, web-ready assets for every game: logo, character art, app icons, fonts |
| `art-source/` | Full-size masters (Higgsfield generations, code-drawn icon sources) |
| `docs/` | Requirements, ideas notebook, asset inventory |
| `prototype/` | The original single-file feel prototype (reference for tuning) |

## Run Zero Chill locally

```bash
cd zero-chill
npm install
npm run dev        # open the printed URL on your phone (same Wi-Fi), landscape
npm run build      # type-check + production build into zero-chill/dist
```

Controls: arrows or A/D to move, Space/W/Up to jump (tap again in the air for the spring double jump), X/B/Shift to bark, Esc/P to pause, M to mute. On phones, use the on-screen buttons.

## Deploying (Vercel)

Import this repo in Vercel and set **Root Directory** to `zero-chill`. Keep "Include files outside the root directory" on, because the build copies `../assets` into `dist/shared/`.

## Notes

- Game logic (`zero-chill/src/core/`) has no Phaser dependency, so it can be unit-tested and reused.
- The character, enemy and room art in the game is still the code-drawn placeholder from the prototype (`zero-chill/src/art/`). It gets swapped for approved felt-and-paper art in asset Batch 2.
- Fredoka font: SIL Open Font License (`assets/fonts/Fredoka-OFL.txt`).
