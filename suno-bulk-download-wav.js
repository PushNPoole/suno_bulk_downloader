/**
 * Suno bulk WAV/MP3 downloader — auto-detects the real scroll container.
 *
 * Finds the nearest scrollable ancestor of the track list (instead of
 * assuming the whole page scrolls) and scrolls that, collecting every
 * song seen along the way so nothing gets dropped.
 *
 * Usage:
 * 1. Open a Suno workspace or playlist page where your songs are listed.
 * 2. Open browser DevTools and switch to the Console tab.
 * 3. Adjust FORMAT / LIMIT if needed.
 * 4. Paste this entire script and press Enter.
 * 5. To stop it early, just refresh the page.
 */

void (async () => {
  const FORMAT = 'wav'; // 'wav' or 'mp3'
  const LIMIT = 0; // 0 = all songs, or N = first N songs
  const SCROLL_STEP = 600;
  const SCROLL_WAIT = 500;
  const MAX_STABLE_ROUNDS = 5;
  const MAX_TOTAL_SCROLLS = 300;

  const API = 'https://studio-api-prod.suno.com';
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  if (FORMAT !== 'wav' && FORMAT !== 'mp3') {
    console.log(`FORMAT must be 'wav' or 'mp3', got '${FORMAT}'.`);
    return;
  }

  const headers = async () => ({
    Authorization: `Bearer ${await window.Clerk.session.getToken()}`,
    'device-id': document.cookie.match(/suno_device_id=([^;]+)/)?.[1],
    'browser-token': JSON.stringify({ token: btoa(JSON.stringify({ timestamp: Date.now() })) }),
  });

  // Find the nearest scrollable ancestor of the song list, instead of assuming window.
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

  console.log(`Collected ${songs.length} songs total. Starting downloads...`);

  let ok = 0, skipped = 0;

  for (const [i, [id, title]] of songs.entries()) {
    const tag = `[${i + 1}/${songs.length}] ${title}`;
    try {
      let url = `https://cdn1.suno.ai/${id}.${FORMAT}`;
      if (FORMAT === 'wav') {
        const conv = await fetch(`${API}/api/gen/${id}/convert_wav/`, { method: 'POST', headers: await headers() });
        if (!conv.ok) throw new Error('WAV export not available');
        url = '';
        for (let n = 0; n < 60 && !url; n++) {
          const res = await fetch(`${API}/api/gen/${id}/wav_file/`, { headers: await headers() });
          if (!res.ok) throw new Error('WAV request failed');
          url = (await res.json()).wav_file_url || '';
          if (!url) await sleep(3000);
        }
        if (!url) throw new Error('conversion timed out');
      }

      const blob = await (await fetch(url)).blob();
      const href = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), { href, download: `${title}.${FORMAT}` }).click();
      URL.revokeObjectURL(href);

      ok++;
      console.log(`${tag} - downloaded`);
      await sleep(1000);
    } catch (e) {
      skipped++;
      console.log(`${tag} - skipped (${e.message})`);
    }
  }

  console.log(`Finished. ${ok} downloaded, ${skipped} skipped.`);
})();
