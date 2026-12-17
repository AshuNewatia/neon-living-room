# Neon Living Room

An audio-reactive isometric living room for [Lively Wallpaper](https://github.com/rocksdanister/lively) (Windows).
A 3D room that reacts to your music, with a clean glass HUD, a radial visualizer, soft background lights and on-screen media controls.

![preview](2mlhvoxr.gif)

## Features

- **Audio visualizer**: a radial ring of bars behind the room plus a mirrored spectrum along the bottom edge
- **Background lights**: soft drifting glows that pulse with the beat
- **Now-playing card** (bottom left): album art, title, artist and **play/pause and next buttons**
- **Clock and date** (top right), plus the live clock on the in-room screen
- **Adaptive colours**: the accent, background and room light follow the album art, or pick Arctic, Violet, Solar or Emerald
- **TV and soundbar** react to the current track and its colours
- **Mouse parallax** that respects your camera angle sliders
- Settings panel (gear, bottom right) that remembers your choices

## Install

1. Install [Lively Wallpaper](https://github.com/rocksdanister/lively).
2. Download the latest zip from the **Releases** page.
3. In Lively: **Add wallpaper (+) → Choose file**, select the zip.
4. Set it as your wallpaper. For now-playing info and audio reactivity, Lively's audio and system now-playing options must be on (the wallpaper requests them automatically).

## Media buttons (play/pause, next)

Lively does not let wallpapers control other apps, so the buttons use a tiny local helper that presses the standard Windows media keys.

1. Copy `media-helper.ps1` and `START-media-helper.bat` to a permanent folder (for example `C:\NeonHelper`).
2. Double-click `START-media-helper.bat`. It runs hidden in the background.
3. In Lively: **Settings → Wallpaper → Input → Mouse**, so clicks reach the wallpaper.
4. Optional: put a shortcut to the `.bat` in `shell:startup` to run it at every login.

The helper only listens on `127.0.0.1:8777` (your own PC) and only sends Play/Pause, Next and Previous keys. Read `media-helper.ps1`, it's short. If the helper isn't running, clicking a button shows a reminder.

## Controls

| Key | Action |
| --- | --- |
| `H` | Show / hide the overlay |
| `O` | Open / close settings |
| `Esc` | Close settings |

Camera angle, zoom, FPS cap and music-light intensity are also available in Lively's own wallpaper settings.

## Customising

- Colours and palettes: `js/hud.js` (`themes`, `applyAccent`)
- Layout and style: `styles/hud.css`
- 3D scene and music light: `index.html`

## Credits and licences

- Original wallpaper, room integration and runtime by [rocksdanister](https://github.com/rocksdanister/audio-visualizer-wallpaper) (MIT)
- *Low Poly Isometric - Room* 3D model, [CGTrader royalty-free licence](https://www.cgtrader.com/pages/terms-and-conditions#royalty-free-license)
- Photos by Zetong Li and Dids from Pexels
- [three.js](https://threejs.org), [Color Thief](https://lokeshdhakar.com/projects/color-thief/)

The code is MIT licensed, see [`LICENSE`](LICENSE) and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Third-party assets keep their own licences, which are listed there.

This is an independent fan modification, not an official release.