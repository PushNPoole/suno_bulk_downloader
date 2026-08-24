/**
 * Suno bulk WAV + MP3 downloader — auto-detects the real scroll container.
 *
 * Scrolls the track list's actual scroll container (not just the window),
 * collecting every song seen so nothing gets dropped, then downloads each
 * song in BOTH formats into separate subfolders: wav/ and mp3/
 *
 * Usage:
 * 1. Open a Suno workspace or playlist page where your songs are listed.
 * 2. Open browser DevTools and switch to the Console tab.
 * 3. Adjust LIMIT if needed.
 * 4. Paste this entire script and press Enter.
 * 5. To stop it early, just refresh the page.
 *
 * NOTE: The wav/ and mp3/ subfolders only work in Chrome/Edge (Chromium).
 * Firefox will ignore the folder path and dump everything flat, or prompt
 * per file. Also make sure "Ask where to save each file" is OFF in your
 * browser's download settings, or every single file will pop a save dialog.
 */

void (async () => {
  const DOWNLOAD_WAV = true;
  const DOWNLOAD_MP3 = true;
  const WAV_FOLDER = 'wav';
  const MP3_FOLDER = 'mp3';
  const LIMIT = 0; // 0 = all songs, or N = first N songs
  const SCROLL_STEP = 600;
  const SCROLL_WAIT = 500;
  const MAX_STABLE_ROUNDS = 5;
  const MAX_TOTAL_SCROLLS = 300;

  const API = 'https://studio-api-prod.suno.com';
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const headers = async () => ({
    Authorization: `Bearer ${await window.Clerk.session.getToken()}`,
    'device-id': document.cookie.match(/suno_device_id=([^;]+)/)?.[1],
    'browser-token': JSON.stringify({ token: btoa(JSON.stringify({ timestamp: Date.now() })) }),
  });

  const findScrollContainer = () => {
    const link = document.querySelector('a[href*="/song/"]');
    let el = link?.parentElement;
    while (el && el !== document.body) {
      const style = getComputedStyle(el);
      const scrollable = (style.overflowY === 'auto' || style.overflowY === 'scroll');
      if (scrollable && el.scrollHeight > el.clientHeight + 10) return el;
      el = el.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  };

  const container = findScrollContainer();
  const isWindow = container === document.scrollingElement || container === document.documentElement;
  console.log(isWindow
    ? 'Using page scroll (no inner scroll container detected).'
    : 'Found an inner scroll container — scrolling that instead of the page.');

  const getScrollPos = () => isWindow ? window.scrollY : container.scrollTop;
  const doScroll = () => isWindow ? window.scrollBy(0, SCROLL_STEP) : (container.scrollTop += SCROLL_STEP);

  const byId = new Map();
  const collect = () => {
    for (const a of document.querySelectorAll('a[href*="/song/"]')) {
      const id = a.href.split('/song/')[1]?.split(/[?#]/)[0];
      const title = a.textContent.trim();
      if (id && title && !byId.has(id)) byId.set(id, title);
    }
  };

  console.log('Scrolling to collect all songs — this can take a minute...');
  collect();

  let stableRounds = 0;
  let lastCount = byId.size;
  let lastPos = -1;
  let ticks = 0;

  while (stableRounds < MAX_STABLE_ROUNDS && ticks < MAX_TOTAL_SCROLLS) {
    doScroll();
    await sleep(SCROLL_WAIT);
    collect();
    ticks++;

    const pos = getScrollPos();
    const atBottom = pos === lastPos;
    lastPos = pos;

    stableRounds = (byId.size === lastCount && atBottom) ? stableRounds + 1 : 0;
    if (byId.size !== lastCount) console.log(`...found ${byId.size} songs so far`);
    lastCount = byId.size;
  }

  if (isWindow) window.scrollTo(0, 0); else container.scrollTop = 0;

  let songs = [...byId.entries()];
  if (LIMIT > 0) songs = songs.slice(0, LIMIT);

  if (!songs.length) {
    console.log('No songs found. Open a workspace, playlist, or library page.');
    return;
  }

  console.log(`Collected ${songs.length} songs total. Starting downloads (${DOWNLOAD_WAV ? 'WAV ' : ''}${DOWNLOAD_MP3 ? 'MP3' : ''})...`);

  const saveBlob = async (url, folder, filename) => {
    const blob = await (await fetch(url)).blob();
    const href = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href, download: `${folder}/${filename}` }).click();
    URL.revokeObjectURL(href);
  };

  let okWav = 0, skipWav = 0, okMp3 = 0, skipMp3 = 0;

  for (const [i, [id, title]] of songs.entries()) {
    const tag = `[${i + 1}/${songs.length}] ${title}`;

    if (DOWNLOAD_MP3) {
      try {
        await saveBlob(`https://cdn1.suno.ai/${id}.mp3`, MP3_FOLDER, `${title}.mp3`);
        okMp3++;
        console.log(`${tag} - mp3 downloaded`);
        await sleep(800);
      } catch (e) {
        skipMp3++;
        console.log(`${tag} - mp3 skipped (${e.message})`);
      }
    }

    if (DOWNLOAD_WAV) {
      try {
        const conv = await fetch(`${API}/api/gen/${id}/convert_wav/`, { method: 'POST', headers: await headers() });
        if (!conv.ok) throw new Error('WAV export not available');
        let url = '';
        for (let n = 0; n < 60 && !url; n++) {
          const res = await fetch(`${API}/api/gen/${id}/wav_file/`, { headers: await headers() });
          if (!res.ok) throw new Error('WAV request failed');
          url = (await res.json()).wav_file_url || '';
          if (!url) await sleep(3000);
        }
        if (!url) throw new Error('conversion timed out');

        await saveBlob(url, WAV_FOLDER, `${title}.wav`);
        okWav++;
        console.log(`${tag} - wav downloaded`);
        await sleep(1000);
      } catch (e) {
        skipWav++;
        console.log(`${tag} - wav skipped (${e.message})`);
      }
    }
  }

  console.log(`Finished. WAV: ${okWav} downloaded, ${skipWav} skipped. MP3: ${okMp3} downloaded, ${skipMp3} skipped.`);
})();
