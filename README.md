# EliteStocks TV

An IPTV player for Windows, built on [Tauri v2](https://tauri.app) and [mpv](https://mpv.io).

- Sign in with Xtream Codes, or add an M3U playlist (Stalker portals are also supported in Settings)
- Live TV with programme guide, movies and series with resume, DVR, multiview, sports and TV calendar
- Casting, phone remote and game controller support
- Low-end PC mode (Settings → Performance)

---

<details>
<summary>Building from Source</summary>

## Building from Source

### Prerequisites

- **Node.js** 20.x or higher
- **pnpm** 9.x or higher — install with `npm install -g pnpm` (the project specifies `9.1.0` via the `packageManager` field; if you have [corepack](https://nodejs.org/api/corepack.html) enabled, the correct version is used automatically)
- **Rust** (latest stable) — required for the Tauri backend. Install via [rustup](https://rustup.rs/)
- **Git**

**Windows additional requirements:**
- [Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) — required for Tauri's rendering engine
- Visual Studio 2022 with C++ build tools
- Windows 10 SDK

### Instructions

**1. Clone the repository**

```bash
git clone https://github.com/anuragrajpandey/ynotv.git
cd ynotv
```

**2. Install dependencies**

```bash
pnpm install
```

**3. Download mpv sidecar**

FFmpeg is downloaded automatically during the build step, but mpv (and yt-dlp) must be downloaded manually first:

```bash
bash scripts/download-mpv-tauri.sh
```

*(Optional)* If you also want to pre-download FFmpeg manually:
```bash
cd packages/app
node scripts/download-ffmpeg.js
cd ../..
```

**4. Run in development mode**

```bash
pnpm dev
```

This starts both the Vite UI dev server and the Tauri app concurrently.

**5. Build for production**

```bash
pnpm tauri build
```

Build output is located at:

```
packages/app/src-tauri/target/release/bundle/
```

> **Recovery builds**: if a user's database is too large and the app fails to
> start, there is a one-off database recovery screen (export → rebuild →
> import) that ships disabled by default. See [docs/recovery-build.md](docs/recovery-build.md)
> for how to enable it.

</details>

---

<details>
<summary>Data &amp; File Locations</summary>

Settings and the database (`elitestocks.db`) are in `%APPDATA%\com.elitestockstv.app\`; logs and the WebView profile are in `%LOCALAPPDATA%\com.elitestockstv.app\`. Data from earlier builds is moved there automatically on first launch.

</details>

---

<details>
<summary>Keyboard Shortcuts</summary>

## Keyboard Shortcuts

All shortcuts are fully customizable in Settings > Shortcuts.

### Playback

| Action | Default |
|---|---|
| Play / Pause | `Space` |
| Seek Forward | `Right Arrow` |
| Seek Backward | `Left Arrow` |
| Mute / Unmute | `M` |
| Select Subtitle (Modal) | `J` |
| Select Audio Track (Modal) | `A` |
| Toggle Fullscreen | `F` |
| Replay Last Stream | `Q` |

### Navigation

| Action | Default |
|---|---|
| Channel Up | `Up Arrow` |
| Channel Down | `Down Arrow` |

### Interface

| Action | Default |
|---|---|
| Toggle Live TV (Guide + Categories) | `L` |
| Toggle Guide | `G` |
| Toggle Categories | `C` |
| Toggle DVR | `R` |
| Toggle Sports | `U` |
| Toggle TV Calendar | `T` |
| Toggle Settings | `,` |
| Show / Hide Stats | `I` |
| Focus Search | `S` |
| Toggle EPG View Layout | `E` |
| Close / Back | `Esc` |

### Layout

| Action | Default |
|---|---|
| Layout: Main View | `1` |
| Layout: Picture in Picture | `2` |
| Layout: Big + Bottom Bar | `3` |
| Layout: 2×2 Grid | `4` |

</details>

---

## Disclaimer

EliteStocks TV is a media player only. It does not provide, host, distribute, or facilitate access to any streaming services, broadcast content, channel lists, or IPTV subscriptions of any kind.

All content, streams, and playlists are sourced, configured, and managed solely by the end user. The developers have no knowledge of, control over, or responsibility for any third-party content accessed through the application.

Users are solely responsible for ensuring that any content they access complies with the laws and regulations applicable in their jurisdiction. The developers do not condone or support the use of this application to access unlicensed or unauthorized content.

Metadata displayed within the application is sourced from publicly available third-party databases including TVMaze and TMDB. EliteStocks TV does not claim ownership of this metadata.

---

## Credits

EliteStocks TV builds on the following open source projects and services:


- [ynoTV](https://github.com/tbeezy/ynotv) by tbeezy — the application this is a modified version of
- [sbtlTV](https://github.com/thesubtleties/sbtlTV) — original foundation
- [Tauri](https://tauri.app) — desktop application framework
- [mpv](https://mpv.io) — video playback engine
- [FFmpeg](https://ffmpeg.org) — recording and thumbnail generation
- [TVMaze](https://www.tvmaze.com) — TV schedule and show metadata
- [TMDB](https://www.themoviedb.org) — movie and series metadata
- [Trakt.tv](https://app.trakt.tv/) - Scrobble support & catalogs
- [Stremio](https://www.stremio.com/) — for building an open addon ecosystem that makes third-party integration possible
- [Nuvio](https://nuvio.tv/) — for creating a fantastic open source media platform and making their codebase publicly available
- [Harbor](https://github.com/harborstremio/harbor) — Stremio integration and various features
- [Simkl](https://simkl.com) — scrobbling support for movies and series
- [OpenSubtitles](https://www.opensubtitles.com) — subtitle downloads in the player
- [SubSource](https://www.subsource.net) — subtitle search for movies and series
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) — YouTube trailer playback
- [RatingPosterDB](https://ratingposterdb.com) — rating badges on VOD posters


---

## License

[GNU Affero General Public License v3.0](./LICENSE). This is a modified version of ynoTV, rebranded and changed in 2026.
