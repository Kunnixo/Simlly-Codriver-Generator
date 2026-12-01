# Simlly CoDriver Generator

Windows desktop application for recording and packaging custom rally co-driver samples for the V2 sound set.

## Run

1. Install .NET 10 Desktop Runtime, Node.js, FFmpeg and WebView2 Runtime.
2. Open `V2/CoDriverBuilder/Uruchom aplikację.bat`.

The launcher builds the WPF desktop host on first run. The app plays original samples, records and trims custom takes, reuses one recording across filename variants, and exports a ZIP package for the game.

## Project layout

- `V2/CoDriverBuilder` — Windows app, local Node server, and SIMLLY branding.
- `V2/Audio`, `V2/Plugins`, `V2/Katalog_V2` — source samples, configuration, and Polish command catalog needed by the generator.
- `build_v2_catalog.mjs` — catalog preparation script.

Generated takes in `V2/CoDriverBuilder/recordings` and ZIP exports in `V2/CoDriverBuilder/export` are local working data and should not be committed.
