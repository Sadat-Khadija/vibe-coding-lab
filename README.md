# Vibe Coding Lab

A tiny browser app that helps you set a vibe (energy, mood, focus) and get a three-step micro-plan you can finish. You can pin vibes you like and reload them later; everything stays local to your browser.

## What it does
- Pick energy (1–10), mood, and focus mode.
- Type a short intention and generate a tailored plan with time estimates.
- See an animated vibe card with live meter and clock.
- Pin favorite vibes to a local stack and reload them instantly.

## Tech
- Plain HTML + CSS + vanilla JS.
- LocalStorage for pinned vibes (no backend).

## Run it
1. Clone or download this folder.
2. Open `index.html` in any modern browser.
3. No build, no install steps needed.

## File map
- `index.html` — layout and structure.
- `style.css` — visual design and responsive styles.
- `script.js` — vibe generation, pinning, and UI logic.

## Build/extend guide
- UI tweaks: adjust colors, spacing, or layout in `style.css`.
- Plan logic: edit focus/mood copy or timing in `script.js` (`focusData` and `moodMap`).
- Persistence: LocalStorage is wrapped with `safeSet`/`safeGet`; swap these for API calls if you add a backend.
- Components: Everything is small functions; add new chip groups or meters by following the existing event wiring in `init()` and `attachChipHandlers()`.

## Notes
- Pins are local-only; clearing browser storage will remove them.
- Works offline after the first load (just static files).



