# Suno Bulk Downloader

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/pushnpoole)

Download **all of your Suno songs at once** — no software to install, no technical skills needed. You just copy a script, paste it into your browser, and press Enter. The script scrolls through your song list for you, finds every track, and downloads them one by one.

There are two scripts in this repo — you only need one of them:

| Script | What it does |
|---|---|
| [suno-bulk-download-wav.js](suno-bulk-download-wav.js) | Downloads every song in **one format** — WAV (default) or MP3 |
| [suno-bulk-download-wav-mp3.js](suno-bulk-download-wav-mp3.js) | Downloads every song in **both formats**, sorted into `wav/` and `mp3/` folders |

Not sure which to pick? If you just want high-quality WAV files, use the first one. If you want WAVs for your archive *and* MP3s for sharing, use the second one.

---

## Before you start

1. **Use Chrome or Edge** if possible. The "both formats" script sorts files into subfolders, and only Chrome/Edge support that. Firefox will still download everything, just into one flat pile (or it may ask you where to save each file).
2. **Turn off "Ask where to save each file"** in your browser's download settings. Otherwise you'll get a Save As popup for every single song.
   - Chrome/Edge: Settings → Downloads → switch off *"Ask where to save each file before downloading"*
3. **Log in to Suno** in that browser. The script downloads using *your* account, so it can only grab songs you have access to.
4. **Use a workspace.** These scripts have only been tested on **workspace** pages. For best results, move the tracks you want into a single workspace and run the script from there.

> **Note on WAV files:** WAV downloads use Suno's own "export WAV" feature, so they're only available if your Suno plan includes WAV export. MP3s work on any plan.

---

## How to use it (step by step)

### 1. Open your workspace on Suno

Go to [suno.com](https://suno.com) and open the **workspace** containing the songs you want to download. Make sure you can see your songs on screen. (The scripts may also work on Library or playlist pages, but they've only been tested on workspaces — see *Before you start*.)

> **Heads up — the player counts too:** if a song is open in the player at the bottom of the page, the script will grab that song as well, even if it isn't part of the workspace. Don't want it included? Refresh the page before running the script — that clears the player, so only the songs in the workspace get downloaded.

### 2. Open the browser Console

The Console is a hidden panel built into every browser where you can paste scripts.

- **Windows:** press `F12` (or `Ctrl` + `Shift` + `J`)
- **Mac:** press `Cmd` + `Option` + `J`

A panel opens on the side or bottom of the window. Click the tab labeled **Console** if it isn't already selected.

### 3. Copy the script

Open the script file you chose ([suno-bulk-download-wav.js](suno-bulk-download-wav.js) or [suno-bulk-download-wav-mp3.js](suno-bulk-download-wav-mp3.js)), select **everything** in it, and copy it (`Ctrl`/`Cmd` + `A`, then `Ctrl`/`Cmd` + `C`).

### 4. Paste it into the Console and press Enter

Click inside the Console, paste, and hit `Enter`.

> **First time pasting?** Chrome and Edge block pasting into the Console until you prove you know what you're doing. If you see a warning, type the words `allow pasting` into the Console, press Enter, then paste the script again. (This is a good safety habit — never paste scripts from sources you don't trust.)

> **"Download multiple files" popup:** the first time a download starts, your browser may ask if this site can download multiple files. Click **Allow** — otherwise only the first song will download.

### 5. Let it run

The script will:

1. **Scroll through your song list** automatically to find every track (you'll see "...found 25 songs so far" style messages). This can take a minute or two for big libraries.
2. **Download each song one at a time**, with a progress line for each: `[3/120] My Song Title - downloaded`.

WAV files take longer than MP3s because Suno has to convert each song to WAV first — the script waits for each conversion to finish. For a large library, feel free to leave it running and walk away.

When it's done you'll see a summary like `Finished. 118 downloaded, 2 skipped.` Your files land in your normal Downloads folder.

**Need to stop early?** Just refresh the page. Songs already downloaded stay downloaded — you can run the script again later.

---

## Options you can change

At the top of each script there are a few settings. Edit them in the copied text before pasting (or paste, then edit in any text editor first).

**In `suno-bulk-download-wav.js`:**

```js
const FORMAT = 'wav'; // 'wav' or 'mp3'
const LIMIT = 0;      // 0 = all songs, or a number = only the first N songs
```

- Change `'wav'` to `'mp3'` if you want MP3s instead.
- Set `LIMIT = 5` to test the script on just your first 5 songs before committing to the whole library.

**In `suno-bulk-download-wav-mp3.js`:**

```js
const DOWNLOAD_WAV = true;   // set to false to skip WAVs
const DOWNLOAD_MP3 = true;   // set to false to skip MP3s
const WAV_FOLDER = 'wav';    // subfolder name for WAV files
const MP3_FOLDER = 'mp3';    // subfolder name for MP3 files
const LIMIT = 0;             // 0 = all songs, or a number = only the first N songs
```

---

## Troubleshooting

**"No songs found. Open a workspace, playlist, or library page."**
The script couldn't see any songs on the page. Make sure you're on a Suno page that actually lists your tracks, and that they're visible before you run the script.

**Some songs say "skipped (WAV export not available)"**
Suno couldn't provide a WAV for that song — usually a plan limitation or an older/deleted track. Try MP3 for those songs instead.

**Some songs say "skipped (conversion timed out)"**
Suno's WAV conversion took too long for that track. Run the script again — already-converted songs finish much faster the second time.

**Only one file downloaded**
Your browser blocked multiple downloads. Look for a blocked-download icon near the address bar, click **Allow**, and run the script again.

**A Save As window pops up for every file**
Turn off "Ask where to save each file" in your browser's download settings (see *Before you start*).

**It downloaded a song that isn't in my workspace**
That song was probably open in the player at the bottom of the page — the script picks that up too. Refresh the page (which clears the player) and run the script again.

**It found fewer songs than I have**
Very long libraries may need more scrolling. In the script, raise `MAX_TOTAL_SCROLLS` (e.g. from `300` to `1000`) and run it again.

---

## Good to know

- These scripts only download **your own songs from your own logged-in account** — please respect Suno's terms of service.
- Nothing is installed and nothing leaves your browser: the script talks directly to Suno, the same way the site's own download buttons do.
- This is an unofficial tool. If Suno redesigns their site, the scripts may need updating.

---

## Did this save you time?

These scripts are **completely free** — no payment needed, ever. But if they saved you an afternoon of clicking download buttons one by one and you feel like saying thanks, you can buy me a coffee. Totally optional, always appreciated:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/pushnpoole)
