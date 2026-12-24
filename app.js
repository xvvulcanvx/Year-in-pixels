(() => {
  'use strict';

  // =========================================================
  // CONSTANTS & THEME REGISTRY
  // =========================================================
  const STORAGE_KEY = 'year_in_pixels_offline_v1';
  const PHOTO_DB_NAME = 'year_in_pixels_media_v1';
  const PHOTO_STORE = 'photos';

  const MONTHS_SHORT = ['J','F','M','A','M','J','J','A','S','O','N','D'];
  const MONTHS_ABBR  = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const FULL_MONTHS  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const WEEKDAYS     = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const WEEKDAYS_1   = ['S','M','T','W','T','F','S'];

  const THEMES = [
    {
      id: 'obsidian', name: 'Obsidian', desc: 'Warm charcoal dark',
      bg: '#0f0f11', surface: '#18181c', surface2: '#222227', border: '#2c2c33',
      text: '#f4f2ee', muted: '#9a968f', accent: '#e5b368', empty: '#2a2a33', invalid: '#141418',
      dots: ['#2ea87e', '#e5b368', '#e07a5f']
    },
    {
      id: 'paper', name: 'Warm Paper', desc: 'Editorial cream light',
      bg: '#f5f1e8', surface: '#fffdf9', surface2: '#efe9dc', border: '#e3dac8',
      text: '#1f1b16', muted: '#655c50', accent: '#b24e30', empty: '#ebe4d6', invalid: '#f2ede2',
      dots: ['#2ea87e', '#e5b368', '#b24e30']
    },
    {
      id: 'blush', name: 'Soft Blush', desc: 'Warm rose & clay',
      bg: '#f8f1f2', surface: '#fffbfc', surface2: '#f1e3e6', border: '#e6d4d8',
      text: '#2a1d21', muted: '#6c545b', accent: '#b24766', empty: '#eee0e3', invalid: '#f4eaec',
      dots: ['#b24766', '#e09f6d', '#2ea87e']
    }
  ];

  const PIXEL_STYLES = [
    { id: 'rounded', name: 'Rounded', radius: '3.5px' },
    { id: 'square',  name: 'Square',  radius: '0px' },
    { id: 'circle',  name: 'Dots',    radius: '50%' }
  ];

  const PIXEL_ANIMS = [
    { id: 'pop',    name: 'Pop' },
    { id: 'ripple', name: 'Ripple' },
    { id: 'flip',   name: 'Flip' },
    { id: 'bloom',  name: 'Bloom' },
    { id: 'none',   name: 'No Animation' }
  ];

  const MEDIA_META = {
    none:  { label: 'Song of the Day (optional)', placeholder: 'e.g. Midnight City, Runaway, or paste Spotify/Apple link...', noteLabel: 'Daily Note (optional)', notePlaceholder: 'Add a quick memory or note...', creatorLabel: 'Artist (optional)', creatorPlaceholder: 'e.g. M83, Frank Ocean, Aurora', portrait: false, btnLabel: 'Memories', nounPlural: 'Days', nounSingle: 'Day', backlogLabel: 'Saved', goalNoun: 'days', reviewTag: 'MEMORY' },
    movie: { label: 'Movie or TV Show Title', placeholder: 'e.g. Avengers: Doomsday, Severance...', noteLabel: 'Your Review (optional)', notePlaceholder: 'Write a short review or takeaway — shareable as a review card...', creatorLabel: 'Director / Studio (optional)', creatorPlaceholder: 'e.g. Christopher Nolan, A24', portrait: true, btnLabel: 'Diary', nounPlural: 'Titles', nounSingle: 'Title', backlogLabel: 'Watchlist', goalNoun: 'movies & shows', reviewTag: 'MOVIE REVIEW' },
    book:  { label: 'Book Title', placeholder: 'e.g. Dune, The Road, Project Hail Mary...', noteLabel: 'Your Review / Favorite Quote (optional)', notePlaceholder: 'Write your review or favorite quote — shareable as a review card...', creatorLabel: 'Author (optional)', creatorPlaceholder: 'e.g. Frank Herbert, Cormac McCarthy', portrait: true, btnLabel: 'Journal', nounPlural: 'Books', nounSingle: 'Book', backlogLabel: 'Want to Read', goalNoun: 'books', reviewTag: 'BOOK REVIEW' },
    game:  { label: 'Video Game Title', placeholder: 'e.g. Elden Ring, GTA VI, Zelda...', noteLabel: 'Your Review / Session Notes (optional)', notePlaceholder: 'Write your review or thoughts — shareable as a review card...', creatorLabel: 'Studio or Platform (optional)', creatorPlaceholder: 'e.g. FromSoftware, Nintendo', portrait: true, btnLabel: 'Log', nounPlural: 'Games', nounSingle: 'Game', backlogLabel: 'Backlog', goalNoun: 'games', reviewTag: 'GAME REVIEW' },
    music: { label: 'Song or Album Title', placeholder: 'e.g. Runaway, Blonde, or paste Spotify/Apple link...', noteLabel: 'Your Review / Listening Notes (optional)', notePlaceholder: 'Write your album/track review — shareable as a review card...', creatorLabel: 'Artist (optional)', creatorPlaceholder: 'e.g. Aurora, Frank Ocean, M83', portrait: false, btnLabel: 'Records', nounPlural: 'Albums & Tracks', nounSingle: 'Listen', backlogLabel: 'Listen List', goalNoun: 'albums & tracks', reviewTag: 'MUSIC REVIEW' },
    rated: { label: 'Name / Title', placeholder: 'e.g. Restaurant, Cafe, Podcast, Trip, Recipe...', noteLabel: 'Your Review (optional)', notePlaceholder: 'Write a short review or takeaway — shareable as a review card...', creatorLabel: 'Location / Creator (optional)', creatorPlaceholder: 'e.g. Downtown, Host, Brand, City...', portrait: false, btnLabel: 'Diary', nounPlural: 'Items', nounSingle: 'Item', backlogLabel: 'Want to Try', goalNoun: 'items', reviewTag: 'REVIEW' }
  };

  function formatReleaseDateStr(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      const mIdx = Number(iso[2]) - 1;
      const day = Number(iso[3]);
      if (mIdx >= 0 && mIdx < 12 && day >= 1 && day <= 31) {
        return `${MONTHS_ABBR[mIdx]} ${day}, ${iso[1]}`;
      }
      return iso[1];
    }
    const yr = s.match(/\b(19\d\d|20\d\d)\b/);
    return yr ? yr[1] : s;
  }

  const TOPIC_PRESETS = [
    {
      name: 'Mood',
      multi: false,
      mediaType: 'none',
      options: [
        { id: 'amazing', label: 'Amazing / High Energy', color: '#2ea87e' },
        { id: 'good',    label: 'Good / Productive',     color: '#5ca4a9' },
        { id: 'okay',    label: 'Okay / Neutral',        color: '#e6b84c' },
        { id: 'tired',   label: 'Tired / Low',           color: '#e3874f' },
        { id: 'rough',   label: 'Rough / Stressed',      color: '#dc5868' }
      ]
    },
    {
      name: 'Daily Habits',
      multi: true,
      mediaType: 'none',
      options: [
        { id: 'workout', label: 'Workout',      color: '#2ea87e' },
        { id: 'study',   label: 'Study / Read', color: '#5ca4a9' },
        { id: 'diet',    label: 'Clean Eating', color: '#9d7cd8' },
        { id: 'sleep',   label: '7+ Hrs Sleep', color: '#e6b84c' }
      ]
    },
    {
      name: 'Movies & TV',
      multi: false,
      mediaType: 'movie',
      options: [
        { id: 'r5', label: '5/5 · Masterpiece', color: '#2ea87e' },
        { id: 'r4', label: '4/5 · Great',       color: '#74b868' },
        { id: 'r3', label: '3/5 · Solid',       color: '#e5b348' },
        { id: 'r2', label: '2/5 · Meh',         color: '#e07a4f' },
        { id: 'r1', label: '1/5 · Skip',        color: '#dc5868' }
      ]
    },
    {
      name: 'Books',
      multi: false,
      mediaType: 'book',
      options: [
        { id: 'b5', label: '5/5 · Page-Turner', color: '#2ea87e' },
        { id: 'b4', label: '4/5 · Loved It',    color: '#74b868' },
        { id: 'b3', label: '3/5 · Good Read',   color: '#e5b348' },
        { id: 'b2', label: '2/5 · Slow',        color: '#e07a4f' },
        { id: 'b1', label: '1/5 · DNF',         color: '#dc5868' }
      ]
    },
    {
      name: 'Video Games',
      multi: false,
      mediaType: 'game',
      options: [
        { id: 'g5', label: '5/5 · Peak / GOTY', color: '#2ea87e' },
        { id: 'g4', label: '4/5 · Hooked',      color: '#74b868' },
        { id: 'g3', label: '3/5 · Fun',         color: '#e5b348' },
        { id: 'g2', label: '2/5 · Mid',         color: '#e07a4f' },
        { id: 'g1', label: '1/5 · Dropped',     color: '#dc5868' }
      ]
    },
    {
      name: 'Music & Albums',
      multi: false,
      mediaType: 'music',
      options: [
        { id: 'm5', label: '5/5 · On Repeat', color: '#2ea87e' },
        { id: 'm4', label: '4/5 · Fire',      color: '#74b868' },
        { id: 'm3', label: '3/5 · Vibe',      color: '#e5b348' },
        { id: 'm2', label: '2/5 · Forgettable', color: '#e07a4f' },
        { id: 'm1', label: '1/5 · Skip',      color: '#dc5868' }
      ]
    },
    {
      name: 'Workouts',
      multi: true,
      mediaType: 'none',
      options: [
        { id: 'weights',  label: 'Strength / Weights', color: '#dc5868' },
        { id: 'cardio',   label: 'Cardio / Walk',      color: '#e3874f' },
        { id: 'mobility', label: 'Stretch / Mobility', color: '#2ea87e' }
      ]
    },
    {
      name: 'Sleep Quality',
      multi: false,
      mediaType: 'none',
      options: [
        { id: 'great', label: '8+ hrs (Refreshed)', color: '#2ea87e' },
        { id: 'solid', label: '7 hrs (Solid)',      color: '#5ca4a9' },
        { id: 'short', label: '5–6 hrs (Short)',    color: '#e6b84c' },
        { id: 'poor',  label: '<5 hrs (Restless)',  color: '#dc5868' }
      ]
    },
    {
      name: '1–5 Rated',
      multi: false,
      mediaType: 'rated',
      options: [
        { id: 'c5', label: '5/5 · Best',  color: '#2ea87e' },
        { id: 'c4', label: '4/5 · Great', color: '#74b868' },
        { id: 'c3', label: '3/5 · Solid', color: '#e5b348' },
        { id: 'c2', label: '2/5 · Weak',  color: '#e07a4f' },
        { id: 'c1', label: '1/5 · Bad',   color: '#dc5868' }
      ]
    }
  ];

  const DEFAULT_PALETTE = ['#2ea87e', '#74b868', '#e5b348', '#e07a4f', '#dc5868', '#9d7cd8', '#d4749c', '#5ca4a9'];
  // Colorblind-safe sentiment ramp (5 Best Cobalt -> 4 Sky -> 3 Neutral Gold -> 2 Caution Orange -> 1 Bad Vermilion)
  const COLORBLIND_PALETTE = ['#0072B2', '#56B4E9', '#F0E442', '#E69F00', '#D55E00', '#CC79A7', '#009E73', '#999999'];

  // Huelet 1–5 Score Scale (1 = Bad Red -> 5 = Best Green; Colorblind = 1 Vermilion -> 5 Cobalt Blue)
  const HUELET_SCORE_COLORS = { 1: '#dc5868', 2: '#e07a4f', 3: '#e5b348', 4: '#74b868', 5: '#2ea87e' };
  const HUELET_SCORE_CB_COLORS = { 1: '#D55E00', 2: '#E69F00', 3: '#F0E442', 4: '#56B4E9', 5: '#0072B2' };
  const HUELET_SCORE_LABELS = { 1: 'Bad', 2: 'Weak', 3: 'Solid', 4: 'Great', 5: 'Best' };

  function parseHueletScore(rawGrade, fallbackRating = null) {
    const m = String(rawGrade || '').trim().match(/^([1-5])(?:\s*\/\s*5)?$/);
    if (m) return Number(m[1]);
    if (fallbackRating && fallbackRating >= 1 && fallbackRating <= 5) return Math.round(fallbackRating);
    return null;
  }

  function getHueletScoreColor(score) {
    const s = Math.max(1, Math.min(5, Math.round(Number(score) || 3)));
    return state.prefs.colorblind ? HUELET_SCORE_CB_COLORS[s] : HUELET_SCORE_COLORS[s];
  }

  // =========================================================
  // INDEXEDDB PHOTO & COVER VAULT (Auto-compressed offline)
  // =========================================================
  const PhotoVault = {
    dbPromise: null,
    keys: new Set(),
    cache: new Map(),
    maxCacheSize: 50,

    cacheSet(key, val) {
      if (this.cache.has(key)) this.cache.delete(key);
      this.cache.set(key, val);
      while (this.cache.size > this.maxCacheSize) {
        const oldestKey = this.cache.keys().next().value;
        this.cache.delete(oldestKey);
      }
    },

    open() {
      if (this.dbPromise) return this.dbPromise;
      this.dbPromise = new Promise((resolve) => {
        if (!('indexedDB' in window)) return resolve(null);
        try {
          const req = indexedDB.open(PHOTO_DB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
      return this.dbPromise;
    },

    async loadAllKeys() {
      const db = await this.open();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(PHOTO_STORE, 'readonly');
          const req = tx.objectStore(PHOTO_STORE).getAllKeys();
          req.onsuccess = () => { this.keys = new Set(req.result || []); resolve(); };
          req.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    },

    async get(key) {
      if (this.cache.has(key)) {
        const hit = this.cache.get(key);
        this.cacheSet(key, hit);
        return hit;
      }
      if (this.keys.size > 0 && !this.keys.has(key)) return null;
      const db = await this.open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(PHOTO_STORE, 'readonly');
          const req = tx.objectStore(PHOTO_STORE).get(key);
          req.onsuccess = () => {
            const val = req.result || null;
            if (val) this.cacheSet(key, val);
            resolve(val);
          };
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    },

    async put(key, dataUrl) {
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(PHOTO_STORE, 'readwrite');
          tx.objectStore(PHOTO_STORE).put(dataUrl, key);
          tx.oncomplete = () => {
            this.keys.add(key);
            this.cacheSet(key, dataUrl);
            resolve(true);
          };
          tx.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    },

    async del(key) {
      const db = await this.open();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(PHOTO_STORE, 'readwrite');
          tx.objectStore(PHOTO_STORE).delete(key);
          tx.oncomplete = () => {
            this.keys.delete(key);
            this.cache.delete(key);
            resolve();
          };
          tx.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    },

    async deleteByPrefix(prefix) {
      const db = await this.open();
      if (!db || !prefix) return;
      const toDelete = Array.from(this.keys).filter(k => k.startsWith(prefix));
      if (!toDelete.length) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(PHOTO_STORE, 'readwrite');
          const store = tx.objectStore(PHOTO_STORE);
          toDelete.forEach(k => { store.delete(k); this.keys.delete(k); this.cache.delete(k); });
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    },

    async getAllMap() {
      const db = await this.open();
      if (!db) return {};
      return new Promise((resolve) => {
        try {
          const out = {};
          const tx = db.transaction(PHOTO_STORE, 'readonly');
          const req = tx.objectStore(PHOTO_STORE).openCursor();
          req.onsuccess = (ev) => {
            const cursor = ev.target.result;
            if (cursor) { out[cursor.key] = cursor.value; cursor.continue(); }
            else resolve(out);
          };
          req.onerror = () => resolve({});
        } catch (e) { resolve({}); }
      });
    },

    async bulkPut(map) {
      const db = await this.open();
      if (!db || !map) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(PHOTO_STORE, 'readwrite');
          const store = tx.objectStore(PHOTO_STORE);
          Object.entries(map).forEach(([k, v]) => {
            if (typeof v === 'string' && v.startsWith('data:image/')) {
              store.put(v, k);
              this.keys.add(k);
              this.cache.set(k, v);
            }
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    },

    async clearAll() {
      const db = await this.open();
      this.keys.clear();
      this.cache.clear();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(PHOTO_STORE, 'readwrite');
          tx.objectStore(PHOTO_STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    }
  };

  function photoKey(topicId, year, dateKey) {
    return `${topicId}|${year}|${dateKey}`;
  }

  function songArtKey(year, monthIndex) {
    return `song|${year}|${String(monthIndex + 1).padStart(2, '0')}`;
  }

  function compressImageSource(src, maxDim = 680, quality = 0.76) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onerror = reject;
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = maxDim / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const c = document.createElement('canvas');
          c.width = width;
          c.height = height;
          c.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(c.toDataURL('image/jpeg', quality));
        } catch (e) {
          reject(e);
        }
      };
      img.src = src;
    });
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => compressImageSource(reader.result, 720, 0.74).then(resolve, reject);
      reader.readAsDataURL(file);
    });
  }

  // Try to cache remote cover art as an offline Data URL; fall back gracefully to URL if CDN blocks CORS
  async function tryCacheRemoteCover(url) {
    try {
      const resp = await fetch(url, { mode: 'cors' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      try {
        const dataUrl = await compressImageSource(objUrl, 480, 0.8);
        return { dataUrl, coverUrl: url };
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    } catch (e) {
      return { dataUrl: null, coverUrl: url };
    }
  }

  // =========================================================
  // KEYLESS MEDIA COVER SEARCH (Movies, TV, Books, Games, Music)
  // =========================================================
  async function fetchJson(url, timeoutMs = 8000, externalSignal = null) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const onExtAbort = () => ctrl.abort();
    if (externalSignal) {
      if (externalSignal.aborted) { clearTimeout(timer); throw new DOMException('Aborted', 'AbortError'); }
      externalSignal.addEventListener('abort', onExtAbort, { once: true });
    }
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(timer);
      if (externalSignal) externalSignal.removeEventListener('abort', onExtAbort);
    }
  }

  function upgradeItunesArt(url) {
    return url ? url.replace(/\/\d+x\d+bb\./, '/400x400bb.') : '';
  }

  function titleMatchScore(title, query) {
    const t = String(title || '').toLowerCase().replace(/^the\s+/, '').trim();
    const tRaw = String(title || '').toLowerCase().trim();
    const q = String(query || '').toLowerCase().trim();
    const qNoThe = q.replace(/^the\s+/, '').trim();
    if (!q) return 0;
    if (tRaw === q || t === qNoThe) return 120;
    if (tRaw.startsWith(q) || (qNoThe.length >= 2 && t.startsWith(qNoThe))) return 80;
    // Word boundary prefix match (e.g. "dark knight" matches "The Dark Knight")
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[\\s:\\-])${escaped}`).test(tRaw)) return 55;
    if (tRaw.includes(q)) return 30;
    // Check if all query words appear in the title
    const words = q.split(/\s+/).filter(w => w.length >= 2);
    if (words.length > 1 && words.every(w => tRaw.includes(w))) return 22;
    return -35;
  }

  async function wikiPrefixLookup(prefix, limit, signal) {
    const enc = encodeURIComponent(prefix);
    const data = await fetchJson(
      `https://en.wikipedia.org/w/api.php?action=query&generator=prefixsearch&gpssearch=${enc}&gpslimit=${limit}&prop=pageimages|description&piprop=thumbnail&pilicense=any&pithumbsize=400&format=json&origin=*`,
      8000, signal
    );
    const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
    return pages.sort((a, b) => (a.index || 99) - (b.index || 99));
  }

  async function searchMediaCovers(query, mediaType, creator = '', signal = null) {
    const q = (query || '').trim();
    const by = (creator || '').trim();
    if (!q && !by) return [];
    const combined = [q, by].filter(Boolean).join(' ');
    const enc = encodeURIComponent(combined);
    const encTitle = encodeURIComponent(q || by);
    const encBy = encodeURIComponent(by);
    const results = [];

    if (mediaType === 'movie') {
      const needsThe = q && !/^the\s+/i.test(q);
      const calls = [
        wikiPrefixLookup(q, 16, signal),
        needsThe ? wikiPrefixLookup(`The ${q}`, 8, signal) : Promise.resolve([]),
        fetchJson(`https://itunes.apple.com/search?term=${enc}&media=movie&entity=movie&attribute=movieTerm&limit=10`, 8000, signal),
        fetchJson(`https://api.tvmaze.com/search/shows?q=${encTitle}`, 8000, signal)
      ];
      const [wikiRes, wikiTheRes, itunesRes, tvRes] = await Promise.allSettled(calls);
      if (signal && signal.aborted) return [];

      const MOVIE_TV_RE = /\b(film|movie|television|tv|series|miniseries|sitcom|anime|animated|drama|comedy|thriller|sci-fi|science fiction|horror|superhero|documentary|show|cartoon|soap opera|anthology)\b/i;
      const NOISE_RE = /\b(list of|soundtrack|discography|characters|episodes|season \d|franchise|novel|video game|album|song)\b/i;

      const addWikiPages = (pages, rankPenalty = 0) => {
        pages.forEach((p, idx) => {
          if (!p.thumbnail || !p.thumbnail.source) return;
          const rawTitle = p.title || '';
          const desc = p.description || '';
          if (NOISE_RE.test(rawTitle)) return;
          if (!MOVIE_TV_RE.test(desc) && !/\((?:\d{4}\s+)?(?:film|tv series|television series|miniseries)\)/i.test(rawTitle)) return;
          const cleanTitle = rawTitle.replace(/\s*\([^)]*\)$/, '');
          const tm = titleMatchScore(cleanTitle, q);
          if (tm < 20) return;
          const yrMatch = desc.match(/\b(19\d\d|20\d\d)\b/) || rawTitle.match(/\b(19\d\d|20\d\d)\b/);
          const yr = yrMatch ? yrMatch[1] : '';
          const isTv = /\b(television|tv|series|miniseries|sitcom|anime)\b/i.test(desc + ' ' + rawTitle);
          const creatorBonus = by && (`${desc} ${yr}`).toLowerCase().includes(by.toLowerCase()) ? 45 : 0;
          // Wikipedia prefixsearch index IS global popularity rank!
          const popScore = Math.max(0, 68 - idx * 4) - rankPenalty;
          results.push({
            title: cleanTitle,
            creator: by || '',
            releaseDate: yr,
            sub: `${isTv ? 'TV' : 'Movie'}${yr ? ' · ' + yr : ''}`,
            cover: p.thumbnail.source,
            square: false,
            score: tm + popScore + creatorBonus
          });
        });
      };

      if (wikiRes.status === 'fulfilled') addWikiPages(wikiRes.value, 0);
      if (wikiTheRes.status === 'fulfilled') addWikiPages(wikiTheRes.value, 4);

      if (itunesRes.status === 'fulfilled' && Array.isArray(itunesRes.value.results)) {
        itunesRes.value.results.forEach((item, idx) => {
          if (!item.artworkUrl100) return;
          const title = item.trackName || q;
          const tm = titleMatchScore(title, q);
          if (tm < 22) return;
          const yr = (item.releaseDate || '').slice(0, 4);
          const relFmt = formatReleaseDateStr(item.releaseDate || '');
          const creatorBonus = by && (`${item.artistName || ''} ${yr}`).toLowerCase().includes(by.toLowerCase()) ? 45 : 0;
          results.push({
            title,
            creator: item.artistName || '',
            releaseDate: relFmt,
            sub: `Movie · ${yr}`,
            cover: upgradeItunesArt(item.artworkUrl100),
            square: false,
            score: tm + Math.max(0, 46 - idx * 3) + (yr && Number(yr) >= 2000 ? 10 : 0) + creatorBonus
          });
        });
      }

      if (tvRes.status === 'fulfilled' && Array.isArray(tvRes.value)) {
        tvRes.value.slice(0, 8).forEach(entry => {
          const s = entry.show;
          const img = s && s.image && (s.image.medium || s.image.original);
          if (!img) return;
          const title = s.name || q;
          const tm = titleMatchScore(title, q);
          // Strict filter: drop fuzzy non-matches like "Scrubs: Interns" for "interst"!
          if (tm < 30) return;
          const yr = (s.premiered || '').slice(0, 4);
          const relFmt = formatReleaseDateStr(s.premiered || '');
          const popBonus = (typeof s.weight === 'number' ? s.weight * 0.5 : 0)
            + (s.rating && s.rating.average ? s.rating.average * 2 : 0);
          const creatorBonus = by && yr.includes(by) ? 35 : 0;
          results.push({
            title,
            creator: '',
            releaseDate: relFmt,
            sub: `TV · ${yr}`,
            cover: img.replace(/^http:/, 'https:'),
            square: false,
            score: tm + popBonus + creatorBonus
          });
        });
      }
    } else if (mediaType === 'book') {
      const olUrl = (q && by)
        ? `https://openlibrary.org/search.json?title=${encTitle}&author=${encBy}&sort=editions&limit=10&fields=title,author_name,first_publish_year,cover_i,edition_count`
        : `https://openlibrary.org/search.json?q=${enc}&sort=editions&limit=10&fields=title,author_name,first_publish_year,cover_i,edition_count`;
      const [olRes, wikiRes] = await Promise.allSettled([
        fetchJson(olUrl, 8000, signal),
        (!by && q.length >= 3) ? wikiPrefixLookup(q, 10, signal) : Promise.resolve([])
      ]);
      if (signal && signal.aborted) return [];

      if (olRes.status === 'fulfilled') {
        (olRes.value.docs || []).forEach(doc => {
          if (!doc.cover_i) return;
          const title = doc.title || q;
          const author = (doc.author_name && doc.author_name[0]) || '';
          const isGuide = /\b(summary of|study guide|sparknotes|cliffsnotes|workbook)\b/i.test(title);
          const edBonus = Math.min(48, Math.log2((doc.edition_count || 1) + 1) * 7.5);
          const authBonus = by && author.toLowerCase().includes(by.toLowerCase()) ? 40 : 0;
          results.push({
            title,
            creator: author,
            releaseDate: doc.first_publish_year ? String(doc.first_publish_year) : '',
            sub: author || String(doc.first_publish_year || 'Book'),
            cover: `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`,
            square: false,
            score: titleMatchScore(title, q) + edBonus + authBonus - (isGuide ? 80 : 0)
          });
        });
      }
      if (wikiRes.status === 'fulfilled') {
        wikiRes.value.forEach((p, idx) => {
          if (!p.thumbnail || !p.thumbnail.source) return;
          const desc = p.description || '';
          if (!/\b(novel|book|memoir|biography|novella|manga|autobiography|trilogy)\b/i.test(desc)) return;
          const cleanTitle = (p.title || '').replace(/\s*\([^)]*\)$/, '');
          const tm = titleMatchScore(cleanTitle, q);
          if (tm < 25) return;
          const byMatch = desc.match(/\bby\s+([A-Z][^.(),]+)/);
          const author = byMatch ? byMatch[1].trim() : '';
          const yrMatch = desc.match(/\b(19\d\d|20\d\d)\b/);
          results.push({
            title: cleanTitle,
            creator: author,
            releaseDate: yrMatch ? yrMatch[1] : '',
            sub: author || 'Book',
            cover: p.thumbnail.source,
            square: false,
            score: tm + Math.max(0, 42 - idx * 3)
          });
        });
      }
      if (results.length < 3) {
        try {
          const eb = await fetchJson(`https://itunes.apple.com/search?term=${enc}&media=ebook&limit=5`, 8000, signal);
          (eb.results || []).forEach((item, idx) => {
            if (!item.artworkUrl100) return;
            const title = item.trackName || q;
            results.push({
              title,
              creator: item.artistName || '',
              releaseDate: formatReleaseDateStr(item.releaseDate || ''),
              sub: item.artistName || 'Book',
              cover: upgradeItunesArt(item.artworkUrl100),
              square: false,
              score: titleMatchScore(title, q) + Math.max(0, 22 - idx * 3)
            });
          });
        } catch (e) { if (signal && signal.aborted) return []; }
      }
    } else if (mediaType === 'game') {
      const GAME_RE = /\b(video game|game|role-playing|rpg|shooter|platformer|action-adventure|fighting|racing|simulation|sandbox|mmorpg|survival|battle royale)\b/i;
      const NOISE_RE = /\b(list of|soundtrack|characters|development|music of|controvers|mod|speedrun|location)\b/i;
      const [prefRes, searchRes] = await Promise.allSettled([
        wikiPrefixLookup(q, 16, signal),
        fetchJson(
          `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${enc}+video+game&gsrlimit=8&prop=pageimages|description&piprop=thumbnail&pilicense=any&pithumbsize=400&format=json&origin=*`,
          8000, signal
        )
      ]);
      if (signal && signal.aborted) return [];

      const addGamePages = (pages, basePop) => {
        pages.forEach((p, idx) => {
          if (!p.thumbnail || !p.thumbnail.source) return;
          const rawTitle = p.title || '';
          const desc = p.description || '';
          if (NOISE_RE.test(rawTitle)) return;
          if (!GAME_RE.test(desc) && !/\(video game\)/i.test(rawTitle)) return;
          const cleanTitle = rawTitle.replace(/\s*\([^)]*\)$/, '');
          const tm = titleMatchScore(cleanTitle, q);
          if (tm < 20) return;
          const yrMatch = desc.match(/\b(19\d\d|20\d\d)\b/);
          const yr = yrMatch ? yrMatch[1] : '';
          results.push({
            title: cleanTitle,
            creator: by || '',
            releaseDate: yr,
            sub: `Game${yr ? ' · ' + yr : ''}`,
            cover: p.thumbnail.source,
            square: false,
            score: tm + Math.max(0, basePop - idx * 4)
          });
        });
      };
      if (prefRes.status === 'fulfilled') addGamePages(prefRes.value, 65);
      if (searchRes.status === 'fulfilled') {
        const sPages = searchRes.value && searchRes.value.query && searchRes.value.query.pages
          ? Object.values(searchRes.value.query.pages).sort((a, b) => (a.index || 99) - (b.index || 99))
          : [];
        addGamePages(sPages, 38);
      }
    } else if (mediaType === 'rated') {
      const [prefRes, searchRes] = await Promise.allSettled([
        wikiPrefixLookup(combined, 10, signal),
        fetchJson(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${enc}&gsrlimit=10&prop=pageimages|description&piprop=thumbnail&pilicense=any&pithumbsize=400&format=json&origin=*`, 8000, signal)
      ]);
      if (signal && signal.aborted) return [];
      const addRatedPages = (pages, bonus) => {
        (pages || []).filter(p => p.thumbnail && p.thumbnail.source).forEach((p, idx) => {
          const desc = p.description || '';
          const matchScore = titleMatchScore(p.title, q || combined);
          results.push({
            title: p.title,
            creator: desc.slice(0, 42),
            sub: desc.slice(0, 46) || 'Image',
            cover: p.thumbnail.source,
            square: true,
            score: matchScore + bonus - idx * 3
          });
        });
      };
      if (prefRes.status === 'fulfilled') addRatedPages(prefRes.value, 55);
      if (searchRes.status === 'fulfilled') {
        const sPages = searchRes.value && searchRes.value.query && searchRes.value.query.pages
          ? Object.values(searchRes.value.query.pages).sort((a, b) => (a.index || 99) - (b.index || 99))
          : [];
        addRatedPages(sPages, 30);
      }
    } else {
      try {
        const [songRes, albumRes] = await Promise.allSettled([
          fetchJson(`https://itunes.apple.com/search?term=${enc}&media=music&entity=song&limit=16`, 8000, signal),
          fetchJson(`https://itunes.apple.com/search?term=${enc}&media=music&entity=album&limit=6`, 8000, signal)
        ]);
        if (signal && signal.aborted) return [];
        const JUNK_MUSIC_RE = /\b(karaoke|tribute|lullaby|ringtone|8-bit|in the style of|made famous by)\b/i;
        const userAskedJunk = JUNK_MUSIC_RE.test(combined);
        const addMusicItems = (list, isAlbum) => {
          (list || []).filter(item => item.artworkUrl100).forEach((item, idx) => {
            const title = (isAlbum ? item.collectionName : (item.trackName || item.collectionName)) || q;
            const artist = item.artistName || '';
            const fullText = `${title} ${artist}`;
            const junkPen = (!userAskedJunk && JUNK_MUSIC_RE.test(fullText)) ? -55 : 0;
            const artistBonus = by && artist.toLowerCase().includes(by.toLowerCase()) ? 48 : 0;
            const matchScore = Math.max(
              titleMatchScore(title, q || combined),
              titleMatchScore(fullText, combined)
            );
            const popBonus = Math.max(0, (isAlbum ? 22 : 30) - idx * 2);
            const relFmt = formatReleaseDateStr(item.releaseDate || '');
            const relYr = (item.releaseDate || '').slice(0, 4);
            results.push({
              title,
              artist,
              creator: artist,
              releaseDate: relFmt,
              sub: isAlbum ? `${artist || 'Album'} · Album${relYr ? ' (' + relYr + ')' : ''}` : `${artist || 'Music'}${relYr ? ' · ' + relYr : ''}`,
              cover: upgradeItunesArt(item.artworkUrl100),
              url: item.trackViewUrl || item.collectionViewUrl || '',
              square: true,
              score: matchScore + artistBonus + popBonus + junkPen
            });
          });
        };
        if (songRes.status === 'fulfilled') addMusicItems(songRes.value && songRes.value.results, false);
        if (albumRes.status === 'fulfilled') addMusicItems(albumRes.value && albumRes.value.results, true);
      } catch (e) { if (signal && signal.aborted) return []; }
    }

    // Sort by smart popularity + prefix score, then dedupe by cover URL and normalized title
    results.sort((a, b) => (b.score || 0) - (a.score || 0));
    const seenCovers = new Set();
    const seenTitles = new Set();
    return results.filter(r => {
      if (!r.cover || seenCovers.has(r.cover)) return false;
      const tKey = `${r.title.toLowerCase().trim()}|${(r.sub || '').slice(0, 5)}`;
      if (seenTitles.has(tKey)) return false;
      seenCovers.add(r.cover);
      seenTitles.add(tKey);
      return true;
    }).slice(0, 8);
  }

  function detectMusicPlatform(url) {
    const u = String(url || '').toLowerCase();
    if (u.includes('spotify.com')) return { id: 'spotify', label: 'Spotify', color: '#1db954', text: '#091c10' };
    if (u.includes('music.apple.com') || u.includes('itunes.apple.com')) return { id: 'apple', label: 'Apple Music', color: '#fa2d48', text: '#ffffff' };
    if (u.includes('music.youtube.com') || u.includes('youtube.com') || u.includes('youtu.be')) return { id: 'youtube', label: 'YouTube Music', color: '#ff0033', text: '#ffffff' };
    return { id: 'other', label: 'Soundtrack', color: null, text: '#ffffff' };
  }

  async function autoFillSongFromUrl(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!url) return null;
    const plat = detectMusicPlatform(url);

    // Spotify public keyless oEmbed
    if (plat.id === 'spotify') {
      try {
        const data = await fetchJson(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
        let title = data.title || '';
        let artist = data.author_name || '';
        if (!artist && title.includes(' - ')) {
          const parts = title.split(' - ');
          title = parts[0].trim();
          artist = parts.slice(1).join(' - ').trim();
        }
        return { title, artist, cover: data.thumbnail_url || '', platform: plat.id, url };
      } catch (e) {}
    }

    // Apple Music / iTunes ID lookup
    if (plat.id === 'apple') {
      try {
        const trackMatch = url.match(/[?&]i=(\d+)/);
        const albumMatch = url.match(/\/(\d{6,})(?:[?#]|$)/);
        const id = (trackMatch && trackMatch[1]) || (albumMatch && albumMatch[1]);
        if (id) {
          const data = await fetchJson(`https://itunes.apple.com/lookup?id=${id}`);
          const item = data && data.results && data.results[0];
          if (item) {
            return {
              title: item.trackName || item.collectionName || '',
              artist: item.artistName || '',
              cover: upgradeItunesArt(item.artworkUrl100 || ''),
              platform: plat.id,
              url
            };
          }
        }
      } catch (e) {}
    }

    return null;
  }

  // =========================================================
  // STATE MANAGEMENT
  // =========================================================
  function defaultState() {
    return {
      currentYear: new Date().getFullYear(),
      activeTopicId: 'topic_mood',
      prefs: {
        theme: 'obsidian',
        pixelStyle: 'rounded',
        pixelAnim: 'pop',
        colorblind: false,
        posterWatermark: true,
        dismissedRecapKey: '',
        celebratedMilestones: [],
        onboarded: false,
        displayName: '',
        weekStart: 'sun',     // 'sun' | 'mon'
        defaultView: 'grid',  // 'grid' | 'month'
        haptics: true,
        lastBackupAt: null
      },
      topics: [
        {
          id: 'topic_mood',
          name: 'Mood',
          multi: false,
          mediaType: 'none',
          options: JSON.parse(JSON.stringify(TOPIC_PRESETS[0].options))
        },
        {
          id: 'topic_habits',
          name: 'Daily Habits',
          multi: true,
          mediaType: 'none',
          options: JSON.parse(JSON.stringify(TOPIC_PRESETS[1].options))
        }
      ],
      entries: {},
      partners: [],
      hotStreaks: [],
      monthlySongs: {}, // monthlySongs[year][monthIndex] = { title, artist, url, platform, coverUrl }
      goals: {},        // goals[topicId][year] = number
      backlog: {}       // backlog[topicId] = [{ id, title, creator, releaseDate, coverUrl, note, addedAt }]
    };
  }

  function ensureStateShape(s) {
    if (!s.prefs || typeof s.prefs !== 'object') s.prefs = {};
    if (!THEMES.some(t => t.id === s.prefs.theme)) s.prefs.theme = 'obsidian';
    if (!PIXEL_STYLES.some(p => p.id === s.prefs.pixelStyle)) s.prefs.pixelStyle = 'rounded';
    if (!PIXEL_ANIMS.some(a => a.id === s.prefs.pixelAnim)) s.prefs.pixelAnim = 'pop';
    if (typeof s.prefs.colorblind !== 'boolean') s.prefs.colorblind = false;
    if (typeof s.prefs.posterWatermark !== 'boolean') s.prefs.posterWatermark = true;
    if (typeof s.prefs.dismissedRecapKey !== 'string') s.prefs.dismissedRecapKey = '';
    if (!Array.isArray(s.prefs.celebratedMilestones)) s.prefs.celebratedMilestones = [];
    if (typeof s.prefs.onboarded !== 'boolean') s.prefs.onboarded = false;
    if (typeof s.prefs.displayName !== 'string') s.prefs.displayName = '';
    if (s.prefs.weekStart !== 'sun' && s.prefs.weekStart !== 'mon') s.prefs.weekStart = 'sun';
    if (s.prefs.defaultView !== 'grid' && s.prefs.defaultView !== 'month') s.prefs.defaultView = 'grid';
    if (typeof s.prefs.haptics !== 'boolean') s.prefs.haptics = true;
    if (s.prefs.lastBackupAt !== null && typeof s.prefs.lastBackupAt !== 'number') s.prefs.lastBackupAt = null;
    if (!Array.isArray(s.partners)) s.partners = [];
    if (!Array.isArray(s.hotStreaks)) s.hotStreaks = [];
    if (!s.entries || typeof s.entries !== 'object') s.entries = {};
    if (!s.monthlySongs || typeof s.monthlySongs !== 'object') s.monthlySongs = {};
    if (!s.goals || typeof s.goals !== 'object') s.goals = {};
    if (!s.backlog || typeof s.backlog !== 'object') s.backlog = {};
    (s.topics || []).forEach(t => {
      if (!t.mediaType) t.mediaType = 'none';
      // Sync 5-scale media topics to Huelet's 1-5 sentiment ramp (1 Red -> 5 Green) so legacy saved topics never mismatch!
      if (t.mediaType !== 'none' && !t.multi && Array.isArray(t.options) && t.options.length === 5) {
        t.options.forEach((opt, idx) => {
          const m = String(opt.label || '').match(/(\d)\s*\/\s*5/);
          const score = m ? Number(m[1]) : (5 - idx);
          if (score >= 1 && score <= 5 && HUELET_SCORE_COLORS[score]) {
            opt.color = HUELET_SCORE_COLORS[score];
          }
        });
      }
    });
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed.topics || !parsed.topics.length) return defaultState();
      return ensureStateShape(parsed);
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();
  let quickPaintOptionId = null;
  let selectedDate = null;
  let editingTopicId = null;
  let lastPoppedKey = null;
  let toastTimer = null;
  let insightsTab = 'overview';
  let viewMode = state.prefs.defaultView === 'month' ? 'month' : 'grid'; // 'grid' | 'month' | 'shelf'
  let focusedMonth = new Date().getMonth();
  let shelfFilterOptId = 'all';
  let shelfSortBy = 'newest';
  let shelfSearchQuery = '';
  let shelfSubTab = 'logged'; // 'logged' | 'backlog'
  let pendingBacklogMoveId = null;
  let goalEditorOpen = false;
  let lastPoppedColor = '';
  let activePartnerId = null;
  let partnerViewMode = 'theirs'; // 'theirs' (Partner Huelet / Shared Media) | 'mine'
  let deferredInstallPrompt = null;
  let hoverToken = 0;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast('Storage full or restricted in private mode');
    }
  }

  function hapticTap(ms = 10) {
    if (!state.prefs.haptics) return;
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }

  function getWeekdayOrder() {
    return state.prefs.weekStart === 'mon' ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  }

  function getMonthStartOffset(year, monthIdx) {
    const dow = new Date(year, monthIdx, 1).getDay(); // 0=Sun..6=Sat
    return state.prefs.weekStart === 'mon' ? (dow + 6) % 7 : dow;
  }

  let activeUndoFn = null;

  function showToast(msg, undoFn = null, actionLabel = 'Undo') {
    const el = document.getElementById('toast');
    const msgEl = document.getElementById('toast-msg');
    const undoBtn = document.getElementById('toast-undo-btn');
    msgEl.textContent = msg;
    activeUndoFn = typeof undoFn === 'function' ? undoFn : null;
    undoBtn.textContent = actionLabel || 'Undo';
    undoBtn.style.display = activeUndoFn ? 'inline-block' : 'none';
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
      activeUndoFn = null;
    }, activeUndoFn ? 6500 : 2500);
  }

  document.getElementById('toast-undo-btn').onclick = async () => {
    const fn = activeUndoFn;
    activeUndoFn = null;
    document.getElementById('toast').classList.remove('show');
    clearTimeout(toastTimer);
    if (fn) await fn();
  };

  function getActiveTheme() {
    return THEMES.find(t => t.id === state.prefs.theme) || THEMES[0];
  }

  function getOptionColor(topic, opt) {
    if (!opt) return '#e5b368';
    // Enforce unified Huelet 1-5 sentiment scale across all 5-level media topics (Main Grid, Legend, Breakdown, Shelf, Posters, Reviews)
    if (topic && isMediaTopic(topic) && !topic.multi && Array.isArray(topic.options) && topic.options.length === 5) {
      const rating = getOptionRating(topic, opt.id);
      if (rating !== null && rating >= 1 && rating <= 5) {
        return getHueletScoreColor(rating);
      }
    }
    if (!state.prefs.colorblind) return opt.color;
    const idx = topic && Array.isArray(topic.options) ? topic.options.findIndex(o => o.id === opt.id) : -1;
    return COLORBLIND_PALETTE[(idx >= 0 ? idx : 0) % COLORBLIND_PALETTE.length];
  }

  function applyPreferences() {
    const themeObj = getActiveTheme();
    document.documentElement.setAttribute('data-theme', themeObj.id);
    document.documentElement.setAttribute('data-pixel-style', state.prefs.pixelStyle);
    document.documentElement.setAttribute('data-pixel-anim', state.prefs.pixelAnim || 'pop');
    document.getElementById('meta-theme-color').setAttribute('content', themeObj.bg);
    updateDynamicIcon(themeObj);
  }

  let lastIconThemeId = null;

  function updateDynamicIcon(themeObj) {
    if (lastIconThemeId === themeObj.id) return;
    lastIconThemeId = themeObj.id;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 192;
      canvas.height = 192;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = themeObj.bg;
      ctx.fillRect(0, 0, 192, 192);
      const tiles = [
        { c: 0, r: 0, top: '#4ecea0', base: '#2ea87e', star: false },
        { c: 1, r: 0, top: '#f7ce8a', base: '#e5b368', star: false },
        { c: 0, r: 1, top: '#f49a80', base: '#e07a5f', star: false },
        { c: 1, r: 1, top: '#ba9cf0', base: '#9d7cd8', star: true }
      ];
      const margin = 34;
      const gap = 12;
      const size = (192 - margin * 2 - gap) / 2;
      const rad = 16;
      tiles.forEach(t => {
        const x = margin + t.c * (size + gap);
        const y = margin + t.r * (size + gap);
        const grad = ctx.createLinearGradient(x, y, x, y + size);
        grad.addColorStop(0, t.top);
        grad.addColorStop(1, t.base);
        ctx.fillStyle = grad;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, size, size, rad);
        else ctx.rect(x, y, size, size);
        ctx.fill();
        if (t.star) {
          const cx = x + size / 2;
          const cy = y + size / 2;
          const outer = size * 0.30;
          const inner = size * 0.105;
          ctx.fillStyle = '#fffdf8';
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const ang = -Math.PI / 2 + i * (Math.PI / 4);
            const r = i % 2 === 0 ? outer : inner;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      });
      const iconUrl = canvas.toDataURL('image/png');
      document.getElementById('apple-icon-link').href = iconUrl;
      document.getElementById('favicon-link').href = iconUrl;
    } catch (e) {}
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swUpdatePrompted = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || swUpdatePrompted) return;
      swUpdatePrompted = true;
      showToast('New Huelet update ready', () => location.reload(), 'Refresh');
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = document.getElementById('pwa-install-btn');
    const tip = document.getElementById('install-device-tip');
    if (btn) btn.style.display = 'flex';
    if (tip) tip.style.display = 'none';
  });

  // =========================================================
  // DATE & ENTRY HELPERS
  // =========================================================
  function getActiveTopic() {
    return state.topics.find(t => t.id === state.activeTopicId) || state.topics[0];
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  }

  function daysInYear(year) {
    return isLeapYear(year) ? 366 : 365;
  }

  function isValidDate(year, monthIndex, day) {
    const d = new Date(year, monthIndex, day);
    return d.getFullYear() === year && d.getMonth() === monthIndex && d.getDate() === day;
  }

  function formatDateKey(monthIndex, day) {
    return String(monthIndex + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  }

  function parseDateKey(dateKey) {
    const [mm, dd] = dateKey.split('-').map(Number);
    return { monthIndex: mm - 1, day: dd };
  }

  function extraPhotoKey(topicId, year, dateKey, extraId) {
    return `${topicId}|${year}|${dateKey}|${extraId}`;
  }

  function getEntry(topicId, year, dateKey) {
    return (((state.entries[topicId] || {})[year] || {})[dateKey]) || { colors: [], note: '', highlight: '', creator: '', releaseDate: '', grade: '', coverUrl: '', extras: [] };
  }

  function setEntry(topicId, year, dateKey, entry) {
    if (!state.entries[topicId]) state.entries[topicId] = {};
    if (!state.entries[topicId][year]) state.entries[topicId][year] = {};
    const hasColors = entry.colors && entry.colors.length > 0;
    const hasNote = entry.note && entry.note.trim();
    const hasHighlight = entry.highlight && entry.highlight.trim();
    const hasCreator = entry.creator && entry.creator.trim();
    const hasRelease = entry.releaseDate && entry.releaseDate.trim();
    const hasGrade = entry.grade && entry.grade.trim();
    const hasCoverUrl = entry.coverUrl && entry.coverUrl.trim();
    const hasVaultPhoto = Boolean(entry.hasPhoto || PhotoVault.keys.has(photoKey(topicId, year, dateKey)));
    const isReading = entry.status === 'reading';
    const cleanExtras = Array.isArray(entry.extras)
      ? entry.extras.filter(ex => ex && ((ex.title && ex.title.trim()) || ex.optId || ex.score || ex.status === 'reading' || (ex.note && ex.note.trim()) || ex.coverUrl))
      : [];
    if (!hasColors && !hasNote && !hasHighlight && !hasCreator && !hasRelease && !hasGrade && !hasCoverUrl && !hasVaultPhoto && !isReading && !cleanExtras.length) {
      delete state.entries[topicId][year][dateKey];
    } else {
      const clean = { colors: entry.colors || [], note: entry.note || '' };
      if (hasHighlight) clean.highlight = entry.highlight.trim();
      if (hasCreator) clean.creator = entry.creator.trim();
      if (hasRelease) clean.releaseDate = entry.releaseDate.trim();
      if (hasGrade) clean.grade = entry.grade.trim();
      if (hasCoverUrl) clean.coverUrl = entry.coverUrl.trim();
      if (hasVaultPhoto) clean.hasPhoto = true;
      if (isReading) clean.status = 'reading';
      if ('primaryOptId' in entry) clean.primaryOptId = entry.primaryOptId || '';
      if (cleanExtras.length) clean.extras = cleanExtras;
      state.entries[topicId][year][dateKey] = clean;
    }
    saveState();
  }

  function getTopicGoal(topicId, year) {
    const val = Number(((state.goals || {})[topicId] || {})[year] || 0);
    return val > 0 ? Math.round(val) : 0;
  }

  function setTopicGoal(topicId, year, target) {
    if (!state.goals) state.goals = {};
    if (!state.goals[topicId]) state.goals[topicId] = {};
    const n = Math.round(Number(target) || 0);
    if (n > 0) state.goals[topicId][year] = Math.min(999, n);
    else delete state.goals[topicId][year];
    saveState();
  }

  function backlogPhotoKey(topicId, itemId) {
    return `backlog|${topicId}|${itemId}`;
  }

  function getTopicBacklog(topicId) {
    if (!state.backlog) state.backlog = {};
    if (!Array.isArray(state.backlog[topicId])) state.backlog[topicId] = [];
    return state.backlog[topicId];
  }

  function addBacklogItem(topicId, item) {
    const list = getTopicBacklog(topicId);
    const id = item.id || ('bl_' + Date.now() + '_' + Math.floor(Math.random() * 999));
    const entry = {
      id,
      title: (item.title || '').trim(),
      creator: (item.creator || '').trim(),
      releaseDate: (item.releaseDate || '').trim(),
      coverUrl: (item.coverUrl || '').trim(),
      note: (item.note || '').trim(),
      addedAt: Date.now()
    };
    list.unshift(entry);
    saveState();
    return entry;
  }

  async function removeBacklogItem(topicId, itemId) {
    const list = getTopicBacklog(topicId);
    state.backlog[topicId] = list.filter(x => x.id !== itemId);
    await PhotoVault.del(backlogPhotoKey(topicId, itemId));
    saveState();
  }

  function getMonthlySong(year, monthIndex) {
    return ((state.monthlySongs[year] || {})[monthIndex]) || null;
  }

  function setMonthlySong(year, monthIndex, songObj) {
    if (!state.monthlySongs[year]) state.monthlySongs[year] = {};
    if (!songObj || (!songObj.title && !songObj.url)) {
      delete state.monthlySongs[year][monthIndex];
    } else {
      state.monthlySongs[year][monthIndex] = songObj;
    }
    saveState();
  }

  function pluralDays(n) {
    return n === 1 ? '1 day' : `${n} days`;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  function isSafeExternalUrl(url) {
    return /^https?:\/\//i.test(String(url || '').trim());
  }

  // Luminance-aware text contrast (#111 on light swatches, #fff on dark swatches)
  function contrastTextColor(hex) {
    const m = String(hex || '').trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return '#111111';
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.56 ? '#111111' : '#ffffff';
  }

  function isMediaTopic(topic) {
    return Boolean(topic && topic.mediaType && topic.mediaType !== 'none');
  }

  function isProgressMediaTopic(topic) {
    return Boolean(topic && (topic.mediaType === 'book' || topic.mediaType === 'game'));
  }

  function getProgressCopy(topic) {
    const isGame = topic && topic.mediaType === 'game';
    return isGame
      ? {
          activeLabel: 'Currently Playing',
          shortStatus: 'Playing',
          verbToday: '+ Played Today',
          verbDone: '✓ Played',
          finishBtn: 'Finish',
          startBtn: 'Start Playing',
          noteLabel: 'Session Note (optional)',
          notePlaceholder: 'Favorite moment, boss fight, quest, or highlight from today...',
          hint: 'In progress — no score or review needed yet. Rate it when you finish!'
        }
      : {
          activeLabel: 'Currently Reading',
          shortStatus: 'Reading',
          verbToday: '+ Read Today',
          verbDone: '✓ Read',
          finishBtn: 'Finish',
          startBtn: 'Start Reading',
          noteLabel: 'Reading Note (optional)',
          notePlaceholder: 'Favorite quote, moment, chapter, or scene from today...',
          hint: 'In progress — no score or review needed yet. Rate it when you finish!'
        };
  }

  function parseHexRgb(hex) {
    let s = String(hex || '').trim().replace(/^#/, '');
    if (s.length === 3) s = s.split('').map(c => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(s)) return null;
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function blendHex(hexA, hexB, weightA = 0.45) {
    const a = parseHexRgb(hexA);
    const b = parseHexRgb(hexB);
    if (!a || !b) return hexA || hexB || '#888888';
    const w = Math.max(0, Math.min(1, weightA));
    const r = Math.round(a[0] * w + b[0] * (1 - w));
    const g = Math.round(a[1] * w + b[1] * (1 - w));
    const bl = Math.round(a[2] * w + b[2] * (1 - w));
    return '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function getSoftReadingColor(baseHex, theme) {
    const t = theme || getActiveTheme();
    return blendHex(baseHex, t.empty || '#ece7ea', 0.44);
  }

  function getInProgressColor(theme) {
    const t = theme || getActiveTheme();
    return blendHex(t.accent || '#a85a73', t.empty || '#ece7ea', 0.28);
  }

  function getPrimaryOptId(topic, entry, optionMap) {
    if (!entry) return null;
    if ('primaryOptId' in entry) {
      const pid = entry.primaryOptId;
      return (pid && optionMap[pid]) ? pid : null;
    }
    const cols = entry.colors || [];
    for (let i = 0; i < cols.length; i++) {
      if (optionMap[cols[i]]) return cols[i];
    }
    return null;
  }

  function resolveDayVisualAtoms(topic, entry, optionMap, theme) {
    if (!entry) return [];
    const t = theme || getActiveTheme();
    if (!isProgressMediaTopic(topic)) {
      return (entry.colors || [])
        .filter(cid => optionMap[cid])
        .map(cid => ({ color: optionMap[cid], baseColor: optionMap[cid], tone: 'full', optId: cid, title: entry.highlight || '' }));
    }
    const atoms = [];
    const pOptId = getPrimaryOptId(topic, entry, optionMap);
    const pReading = entry.status === 'reading';
    if (pReading) {
      if (pOptId) {
        atoms.push({
          color: getSoftReadingColor(optionMap[pOptId], t),
          baseColor: optionMap[pOptId],
          tone: 'soft',
          optId: pOptId,
          title: entry.highlight || ''
        });
      } else {
        atoms.push({
          color: getInProgressColor(t),
          baseColor: t.accent,
          tone: 'progress',
          optId: null,
          title: entry.highlight || ''
        });
      }
    } else if (pOptId) {
      atoms.push({
        color: optionMap[pOptId],
        baseColor: optionMap[pOptId],
        tone: 'full',
        optId: pOptId,
        title: entry.highlight || ''
      });
    }

    if (Array.isArray(entry.extras) && entry.extras.length) {
      entry.extras.forEach(ex => {
        if (!ex) return;
        const exOptId = (ex.optId && optionMap[ex.optId])
          ? ex.optId
          : (ex.score ? findOptionIdForScore(topic, ex.score) : null);
        const validExOpt = (exOptId && optionMap[exOptId]) ? exOptId : null;
        if (ex.status === 'reading') {
          if (validExOpt) {
            atoms.push({
              color: getSoftReadingColor(optionMap[validExOpt], t),
              baseColor: optionMap[validExOpt],
              tone: 'soft',
              optId: validExOpt,
              title: ex.title || ''
            });
          } else {
            atoms.push({
              color: getInProgressColor(t),
              baseColor: t.accent,
              tone: 'progress',
              optId: null,
              title: ex.title || ''
            });
          }
        } else if (validExOpt) {
          atoms.push({
            color: optionMap[validExOpt],
            baseColor: optionMap[validExOpt],
            tone: 'full',
            optId: validExOpt,
            title: ex.title || ''
          });
        }
      });
    }
    return atoms;
  }

  function syncEntryColorsFromSlots(topic, entry) {
    const validIds = new Set(topic.options.map(o => o.id));
    const cols = [];
    const pOpt = ('primaryOptId' in entry)
      ? (validIds.has(entry.primaryOptId) ? entry.primaryOptId : null)
      : ((entry.colors || []).find(c => validIds.has(c)) || null);
    if (pOpt) cols.push(pOpt);
    if (Array.isArray(entry.extras)) {
      entry.extras.forEach(ex => {
        if (!ex) return;
        const eOpt = (ex.optId && validIds.has(ex.optId))
          ? ex.optId
          : (ex.score ? findOptionIdForScore(topic, ex.score) : null);
        if (eOpt && validIds.has(eOpt)) cols.push(eOpt);
      });
    }
    entry.colors = cols;
  }

  function collectActiveProgressRuns(topic) {
    if (!isProgressMediaTopic(topic)) return [];
    const byYear = state.entries[topic.id] || {};
    const optMap = {};
    topic.options.forEach(o => { optMap[o.id] = o; });
    const now = new Date();
    const todayYear = now.getFullYear();
    const todayKey = formatDateKey(now.getMonth(), now.getDate());
    const runsMap = new Map();

    const years = Object.keys(byYear).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    years.forEach(yr => {
      const yearData = byYear[yr] || {};
      const keys = Object.keys(yearData).sort();
      keys.forEach(dk => {
        const e = yearData[dk];
        if (!e) return;

        const considerSlot = (title, creator, releaseDate, coverUrl, pKey, status, optId, score, extraId) => {
          const cleanTitle = (title || '').trim();
          if (!cleanTitle || status !== 'reading' || optId || score) return;
          const norm = cleanTitle.toLowerCase();
          const hasVault = pKey && PhotoVault.keys.has(pKey);
          const isToday = yr === todayYear && dk === todayKey;
          const existing = runsMap.get(norm);
          if (existing) {
            existing.daysCount++;
            existing.latestYear = yr;
            existing.latestDateKey = dk;
            if (creator) existing.creator = creator;
            if (releaseDate) existing.releaseDate = releaseDate;
            if (hasVault) existing.photoKey = pKey;
            if (coverUrl) existing.coverUrl = coverUrl;
            if (isToday) {
              existing.loggedToday = true;
              existing.todayExtraId = extraId || null;
            }
          } else {
            runsMap.set(norm, {
              title: cleanTitle,
              normTitle: norm,
              creator: (creator || '').trim(),
              releaseDate: (releaseDate || '').trim(),
              coverUrl: (coverUrl || '').trim(),
              photoKey: hasVault ? pKey : null,
              firstYear: yr,
              firstDateKey: dk,
              latestYear: yr,
              latestDateKey: dk,
              daysCount: 1,
              loggedToday: isToday,
              todayExtraId: isToday ? (extraId || null) : null
            });
          }
        };

        const pOptId = getPrimaryOptId(topic, e, optMap);
        const pScore = parseHueletScore(e.grade, null);
        considerSlot(e.highlight, e.creator, e.releaseDate, e.coverUrl, photoKey(topic.id, yr, dk), e.status, pOptId, pScore, null);

        if (Array.isArray(e.extras)) {
          e.extras.forEach(ex => {
            if (!ex) return;
            const exOptId = (ex.optId && optMap[ex.optId]) ? ex.optId : null;
            const exScore = ex.score || parseHueletScore(ex.grade, null);
            considerSlot(ex.title, ex.creator, ex.releaseDate, ex.coverUrl, extraPhotoKey(topic.id, yr, dk, ex.id), ex.status, exOptId, exScore, ex.id);
          });
        }
      });
    });

    return Array.from(runsMap.values()).sort((a, b) =>
      (b.latestYear - a.latestYear) || b.latestDateKey.localeCompare(a.latestDateKey)
    );
  }

  async function logProgressSessionForDate(topic, run, year, monthIndex, day, coverDataUrlOverride = null) {
    const dk = formatDateKey(monthIndex, day);
    const entry = getEntry(topic.id, year, dk);
    const normTarget = (run.title || '').trim().toLowerCase();
    const optMap = {};
    topic.options.forEach(o => { optMap[o.id] = o; });

    // Prevent duplicate entry of the exact same title on the same day
    if ((entry.highlight || '').trim().toLowerCase() === normTarget) return { duplicate: true, extraId: null };
    if (Array.isArray(entry.extras)) {
      const dupEx = entry.extras.find(ex => ex && (ex.title || '').trim().toLowerCase() === normTarget);
      if (dupEx) return { duplicate: true, extraId: dupEx.id };
    }

    const coverDataUrl = coverDataUrlOverride
      || (run.photoKey && PhotoVault.keys.has(run.photoKey) ? await PhotoVault.get(run.photoKey) : null);

    const hasPrimaryContent = Boolean(
      (entry.highlight && entry.highlight.trim())
      || (entry.colors && entry.colors.length)
      || entry.status === 'reading'
      || (entry.note && entry.note.trim())
      || entry.coverUrl
      || PhotoVault.keys.has(photoKey(topic.id, year, dk))
    );

    if (!hasPrimaryContent) {
      if (coverDataUrl) await PhotoVault.put(photoKey(topic.id, year, dk), coverDataUrl);
      setEntry(topic.id, year, dk, {
        colors: [],
        primaryOptId: '',
        status: 'reading',
        highlight: run.title,
        creator: run.creator || '',
        releaseDate: run.releaseDate || '',
        grade: '',
        note: '',
        coverUrl: run.coverUrl || '',
        hasPhoto: Boolean(coverDataUrl),
        extras: Array.isArray(entry.extras) ? entry.extras : []
      });
      return { duplicate: false, extraId: null };
    }

    const newExtraId = 'ex_' + Date.now() + '_' + Math.floor(Math.random() * 999);
    const nextExtras = Array.isArray(entry.extras) ? entry.extras.slice() : [];
    nextExtras.push({
      id: newExtraId,
      title: run.title,
      creator: run.creator || '',
      releaseDate: run.releaseDate || '',
      score: null,
      optId: '',
      status: 'reading',
      note: '',
      coverUrl: run.coverUrl || ''
    });
    if (coverDataUrl) await PhotoVault.put(extraPhotoKey(topic.id, year, dk, newExtraId), coverDataUrl);
    const pOpt = getPrimaryOptId(topic, entry, optMap);
    const updated = {
      ...entry,
      primaryOptId: pOpt || '',
      extras: nextExtras
    };
    syncEntryColorsFromSlots(topic, updated);
    setEntry(topic.id, year, dk, updated);
    return { duplicate: false, extraId: newExtraId };
  }

  function retroFillProgressSessions(topic, title, optId, score, finishYear, finishDateKey) {
    if (!isProgressMediaTopic(topic)) return 0;
    const normTitle = (title || '').trim().toLowerCase();
    if (!normTitle || !optId) return 0;
    const byYear = state.entries[topic.id];
    if (!byYear) return 0;

    const fp = parseDateKey(finishDateKey);
    const finishMs = new Date(finishYear, fp.monthIndex, fp.day).getTime();
    const minMs = finishMs - 365 * 86400000;
    const scoreStr = score ? `${score}/5` : '';
    let updatedCount = 0;

    [finishYear - 1, finishYear].forEach(yr => {
      const yearData = byYear[yr];
      if (!yearData) return;
      Object.keys(yearData).forEach(dk => {
        const dp = parseDateKey(dk);
        const dtMs = new Date(yr, dp.monthIndex, dp.day).getTime();
        if (dtMs > finishMs || dtMs < minMs) return;
        const isSameDay = (yr === finishYear && dk === finishDateKey);
        if (isSameDay) return;
        const entry = yearData[dk];
        if (!entry) return;
        let touched = false;

        if (entry.status === 'reading' && (entry.highlight || '').trim().toLowerCase() === normTitle) {
          entry.primaryOptId = optId;
          if (scoreStr) entry.grade = scoreStr;
          touched = true;
          updatedCount++;
        }

        if (Array.isArray(entry.extras)) {
          entry.extras.forEach(ex => {
            if (!ex) return;
            if (ex.status === 'reading' && (ex.title || '').trim().toLowerCase() === normTitle) {
              ex.optId = optId;
              ex.score = score || null;
              touched = true;
              updatedCount++;
            }
          });
        }

        if (touched) {
          syncEntryColorsFromSlots(topic, entry);
        }
      });
    });

    if (updatedCount > 0) saveState();
    return updatedCount;
  }

  function getOptionRating(topic, optId) {
    if (!topic || !optId) return null;
    const idx = topic.options.findIndex(o => o.id === optId);
    if (idx === -1) return null;
    const lbl = topic.options[idx].label || '';
    const m = lbl.match(/(\d(?:\.\d)?)\s*\/\s*5/);
    if (m) return Number(m[1]);
    if (isMediaTopic(topic) && topic.options.length === 5) return 5 - idx;
    return null;
  }

  function formatStars(rating) {
    if (!rating) return '';
    const full = Math.round(rating);
    return '★'.repeat(Math.max(0, Math.min(5, full))) + '☆'.repeat(Math.max(0, 5 - full));
  }

  function daysBetweenKeys(year, keyA, keyB) {
    const a = parseDateKey(keyA);
    const b = parseDateKey(keyB);
    const da = new Date(year, a.monthIndex, a.day);
    const db = new Date(year, b.monthIndex, b.day);
    return Math.round(Math.abs(db - da) / 86400000);
  }

  // Group multi-day reading/playing runs into 1 finished item on Shelf & Goals,
  // while keeping rewatches/rereads separated cleanly. Active unrated "reading" runs stay in Currently Reading.
  function collectShelfItems(topic, year) {
    const yearData = (state.entries[topic.id] || {})[year] || {};
    const optMap = {};
    topic.options.forEach(o => { optMap[o.id] = o; });
    const isProgress = isProgressMediaTopic(topic);

    const keys = Object.keys(yearData).sort();
    const groups = [];
    const lastByTitle = new Map();

    // For books/games, also check prior year tail (e.g. started Dec 26, finished Jan 10)
    const prevYearSessionMeta = new Map();
    if (isProgress) {
      const prevData = (state.entries[topic.id] || {})[year - 1] || {};
      Object.keys(prevData).sort().forEach(dk => {
        const e = prevData[dk];
        if (!e) return;
        const addPrev = (title, status, optId, score) => {
          const norm = (title || '').trim().toLowerCase();
          if (!norm || status !== 'reading' || (!optId && !score)) return;
          const prev = prevYearSessionMeta.get(norm) || { count: 0, firstKey: dk };
          prev.count++;
          prevYearSessionMeta.set(norm, prev);
        };
        const pOpt = getPrimaryOptId(topic, e, optMap);
        addPrev(e.highlight, e.status, pOpt, parseHueletScore(e.grade, null));
        if (Array.isArray(e.extras)) {
          e.extras.forEach(ex => {
            if (!ex) return;
            const exOpt = (ex.optId && optMap[ex.optId]) ? ex.optId : null;
            addPrev(ex.title, ex.status, exOpt, ex.score || parseHueletScore(ex.grade, null));
          });
        }
      });
    }

    keys.forEach(dk => {
      const e = yearData[dk];
      const pKey = photoKey(topic.id, year, dk);
      const hasVault = PhotoVault.keys.has(pKey);
      const primaryOptId = getPrimaryOptId(topic, e, optMap);
      const primaryOpt = primaryOptId ? optMap[primaryOptId] : null;
      const primaryRating = getOptionRating(topic, primaryOptId);
      const primaryIsActiveReading = isProgress && e.status === 'reading' && !primaryOptId && !parseHueletScore(e.grade, null);
      const hasAnything = !primaryIsActiveReading && (Boolean(primaryOptId) || (e.highlight && e.highlight.trim()) || (e.note && e.note.trim()) || hasVault || e.coverUrl);

      const pushShelfRecord = (rec) => {
        const title = (rec.title || '').trim();
        const normTitle = title ? title.toLowerCase() : '';
        const prevGroup = normTitle ? lastByTitle.get(normTitle) : null;
        const maxGap = (isProgress && (rec.isReadingSession || (prevGroup && prevGroup.hasReadingSessions))) ? 180 : 5;
        if (prevGroup && daysBetweenKeys(year, prevGroup.latestDateKey, dk) <= maxGap && prevGroup.latestDateKey !== dk) {
          prevGroup.daysCount++;
          prevGroup.latestDateKey = dk;
          prevGroup.extraId = rec.extraId || null;
          if (rec.isReadingSession) prevGroup.hasReadingSessions = true;
          else prevGroup.hasFinishedDay = true;
          if (rec.opt) { prevGroup.optId = rec.optId; prevGroup.opt = rec.opt; prevGroup.rating = rec.rating; }
          if (rec.creator) prevGroup.creator = rec.creator;
          if (rec.releaseDate) prevGroup.releaseDate = rec.releaseDate;
          if (rec.grade) prevGroup.grade = rec.grade;
          if (rec.note) prevGroup.note = rec.note;
          if (rec.photoKey) prevGroup.photoKey = rec.photoKey;
          if (rec.coverUrl) prevGroup.coverUrl = rec.coverUrl;
        } else {
          const carryPrev = (isProgress && normTitle && prevYearSessionMeta.has(normTitle)) ? prevYearSessionMeta.get(normTitle) : null;
          if (carryPrev) prevYearSessionMeta.delete(normTitle);
          const item = {
            title: title || `${MONTHS_ABBR[parseDateKey(dk).monthIndex]} ${parseDateKey(dk).day}`,
            hasExplicitTitle: Boolean(title),
            extraId: rec.extraId || null,
            creator: rec.creator || '',
            releaseDate: rec.releaseDate || '',
            grade: rec.grade || '',
            note: rec.note || '',
            firstDateKey: dk,
            latestDateKey: dk,
            daysCount: 1 + (carryPrev ? carryPrev.count : 0),
            hasReadingSessions: Boolean(rec.isReadingSession || carryPrev),
            hasFinishedDay: !rec.isReadingSession,
            optId: rec.optId || null,
            opt: rec.opt || null,
            rating: rec.rating,
            photoKey: rec.photoKey || null,
            coverUrl: rec.coverUrl || ''
          };
          groups.push(item);
          if (normTitle) lastByTitle.set(normTitle, item);
        }
      };

      if (hasAnything) {
        pushShelfRecord({
          title: (e.highlight || '').trim(),
          extraId: null,
          creator: (e.creator || '').trim(),
          releaseDate: (e.releaseDate || '').trim(),
          grade: (e.grade || '').trim(),
          note: (e.note || '').trim(),
          isReadingSession: isProgress && e.status === 'reading',
          optId: primaryOptId,
          opt: primaryOpt,
          rating: primaryRating,
          photoKey: hasVault ? pKey : null,
          coverUrl: e.coverUrl || ''
        });
      }

      if (Array.isArray(e.extras) && e.extras.length) {
        e.extras.forEach(ex => {
          if (!ex) return;
          const exOptId = (ex.optId && optMap[ex.optId]) ? ex.optId : (ex.score ? findOptionIdForScore(topic, ex.score) : null);
          const exOpt = exOptId ? optMap[exOptId] : null;
          const exIsActiveReading = isProgress && ex.status === 'reading' && !exOptId && !ex.score;
          if (exIsActiveReading) return;
          const exPKey = extraPhotoKey(topic.id, year, dk, ex.id);
          const hasExVault = PhotoVault.keys.has(exPKey);
          pushShelfRecord({
            title: (ex.title || '').trim(),
            extraId: ex.id,
            creator: (ex.creator || '').trim(),
            releaseDate: (ex.releaseDate || '').trim(),
            grade: ex.score ? `${ex.score}/5` : (ex.grade || ''),
            note: (ex.note || '').trim(),
            isReadingSession: isProgress && ex.status === 'reading',
            optId: exOptId,
            opt: exOpt,
            rating: ex.score || getOptionRating(topic, exOptId),
            photoKey: hasExVault ? exPKey : null,
            coverUrl: ex.coverUrl || ''
          });
        });
      }
    });

    return groups.sort((a, b) => b.latestDateKey.localeCompare(a.latestDateKey));
  }

  function formatDateSpan(firstKey, latestKey) {
    const a = parseDateKey(firstKey);
    const b = parseDateKey(latestKey);
    if (firstKey === latestKey) return `${MONTHS_ABBR[a.monthIndex]} ${a.day}`;
    if (a.monthIndex === b.monthIndex) return `${MONTHS_ABBR[a.monthIndex]} ${a.day}–${b.day}`;
    return `${MONTHS_ABBR[a.monthIndex]} ${a.day} – ${MONTHS_ABBR[b.monthIndex]} ${b.day}`;
  }

  // =========================================================
  // STATS & ON-DEVICE SMART PATTERNS ENGINE
  // =========================================================
  function computeStats(topic, year) {
    const yearData = (state.entries[topic.id] || {})[year] || {};
    const validIds = new Set(topic.options.map(o => o.id));
    const counts = {};
    topic.options.forEach(o => counts[o.id] = 0);

    const monthlyCounts = new Array(12).fill(0);
    const weekdayCounts = new Array(7).fill(0);
    const loggedSet = new Set();
    let totalLoggedDays = 0;
    let bestStreak = 0;
    let run = 0;
    const allKeys = [];

    const isProgress = isProgressMediaTopic(topic);
    const optMap = {};
    topic.options.forEach(o => { optMap[o.id] = o; });

    for (let m = 0; m < 12; m++) {
      for (let d = 1; d <= 31; d++) {
        if (!isValidDate(year, m, d)) continue;
        const key = formatDateKey(m, d);
        allKeys.push(key);
        const entry = yearData[key];
        const extrasList = (entry && Array.isArray(entry.extras)) ? entry.extras : [];

        if (isProgress) {
          const pOpt = getPrimaryOptId(topic, entry, optMap);
          const pReading = Boolean(entry && entry.status === 'reading');
          const hasAnyActivity = Boolean(
            pOpt || pReading || extrasList.some(ex => ex && (ex.status === 'reading' || (ex.optId && validIds.has(ex.optId)) || ex.score))
          );
          if (hasAnyActivity) {
            totalLoggedDays++;
            monthlyCounts[m]++;
            weekdayCounts[new Date(year, m, d).getDay()]++;
            loggedSet.add(key);
            // Only finished ratings tally into the 1–5 rating breakdown (so a 15-day book counts once, not 15×)
            if (pOpt && !pReading) counts[pOpt]++;
            extrasList.forEach(ex => {
              if (!ex || ex.status === 'reading') return;
              const exOpt = (ex.optId && validIds.has(ex.optId)) ? ex.optId : (ex.score ? findOptionIdForScore(topic, ex.score) : null);
              if (exOpt && validIds.has(exOpt)) counts[exOpt]++;
            });
            run++;
            if (run > bestStreak) bestStreak = run;
          } else {
            run = 0;
          }
          continue;
        }

        const cols = entry && entry.colors ? entry.colors.filter(cid => validIds.has(cid)) : [];
        const extraOptIds = extrasList
          .map(ex => {
            if (!ex) return null;
            if (ex.optId && validIds.has(ex.optId)) return ex.optId;
            if (ex.score) {
              const found = findOptionIdForScore(topic, ex.score);
              return (found && validIds.has(found)) ? found : null;
            }
            return null;
          })
          .filter(Boolean);
        if (cols.length > 0 || extraOptIds.length > 0) {
          totalLoggedDays++;
          monthlyCounts[m]++;
          weekdayCounts[new Date(year, m, d).getDay()]++;
          loggedSet.add(key);
          cols.forEach(cid => { counts[cid]++; });
          extraOptIds.forEach(cid => { counts[cid]++; });
          run++;
          if (run > bestStreak) bestStreak = run;
        } else {
          run = 0;
        }
      }
    }

    let currentStreak = 0;
    const now = new Date();
    if (year === now.getFullYear()) {
      const todayKey = formatDateKey(now.getMonth(), now.getDate());
      let idx = allKeys.indexOf(todayKey);
      if (idx !== -1 && !loggedSet.has(allKeys[idx])) idx--;
      while (idx >= 0 && loggedSet.has(allKeys[idx])) { currentStreak++; idx--; }
    } else if (totalLoggedDays > 0) {
      let idx = allKeys.length - 1;
      while (idx >= 0 && !loggedSet.has(allKeys[idx])) idx--;
      while (idx >= 0 && loggedSet.has(allKeys[idx])) { currentStreak++; idx--; }
    }

    return { counts, totalLoggedDays, totalPossibleDays: daysInYear(year), currentStreak, bestStreak, monthlyCounts, weekdayCounts };
  }

  function isPositiveFirstScale(topic) {
    if (!topic || topic.multi || topic.options.length < 2) return false;
    if (getOptionRating(topic, topic.options[0].id) !== null) return true;
    const nameLow = (topic.name || '').toLowerCase();
    return nameLow.includes('mood') || nameLow.includes('sleep') || nameLow.includes('energy') || topic.id === 'topic_mood';
  }

  function computeSmartPatterns(activeTopic, year) {
    const correlations = [];
    const earlyTrends = [];
    let bestOverlapCount = 0;
    let bestPairNames = null;
    const otherTopics = state.topics.filter(t => t.id !== activeTopic.id);

    otherTopics.forEach(other => {
      const scaleTopic = isPositiveFirstScale(activeTopic) ? activeTopic : (isPositiveFirstScale(other) ? other : null);
      const driverTopic = scaleTopic === activeTopic ? other : activeTopic;
      if (!scaleTopic || !driverTopic) return;

      const scaleData = (state.entries[scaleTopic.id] || {})[year] || {};
      const driverData = (state.entries[driverTopic.id] || {})[year] || {};
      const positiveIds = new Set(scaleTopic.options.slice(0, Math.min(2, scaleTopic.options.length - 1)).map(o => o.id));
      const positiveLabel = scaleTopic.options.slice(0, Math.min(2, scaleTopic.options.length - 1))
        .map(o => o.label.split(/[\/·]/)[0].trim()).join(' / ');

      // Strictly intersect dates where BOTH topics were logged
      const sharedKeys = Object.keys(scaleData).filter(k =>
        (scaleData[k].colors || []).length > 0 &&
        driverData[k] && (driverData[k].colors || []).length > 0
      );
      if (sharedKeys.length > bestOverlapCount) {
        bestOverlapCount = sharedKeys.length;
        bestPairNames = [scaleTopic.name, driverTopic.name];
      }
      if (sharedKeys.length < 3) return;

      driverTopic.options.forEach(opt => {
        let withTotal = 0, withPos = 0, withoutTotal = 0, withoutPos = 0;
        sharedKeys.forEach(k => {
          const isPos = (scaleData[k].colors || []).some(cid => positiveIds.has(cid));
          const hasDriver = (driverData[k].colors || []).includes(opt.id);
          if (hasDriver) { withTotal++; if (isPos) withPos++; }
          else { withoutTotal++; if (isPos) withoutPos++; }
        });
        const withRate = withTotal > 0 ? Math.round((withPos / withTotal) * 100) : 0;
        const baseRate = withoutTotal > 0 ? Math.round((withoutPos / withoutTotal) * 100) : withRate;
        const item = {
          driverTopic: driverTopic.name,
          driverLabel: opt.label,
          driverColor: getOptionColor(driverTopic, opt),
          scaleTopic: scaleTopic.name,
          positiveLabel,
          withPos,
          withTotal,
          withoutPos,
          withoutTotal,
          withRate,
          baseRate,
          lift: withRate - baseRate
        };
        if (sharedKeys.length >= 7 && withTotal >= 4 && withoutTotal >= 2) {
          correlations.push(item);
        } else if (withTotal >= 3) {
          earlyTrends.push(item);
        }
      });
    });

    correlations.sort((a, b) => (b.lift - a.lift) || (b.withTotal - a.withTotal));
    earlyTrends.sort((a, b) => (b.withRate - a.withRate) || (b.withTotal - a.withTotal));

    const yearData = (state.entries[activeTopic.id] || {})[year] || {};
    let noteCount = 0;
    const coverSet = new Set();
    Object.entries(yearData).forEach(([dk, e]) => {
      if ((e.note && e.note.trim()) || (e.highlight && e.highlight.trim())) noteCount++;
      if (e.coverUrl && e.coverUrl.trim()) coverSet.add(dk);
      if (Array.isArray(e.extras)) {
        e.extras.forEach(ex => {
          if (!ex) return;
          if ((ex.note && ex.note.trim()) || (ex.title && ex.title.trim())) noteCount++;
          if (ex.coverUrl && ex.coverUrl.trim()) coverSet.add(`${dk}|${ex.id || ''}`);
        });
      }
    });
    const prefix = `${activeTopic.id}|${year}|`;
    PhotoVault.keys.forEach(k => { if (k.startsWith(prefix)) coverSet.add(k.slice(prefix.length)); });

    const songCount = Object.keys(state.monthlySongs[year] || {}).length;
    return {
      correlations: correlations.slice(0, 2),
      earlyTrend: earlyTrends[0] || null,
      bestOverlapCount,
      bestPairNames,
      noteCount,
      photoCount: coverSet.size,
      songCount
    };
  }

  // =========================================================
  // SERVERLESS PARTNER SNAPSHOTS & COMPARISON
  // =========================================================
  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function formatRelativeSync(ts) {
    if (!ts || !Number.isFinite(Number(ts))) return '';
    const diffSec = Math.max(0, Math.round((Date.now() - Number(ts)) / 1000));
    if (diffSec < 60) return 'Synced just now';
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return `Synced ${diffMin}m ago`;
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return `Synced ${diffHr}h ago`;
    const diffDay = Math.round(diffHr / 24);
    if (diffDay < 30) return `Synced ${diffDay}d ago`;
    const dt = new Date(Number(ts));
    return `Synced ${MONTHS_ABBR[dt.getMonth()]} ${dt.getDate()}`;
  }

  function packTopicForSnapshot(topic, year, includeTitles, includeReviews) {
    const yearData = (state.entries[topic.id] || {})[year] || {};
    const optIdx = {};
    topic.options.forEach((o, i) => { optIdx[o.id] = i; });
    const d = {};
    const r = {};
    const h = {};
    const rv = {};
    const exMap = {};
    const isMedia = isMediaTopic(topic);
    const isProgress = isProgressMediaTopic(topic);

    Object.entries(yearData).forEach(([dk, entry]) => {
      if (!entry) return;
      const idxs = (entry.colors || []).map(cid => optIdx[cid]).filter(i => i !== undefined);
      const isReadingDay = isProgress && entry.status === 'reading';
      if (idxs.length) {
        d[dk] = idxs;
        if (isReadingDay) r[dk] = 1;
      } else if (isReadingDay) {
        r[dk] = 2; // Active in-progress (no final score yet)
      }
      if (includeTitles) {
        if (entry.highlight && entry.highlight.trim()) {
          h[dk] = entry.highlight.trim().slice(0, 48);
        }
      }
      if (isMedia && includeReviews && !isReadingDay && entry.note && entry.note.trim()) {
        rv[dk] = entry.note.trim().replace(/\s+/g, ' ').slice(0, 280);
      }
      if (isMedia && includeTitles && Array.isArray(entry.extras) && entry.extras.length) {
        const packedEx = [];
        entry.extras.forEach(ex => {
          if (!ex || !(ex.title && ex.title.trim()) || ex.status === 'reading') return;
          const eOptId = (ex.optId && optIdx[ex.optId] !== undefined)
            ? ex.optId
            : (ex.score ? findOptionIdForScore(topic, ex.score) : null);
          const eIdx = (eOptId && optIdx[eOptId] !== undefined) ? optIdx[eOptId] : -1;
          const eRev = (includeReviews && ex.note && ex.note.trim())
            ? ex.note.trim().replace(/\s+/g, ' ').slice(0, 160)
            : '';
          packedEx.push(eRev ? [ex.title.trim().slice(0, 48), eIdx, eRev] : [ex.title.trim().slice(0, 48), eIdx]);
        });
        if (packedEx.length) exMap[dk] = packedEx;
      }
    });

    const packed = {
      t: topic.name.slice(0, 28),
      mt: topic.mediaType || 'none',
      m: !!topic.multi,
      o: topic.options.map(o => [o.label.slice(0, 28), getOptionColor(topic, o)]),
      d
    };
    if (Object.keys(r).length) packed.r = r;
    if (includeTitles && Object.keys(h).length) packed.h = h;
    if (isMedia && includeReviews && Object.keys(rv).length) packed.rv = rv;
    if (isMedia && includeTitles && Object.keys(exMap).length) packed.ex = exMap;
    return packed;
  }

  async function encodePartnerSnapshot(topic, year, displayName, opts = {}) {
    const scope = opts.scope === 'one' ? 'one' : 'all';
    const includeTitles = opts.includeTitles !== false;
    const includeReviews = opts.includeReviews !== false;
    const topicsToPack = scope === 'all'
      ? state.topics.filter(t => {
          const yd = (state.entries[t.id] || {})[year] || {};
          return t.id === topic.id || Object.keys(yd).length > 0;
        })
      : [topic];
    const packedTopics = topicsToPack.map(t => packTopicForSnapshot(t, year, includeTitles, includeReviews));
    const totalDays = packedTopics.reduce((sum, pt) => sum + Object.keys(pt.d || {}).length + Object.keys(pt.r || {}).filter(k => pt.r[k] === 2).length, 0);

    const payload = {
      v: 2,
      n: (displayName || 'Partner').trim().slice(0, 24),
      y: year,
      t: topic.name.slice(0, 28),
      ht: includeTitles ? 1 : 0,
      hr: includeReviews ? 1 : 0,
      topics: packedTopics
    };
    const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
    let code = '';
    if (typeof CompressionStream !== 'undefined') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const writer = cs.writable.getWriter();
        writer.write(jsonBytes);
        writer.close();
        const buf = await new Response(cs.readable).arrayBuffer();
        code = 'YIPZ2_' + bytesToBase64Url(new Uint8Array(buf));
      } catch (e) {}
    }
    if (!code) code = 'YIP2_' + bytesToBase64Url(jsonBytes);
    return { code, topicCount: packedTopics.length, totalDays, includeTitles, includeReviews };
  }

  async function decodePartnerSnapshot(rawInput) {
    let token = String(rawInput || '').trim();
    const hashMatch = token.match(/#share=([A-Za-z0-9_-]+)/);
    if (hashMatch) token = hashMatch[1];

    let jsonStr = '';
    if (token.startsWith('YIPZ1_') || token.startsWith('YIPZ2_')) {
      if (typeof DecompressionStream === 'undefined') throw new Error('Browser does not support decompression');
      const bytes = base64UrlToBytes(token.slice(6));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(bytes).catch(() => {});
      writer.close().catch(() => {});
      const buf = await new Response(ds.readable).arrayBuffer();
      jsonStr = new TextDecoder().decode(buf);
    } else if (token.startsWith('YIP1_') || token.startsWith('YIP2_')) {
      jsonStr = new TextDecoder().decode(base64UrlToBytes(token.slice(5)));
    } else {
      throw new Error('Unrecognized snapshot format');
    }

    const p = JSON.parse(jsonStr);
    if (!p || (p.v !== 1 && p.v !== 2)) throw new Error('Invalid snapshot payload');

    if (p.v === 2 && Array.isArray(p.topics) && p.topics.length) {
      const normalizedTopics = p.topics.map(tp => ({
        topicName: tp.t || 'Mood',
        mediaType: tp.mt || 'none',
        multi: !!tp.m,
        options: (Array.isArray(tp.o) ? tp.o : []).map(([label, color], i) => ({ id: 'po_' + i, label, color })),
        days: (tp.d && typeof tp.d === 'object') ? tp.d : {},
        readingDays: (tp.r && typeof tp.r === 'object') ? tp.r : {},
        titles: (tp.h && typeof tp.h === 'object') ? tp.h : {},
        reviews: (tp.rv && typeof tp.rv === 'object') ? tp.rv : {},
        extrasByDay: (tp.ex && typeof tp.ex === 'object') ? tp.ex : {}
      }));
      const primary = normalizedTopics.find(x => x.topicName.toLowerCase() === (p.t || '').toLowerCase()) || normalizedTopics[0];
      return {
        id: 'partner_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name: p.n || 'Partner',
        year: Number(p.y) || state.currentYear,
        topicName: primary.topicName,
        mediaType: primary.mediaType,
        multi: primary.multi,
        includeTitles: Boolean(p.ht),
        includeReviews: Boolean(p.hr),
        options: primary.options,
        days: primary.days,
        readingDays: primary.readingDays,
        titles: primary.titles,
        reviews: primary.reviews,
        extrasByDay: primary.extrasByDay,
        topics: normalizedTopics,
        savedAt: Date.now()
      };
    }

    if (!Array.isArray(p.o) || typeof p.d !== 'object') throw new Error('Invalid snapshot payload');
    const singleTopic = {
      topicName: p.t || 'Mood',
      mediaType: 'none',
      multi: !!p.m,
      options: p.o.map(([label, color], i) => ({ id: 'po_' + i, label, color })),
      days: p.d,
      readingDays: {},
      titles: {}
    };
    return {
      id: 'partner_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name: p.n || 'Partner',
      year: Number(p.y) || state.currentYear,
      topicName: singleTopic.topicName,
      mediaType: 'none',
      multi: singleTopic.multi,
      includeTitles: false,
      options: singleTopic.options,
      days: singleTopic.days,
      readingDays: {},
      titles: {},
      topics: [singleTopic],
      savedAt: Date.now()
    };
  }

  function getPartnerTopicView(partner, topic) {
    if (!partner) return null;
    if (Array.isArray(partner.topics) && partner.topics.length) {
      const tName = (topic && topic.name || '').trim().toLowerCase();
      const tMedia = (topic && topic.mediaType) || 'none';
      const exact = partner.topics.find(pt => (pt.topicName || '').trim().toLowerCase() === tName);
      const byMedia = !exact && tMedia !== 'none'
        ? partner.topics.find(pt => pt.mediaType === tMedia)
        : null;
      const hit = exact || byMedia || (partner.topics.length === 1 ? partner.topics[0] : null);
      if (!hit) return null;
      return {
        ...partner,
        topicName: hit.topicName,
        mediaType: hit.mediaType || 'none',
        multi: !!hit.multi,
        options: hit.options || [],
        days: hit.days || {},
        readingDays: hit.readingDays || {},
        titles: hit.titles || {},
        reviews: hit.reviews || {},
        extrasByDay: hit.extrasByDay || {}
      };
    }
    return {
      ...partner,
      readingDays: partner.readingDays || {},
      titles: partner.titles || {},
      reviews: partner.reviews || {},
      extrasByDay: partner.extrasByDay || {}
    };
  }

  function computePartnerSoloStats(pView, year) {
    const counts = {};
    (pView.options || []).forEach(o => { counts[o.id] = 0; });
    const monthlyCounts = new Array(12).fill(0);
    let totalLoggedDays = 0, bestStreak = 0, run = 0;
    for (let m = 0; m < 12; m++) {
      for (let d = 1; d <= 31; d++) {
        if (!isValidDate(year, m, d)) continue;
        const dk = formatDateKey(m, d);
        const idxs = (pView.days && pView.days[dk]) || [];
        const rFlag = pView.readingDays ? pView.readingDays[dk] : 0;
        if (idxs.length > 0 || rFlag) {
          totalLoggedDays++;
          monthlyCounts[m]++;
          if (!rFlag) {
            idxs.forEach(i => {
              const o = pView.options[i];
              if (o) counts[o.id] = (counts[o.id] || 0) + 1;
            });
          }
          run++;
          if (run > bestStreak) bestStreak = run;
        } else {
          run = 0;
        }
      }
    }
    return { counts, totalLoggedDays, totalPossibleDays: daysInYear(year), bestStreak, monthlyCounts };
  }

  function buildPartnerMediaComparison(topic, year, partnerView) {
    const myItems = collectShelfItems(topic, year);
    const myMap = new Map();
    myItems.forEach(it => {
      if (!it.hasExplicitTitle) return;
      const norm = it.title.trim().toLowerCase();
      if (!norm) return;
      const score = parseHueletScore(it.grade, it.rating);
      myMap.set(norm, {
        title: it.title.trim(),
        score,
        review: (it.note || '').trim(),
        photoKey: it.photoKey || null,
        coverUrl: it.coverUrl || '',
        dateKey: it.latestDateKey
      });
    });

    const pMap = new Map();
    const parsePartnerOptScore = (optIdx) => {
      if (optIdx === undefined || optIdx === null || optIdx < 0) return null;
      const o = (partnerView.options || [])[optIdx];
      if (!o) return null;
      const m = String(o.label || '').match(/(\d(?:\.\d)?)\s*\/\s*5/);
      if (m) return Number(m[1]);
      if ((partnerView.options || []).length === 5) return 5 - optIdx;
      return null;
    };

    const allKeys = new Set([
      ...Object.keys(partnerView.days || {}),
      ...Object.keys(partnerView.titles || {}),
      ...Object.keys(partnerView.extrasByDay || {})
    ]);
    Array.from(allKeys).sort().forEach(dk => {
      const rFlag = partnerView.readingDays ? partnerView.readingDays[dk] : 0;
      const idxs = (partnerView.days && partnerView.days[dk]) || [];
      const rawTitle = (partnerView.titles && partnerView.titles[dk]) ? String(partnerView.titles[dk]).trim() : '';
      const rawRev = (partnerView.reviews && partnerView.reviews[dk]) ? String(partnerView.reviews[dk]).trim() : '';
      if (rawTitle && rFlag !== 2) {
        const sc = parsePartnerOptScore(idxs[0]);
        const norm = rawTitle.toLowerCase();
        const prev = pMap.get(norm);
        if (!prev || (!rFlag && sc !== null) || rawRev) {
          pMap.set(norm, {
            title: rawTitle,
            score: sc !== null ? sc : (prev ? prev.score : null),
            review: rawRev || (prev ? prev.review : ''),
            dateKey: dk
          });
        }
      }
      const exList = (partnerView.extrasByDay && partnerView.extrasByDay[dk]) || [];
      exList.forEach(arr => {
        if (!Array.isArray(arr) || !arr[0]) return;
        const et = String(arr[0]).trim();
        const esc = parsePartnerOptScore(arr[1]);
        const erv = arr[2] ? String(arr[2]).trim() : '';
        if (!et) return;
        pMap.set(et.toLowerCase(), { title: et, score: esc, review: erv, dateKey: dk });
      });
    });

    const sharedMatches = [];
    const partnerTopPicks = [];
    let myScoreSum = 0, myScoreN = 0, pScoreSum = 0, pScoreN = 0;
    myMap.forEach(m => { if (m.score) { myScoreSum += m.score; myScoreN++; } });
    pMap.forEach(p => { if (p.score) { pScoreSum += p.score; pScoreN++; } });

    pMap.forEach((pItem, norm) => {
      if (myMap.has(norm)) {
        const mItem = myMap.get(norm);
        const diff = (mItem.score !== null && pItem.score !== null) ? Math.abs(mItem.score - pItem.score) : null;
        let tagText = 'Both Logged';
        let tagClass = '';
        if (mItem.score === 5 && pItem.score === 5) { tagText = '★ Both 5/5'; tagClass = 'both-five'; }
        else if (diff === 0) { tagText = 'Agreed!'; tagClass = 'both-five'; }
        else if (diff === 1) { tagText = 'Close · 1★ apart'; tagClass = ''; }
        else if (diff !== null && diff >= 2) { tagText = `Hot Take · ${diff}★ apart`; tagClass = 'hot-take'; }
        sharedMatches.push({
          title: mItem.title,
          myScore: mItem.score,
          myReview: mItem.review,
          partnerScore: pItem.score,
          partnerReview: pItem.review,
          photoKey: mItem.photoKey,
          coverUrl: mItem.coverUrl,
          diff,
          tagText,
          tagClass
        });
      } else if (pItem.score !== null || pItem.title) {
        partnerTopPicks.push(pItem);
      }
    });

    sharedMatches.sort((a, b) => ((b.myScore || 0) + (b.partnerScore || 0)) - ((a.myScore || 0) + (a.partnerScore || 0)));
    partnerTopPicks.sort((a, b) => ((b.score || 0) - (a.score || 0)) || b.dateKey.localeCompare(a.dateKey));

    return {
      sharedMatches,
      partnerTopPicks,
      partnerTotalTitles: pMap.size,
      myAvgScore: myScoreN ? (myScoreSum / myScoreN).toFixed(1) : null,
      partnerAvgScore: pScoreN ? (pScoreSum / pScoreN).toFixed(1) : null
    };
  }

  // =========================================================
  // HOT STREAK ENGINE (Partner Accountability Pact + 1-Time Save)
  // =========================================================
  function computeHotStreakState(pact) {
    const topic = state.topics.find(t => t.id === pact.topicId)
      || state.topics.find(t => t.name.toLowerCase() === (pact.topicName || '').toLowerCase());
    const rawPartner = state.partners.find(p => p.id === pact.partnerId)
      || state.partners.find(p => p.name.toLowerCase() === (pact.partnerName || '').toLowerCase());
    const pView = (rawPartner && topic) ? getPartnerTopicView(rawPartner, topic) : null;

    const now = new Date();
    const todayYear = now.getFullYear();
    const todayKey = formatDateKey(now.getMonth(), now.getDate());
    const evalYear = pView ? pView.year : state.currentYear;

    if (!topic || !pView) {
      return {
        streak: 0, bestStreak: 0, saveUsed: false, atRisk: false, canSaveToday: false,
        youDoneToday: false, partnerDoneToday: false, evalYear,
        partnerName: pact.partnerName || 'Partner', topicName: pact.topicName || 'Topic',
        missingPartner: !pView
      };
    }

    const myYearData = (state.entries[topic.id] || {})[evalYear] || {};
    const validIds = new Set(topic.options.map(o => o.id));
    const isProgress = isProgressMediaTopic(topic);

    const didYouLog = (dk) => {
      const e = myYearData[dk];
      if (!e) return false;
      if ((e.colors || []).some(cid => validIds.has(cid))) return true;
      if (isProgress && e.status === 'reading') return true;
      if (Array.isArray(e.extras) && e.extras.some(ex => ex && (ex.status === 'reading' || ex.score || (ex.optId && validIds.has(ex.optId))))) return true;
      return false;
    };
    const didPartnerLog = (dk) => {
      if ((pView.days && pView.days[dk] && pView.days[dk].length > 0)) return true;
      if (pView.readingDays && pView.readingDays[dk]) return true;
      return false;
    };

    // Determine end day: Today if current year, else latest logged day by either partner in evalYear
    let endDate = new Date(todayYear, now.getMonth(), now.getDate());
    if (evalYear !== todayYear) {
      let latestDk = '';
      for (let m = 0; m < 12; m++) {
        for (let d = 1; d <= 31; d++) {
          if (!isValidDate(evalYear, m, d)) continue;
          const dk = formatDateKey(m, d);
          if (didYouLog(dk) || didPartnerLog(dk)) latestDk = dk;
        }
      }
      if (!latestDk) {
        return {
          streak: 0, bestStreak: 0, saveUsed: false, atRisk: false, canSaveToday: false,
          youDoneToday: false, partnerDoneToday: false, evalYear,
          partnerName: pView.name, topicName: topic.name, missingPartner: false
        };
      }
      const lp = parseDateKey(latestDk);
      endDate = new Date(evalYear, lp.monthIndex, lp.day);
    }

    const startDate = new Date(evalYear, 0, 1);
    const days = [];
    for (let cur = new Date(startDate); cur <= endDate; cur.setDate(cur.getDate() + 1)) {
      const dk = formatDateKey(cur.getMonth(), cur.getDate());
      days.push({ dk, you: didYouLog(dk), partner: didPartnerLog(dk) });
    }

    // Walk forward enforcing exact 1-time Save rule:
    // - Missing 1 day can be redeemed by BOTH logging the very next day (uses the 1-time Save).
    // - Missing 2 days in a row, OR missing again after Save is already used, resets streak to 0.
    let streak = 0;
    let bestStreak = 0;
    let saveUsed = false;
    let atRisk = false;
    let canSaveToday = false;
    let pendingMiss = false;

    for (let i = 0; i < days.length; i++) {
      const cur = days[i];
      const isLastDay = (i === days.length - 1);
      const both = cur.you && cur.partner;

      if (both) {
        if (pendingMiss) {
          // Redeemed yesterday's 1-day miss using the 1-time Save!
          saveUsed = true;
          pendingMiss = false;
        }
        streak++;
        if (streak > bestStreak) bestStreak = streak;
      } else if (isLastDay) {
        // Current day still open until midnight: don't reset yet!
        if (pendingMiss && streak > 0) {
          atRisk = true;
          canSaveToday = true;
        }
      } else {
        // Past completed day where at least one partner missed
        if (streak === 0) {
          pendingMiss = false;
          saveUsed = false;
        } else if (!pendingMiss && !saveUsed) {
          // First miss while save is available: give 1-day redemption window on the very next day!
          pendingMiss = true;
        } else {
          // Second consecutive miss OR save already spent -> full reset to 0!
          streak = 0;
          saveUsed = false;
          pendingMiss = false;
        }
      }
    }

    const lastDay = days[days.length - 1] || { you: false, partner: false };
    return {
      streak,
      bestStreak,
      saveUsed,
      atRisk,
      canSaveToday,
      youDoneToday: lastDay.you,
      partnerDoneToday: lastDay.partner,
      evalYear,
      partnerName: pView.name,
      topicName: topic.name,
      missingPartner: false
    };
  }

  async function sendHotStreakNudge(pact, hs) {
    const who = hs.partnerName || pact.partnerName || 'Partner';
    const tName = hs.topicName || pact.topicName || 'Huelet';
    const msg = hs.atRisk
      ? `⚠️ Hey ${who}! Our ${hs.streak}-day ${tName} Hot Streak on Huelet is at risk — log today to use our 1-time Save and keep it alive! 🔥`
      : (hs.streak > 0
        ? `🔥 Hey ${who}! Keep our ${hs.streak}-day ${tName} Hot Streak going on Huelet — drop your pixel today!`
        : `🔥 Hey ${who}! Let's kick off our ${tName} Hot Streak on Huelet today — drop your first pixel!`);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${tName} Hot Streak on Huelet`, text: msg });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(msg);
      showToast(`Nudge copied for ${who} — paste in iMessage or WhatsApp!`);
    } catch (e) {
      showToast(msg);
    }
  }

  function findMatchingLocalTopicForPartner(partner) {
    const active = getActiveTopic();
    if (!partner) return active;
    if (Array.isArray(partner.topics) && partner.topics.length > 1) {
      if (getPartnerTopicView(partner, active)) return active;
    }
    const exact = state.topics.find(t => t.name.toLowerCase() === (partner.topicName || '').toLowerCase());
    if (exact) return exact;
    if (partner.mediaType && partner.mediaType !== 'none') {
      const byMedia = state.topics.find(t => t.mediaType === partner.mediaType);
      if (byMedia) return byMedia;
    }
    return active;
  }

  function getActivePartner(forTopic = null) {
    if (!activePartnerId) return null;
    const raw = state.partners.find(p => p.id === activePartnerId) || null;
    if (!raw) return null;
    return getPartnerTopicView(raw, forTopic || getActiveTopic());
  }

  function getPartnerDayDetails(partnerView, dateKey, theme) {
    if (!partnerView) return null;
    const pIdxs = (partnerView.days && partnerView.days[dateKey]) || [];
    const opts = pIdxs.map(i => partnerView.options[i]).filter(Boolean);
    const rFlag = partnerView.readingDays ? partnerView.readingDays[dateKey] : 0;
    const title = (partnerView.titles && partnerView.titles[dateKey]) ? String(partnerView.titles[dateKey]).trim() : '';
    const t = theme || getActiveTheme();
    const isReadingSoft = rFlag === 1 && opts.length > 0;
    const isInProgress = rFlag === 2 && opts.length === 0;
    const primaryColor = opts.length
      ? (isReadingSoft ? getSoftReadingColor(opts[0].color, t) : opts[0].color)
      : (isInProgress ? getInProgressColor(t) : null);
    const hasActivity = opts.length > 0 || isInProgress;
    return { opts, rFlag, isReadingSoft, isInProgress, title, primaryColor, hasActivity };
  }

  function computePartnerMetrics(topic, year, partner) {
    const pView = getPartnerTopicView(partner, topic);
    if (!pView) {
      return { overlapDays: 0, exactSyncDays: 0, sharedStreak: 0, vibeMatch: null, topShared: null, myAvgScore: null, partnerAvgScore: null, sharedTitles: [] };
    }
    const myData = (state.entries[topic.id] || {})[year] || {};
    const myOptIndex = {};
    const myOptById = {};
    topic.options.forEach((o, i) => { myOptIndex[o.id] = i; myOptById[o.id] = o; });
    const myMax = Math.max(topic.options.length - 1, 1);
    const pMax = Math.max(pView.options.length - 1, 1);

    const isSentimentScale = isMediaTopic(topic) || isPositiveFirstScale(topic) || pView.mediaType !== 'none';
    let overlapDays = 0, exactSyncDays = 0, matchSum = 0, sharedStreak = 0, run = 0;
    const sharedLabelCounts = new Map();
    let myScoreSum = 0, myScoreN = 0, pScoreSum = 0, pScoreN = 0;
    const myTitlesMap = new Map();
    const pTitlesMap = new Map();

    const normLbl = (s) => String(s || '').split(/[\/·]/)[0].trim().toLowerCase();

    for (let m = 0; m < 12; m++) {
      for (let d = 1; d <= 31; d++) {
        if (!isValidDate(year, m, d)) continue;
        const dk = formatDateKey(m, d);
        const myEntry = myData[dk];
        const myCols = ((myEntry && myEntry.colors) || []).filter(cid => myOptIndex[cid] !== undefined);
        const pIdxs = ((pView.days && pView.days[dk]) || []).filter(i => pView.options[i]);
        const myReading = isProgressMediaTopic(topic) && myEntry && myEntry.status === 'reading';
        const pReading = pView.readingDays && pView.readingDays[dk];

        // Track media scores & shared titles across the whole year (even logged on different dates!)
        if (isMediaTopic(topic)) {
          if (myCols.length && !myReading) {
            const mr = getOptionRating(topic, myCols[0]);
            if (mr) { myScoreSum += mr; myScoreN++; }
            if (myEntry && myEntry.highlight && myEntry.highlight.trim()) {
              const tClean = myEntry.highlight.trim();
              myTitlesMap.set(tClean.toLowerCase(), { title: tClean, score: mr });
            }
          }
          if (pIdxs.length && !pReading) {
            const pOpt0 = pView.options[pIdxs[0]];
            const pm = (pOpt0.label || '').match(/(\d(?:\.\d)?)\s*\/\s*5/);
            const pr = pm ? Number(pm[1]) : (pView.options.length === 5 ? 5 - pIdxs[0] : null);
            if (pr) { pScoreSum += pr; pScoreN++; }
            const ptTitle = (pView.titles && pView.titles[dk]) ? String(pView.titles[dk]).trim() : '';
            if (ptTitle) {
              ptTitle.split('+').forEach(seg => {
                const tc = seg.trim();
                if (tc) pTitlesMap.set(tc.toLowerCase(), { title: tc, score: pr });
              });
            }
          }
        }

        if (myCols.length > 0 && pIdxs.length > 0) {
          overlapDays++;
          run++;
          if (run > sharedStreak) sharedStreak = run;

          if (isSentimentScale) {
            // True sentiment similarity — compares actual mood / rating positions even when Multi-Dot is ON!
            const myAvgPos = myCols.reduce((s, cid) => s + (myOptIndex[cid] / myMax), 0) / myCols.length;
            const pAvgPos = pIdxs.reduce((s, i) => s + (i / pMax), 0) / pIdxs.length;
            const daySim = Math.max(0, 1 - Math.abs(myAvgPos - pAvgPos));
            matchSum += daySim;

            // Exact sync check: primary normalized tier matches closely or labels match
            const myNorm0 = Math.round((myOptIndex[myCols[0]] / myMax) * 4);
            const pNorm0 = Math.round((pIdxs[0] / pMax) * 4);
            const mySet = new Set(myCols.map(cid => normLbl(myOptById[cid].label)));
            const pMatchedOpt = pIdxs.map(i => pView.options[i]).find(po => mySet.has(normLbl(po.label)));
            if (pMatchedOpt || myNorm0 === pNorm0) {
              exactSyncDays++;
              const hitOpt = myOptById[myCols[0]];
              const key = hitOpt.label;
              const prev = sharedLabelCounts.get(key) || { label: hitOpt.label, color: getOptionColor(topic, hitOpt), count: 0 };
              prev.count++;
              sharedLabelCounts.set(key, prev);
            }
          } else {
            // Unordered checklists (e.g. Daily Habits): compare actual label overlap (Jaccard), fallback to index overlap
            const myLabels = new Set(myCols.map(cid => normLbl(myOptById[cid].label)));
            const pLabels = new Set(pIdxs.map(i => normLbl(pView.options[i].label)));
            let inter = 0;
            myLabels.forEach(l => { if (pLabels.has(l)) inter++; });
            const union = new Set([...myLabels, ...pLabels]).size;
            if (inter > 0) {
              matchSum += inter / Math.max(union, 1);
              if (inter === myLabels.size && inter === pLabels.size) exactSyncDays++;
              myCols.forEach(cid => {
                const o = myOptById[cid];
                if (pLabels.has(normLbl(o.label))) {
                  const prev = sharedLabelCounts.get(o.label) || { label: o.label, color: getOptionColor(topic, o), count: 0 };
                  prev.count++;
                  sharedLabelCounts.set(o.label, prev);
                }
              });
            } else {
              // Different custom labels: fall back to index overlap
              const myIdxSet = new Set(myCols.map(cid => myOptIndex[cid]));
              let idxInter = 0;
              pIdxs.forEach(i => { if (myIdxSet.has(i)) idxInter++; });
              const idxUnion = new Set([...myIdxSet, ...pIdxs]).size;
              matchSum += idxInter / Math.max(idxUnion, 1);
              if (idxInter > 0 && idxInter === idxUnion) exactSyncDays++;
            }
          }
        } else {
          run = 0;
        }
      }
    }

    let topShared = null;
    sharedLabelCounts.forEach(v => {
      if (!topShared || v.count > topShared.count) topShared = v;
    });

    const sharedTitles = [];
    myTitlesMap.forEach((mine, key) => {
      if (pTitlesMap.has(key)) {
        const theirs = pTitlesMap.get(key);
        sharedTitles.push({ title: mine.title, myScore: mine.score, partnerScore: theirs.score });
      }
    });

    return {
      overlapDays,
      exactSyncDays,
      sharedStreak,
      vibeMatch: overlapDays > 0 ? Math.round((matchSum / overlapDays) * 100) : null,
      topShared,
      myAvgScore: myScoreN > 0 ? (myScoreSum / myScoreN).toFixed(1) : null,
      partnerAvgScore: pScoreN > 0 ? (pScoreSum / pScoreN).toFixed(1) : null,
      sharedTitles: sharedTitles.slice(0, 4)
    };
  }

  // =========================================================
  // RENDERING
  // =========================================================
  function render() {
    const topic = getActiveTopic();
    state.activeTopicId = topic.id;
    const isMedia = isMediaTopic(topic);
    if (!isMedia && viewMode === 'shelf') viewMode = 'grid';
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const stats = computeStats(topic, state.currentYear);
    const shelfItems = isMedia ? collectShelfItems(topic, state.currentYear) : [];

    document.getElementById('year-display').textContent = state.currentYear;
    document.getElementById('active-topic-label').textContent = topic.name;
    document.getElementById('active-topic-mode').style.display = topic.multi ? 'inline-block' : 'none';
    document.getElementById('grid-heading').textContent = `${state.currentYear} · ${topic.name}`;
    document.getElementById('grid-sub-count').textContent = isMedia
      ? `${shelfItems.length} ${shelfItems.length === 1 ? meta.nounSingle.toLowerCase() : meta.nounPlural.toLowerCase()}`
      : `${pluralDays(stats.totalLoggedDays)} logged`;
    document.getElementById('memories-btn-label').textContent = meta.btnLabel || 'Memories';

    const shelfTabBtn = document.getElementById('view-shelf-btn');
    shelfTabBtn.style.display = isMedia ? 'inline-block' : 'none';
    document.getElementById('view-grid-btn').classList.toggle('active', viewMode === 'grid');
    document.getElementById('view-month-btn').classList.toggle('active', viewMode === 'month');
    document.getElementById('view-shelf-btn').classList.toggle('active', viewMode === 'shelf');
    document.getElementById('view-grid-btn').setAttribute('aria-selected', String(viewMode === 'grid'));
    document.getElementById('view-month-btn').setAttribute('aria-selected', String(viewMode === 'month'));
    document.getElementById('view-shelf-btn').setAttribute('aria-selected', String(viewMode === 'shelf'));

    const now = new Date();
    const isCurrentYear = state.currentYear === now.getFullYear();
    document.getElementById('jump-today-year').style.display = isCurrentYear ? 'none' : 'inline-flex';

    const todayKey = formatDateKey(now.getMonth(), now.getDate());
    const todayEntry = getEntry(topic.id, now.getFullYear(), todayKey);
    const validTodayColors = (todayEntry.colors || []).filter(cid => topic.options.some(o => o.id === cid));
    const todayHasProgress = isProgressMediaTopic(topic) && (
      todayEntry.status === 'reading' ||
      (Array.isArray(todayEntry.extras) && todayEntry.extras.some(ex => ex && ex.status === 'reading'))
    );
    const todayDot = document.getElementById('today-cta-dot');
    const todayLabel = document.getElementById('today-cta-label');
    if (validTodayColors.length > 0 || todayHasProgress) {
      const opt = validTodayColors.length ? topic.options.find(o => o.id === validTodayColors[0]) : null;
      todayDot.style.background = opt ? getOptionColor(topic, opt) : 'var(--accent)';
      todayDot.style.opacity = '1';
      todayDot.style.boxShadow = '0 0 0 1.5px var(--accent-text)';
      todayLabel.textContent = 'Today ✓';
    } else {
      todayDot.style.background = 'currentColor';
      todayDot.style.opacity = '0.75';
      todayDot.style.boxShadow = 'none';
      todayLabel.textContent = 'Log Today';
    }

    // Automatic Monthly Drop Recap Banner (shows when prior completed month has >= 8 logs & not dismissed)
    const dropBanner = document.getElementById('monthly-drop-banner');
    const recap = getMonthlyRecapCandidate(topic, stats);
    if (recap) {
      const hasSong = Boolean(getMonthlySong(recap.year, recap.monthIndex));
      document.getElementById('monthly-drop-text').textContent = hasSong
        ? `✨ Your ${FULL_MONTHS[recap.monthIndex]} ${recap.year} on Huelet is ready — watch your Poster & Timelapse!`
        : `✨ ${FULL_MONTHS[recap.monthIndex]} ${recap.year} wrap-up ready (${pluralDays(recap.count)}) — crown your Song of the Month & view your Poster!`;
      dropBanner.dataset.recapKey = recap.key;
      dropBanner.dataset.recapMonth = String(recap.monthIndex);
      dropBanner.classList.add('show');
    } else {
      dropBanner.classList.remove('show');
    }

    updateBackupNudgeDot();

    const partner = getActivePartner(topic);
    const viewingTheirs = Boolean(partner && partnerViewMode === 'theirs');
    const viewingPartnerMedia = Boolean(viewingTheirs && isMedia);
    const viewingPartnerLifestyle = Boolean(viewingTheirs && !isMedia);
    const pStrip = document.getElementById('partner-strip');
    const pBtn = document.getElementById('partner-btn');
    const viewModeTabsEl = document.getElementById('view-mode-tabs');
    const memoriesBtnEl = document.getElementById('memories-btn');
    const posterBtnEl = document.getElementById('poster-btn');
    const jumpTodayEl = document.getElementById('jump-today-year');

    if (partner) {
      const pm = computePartnerMetrics(topic, state.currentYear, partner);
      pStrip.classList.add('show');
      pBtn.classList.add('active');
      document.getElementById('partner-strip-name').textContent = isMedia
        ? `You + ${partner.name}`
        : (viewingPartnerLifestyle ? `${partner.name}'s Huelet` : `You + ${partner.name}`);
      const mineBtn = document.getElementById('partner-view-mine');
      const theirsBtn = document.getElementById('partner-view-theirs');
      if (mineBtn && theirsBtn) {
        mineBtn.classList.toggle('active', !viewingTheirs);
        theirsBtn.classList.toggle('active', viewingTheirs);
        mineBtn.setAttribute('aria-selected', String(!viewingTheirs));
        theirsBtn.setAttribute('aria-selected', String(viewingTheirs));
        theirsBtn.textContent = isMedia ? 'Shared & More' : `${partner.name}'s Huelet`;
      }
      const matchBadgeEl = document.getElementById('partner-strip-match');
      if (isMedia) {
        const mc = buildPartnerMediaComparison(topic, state.currentYear, partner);
        matchBadgeEl.textContent = `${mc.sharedMatches.length} shared · ${mc.partnerTopPicks.length} more`;
        if (viewingPartnerMedia) {
          document.getElementById('grid-heading').textContent = `${state.currentYear} · ${topic.name}`;
          document.getElementById('grid-sub-count').textContent = `You + ${partner.name}`;
        }
      } else {
        matchBadgeEl.textContent = `${pm.overlapDays}d logged together`;
        if (viewingPartnerLifestyle) {
          const pSolo = computePartnerSoloStats(partner, state.currentYear);
          document.getElementById('grid-heading').textContent = `${state.currentYear} · ${partner.name}'s ${partner.topicName}`;
          document.getElementById('grid-sub-count').textContent = `${pluralDays(pSolo.totalLoggedDays)} logged`;
        }
      }
      const syncTxt = formatRelativeSync(partner.savedAt);
      document.getElementById('partner-strip-legend').textContent = syncTxt || '';
    } else {
      pStrip.classList.remove('show');
      pBtn.classList.remove('active');
    }

    // Hide solo-only controls when viewing Partner's Huelet or Shared Media Picks
    if (viewModeTabsEl) viewModeTabsEl.style.display = viewingPartnerMedia ? 'none' : 'inline-flex';
    if (memoriesBtnEl) memoriesBtnEl.style.display = viewingTheirs ? 'none' : 'inline-flex';
    if (posterBtnEl) posterBtnEl.style.display = viewingTheirs ? 'none' : 'inline-flex';
    if (jumpTodayEl) jumpTodayEl.style.display = (isCurrentYear || viewingTheirs) ? 'none' : 'inline-flex';

    renderHotStreakBanner(topic);
    renderTopicsBar();
    renderLegend(topic, stats, viewingPartnerLifestyle ? partner : null);
    renderActiveProgressStrip(topic);
    const gridEl = document.getElementById('pixel-grid');
    const monthEl = document.getElementById('month-view');
    const shelfEl = document.getElementById('media-shelf');
    const mediaCompareEl = document.getElementById('partner-media-compare');
    const gridCardEl = gridEl.closest('.grid-card');
    hideHoverCard();

    if (viewingPartnerMedia && mediaCompareEl) {
      gridEl.style.display = 'none';
      monthEl.classList.remove('open');
      shelfEl.classList.remove('open');
      mediaCompareEl.style.display = 'flex';
      if (gridCardEl) gridCardEl.classList.add('shelf-mode');
      renderPartnerMediaCompare(topic, partner);
    } else {
      if (mediaCompareEl) { mediaCompareEl.style.display = 'none'; mediaCompareEl.innerHTML = ''; }
      if (isMedia && viewMode === 'shelf') {
        gridEl.style.display = 'none';
        monthEl.classList.remove('open');
        shelfEl.classList.add('open');
        if (gridCardEl) gridCardEl.classList.add('shelf-mode');
        renderMediaShelf(topic, shelfItems);
      } else if (viewMode === 'month') {
        gridEl.style.display = 'none';
        shelfEl.classList.remove('open');
        monthEl.classList.add('open');
        if (gridCardEl) gridCardEl.classList.remove('shelf-mode');
        renderMonthView(topic, viewingPartnerLifestyle ? partner : null);
      } else {
        gridEl.style.display = 'grid';
        monthEl.classList.remove('open');
        shelfEl.classList.remove('open');
        if (gridCardEl) gridCardEl.classList.remove('shelf-mode');
        renderGrid(topic, viewingPartnerLifestyle ? partner : null);
      }
    }
    renderInsights(topic, stats, shelfItems, partner);
  }

  function updateTopicsScrollArrows() {
    const bar = document.getElementById('topics-bar');
    if (!bar) return;
    const wrap = bar.parentElement;
    const leftBtn = document.getElementById('topics-scroll-left');
    const rightBtn = document.getElementById('topics-scroll-right');
    const canLeft = bar.scrollLeft > 2;
    const canRight = (bar.scrollWidth - bar.clientWidth - bar.scrollLeft) > 2;
    leftBtn.classList.toggle('visible', canLeft);
    rightBtn.classList.toggle('visible', canRight);
    wrap.classList.toggle('has-left', canLeft);
    wrap.classList.toggle('has-right', canRight);
  }

  let dragBarTopicId = null;

  function renderTopicsBar() {
    const bar = document.getElementById('topics-bar');
    const prevScroll = bar.scrollLeft;
    bar.innerHTML = '';
    let activeBtn = null;
    const canDrag = state.topics.length > 1;
    state.topics.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isAct = t.id === state.activeTopicId;
      btn.className = 'topic-pill' + (isAct ? ' active' : '');
      const firstColor = t.options[0] ? getOptionColor(t, t.options[0]) : '#e5b368';
      btn.innerHTML = `<span class="dot-preview" style="background:${firstColor}"></span>${escapeHtml(t.name)}`;
      if (canDrag) {
        btn.draggable = true;
        btn.title = `${t.name} (drag to reorder)`;
        btn.addEventListener('dragstart', (e) => {
          dragBarTopicId = t.id;
          btn.classList.add('dragging');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', t.id); } catch (_) {}
          }
        });
        btn.addEventListener('dragover', (e) => {
          if (!dragBarTopicId || dragBarTopicId === t.id) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          const rect = btn.getBoundingClientRect();
          const isLeft = (e.clientX - rect.left) < rect.width / 2;
          btn.classList.toggle('drop-before', isLeft);
          btn.classList.toggle('drop-after', !isLeft);
        });
        btn.addEventListener('dragleave', () => {
          btn.classList.remove('drop-before', 'drop-after');
        });
        btn.addEventListener('drop', (e) => {
          e.preventDefault();
          const wasBefore = btn.classList.contains('drop-before');
          btn.classList.remove('drop-before', 'drop-after');
          const fromIdx = state.topics.findIndex(x => x.id === dragBarTopicId);
          const targetIdx = state.topics.findIndex(x => x.id === t.id);
          dragBarTopicId = null;
          if (fromIdx < 0 || targetIdx < 0 || fromIdx === targetIdx) return;
          const [moved] = state.topics.splice(fromIdx, 1);
          let insertIdx = state.topics.findIndex(x => x.id === t.id);
          if (!wasBefore) insertIdx++;
          state.topics.splice(insertIdx, 0, moved);
          saveState();
          renderTopicsBar();
          hapticTap(8);
        });
        btn.addEventListener('dragend', () => {
          dragBarTopicId = null;
          bar.querySelectorAll('.topic-pill').forEach(el => el.classList.remove('dragging', 'drop-before', 'drop-after'));
        });
      }
      btn.onclick = () => {
        if (state.activeTopicId !== t.id && activePartnerId) {
          const rawP = state.partners.find(p => p.id === activePartnerId) || null;
          if (!rawP || !getPartnerTopicView(rawP, t)) activePartnerId = null;
        }
        state.activeTopicId = t.id;
        quickPaintOptionId = null;
        shelfFilterOptId = 'all';
        shelfSearchQuery = '';
        shelfSubTab = 'logged';
        goalEditorOpen = false;
        closeBacklogDrawer();
        const ss = document.getElementById('shelf-search');
        if (ss) ss.value = '';
        if (!isMediaTopic(t) && viewMode === 'shelf') viewMode = 'grid';
        saveState();
        render();
      };
      if (isAct) activeBtn = btn;
      bar.appendChild(btn);
    });
    bar.scrollLeft = prevScroll;
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'auto', inline: 'nearest', block: 'nearest' });
    }
    requestAnimationFrame(updateTopicsScrollArrows);
  }

  document.getElementById('add-topic-btn').onclick = () => openTopicModal(null);
  document.getElementById('topics-scroll-left').onclick = () => {
    document.getElementById('topics-bar').scrollBy({ left: -180, behavior: 'smooth' });
  };
  document.getElementById('topics-scroll-right').onclick = () => {
    document.getElementById('topics-bar').scrollBy({ left: 180, behavior: 'smooth' });
  };
  document.getElementById('topics-bar').addEventListener('scroll', updateTopicsScrollArrows, { passive: true });
  document.getElementById('topics-bar').addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const bar = document.getElementById('topics-bar');
      if (bar.scrollWidth > bar.clientWidth) {
        bar.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }
  }, { passive: false });
  const scheduleTopicsArrowsCheck = () => {
    requestAnimationFrame(() => {
      updateTopicsScrollArrows();
      setTimeout(updateTopicsScrollArrows, 80);
    });
  };
  window.addEventListener('resize', scheduleTopicsArrowsCheck, { passive: true });
  if (typeof ResizeObserver !== 'undefined') {
    const topicsBarEl = document.getElementById('topics-bar');
    const topicsRo = new ResizeObserver(scheduleTopicsArrowsCheck);
    topicsRo.observe(topicsBarEl);
    if (topicsBarEl.parentElement) topicsRo.observe(topicsBarEl.parentElement);
  }

  function renderLegend(topic, stats, viewingPartner = null) {
    const container = document.getElementById('legend-items');
    const card = document.getElementById('legend-card');
    const editBtn = document.getElementById('edit-topic-btn');
    const paintBar = document.getElementById('paint-bar');
    const hint = document.getElementById('mode-hint');
    const clearPaint = document.getElementById('clear-paint-btn');

    if (viewingPartner) {
      quickPaintOptionId = null;
      document.getElementById('active-topic-label').textContent = `${viewingPartner.name}'s ${viewingPartner.topicName}`;
      document.getElementById('active-topic-mode').style.display = viewingPartner.multi ? 'inline-block' : 'none';
      if (editBtn) editBtn.style.display = 'none';
      const pSolo = computePartnerSoloStats(viewingPartner, state.currentYear);
      container.innerHTML = '';
      container.classList.toggle('compact-2col', (viewingPartner.options || []).length > 5);
      (viewingPartner.options || []).forEach(opt => {
        const chip = document.createElement('div');
        chip.className = 'legend-chip';
        chip.style.cursor = 'default';
        chip.title = opt.label;
        const count = pSolo.counts[opt.id] || 0;
        chip.innerHTML = `
          <span class="legend-chip-left">
            <span class="legend-swatch" style="background:${opt.color}"></span>
            <span class="legend-chip-label">${escapeHtml(opt.label)}</span>
          </span>
          <span class="legend-chip-count">${count}</span>
        `;
        container.appendChild(chip);
      });
      paintBar.classList.remove('active');
      hint.textContent = `Viewing ${viewingPartner.name}'s Color Key · Tap any day to inspect`;
      clearPaint.style.display = 'none';
      return;
    }

    if (editBtn) editBtn.style.display = '';
    const inShelf = isMediaTopic(topic) && viewMode === 'shelf';
    if (inShelf) quickPaintOptionId = null;
    container.innerHTML = '';
    container.classList.toggle('compact-2col', topic.options.length > 5);

    topic.options.forEach(opt => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const isSelected = inShelf ? (shelfFilterOptId === opt.id) : (quickPaintOptionId === opt.id);
      chip.className = 'legend-chip' + (isSelected ? ' paint-selected' : '');
      chip.title = opt.label;
      const count = stats ? (stats.counts[opt.id] || 0) : 0;
      chip.innerHTML = `
        <span class="legend-chip-left">
          <span class="legend-swatch" style="background:${getOptionColor(topic, opt)}"></span>
          <span class="legend-chip-label">${escapeHtml(opt.label)}</span>
        </span>
        <span class="legend-chip-count">${count}</span>
      `;
      chip.onclick = () => {
        if (inShelf) {
          shelfFilterOptId = (shelfFilterOptId === opt.id) ? 'all' : opt.id;
          render();
        } else {
          quickPaintOptionId = (quickPaintOptionId === opt.id) ? null : opt.id;
          renderLegend(topic, stats);
        }
      };
      container.appendChild(chip);
    });

    if (inShelf) {
      card.classList.remove('painting');
      paintBar.classList.toggle('active', shelfFilterOptId !== 'all');
      if (shelfFilterOptId !== 'all') {
        const opt = topic.options.find(o => o.id === shelfFilterOptId);
        hint.innerHTML = `<span class="legend-swatch" style="background:${opt ? getOptionColor(topic, opt) : 'var(--accent)'}"></span><span><strong>Filtered:</strong> ${escapeHtml(opt ? opt.label : '')}</span>`;
        clearPaint.style.display = 'inline-block';
      } else {
        hint.textContent = 'Tap a rating above to filter your Shelf';
        clearPaint.style.display = 'none';
      }
    } else if (quickPaintOptionId) {
      const opt = topic.options.find(o => o.id === quickPaintOptionId);
      card.classList.add('painting');
      paintBar.classList.add('active');
      hint.innerHTML = `<span class="legend-swatch" style="background:${opt ? getOptionColor(topic, opt) : 'var(--accent)'}"></span><span><strong>Painting:</strong> ${escapeHtml(opt ? opt.label : '')}</span>`;
      clearPaint.style.display = 'inline-block';
    } else {
      card.classList.remove('painting');
      paintBar.classList.remove('active');
      hint.textContent = 'Tap a day to log • Tap a color to Quick-Paint';
      clearPaint.style.display = 'none';
    }
  }

  function renderHotStreakBanner(topic) {
    const banner = document.getElementById('hot-streak-banner');
    if (!banner) return;
    const pact = (state.hotStreaks || []).find(
      hs => hs.topicId === topic.id || (hs.topicName || '').toLowerCase() === topic.name.toLowerCase()
    );
    if (!pact) {
      banner.style.display = 'none';
      banner.innerHTML = '';
      return;
    }
    const hs = computeHotStreakState(pact);
    banner.className = 'hot-streak-banner' + (hs.atRisk ? ' at-risk' : '');
    const saveBadge = hs.atRisk
      ? `<span class="hot-streak-pill risk">⚠️ Save Needed Today!</span>`
      : (hs.saveUsed
        ? `<span class="hot-streak-pill save-used">🛡️ Save Used</span>`
        : `<span class="hot-streak-pill save-ready">🛡️ 1-Time Save Ready</span>`);
    const youPill = `<span class="hot-streak-pill ${hs.youDoneToday ? 'done' : ''}">You ${hs.youDoneToday ? '✓' : '○'}</span>`;
    const pPill = `<span class="hot-streak-pill ${hs.partnerDoneToday ? 'done' : ''}">${escapeHtml(hs.partnerName.split(' ')[0])} ${hs.partnerDoneToday ? '✓' : '○'}</span>`;

    banner.innerHTML = `
      <div class="hot-streak-left">
        <span class="hot-streak-count">🔥 ${hs.streak}d Hot Streak</span>
        ${youPill}
        ${pPill}
        ${saveBadge}
      </div>
      <div class="hot-streak-actions">
        <button type="button" class="hot-streak-nudge-btn" id="banner-nudge-btn">Nudge ${escapeHtml(hs.partnerName.split(' ')[0])}</button>
      </div>
    `;
    banner.style.display = 'flex';
    banner.querySelector('#banner-nudge-btn').onclick = () => sendHotStreakNudge(pact, hs);
  }

  let mediaCompareSeq = 0;

  async function renderPartnerMediaCompare(topic, partner) {
    const wrap = document.getElementById('partner-media-compare');
    if (!wrap) return;
    const seq = ++mediaCompareSeq;
    const meta = MEDIA_META[topic.mediaType || 'movie'] || MEDIA_META.movie;
    const mc = buildPartnerMediaComparison(topic, state.currentYear, partner);
    const myName = (state.prefs.displayName || 'You').trim() || 'You';
    const backlogSet = new Set(getTopicBacklog(topic.id).map(b => (b.title || '').trim().toLowerCase()));

    const covers = await Promise.all(
      mc.sharedMatches.map(m => (m.photoKey && PhotoVault.keys.has(m.photoKey) ? PhotoVault.get(m.photoKey) : Promise.resolve(m.coverUrl || '')))
    );
    if (seq !== mediaCompareSeq) return;

    const scorePillHtml = (score) => {
      if (!score) return `<span class="partner-match-score" style="background:var(--surface-2);color:var(--muted);">No score</span>`;
      const bg = getHueletScoreColor(score);
      return `<span class="partner-match-score" style="background:${bg};color:${contrastTextColor(bg)};">${score}/5</span>`;
    };

    let html = '';

    // Section 1: Shared Titles (Match Cards comparing grades + reviews!)
    html += `<div>`;
    html += `
      <div class="partner-media-section-head">
        <span class="partner-media-section-title">Shared ${escapeHtml(meta.nounPlural)} (${mc.sharedMatches.length})</span>
        ${mc.myAvgScore && mc.partnerAvgScore ? `<span style="font-size:0.71rem;color:var(--muted);">Avg: <strong>${escapeHtml(myName)} ${mc.myAvgScore}★</strong> · <strong>${escapeHtml(partner.name)} ${mc.partnerAvgScore}★</strong></span>` : ''}
      </div>
    `;

    if (!mc.sharedMatches.length) {
      const noTitlesHint = !partner.includeTitles && mc.partnerTotalTitles === 0
        ? `Ask ${escapeHtml(partner.name)} to enable <strong>Include titles &amp; songs</strong> when sharing their link!`
        : `No matching ${meta.nounPlural.toLowerCase()} yet in ${state.currentYear} — browse ${escapeHtml(partner.name)}'s rated ${meta.nounPlural.toLowerCase()} below!`;
      html += `<div class="empty-state" style="padding:18px 12px;">${noTitlesHint}</div>`;
    } else {
      html += `<div class="partner-match-list">`;
      mc.sharedMatches.forEach((m, idx) => {
        const cSrc = covers[idx] || '';
        const sq = !meta.portrait ? ' square' : '';
        const thumb = cSrc
          ? `<img class="partner-match-thumb${sq}" src="${escapeHtml(cSrc)}" alt="" />`
          : `<div class="partner-match-thumb placeholder${sq}">${escapeHtml(m.title.slice(0, 2).toUpperCase())}</div>`;
        const hasExpandableReview = (m.myReview && m.myReview.length > 48) || (m.partnerReview && m.partnerReview.length > 48);
        html += `
          <div class="partner-match-card${hasExpandableReview ? ' expandable' : ''}" ${hasExpandableReview ? 'role="button" tabindex="0" aria-expanded="false"' : ''}>
            <div class="partner-match-top">
              ${thumb}
              <div class="partner-match-title-wrap">
                <div class="partner-match-title" title="${escapeHtml(m.title)}">${escapeHtml(m.title)}</div>
                <span class="partner-match-tag ${m.tagClass}">${escapeHtml(m.tagText)}</span>
              </div>
            </div>
            <div class="partner-match-cols">
              <div class="partner-match-side">
                <div class="partner-match-side-head">
                  <span class="partner-match-who">${escapeHtml(myName)}</span>
                  ${scorePillHtml(m.myScore)}
                </div>
                <div class="partner-match-review${m.myReview ? '' : ' empty'}">${m.myReview ? `"${escapeHtml(m.myReview)}"` : 'No review written'}</div>
              </div>
              <div class="partner-match-side">
                <div class="partner-match-side-head">
                  <span class="partner-match-who">${escapeHtml(partner.name)}</span>
                  ${scorePillHtml(m.partnerScore)}
                </div>
                <div class="partner-match-review${m.partnerReview ? '' : ' empty'}">${m.partnerReview ? `"${escapeHtml(m.partnerReview)}"` : 'No review shared'}</div>
              </div>
            </div>
            ${hasExpandableReview ? `<div class="partner-match-expand-hint">Read full reviews ▾</div>` : ''}
          </div>
        `;
      });
      html += `</div>`;
    }
    html += `</div>`;

    // Section 2: All of Partner's other rated titles not on your shelf yet (sorted highest to lowest)
    if (mc.partnerTopPicks.length) {
      html += `<div>`;
      html += `
        <div class="partner-media-section-head">
          <span class="partner-media-section-title">More from ${escapeHtml(partner.name)} (${mc.partnerTopPicks.length})</span>
          <span style="font-size:0.7rem;color:var(--muted);">Not on your shelf yet · Highest to lowest</span>
        </div>
        <div class="partner-rec-list">
      `;
      mc.partnerTopPicks.forEach((rec, rIdx) => {
        const alreadyInBacklog = backlogSet.has(rec.title.toLowerCase());
        const canExpandRec = Boolean(rec.review && rec.review.length > 44);
        html += `
          <div class="partner-rec-row${canExpandRec ? ' expandable' : ''}" ${canExpandRec ? 'role="button" tabindex="0" aria-expanded="false"' : ''}>
            <div class="partner-rec-body">
              <div class="partner-rec-title">
                <span>${escapeHtml(rec.title)}</span>
                ${scorePillHtml(rec.score)}
              </div>
              ${rec.review ? `<div class="partner-rec-review">"${escapeHtml(rec.review)}"</div>` : ''}
            </div>
            <button type="button" class="partner-rec-add-btn${alreadyInBacklog ? ' added' : ''}" data-rec-idx="${rIdx}" ${alreadyInBacklog ? 'disabled' : ''}>
              ${alreadyInBacklog ? '✓ On List' : `+ ${escapeHtml(meta.backlogLabel)}`}
            </button>
          </div>
        `;
      });
      html += `</div></div>`;
    }

    wrap.innerHTML = html;

    // Click to expand/collapse full reviews on Shared Match Cards
    wrap.querySelectorAll('.partner-match-card.expandable').forEach(card => {
      const toggleCard = () => {
        const next = !card.classList.contains('expanded');
        card.classList.toggle('expanded', next);
        card.setAttribute('aria-expanded', String(next));
        const hint = card.querySelector('.partner-match-expand-hint');
        if (hint) hint.textContent = next ? 'Show less ▴' : 'Read full reviews ▾';
      };
      card.onclick = toggleCard;
      card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCard(); } };
    });

    // Click to expand/collapse full reviews on Partner's unshared items
    wrap.querySelectorAll('.partner-rec-row.expandable').forEach(row => {
      const toggleRow = () => {
        const next = !row.classList.contains('expanded');
        row.classList.toggle('expanded', next);
        row.setAttribute('aria-expanded', String(next));
      };
      row.onclick = toggleRow;
      row.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleRow(); } };
    });

    wrap.querySelectorAll('.partner-rec-add-btn:not(.added)').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const rec = mc.partnerTopPicks[Number(btn.dataset.recIdx)];
        if (!rec) return;
        addBacklogItem(topic.id, {
          title: rec.title,
          note: `${partner.name} rated ${rec.score ? `${rec.score}/5` : 'this'}`
        });
        btn.textContent = '✓ On List';
        btn.classList.add('added');
        btn.disabled = true;
        hapticTap(8);
        showToast(`Added "${rec.title}" to ${meta.backlogLabel}!`);
      };
    });
  }

  let progressStripSeq = 0;

  async function renderActiveProgressStrip(topic) {
    const strip = document.getElementById('active-progress-strip');
    if (!strip) return;
    const seq = ++progressStripSeq;
    if (!isProgressMediaTopic(topic)) {
      strip.classList.remove('show');
      strip.innerHTML = '';
      return;
    }
    const runs = collectActiveProgressRuns(topic);
    if (!runs.length) {
      strip.classList.remove('show');
      strip.innerHTML = '';
      return;
    }

    const copy = getProgressCopy(topic);
    const covers = await Promise.all(
      runs.map(r => (r.photoKey && PhotoVault.keys.has(r.photoKey) ? PhotoVault.get(r.photoKey) : Promise.resolve(r.coverUrl || '')))
    );
    if (seq !== progressStripSeq) return;

    strip.innerHTML = '';
    const frag = document.createDocumentFragment();
    const now = new Date();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth();
    const todayDay = now.getDate();

    runs.forEach((run, idx) => {
      const card = document.createElement('div');
      card.className = 'progress-card';
      const coverSrc = covers[idx] || '';
      const thumbHtml = coverSrc
        ? `<img class="progress-card-thumb" src="${escapeHtml(coverSrc)}" alt="" />`
        : `<div class="progress-card-thumb placeholder">${escapeHtml(run.title.slice(0, 2).toUpperCase())}</div>`;
      const fp = parseDateKey(run.firstDateKey);
      const startLabel = `${MONTHS_ABBR[fp.monthIndex]} ${fp.day}`;
      const kickerText = `${copy.shortStatus} · ${run.daysCount}d · ${startLabel}`;

      card.innerHTML = `
        ${thumbHtml}
        <div class="progress-card-info">
          <div class="progress-card-kicker">${escapeHtml(kickerText)}</div>
          <div class="progress-card-title" title="${escapeHtml(run.title)}">${escapeHtml(run.title)}</div>
        </div>
        <div class="progress-card-actions">
          <button type="button" class="progress-act-btn ${run.loggedToday ? 'logged' : 'primary'}" data-act="log">${run.loggedToday ? copy.verbDone : copy.verbToday}</button>
          <button type="button" class="progress-act-btn" data-act="finish">${copy.finishBtn}</button>
        </div>
      `;

      card.querySelector('[data-act="log"]').onclick = async () => {
        if (run.loggedToday) {
          state.currentYear = todayYear;
          await openDayModal(todayYear, todayMonth, todayDay, null, run.todayExtraId || null);
          return;
        }
        state.currentYear = todayYear;
        await logProgressSessionForDate(topic, run, todayYear, todayMonth, todayDay, coverSrc && coverSrc.startsWith('data:') ? coverSrc : null);
        lastPoppedKey = formatDateKey(todayMonth, todayDay);
        lastPoppedColor = getActiveTheme().accent;
        hapticTap(10);
        render();
        showToast(`Logged "${run.title}" for Today!`);
      };

      card.querySelector('[data-act="finish"]').onclick = async () => {
        // Open Today's modal (or latest active year's day if user is browsing another year like 2027!)
        const targetYear = (state.currentYear === todayYear) ? todayYear : run.latestYear;
        const targetMonth = (targetYear === todayYear) ? todayMonth : parseDateKey(run.latestDateKey).monthIndex;
        const targetDay = (targetYear === todayYear) ? todayDay : parseDateKey(run.latestDateKey).day;
        state.currentYear = targetYear;
        await openDayModal(targetYear, targetMonth, targetDay, {
          finishRun: true,
          title: run.title,
          creator: run.creator,
          releaseDate: run.releaseDate,
          note: '',
          coverDataUrl: coverSrc && coverSrc.startsWith('data:') ? coverSrc : null,
          coverUrl: run.coverUrl || (!coverSrc.startsWith('data:') ? coverSrc : '')
        });
      };

      frag.appendChild(card);
    });

    strip.appendChild(frag);
    strip.classList.add('show');
  }

  function renderGrid(topic, partner) {
    const grid = document.getElementById('pixel-grid');
    grid.innerHTML = '';

    const today = new Date();
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayKey = formatDateKey(todayMonth, today.getDate());
    const isCircleStyle = state.prefs.pixelStyle === 'circle';
    const canHover = window.matchMedia('(hover: hover)').matches;
    const activeTheme = getActiveTheme();
    const isProgress = isProgressMediaTopic(topic);
    const progCopy = isProgress ? getProgressCopy(topic) : null;

    const corner = document.createElement('div');
    grid.appendChild(corner);

    for (let m = 0; m < 12; m++) {
      const mh = document.createElement('div');
      mh.className = 'month-head' + (state.currentYear === todayYear && m === todayMonth ? ' current-month' : '');
      mh.innerHTML = `<span class="month-short">${MONTHS_SHORT[m]}</span><span class="month-full">${MONTHS_ABBR[m]}</span>`;
      grid.appendChild(mh);
    }

    const optionMap = {};
    const labelMap = {};
    topic.options.forEach(o => { optionMap[o.id] = getOptionColor(topic, o); labelMap[o.id] = o.label; });

    const frag = document.createDocumentFragment();

    for (let day = 1; day <= 31; day++) {
      const dayEl = document.createElement('div');
      dayEl.className = 'day-label' + (day === 1 || day % 5 === 0 || day === 31 ? ' milestone' : '');
      dayEl.textContent = day;
      frag.appendChild(dayEl);

      for (let m = 0; m < 12; m++) {
        const cell = document.createElement('div');
        if (!isValidDate(state.currentYear, m, day)) {
          cell.className = 'cell invalid';
          if (isCircleStyle) {
            const dot = document.createElement('span');
            dot.className = 'circle-dot';
            cell.appendChild(dot);
          }
          frag.appendChild(cell);
          continue;
        }

        const dateKey = formatDateKey(m, day);
        const entry = getEntry(topic.id, state.currentYear, dateKey);
        const validColors = (entry.colors || []).filter(cid => optionMap[cid]);
        const atoms = resolveDayVisualAtoms(topic, entry, optionMap, activeTheme);
        const hasPhoto = PhotoVault.keys.has(photoKey(topic.id, state.currentYear, dateKey)) || Boolean(entry.coverUrl);

        cell.className = 'cell';
        cell.setAttribute('role', 'gridcell');
        if (state.currentYear === todayYear && dateKey === todayKey) cell.classList.add('today');
        if ((entry.note && entry.note.trim()) || (entry.highlight && entry.highlight.trim()) || hasPhoto) cell.classList.add('has-note');
        if (lastPoppedKey === dateKey) {
          cell.classList.add('pop');
          const pCol = lastPoppedColor || (atoms.length ? atoms[0].baseColor : '');
          if (pCol) cell.style.setProperty('--pop-color', pCol);
        }

        const tooltipParts = [`${MONTHS_ABBR[m]} ${day}, ${state.currentYear}`];
        if (isProgress && atoms.length) {
          atoms.forEach(a => {
            const tName = a.title ? a.title.trim() : topic.name;
            if (a.tone === 'progress') tooltipParts.push(`${tName} (${progCopy.shortStatus})`);
            else if (a.tone === 'soft') tooltipParts.push(`${tName} (${progCopy.shortStatus} · ${labelMap[a.optId] || ''})`);
            else tooltipParts.push(`${tName} · ${labelMap[a.optId] || ''}`);
          });
        } else {
          if (validColors.length) tooltipParts.push(validColors.map(id => labelMap[id]).join(', '));
          if (entry.highlight && entry.highlight.trim()) {
            tooltipParts.push(`★ ${entry.highlight.trim()}${entry.creator ? ' — ' + entry.creator.trim() : ''}`);
          }
        }
        if (entry.note && entry.note.trim()) tooltipParts.push(`"${entry.note.trim().slice(0, 80)}"`);
        if (hasPhoto) tooltipParts.push('[Cover / Photo]');

        // When viewing Partner's Huelet on Mood / Habits, render their FULL pixels with their colors (not cramped split halves!)
        if (partner) {
          const pDet = getPartnerDayDetails(partner, dateKey, activeTheme);
          const pAtoms = [];
          if (pDet && pDet.opts.length) {
            pDet.opts.forEach(o => pAtoms.push({ color: pDet.isReadingSoft ? getSoftReadingColor(o.color, activeTheme) : o.color, baseColor: o.color, tone: pDet.isReadingSoft ? 'soft' : 'full', title: pDet.title }));
          } else if (pDet && pDet.isInProgress) {
            pAtoms.push({ color: pDet.primaryColor, baseColor: activeTheme.accent, tone: 'progress', title: pDet.title });
          }
          cell.className = 'cell';
          cell.setAttribute('role', 'gridcell');
          if (state.currentYear === todayYear && dateKey === todayKey) cell.classList.add('today');
          if (pDet && pDet.title) cell.classList.add('has-note');

          const pTip = [`${MONTHS_ABBR[m]} ${day}, ${state.currentYear}`];
          if (pDet && pDet.hasActivity) {
            const pLbl = pDet.opts.length ? pDet.opts.map(o => o.label).join(', ') : 'In Progress';
            pTip.push(`${partner.name}: ${pLbl}${pDet.title ? ` · ${pDet.title}` : ''}`);
          } else {
            pTip.push(`${partner.name}: Not logged`);
          }

          if (isCircleStyle) {
            if (pAtoms.length === 1) {
              cell.classList.add('filled');
              const dot = document.createElement('span');
              dot.className = 'circle-dot';
              dot.style.background = pAtoms[0].color;
              cell.appendChild(dot);
            } else if (pAtoms.length > 1) {
              cell.classList.add('filled', 'has-multi');
              if (pAtoms.length >= 5) cell.classList.add('has-ring');
              cell.appendChild(buildMultiDotsEl(pAtoms));
            } else {
              const dot = document.createElement('span');
              dot.className = 'circle-dot';
              cell.appendChild(dot);
            }
          } else {
            if (pAtoms.length === 1) {
              cell.classList.add('filled');
              cell.style.background = pAtoms[0].color;
            } else if (pAtoms.length > 1) {
              cell.classList.add('has-multi');
              if (pAtoms.length >= 5) cell.classList.add('has-ring');
              cell.appendChild(buildMultiDotsEl(pAtoms));
            }
          }

          cell.title = pTip.join(' · ');
          cell.onclick = () => { hideHoverCard(); handleCellTap(m, day, dateKey); };
          if ((pAtoms.length || (pDet && pDet.title)) && canHover) {
            cell.onmouseenter = () => showHoverCard(cell, topic, m, day, dateKey, entry, validColors);
            cell.onmouseleave = () => hideHoverCard();
          }
          frag.appendChild(cell);
          continue;
        }

        if (isCircleStyle) {
          if (atoms.length === 1) {
            cell.classList.add('filled');
            if (atoms[0].tone === 'progress') cell.classList.add('is-in-progress-circle');
            const dot = document.createElement('span');
            dot.className = 'circle-dot' + (atoms[0].tone === 'progress' ? ' is-in-progress' : '');
            dot.style.background = atoms[0].color;
            cell.appendChild(dot);
          } else if (atoms.length > 1) {
            cell.classList.add('filled', 'has-multi');
            if (atoms.length >= 5) cell.classList.add('has-ring');
            cell.appendChild(buildMultiDotsEl(atoms));
          } else {
            const dot = document.createElement('span');
            dot.className = 'circle-dot';
            cell.appendChild(dot);
          }
        } else {
          if (atoms.length === 1) {
            cell.classList.add('filled');
            cell.style.background = atoms[0].color;
            if (atoms[0].tone === 'progress') {
              cell.classList.add('is-in-progress');
              cell.style.borderColor = blendHex(activeTheme.accent || '#a85a73', activeTheme.empty || '#ece7ea', 0.68);
            } else if (atoms[0].tone === 'soft') {
              cell.classList.add('is-reading-soft');
            }
          } else if (atoms.length > 1) {
            cell.classList.add('has-multi');
            if (atoms.length >= 5) cell.classList.add('has-ring');
            cell.appendChild(buildMultiDotsEl(atoms));
          }
        }

        cell.title = tooltipParts.join(' · ');
        cell.onclick = () => { hideHoverCard(); handleCellTap(m, day, dateKey); };

        // Live floating cover/title popover on pointer hover (desktop / Fold pointer)
        if ((atoms.length || hasPhoto || (entry.highlight && entry.highlight.trim())) && canHover) {
          cell.onmouseenter = () => showHoverCard(cell, topic, m, day, dateKey, entry, validColors);
          cell.onmouseleave = () => hideHoverCard();
        }
        frag.appendChild(cell);
      }
    }

    grid.appendChild(frag);
    lastPoppedKey = null;
    lastPoppedColor = '';
  }

  // =========================================================
  // FOCUSED MONTH CALENDAR VIEW (Year | Month | Shelf)
  // =========================================================
  let monthRenderSeq = 0;

  async function renderMonthView(topic, partner = null) {
    const seq = ++monthRenderSeq;
    const year = state.currentYear;
    const m = focusedMonth;
    const grid = document.getElementById('mcal-grid');
    document.getElementById('mcal-title').textContent = `${FULL_MONTHS[m]} ${year}`;

    const today = new Date();
    const isTodayYear = year === today.getFullYear();
    const todayKey = formatDateKey(today.getMonth(), today.getDate());
    const optMap = {};
    topic.options.forEach(o => { optMap[o.id] = o; });

    const wdRow = document.getElementById('mcal-weekdays');
    if (wdRow) {
      wdRow.innerHTML = getWeekdayOrder().map(i => `<div class="mcal-wd">${WEEKDAYS[i]}</div>`).join('');
    }
    const firstDow = getMonthStartOffset(year, m);
    const totalDays = new Date(year, m + 1, 0).getDate();

    // Fetch all covers for the month in parallel so rapid month navigation never races or flickers
    const dayRecords = [];
    for (let d = 1; d <= totalDays; d++) {
      const dateKey = formatDateKey(m, d);
      const entry = getEntry(topic.id, year, dateKey);
      const pKey = photoKey(topic.id, year, dateKey);
      dayRecords.push({ d, dateKey, entry, pKey, hasVault: PhotoVault.keys.has(pKey) });
    }
    const covers = await Promise.all(
      dayRecords.map(rec => (rec.hasVault ? PhotoVault.get(rec.pKey) : Promise.resolve(rec.entry.coverUrl || '')))
    );
    if (seq !== monthRenderSeq) return;

    const noteBadgeHtml = `<span class="mcal-note-badge" title="Saved note" aria-label="Has note"><svg class="mcal-note-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2" width="11" height="12" rx="2"/><line x1="5.5" y1="6" x2="10.5" y2="6"/><line x1="5.5" y1="9" x2="9" y2="9"/></svg></span>`;

    let loggedInMonth = 0;
    const frag = document.createDocumentFragment();

    for (let i = 0; i < firstDow; i++) {
      const pad = document.createElement('div');
      pad.className = 'mcal-pad';
      frag.appendChild(pad);
    }

    const isProgress = isProgressMediaTopic(topic);
    const progCopy = isProgress ? getProgressCopy(topic) : null;
    const activeTheme = getActiveTheme();
    const colorMap = {};
    topic.options.forEach(o => { colorMap[o.id] = getOptionColor(topic, o); });

    dayRecords.forEach((rec, idx) => {
      const { d, dateKey, entry } = rec;
      const validIds = (entry.colors || []).filter(cid => optMap[cid]);
      // When viewing Partner's Huelet on Month View, render THEIR full crisp colored tiles + shared Song/Title!
      if (partner) {
        const pDet = getPartnerDayDetails(partner, dateKey, activeTheme);
        if (pDet && pDet.hasActivity) loggedInMonth++;
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'mcal-day';
        if (isTodayYear && dateKey === todayKey) tile.classList.add('today');

        let fg = 'var(--text)';
        if (pDet && pDet.opts.length === 1) {
          tile.classList.add('filled');
          tile.style.background = pDet.primaryColor;
          fg = contrastTextColor(pDet.primaryColor);
        } else if (pDet && pDet.isInProgress) {
          tile.classList.add('in-progress-frame');
          tile.style.background = pDet.primaryColor;
          fg = contrastTextColor(pDet.primaryColor);
        }
        tile.style.color = fg;

        const topRow = document.createElement('div');
        topRow.className = 'mcal-day-top';
        topRow.innerHTML = `<span class="mcal-num">${d}</span>`;
        tile.appendChild(topRow);

        if (pDet && pDet.opts.length > 1) {
          const dots = document.createElement('div');
          dots.className = 'mcal-dots';
          pDet.opts.forEach(o => {
            const dot = document.createElement('span');
            dot.style.background = o.color;
            dots.appendChild(dot);
          });
          tile.appendChild(dots);
        } else if (pDet && pDet.title) {
          const snip = document.createElement('div');
          snip.className = 'mcal-snippet';
          snip.textContent = pDet.title;
          tile.appendChild(snip);
        } else if (pDet && pDet.opts.length === 1) {
          const snip = document.createElement('div');
          snip.className = 'mcal-snippet';
          snip.textContent = pDet.opts[0].label.split(/[\/·]/)[0].trim();
          tile.appendChild(snip);
        }

        tile.onclick = () => handleCellTap(m, d, dateKey);
        frag.appendChild(tile);
        return;
      }

      const atoms = resolveDayVisualAtoms(topic, entry, colorMap, activeTheme);
      if (atoms.length > 0) loggedInMonth++;

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'mcal-day';
      if (isTodayYear && dateKey === todayKey) tile.classList.add('today');
      if (lastPoppedKey === dateKey) {
        tile.classList.add('pop');
        const pCol = lastPoppedColor || (atoms.length ? atoms[0].baseColor : '');
        if (pCol) tile.style.setProperty('--pop-color', pCol);
      }

      const coverSrc = covers[idx] || '';
      const extraCount = Array.isArray(entry.extras) ? entry.extras.length : 0;
      const primaryAtom = atoms[0] || null;
      const rating = (primaryAtom && primaryAtom.optId) ? getOptionRating(topic, primaryAtom.optId) : null;
      const hasHueFrame = Boolean(coverSrc && primaryAtom && primaryAtom.tone !== 'progress' && (atoms.length === 1 || rating !== null));

      let fgColor = 'var(--text)';
      if (hasHueFrame) {
        tile.classList.add('filled', 'rated-frame');
        if (primaryAtom.tone === 'soft') tile.classList.add('soft-frame');
        tile.style.setProperty('--mcal-hue', primaryAtom.tone === 'soft' ? primaryAtom.color : primaryAtom.baseColor);
        tile.style.background = '#141418';
        fgColor = '#ffffff';
      } else if (primaryAtom && primaryAtom.tone === 'progress' && atoms.length === 1) {
        tile.classList.add('in-progress-frame');
        if (coverSrc) {
          tile.style.background = '#141418';
          fgColor = '#ffffff';
        } else {
          tile.style.background = primaryAtom.color;
          fgColor = contrastTextColor(primaryAtom.color);
        }
      } else if (atoms.length === 1) {
        const bgHex = atoms[0].color;
        tile.classList.add('filled');
        tile.style.background = bgHex;
        fgColor = coverSrc ? '#ffffff' : contrastTextColor(bgHex);
      } else if (coverSrc) {
        fgColor = '#ffffff';
      }
      tile.style.color = fgColor;

      if (coverSrc) {
        tile.classList.add('has-cover');
        const bgImg = document.createElement('img');
        bgImg.className = 'mcal-cover-bg';
        bgImg.src = coverSrc;
        bgImg.alt = '';
        tile.appendChild(bgImg);
      }

      const rawNote = (entry.note || '').trim();
      const hasNote = Boolean(rawNote);

      const topRow = document.createElement('div');
      topRow.className = 'mcal-day-top';
      const multiPill = extraCount > 0 ? `<span style="font-size:0.6rem;font-weight:850;padding:1px 4px;border-radius:999px;background:var(--accent);color:var(--accent-text);">×${extraCount + 1}</span>` : '';
      const statusBadge = (isProgress && primaryAtom && primaryAtom.tone !== 'full' && !extraCount)
        ? `<span class="mcal-status-pill">${escapeHtml(progCopy.shortStatus)}</span>`
        : '';
      const ratingBadge = (rating && !extraCount && (!primaryAtom || primaryAtom.tone === 'full'))
        ? `<span style="font-size:0.62rem;font-weight:800;">★${rating}</span>`
        : '';
      const badges = `${multiPill}${statusBadge}${ratingBadge}${hasNote ? noteBadgeHtml : ''}`;
      topRow.innerHTML = `<span class="mcal-num">${d}</span>${badges ? `<span class="mcal-top-badges">${badges}</span>` : ''}`;
      tile.appendChild(topRow);

      if (atoms.length > 1) {
        const dots = document.createElement('div');
        dots.className = 'mcal-dots';
        atoms.forEach(a => {
          const dot = document.createElement('span');
          dot.style.background = a.color;
          if (a.tone === 'progress') dot.style.boxShadow = `inset 0 0 0 1px ${activeTheme.accent}`;
          dots.appendChild(dot);
        });
        tile.appendChild(dots);
      } else if (entry.highlight && entry.highlight.trim()) {
        const snip = document.createElement('div');
        snip.className = 'mcal-snippet';
        snip.textContent = entry.highlight.trim();
        tile.appendChild(snip);
      } else if (hasNote) {
        const snip = document.createElement('div');
        snip.className = 'mcal-snippet is-note';
        snip.textContent = rawNote;
        tile.appendChild(snip);
      }

      tile.onclick = () => handleCellTap(m, d, dateKey);
      frag.appendChild(tile);
    });

    grid.innerHTML = '';
    grid.appendChild(frag);
    document.getElementById('mcal-count').textContent = `${pluralDays(loggedInMonth)} logged`;
    lastPoppedKey = null;
    lastPoppedColor = '';
  }

  function stepFocusedMonth(delta) {
    focusedMonth += delta;
    if (focusedMonth < 0) { focusedMonth = 11; state.currentYear--; saveState(); }
    else if (focusedMonth > 11) { focusedMonth = 0; state.currentYear++; saveState(); }
    render();
  }

  document.getElementById('mcal-prev').onclick = () => stepFocusedMonth(-1);
  document.getElementById('mcal-next').onclick = () => stepFocusedMonth(1);
  document.getElementById('mcal-this-month').onclick = () => {
    const now = new Date();
    state.currentYear = now.getFullYear();
    focusedMonth = now.getMonth();
    saveState();
    render();
  };

  // Touch swipe left/right on Month View
  let mcalTouchX = null;
  document.getElementById('month-view').addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) mcalTouchX = e.touches[0].clientX;
  }, { passive: true });
  document.getElementById('month-view').addEventListener('touchend', (e) => {
    if (mcalTouchX === null || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - mcalTouchX;
    mcalTouchX = null;
    if (Math.abs(dx) > 55) stepFocusedMonth(dx < 0 ? 1 : -1);
  }, { passive: true });

  // =========================================================
  // MEDIA SHELF (Poster / Cover Wall + Backlog / Watchlist)
  // =========================================================
  let shelfRenderSeq = 0;
  let backlogDraftCoverDataUrl = null;
  let backlogDraftCoverUrl = '';
  let backlogSearchTimer = null;
  let backlogSearchAbort = null;
  let backlogSearchSeq = 0;

  function cancelBacklogSearch() {
    clearTimeout(backlogSearchTimer);
    if (backlogSearchAbort) { backlogSearchAbort.abort(); backlogSearchAbort = null; }
  }

  function closeBacklogDrawer() {
    cancelBacklogSearch();
    backlogDraftCoverDataUrl = null;
    backlogDraftCoverUrl = '';
    const drawer = document.getElementById('backlog-add-drawer');
    if (drawer) drawer.style.display = 'none';
    const tray = document.getElementById('backlog-cover-tray');
    if (tray) tray.classList.remove('open');
    const badge = document.getElementById('backlog-cover-badge');
    if (badge) badge.style.display = 'none';
    ['backlog-title-input', 'backlog-creator-input', 'backlog-release-input', 'backlog-note-input'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  }

  async function runBacklogCoverSearch(isAuto = false) {
    const topic = getActiveTopic();
    const q = (document.getElementById('backlog-title-input').value || '').trim();
    const by = (document.getElementById('backlog-creator-input').value || '').trim();
    const tray = document.getElementById('backlog-cover-tray');
    const status = document.getElementById('backlog-cover-status');
    const row = document.getElementById('backlog-cover-results');
    if (!q && !by) {
      if (!isAuto) showToast('Type a title to search');
      else tray.classList.remove('open');
      return;
    }
    if (isAuto && navigator.onLine === false) return;
    cancelBacklogSearch();
    const seq = ++backlogSearchSeq;
    backlogSearchAbort = new AbortController();
    tray.classList.add('open');
    status.textContent = isAuto ? `Suggestions for "${q || by}"...` : `Searching for "${q || by}"...`;
    if (!isAuto) row.innerHTML = '';

    const results = await searchMediaCovers(q, topic.mediaType || 'movie', by, backlogSearchAbort.signal);
    if (seq !== backlogSearchSeq) return;
    row.innerHTML = '';
    if (!results.length) {
      if (isAuto) tray.classList.remove('open');
      else status.textContent = 'No covers found — you can still add it manually.';
      return;
    }
    status.textContent = `Tap to attach (${results.length} matches):`;
    results.forEach(item => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cover-result-card' + (item.square ? ' square-art' : '');
      card.innerHTML = `
        <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        <span class="cover-result-title">${escapeHtml(item.title)}</span>
        <span class="cover-result-sub">${escapeHtml(item.sub || '')}</span>
      `;
      card.onclick = async () => {
        cancelBacklogSearch();
        status.textContent = 'Caching cover...';
        const cached = await tryCacheRemoteCover(item.cover);
        backlogDraftCoverDataUrl = cached.dataUrl;
        backlogDraftCoverUrl = cached.coverUrl;
        document.getElementById('backlog-title-input').value = item.title;
        if (item.creator) document.getElementById('backlog-creator-input').value = item.creator;
        if (item.releaseDate) document.getElementById('backlog-release-input').value = item.releaseDate;
        document.getElementById('backlog-cover-badge').style.display = 'inline-block';
        tray.classList.remove('open');
      };
      row.appendChild(card);
    });
  }

  document.getElementById('backlog-search-btn').onclick = () => runBacklogCoverSearch(false);
  document.getElementById('backlog-cover-close').onclick = () => {
    cancelBacklogSearch();
    document.getElementById('backlog-cover-tray').classList.remove('open');
  };
  document.getElementById('backlog-title-input').addEventListener('input', () => {
    cancelBacklogSearch();
    const q = document.getElementById('backlog-title-input').value.trim();
    if (q.length < 3) { document.getElementById('backlog-cover-tray').classList.remove('open'); return; }
    backlogSearchTimer = setTimeout(() => runBacklogCoverSearch(true), 380);
  });
  document.getElementById('backlog-title-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); runBacklogCoverSearch(false); }
  });

  document.getElementById('shelf-tab-logged').onclick = () => {
    shelfSubTab = 'logged';
    closeBacklogDrawer();
    render();
  };
  document.getElementById('shelf-tab-backlog').onclick = () => {
    shelfSubTab = 'backlog';
    render();
  };
  document.getElementById('backlog-add-toggle').onclick = () => {
    const drawer = document.getElementById('backlog-add-drawer');
    const willOpen = drawer.style.display === 'none';
    if (willOpen) {
      shelfSubTab = 'backlog';
      drawer.style.display = 'block';
      const meta = MEDIA_META[getActiveTopic().mediaType || 'movie'] || MEDIA_META.movie;
      document.getElementById('backlog-title-input').placeholder = `Search ${meta.nounSingle.toLowerCase()} to add to ${meta.backlogLabel}...`;
      document.getElementById('backlog-save-btn').textContent = `Add to ${meta.backlogLabel}`;
      render();
      setTimeout(() => document.getElementById('backlog-title-input').focus(), 40);
    } else {
      closeBacklogDrawer();
    }
  };
  document.getElementById('backlog-cancel-btn').onclick = closeBacklogDrawer;
  document.getElementById('backlog-save-btn').onclick = async () => {
    const topic = getActiveTopic();
    const meta = MEDIA_META[topic.mediaType || 'movie'] || MEDIA_META.movie;
    const title = (document.getElementById('backlog-title-input').value || '').trim();
    if (!title) {
      showToast('Enter a title first');
      document.getElementById('backlog-title-input').focus();
      return;
    }
    const created = addBacklogItem(topic.id, {
      title,
      creator: document.getElementById('backlog-creator-input').value,
      releaseDate: document.getElementById('backlog-release-input').value,
      note: document.getElementById('backlog-note-input').value,
      coverUrl: backlogDraftCoverUrl
    });
    if (backlogDraftCoverDataUrl) {
      await PhotoVault.put(backlogPhotoKey(topic.id, created.id), backlogDraftCoverDataUrl);
    }
    closeBacklogDrawer();
    render();
    showToast(`Added "${created.title}" to ${meta.backlogLabel}!`);
  };

  async function renderMediaShelf(topic, items) {
    const seq = ++shelfRenderSeq;
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const filtersEl = document.getElementById('shelf-filters');
    const gridEl = document.getElementById('shelf-grid');
    const backlogEl = document.getElementById('backlog-list');
    const toolbarEl = document.getElementById('shelf-toolbar');
    const countEl = document.getElementById('shelf-count-label');
    const pinEl = document.getElementById('continue-pin');

    const backlogItems = getTopicBacklog(topic.id);
    const tabLogged = document.getElementById('shelf-tab-logged');
    const tabBacklog = document.getElementById('shelf-tab-backlog');
    const addToggleBtn = document.getElementById('backlog-add-toggle');
    tabLogged.textContent = `Logged (${items.length})`;
    tabBacklog.textContent = `${meta.backlogLabel} (${backlogItems.length})`;
    tabLogged.classList.toggle('active', shelfSubTab === 'logged');
    tabBacklog.classList.toggle('active', shelfSubTab === 'backlog');
    tabLogged.setAttribute('aria-selected', String(shelfSubTab === 'logged'));
    tabBacklog.setAttribute('aria-selected', String(shelfSubTab === 'backlog'));
    addToggleBtn.textContent = `+ Add to ${meta.backlogLabel}`;

    if (shelfSubTab === 'backlog') {
      pinEl.classList.remove('show');
      toolbarEl.style.display = 'none';
      gridEl.style.display = 'none';
      backlogEl.style.display = 'flex';
      if (!backlogItems.length) {
        backlogEl.innerHTML = `<div class="empty-state">Your <strong>${escapeHtml(meta.backlogLabel)}</strong> is empty.<br/>Tap <strong>+ Add to ${escapeHtml(meta.backlogLabel)}</strong> above to save ${meta.goalNoun} for later!</div>`;
        return;
      }
      const bCovers = await Promise.all(
        backlogItems.map(it => {
          const pk = backlogPhotoKey(topic.id, it.id);
          return PhotoVault.keys.has(pk) ? PhotoVault.get(pk) : Promise.resolve(it.coverUrl || '');
        })
      );
      if (seq !== shelfRenderSeq) return;
      backlogEl.innerHTML = '';
      const bFrag = document.createDocumentFragment();
      backlogItems.forEach((it, idx) => {
        const row = document.createElement('div');
        row.className = 'backlog-item-card';
        const cSrc = bCovers[idx] || '';
        const sq = !meta.portrait ? ' square' : '';
        const subParts = [it.creator, it.releaseDate].filter(Boolean);
        row.innerHTML = `
          ${cSrc ? `<img class="backlog-thumb${sq}" src="${escapeHtml(cSrc)}" alt="${escapeHtml(it.title)}" loading="lazy" />` : `<div class="backlog-thumb-empty${sq}">${escapeHtml(it.title.slice(0, 2).toUpperCase())}</div>`}
          <div class="backlog-item-body">
            <div class="backlog-item-title">${escapeHtml(it.title)}</div>
            ${subParts.length ? `<div class="backlog-item-sub">${escapeHtml(subParts.join(' · '))}</div>` : ''}
            ${it.note ? `<div class="backlog-item-note">"${escapeHtml(it.note)}"</div>` : ''}
          </div>
          <div class="backlog-item-actions">
            ${isProgressMediaTopic(topic) ? `<button type="button" class="backlog-start-btn">${escapeHtml(getProgressCopy(topic).startBtn)}</button>` : ''}
            <button type="button" class="backlog-log-btn">${isProgressMediaTopic(topic) ? 'Rate' : 'Log Today'}</button>
            <button type="button" class="backlog-del-btn" aria-label="Remove from ${escapeHtml(meta.backlogLabel)}" title="Remove">×</button>
          </div>
        `;
        const startBtn = row.querySelector('.backlog-start-btn');
        if (startBtn) {
          startBtn.onclick = async () => {
            const now = new Date();
            const y = now.getFullYear();
            state.currentYear = y;
            await logProgressSessionForDate(
              topic,
              {
                title: it.title,
                creator: it.creator,
                releaseDate: it.releaseDate,
                coverUrl: it.coverUrl || (!cSrc.startsWith('data:') ? cSrc : '')
              },
              y,
              now.getMonth(),
              now.getDate(),
              cSrc && cSrc.startsWith('data:') ? cSrc : null
            );
            await removeBacklogItem(topic.id, it.id);
            lastPoppedKey = formatDateKey(now.getMonth(), now.getDate());
            lastPoppedColor = getActiveTheme().accent;
            hapticTap(10);
            render();
            showToast(`Started "${it.title}" — pinned to ${getProgressCopy(topic).activeLabel}!`);
          };
        }
        row.querySelector('.backlog-log-btn').onclick = async () => {
          const now = new Date();
          state.currentYear = now.getFullYear();
          await openDayModal(now.getFullYear(), now.getMonth(), now.getDate(), {
            backlogId: it.id,
            title: it.title,
            creator: it.creator,
            releaseDate: it.releaseDate,
            note: it.note,
            coverDataUrl: cSrc && cSrc.startsWith('data:') ? cSrc : null,
            coverUrl: it.coverUrl || (!cSrc.startsWith('data:') ? cSrc : '')
          });
        };
        row.querySelector('.backlog-del-btn').onclick = async () => {
          const snapshotItem = JSON.parse(JSON.stringify(it));
          const bKey = backlogPhotoKey(topic.id, it.id);
          const prevImg = PhotoVault.keys.has(bKey) ? await PhotoVault.get(bKey) : null;
          await removeBacklogItem(topic.id, it.id);
          render();
          showToast(`Removed from ${meta.backlogLabel}`, async () => {
            getTopicBacklog(topic.id).unshift(snapshotItem);
            if (prevImg) await PhotoVault.put(bKey, prevImg);
            saveState();
            render();
            showToast(`Restored to ${meta.backlogLabel}`);
          });
        };
        bFrag.appendChild(row);
      });
      backlogEl.appendChild(bFrag);
      return;
    }

    toolbarEl.style.display = 'flex';
    backlogEl.style.display = 'none';

    // Rating filter pills
    filtersEl.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'shelf-filter-btn' + (shelfFilterOptId === 'all' ? ' active' : '');
    allBtn.textContent = `All (${items.length})`;
    allBtn.onclick = () => { shelfFilterOptId = 'all'; renderMediaShelf(topic, items); };
    filtersEl.appendChild(allBtn);

    topic.options.forEach(opt => {
      const n = items.filter(it => it.optId === opt.id).length;
      if (n === 0 && shelfFilterOptId !== opt.id) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'shelf-filter-btn' + (shelfFilterOptId === opt.id ? ' active' : '');
      const shortLbl = opt.label.split('·')[0].trim();
      b.innerHTML = `<span class="legend-swatch" style="background:${getOptionColor(topic, opt)};width:8px;height:8px;"></span>${escapeHtml(shortLbl)} (${n})`;
      b.onclick = () => { shelfFilterOptId = opt.id; renderMediaShelf(topic, items); };
      filtersEl.appendChild(b);
    });

    const filtered = items
      .filter(it => shelfFilterOptId === 'all' || it.optId === shelfFilterOptId)
      .filter(it => {
        if (!shelfSearchQuery) return true;
        const hay = `${it.title} ${it.creator} ${it.releaseDate} ${it.grade} ${it.note}`.toLowerCase();
        return hay.includes(shelfSearchQuery);
      })
      .sort((a, b) => {
        if (shelfSortBy === 'rating') return ((b.rating || 0) - (a.rating || 0)) || b.latestDateKey.localeCompare(a.latestDateKey);
        if (shelfSortBy === 'az') return a.title.localeCompare(b.title);
        return b.latestDateKey.localeCompare(a.latestDateKey);
      });
    countEl.textContent = `${filtered.length} shown`;

    // Old single-item continue pin is replaced by the multi-item #active-progress-strip above the grid/shelf
    pinEl.classList.remove('show');

    if (!filtered.length) {
      gridEl.innerHTML = '';
      gridEl.style.display = 'block';
      gridEl.innerHTML = `<div class="empty-state">No ${meta.nounPlural.toLowerCase()} logged here yet.<br/>Switch to <strong>Year</strong> or tap <strong>Log Today</strong> to add your first cover &amp; review!</div>`;
      return;
    }

    const covers = await Promise.all(
      filtered.map(item => (item.photoKey ? PhotoVault.get(item.photoKey) : Promise.resolve(item.coverUrl || '')))
    );
    if (seq !== shelfRenderSeq) return;

    gridEl.innerHTML = '';
    gridEl.style.display = 'grid';
    const frag = document.createDocumentFragment();

    filtered.forEach((item, idx) => {
      const card = document.createElement('div');
      card.role = 'button';
      card.tabIndex = 0;
      card.className = 'shelf-card' + (meta.portrait ? '' : ' square-cover');

      const coverSrc = covers[idx] || '';
      const hueletScore = parseHueletScore(item.grade, item.rating);
      const scoreBg = hueletScore ? getHueletScoreColor(hueletScore) : (item.opt ? getOptionColor(topic, item.opt) : '');
      const ratingBadge = hueletScore
        ? `<span class="shelf-rating-badge" style="background:${scoreBg};color:${contrastTextColor(scoreBg)};">${hueletScore}/5</span>`
        : (item.opt
          ? `<span class="shelf-rating-badge" style="background:${scoreBg};color:${contrastTextColor(scoreBg)};">${escapeHtml(item.opt.label.slice(0, 8))}</span>`
          : '');
      const gradeBadge = '';
      const daysBadge = item.daysCount > 1
        ? `<span class="shelf-days-badge">${item.daysCount}d</span>`
        : '';

      const coverHtml = coverSrc
        ? `<img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
        : `<div class="shelf-cover-placeholder">${escapeHtml(item.title)}</div>`;

      const dateSpan = formatDateSpan(item.firstDateKey, item.latestDateKey);
      const subParts = [item.creator, item.releaseDate || dateSpan].filter(Boolean);
      const subText = subParts.join(' · ');

      card.innerHTML = `
        <div class="shelf-cover-wrap">
          ${coverHtml}
          ${gradeBadge}
          ${ratingBadge}
          ${daysBadge}
          <button type="button" class="shelf-share-btn" title="Share Review Card" aria-label="Share Review Card for ${escapeHtml(item.title)}">
            <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
          </button>
        </div>
        <div class="shelf-meta">
          <div class="shelf-title">${escapeHtml(item.title)}</div>
          <div class="shelf-sub">${escapeHtml(subText)}</div>
        </div>
      `;

      const openEntry = () => {
        const { monthIndex, day } = parseDateKey(item.latestDateKey);
        openDayModal(state.currentYear, monthIndex, day, null, item.extraId || null);
      };
      card.onclick = openEntry;
      card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEntry(); } };
      card.querySelector('.shelf-share-btn').onclick = (e) => {
        e.stopPropagation();
        const { monthIndex, day } = parseDateKey(item.latestDateKey);
        openReviewCardModal({
          topic,
          title: item.title,
          creator: item.creator,
          releaseDate: item.releaseDate,
          score: hueletScore,
          optLabel: item.opt ? item.opt.label : '',
          optColor: scoreBg || getActiveTheme().accent,
          review: item.note,
          coverSrc,
          dateLabel: `${MONTHS_ABBR[monthIndex]} ${day}, ${state.currentYear}`
        });
      };
      frag.appendChild(card);
    });
    gridEl.appendChild(frag);
  }

  document.getElementById('view-grid-btn').onclick = () => { viewMode = 'grid'; render(); };
  document.getElementById('view-month-btn').onclick = () => {
    viewMode = 'month';
    const now = new Date();
    if (state.currentYear !== now.getFullYear()) {
      const topic = getActiveTopic();
      const stats = computeStats(topic, state.currentYear);
      if (stats.monthlyCounts[focusedMonth] === 0) {
        const firstActive = stats.monthlyCounts.findIndex(c => c > 0);
        focusedMonth = firstActive !== -1 ? firstActive : 0;
      }
    }
    render();
  };
  document.getElementById('view-shelf-btn').onclick = () => { viewMode = 'shelf'; render(); };
  document.getElementById('shelf-sort').onchange = (e) => { shelfSortBy = e.target.value; render(); };
  document.getElementById('shelf-search').oninput = (e) => { shelfSearchQuery = (e.target.value || '').trim().toLowerCase(); render(); };

  function hideHoverCard() {
    hoverToken++;
    document.getElementById('grid-hover-card').classList.remove('show');
  }

  async function showHoverCard(cell, topic, monthIndex, day, dateKey, entry, validColors) {
    const token = ++hoverToken;
    const card = document.getElementById('grid-hover-card');
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const pKey = photoKey(topic.id, state.currentYear, dateKey);
    const hasVault = PhotoVault.keys.has(pKey);
    const coverSrc = hasVault ? await PhotoVault.get(pKey) : (entry.coverUrl || '');
    if (token !== hoverToken) return;

    const isProgress = isProgressMediaTopic(topic);
    const progCopy = isProgress ? getProgressCopy(topic) : null;
    const optionMap = {};
    topic.options.forEach(o => { optionMap[o.id] = getOptionColor(topic, o); });
    const atoms = resolveDayVisualAtoms(topic, entry, optionMap, getActiveTheme());
    const primaryAtom = atoms[0] || null;
    const primaryOpt = (primaryAtom && primaryAtom.optId)
      ? topic.options.find(o => o.id === primaryAtom.optId)
      : (validColors.length ? topic.options.find(o => o.id === validColors[0]) : null);
    const rating = primaryOpt ? getOptionRating(topic, primaryOpt.id) : null;
    const dateText = `${MONTHS_ABBR[monthIndex]} ${day}, ${state.currentYear}`;

    let badgeHtml = '';
    if (isProgress && primaryAtom && primaryAtom.tone === 'progress') {
      badgeHtml = `<span class="star-pill" style="background:var(--accent-soft);color:var(--accent);padding:1px 6px;font-size:0.62rem;">${escapeHtml(progCopy.shortStatus)}</span>`;
    } else if (isProgress && primaryAtom && primaryAtom.tone === 'soft' && primaryOpt) {
      badgeHtml = `<span class="star-pill" style="background:${primaryAtom.color};color:${contrastTextColor(primaryAtom.color)};padding:1px 6px;font-size:0.62rem;">${escapeHtml(progCopy.shortStatus)}${rating ? ` · ${rating}/5` : ''}</span>`;
    } else if (primaryOpt) {
      const hoverBadgeBg = getOptionColor(topic, primaryOpt);
      badgeHtml = `<span class="star-pill" style="background:${hoverBadgeBg};color:${contrastTextColor(hoverBadgeBg)};padding:1px 6px;font-size:0.62rem;">${rating ? `★ ${rating}/5` : escapeHtml(primaryOpt.label.split(/[\/·]/)[0].trim())}</span>`;
    }

    const extraTitles = Array.isArray(entry.extras)
      ? entry.extras.map(ex => (ex && ex.title || '').trim()).filter(Boolean)
      : [];
    const baseTitle = (entry.highlight && entry.highlight.trim())
      ? entry.highlight.trim()
      : (primaryOpt ? primaryOpt.label : dateText);
    const titleText = extraTitles.length
      ? `${baseTitle} + ${extraTitles.join(', ')}`
      : baseTitle;
    const subParts = [];
    if (entry.creator && entry.creator.trim()) subParts.push(entry.creator.trim());
    if (entry.note && entry.note.trim()) subParts.push(entry.note.trim());

    const partner = getActivePartner(topic);
    const pDet = partner ? getPartnerDayDetails(partner, dateKey, getActiveTheme()) : null;
    let partnerRowHtml = '';
    if (partner) {
      if (pDet && pDet.hasActivity) {
        const pLbl = pDet.opts.length
          ? pDet.opts.map(o => o.label.split(/[\/·]/)[0].trim()).join(', ')
          : (partner.mediaType === 'game' ? 'Playing' : 'Reading');
        partnerRowHtml = `<div class="hover-partner-row"><span class="hover-partner-dot" style="background:${pDet.primaryColor || 'var(--accent)'}"></span><strong>${escapeHtml(partner.name)}:</strong> <span>${escapeHtml(pLbl)}${pDet.title ? ` · ${escapeHtml(pDet.title)}` : ''}</span></div>`;
      } else {
        partnerRowHtml = `<div class="hover-partner-row"><span style="color:var(--muted);">${escapeHtml(partner.name)}: Not logged</span></div>`;
      }
    }

    card.innerHTML = `
      ${coverSrc ? `<img class="hover-card-img${meta.portrait ? '' : ' square'}" src="${escapeHtml(coverSrc)}" alt="" />` : ''}
      <div class="hover-card-body">
        <div class="hover-card-date"><span>${escapeHtml(dateText)}</span>${badgeHtml}</div>
        <div class="hover-card-title">${escapeHtml(titleText)}</div>
        ${subParts.length ? `<div class="hover-card-sub">${escapeHtml(subParts.join(' · '))}</div>` : ''}
        ${partnerRowHtml}
      </div>
    `;

    card.classList.add('show');
    const r = cell.getBoundingClientRect();
    const cw = card.offsetWidth || 220;
    const ch = card.offsetHeight || 72;
    let left = r.left + r.width / 2 - cw / 2;
    left = Math.max(10, Math.min(window.innerWidth - cw - 10, left));
    let top = r.top - ch - 10;
    if (top < 10) top = r.bottom + 10;
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  window.addEventListener('scroll', hideHoverCard, { passive: true });

  function renderGoalCard(topic, shelfItems) {
    const wrap = document.getElementById('goal-progress-wrap');
    if (!wrap) return;
    if (!isMediaTopic(topic)) {
      wrap.style.display = 'none';
      wrap.innerHTML = '';
      return;
    }
    wrap.style.display = 'block';
    const meta = MEDIA_META[topic.mediaType] || MEDIA_META.book;
    const year = state.currentYear;
    const goal = getTopicGoal(topic.id, year);
    const count = shelfItems.length;

    if (!goal && !goalEditorOpen) {
      wrap.innerHTML = `
        <button type="button" class="goal-set-pill" id="goal-open-editor-btn">
          <span>🎯 ${year} ${escapeHtml(topic.name)} Goal</span>
          <span>+ Set Goal</span>
        </button>
      `;
      document.getElementById('goal-open-editor-btn').onclick = () => {
        goalEditorOpen = true;
        renderGoalCard(topic, shelfItems);
      };
      return;
    }

    const pct = goal > 0 ? Math.min(100, Math.round((count / goal) * 100)) : 0;
    let paceText = `${pct}% complete`;
    if (goal > 0) {
      if (count >= goal) {
        paceText = 'Goal reached! 🎉';
      } else {
        const now = new Date();
        if (year === now.getFullYear()) {
          const startOfYr = new Date(year, 0, 1);
          const dayOfYr = Math.max(1, Math.floor((now - startOfYr) / 86400000) + 1);
          const expected = Math.round((goal * dayOfYr) / daysInYear(year));
          const diff = count - expected;
          paceText = diff > 0 ? `${diff} ahead of pace` : (diff < 0 ? `${Math.abs(diff)} behind pace` : 'Right on pace');
        }
      }
    }

    const defaultSuggest = topic.mediaType === 'book' ? 24 : (topic.mediaType === 'game' ? 12 : 30);
    const presets = topic.mediaType === 'book'
      ? [12, 24, 36, 52]
      : (topic.mediaType === 'game' ? [6, 12, 20, 30] : [15, 30, 50, 100]);
    const currentDraft = goal || defaultSuggest;

    wrap.innerHTML = `
      <div class="goal-card">
        <div class="goal-head">
          <span class="goal-title">${goal > 0 ? `${year} Goal · ${count} / ${goal} ${escapeHtml(meta.goalNoun)}` : `Set ${year} ${escapeHtml(topic.name)} Goal`}</span>
          ${!goalEditorOpen ? `<button type="button" class="text-link" id="goal-edit-btn" style="font-size:0.71rem;padding:0;">Edit</button>` : ''}
        </div>
        ${goal > 0 ? `
          <div class="goal-bar-track"><div class="goal-bar-fill" style="width:${pct}%;"></div></div>
          <div class="goal-foot">
            <span><strong>${pct}%</strong></span>
            <span>${escapeHtml(paceText)}</span>
          </div>
        ` : ''}
        ${goalEditorOpen ? `
          <div class="goal-editor-wrap">
            <div class="goal-stepper-row">
              <button type="button" class="goal-step-btn" id="goal-dec-btn" aria-label="Decrease goal">−</button>
              <input type="tel" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" class="goal-target-num" id="goal-target-input" value="${currentDraft}" aria-label="Yearly goal target" />
              <button type="button" class="goal-step-btn" id="goal-inc-btn" aria-label="Increase goal">+</button>
            </div>
            <div class="goal-preset-chips" id="goal-preset-chips">
              ${presets.map(p => `<button type="button" class="goal-preset-chip${currentDraft === p ? ' active' : ''}" data-preset="${p}">${p}</button>`).join('')}
            </div>
            <div class="goal-editor-actions">
              <button type="button" class="btn btn-secondary" id="goal-cancel-btn">Cancel</button>
              ${goal > 0 ? `<button type="button" class="btn btn-danger" id="goal-clear-btn">Clear</button>` : ''}
              <button type="button" class="btn btn-primary" id="goal-save-btn">Save</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    const editBtn = document.getElementById('goal-edit-btn');
    if (editBtn) {
      editBtn.onclick = () => {
        goalEditorOpen = true;
        renderGoalCard(topic, shelfItems);
      };
    }
    const inp = document.getElementById('goal-target-input');
    const syncPresetHighlight = () => {
      if (!inp) return;
      const v = Math.round(Number(inp.value) || 0);
      wrap.querySelectorAll('.goal-preset-chip').forEach(ch => {
        ch.classList.toggle('active', Number(ch.dataset.preset) === v);
      });
    };
    const decBtn = document.getElementById('goal-dec-btn');
    const incBtn = document.getElementById('goal-inc-btn');
    if (decBtn && inp) {
      decBtn.onclick = () => {
        const cur = Math.max(1, (Math.round(Number(inp.value) || 1) - 1));
        inp.value = String(cur);
        syncPresetHighlight();
        hapticTap(6);
      };
    }
    if (incBtn && inp) {
      incBtn.onclick = () => {
        const cur = Math.min(999, (Math.round(Number(inp.value) || 0) + 1));
        inp.value = String(cur);
        syncPresetHighlight();
        hapticTap(6);
      };
    }
    if (inp) {
      inp.addEventListener('input', () => {
        inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 3);
        syncPresetHighlight();
      });
    }
    wrap.querySelectorAll('.goal-preset-chip').forEach(ch => {
      ch.onclick = () => {
        if (inp) inp.value = ch.dataset.preset;
        syncPresetHighlight();
        hapticTap(6);
      };
    });
    const saveBtn = document.getElementById('goal-save-btn');
    if (saveBtn) {
      const doSave = () => {
        const val = Number((inp && inp.value) || 0);
        if (val > 0) {
          setTopicGoal(topic.id, year, val);
          goalEditorOpen = false;
          renderGoalCard(topic, shelfItems);
          showToast(`${year} goal set to ${Math.round(val)} ${meta.goalNoun}!`);
        } else {
          showToast('Enter a number greater than 0');
        }
      };
      saveBtn.onclick = doSave;
      if (inp) {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); doSave(); }
        });
      }
    }
    const clearBtn = document.getElementById('goal-clear-btn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        setTopicGoal(topic.id, year, 0);
        goalEditorOpen = false;
        renderGoalCard(topic, shelfItems);
        showToast('Yearly goal cleared');
      };
    }
    const cancelBtn = document.getElementById('goal-cancel-btn');
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        goalEditorOpen = false;
        renderGoalCard(topic, shelfItems);
      };
    }
  }

  function renderInsights(topic, stats, shelfItems = [], partner = null) {
    const overviewPane = document.getElementById('insights-overview-pane');
    const patternsPane = document.getElementById('insights-patterns-pane');
    document.getElementById('tab-overview').classList.toggle('active', insightsTab === 'overview');
    document.getElementById('tab-patterns').classList.toggle('active', insightsTab === 'patterns');
    document.getElementById('tab-overview').setAttribute('aria-selected', String(insightsTab === 'overview'));
    document.getElementById('tab-patterns').setAttribute('aria-selected', String(insightsTab === 'patterns'));

    const isMedia = isMediaTopic(topic);
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const pct = Math.round((stats.totalLoggedDays / stats.totalPossibleDays) * 100);
    document.getElementById('insights-kicker').textContent = partner
      ? `You + ${partner.name}`
      : (isMedia ? `${topic.name} Stats` : `Insights · ${pct}%`);

    if (insightsTab === 'overview') {
      overviewPane.style.display = 'block';
      patternsPane.style.display = 'none';

      const partnerSlot = document.getElementById('partner-insights-slot');
      const kpiGridEl = document.getElementById('kpi-grid');
      const yoySlot = document.getElementById('yoy-compare-slot');

      if (partner && partnerSlot) {
        const syncTxt = formatRelativeSync(partner.savedAt);
        const existingPact = (state.hotStreaks || []).find(
          hs => hs.topicId === topic.id || (hs.topicName || '').toLowerCase() === topic.name.toLowerCase()
        );
        const hsBtnHtml = existingPact
          ? `<button type="button" class="text-link" id="partner-insights-hs-btn" style="font-size:0.7rem;padding:0;">🔥 Hot Streak</button>`
          : `<button type="button" class="text-link" id="partner-insights-hs-btn" style="font-size:0.7rem;padding:0;">🔥 Build Hot Streak</button>`;

        if (isMedia) {
          const mc = buildPartnerMediaComparison(topic, state.currentYear, partner);
          const myShortName = ((state.prefs.displayName || 'You').trim() || 'You').split(' ')[0];
          const pShortName = partner.name.split(' ')[0];
          const callout = mc.sharedMatches.length
            ? `You &amp; ${escapeHtml(partner.name)} have <strong>${mc.sharedMatches.length} shared ${mc.sharedMatches.length === 1 ? meta.nounSingle.toLowerCase() : meta.nounPlural.toLowerCase()}</strong>${mc.partnerTopPicks.length ? ` · <strong>${mc.partnerTopPicks.length}</strong> more from ${escapeHtml(partner.name)}` : ''}.`
            : (mc.partnerTopPicks.length
              ? `No shared ${meta.nounPlural.toLowerCase()} yet — ${escapeHtml(partner.name)} rated <strong>${mc.partnerTopPicks.length}</strong> you haven't logged!`
              : `Viewing ${escapeHtml(partner.name)}'s ${escapeHtml(topic.name)} snapshot.`);

          partnerSlot.innerHTML = `
            <div class="partner-insights-card">
              <div class="partner-insights-meta">
                <span>${syncTxt ? escapeHtml(syncTxt) : 'Partner snapshot'}</span>
                <span style="display:inline-flex;gap:8px;align-items:center;">${hsBtnHtml}<button type="button" class="text-link" id="partner-insights-update-btn" style="font-size:0.7rem;padding:0;">Switch</button></span>
              </div>
              <div class="kpi-grid" style="margin-bottom:0;">
                <div class="kpi-box">
                  <span class="kpi-val">${mc.sharedMatches.length}</span>
                  <span class="kpi-label">Shared</span>
                </div>
                <div class="kpi-box">
                  <span class="kpi-val">${mc.myAvgScore ? `${mc.myAvgScore}★` : '—'}</span>
                  <span class="kpi-label">${escapeHtml(myShortName)} avg</span>
                </div>
                <div class="kpi-box">
                  <span class="kpi-val">${mc.partnerAvgScore ? `${mc.partnerAvgScore}★` : '—'}</span>
                  <span class="kpi-label">${escapeHtml(pShortName)} avg</span>
                </div>
              </div>
              <div class="partner-callout">${callout}</div>
            </div>
          `;
        } else {
          const pm = computePartnerMetrics(topic, state.currentYear, partner);
          const pSolo = computePartnerSoloStats(partner, state.currentYear);
          const pShortName = partner.name.split(' ')[0];
          const callout = `Viewing <strong>${escapeHtml(partner.name)}'s Huelet</strong> using their own Color Key — <strong>${pluralDays(pm.overlapDays)}</strong> logged together in ${state.currentYear}.`;

          partnerSlot.innerHTML = `
            <div class="partner-insights-card">
              <div class="partner-insights-meta">
                <span>${syncTxt ? escapeHtml(syncTxt) : 'Partner snapshot'}</span>
                <span style="display:inline-flex;gap:8px;align-items:center;">${hsBtnHtml}<button type="button" class="text-link" id="partner-insights-update-btn" style="font-size:0.7rem;padding:0;">Switch</button></span>
              </div>
              <div class="kpi-grid" style="margin-bottom:0;">
                <div class="kpi-box">
                  <span class="kpi-val">${pSolo.totalLoggedDays}</span>
                  <span class="kpi-label">${escapeHtml(pShortName)} days</span>
                </div>
                <div class="kpi-box">
                  <span class="kpi-val">${pSolo.bestStreak}d</span>
                  <span class="kpi-label">Best streak</span>
                </div>
                <div class="kpi-box">
                  <span class="kpi-val">${pm.overlapDays}d</span>
                  <span class="kpi-label">Together</span>
                </div>
              </div>
              <div class="partner-callout">${callout}</div>
            </div>
          `;
        }

        partnerSlot.style.display = 'block';
        const updBtn = document.getElementById('partner-insights-update-btn');
        if (updBtn) updBtn.onclick = () => { setPartnerTab('compare'); openModal('partner-modal'); };
        const hsBtn = document.getElementById('partner-insights-hs-btn');
        if (hsBtn) hsBtn.onclick = () => { setPartnerTab('streak'); openModal('partner-modal'); };
        if (kpiGridEl) kpiGridEl.style.display = 'none';
        if (yoySlot) { yoySlot.style.display = 'none'; yoySlot.innerHTML = ''; }
        const goalWrap = document.getElementById('goal-progress-wrap');
        if (isMedia && partnerViewMode === 'theirs' && goalWrap) {
          goalWrap.style.display = 'none';
          goalWrap.innerHTML = '';
        } else {
          renderGoalCard(topic, shelfItems);
        }
      } else {
        if (partnerSlot) { partnerSlot.style.display = 'none'; partnerSlot.innerHTML = ''; }
        if (kpiGridEl) kpiGridEl.style.display = 'grid';
        renderGoalCard(topic, shelfItems);
      }

      if (!partner) {
      if (isMedia) {
        const rated = shelfItems.filter(it => it.rating !== null);
        const avg = rated.length ? (rated.reduce((s, it) => s + it.rating, 0) / rated.length).toFixed(1) : '—';
        const fives = rated.filter(it => it.rating >= 5).length;
        const thirdVal = topic.mediaType === 'book' ? `${stats.bestStreak}d` : String(fives);
        const thirdLbl = topic.mediaType === 'book' ? 'Read streak' : 'Favorites';
        document.getElementById('kpi-grid').innerHTML = `
          <div class="kpi-box">
            <span class="kpi-val">${shelfItems.length}</span>
            <span class="kpi-label">${shelfItems.length === 1 ? meta.nounSingle : meta.nounPlural}</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-val">${avg === '—' ? '—' : `${avg}★`}</span>
            <span class="kpi-label">Avg rating</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-val">${thirdVal}</span>
            <span class="kpi-label">${thirdLbl}</span>
          </div>
        `;
      } else {
        document.getElementById('kpi-grid').innerHTML = `
          <div class="kpi-box">
            <span class="kpi-val">${stats.totalLoggedDays}</span>
            <span class="kpi-label">${stats.totalLoggedDays === 1 ? 'Day logged' : 'Days logged'}</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-val">${stats.currentStreak}d</span>
            <span class="kpi-label">Streak</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-val">${stats.bestStreak}d</span>
            <span class="kpi-label">Best streak</span>
          </div>
        `;
      }

      // Year-over-Year Comparison Pill (auto-appears when previous year also has logs)
      const yoySlot = document.getElementById('yoy-compare-slot');
      if (yoySlot) {
        const prevYr = state.currentYear - 1;
        const prevStats = computeStats(topic, prevYr);
        const prevShelf = isMedia ? collectShelfItems(topic, prevYr) : [];
        const hasPrev = isMedia ? prevShelf.length > 0 : prevStats.totalLoggedDays > 0;
        const hasCurr = isMedia ? shelfItems.length > 0 : stats.totalLoggedDays > 0;
        if (hasPrev && hasCurr) {
          let leftHtml = '';
          let deltaText = '';
          if (isMedia) {
            const diff = shelfItems.length - prevShelf.length;
            const prevRated = prevShelf.filter(it => it.rating !== null);
            const currRated = shelfItems.filter(it => it.rating !== null);
            const pAvg = prevRated.length ? (prevRated.reduce((s, it) => s + it.rating, 0) / prevRated.length).toFixed(1) : null;
            const cAvg = currRated.length ? (currRated.reduce((s, it) => s + it.rating, 0) / currRated.length).toFixed(1) : null;
            leftHtml = `<strong>${state.currentYear} vs ${prevYr}:</strong> ${shelfItems.length} vs ${prevShelf.length} ${meta.nounPlural.toLowerCase()}${cAvg && pAvg ? ` · ${cAvg}★ vs ${pAvg}★` : ''}`;
            deltaText = diff > 0 ? `+${diff}` : (diff < 0 ? `${diff}` : 'Same');
          } else if (isPositiveFirstScale(topic) && topic.options.length >= 2) {
            const topOpt = topic.options[0];
            const topLbl = topOpt.label.split(/[\/·]/)[0].trim();
            const cRate = Math.round(((stats.counts[topOpt.id] || 0) / Math.max(1, stats.totalLoggedDays)) * 100);
            const pRate = Math.round(((prevStats.counts[topOpt.id] || 0) / Math.max(1, prevStats.totalLoggedDays)) * 100);
            const diffPct = cRate - pRate;
            leftHtml = `<strong>${state.currentYear} vs ${prevYr}:</strong> ${cRate}% ${escapeHtml(topLbl)} (was ${pRate}%)`;
            deltaText = diffPct > 0 ? `+${diffPct}%` : (diffPct < 0 ? `${diffPct}%` : 'Even');
          } else {
            const diffDays = stats.totalLoggedDays - prevStats.totalLoggedDays;
            leftHtml = `<strong>${state.currentYear} vs ${prevYr}:</strong> ${pluralDays(stats.totalLoggedDays)} vs ${pluralDays(prevStats.totalLoggedDays)}`;
            deltaText = diffDays > 0 ? `+${diffDays}d` : (diffDays < 0 ? `${diffDays}d` : 'Same');
          }
          yoySlot.innerHTML = `<div class="yoy-compare-pill"><span>${leftHtml}</span><span class="yoy-delta">${deltaText}</span></div>`;
          yoySlot.style.display = 'block';
        } else {
          yoySlot.style.display = 'none';
          yoySlot.innerHTML = '';
        }
      }
      }

      const breakdown = document.getElementById('breakdown-list');
      breakdown.innerHTML = '';
      const showingPartnerBreakdown = Boolean(partner && !isMedia && partnerViewMode === 'theirs');
      const bOpts = showingPartnerBreakdown ? (partner.options || []) : topic.options;
      const bStats = showingPartnerBreakdown ? computePartnerSoloStats(partner, state.currentYear) : stats;
      breakdown.classList.toggle('compact-2col', bOpts.length > 5);
      const totalSelections = (showingPartnerBreakdown ? partner.multi : (topic.multi || isMedia))
        ? Object.values(bStats.counts).reduce((a, b) => a + b, 0)
        : bStats.totalLoggedDays;

      bOpts.forEach(opt => {
        const count = bStats.counts[opt.id] || 0;
        const share = totalSelections > 0 ? Math.round((count / totalSelections) * 100) : 0;
        const optCol = showingPartnerBreakdown ? opt.color : getOptionColor(topic, opt);
        const row = document.createElement('div');
        row.className = 'breakdown-row';
        row.title = `${opt.label}: ${count} (${share}%)`;
        row.innerHTML = `
          <div class="breakdown-top">
            <span class="breakdown-name">
              <span class="legend-swatch" style="background:${optCol}"></span>
              <span>${escapeHtml(opt.label)}</span>
            </span>
            <span class="breakdown-num"><strong>${count}</strong> · ${share}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${share}%; background:${optCol};"></div></div>
        `;
        breakdown.appendChild(row);
      });

      const monthlyBars = document.getElementById('monthly-bars');
      monthlyBars.innerHTML = '';
      let maxMonthCount = 0, maxMonthIdx = -1;
      bStats.monthlyCounts.forEach((c, i) => { if (c > maxMonthCount) { maxMonthCount = c; maxMonthIdx = i; } });
      document.getElementById('best-month-label').textContent =
        maxMonthCount > 0 ? `Top: ${MONTHS_ABBR[maxMonthIdx]} (${maxMonthCount})` : 'No logs yet';

      const maxScale = Math.max(maxMonthCount, 1);
      bStats.monthlyCounts.forEach((c, m) => {
        const hPct = c > 0 ? Math.max(12, Math.round((c / maxScale) * 100)) : 0;
        const col = document.createElement('div');
        col.className = 'm-col';
        col.title = `${FULL_MONTHS[m]}: ${pluralDays(c)} logged`;
        col.innerHTML = `<div class="m-bar-wrap"><div class="m-bar" style="height:${hPct}%;"></div></div><span class="m-lbl">${MONTHS_SHORT[m]}</span>`;
        monthlyBars.appendChild(col);
      });
    } else {
      overviewPane.style.display = 'none';
      patternsPane.style.display = 'block';
      renderPatternsPane(topic, stats);
    }
  }

  function getMonthlyRecapCandidate(topic, stats) {
    const year = state.currentYear;
    const now = new Date();
    let targetMonth = -1;
    if (year === now.getFullYear()) {
      // During the first 10 days of a new month, highlight the just-completed previous month
      if (now.getDate() <= 10 && now.getMonth() > 0 && stats.monthlyCounts[now.getMonth() - 1] >= 8) {
        targetMonth = now.getMonth() - 1;
      }
    } else {
      // When viewing another year (e.g. a filled 2027 year), surface its latest completed month with >= 10 logs
      for (let m = 11; m >= 0; m--) {
        if (stats.monthlyCounts[m] >= 10) { targetMonth = m; break; }
      }
    }
    if (targetMonth < 0) return null;
    const key = `${topic.id}|${year}-${String(targetMonth + 1).padStart(2, '0')}`;
    if (state.prefs.dismissedRecapKey === key) return null;
    return { year, monthIndex: targetMonth, count: stats.monthlyCounts[targetMonth], key };
  }

  document.getElementById('monthly-drop-open').onclick = () => {
    const dropBanner = document.getElementById('monthly-drop-banner');
    const mIdx = Number(dropBanner.dataset.recapMonth || 0);
    openPosterStudio({ scope: 'month', monthIndex: mIdx });
  };
  document.getElementById('monthly-drop-dismiss').onclick = () => {
    const dropBanner = document.getElementById('monthly-drop-banner');
    if (dropBanner.dataset.recapKey) {
      state.prefs.dismissedRecapKey = dropBanner.dataset.recapKey;
      saveState();
    }
    dropBanner.classList.remove('show');
  };

  function findFlashbackMemory() {
    const now = new Date();
    const todayMmDd = formatDateKey(now.getMonth(), now.getDate());
    const lastMonthDt = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    const lastMonthMmDd = formatDateKey(lastMonthDt.getMonth(), lastMonthDt.getDate());
    const candidates = [];

    state.topics.forEach(t => {
      const byYear = state.entries[t.id] || {};
      Object.entries(byYear).forEach(([yStr, byDay]) => {
        const yNum = Number(yStr);
        if (!Number.isFinite(yNum)) return;
        Object.entries(byDay || {}).forEach(([dk, e]) => {
          const hasNote = Boolean(e.note && e.note.trim());
          const hasTitle = Boolean(e.highlight && e.highlight.trim());
          const pKey = photoKey(t.id, yNum, dk);
          const hasPhoto = PhotoVault.keys.has(pKey) || Boolean(e.coverUrl);
          if (!hasNote && !hasTitle && !hasPhoto) return;

          const { monthIndex, day } = parseDateKey(dk);
          let priority = 0;
          let kicker = '';
          if (dk === todayMmDd && yNum < now.getFullYear()) {
            const diffY = now.getFullYear() - yNum;
            priority = 100 + (hasNote ? 10 : 0) + (hasPhoto ? 10 : 0);
            kicker = `✦ On This Day · ${diffY} ${diffY === 1 ? 'Year' : 'Years'} Ago`;
          } else if (dk === lastMonthMmDd && yNum === lastMonthDt.getFullYear()) {
            priority = 80 + (hasNote ? 10 : 0) + (hasPhoto ? 10 : 0);
            kicker = '✦ 1 Month Ago Today';
          } else {
            // Standout rich flashback memory from the active year (prefers entries with both note + title/photo)
            const entryDt = new Date(yNum, monthIndex, day);
            const daysDiff = Math.abs(Math.round((now - entryDt) / 86400000));
            if (daysDiff >= 14) {
              priority = 30 + (hasNote ? 18 : 0) + (hasTitle ? 12 : 0) + (hasPhoto ? 15 : 0);
              kicker = `✦ Time Capsule · ${MONTHS_ABBR[monthIndex]} ${day}, ${yNum}`;
            }
          }
          if (priority > 0) {
            candidates.push({ priority, kicker, topic: t, year: yNum, dk, monthIndex, day, entry: e, pKey, hasPhoto });
          }
        });
      });
    });

    if (!candidates.length) return null;
    candidates.sort((a, b) => b.priority - a.priority || b.dk.localeCompare(a.dk));
    // Deterministic daily pick among top rich flashbacks so it feels fresh each day
    const topPool = candidates.slice(0, Math.min(5, candidates.length));
    return topPool[(now.getDate() + now.getMonth()) % topPool.length];
  }

  function buildFlashbackCardElement(fb) {
    if (!fb) return null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'flashback-card';
    const opt = (fb.entry.colors || []).length ? fb.topic.options.find(o => o.id === fb.entry.colors[0]) : null;
    const col = opt ? getOptionColor(fb.topic, opt) : 'var(--accent)';
    const title = (fb.entry.highlight && fb.entry.highlight.trim())
      ? fb.entry.highlight.trim()
      : (opt ? opt.label : fb.topic.name);
    const sub = (fb.entry.note && fb.entry.note.trim())
      ? fb.entry.note.trim()
      : `${fb.topic.name}${fb.entry.creator ? ` · ${fb.entry.creator}` : ''}`;

    btn.innerHTML = `
      <div class="flashback-swatch" style="background:${col};color:${contrastTextColor(col)};">✦</div>
      <div class="flashback-body">
        <div class="flashback-kicker">${escapeHtml(fb.kicker)}</div>
        <div class="flashback-title">${escapeHtml(title)}</div>
        <div class="flashback-sub">${escapeHtml(sub)}</div>
      </div>
    `;
    if (fb.hasPhoto) {
      const pPromise = PhotoVault.keys.has(fb.pKey) ? PhotoVault.get(fb.pKey) : Promise.resolve(fb.entry.coverUrl || '');
      pPromise.then(src => {
        if (!src || !btn.isConnected) return;
        const sw = btn.querySelector('.flashback-swatch');
        if (!sw) return;
        const img = document.createElement('img');
        img.className = 'flashback-thumb';
        img.src = src;
        img.alt = '';
        sw.replaceWith(img);
      });
    }
    btn.onclick = () => {
      closeModal('memories-modal');
      if (state.activeTopicId !== fb.topic.id || state.currentYear !== fb.year) {
        state.activeTopicId = fb.topic.id;
        state.currentYear = fb.year;
        saveState();
        render();
      }
      openDayModal(fb.year, fb.monthIndex, fb.day);
    };
    return btn;
  }

  // =========================================================
  // MILESTONE CELEBRATIONS (Streaks & Media Achievements)
  // =========================================================
  function collectCurrentMilestoneList(topic) {
    const stats = computeStats(topic, state.currentYear);
    const hit = [];
    const streak = Math.max(stats.currentStreak, stats.bestStreak);
    [7, 30, 100].forEach(n => {
      if (streak >= n) hit.push({
        key: `${topic.id}|streak_${n}`,
        icon: n >= 30 ? '🔥' : '✦',
        title: `${n}-Day Streak!`,
        desc: `You've logged ${n} days in a row in ${topic.name}. Your ${state.currentYear} mosaic is coming alive!`
      });
    });
    [10, 50, 100, 365].forEach(n => {
      if (stats.totalLoggedDays >= n) hit.push({
        key: `${topic.id}|${state.currentYear}|days_${n}`,
        icon: n >= 100 ? '🏆' : '★',
        title: n === 365 ? 'Full Year Completed!' : `${n} Days Logged!`,
        desc: `You just reached ${n} logged days in ${topic.name} for ${state.currentYear}.`
      });
    });
    if (isMediaTopic(topic)) {
      const meta = MEDIA_META[topic.mediaType] || MEDIA_META.movie;
      const shelfCount = collectShelfItems(topic, state.currentYear).length;
      [5, 10, 25].forEach(n => {
        if (shelfCount >= n) hit.push({
          key: `${topic.id}|${state.currentYear}|media_${n}`,
          icon: '★',
          title: `${n} ${meta.nounPlural} Logged!`,
          desc: `Your ${state.currentYear} ${topic.name} Shelf just hit ${n} ${meta.nounPlural.toLowerCase()} — check out your Cover Collage poster!`
        });
      });
    }
    return hit;
  }

  function seedAchievedMilestones() {
    const seen = new Set(state.prefs.celebratedMilestones || []);
    let changed = false;
    state.topics.forEach(t => {
      collectCurrentMilestoneList(t).forEach(m => {
        if (!seen.has(m.key)) { seen.add(m.key); changed = true; }
      });
    });
    if (changed) {
      state.prefs.celebratedMilestones = Array.from(seen);
      saveState();
    }
  }

  function checkAndCelebrateMilestone(topic) {
    const seen = new Set(state.prefs.celebratedMilestones || []);
    const earned = collectCurrentMilestoneList(topic).filter(m => !seen.has(m.key));
    if (!earned.length) return;
    earned.forEach(m => seen.add(m.key));
    state.prefs.celebratedMilestones = Array.from(seen);
    saveState();
    const top = earned[earned.length - 1];
    document.getElementById('milestone-icon').textContent = top.icon;
    document.getElementById('milestone-title').textContent = top.title;
    document.getElementById('milestone-desc').textContent = top.desc;
    hapticTap(18);
    openModal('milestone-modal');
  }

  document.getElementById('milestone-share-btn').onclick = () => {
    closeModal('milestone-modal');
    openPosterStudio();
  };

  function renderPatternsPane(topic, stats) {
    const list = document.getElementById('patterns-list');
    list.innerHTML = '';

    const fb = findFlashbackMemory();
    const fbEl = buildFlashbackCardElement(fb);
    if (fbEl) list.appendChild(fbEl);

    const patterns = computeSmartPatterns(topic, state.currentYear);

    if (patterns.correlations.length > 0) {
      patterns.correlations.forEach(c => {
        const badgeText = c.lift > 5
          ? `+${c.lift}% higher`
          : (c.lift < -5 ? `${c.lift}% lower` : `${c.withRate}% match`);
        const card = document.createElement('div');
        card.className = 'pattern-card';
        card.innerHTML = `
          <div class="pattern-card-head">
            <span class="pattern-tag">Habit Impact</span>
            <span class="pattern-lift">${badgeText}</span>
          </div>
          Days with <span class="inline-dot" style="background:${c.driverColor}"></span><strong>${escapeHtml(c.driverLabel)}</strong>
          hit <strong>${escapeHtml(c.positiveLabel)}</strong> <strong>${c.withRate}%</strong> of the time.
          <div class="pattern-sub">${c.withPos} of ${c.withTotal} days vs ${c.baseRate}% without (${c.withoutPos} of ${c.withoutTotal}).</div>
        `;
        list.appendChild(card);
      });
    } else {
      const targetDays = 7;
      const loggedShared = Math.min(patterns.bestOverlapCount, targetDays);
      const pctBar = Math.round((loggedShared / targetDays) * 100);
      const remaining = Math.max(0, targetDays - loggedShared);
      const pairText = patterns.bestPairNames
        ? `${escapeHtml(patterns.bestPairNames[0])} and ${escapeHtml(patterns.bestPairNames[1])}`
        : 'two topics';

      const progCard = document.createElement('div');
      progCard.className = 'pattern-card';
      progCard.innerHTML = `
        <div class="pattern-card-head">
          <span class="pattern-tag">Unlocking Patterns</span>
          <span class="pattern-lift">${loggedShared} / ${targetDays} days</span>
        </div>
        <div class="pattern-progress-track"><div class="pattern-progress-fill" style="width:${pctBar}%;"></div></div>
        Log <strong>${remaining} more ${remaining === 1 ? 'day' : 'days'}</strong> across ${pairText} to unlock reliable habit insights.
        ${patterns.earlyTrend ? `
          <div class="pattern-sub">
            Early trend: <span class="inline-dot" style="background:${patterns.earlyTrend.driverColor}"></span><strong>${escapeHtml(patterns.earlyTrend.driverLabel)}</strong>
            paired with ${escapeHtml(patterns.earlyTrend.positiveLabel)} on ${patterns.earlyTrend.withPos} of ${patterns.earlyTrend.withTotal} days.
          </div>
        ` : ''}
      `;
      list.appendChild(progCard);
    }

    const wdMax = Math.max(...stats.weekdayCounts, 1);
    let bestWd = -1, bestWdVal = 0;
    stats.weekdayCounts.forEach((v, i) => { if (v > bestWdVal) { bestWdVal = v; bestWd = i; } });

    const wdCard = document.createElement('div');
    wdCard.className = 'pattern-card';
    wdCard.innerHTML = `
      <div class="pattern-card-head">
        <span class="pattern-tag">Weekday Rhythm</span>
        <span style="font-size:0.7rem;color:var(--muted);">${bestWdVal > 0 ? `Peak: ${WEEKDAYS[bestWd]}` : 'No logs yet'}</span>
      </div>
      <div class="weekday-grid">
        ${getWeekdayOrder().map(i => {
          const v = stats.weekdayCounts[i] || 0;
          const h = v > 0 ? Math.max(14, Math.round((v / wdMax) * 100)) : 0;
          return `<div class="wd-col" title="${WEEKDAYS[i]}: ${pluralDays(v)}"><div class="wd-bar-wrap"><div class="wd-bar" style="height:${h}%;"></div></div><span class="wd-lbl">${WEEKDAYS_1[i]}</span></div>`;
        }).join('')}
      </div>
    `;
    list.appendChild(wdCard);

    const vaultCard = document.createElement('div');
    vaultCard.className = 'pattern-card';
    vaultCard.innerHTML = `
      <div class="pattern-card-head">
        <span class="pattern-tag">Vault &amp; Soundtrack</span>
        <button type="button" class="text-link" id="open-soundtrack-shortcut" style="font-size:0.7rem;padding:0;">♫ ${patterns.songCount}/12 Songs</button>
      </div>
      <strong>${patterns.photoCount}</strong> ${patterns.photoCount === 1 ? 'cover / photo' : 'covers & photos'} and
      <strong>${patterns.noteCount}</strong> ${patterns.noteCount === 1 ? 'title / note' : 'titles & notes'} saved in ${state.currentYear}.
    `;
    vaultCard.querySelector('#open-soundtrack-shortcut').onclick = () => openMemoriesWithFilter('soundtrack');
    list.appendChild(vaultCard);
  }

  document.getElementById('tab-overview').onclick = () => { insightsTab = 'overview'; render(); };
  document.getElementById('tab-patterns').onclick = () => { insightsTab = 'patterns'; render(); };

  // =========================================================
  // DAY LOG MODAL + COVER ART PICKER + PHOTO OF THE DAY
  // =========================================================
  let modalTempColors = [];
  let modalPhotoDataUrl = null;
  let modalCoverUrl = '';
  let modalPhotoDirty = false;

  function handleCellTap(monthIndex, day, dateKey) {
    const topic = getActiveTopic();
    if (quickPaintOptionId) {
      const targetYear = state.currentYear;
      const entry = getEntry(topic.id, targetYear, dateKey);
      const prevEntry = JSON.parse(JSON.stringify(entry));
      let colors = [...(entry.colors || [])];
      const wasRemoving = colors.includes(quickPaintOptionId);
      if (wasRemoving) colors = colors.filter(c => c !== quickPaintOptionId);
      else colors = topic.multi ? [...colors, quickPaintOptionId] : [quickPaintOptionId];
      setEntry(topic.id, targetYear, dateKey, {
        colors, note: entry.note || '', highlight: entry.highlight || '', creator: entry.creator || '', releaseDate: entry.releaseDate || '', grade: entry.grade || '', coverUrl: entry.coverUrl || '', extras: entry.extras || []
      });
      hapticTap(10);
      lastPoppedKey = dateKey;
      const paintedOpt = topic.options.find(o => o.id === quickPaintOptionId);
      lastPoppedColor = paintedOpt ? getOptionColor(topic, paintedOpt) : '';
      render();
      const shortLbl = paintedOpt ? paintedOpt.label.split(/[\/·]/)[0].trim() : '';
      const actionMsg = wasRemoving
        ? `Removed ${shortLbl} on ${MONTHS_ABBR[monthIndex]} ${day}`
        : `Painted ${MONTHS_ABBR[monthIndex]} ${day}${shortLbl ? ` · ${shortLbl}` : ''}`;
      showToast(actionMsg, () => {
        setEntry(topic.id, targetYear, dateKey, prevEntry);
        hapticTap(8);
        render();
        showToast('Quick-Paint undone');
      });
      if (!wasRemoving) checkAndCelebrateMilestone(topic);
      return;
    }
    openDayModal(state.currentYear, monthIndex, day);
  }

  let modalHueletScore = null; // 1..5 or null

  function findOptionIdForScore(topic, score) {
    if (!topic || !Array.isArray(topic.options) || !score) return null;
    const exact = topic.options.find(o => getOptionRating(topic, o.id) === score);
    if (exact) return exact.id;
    if (topic.options.length === 5) {
      return topic.options[5 - score] ? topic.options[5 - score].id : null;
    }
    return null;
  }

  function usesHueletScorePicker(topic) {
    return isMediaTopic(topic) && !topic.multi && Array.isArray(topic.options) && topic.options.length === 5;
  }

  function renderHueletScorePicker(topic) {
    const picker = document.getElementById('huelet-score-picker');
    const readout = document.getElementById('huelet-score-readout');
    if (!picker) return;
    picker.innerHTML = '';
    for (let n = 1; n <= 5; n++) {
      const col = getHueletScoreColor(n);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'huelet-score-btn'
        + (modalHueletScore === n ? ' selected' : '')
        + (modalHueletScore !== null && n < modalHueletScore ? ' in-range' : '');
      btn.style.background = col;
      btn.style.color = contrastTextColor(col);
      btn.textContent = String(n);
      btn.setAttribute('aria-label', `Huelet Score ${n} of 5 (${HUELET_SCORE_LABELS[n]})`);
      btn.setAttribute('aria-pressed', String(modalHueletScore === n));
      btn.onclick = () => {
        const nextScore = modalHueletScore === n ? null : n;
        modalHueletScore = nextScore;
        if (topic && !topic.multi) {
          if (nextScore !== null) {
            const matchOptId = findOptionIdForScore(topic, nextScore);
            if (matchOptId) modalTempColors = [matchOptId];
          } else {
            modalTempColors = [];
          }
          if (!usesHueletScorePicker(topic)) renderDayModalOptions(topic);
        }
        renderHueletScorePicker(topic);
        hapticTap(10);
      };
      picker.appendChild(btn);
    }
    if (readout) {
      if (modalHueletScore) {
        const col = getHueletScoreColor(modalHueletScore);
        const matchId = findOptionIdForScore(topic, modalHueletScore);
        const matchOpt = matchId && topic ? topic.options.find(o => o.id === matchId) : null;
        const niceLabel = matchOpt && matchOpt.label.includes('·')
          ? matchOpt.label.split('·').pop().trim()
          : HUELET_SCORE_LABELS[modalHueletScore];
        readout.textContent = `${modalHueletScore}/5 · ${niceLabel}`;
        readout.style.color = col;
      } else {
        readout.textContent = state.prefs.colorblind ? 'Colorblind ramp · Tap 1–5' : 'Tap 1–5';
        readout.style.color = 'var(--muted)';
      }
    }
  }

  function updateDayReviewCounter() {
    const topic = getActiveTopic();
    const counter = document.getElementById('day-review-counter');
    if (!counter) return;
    if (!isMediaTopic(topic) || (isProgressMediaTopic(topic) && modalSlotStatus === 'reading')) {
      counter.style.display = 'none';
      return;
    }
    const len = (document.getElementById('day-note').value || '').trim().length;
    counter.style.display = 'inline';
    if (len > 240) {
      counter.textContent = `${len} chars · Trim in Share Card`;
      counter.classList.add('over');
    } else {
      counter.textContent = `${len} / 240 · Share Card`;
      counter.classList.remove('over');
    }
  }

  let modalDaySlots = [];
  let modalActiveSlotIdx = 0;
  let modalDeletedExtraIds = [];
  let modalSlotStatus = 'finished'; // 'reading' | 'finished' (used on Books & Video Games)

  function renderDayProgressUI(topic) {
    const wrap = document.getElementById('day-progress-wrap');
    const scoreBlock = document.getElementById('huelet-score-block');
    const readingBtn = document.getElementById('day-status-reading');
    const finishedBtn = document.getElementById('day-status-finished');
    const hintEl = document.getElementById('day-progress-hint');
    const quickEl = document.getElementById('day-progress-quick');
    const noteLabelEl = document.getElementById('day-note-label');
    const shareRevBtn = document.getElementById('day-share-review-btn');
    if (!wrap) return;

    const isProgress = isProgressMediaTopic(topic);
    const useHueletPicker = usesHueletScorePicker(topic);
    if (!isProgress) {
      wrap.style.display = 'none';
      if (hintEl) hintEl.style.display = 'none';
      if (quickEl) { quickEl.style.display = 'none'; quickEl.innerHTML = ''; }
      if (scoreBlock) scoreBlock.style.display = useHueletPicker ? 'block' : 'none';
      return;
    }

    const copy = getProgressCopy(topic);
    const meta = MEDIA_META[topic.mediaType] || MEDIA_META.book;
    const isReading = modalSlotStatus === 'reading';

    wrap.style.display = 'block';
    readingBtn.textContent = copy.shortStatus;
    readingBtn.classList.toggle('active', isReading);
    finishedBtn.classList.toggle('active', !isReading);
    readingBtn.setAttribute('aria-selected', String(isReading));
    finishedBtn.setAttribute('aria-selected', String(!isReading));

    if (scoreBlock) {
      scoreBlock.style.display = (!isReading && useHueletPicker) ? 'block' : 'none';
    }
    if (hintEl) {
      hintEl.textContent = copy.hint;
      hintEl.style.display = isReading ? 'block' : 'none';
    }
    if (noteLabelEl) {
      noteLabelEl.textContent = isReading ? copy.noteLabel : meta.noteLabel;
    }
    const noteInputEl = document.getElementById('day-note');
    if (noteInputEl) {
      noteInputEl.placeholder = isReading ? copy.notePlaceholder : (meta.notePlaceholder || 'Add a quick memory or note...');
    }
    if (shareRevBtn) {
      shareRevBtn.style.display = isReading ? 'none' : 'inline-flex';
    }
    updateDayReviewCounter();

    // 1-Tap Quick-Fill chips for active Currently Reading / Playing runs when logging a blank slot
    if (quickEl) {
      const curTitle = (document.getElementById('day-highlight').value || '').trim();
      const activeRuns = collectActiveProgressRuns(topic);
      const otherSlotTitles = new Set(
        modalDaySlots
          .filter((_, idx) => idx !== modalActiveSlotIdx)
          .map(s => (s.title || '').trim().toLowerCase())
          .filter(Boolean)
      );
      const availRuns = activeRuns.filter(r => !otherSlotTitles.has(r.normTitle));
      if (!curTitle && availRuns.length) {
        const quickLabel = isReading ? copy.shortStatus : 'Finish';
        quickEl.innerHTML = `<span class="day-progress-quick-lbl">${escapeHtml(quickLabel)}:</span>`;
        availRuns.forEach(run => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'day-progress-quick-chip';
          chip.textContent = `+ ${run.title}`;
          chip.title = isReading
            ? `Log ${copy.shortStatus.toLowerCase()} session for ${run.title}`
            : `Finish and rate ${run.title}`;
          chip.onclick = async () => {
            if (modalSlotStatus === 'reading') {
              modalHueletScore = null;
              modalTempColors = [];
            }
            document.getElementById('day-highlight').value = run.title;
            if (run.creator) document.getElementById('day-creator').value = run.creator;
            if (run.releaseDate) document.getElementById('day-release-date').value = run.releaseDate;
            const cData = (run.photoKey && PhotoVault.keys.has(run.photoKey)) ? await PhotoVault.get(run.photoKey) : null;
            if (cData) {
              modalPhotoDataUrl = cData;
              modalCoverUrl = run.coverUrl || '';
              modalPhotoDirty = true;
            } else if (run.coverUrl) {
              modalPhotoDataUrl = null;
              modalCoverUrl = run.coverUrl;
              modalPhotoDirty = true;
            }
            updateDayPhotoUI(meta.portrait);
            if (modalDaySlots[modalActiveSlotIdx]) {
              modalDaySlots[modalActiveSlotIdx].title = run.title;
              modalDaySlots[modalActiveSlotIdx].status = modalSlotStatus;
            }
            renderDayProgressUI(topic);
            renderDayItemsBar(topic);
            hapticTap(8);
          };
          quickEl.appendChild(chip);
        });
        quickEl.style.display = 'flex';
      } else {
        quickEl.style.display = 'none';
        quickEl.innerHTML = '';
      }
    }
  }

  document.getElementById('day-status-reading').onclick = () => {
    const topic = getActiveTopic();
    if (!isProgressMediaTopic(topic)) return;
    modalSlotStatus = 'reading';
    modalHueletScore = null;
    modalTempColors = [];
    if (modalDaySlots[modalActiveSlotIdx]) {
      modalDaySlots[modalActiveSlotIdx].status = 'reading';
      modalDaySlots[modalActiveSlotIdx].score = null;
      modalDaySlots[modalActiveSlotIdx].colors = [];
    }
    renderHueletScorePicker(topic);
    renderDayProgressUI(topic);
    hapticTap(6);
  };

  document.getElementById('day-status-finished').onclick = () => {
    const topic = getActiveTopic();
    if (!isProgressMediaTopic(topic)) return;
    modalSlotStatus = 'finished';
    if (modalDaySlots[modalActiveSlotIdx]) {
      modalDaySlots[modalActiveSlotIdx].status = 'finished';
    }
    renderHueletScorePicker(topic);
    renderDayProgressUI(topic);
    hapticTap(6);
  };

  function stashActiveDaySlot() {
    if (!modalDaySlots.length || modalActiveSlotIdx < 0 || modalActiveSlotIdx >= modalDaySlots.length) return;
    const slot = modalDaySlots[modalActiveSlotIdx];
    slot.status = modalSlotStatus;
    slot.colors = [...modalTempColors];
    slot.score = modalHueletScore;
    slot.title = document.getElementById('day-highlight').value;
    slot.creator = document.getElementById('day-creator').value;
    slot.releaseDate = document.getElementById('day-release-date').value;
    slot.note = document.getElementById('day-note').value;
    slot.coverUrl = modalCoverUrl;
    slot.photoDataUrl = modalPhotoDataUrl;
    slot.photoDirty = modalPhotoDirty;
  }

  function renderDayItemsBar(topic) {
    const bar = document.getElementById('day-items-bar');
    const tabsEl = document.getElementById('day-items-tabs');
    const addBtn = document.getElementById('day-add-another-btn');
    if (!bar || !tabsEl || !addBtn) return;
    if (!isMediaTopic(topic)) {
      bar.style.display = 'none';
      return;
    }
    const meta = MEDIA_META[topic.mediaType] || MEDIA_META.movie;
    bar.style.display = 'flex';
    tabsEl.innerHTML = '';
    if (modalDaySlots.length > 1) {
      modalDaySlots.forEach((slot, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'day-item-tab' + (idx === modalActiveSlotIdx ? ' active' : '');
        const label = (slot.title || '').trim() || `${meta.nounSingle} #${idx + 1}`;
        btn.innerHTML = `<span class="day-item-tab-label">${idx + 1}. ${escapeHtml(label)}</span><span class="day-item-tab-del" title="Remove this ${escapeHtml(meta.nounSingle.toLowerCase())}">×</span>`;
        btn.onclick = async () => {
          if (idx === modalActiveSlotIdx) return;
          stashActiveDaySlot();
          modalActiveSlotIdx = idx;
          await loadActiveDaySlot(topic);
        };
        btn.querySelector('.day-item-tab-del').onclick = async (e) => {
          e.stopPropagation();
          stashActiveDaySlot();
          const removed = modalDaySlots.splice(idx, 1)[0];
          if (removed && removed.id) modalDeletedExtraIds.push(removed.id);
          modalActiveSlotIdx = Math.max(0, Math.min(modalActiveSlotIdx, modalDaySlots.length - 1));
          await loadActiveDaySlot(topic);
          hapticTap(8);
        };
        tabsEl.appendChild(btn);
      });
      addBtn.textContent = '+ Add';
    } else {
      addBtn.textContent = `+ Log Another ${meta.nounSingle}`;
    }
    addBtn.style.display = modalDaySlots.length >= 6 ? 'none' : 'inline-flex';
  }

  async function loadActiveDaySlot(topic) {
    if (!selectedDate || !modalDaySlots.length) return;
    const slot = modalDaySlots[modalActiveSlotIdx];
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const useHueletPicker = usesHueletScorePicker(topic);
    const { year, monthIndex, day } = selectedDate;
    const dateKey = formatDateKey(monthIndex, day);

    cancelDayCoverSearch();
    document.getElementById('cover-picker-tray').classList.remove('open');

    modalSlotStatus = slot.status === 'reading' ? 'reading' : 'finished';
    modalTempColors = [...(slot.colors || [])];
    modalHueletScore = slot.score || null;
    document.getElementById('day-highlight').value = slot.title || '';
    document.getElementById('day-creator').value = slot.creator || '';
    document.getElementById('day-release-date').value = slot.releaseDate || '';
    document.getElementById('day-note').value = slot.note || '';

    if (useHueletPicker) renderHueletScorePicker(topic);
    else renderDayModalOptions(topic);
    renderDayProgressUI(topic);
    updateDayReviewCounter();
    renderDayItemsBar(topic);

    modalPhotoDataUrl = slot.photoDataUrl || null;
    modalCoverUrl = slot.coverUrl || '';
    modalPhotoDirty = Boolean(slot.photoDirty);
    updateDayPhotoUI(meta.portrait);

    if (!slot.photoLoaded && !slot.photoDirty) {
      slot.photoLoaded = true;
      const pKey = slot.id ? extraPhotoKey(topic.id, year, dateKey, slot.id) : photoKey(topic.id, year, dateKey);
      if (PhotoVault.keys.has(pKey)) {
        const dataUrl = await PhotoVault.get(pKey);
        slot.photoDataUrl = dataUrl;
        if (selectedDate && selectedDate.year === year && formatDateKey(selectedDate.monthIndex, selectedDate.day) === dateKey && modalDaySlots[modalActiveSlotIdx] === slot) {
          modalPhotoDataUrl = dataUrl;
          updateDayPhotoUI(meta.portrait);
        }
      }
    }
  }

  document.getElementById('day-add-another-btn').onclick = async () => {
    const topic = getActiveTopic();
    if (!isMediaTopic(topic) || modalDaySlots.length >= 6) return;
    stashActiveDaySlot();
    modalDaySlots.push({
      id: 'ex_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      status: isProgressMediaTopic(topic) ? 'reading' : 'finished',
      title: '', creator: '', releaseDate: '', score: null, colors: [], note: '',
      coverUrl: '', photoDataUrl: null, photoDirty: false, photoLoaded: true
    });
    modalActiveSlotIdx = modalDaySlots.length - 1;
    await loadActiveDaySlot(topic);
    document.getElementById('day-highlight').focus();
    hapticTap(8);
  };

  function renderPartnerDayPeek(topic, year, dateKey) {
    const peekEl = document.getElementById('partner-day-peek');
    if (!peekEl) return;
    const partner = getActivePartner(topic);
    if (!partner || partner.year !== year) {
      peekEl.style.display = 'none';
      peekEl.innerHTML = '';
      return;
    }
    const pDet = getPartnerDayDetails(partner, dateKey, getActiveTheme());
    if (pDet && pDet.hasActivity) {
      const dotsHtml = pDet.opts.length
        ? pDet.opts.slice(0, 5).map(o => `<span class="partner-day-peek-dot" style="background:${pDet.isReadingSoft ? getSoftReadingColor(o.color, getActiveTheme()) : o.color}"></span>`).join('')
        : `<span class="partner-day-peek-dot" style="background:${pDet.primaryColor || 'var(--accent)'}"></span>`;
      const labelsTxt = pDet.opts.length
        ? pDet.opts.map(o => o.label).join(' · ')
        : (partner.mediaType === 'game' ? 'Playing (In Progress)' : 'Reading (In Progress)');
      const softNote = pDet.isReadingSoft ? ` (${partner.mediaType === 'game' ? 'Playing' : 'Reading'})` : '';
      peekEl.innerHTML = `
        <span class="partner-day-peek-dots">${dotsHtml}</span>
        <div class="partner-day-peek-body">
          <span class="partner-day-peek-who">${escapeHtml(partner.name)}:</span>
          <span>${escapeHtml(labelsTxt)}${escapeHtml(softNote)}</span>
          ${pDet.title ? `<span class="partner-day-peek-title">★ ${escapeHtml(pDet.title)}</span>` : ''}
        </div>
      `;
    } else {
      peekEl.innerHTML = `
        <div class="partner-day-peek-body" style="color:var(--muted);">
          <span class="partner-day-peek-who">${escapeHtml(partner.name)}:</span>
          <span>Didn't log this day</span>
        </div>
      `;
    }
    peekEl.style.display = 'flex';
  }

  async function openDayModal(year, monthIndex, day, backlogPrefill = null, targetExtraId = null) {
    const topic = getActiveTopic();
    const isMedia = isMediaTopic(topic);
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    selectedDate = { year, monthIndex, day };
    pendingBacklogMoveId = backlogPrefill && backlogPrefill.backlogId ? backlogPrefill.backlogId : null;
    modalDeletedExtraIds = [];
    const dateKey = formatDateKey(monthIndex, day);
    const weekday = WEEKDAYS[new Date(year, monthIndex, day).getDay()];

    document.getElementById('day-modal-title').textContent = `${weekday}, ${MONTHS_ABBR[monthIndex]} ${day}, ${year}`;
    renderPartnerDayPeek(topic, year, dateKey);
    const useHueletPicker = usesHueletScorePicker(topic);
    const daySubEl = document.getElementById('day-modal-sub');
    const dayOptsEl = document.getElementById('day-options');
    const scoreBlockEl = document.getElementById('huelet-score-block');
    if (useHueletPicker) {
      daySubEl.style.display = 'none';
      dayOptsEl.style.display = 'none';
      scoreBlockEl.style.display = 'block';
    } else {
      daySubEl.style.display = 'block';
      dayOptsEl.style.display = 'flex';
      scoreBlockEl.style.display = 'none';
      daySubEl.textContent = topic.multi
        ? `${topic.name} · Tap to toggle dots for this day:`
        : `${topic.name} · Choose a rating / status for this day:`;
    }

    document.getElementById('day-highlight-label').textContent = meta.label;
    document.getElementById('day-highlight').placeholder = meta.placeholder;
    document.getElementById('day-note-label').textContent = meta.noteLabel;
    document.getElementById('day-note').placeholder = meta.notePlaceholder || 'Add a quick memory or note...';
    const creatorWrap = document.getElementById('day-creator-wrap');
    if (meta.creatorLabel) {
      creatorWrap.style.display = 'block';
      document.getElementById('day-creator-label').textContent = meta.creatorLabel;
      document.getElementById('day-creator').placeholder = meta.creatorPlaceholder;
    } else {
      creatorWrap.style.display = 'none';
    }

    const mediaMetaWrap = document.getElementById('day-media-meta-wrap');
    if (mediaMetaWrap) mediaMetaWrap.style.display = isMedia ? 'block' : 'none';
    const shareRevBtn = document.getElementById('day-share-review-btn');
    if (shareRevBtn) shareRevBtn.style.display = isMedia ? 'inline-flex' : 'none';

    document.getElementById('cover-picker-tray').classList.remove('open');
    document.getElementById('save-day-btn').textContent = dayModalReturnToCapsule ? 'Save & Back' : 'Done';

    const entry = getEntry(topic.id, year, dateKey);

    if (isMedia) {
      const optMap = {};
      topic.options.forEach(o => { optMap[o.id] = o; });
      const slot0Opt = getPrimaryOptId(topic, entry, optMap);
      const slot0Score = parseHueletScore(entry.grade, slot0Opt ? getOptionRating(topic, slot0Opt) : null);
      const slot0IsReading = isProgressMediaTopic(topic) && entry.status === 'reading';
      const slot0HasContent = Boolean((entry.highlight && entry.highlight.trim()) || slot0Opt || slot0Score || slot0IsReading || (entry.note && entry.note.trim()));
      const slot0Status = (isProgressMediaTopic(topic) && (!slot0HasContent || slot0IsReading)) ? 'reading' : 'finished';

      modalDaySlots = [{
        id: null,
        status: slot0Status,
        title: entry.highlight || '',
        creator: entry.creator || '',
        releaseDate: entry.releaseDate || '',
        score: slot0Score,
        colors: slot0Opt ? [slot0Opt] : [],
        note: entry.note || '',
        coverUrl: entry.coverUrl || '',
        photoDataUrl: null,
        photoDirty: false,
        photoLoaded: false
      }];

      if (Array.isArray(entry.extras)) {
        entry.extras.forEach(ex => {
          if (!ex) return;
          const exOpt = (ex.optId && optMap[ex.optId]) ? ex.optId : (ex.score ? findOptionIdForScore(topic, ex.score) : null);
          const exScore = parseHueletScore(ex.score ? `${ex.score}/5` : ex.grade, exOpt ? getOptionRating(topic, exOpt) : null);
          modalDaySlots.push({
            id: ex.id || ('ex_' + Date.now() + '_' + Math.floor(Math.random() * 999)),
            status: (isProgressMediaTopic(topic) && ex.status === 'reading') ? 'reading' : 'finished',
            title: ex.title || '',
            creator: ex.creator || '',
            releaseDate: ex.releaseDate || '',
            score: exScore,
            colors: exOpt ? [exOpt] : [],
            note: ex.note || '',
            coverUrl: ex.coverUrl || '',
            photoDataUrl: null,
            photoDirty: false,
            photoLoaded: false
          });
        });
      }

      if (backlogPrefill) {
        const preNorm = (backlogPrefill.title || '').trim().toLowerCase();
        const existingMatchIdx = (backlogPrefill.finishRun && preNorm)
          ? modalDaySlots.findIndex(s => (s.title || '').trim().toLowerCase() === preNorm)
          : -1;
        if (existingMatchIdx !== -1) {
          modalDaySlots[existingMatchIdx].status = 'finished';
          if (backlogPrefill.coverDataUrl && !modalDaySlots[existingMatchIdx].photoDataUrl) {
            modalDaySlots[existingMatchIdx].photoDataUrl = backlogPrefill.coverDataUrl;
            modalDaySlots[existingMatchIdx].photoDirty = true;
            modalDaySlots[existingMatchIdx].photoLoaded = true;
          }
          modalActiveSlotIdx = existingMatchIdx;
        } else if (slot0HasContent) {
          modalDaySlots.push({
            id: 'ex_' + Date.now() + '_' + Math.floor(Math.random() * 999),
            status: 'finished',
            title: backlogPrefill.title || '',
            creator: backlogPrefill.creator || '',
            releaseDate: backlogPrefill.releaseDate || '',
            score: null,
            colors: [],
            note: backlogPrefill.note || '',
            coverUrl: backlogPrefill.coverUrl || '',
            photoDataUrl: backlogPrefill.coverDataUrl || null,
            photoDirty: Boolean(backlogPrefill.coverDataUrl || backlogPrefill.coverUrl),
            photoLoaded: true
          });
          modalActiveSlotIdx = modalDaySlots.length - 1;
        } else {
          Object.assign(modalDaySlots[0], {
            status: 'finished',
            title: backlogPrefill.title || '',
            creator: backlogPrefill.creator || '',
            releaseDate: backlogPrefill.releaseDate || '',
            note: backlogPrefill.note || '',
            coverUrl: backlogPrefill.coverUrl || '',
            photoDataUrl: backlogPrefill.coverDataUrl || null,
            photoDirty: Boolean(backlogPrefill.coverDataUrl || backlogPrefill.coverUrl),
            photoLoaded: true
          });
          modalActiveSlotIdx = 0;
        }
      } else if (targetExtraId) {
        const foundIdx = modalDaySlots.findIndex(s => s.id === targetExtraId);
        modalActiveSlotIdx = foundIdx !== -1 ? foundIdx : 0;
      } else {
        modalActiveSlotIdx = 0;
      }

      openModal('day-modal');
      await loadActiveDaySlot(topic);
      return;
    }

    // Standard non-media topic (Mood, Daily Habits, etc.)
    modalDaySlots = [];
    modalActiveSlotIdx = 0;
    modalSlotStatus = 'finished';
    renderDayProgressUI(topic);
    renderDayItemsBar(topic);
    modalTempColors = [...(entry.colors || [])];
    modalHueletScore = null;
    document.getElementById('day-highlight').value = entry.highlight || '';
    document.getElementById('day-creator').value = entry.creator || '';
    document.getElementById('day-release-date').value = '';
    document.getElementById('day-note').value = entry.note || '';

    renderDayModalOptions(topic);
    updateDayReviewCounter();

    modalPhotoDataUrl = null;
    modalCoverUrl = entry.coverUrl || '';
    modalPhotoDirty = false;
    updateDayPhotoUI(meta.portrait);
    openModal('day-modal');

    const pKey = photoKey(topic.id, year, dateKey);
    if (PhotoVault.keys.has(pKey)) {
      const dataUrl = await PhotoVault.get(pKey);
      if (selectedDate && selectedDate.year === year && formatDateKey(selectedDate.monthIndex, selectedDate.day) === dateKey) {
        modalPhotoDataUrl = dataUrl;
        updateDayPhotoUI(meta.portrait);
      }
    }
  }

  function updateDayPhotoUI(isPortrait = false) {
    const emptyWrap = document.getElementById('day-photo-empty-actions');
    const prevWrap = document.getElementById('day-photo-preview-wrap');
    const thumb = document.getElementById('day-photo-thumb');
    const caption = document.getElementById('day-photo-caption');
    const activeSrc = modalPhotoDataUrl || modalCoverUrl;
    thumb.classList.toggle('poster-ratio', Boolean(isPortrait));

    if (activeSrc) {
      emptyWrap.style.display = 'none';
      prevWrap.style.display = 'flex';
      thumb.src = activeSrc;
      caption.textContent = modalPhotoDataUrl
        ? 'Cached locally (works offline) · Tap to zoom'
        : 'Cover linked · Tap to zoom';
    } else {
      emptyWrap.style.display = 'flex';
      prevWrap.style.display = 'none';
      thumb.removeAttribute('src');
    }
  }

  function renderDayModalOptions(topic) {
    const list = document.getElementById('day-options');
    list.innerHTML = '';
    topic.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSel = modalTempColors.includes(opt.id);
      btn.className = 'option-btn' + (isSel ? ' selected' : '');
      btn.innerHTML = `
        <span class="option-left">
          <span class="option-swatch" style="background:${getOptionColor(topic, opt)}"></span>
          <span>${escapeHtml(opt.label)}</span>
        </span>
        <span style="font-weight:800; color:var(--accent);">${isSel ? '✓' : ''}</span>
      `;
      btn.onclick = () => {
        if (topic.multi) modalTempColors = isSel ? modalTempColors.filter(c => c !== opt.id) : [...modalTempColors, opt.id];
        else modalTempColors = isSel ? [] : [opt.id];
        renderDayModalOptions(topic);
        if (isMediaTopic(topic)) {
          const r = modalTempColors.length ? getOptionRating(topic, modalTempColors[0]) : null;
          modalHueletScore = r || null;
          renderHueletScorePicker(topic);
        }
      };
      list.appendChild(btn);
    });
  }

  let daySearchTimer = null;
  let daySearchAbort = null;
  let daySearchSeq = 0;

  function cancelDayCoverSearch() {
    clearTimeout(daySearchTimer);
    if (daySearchAbort) { daySearchAbort.abort(); daySearchAbort = null; }
  }

  async function runDayCoverSearch(isAuto = false) {
    const topic = getActiveTopic();
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const query = document.getElementById('day-highlight').value.trim();
    const creator = meta.creatorLabel ? document.getElementById('day-creator').value.trim() : '';
    const tray = document.getElementById('cover-picker-tray');
    const status = document.getElementById('cover-picker-status');
    const row = document.getElementById('cover-results-row');

    if (!query && !creator) {
      if (!isAuto) {
        showToast('Type a title (and optional artist/author) first');
        document.getElementById('day-highlight').focus();
      } else {
        tray.classList.remove('open');
      }
      return;
    }

    // Bonus: If user pasted a Spotify or Apple Music link into the Title/Song box, auto-fill immediately!
    if (isSafeExternalUrl(query) && (query.includes('spotify.com') || query.includes('apple.com'))) {
      if (navigator.onLine === false) return;
      showToast('Looking up track link...');
      const info = await autoFillSongFromUrl(query);
      if (info) {
        if (info.title) document.getElementById('day-highlight').value = info.title;
        if (info.artist) document.getElementById('day-creator').value = info.artist;
        if (info.cover) {
          const cached = await tryCacheRemoteCover(info.cover);
          modalPhotoDataUrl = cached.dataUrl;
          modalCoverUrl = cached.coverUrl;
          modalPhotoDirty = true;
          updateDayPhotoUI(false);
        }
        tray.classList.remove('open');
        showToast('Song & cover auto-filled!');
        return;
      }
      if (isAuto) return;
    }

    if (isAuto && (navigator.onLine === false || isSafeExternalUrl(query))) return;

    cancelDayCoverSearch();
    const seq = ++daySearchSeq;
    daySearchAbort = new AbortController();

    tray.classList.add('open');
    const labelStr = [query, creator].filter(Boolean).join(' · ');
    status.textContent = isAuto ? `Suggestions for "${labelStr}"...` : `Searching for "${labelStr}"...`;
    if (!isAuto) row.innerHTML = '';

    const results = await searchMediaCovers(query, topic.mediaType || 'music', creator, daySearchAbort.signal);
    if (seq !== daySearchSeq) return;

    row.innerHTML = '';
    if (!results.length) {
      if (isAuto) {
        tray.classList.remove('open');
      } else {
        status.textContent = 'No matches found (try adding an artist or author, or upload a photo below).';
      }
      return;
    }

    status.textContent = `Tap to select (${results.length} matches):`;

    results.forEach(item => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cover-result-card' + (item.square ? ' square-art' : '');
      card.innerHTML = `
        <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        <span class="cover-result-title">${escapeHtml(item.title)}</span>
        <span class="cover-result-sub">${escapeHtml(item.sub || '')}</span>
      `;
      card.onclick = async () => {
        cancelDayCoverSearch();
        status.textContent = 'Saving cover locally...';
        const cached = await tryCacheRemoteCover(item.cover);
        modalPhotoDataUrl = cached.dataUrl;
        modalCoverUrl = cached.coverUrl;
        modalPhotoDirty = true;
        // Fill canonical title, creator & release date from chosen suggestion
        document.getElementById('day-highlight').value = item.title;
        if (meta.creatorLabel && item.creator) {
          document.getElementById('day-creator').value = item.creator;
        }
        if (isMediaTopic(topic) && item.releaseDate) {
          document.getElementById('day-release-date').value = item.releaseDate;
        }
        updateDayPhotoUI(meta.portrait && !item.square);
        tray.classList.remove('open');
        showToast(cached.dataUrl ? 'Title & cover saved offline!' : 'Title & cover attached!');
      };
      row.appendChild(card);
    });
  }

  function scheduleAutoDayCoverSearch() {
    cancelDayCoverSearch();
    const q = document.getElementById('day-highlight').value.trim();
    const c = document.getElementById('day-creator').value.trim();
    const tray = document.getElementById('cover-picker-tray');
    const isMusicUrl = isSafeExternalUrl(q) && (q.includes('spotify.com') || q.includes('apple.com'));

    if (!isMusicUrl && (q + c).length < 3) {
      tray.classList.remove('open');
      return;
    }
    daySearchTimer = setTimeout(() => runDayCoverSearch(true), isMusicUrl ? 120 : 380);
  }

  document.getElementById('find-cover-btn').onclick = () => runDayCoverSearch(false);
  document.getElementById('day-highlight').addEventListener('input', () => {
    scheduleAutoDayCoverSearch();
    const t = getActiveTopic();
    if (modalDaySlots.length > 1 && modalDaySlots[modalActiveSlotIdx]) {
      modalDaySlots[modalActiveSlotIdx].title = document.getElementById('day-highlight').value;
      renderDayItemsBar(t);
    }
    if (isProgressMediaTopic(t)) renderDayProgressUI(t);
  });
  document.getElementById('day-creator').addEventListener('input', scheduleAutoDayCoverSearch);
  document.getElementById('day-highlight').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); runDayCoverSearch(false); }
  });
  document.getElementById('day-creator').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); runDayCoverSearch(false); }
  });
  document.getElementById('close-cover-picker').onclick = () => {
    cancelDayCoverSearch();
    document.getElementById('cover-picker-tray').classList.remove('open');
  };

  async function saveCurrentDayModal(closeAfter = true) {
    if (!selectedDate) return;
    const topic = getActiveTopic();
    const isMedia = isMediaTopic(topic);
    const { year, monthIndex, day } = selectedDate;
    const dateKey = formatDateKey(monthIndex, day);

    let savedColors = [];
    let hasSavedAnyContent = false;
    let retroFilledSummary = null;

    if (isMedia && modalDaySlots.length) {
      stashActiveDaySlot();
      const isProgress = isProgressMediaTopic(topic);
      const nonEmpty = modalDaySlots.filter(s =>
        (s.title && s.title.trim()) ||
        (s.colors && s.colors.length) ||
        s.score ||
        (s.note && s.note.trim()) ||
        s.coverUrl ||
        s.photoDataUrl
      );

      // Delete any removed extra slots' cached photos
      for (const delId of modalDeletedExtraIds) {
        await PhotoVault.del(extraPhotoKey(topic.id, year, dateKey, delId));
      }
      modalDeletedExtraIds = [];

      if (!nonEmpty.length) {
        await PhotoVault.del(photoKey(topic.id, year, dateKey));
        setEntry(topic.id, year, dateKey, { colors: [], primaryOptId: '', note: '', highlight: '', creator: '', releaseDate: '', grade: '', coverUrl: '', hasPhoto: false, extras: [] });
      } else {
        const primary = nonEmpty[0];
        const extrasRaw = nonEmpty.slice(1);

        // If slot 0 was promoted from an extra slot, transfer its photo cleanly to primary key!
        if (primary.id) {
          const oldExtraKey = extraPhotoKey(topic.id, year, dateKey, primary.id);
          const dataToMove = primary.photoDataUrl || (PhotoVault.keys.has(oldExtraKey) ? await PhotoVault.get(oldExtraKey) : null);
          if (dataToMove) await PhotoVault.put(photoKey(topic.id, year, dateKey), dataToMove);
          else await PhotoVault.del(photoKey(topic.id, year, dateKey));
          await PhotoVault.del(oldExtraKey);
        } else if (primary.photoDirty) {
          const pKey = photoKey(topic.id, year, dateKey);
          if (primary.photoDataUrl) await PhotoVault.put(pKey, primary.photoDataUrl);
          else await PhotoVault.del(pKey);
        }

        const primaryIsReading = isProgress && primary.status === 'reading';
        const primaryOptId = primaryIsReading
          ? ((primary.colors && primary.colors.length) ? primary.colors[0] : (primary.score ? findOptionIdForScore(topic, primary.score) : null))
          : ((primary.colors && primary.colors.length) ? primary.colors[0] : (primary.score ? findOptionIdForScore(topic, primary.score) : null));
        if (primaryOptId) savedColors.push(primaryOptId);

        const cleanExtras = [];
        const finishedToRetroFill = [];
        if (isProgress && !primaryIsReading && primaryOptId && (primary.title || '').trim()) {
          finishedToRetroFill.push({
            title: primary.title.trim(),
            optId: primaryOptId,
            score: primary.score || getOptionRating(topic, primaryOptId)
          });
        }

        for (const ex of extrasRaw) {
          const exId = ex.id || ('ex_' + Date.now() + '_' + Math.floor(Math.random() * 999));
          const exIsReading = isProgress && ex.status === 'reading';
          const exOptId = (ex.colors && ex.colors.length)
            ? ex.colors[0]
            : (ex.score ? findOptionIdForScore(topic, ex.score) : null);
          if (exOptId) savedColors.push(exOptId);
          const exScoreVal = ex.score || (exOptId ? getOptionRating(topic, exOptId) : null);
          const exObj = {
            id: exId,
            title: (ex.title || '').trim(),
            creator: (ex.creator || '').trim(),
            releaseDate: (ex.releaseDate || '').trim(),
            score: exScoreVal,
            optId: exOptId || '',
            note: (ex.note || '').trim(),
            coverUrl: (ex.coverUrl || '').trim()
          };
          if (exIsReading) exObj.status = 'reading';
          cleanExtras.push(exObj);
          if (isProgress && !exIsReading && exOptId && exObj.title) {
            finishedToRetroFill.push({ title: exObj.title, optId: exOptId, score: exScoreVal });
          }
          if (ex.photoDirty) {
            const exKey = extraPhotoKey(topic.id, year, dateKey, exId);
            if (ex.photoDataUrl) await PhotoVault.put(exKey, ex.photoDataUrl);
            else await PhotoVault.del(exKey);
          }
        }

        hasSavedAnyContent = true;
        setEntry(topic.id, year, dateKey, {
          colors: savedColors,
          primaryOptId: primaryOptId || '',
          status: primaryIsReading ? 'reading' : undefined,
          highlight: primary.title || '',
          creator: primary.creator || '',
          releaseDate: primary.releaseDate || '',
          grade: primary.score ? `${primary.score}/5` : '',
          note: primary.note || '',
          coverUrl: primary.coverUrl || '',
          extras: cleanExtras
        });

        // Automatically tint earlier reading/playing days 2 shades lighter when a book/game is finished & rated!
        for (const fin of finishedToRetroFill) {
          const filledN = retroFillProgressSessions(topic, fin.title, fin.optId, fin.score, year, dateKey);
          if (filledN > 0) {
            retroFilledSummary = { title: fin.title, score: fin.score, count: filledN };
          }
        }
      }
    } else {
      const pKey = photoKey(topic.id, year, dateKey);
      if (modalPhotoDirty) {
        if (modalPhotoDataUrl) await PhotoVault.put(pKey, modalPhotoDataUrl);
        else await PhotoVault.del(pKey);
      }

      savedColors = [...modalTempColors];
      const hasPhotoNow = Boolean(modalPhotoDataUrl || PhotoVault.keys.has(pKey));
      hasSavedAnyContent = Boolean(savedColors.length || document.getElementById('day-highlight').value.trim() || hasPhotoNow);
      setEntry(topic.id, year, dateKey, {
        colors: savedColors,
        highlight: document.getElementById('day-highlight').value,
        creator: document.getElementById('day-creator').value,
        releaseDate: '',
        grade: '',
        note: document.getElementById('day-note').value,
        coverUrl: modalCoverUrl,
        hasPhoto: hasPhotoNow
      });
    }

    let movedFromBacklog = false;
    if (pendingBacklogMoveId && hasSavedAnyContent) {
      await removeBacklogItem(topic.id, pendingBacklogMoveId);
      pendingBacklogMoveId = null;
      movedFromBacklog = true;
    }

    if (savedColors.length) hapticTap(10);
    lastPoppedKey = dateKey;
    const firstOpt = savedColors.length ? topic.options.find(o => o.id === savedColors[0]) : null;
    lastPoppedColor = firstOpt ? getOptionColor(topic, firstOpt) : '';
    if (closeAfter) closeModal('day-modal');
    render();
    if (movedFromBacklog) {
      const meta = MEDIA_META[topic.mediaType || 'movie'] || MEDIA_META.movie;
      showToast(`Logged & cleared from ${meta.backlogLabel}!`);
    } else if (retroFilledSummary) {
      const scoreTxt = retroFilledSummary.score ? ` (${retroFilledSummary.score}/5)` : '';
      showToast(`Finished "${retroFilledSummary.title}"${scoreTxt} · ${pluralDays(retroFilledSummary.count)} tinted!`);
    } else if (closeAfter && savedColors.length && !dayModalReturnToCapsule) {
      checkAndCelebrateMilestone(topic);
    }
  }

  document.getElementById('day-note').addEventListener('input', updateDayReviewCounter);

  document.getElementById('day-share-review-btn').onclick = () => {
    if (!selectedDate) return;
    const topic = getActiveTopic();
    const title = (document.getElementById('day-highlight').value || '').trim();
    const review = (document.getElementById('day-note').value || '').trim();
    const primaryOpt = modalTempColors.length ? topic.options.find(o => o.id === modalTempColors[0]) : null;
    const rating = primaryOpt ? getOptionRating(topic, primaryOpt.id) : null;
    const score = modalHueletScore || rating || null;
    if (!title && !review && !score && !modalTempColors.length) {
      showToast('Add a title, Huelet Score, or review first');
      return;
    }
    const scoreColor = score ? getHueletScoreColor(score) : (primaryOpt ? getOptionColor(topic, primaryOpt) : getActiveTheme().accent);
    openReviewCardModal({
      topic,
      title: title || topic.name,
      creator: (document.getElementById('day-creator').value || '').trim(),
      releaseDate: (document.getElementById('day-release-date').value || '').trim(),
      score,
      optLabel: primaryOpt ? primaryOpt.label : '',
      optColor: scoreColor,
      review,
      coverSrc: modalPhotoDataUrl || modalCoverUrl || '',
      dateLabel: `${MONTHS_ABBR[selectedDate.monthIndex]} ${selectedDate.day}, ${selectedDate.year}`
    });
  };

  async function stepDayModal(delta) {
    if (!selectedDate) return;
    await saveCurrentDayModal(false);
    const d = new Date(selectedDate.year, selectedDate.monthIndex, selectedDate.day + delta);
    if (d.getFullYear() !== state.currentYear) { state.currentYear = d.getFullYear(); saveState(); }
    await openDayModal(d.getFullYear(), d.getMonth(), d.getDate());
    render();
  }

  document.getElementById('day-photo-add-btn').onclick = () => document.getElementById('day-photo-input').click();
  document.getElementById('day-photo-replace-btn').onclick = () => document.getElementById('day-photo-input').click();
  document.getElementById('day-photo-remove-btn').onclick = () => {
    modalPhotoDataUrl = null;
    modalCoverUrl = '';
    modalPhotoDirty = true;
    const meta = MEDIA_META[getActiveTopic().mediaType || 'none'] || MEDIA_META.none;
    updateDayPhotoUI(meta.portrait);
  };
  document.getElementById('day-photo-thumb').onclick = () => {
    const src = modalPhotoDataUrl || modalCoverUrl;
    if (src) openLightbox(src);
  };
  document.getElementById('day-photo-input').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      modalPhotoDataUrl = await compressImageFile(file);
      modalCoverUrl = '';
      modalPhotoDirty = true;
      const meta = MEDIA_META[getActiveTopic().mediaType || 'none'] || MEDIA_META.none;
      updateDayPhotoUI(meta.portrait);
      showToast('Photo ready (saved locally on Done)');
    } catch (err) {
      showToast('Could not read image file');
    }
  };

  document.getElementById('save-day-btn').onclick = () => saveCurrentDayModal(true);
  document.getElementById('prev-day-btn').onclick = () => stepDayModal(-1);
  document.getElementById('next-day-btn').onclick = () => stepDayModal(1);

  document.getElementById('clear-day-btn').onclick = async () => {
    if (!selectedDate) return;
    const topic = getActiveTopic();
    const { year, monthIndex, day } = selectedDate;
    const dateKey = formatDateKey(monthIndex, day);
    const pKey = photoKey(topic.id, year, dateKey);

    const prevEntry = JSON.parse(JSON.stringify(getEntry(topic.id, year, dateKey)));
    const prevPhoto = PhotoVault.keys.has(pKey) ? await PhotoVault.get(pKey) : null;
    const prevExtraPhotos = {};
    if (Array.isArray(prevEntry.extras)) {
      for (const ex of prevEntry.extras) {
        if (!ex || !ex.id) continue;
        const ek = extraPhotoKey(topic.id, year, dateKey, ex.id);
        if (PhotoVault.keys.has(ek)) prevExtraPhotos[ek] = await PhotoVault.get(ek);
        await PhotoVault.del(ek);
      }
    }

    await PhotoVault.del(pKey);
    setEntry(topic.id, year, dateKey, { colors: [], note: '', highlight: '', creator: '', releaseDate: '', grade: '', coverUrl: '', hasPhoto: false, extras: [] });
    closeModal('day-modal');
    render();

    showToast(`Cleared ${MONTHS_ABBR[monthIndex]} ${day}`, async () => {
      setEntry(topic.id, year, dateKey, prevEntry);
      if (prevPhoto) await PhotoVault.put(pKey, prevPhoto);
      for (const [ek, val] of Object.entries(prevExtraPhotos)) {
        if (val) await PhotoVault.put(ek, val);
      }
      render();
      showToast('Day restored!');
    });
  };

  // =========================================================
  // TODAY'S CAPSULE UNIFIED 5-SECOND CHECK-IN MODAL (With Catch-Up Stepper)
  // =========================================================
  let dayModalReturnToCapsule = null;
  let capsuleDate = new Date();

  function isSameCalendarDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function updateCapsuleHeader(dt) {
    const now = new Date();
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const d = dt.getDate();
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const isToday = isSameCalendarDay(dt, now);
    const isYest = isSameCalendarDay(dt, yest);
    const prefix = isToday ? 'Today' : (isYest ? 'Yesterday' : WEEKDAYS[dt.getDay()]);
    const label = (isToday || isYest)
      ? `${prefix} · ${MONTHS_ABBR[m]} ${d}`
      : `${prefix}, ${MONTHS_ABBR[m]} ${d}${y !== now.getFullYear() ? `, ${y}` : ''}`;
    document.getElementById('capsule-modal-title').textContent = label;
    document.getElementById('capsule-jump-today').style.display = isToday ? 'none' : 'inline-block';
    const nextBtn = document.getElementById('capsule-next-day');
    nextBtn.disabled = isToday;
    nextBtn.style.opacity = isToday ? '0.35' : '1';
    nextBtn.style.cursor = isToday ? 'default' : 'pointer';
  }

  function restoreFromDayModalToCapsule() {
    if (!dayModalReturnToCapsule) return;
    const ret = dayModalReturnToCapsule;
    dayModalReturnToCapsule = null;
    if (ret.prevTopicId && state.topics.some(t => t.id === ret.prevTopicId)) {
      state.activeTopicId = ret.prevTopicId;
      saveState();
      render();
    }
    capsuleDate = new Date(ret.y, ret.m, ret.d);
    updateCapsuleHeader(capsuleDate);
    renderCapsuleBody(ret.y, ret.m, ret.d);
    openModal('capsule-modal');
  }

  function openTodayCapsule(targetDate = null) {
    const dt = targetDate ? new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()) : new Date();
    capsuleDate = dt;
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const d = dt.getDate();
    if (state.currentYear !== y) { state.currentYear = y; saveState(); render(); }
    focusedMonth = m;
    updateCapsuleHeader(dt);
    renderCapsuleBody(y, m, d);
    openModal('capsule-modal');
  }

  function stepCapsuleDate(delta) {
    const now = new Date();
    const todayFloor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const next = new Date(capsuleDate.getFullYear(), capsuleDate.getMonth(), capsuleDate.getDate() + delta);
    if (next > todayFloor) return;
    capsuleDate = next;
    const y = next.getFullYear();
    const m = next.getMonth();
    const d = next.getDate();
    if (state.currentYear !== y) { state.currentYear = y; saveState(); render(); }
    focusedMonth = m;
    updateCapsuleHeader(next);
    renderCapsuleBody(y, m, d);
  }

  document.getElementById('capsule-prev-day').onclick = () => stepCapsuleDate(-1);
  document.getElementById('capsule-next-day').onclick = () => stepCapsuleDate(1);
  document.getElementById('capsule-jump-today').onclick = () => openTodayCapsule(new Date());

  function openDayFromCapsule(topicId, y, m, d) {
    const prevTopicId = state.activeTopicId;
    dayModalReturnToCapsule = { prevTopicId, y, m, d };
    closeModal('capsule-modal');
    state.activeTopicId = topicId;
    saveState();
    render();
    openDayModal(y, m, d);
  }

  function renderCapsuleBody(y, m, d) {
    const list = document.getElementById('capsule-list');
    const dateKey = formatDateKey(m, d);
    list.innerHTML = '';

    state.topics.forEach(t => {
      const entry = getEntry(t.id, y, dateKey);
      const cols = entry.colors || [];
      const pKey = photoKey(t.id, y, dateKey);
      const hasPhoto = PhotoVault.keys.has(pKey) || Boolean(entry.coverUrl);
      const hasExtras = Boolean((entry.note && entry.note.trim()) || (entry.highlight && entry.highlight.trim()) || hasPhoto);
      const block = document.createElement('div');
      block.className = 'capsule-block';

      if (isMediaTopic(t)) {
        const primaryOpt = cols.length ? t.options.find(o => o.id === cols[0]) : null;
        const rating = primaryOpt ? getOptionRating(t, primaryOpt.id) : null;
        const summary = entry.highlight
          ? `${entry.highlight}${rating ? ` · ★${rating}/5` : ''}`
          : (primaryOpt ? primaryOpt.label : 'Nothing logged today');
        block.innerHTML = `
          <div class="capsule-block-head" style="margin-bottom:4px;">
            <span class="capsule-topic-name">${escapeHtml(t.name)}</span>
            <button type="button" class="text-link">${entry.highlight || primaryOpt || hasExtras ? 'Edit' : '+ Log'}</button>
          </div>
          <div class="capsule-media-row">
            <span style="color:${entry.highlight || primaryOpt ? 'var(--text)' : 'var(--muted)'}; font-weight:${entry.highlight ? '650' : '500'};">${escapeHtml(summary)}</span>
          </div>
        `;
        block.querySelector('.text-link').onclick = () => openDayFromCapsule(t.id, y, m, d);
      } else {
        const extraPreviewParts = [];
        if (entry.highlight && entry.highlight.trim()) extraPreviewParts.push(`♫ ${entry.highlight.trim()}`);
        if (entry.note && entry.note.trim()) extraPreviewParts.push(entry.note.trim());
        else if (hasPhoto && !entry.highlight) extraPreviewParts.push('Photo attached');
        const extraLine = extraPreviewParts.length
          ? `<div style="font-size:0.72rem;color:var(--muted);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(extraPreviewParts.join(' · '))}</div>`
          : '';
        block.innerHTML = `
          <div class="capsule-block-head">
            <span class="capsule-topic-name">${escapeHtml(t.name)}${t.multi ? ' · Multi' : ''}</span>
            <button type="button" class="text-link">${hasExtras ? 'Edit Note / Photo' : '+ Note / Photo'}</button>
          </div>
          <div class="capsule-chips"></div>
          ${extraLine}
        `;
        block.querySelector('.text-link').onclick = () => openDayFromCapsule(t.id, y, m, d);
        const chipsWrap = block.querySelector('.capsule-chips');
        t.options.forEach(opt => {
          const isSel = cols.includes(opt.id);
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'capsule-chip' + (isSel ? ' selected' : '');
          chip.innerHTML = `<span class="legend-swatch" style="background:${getOptionColor(t, opt)};width:10px;height:10px;"></span><span>${escapeHtml(opt.label)}</span>`;
          chip.onclick = () => {
            let nextColors;
            if (t.multi) nextColors = isSel ? cols.filter(c => c !== opt.id) : [...cols, opt.id];
            else nextColors = isSel ? [] : [opt.id];
            setEntry(t.id, y, dateKey, {
              colors: nextColors,
              highlight: entry.highlight || '',
              creator: entry.creator || '',
              note: entry.note || '',
              coverUrl: entry.coverUrl || ''
            });
            hapticTap(10);
            lastPoppedKey = dateKey;
            lastPoppedColor = getOptionColor(t, opt);
            renderCapsuleBody(y, m, d);
            render();
          };
          chipsWrap.appendChild(chip);
        });
      }
      list.appendChild(block);
    });
  }

  document.getElementById('log-today-btn').onclick = () => openTodayCapsule();
  document.getElementById('jump-today-year').onclick = () => {
    const nowYear = new Date().getFullYear();
    if (state.currentYear !== nowYear) activePartnerId = null;
    state.currentYear = nowYear;
    saveState();
    render();
  };
  document.getElementById('clear-paint-btn').onclick = () => {
    quickPaintOptionId = null;
    shelfFilterOptId = 'all';
    render();
  };

  // =========================================================
  // SONG OF THE MONTH MODAL (Apple Music / Spotify + Art)
  // =========================================================
  let editingSongMonth = 0;
  let editingSongYear = new Date().getFullYear();
  let editingSongArtDataUrl = null;
  let editingSongCoverUrl = '';
  let editingSongArtDirty = false;
  let songReturnTo = null; // 'poster' | 'memories' | null

  async function openSongModal(year, monthIndex, returnTo = null) {
    editingSongYear = year;
    editingSongMonth = monthIndex;
    songReturnTo = returnTo;
    document.getElementById('song-modal-title').textContent = `Song of ${FULL_MONTHS[monthIndex]} ${year}`;
    document.getElementById('song-cover-tray').classList.remove('open');

    const existing = getMonthlySong(year, monthIndex) || {};
    document.getElementById('song-url-input').value = existing.url || '';
    document.getElementById('song-title-input').value = existing.title || '';
    document.getElementById('song-artist-input').value = existing.artist || '';

    editingSongArtDataUrl = null;
    editingSongCoverUrl = existing.coverUrl || '';
    editingSongArtDirty = false;
    updateSongArtUI();
    openModal('song-modal');

    const aKey = songArtKey(year, monthIndex);
    if (PhotoVault.keys.has(aKey)) {
      const dataUrl = await PhotoVault.get(aKey);
      if (editingSongYear === year && editingSongMonth === monthIndex) {
        editingSongArtDataUrl = dataUrl;
        updateSongArtUI();
      }
    }
  }

  function updateSongArtUI() {
    const wrap = document.getElementById('song-art-preview-wrap');
    const img = document.getElementById('song-art-preview');
    const lbl = document.getElementById('song-platform-detected');
    const src = editingSongArtDataUrl || editingSongCoverUrl;
    const plat = detectMusicPlatform(document.getElementById('song-url-input').value);
    if (src) {
      wrap.style.display = 'flex';
      img.src = src;
      lbl.textContent = `${plat.label} cover attached`;
    } else {
      wrap.style.display = 'none';
      img.removeAttribute('src');
    }
  }

  document.getElementById('song-autofill-btn').onclick = async () => {
    const url = document.getElementById('song-url-input').value.trim();
    if (!url) return showToast('Paste a Spotify or Apple Music link first');
    showToast('Looking up track info...');
    const info = await autoFillSongFromUrl(url);
    if (!info) return showToast('Could not auto-fill link — type title & tap Search');
    if (info.title) document.getElementById('song-title-input').value = info.title;
    if (info.artist) document.getElementById('song-artist-input').value = info.artist;
    if (info.cover) {
      const cached = await tryCacheRemoteCover(info.cover);
      editingSongArtDataUrl = cached.dataUrl;
      editingSongCoverUrl = cached.coverUrl;
      editingSongArtDirty = true;
      updateSongArtUI();
    }
    showToast('Song auto-filled!');
  };

  let songSearchTimer = null;
  let songSearchAbort = null;
  let songSearchSeq = 0;

  function cancelSongSearch() {
    clearTimeout(songSearchTimer);
    if (songSearchAbort) { songSearchAbort.abort(); songSearchAbort = null; }
  }

  async function runSongCoverSearch(isAuto = false) {
    const title = document.getElementById('song-title-input').value.trim();
    const artist = document.getElementById('song-artist-input').value.trim();
    const tray = document.getElementById('song-cover-tray');
    const status = document.getElementById('song-cover-status');
    const row = document.getElementById('song-cover-results');

    if (!title && !artist) {
      if (!isAuto) showToast('Type a song title or artist first');
      else tray.classList.remove('open');
      return;
    }
    if (isAuto && navigator.onLine === false) return;

    cancelSongSearch();
    const seq = ++songSearchSeq;
    songSearchAbort = new AbortController();

    tray.classList.add('open');
    const qLabel = [title, artist].filter(Boolean).join(' · ');
    status.textContent = isAuto ? `Suggestions for "${qLabel}"...` : `Searching "${qLabel}"...`;
    if (!isAuto) row.innerHTML = '';

    const results = await searchMediaCovers(title, 'music', artist, songSearchAbort.signal);
    if (seq !== songSearchSeq) return;

    row.innerHTML = '';
    if (!results.length) {
      if (isAuto) tray.classList.remove('open');
      else status.textContent = 'No tracks found.';
      return;
    }

    status.textContent = 'Tap a track to auto-fill title, artist & art:';
    results.forEach(item => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cover-result-card square-art';
      card.innerHTML = `
        <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(item.title)}" loading="lazy" />
        <span class="cover-result-title">${escapeHtml(item.title)}</span>
        <span class="cover-result-sub">${escapeHtml(item.sub || '')}</span>
      `;
      card.onclick = async () => {
        cancelSongSearch();
        document.getElementById('song-title-input').value = item.title;
        if (item.artist) document.getElementById('song-artist-input').value = item.artist;
        if (!document.getElementById('song-url-input').value.trim() && item.url) {
          document.getElementById('song-url-input').value = item.url;
        }
        const cached = await tryCacheRemoteCover(item.cover);
        editingSongArtDataUrl = cached.dataUrl;
        editingSongCoverUrl = cached.coverUrl;
        editingSongArtDirty = true;
        updateSongArtUI();
        tray.classList.remove('open');
        showToast('Track & album cover attached!');
      };
      row.appendChild(card);
    });
  }

  function scheduleAutoSongSearch() {
    cancelSongSearch();
    const t = document.getElementById('song-title-input').value.trim();
    const a = document.getElementById('song-artist-input').value.trim();
    if ((t + a).length < 3) {
      document.getElementById('song-cover-tray').classList.remove('open');
      return;
    }
    songSearchTimer = setTimeout(() => runSongCoverSearch(true), 380);
  }

  document.getElementById('song-find-cover-btn').onclick = () => runSongCoverSearch(false);
  document.getElementById('song-title-input').addEventListener('input', scheduleAutoSongSearch);
  document.getElementById('song-artist-input').addEventListener('input', scheduleAutoSongSearch);

  document.getElementById('close-song-cover-tray').onclick = () => {
    cancelSongSearch();
    document.getElementById('song-cover-tray').classList.remove('open');
  };
  document.getElementById('song-art-remove-btn').onclick = () => {
    editingSongArtDataUrl = null;
    editingSongCoverUrl = '';
    editingSongArtDirty = true;
    updateSongArtUI();
  };
  document.getElementById('song-art-preview').onclick = () => {
    const src = editingSongArtDataUrl || editingSongCoverUrl;
    if (src) openLightbox(src);
  };
  document.getElementById('song-url-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('song-autofill-btn').click(); }
  });
  document.getElementById('song-title-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('song-find-cover-btn').click(); }
  });
  document.getElementById('song-artist-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('song-find-cover-btn').click(); }
  });

  document.getElementById('save-song-btn').onclick = async () => {
    const title = document.getElementById('song-title-input').value.trim();
    const artist = document.getElementById('song-artist-input').value.trim();
    const url = document.getElementById('song-url-input').value.trim();
    if (!title && !url) return showToast('Enter a song title or link');
    const plat = detectMusicPlatform(url);
    setMonthlySong(editingSongYear, editingSongMonth, {
      title: title || 'Song of the Month',
      artist,
      url,
      platform: plat.id,
      coverUrl: editingSongCoverUrl
    });

    const aKey = songArtKey(editingSongYear, editingSongMonth);
    if (editingSongArtDirty) {
      if (editingSongArtDataUrl) await PhotoVault.put(aKey, editingSongArtDataUrl);
      else await PhotoVault.del(aKey);
    }

    closeModal('song-modal');
    render();
    if (songReturnTo === 'poster') {
      updatePosterSongStrip();
      await renderPosterCanvas();
    } else if (songReturnTo === 'memories') {
      renderMemoriesFeed();
    }
    showToast(`Saved ${FULL_MONTHS[editingSongMonth]} Song of the Month!`);
  };

  document.getElementById('clear-song-btn').onclick = async () => {
    setMonthlySong(editingSongYear, editingSongMonth, null);
    await PhotoVault.del(songArtKey(editingSongYear, editingSongMonth));
    closeModal('song-modal');
    render();
    if (songReturnTo === 'poster') {
      updatePosterSongStrip();
      await renderPosterCanvas();
    } else if (songReturnTo === 'memories') {
      renderMemoriesFeed();
    }
    showToast('Cleared Song of the Month');
  };

  // =========================================================
  // MEMORIES VAULT + GLOBAL SEARCH + 12-TRACK SOUNDTRACK MODAL
  // =========================================================
  let memoriesFilter = 'all';
  let memoriesScope = 'topic'; // 'topic' | 'all'

  function syncMemoriesScopeUI() {
    document.getElementById('memories-scope-topic').classList.toggle('active', memoriesScope === 'topic');
    document.getElementById('memories-scope-all').classList.toggle('active', memoriesScope === 'all');
    document.getElementById('memories-scope-tabs').style.display = memoriesFilter === 'soundtrack' ? 'none' : 'grid';
  }

  function openMemoriesWithFilter(filter) {
    memoriesFilter = filter;
    memoriesScope = 'topic';
    document.querySelectorAll('#memories-filters .filter-chip').forEach(b =>
      b.classList.toggle('active', b.dataset.filter === filter)
    );
    syncMemoriesScopeUI();
    document.getElementById('memories-search').value = '';
    openModal('memories-modal');
    renderMemoriesFeed();
  }

  let memoriesRenderSeq = 0;

  async function renderMemoriesFeed() {
    const seq = ++memoriesRenderSeq;
    const topic = getActiveTopic();
    const meta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const year = state.currentYear;
    const query = (document.getElementById('memories-search').value || '').trim().toLowerCase();
    const feed = document.getElementById('memories-feed');

    if (memoriesFilter === 'soundtrack') {
      document.getElementById('memories-modal-title').textContent = `${year} Soundtrack (12 Months)`;
      const monthRows = [];
      for (let m = 0; m < 12; m++) {
        const song = getMonthlySong(year, m);
        if (query && song) {
          const hay = `${FULL_MONTHS[m]} ${song.title || ''} ${song.artist || ''}`.toLowerCase();
          if (!hay.includes(query)) continue;
        } else if (query && !song) {
          if (!FULL_MONTHS[m].toLowerCase().includes(query)) continue;
        }
        const aKey = songArtKey(year, m);
        monthRows.push({ m, song, aKey, hasArt: PhotoVault.keys.has(aKey) });
      }
      const arts = await Promise.all(
        monthRows.map(r => (r.hasArt ? PhotoVault.get(r.aKey) : Promise.resolve(null)))
      );
      if (seq !== memoriesRenderSeq) return;

      feed.innerHTML = '';
      const list = document.createElement('div');
      list.className = 'soundtrack-list';

      monthRows.forEach(({ m, song }, idx) => {
        const row = document.createElement('div');
        row.className = 'soundtrack-row';
        const artSrc = arts[idx] || (song && song.coverUrl) || '';

        if (artSrc) {
          const img = document.createElement('img');
          img.className = 'soundtrack-art';
          img.src = artSrc;
          img.alt = song ? song.title : FULL_MONTHS[m];
          img.style.cursor = 'pointer';
          img.onclick = () => openLightbox(artSrc);
          row.appendChild(img);
        } else {
          const ph = document.createElement('div');
          ph.className = 'soundtrack-art';
          ph.textContent = '♫';
          row.appendChild(ph);
        }

        const info = document.createElement('div');
        info.className = 'soundtrack-info';
        if (song) {
          info.innerHTML = `
            <div class="soundtrack-month">${FULL_MONTHS[m]}</div>
            <div class="soundtrack-title">${escapeHtml(song.title)}</div>
            <div class="soundtrack-artist">${escapeHtml(song.artist || 'Song of the Month')}</div>
          `;
        } else {
          info.innerHTML = `
            <div class="soundtrack-month">${FULL_MONTHS[m]}</div>
            <div class="soundtrack-artist">No song crowned yet</div>
          `;
        }
        row.appendChild(info);

        if (song && isSafeExternalUrl(song.url)) {
          const plat = detectMusicPlatform(song.url);
          const link = document.createElement('a');
          link.className = `platform-pill ${plat.id}`;
          link.href = song.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = plat.label;
          row.appendChild(link);
        }

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'text-link';
        editBtn.textContent = song ? 'Edit' : '+ Set';
        editBtn.onclick = () => openSongModal(year, m, 'memories');
        row.appendChild(editBtn);

        list.appendChild(row);
      });
      feed.appendChild(list);
      return;
    }

    const isGlobal = memoriesScope === 'all';
    document.getElementById('memories-modal-title').textContent = isGlobal
      ? 'All Memories'
      : `${year} · ${topic.name}`;

    const topicList = isGlobal ? state.topics : [topic];
    const candidates = [];

    topicList.forEach(t => {
      const tEntries = state.entries[t.id] || {};
      const optMap = {};
      t.options.forEach(o => { optMap[o.id] = o; });

      // Collect relevant years for this topic
      const yearsSet = new Set();
      if (isGlobal) {
        Object.keys(tEntries).forEach(yStr => yearsSet.add(Number(yStr)));
        const tPrefix = `${t.id}|`;
        PhotoVault.keys.forEach(k => {
          if (k.startsWith(tPrefix)) {
            const parts = k.split('|');
            if (parts[1]) yearsSet.add(Number(parts[1]));
          }
        });
      } else {
        yearsSet.add(year);
      }

      yearsSet.forEach(yNum => {
        if (!Number.isFinite(yNum)) return;
        const yearData = tEntries[yNum] || {};
        const dateKeys = new Set();
        Object.entries(yearData).forEach(([dk, e]) => {
          if ((e.note && e.note.trim()) || (e.highlight && e.highlight.trim()) || (e.creator && e.creator.trim()) || (e.coverUrl && e.coverUrl.trim())) dateKeys.add(dk);
        });
        const prefix = `${t.id}|${yNum}|`;
        PhotoVault.keys.forEach(k => { if (k.startsWith(prefix)) dateKeys.add(k.slice(prefix.length)); });

        dateKeys.forEach(dk => {
          const entry = yearData[dk] || { colors: [], note: '', highlight: '', creator: '', coverUrl: '' };
          const pKey = photoKey(t.id, yNum, dk);
          const hasVaultPhoto = PhotoVault.keys.has(pKey);
          const hasCover = hasVaultPhoto || Boolean(entry.coverUrl);
          const hasText = Boolean((entry.note && entry.note.trim()) || (entry.highlight && entry.highlight.trim()) || (entry.creator && entry.creator.trim()));

          if (memoriesFilter === 'photos' && !hasCover) return;
          if (memoriesFilter === 'notes' && !hasText) return;

          const { monthIndex, day } = parseDateKey(dk);
          const dateStr = `${MONTHS_ABBR[monthIndex]} ${day}, ${yNum}`;
          const labels = (entry.colors || []).map(id => optMap[id] && optMap[id].label).filter(Boolean).join(' ');

          if (query) {
            const hay = `${t.name} ${dateStr} ${entry.highlight || ''} ${entry.creator || ''} ${entry.note || ''} ${labels}`.toLowerCase();
            if (!hay.includes(query)) return;
          }
          candidates.push({
            sortKey: `${yNum}-${dk}`,
            topic: t,
            optMap,
            year: yNum,
            dk,
            monthIndex,
            day,
            dateStr,
            entry,
            pKey,
            hasVaultPhoto,
            labels
          });
        });
      });
    });

    candidates.sort((a, b) => b.sortKey.localeCompare(a.sortKey));

    const photos = await Promise.all(
      candidates.map(c => (c.hasVaultPhoto ? PhotoVault.get(c.pKey) : Promise.resolve(c.entry.coverUrl || null)))
    );
    if (seq !== memoriesRenderSeq) return;

    const items = candidates.map((c, idx) => ({ ...c, photoUrl: photos[idx] }));

    feed.innerHTML = '';
    if (!items.length) {
      feed.innerHTML = `<div class="empty-state">No memories match yet.<br/>Tap any day on the grid to log a title, note, cover art, or Photo of the Day.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    if (!query && memoriesFilter === 'all') {
      const fbEl = buildFlashbackCardElement(findFlashbackMemory());
      if (fbEl) frag.appendChild(fbEl);
    }
    items.forEach(item => {
      const t = item.topic;
      const tMeta = MEDIA_META[t.mediaType || 'none'] || MEDIA_META.none;
      const card = document.createElement('div');
      card.className = 'memory-item';
      const primaryOptId = (item.entry.colors || [])[0];
      const primaryOpt = primaryOptId ? item.optMap[primaryOptId] : null;
      const rating = primaryOpt ? getOptionRating(t, primaryOptId) : null;

      let statusHtml = '';
      if (isMediaTopic(t) && primaryOpt && rating !== null) {
        const memBg = getOptionColor(t, primaryOpt);
        statusHtml = `<span class="star-pill" style="background:${memBg};color:${contrastTextColor(memBg)};">${formatStars(rating)} ${rating}/5</span>`;
      } else {
        const dotsHtml = (item.entry.colors || [])
          .map(id => item.optMap[id])
          .filter(Boolean)
          .map(o => `<span class="legend-swatch" style="background:${getOptionColor(t, o)};width:9px;height:9px;"></span>`)
          .join('');
        statusHtml = `${dotsHtml}${item.labels ? `<span style="color:var(--muted);font-weight:500;font-size:0.74rem;">${escapeHtml(item.labels)}</span>` : ''}`;
      }

      const topicDotCol = t.options[0] ? getOptionColor(t, t.options[0]) : '#e5b368';
      const topicPillHtml = isGlobal
        ? `<span class="memory-topic-pill"><span class="legend-swatch" style="background:${topicDotCol};width:7px;height:7px;"></span>${escapeHtml(t.name)}</span>`
        : '';

      const body = document.createElement('div');
      body.className = 'memory-body';
      body.innerHTML = `
        <div class="memory-head">
          <span class="memory-date">${topicPillHtml}${escapeHtml(item.dateStr)} ${statusHtml}</span>
          <button type="button" class="text-link">Edit</button>
        </div>
        ${item.entry.highlight ? `<div class="memory-highlight">★ ${escapeHtml(item.entry.highlight)}${item.entry.creator ? ` · ${escapeHtml(item.entry.creator)}` : ''}</div>` : ''}
        ${item.entry.note ? `<p class="memory-note">${escapeHtml(item.entry.note)}</p>` : ''}
      `;
      body.querySelector('.text-link').onclick = () => {
        closeModal('memories-modal');
        if (state.activeTopicId !== t.id || state.currentYear !== item.year) {
          state.activeTopicId = t.id;
          state.currentYear = item.year;
          saveState();
          render();
        }
        openDayModal(item.year, item.monthIndex, item.day);
      };
      card.appendChild(body);

      if (item.photoUrl) {
        const img = document.createElement('img');
        img.className = 'memory-photo' + (tMeta.portrait ? ' poster-ratio' : '');
        img.src = item.photoUrl;
        img.alt = item.entry.highlight || item.dateStr;
        img.onclick = () => openLightbox(item.photoUrl);
        card.appendChild(img);
      }
      frag.appendChild(card);
    });
    feed.appendChild(frag);
  }

  document.getElementById('memories-btn').onclick = () => openMemoriesWithFilter('all');
  document.getElementById('memories-search').oninput = () => renderMemoriesFeed();
  document.getElementById('memories-scope-topic').onclick = () => {
    memoriesScope = 'topic';
    syncMemoriesScopeUI();
    renderMemoriesFeed();
  };
  document.getElementById('memories-scope-all').onclick = () => {
    memoriesScope = 'all';
    syncMemoriesScopeUI();
    renderMemoriesFeed();
  };
  document.querySelectorAll('#memories-filters .filter-chip').forEach(btn => {
    btn.onclick = () => {
      memoriesFilter = btn.dataset.filter;
      document.querySelectorAll('#memories-filters .filter-chip').forEach(b => b.classList.toggle('active', b === btn));
      syncMemoriesScopeUI();
      renderMemoriesFeed();
    };
  });

  // =========================================================
  // HIGH-DPI SHAREABLE POSTER STUDIO (with Monthly Soundtrack!)
  // =========================================================
  function populatePosterMonthSelect() {
    const sel = document.getElementById('poster-month-select');
    sel.innerHTML = '';
    const nowMonth = new Date().getMonth();
    FULL_MONTHS.forEach((m, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = m;
      if (i === nowMonth) opt.selected = true;
      sel.appendChild(opt);
    });

    const rangeSel = document.getElementById('poster-collage-range');
    if (rangeSel) {
      const prev = rangeSel.value || 'year';
      rangeSel.innerHTML = '';
      const yrOpt = document.createElement('option');
      yrOpt.value = 'year';
      yrOpt.textContent = 'Full Year';
      rangeSel.appendChild(yrOpt);
      FULL_MONTHS.forEach((m, i) => {
        const opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = m;
        rangeSel.appendChild(opt);
      });
      rangeSel.value = prev;
    }
  }

  let posterCustomPickedKeys = [];
  let posterCustomContextKey = '';

  function collageItemKey(it) {
    return `${it.firstDateKey}|${it.extraId || ''}|${(it.title || '').toLowerCase()}`;
  }

  function getPosterCollagePool(topic, year) {
    const rangeSel = document.getElementById('poster-collage-range');
    const rangeVal = rangeSel ? rangeSel.value : 'year';
    const all = collectShelfItems(topic, year);
    if (rangeVal === 'year') return all;
    const targetMonth = Number(rangeVal);
    return all.filter(it => {
      const fm = parseDateKey(it.firstDateKey).monthIndex;
      const lm = parseDateKey(it.latestDateKey).monthIndex;
      return fm === targetMonth || lm === targetMonth;
    });
  }

  function sortCollageTopRated(items) {
    return items.slice().sort((a, b) => {
      const sa = parseHueletScore(a.grade, a.rating);
      const sb = parseHueletScore(b.grade, b.rating);
      const ra = sa !== null ? sa : -1;
      const rb = sb !== null ? sb : -1;
      if (rb !== ra) return rb - ra;
      return b.latestDateKey.localeCompare(a.latestDateKey);
    });
  }

  function getPosterCollageItems(topic, year) {
    const pool = getPosterCollagePool(topic, year);
    const orderSel = document.getElementById('poster-collage-order');
    const order = orderSel ? orderSel.value : 'top';
    if (order === 'top') return sortCollageTopRated(pool);
    if (order === 'chrono') return pool.slice().sort((a, b) => a.firstDateKey.localeCompare(b.firstDateKey));
    if (order === 'custom') {
      const byKey = new Map(pool.map(it => [collageItemKey(it), it]));
      return posterCustomPickedKeys.map(k => byKey.get(k)).filter(Boolean);
    }
    return pool; // 'recent' (already sorted newest -> oldest)
  }

  async function renderPosterCustomPicker() {
    const scope = document.getElementById('poster-scope').value;
    const orderSel = document.getElementById('poster-collage-order');
    const pickerBox = document.getElementById('poster-custom-picker');
    const grid = document.getElementById('poster-custom-grid');
    const countEl = document.getElementById('poster-custom-count');
    if (!pickerBox || !grid || !orderSel) return;

    if (scope !== 'collage' || orderSel.value !== 'custom') {
      pickerBox.style.display = 'none';
      return;
    }

    const topic = getActiveTopic();
    const year = state.currentYear;
    const format = document.getElementById('poster-format').value;
    const maxPick = format === 'story' ? 12 : 8;
    const rangeVal = document.getElementById('poster-collage-range').value || 'year';
    const ctxKey = `${topic.id}|${year}|${rangeVal}`;
    const pool = sortCollageTopRated(getPosterCollagePool(topic, year));
    const validKeySet = new Set(pool.map(collageItemKey));

    if (posterCustomContextKey !== ctxKey) {
      posterCustomContextKey = ctxKey;
      posterCustomPickedKeys = pool.slice(0, maxPick).map(collageItemKey);
    } else {
      posterCustomPickedKeys = posterCustomPickedKeys.filter(k => validKeySet.has(k)).slice(0, maxPick);
    }

    pickerBox.style.display = 'block';
    countEl.textContent = `Tap covers in order (${posterCustomPickedKeys.length} / ${maxPick})`;
    grid.innerHTML = '';

    if (!pool.length) {
      const emptyMsg = document.createElement('div');
      emptyMsg.style.cssText = 'font-size:0.72rem;color:var(--muted);padding:6px 2px;';
      emptyMsg.textContent = rangeVal === 'year'
        ? `No ${topic.name} items logged in ${year} yet.`
        : `No ${topic.name} items logged in ${FULL_MONTHS[Number(rangeVal)]} yet.`;
      grid.appendChild(emptyMsg);
      return;
    }

    const mMeta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
    const imgPromises = [];
    pool.forEach(item => {
      const k = collageItemKey(item);
      const pickedIdx = posterCustomPickedKeys.indexOf(k);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `poster-pick-tile${pickedIdx >= 0 ? ' picked' : ''}${mMeta.portrait ? '' : ' square-art'}`;
      btn.title = item.title;

      const thumb = document.createElement('div');
      thumb.className = 'poster-pick-thumb';
      thumb.textContent = item.title.slice(0, 14);

      if (pickedIdx >= 0) {
        const badge = document.createElement('span');
        badge.className = 'poster-pick-order';
        badge.textContent = String(pickedIdx + 1);
        thumb.appendChild(badge);
      }

      const hScore = parseHueletScore(item.grade, item.rating);
      if (hScore) {
        const sc = document.createElement('span');
        sc.className = 'poster-pick-score';
        const bg = getHueletScoreColor(hScore);
        sc.style.background = bg;
        sc.style.color = contrastTextColor(bg);
        sc.textContent = `${hScore}/5`;
        thumb.appendChild(sc);
      }

      const lbl = document.createElement('span');
      lbl.className = 'poster-pick-title';
      lbl.textContent = item.title;

      btn.appendChild(thumb);
      btn.appendChild(lbl);
      btn.onclick = () => {
        clearTimelapsePreview();
        const curIdx = posterCustomPickedKeys.indexOf(k);
        if (curIdx >= 0) {
          posterCustomPickedKeys.splice(curIdx, 1);
        } else {
          if (posterCustomPickedKeys.length >= maxPick) {
            showToast(`Max ${maxPick} covers for ${format === 'story' ? 'Story' : 'Square'} — tap a cover to swap it out`);
            return;
          }
          posterCustomPickedKeys.push(k);
        }
        hapticTap(5);
        renderPosterCustomPicker();
        renderPosterCanvas();
      };
      grid.appendChild(btn);

      if (item.photoKey || item.coverUrl) {
        imgPromises.push((async () => {
          const src = item.photoKey ? await PhotoVault.get(item.photoKey) : item.coverUrl;
          if (!src) return;
          const imgEl = document.createElement('img');
          imgEl.src = src;
          imgEl.alt = item.title;
          thumb.insertBefore(imgEl, thumb.firstChild);
        })());
      }
    });
    Promise.all(imgPromises).catch(() => {});
  }

  function updatePosterSongStrip() {
    const scope = document.getElementById('poster-scope').value;
    const strip = document.getElementById('poster-song-strip');
    if (scope !== 'month') { strip.style.display = 'none'; return; }
    strip.style.display = 'flex';
    const monthIdx = Number(document.getElementById('poster-month-select').value || 0);
    const song = getMonthlySong(state.currentYear, monthIdx);
    const sum = document.getElementById('poster-song-summary');
    const btn = document.getElementById('poster-edit-song-btn');
    if (song) {
      sum.textContent = `♫ ${song.title}${song.artist ? ' · ' + song.artist : ''}`;
      btn.textContent = 'Edit';
    } else {
      sum.textContent = `♫ No song for ${MONTHS_ABBR[monthIdx]}`;
      btn.textContent = 'Set';
    }
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.stroke();
  }

  function loadDataUrlImage(dataUrl) {
    return new Promise((resolve) => {
      if (!dataUrl || !dataUrl.startsWith('data:image/')) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  function drawPosterCell(ctx, x, y, w, h, colors, theme, pixelStyle) {
    if (pixelStyle === 'circle') {
      if (colors.length === 0) {
        ctx.fillStyle = theme.empty;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.39, 0, Math.PI * 2);
        ctx.fill();
      } else if (colors.length === 1) {
        ctx.fillStyle = colors[0];
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.41, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawPosterMultiDots(ctx, x, y, w, h, colors);
      }
      return;
    }

    const r = pixelStyle === 'square' ? 0 : Math.min(w, h) * 0.28;
    ctx.fillStyle = colors.length === 1 ? colors[0] : theme.empty;
    fillRoundRect(ctx, x, y, w, h, r);
    if (colors.length > 1) drawPosterMultiDots(ctx, x, y, w, h, colors);
  }

  const MULTI_RING_LAYOUT = {
    5: { r: 0.31, d: 0.27 },
    6: { r: 0.33, d: 0.25 },
    7: { r: 0.345, d: 0.225 },
    8: { r: 0.36, d: 0.21 },
    9: { r: 0.37, d: 0.19 }
  };

  function buildMultiDotsEl(atomsOrColors, optionMap) {
    const items = atomsOrColors.map(item => (typeof item === 'string'
      ? { color: optionMap ? optionMap[item] : item, tone: 'full' }
      : item
    ));
    const n = Math.min(items.length, 9);
    const dotsWrap = document.createElement('div');
    dotsWrap.className = n >= 5 ? 'dots-container ring-layout' : 'dots-container';
    dotsWrap.dataset.count = String(n);
    const ring = n >= 5 ? (MULTI_RING_LAYOUT[n] || MULTI_RING_LAYOUT[9]) : null;
    for (let i = 0; i < n; i++) {
      const dot = document.createElement('span');
      dot.className = 'mini-dot' + (items[i].tone === 'progress' ? ' is-in-progress' : '');
      dot.style.background = items[i].color;
      if (ring) {
        const angle = -Math.PI / 2 + (i * Math.PI * 2) / n;
        const leftPct = 50 + Math.cos(angle) * ring.r * 100;
        const topPct = 50 + Math.sin(angle) * ring.r * 100;
        const sizePct = ring.d * 100;
        dot.style.left = `${leftPct.toFixed(2)}%`;
        dot.style.top = `${topPct.toFixed(2)}%`;
        dot.style.width = `${sizePct.toFixed(2)}%`;
        dot.style.height = `${sizePct.toFixed(2)}%`;
      }
      dotsWrap.appendChild(dot);
    }
    return dotsWrap;
  }

  function drawPosterMultiDots(ctx, x, y, w, h, colors) {
    const n = Math.min(colors.length, 9);
    if (n >= 5) {
      const ring = MULTI_RING_LAYOUT[n] || MULTI_RING_LAYOUT[9];
      const size = Math.min(w, h);
      const cx = x + w / 2;
      const cy = y + h / 2;
      const ringR = size * ring.r;
      const rad = Math.max(1.8, (size * ring.d) / 2);
      for (let i = 0; i < n; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI * 2) / n;
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.arc(cx + Math.cos(angle) * ringR, cy + Math.sin(angle) * ringR, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const cols = n === 4 ? 2 : n;
    const rows = Math.ceil(n / cols);
    const rad = Math.max(2.5, Math.min(w / (cols * 2.5), h / (rows * 2.5)));
    const gap = rad * 0.75;
    const totalW = cols * rad * 2 + (cols - 1) * gap;
    const totalH = rows * rad * 2 + (rows - 1) * gap;
    const startX = x + (w - totalW) / 2 + rad;
    const startY = y + (h - totalH) / 2 + rad;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(startX + (i % cols) * (rad * 2 + gap), startY + Math.floor(i / cols) * (rad * 2 + gap), rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function easeOutBack(t) {
    const x = Math.max(0, Math.min(1, t));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function easeOutCubic(t) {
    const x = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInQuart(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * x * x;
  }

  function computeSlamThudShake(revealFloat, itemCount, stepIdx, div = 1.35, maxAmp = 11) {
    // Impact hits at exact tileProg = 0.52
    let bestDecay = 0;
    let bestPhase = 0;
    const hitStart = 0.52;
    const hitEnd = 0.84;
    for (let i = 0; i < itemCount; i++) {
      const tp = (revealFloat - i) / div;
      if (tp >= hitStart && tp <= hitEnd) {
        const u = (tp - hitStart) / (hitEnd - hitStart);
        const decay = Math.pow(1 - u, 2.2);
        if (decay > bestDecay) {
          bestDecay = decay;
          bestPhase = u;
        }
      }
    }
    if (bestDecay <= 0.01) return { shakeX: 0, shakeY: 0 };
    // Initial heavy downward thud followed by tight damped micro-rebound
    const amp = maxAmp * bestDecay;
    const shakeY = bestPhase < 0.25 ? amp : Math.sin(bestPhase * Math.PI * 5) * amp * 0.72;
    const shakeX = (stepIdx % 2 === 0 ? 1 : -1) * amp * 0.45;
    return { shakeX, shakeY };
  }

  function orderGridKeysForStyle(filledKeys, style, scope, year, monthIdx) {
    if (style === 'pop') {
      // Radial Fireworks Burst blooming outward in circular rings from the exact center!
      if (scope === 'month') {
        const firstDow = getMonthStartOffset(year, monthIdx);
        const totalDays = new Date(year, monthIdx + 1, 0).getDate();
        const totalRows = Math.ceil((firstDow + totalDays) / 7);
        const cRow = (totalRows - 1) / 2;
        return filledKeys.slice().sort((a, b) => {
          const da = parseDateKey(a).day, db = parseDateKey(b).day;
          const sa = firstDow + da - 1, sb = firstDow + db - 1;
          const distA = Math.hypot((sa % 7) - 3, Math.floor(sa / 7) - cRow);
          const distB = Math.hypot((sb % 7) - 3, Math.floor(sb / 7) - cRow);
          return distA - distB || da - db;
        });
      }
      return filledKeys.slice().sort((a, b) => {
        const pa = parseDateKey(a), pb = parseDateKey(b);
        const distA = Math.hypot((pa.monthIndex - 5.5) * 1.45, (pa.day - 15.5) * 0.58);
        const distB = Math.hypot((pb.monthIndex - 5.5) * 1.45, (pb.day - 15.5) * 0.58);
        return distA - distB || a.localeCompare(b);
      });
    }
    if (style === 'flip') {
      // Top-to-bottom horizontal row sweep (like a stadium split-flap board!)
      if (scope === 'month') return filledKeys.slice();
      return filledKeys.slice().sort((a, b) => {
        const pa = parseDateKey(a), pb = parseDateKey(b);
        return (pa.day - pb.day) || (pa.monthIndex - pb.monthIndex);
      });
    }
    if (style === 'scrapbook') {
      // Deterministic organic shuffle so sticker tiles rain across random spots of the calendar!
      const hashKey = (dk) => {
        const p = parseDateKey(dk);
        let h = ((p.monthIndex + 1) * 73856093) ^ ((p.day + 3) * 19349663) ^ (year * 83492791);
        h = ((h >>> 16) ^ h) * 0x45d9f3b;
        return ((h >>> 16) ^ h) >>> 0;
      };
      return filledKeys.slice().sort((a, b) => hashKey(a) - hashKey(b));
    }
    if (style === 'wave') {
      // Crisp 45-degree diagonal beam from top-left to bottom-right!
      if (scope === 'month') {
        const firstDow = getMonthStartOffset(year, monthIdx);
        return filledKeys.slice().sort((a, b) => {
          const da = parseDateKey(a).day, db = parseDateKey(b).day;
          const sa = firstDow + da - 1, sb = firstDow + db - 1;
          const diagA = (sa % 7) + Math.floor(sa / 7) * 1.25;
          const diagB = (sb % 7) + Math.floor(sb / 7) * 1.25;
          return diagA - diagB || da - db;
        });
      }
      return filledKeys.slice().sort((a, b) => {
        const pa = parseDateKey(a), pb = parseDateKey(b);
        return (pa.monthIndex * 2.5 + pa.day) - (pb.monthIndex * 2.5 + pb.day) || (pa.monthIndex - pb.monthIndex);
      });
    }
    return filledKeys.slice();
  }

  function buildGridSlamTiers(topic, year, filledKeys, scope, partnerForPoster) {
    // Storytelling tier order: lowest/bottom option -> highest/top option (grand finale!)
    const reversedOpts = topic.options.slice().reverse();
    const optIndexById = new Map(reversedOpts.map((o, idx) => [o.id, idx]));
    const yearData = (state.entries[topic.id] || {})[year] || {};
    const buckets = reversedOpts.map(o => ({ opt: o, keys: [] }));
    const fallbackBucket = [];

    filledKeys.forEach(dk => {
      const e = yearData[dk];
      const cols = (e && e.colors) || [];
      let bIdx = -1;
      for (let i = 0; i < cols.length; i++) {
        if (optIndexById.has(cols[i])) { bIdx = optIndexById.get(cols[i]); break; }
      }
      if (bIdx < 0 && scope === 'partner' && partnerForPoster && partnerForPoster.days && partnerForPoster.days[dk]) {
        const pIdx = partnerForPoster.days[dk][0];
        if (typeof pIdx === 'number' && pIdx >= 0 && pIdx < reversedOpts.length) {
          bIdx = Math.max(0, Math.min(reversedOpts.length - 1, reversedOpts.length - 1 - pIdx));
        }
      }
      if (bIdx >= 0) buckets[bIdx].keys.push(dk);
      else fallbackBucket.push(dk);
    });

    const activeTiers = buckets.filter(b => b.keys.length > 0);
    if (fallbackBucket.length) {
      activeTiers.unshift({ opt: { id: '_other', label: topic.name }, keys: fallbackBucket });
    }

    const revealKeyOrder = new Map();
    const tierMeta = [];
    let cumulative = 0;
    activeTiers.forEach((t, tIdx) => {
      cumulative += t.keys.length;
      t.keys.forEach(dk => revealKeyOrder.set(dk, tIdx));
      tierMeta.push({
        optId: t.opt.id,
        label: t.opt.label,
        count: t.keys.length,
        cumulative
      });
    });

    return { revealKeyOrder, tierMeta, tierCount: activeTiers.length };
  }

  function computeGridCellSpan(count, style, scope) {
    if (scope === 'month') {
      const ratio = style === 'wave' ? 0.28 : (style === 'flip' ? 0.26 : (style === 'scrapbook' ? 0.24 : 0.22));
      return Math.max(2.6, Math.min(9, count * ratio));
    }
    const ratio = style === 'wave' ? 0.24 : (style === 'flip' ? 0.22 : (style === 'scrapbook' ? 0.22 : (style === 'pop' ? 0.22 : 0.18)));
    return Math.max(3.5, Math.min(54, count * ratio));
  }

  function drawStyledPosterCell(ctx, x, y, w, h, cols, theme, pixelStyle, p, style, seed) {
    if (!cols.length || p >= 1) {
      drawPosterCell(ctx, x, y, w, h, cols, theme, pixelStyle);
      return;
    }
    drawPosterCell(ctx, x, y, w, h, [], theme, pixelStyle);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const cellR = pixelStyle === 'circle' ? Math.min(w, h) / 2 : (pixelStyle === 'square' ? 1 : Math.min(w, h) * 0.28);
    ctx.save();
    if (style === 'slam') {
      const impactP = 0.52;
      let sc = 1;
      let flashAlpha = 0;
      if (p < impactP) {
        // Gravity-accelerated drop straight onto the grid
        const dropT = easeInQuart(p / impactP);
        sc = 2.55 - 1.55 * dropT;
        ctx.globalAlpha = Math.min(1, (p / impactP) * 1.9 + 0.15);
      } else {
        // Heavy squash & crisp rebound + expanding impact shockwave ring
        const impT = (p - impactP) / (1 - impactP);
        sc = impT < 0.35
          ? 1 - 0.12 * Math.sin((impT / 0.35) * Math.PI)
          : 1 + 0.04 * Math.sin(((impT - 0.35) / 0.65) * Math.PI) * (1 - impT);
        flashAlpha = Math.max(0, 1 - impT * 2.4) * 0.48;

        // Expanding shockwave ring in the pixel's own hue
        const ringAlpha = Math.pow(1 - impT, 1.8) * 0.82;
        if (ringAlpha > 0.02) {
          const expand = easeOutCubic(impT) * Math.max(12, w * 0.48);
          ctx.save();
          ctx.globalAlpha = ringAlpha;
          ctx.strokeStyle = cols[0] || theme.accent;
          ctx.lineWidth = Math.max(2.2, (1 - impT) * Math.min(5.5, w * 0.13));
          strokeRoundRect(ctx, x - expand, y - expand, w + expand * 2, h + expand * 2, pixelStyle === 'circle' ? (w + expand * 2) / 2 : Math.min(12, cellR + expand * 0.3));
          ctx.restore();
        }
      }
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -cy);
      drawPosterCell(ctx, x, y, w, h, cols, theme, pixelStyle);
      if (flashAlpha > 0.01) {
        ctx.globalAlpha = flashAlpha;
        ctx.fillStyle = '#ffffff';
        fillRoundRect(ctx, x, y, w, h, cellR);
      }
      ctx.restore();
      return;
    } else if (style === 'flip') {
      // Split-flap 3D vertical flip: dark contrasting card-back -> edge sheen -> vivid color!
      const sy = Math.max(0.06, Math.abs(Math.cos(p * Math.PI)));
      const sx = 1 + (1 - sy) * 0.14;
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.translate(-cx, -cy);
      if (p < 0.5) {
        drawPosterCell(ctx, x, y, w, h, [theme.text], theme, pixelStyle);
        ctx.globalAlpha = 0.72;
        drawPosterCell(ctx, x, y, w, h, [theme.surface2], theme, pixelStyle);
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = cols[0] || theme.accent;
        ctx.lineWidth = 2;
        strokeRoundRect(ctx, x + 1, y + 1, w - 2, h - 2, cellR);
        ctx.restore();
        return;
      }
      drawPosterCell(ctx, x, y, w, h, cols, theme, pixelStyle);
      // Crisp specular gleam right as the flipped tile catches the light
      const sheen = Math.max(0, 1 - Math.abs(p - 0.58) / 0.18);
      if (sheen > 0.02) {
        ctx.globalAlpha = sheen * 0.5;
        ctx.fillStyle = '#ffffff';
        fillRoundRect(ctx, x, y, w, h, cellR);
      }
      ctx.restore();
      return;
    } else if (style === 'scrapbook') {
      // Hand-tossed sticker rain from high above with bold spin & floating shadow!
      const e = easeOutCubic(p);
      const dir = (seed % 2 === 0 ? -1 : 1);
      const rot = dir * (0.62 * (1 - e));
      const dropY = -Math.max(46, h * 2.1) * (1 - e);
      const sc = 1.48 - 0.48 * e;
      ctx.globalAlpha = Math.min(1, p * 2.2);
      ctx.translate(cx, cy + dropY);
      ctx.rotate(rot);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -cy);
      ctx.shadowColor = 'rgba(0,0,0,0.34)';
      ctx.shadowBlur = 18 * (1 - e) + 4;
      ctx.shadowOffsetY = 20 * (1 - e) + 2;
    } else if (style === 'wave') {
      // 45-degree diagonal ocean crest: lifts upward, swells big, and radiates a neon aura!
      const crest = Math.sin(p * Math.PI);
      const liftY = -crest * Math.max(12, h * 0.48);
      const sc = 0.85 + 0.15 * easeOutCubic(p) + crest * 0.44;
      ctx.globalAlpha = Math.min(1, p * 2.4);
      ctx.translate(cx, cy + liftY);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -cy);
      if (crest > 0.04) {
        ctx.shadowColor = cols[0] || theme.accent;
        ctx.shadowBlur = 32 * crest;
      }
      drawPosterCell(ctx, x, y, w, h, cols, theme, pixelStyle);
      if (crest > 0.15) {
        ctx.shadowBlur = 0;
        ctx.globalAlpha = crest * 0.36;
        ctx.fillStyle = '#ffffff';
        fillRoundRect(ctx, x, y, w, h, cellR);
      }
      ctx.restore();
      return;
    } else {
      // 'pop' — celebratory radial fireworks bubble burst from tiny to big overshoot + colored sparkle ring!
      const sc = 0.08 + 0.92 * easeOutBack(p);
      const burst = Math.max(0, Math.sin(Math.min(1, p * 1.35) * Math.PI));
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -cy);
      drawPosterCell(ctx, x, y, w, h, cols, theme, pixelStyle);
      if (burst > 0.05 && p > 0.22) {
        const exp = easeOutCubic((p - 0.22) / 0.78) * Math.max(10, w * 0.36);
        ctx.globalAlpha = (1 - p) * 0.78;
        ctx.strokeStyle = cols[0] || '#ffffff';
        ctx.lineWidth = Math.max(2, (1 - p) * 3.5);
        strokeRoundRect(ctx, x - exp, y - exp, w + exp * 2, h + exp * 2, pixelStyle === 'circle' ? (w + exp * 2) / 2 : cellR + exp * 0.35);
      }
      ctx.restore();
      return;
    }
    drawPosterCell(ctx, x, y, w, h, cols, theme, pixelStyle);
    ctx.restore();
  }

  async function renderPosterCanvas(animState = null) {
    const topic = getActiveTopic();
    const year = state.currentYear;
    const theme = getActiveTheme();
    const pixelStyle = state.prefs.pixelStyle;
    const stats = computeStats(topic, year);

    const format = document.getElementById('poster-format').value;
    const scope = document.getElementById('poster-scope').value;
    const monthIdx = Number(document.getElementById('poster-month-select').value || 0);
    const monthlySong = scope === 'month' ? getMonthlySong(year, monthIdx) : null;
    const rawPartnerForPoster = scope === 'partner'
      ? (state.partners.find(p => p.id === activePartnerId) || state.partners.find(p => p.year === year && getPartnerTopicView(p, topic)) || state.partners.find(p => p.year === year) || state.partners[0] || null)
      : null;
    const partnerForPoster = rawPartnerForPoster ? (getPartnerTopicView(rawPartnerForPoster, topic) || rawPartnerForPoster) : null;
    const partnerMetrics = partnerForPoster ? computePartnerMetrics(topic, year, partnerForPoster) : null;
    const titleVal = (document.getElementById('poster-title-input').value || '').trim()
      || (scope === 'partner' && partnerForPoster
        ? `${state.prefs.displayName || 'You'} + ${partnerForPoster.name} · ${year}`
        : (scope === 'year' ? `${year} · ${topic.name}` : `${FULL_MONTHS[monthIdx]} ${year}`));

    const W = 1080;
    const H = format === 'story' ? 1920 : 1080;
    const canvas = document.getElementById('poster-canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);

    const pad = format === 'story' ? 76 : 52;
    const topY = format === 'story' ? 110 : 54;

    // 2x2 Brand Mark
    const bm = 46;
    ctx.fillStyle = theme.surface;
    fillRoundRect(ctx, pad, topY, bm, bm, 12);
    const logoColors = ['#34b388', '#e5b368', '#e07a5f', '#9d7cd8'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = logoColors[i];
      fillRoundRect(ctx, pad + 9 + (i % 2) * 16, topY + 9 + Math.floor(i / 2) * 16, 12, 12, 3.5);
    }

    ctx.fillStyle = theme.text;
    ctx.font = `800 ${format === 'story' ? 48 : 36}px ${font}`;
    ctx.textBaseline = 'top';
    ctx.fillText(titleVal.slice(0, 32), pad + bm + 20, topY - 2);

    ctx.fillStyle = theme.muted;
    ctx.font = `600 ${format === 'story' ? 24 : 19}px ${font}`;
    const subText = (() => {
      if (scope === 'partner' && partnerForPoster && partnerMetrics) {
        if (animState && animState.vibeReveal < 1) {
          const shownDays = animState.revealedCount || 0;
          const mLbl = animState.currentMonthLabel || String(year);
          return `${pluralDays(shownDays)} painted together  ·  ${mLbl}`;
        }
        return `${partnerMetrics.vibeMatch !== null ? `${partnerMetrics.vibeMatch}% Vibe Match` : 'Shared Mosaic'}  ·  ${partnerMetrics.sharedStreak}d Shared Streak  ·  ${partnerMetrics.overlapDays} Overlapping Days`;
      }
      if (scope === 'collage') {
        const allShelf = getPosterCollageItems(topic, year);
        const perPage = format === 'story' ? 12 : 8;
        const rangeVal = document.getElementById('poster-collage-range')?.value || 'year';
        const orderVal = document.getElementById('poster-collage-order')?.value || 'top';
        const rangeLbl = rangeVal === 'year' ? `${year} Shelf` : `${FULL_MONTHS[Number(rangeVal)]} ${year}`;
        if (animState) {
          const shownSoFar = animState.cumulativeShown ?? animState.collageItems.length;
          const totalAnim = animState.totalCollageCount || animState.collageItems.length;
          const rated = allShelf.slice(0, Math.max(1, shownSoFar)).filter(it => parseHueletScore(it.grade, it.rating) !== null);
          const avg = rated.length
            ? (rated.reduce((a, b) => a + parseHueletScore(b.grade, b.rating), 0) / rated.length).toFixed(1)
            : null;
          const mMeta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
          const pgSuffix = animState.totalPages > 1 ? `  ·  Part ${animState.pageIdx + 1}/${animState.totalPages}` : '';
          return `${shownSoFar} of ${totalAnim} ${totalAnim === 1 ? mMeta.nounSingle : mMeta.nounPlural}${avg ? `  ·  ${avg}/5 Avg` : ''}${pgSuffix}`;
        }
        const rated = allShelf.filter(it => parseHueletScore(it.grade, it.rating) !== null);
        const avg = rated.length
          ? (rated.reduce((a, b) => a + parseHueletScore(b.grade, b.rating), 0) / rated.length).toFixed(1)
          : null;
        const mMeta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
        const orderPrefix = orderVal === 'top' ? 'Top' : (orderVal === 'recent' ? 'Latest' : (orderVal === 'chrono' ? 'First' : 'Picked'));
        const extraNote = orderVal === 'custom'
          ? `  ·  Handpicked · ${rangeLbl}`
          : (allShelf.length > perPage
            ? `  ·  ${orderPrefix} ${perPage} (+${allShelf.length - perPage} in Video)`
            : `  ·  ${rangeLbl}`);
        return `${allShelf.length} ${allShelf.length === 1 ? mMeta.nounSingle : mMeta.nounPlural}${avg ? `  ·  ${avg}/5 Avg` : ''}${extraNote}`;
      }
      if (scope === 'year') {
        if (animState && animState.slamTierLabel) {
          return `${animState.slamTierLabel}  ·  ${pluralDays(animState.revealedCount || 0)} logged`;
        }
        const logged = animState ? (animState.revealedCount || 0) : stats.totalLoggedDays;
        const pct = Math.round((logged / stats.totalPossibleDays) * 100);
        return `${pluralDays(logged)} logged  ·  ${stats.bestStreak}d best streak  ·  ${pct}% of ${year}`;
      }
      if (animState && animState.slamTierLabel) {
        return `${animState.slamTierLabel}  ·  ${FULL_MONTHS[monthIdx]} ${year}`;
      }
      const mLogged = animState ? (animState.revealedCount || 0) : stats.monthlyCounts[monthIdx];
      return `${topic.name}  ·  ${pluralDays(mLogged)} logged in ${FULL_MONTHS[monthIdx]}`;
    })();
    ctx.fillText(subText, pad + bm + 20, topY + (format === 'story' ? 54 : 42));

    const optMap = {};
    topic.options.forEach(o => { optMap[o.id] = getOptionColor(topic, o); });

    const cardTop = topY + (format === 'story' ? 116 : 86);
    const songCardH = monthlySong ? (format === 'story' ? 148 : 112) : 0;
    const songGap = monthlySong ? (format === 'story' ? 28 : 18) : 0;
    const footerH = (format === 'story' ? 215 : 132) + songCardH + songGap;
    const cardH = H - cardTop - footerH;
    const cardW = W - pad * 2;

    // Subtle camera micro-shake on Slam impact + smooth intro entrance
    const shakeX = (animState && animState.shakeX) || 0;
    const shakeY = (animState && animState.shakeY) || 0;
    const introAlpha = (animState && typeof animState.introAlpha === 'number') ? animState.introAlpha : 1;
    if (shakeX || shakeY) ctx.translate(shakeX, shakeY);
    if (introAlpha < 1) ctx.globalAlpha = Math.max(0.05, introAlpha);

    ctx.fillStyle = theme.surface;
    fillRoundRect(ctx, pad, cardTop, cardW, cardH, 28);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (scope === 'collage') {
      const mMeta = MEDIA_META[topic.mediaType || 'none'] || MEDIA_META.none;
      const shelfItems = animState
        ? animState.collageItems
        : getPosterCollageItems(topic, year).slice(0, format === 'story' ? 12 : 8);
      const tlStyle = (animState && animState.style) || 'pop';
      const innerPad = 36;
      const availW = cardW - innerPad * 2;
      const availH = cardH - innerPad * 2;
      if (!shelfItems.length) {
        const rangeVal = document.getElementById('poster-collage-range')?.value || 'year';
        const orderVal = document.getElementById('poster-collage-order')?.value || 'top';
        ctx.fillStyle = theme.muted;
        ctx.font = `700 28px ${font}`;
        ctx.textAlign = 'center';
        const emptyLine = orderVal === 'custom'
          ? 'Tap covers above to pick your custom collage!'
          : (rangeVal === 'year'
            ? `Log some ${topic.name} covers to build your ${year} collage!`
            : `No ${topic.name} logged in ${FULL_MONTHS[Number(rangeVal)]} ${year} yet.`);
        ctx.fillText(emptyLine, pad + cardW / 2, cardTop + cardH / 2 - 14);
        ctx.textAlign = 'left';
      } else {
        const cols = shelfItems.length <= 2 ? shelfItems.length : (shelfItems.length <= 4 ? 2 : (format === 'story' ? 3 : 4));
        const rows = Math.ceil(shelfItems.length / cols);
        const gap = 22;
        const captionH = 54;
        const maxTileW = (availW - gap * (cols - 1)) / cols;
        const maxTileH = (availH - gap * (rows - 1)) / rows - captionH;
        const aspect = mMeta.portrait ? (2 / 3) : 1;
        let coverW = maxTileW;
        let coverH = coverW / aspect;
        if (coverH > maxTileH) { coverH = maxTileH; coverW = coverH * aspect; }
        const tileH = coverH + captionH;
        const totalW = cols * coverW + (cols - 1) * gap;
        const totalH = rows * tileH + (rows - 1) * gap;
        const startX = pad + (cardW - totalW) / 2;
        const startY = cardTop + (cardH - totalH) / 2;

        // Clip inside card for smooth horizontal page-slide transitions on multi-page collages
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(pad + 4, cardTop + 4, cardW - 8, cardH - 8, 24);
        else ctx.rect(pad + 4, cardTop + 4, cardW - 8, cardH - 8);
        ctx.clip();
        if (animState && animState.pageSlideX) ctx.translate(animState.pageSlideX, 0);

        const tilts = [-0.052, 0.042, -0.036, 0.048, -0.044, 0.034, -0.048, 0.04, -0.032, 0.046, -0.038, 0.03];

        // Pass 1: Draw subtle empty slot placeholders underneath so active dropping/flipping cards never get covered by later slots!
        if (animState) {
          ctx.fillStyle = theme.empty;
          for (let i = 0; i < shelfItems.length; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const sx0 = startX + col * (coverW + gap);
            const sy0 = startY + row * (tileH + gap);
            fillRoundRect(ctx, sx0, sy0, coverW, coverH, 16);
          }
        }

        // Pass 2: Build painter's-order list — settled cards first, actively animating cards on top (newest highest in Z)
        const drawList = [];
        for (let i = 0; i < shelfItems.length; i++) {
          const orderIdx = (animState && tlStyle === 'wave' && animState.waveOrder)
            ? animState.waveOrder[i]
            : i;
          let tileProg = 1;
          if (animState) {
            const rawP = animState.revealItemsFloat - orderIdx;
            if (rawP <= 0) continue;
            tileProg = Math.min(1, rawP / 1.35);
          }
          drawList.push({ i, tileProg });
        }
        if (animState) {
          drawList.sort((a, b) => {
            const aAct = a.tileProg < 1 ? 1 : 0;
            const bAct = b.tileProg < 1 ? 1 : 0;
            if (aAct !== bAct) return aAct - bAct;
            if (aAct) return b.tileProg - a.tileProg; // higher altitude (smaller tileProg) drawn last = on top
            return a.i - b.i;
          });
        }

        for (let dIdx = 0; dIdx < drawList.length; dIdx++) {
          const { i, tileProg } = drawList[dIdx];
          const item = shelfItems[i];
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = startX + col * (coverW + gap);
          const y = startY + row * (tileH + gap);

          let img = null;
          if (animState && animState.collageImgMap) {
            img = animState.collageImgMap.get(item._animKey ?? i) || null;
          } else {
            const cached = item.photoKey ? await PhotoVault.get(item.photoKey) : null;
            img = await loadDataUrlImage(cached);
          }

          const cx = x + coverW / 2;
          const cy = y + coverH / 2;
          const hScore = parseHueletScore(item.grade, item.rating);
          const glowCol = hScore ? getHueletScoreColor(hScore) : theme.accent;

          ctx.save();

          // --- 5 DISTINCT SOCIAL ANIMATION STYLES ---
          let showCardBack = false;
          let slamFlashAlpha = 0;
          let slamImpactT = -1;
          let slamCaptionAlpha = 1;
          if (animState && tileProg < 1) {
            if (tlStyle === 'slam') {
              const impactP = 0.52;
              if (tileProg < impactP) {
                // Heavy gravity-accelerated Z-axis drop with slight tilt & shrinking air-shadow
                const dropT = easeInQuart(tileProg / impactP);
                const sc = 2.38 - 1.38 * dropT;
                const dropRot = ((i % 2 === 0 ? -1 : 1) * 0.075) * (1 - dropT);
                const liftY = -36 * (1 - dropT);
                ctx.globalAlpha = Math.min(1, (tileProg / impactP) * 1.9 + 0.14);
                ctx.translate(cx, cy + liftY);
                ctx.rotate(dropRot);
                ctx.scale(sc, sc);
                ctx.translate(-cx, -cy);
                ctx.shadowColor = `rgba(0,0,0,${(0.46 * (1 - dropT * 0.35)).toFixed(2)})`;
                ctx.shadowBlur = 54 * (1 - dropT) + 6;
                ctx.shadowOffsetY = 42 * (1 - dropT) + 4;
                slamCaptionAlpha = 0;
              } else {
                // Impact! Crisp squash + rebound, specular flash & expanding color shockwave
                slamImpactT = (tileProg - impactP) / (1 - impactP);
                const scX = slamImpactT < 0.32
                  ? 1 + 0.075 * Math.sin((slamImpactT / 0.32) * Math.PI)
                  : 1 - 0.025 * Math.sin(((slamImpactT - 0.32) / 0.68) * Math.PI) * (1 - slamImpactT);
                const scY = slamImpactT < 0.32
                  ? 1 - 0.09 * Math.sin((slamImpactT / 0.32) * Math.PI)
                  : 1 + 0.03 * Math.sin(((slamImpactT - 0.32) / 0.68) * Math.PI) * (1 - slamImpactT);
                slamFlashAlpha = Math.max(0, 1 - slamImpactT * 2.5) * 0.42;
                slamCaptionAlpha = easeOutCubic(Math.min(1, slamImpactT * 2.2));
                ctx.translate(cx, cy);
                ctx.scale(scX, scY);
                ctx.translate(-cx, -cy);
              }
            } else if (tlStyle === 'flip') {
              const cosVal = Math.cos(tileProg * Math.PI);
              const sx = Math.max(0.04, Math.abs(cosVal));
              showCardBack = tileProg < 0.5;
              ctx.translate(cx, cy);
              ctx.scale(sx, 1 + (1 - sx) * 0.04);
              ctx.translate(-cx, -cy);
            } else if (tlStyle === 'scrapbook') {
              const e = easeOutCubic(tileProg);
              const sc = 1.14 - 0.14 * e;
              const dy = -42 * (1 - e);
              const rot = tilts[i % tilts.length] * (1.8 - 0.8 * e);
              ctx.globalAlpha = Math.min(1, tileProg * 1.9);
              ctx.translate(cx, cy + dy);
              ctx.rotate(rot);
              ctx.scale(sc, sc);
              ctx.translate(-cx, -cy);
              ctx.shadowColor = 'rgba(0,0,0,0.28)';
              ctx.shadowBlur = 24;
              ctx.shadowOffsetY = 10;
            } else if (tlStyle === 'wave') {
              const e = easeOutCubic(tileProg);
              const sc = 0.88 + 0.12 * easeOutBack(tileProg);
              ctx.globalAlpha = Math.min(1, e * 1.4);
              ctx.translate(cx, cy);
              ctx.scale(sc, sc);
              ctx.translate(-cx, -cy);
              const halo = Math.sin(tileProg * Math.PI);
              if (halo > 0.05) {
                ctx.shadowColor = glowCol;
                ctx.shadowBlur = 38 * halo;
              }
            } else {
              // 'pop' — deliberate elastic spring-in
              const sc = 0.72 + 0.28 * easeOutBack(tileProg);
              const dy = (1 - easeOutCubic(tileProg)) * 22;
              ctx.globalAlpha = Math.min(1, tileProg * 1.65);
              ctx.translate(cx, cy + dy);
              ctx.scale(sc, sc);
              ctx.translate(-cx, -cy);
            }
          } else if (animState && tlStyle === 'scrapbook') {
            // Keep tactile hand-placed micro-tilt once settled!
            ctx.translate(cx, cy);
            ctx.rotate(tilts[i % tilts.length] * 0.7);
            ctx.translate(-cx, -cy);
            ctx.shadowColor = 'rgba(0,0,0,0.20)';
            ctx.shadowBlur = 16;
            ctx.shadowOffsetY = 7;
          }

          if (showCardBack) {
            ctx.fillStyle = theme.surface2;
            fillRoundRect(ctx, x, y, coverW, coverH, 16);
            ctx.strokeStyle = glowCol + '66';
            ctx.lineWidth = 2.5;
            strokeRoundRect(ctx, x, y, coverW, coverH, 16);
            drawHueletMark(ctx, cx - 24, cy - 24, 48, theme.surface);
            ctx.restore();
            continue;
          }

          if (img) {
            ctx.save();
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, coverW, coverH, 16);
            else ctx.rect(x, y, coverW, coverH);
            ctx.clip();
            const ir = img.width / img.height;
            const cr = coverW / coverH;
            let sx = 0, sy = 0, sw = img.width, sh = img.height;
            if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
            else { sh = img.width / cr; sy = Math.round((img.height - sh) * 0.14); }
            ctx.drawImage(img, sx, sy, sw, sh, x, y, coverW, coverH);
            ctx.restore();
          } else {
            ctx.fillStyle = theme.surface2;
            fillRoundRect(ctx, x, y, coverW, coverH, 16);
            ctx.fillStyle = theme.text;
            ctx.font = `700 22px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(item.title.slice(0, 16), x + coverW / 2, y + coverH / 2 - 12);
            ctx.textAlign = 'left';
          }

          // Clear shadow before text/badge so captions stay razor sharp
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;

          // Slam Impact Visual Punch: brief specular hit flash + expanding Huelet-colored shockwave ring
          if (slamFlashAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = slamFlashAlpha;
            ctx.fillStyle = '#ffffff';
            fillRoundRect(ctx, x, y, coverW, coverH, 16);
            ctx.restore();
          }
          if (slamImpactT >= 0 && slamImpactT < 0.95) {
            const ringAlpha = Math.pow(1 - slamImpactT, 1.75) * 0.85;
            if (ringAlpha > 0.02) {
              const exp = easeOutCubic(slamImpactT) * 28;
              ctx.save();
              ctx.globalAlpha = ringAlpha;
              ctx.strokeStyle = glowCol;
              ctx.lineWidth = Math.max(2, (1 - slamImpactT) * 8);
              strokeRoundRect(ctx, x - exp, y - exp, coverW + exp * 2, coverH + exp * 2, 16 + exp * 0.35);
              ctx.restore();
            }
          }

          // Huelet Score badge on cover top-right
          if (hScore || item.opt) {
            const bTxt = hScore ? `${hScore}/5` : item.opt.label.slice(0, 7);
            ctx.font = `800 18px ${font}`;
            const bw = ctx.measureText(bTxt).width + 22;
            const bh = 30;
            const pBadgeBg = hScore ? getHueletScoreColor(hScore) : getOptionColor(topic, item.opt);
            ctx.fillStyle = pBadgeBg;
            fillRoundRect(ctx, x + coverW - bw - 10, y + 10, bw, bh, 15);
            ctx.fillStyle = contrastTextColor(pBadgeBg);
            ctx.textAlign = 'center';
            ctx.fillText(bTxt, x + coverW - bw / 2 - 10, y + 16);
            ctx.textAlign = 'left';
          }

          // Title + Creator/Date caption below cover (clamped cleanly to coverW; fades in on Slam impact)
          if (slamCaptionAlpha > 0.02) {
            const prevCapAlpha = ctx.globalAlpha;
            ctx.globalAlpha = prevCapAlpha * slamCaptionAlpha;
            ctx.fillStyle = theme.text;
            ctx.font = `700 20px ${font}`;
            const fitTitle = wrapCanvasLines(ctx, item.title, coverW - 4, 1)[0] || item.title.slice(0, 18);
            ctx.fillText(fitTitle, x + 2, y + coverH + 10);
            ctx.fillStyle = theme.muted;
            ctx.font = `600 16px ${font}`;
            const rawSub = item.creator || formatDateSpan(item.firstDateKey, item.latestDateKey);
            const fitSub = wrapCanvasLines(ctx, rawSub, coverW - 4, 1)[0] || rawSub.slice(0, 20);
            ctx.fillText(fitSub, x + 2, y + coverH + 34);
            ctx.globalAlpha = prevCapAlpha;
          }
          ctx.restore();
        }
        ctx.restore();
      }
    } else if (scope === 'partner' && partnerForPoster) {
      // Side-by-side Split Partner Vibe Match Mosaic (Left: You · Right: Partner)
      const innerPadX = format === 'story' ? 42 : 34;
      const innerPadY = format === 'story' ? 38 : 26;
      const badgeStripH = format === 'story' ? 68 : 52;
      const headerH = 38;
      const dayLblW = 36;

      // Top Vibe Match Highlight Pill (animates smoothly from painting -> rolled-up Vibe Match % finale!)
      const myName = (state.prefs.displayName || 'You').trim() || 'You';
      let vibeTxt = `${myName.toUpperCase()}  +  ${partnerForPoster.name.toUpperCase()}`;
      let pillGlow = false;
      if (animState && animState.vibeReveal <= 0) {
        const mLabel = animState.currentMonthLabel ? `  ·  ${animState.currentMonthLabel.toUpperCase()}` : '';
        vibeTxt = `PAINTING ${myName.toUpperCase()} + ${partnerForPoster.name.toUpperCase()}${mLabel}`;
      } else if (partnerMetrics && partnerMetrics.vibeMatch !== null) {
        const easeV = animState ? easeOutCubic(animState.vibeReveal) : 1;
        const pctShow = Math.round(partnerMetrics.vibeMatch * easeV);
        const streakShow = Math.round(partnerMetrics.sharedStreak * easeV);
        vibeTxt = `${pctShow}% VIBE MATCH   ·   ${streakShow}d SHARED STREAK`;
        pillGlow = Boolean(animState && animState.vibeReveal > 0.25);
      }

      ctx.fillStyle = pillGlow ? theme.accent + '22' : theme.surface2;
      fillRoundRect(ctx, pad + innerPadX, cardTop + innerPadY, cardW - innerPadX * 2, badgeStripH, 16);
      if (pillGlow) {
        ctx.strokeStyle = theme.accent + '88';
        ctx.lineWidth = 2;
        strokeRoundRect(ctx, pad + innerPadX, cardTop + innerPadY, cardW - innerPadX * 2, badgeStripH, 16);
      }
      ctx.fillStyle = theme.accent;
      ctx.font = `800 ${format === 'story' ? 24 : 19}px ${font}`;
      ctx.textAlign = 'center';
      ctx.fillText(vibeTxt, pad + cardW / 2, cardTop + innerPadY + (format === 'story' ? 20 : 16));

      const gridTop = cardTop + innerPadY + badgeStripH + 18;
      const availW = cardW - innerPadX * 2 - dayLblW;
      const availH = (cardTop + cardH - innerPadY) - gridTop - headerH;
      const gapX = format === 'story' ? 10 : 8;
      const gapY = format === 'story' ? 9 : 6;
      const cellW = (availW - gapX * 11) / 12;
      const cellH = Math.min((availH - gapY * 30) / 31, cellW * 1.15);
      const totalGridH = cellH * 31 + gapY * 30;
      const startX = pad + innerPadX + dayLblW;
      const startY = gridTop + headerH + (availH - totalGridH) / 2;

      ctx.fillStyle = theme.muted;
      ctx.font = `700 ${format === 'story' ? 21 : 17}px ${font}`;
      ctx.textAlign = 'center';
      for (let m = 0; m < 12; m++) {
        ctx.fillText(MONTHS_ABBR[m], startX + m * (cellW + gapX) + cellW / 2, gridTop + 4);
      }

      const r = pixelStyle === 'square' ? 0 : Math.min(cellW, cellH) * 0.24;
      const partnerSpan = (animState && animState.cellSpan) || 3.5;
      const partnerStyle = (animState && animState.style) || 'pop';
      const activePartnerCells = [];

      const drawPartnerSplitCell = (x, y, leftCol, rightCol, revealProg, isAnim, seed) => {
        ctx.save();
        if (isAnim) {
          const cx = x + cellW / 2;
          const cy = y + cellH / 2;
          if (partnerStyle === 'slam') {
            const imp = 0.52;
            const sc = revealProg < imp
              ? (2.4 - 1.4 * easeInQuart(revealProg / imp))
              : (1 - 0.1 * Math.sin(Math.min(1, (revealProg - imp) / 0.25) * Math.PI));
            ctx.translate(cx, cy);
            ctx.scale(sc, sc);
            ctx.translate(-cx, -cy);
          } else if (partnerStyle === 'flip') {
            const sy = Math.max(0.06, Math.abs(Math.cos(revealProg * Math.PI)));
            ctx.translate(cx, cy);
            ctx.scale(1 + (1 - sy) * 0.12, sy);
            ctx.translate(-cx, -cy);
            if (revealProg < 0.5) { leftCol = theme.surface2; rightCol = theme.surface2; }
          } else if (partnerStyle === 'scrapbook') {
            const e = easeOutCubic(revealProg);
            ctx.globalAlpha = Math.min(1, revealProg * 2);
            ctx.translate(cx, cy - 48 * (1 - e));
            ctx.rotate((seed % 2 === 0 ? -1 : 1) * 0.55 * (1 - e));
            ctx.scale(1.4 - 0.4 * e, 1.4 - 0.4 * e);
            ctx.translate(-cx, -cy);
          } else if (partnerStyle === 'wave') {
            const crest = Math.sin(revealProg * Math.PI);
            ctx.translate(cx, cy - crest * 12);
            ctx.scale(1 + crest * 0.38, 1 + crest * 0.38);
            ctx.translate(-cx, -cy);
            ctx.shadowColor = leftCol !== theme.empty ? leftCol : rightCol;
            ctx.shadowBlur = 24 * crest;
          } else {
            const sc = 0.15 + 0.85 * easeOutBack(revealProg);
            ctx.translate(cx, cy);
            ctx.scale(sc, sc);
            ctx.translate(-cx, -cy);
          }
        }

        if (pixelStyle === 'circle') {
          const rad = Math.min(cellW / 4.4, cellH / 2.3);
          const cy = y + cellH / 2;
          ctx.fillStyle = leftCol;
          ctx.beginPath(); ctx.arc(x + cellW * 0.31, cy, rad, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = rightCol;
          ctx.beginPath(); ctx.arc(x + cellW * 0.69, cy, rad, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.save();
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x, y, cellW, cellH, r);
          else ctx.rect(x, y, cellW, cellH);
          ctx.clip();
          ctx.fillStyle = leftCol;
          ctx.fillRect(x, y, cellW / 2, cellH);
          ctx.fillStyle = rightCol;
          ctx.fillRect(x + cellW / 2, y, cellW / 2 + 1, cellH);
          ctx.fillStyle = theme.bg;
          ctx.fillRect(x + cellW / 2 - 0.75, y, 1.5, cellH);
          ctx.restore();
        }
        ctx.restore();
      };

      for (let d = 1; d <= 31; d++) {
        const y = startY + (d - 1) * (cellH + gapY);
        if (d === 1 || d % 5 === 0 || d === 31) {
          ctx.fillStyle = theme.muted;
          ctx.font = `700 ${format === 'story' ? 17 : 13}px ${font}`;
          ctx.textAlign = 'right';
          ctx.fillText(String(d), startX - 10, y + cellH * 0.16);
        }
        for (let m = 0; m < 12; m++) {
          const x = startX + m * (cellW + gapX);
          if (!isValidDate(year, m, d)) continue;
          const dk = formatDateKey(m, d);
          const myEntry = getEntry(topic.id, year, dk);
          const myAtoms = resolveDayVisualAtoms(topic, myEntry, optMap, theme);
          const pDet = getPartnerDayDetails(partnerForPoster, dk, theme);

          let revealProg = 1;
          let isRevealed = true;
          if (animState && animState.revealKeyOrder) {
            const ord = animState.revealKeyOrder.get(dk);
            if (ord !== undefined) {
              const delta = animState.revealFloat - ord;
              if (delta <= 0) { isRevealed = false; revealProg = 0; }
              else revealProg = Math.min(1, delta / partnerSpan);
            }
          }

          const hasData = myAtoms.length || (pDet && pDet.hasActivity);
          const leftCol = (isRevealed && myAtoms.length) ? myAtoms[0].color : theme.empty;
          const rightCol = (isRevealed && pDet && pDet.primaryColor) ? pDet.primaryColor : theme.empty;
          if (isRevealed && revealProg < 1 && hasData) {
            drawPartnerSplitCell(x, y, theme.empty, theme.empty, 1, false, 0);
            activePartnerCells.push({ x, y, leftCol, rightCol, revealProg, seed: m * 31 + d });
          } else {
            drawPartnerSplitCell(x, y, leftCol, rightCol, 1, false, 0);
          }
        }
      }
      // Pass 2: Draw actively animating partner cells on top!
      activePartnerCells.sort((a, b) => b.revealProg - a.revealProg);
      activePartnerCells.forEach(c => drawPartnerSplitCell(c.x, c.y, c.leftCol, c.rightCol, c.revealProg, true, c.seed));
      ctx.textAlign = 'left';
    } else if (scope === 'year') {
      const innerPadX = 44, innerPadY = 38, dayColW = 42, headerH = 36;
      const gridW = cardW - innerPadX * 2 - dayColW;
      const gridH = cardH - innerPadY * 2 - headerH;
      const gapX = 10, gapY = format === 'story' ? 8 : 5;
      const cellW = (gridW - gapX * 11) / 12;
      const cellH = (gridH - gapY * 30) / 31;
      const startX = pad + innerPadX + dayColW;
      const startY = cardTop + innerPadY + headerH;

      ctx.fillStyle = theme.muted;
      ctx.font = `700 ${format === 'story' ? 22 : 18}px ${font}`;
      ctx.textAlign = 'center';
      for (let m = 0; m < 12; m++) {
        ctx.fillText(MONTHS_ABBR[m], startX + m * (cellW + gapX) + cellW / 2, cardTop + innerPadY + 2);
      }

      const yearSpan = (animState && animState.cellSpan) || 3.5;
      const yearStyle = (animState && animState.style) || 'pop';
      const activeYearCells = [];

      for (let d = 1; d <= 31; d++) {
        const y = startY + (d - 1) * (cellH + gapY);
        if (d === 1 || d % 5 === 0 || d === 31) {
          ctx.fillStyle = theme.muted;
          ctx.font = `700 ${format === 'story' ? 18 : 14}px ${font}`;
          ctx.textAlign = 'right';
          ctx.fillText(String(d), startX - 12, y + cellH * 0.18);
        }
        for (let m = 0; m < 12; m++) {
          const x = startX + m * (cellW + gapX);
          if (!isValidDate(year, m, d)) continue;
          const dk = formatDateKey(m, d);
          const entry = getEntry(topic.id, year, dk);
          let cols = resolveDayVisualAtoms(topic, entry, optMap, theme).map(a => a.color);
          let cellProg = 1;

          if (animState && animState.revealKeyOrder && cols.length) {
            const ord = animState.revealKeyOrder.get(dk);
            if (ord !== undefined) {
              const delta = animState.revealFloat - ord;
              if (delta <= 0) {
                cols = [];
              } else if (delta < yearSpan) {
                cellProg = delta / yearSpan;
              }
            }
          }

          if (cols.length && cellProg < 1) {
            // Pass 1 placeholder underneath; defer flying/glowing pixel to Pass 2 so it renders cleanly on top!
            drawPosterCell(ctx, x, y, cellW, cellH, [], theme, pixelStyle);
            activeYearCells.push({ x, y, cols, cellProg, seed: m * 31 + d });
          } else {
            drawPosterCell(ctx, x, y, cellW, cellH, cols, theme, pixelStyle);
          }
        }
      }
      // Pass 2: Active animating pixels drawn on top (highest altitude last)
      activeYearCells.sort((a, b) => b.cellProg - a.cellProg);
      activeYearCells.forEach(c => {
        drawStyledPosterCell(ctx, c.x, c.y, cellW, cellH, c.cols, theme, pixelStyle, c.cellProg, yearStyle, c.seed);
      });
      ctx.textAlign = 'left';
    } else {
      const innerPad = format === 'story' ? 48 : 36;
      const headerH = 44;
      const firstDow = getMonthStartOffset(year, monthIdx);
      const totalDays = new Date(year, monthIdx + 1, 0).getDate();
      const totalRows = Math.ceil((firstDow + totalDays) / 7);
      const availW = cardW - innerPad * 2;
      const availH = cardH - innerPad * 2 - headerH;
      const gap = format === 'story' ? 16 : 12;
      const cellSize = Math.min((availW - gap * 6) / 7, (availH - gap * (totalRows - 1)) / totalRows);
      const blockW = cellSize * 7 + gap * 6;
      const blockH = cellSize * totalRows + gap * (totalRows - 1);
      const startX = pad + (cardW - blockW) / 2;
      const startY = cardTop + innerPad + headerH + (availH - blockH) / 2;

      ctx.fillStyle = theme.muted;
      ctx.font = `700 ${format === 'story' ? 24 : 20}px ${font}`;
      ctx.textAlign = 'center';
      const posterWdOrder = getWeekdayOrder();
      for (let c = 0; c < 7; c++) {
        ctx.fillText(WEEKDAYS[posterWdOrder[c]], startX + c * (cellSize + gap) + cellSize / 2, cardTop + innerPad);
      }

      const monthSpan = (animState && animState.cellSpan) || 2.6;
      const monthStyle = (animState && animState.style) || 'pop';
      const activeMonthCells = [];

      const drawMonthDayNum = (x, y, d, cols) => {
        ctx.fillStyle = cols.length === 1 ? contrastTextColor(cols[0]) : theme.muted;
        ctx.globalAlpha = cols.length === 1 ? 0.92 : 0.72;
        ctx.font = `700 ${Math.round(cellSize * 0.2)}px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText(String(d), x + cellSize / 2, y + (cols.length > 1 ? 6 : cellSize / 2 - cellSize * 0.11));
        ctx.globalAlpha = 1;
      };

      for (let d = 1; d <= totalDays; d++) {
        const slot = firstDow + d - 1;
        const x = startX + (slot % 7) * (cellSize + gap);
        const y = startY + Math.floor(slot / 7) * (cellSize + gap);
        const dk = formatDateKey(monthIdx, d);
        const entry = getEntry(topic.id, year, dk);
        let cols = resolveDayVisualAtoms(topic, entry, optMap, theme).map(a => a.color);
        let cellProg = 1;

        if (animState && animState.revealKeyOrder && cols.length) {
          const ord = animState.revealKeyOrder.get(dk);
          if (ord !== undefined) {
            const delta = animState.revealFloat - ord;
            if (delta <= 0) {
              cols = [];
            } else if (delta < monthSpan) {
              cellProg = delta / monthSpan;
            }
          }
        }

        if (cols.length && cellProg < 1) {
          drawPosterCell(ctx, x, y, cellSize, cellSize, [], theme, pixelStyle);
          activeMonthCells.push({ x, y, d, cols, cellProg });
        } else {
          drawPosterCell(ctx, x, y, cellSize, cellSize, cols, theme, pixelStyle);
          drawMonthDayNum(x, y, d, cols);
        }
      }
      activeMonthCells.sort((a, b) => b.cellProg - a.cellProg);
      activeMonthCells.forEach(c => {
        drawStyledPosterCell(ctx, c.x, c.y, cellSize, cellSize, c.cols, theme, pixelStyle, c.cellProg, monthStyle, c.d);
        if (c.cellProg > 0.55 || monthStyle !== 'flip') drawMonthDayNum(c.x, c.y, c.d, c.cols);
      });
      ctx.textAlign = 'left';
    }

    // Song of the Month Banner on Monthly Wrap-Up Poster (smooth finale slide-up during timelapse!)
    let nextY = cardTop + cardH + (format === 'story' ? 28 : 18);
    if (monthlySong) {
      const songEase = animState ? easeOutCubic(animState.songReveal ?? 1) : 1;
      if (songEase > 0.01) {
        ctx.save();
        ctx.globalAlpha = songEase;
        const slideDy = (1 - songEase) * 28;
        ctx.translate(0, slideDy);

        ctx.fillStyle = theme.surface;
        fillRoundRect(ctx, pad, nextY, cardW, songCardH, 22);
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 2;
        ctx.stroke();

        const artSize = songCardH - 28;
        const artX = pad + 18;
        const artY = nextY + 14;
        let artImg = null;
        if (animState && 'songImg' in animState) {
          artImg = animState.songImg;
        } else {
          const aKey = songArtKey(year, monthIdx);
          const cachedArt = PhotoVault.keys.has(aKey) ? await PhotoVault.get(aKey) : null;
          artImg = await loadDataUrlImage(cachedArt);
        }

        if (artImg) {
          ctx.save();
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(artX, artY, artSize, artSize, 14);
          else ctx.rect(artX, artY, artSize, artSize);
          ctx.clip();
          ctx.drawImage(artImg, artX, artY, artSize, artSize);
          ctx.restore();
        } else {
          ctx.fillStyle = theme.surface2;
          fillRoundRect(ctx, artX, artY, artSize, artSize, 14);
          ctx.fillStyle = theme.accent;
          ctx.font = `800 ${Math.round(artSize * 0.45)}px ${font}`;
          ctx.textAlign = 'center';
          ctx.fillText('♫', artX + artSize / 2, artY + artSize * 0.25);
          ctx.textAlign = 'left';
        }

        const tx = artX + artSize + 22;
        const plat = detectMusicPlatform(monthlySong.url);
        ctx.fillStyle = theme.accent;
        ctx.font = `800 ${format === 'story' ? 18 : 15}px ${font}`;
        ctx.fillText(`♫  SONG OF ${FULL_MONTHS[monthIdx].toUpperCase()}`, tx, nextY + (format === 'story' ? 22 : 16));

        ctx.fillStyle = theme.text;
        ctx.font = `800 ${format === 'story' ? 32 : 25}px ${font}`;
        ctx.fillText((monthlySong.title || '').slice(0, 34), tx, nextY + (format === 'story' ? 52 : 40));

        ctx.fillStyle = theme.muted;
        ctx.font = `600 ${format === 'story' ? 22 : 18}px ${font}`;
        ctx.fillText((monthlySong.artist || plat.label).slice(0, 38), tx, nextY + (format === 'story' ? 94 : 72));

        // Platform Pill on right
        const pillLabel = plat.label;
        ctx.font = `700 ${format === 'story' ? 18 : 15}px ${font}`;
        const pw = ctx.measureText(pillLabel).width + 32;
        const ph = format === 'story' ? 36 : 30;
        const px = pad + cardW - pw - 22;
        const py = nextY + (songCardH - ph) / 2;
        ctx.fillStyle = plat.color || theme.accent;
        fillRoundRect(ctx, px, py, pw, ph, ph / 2);
        ctx.fillStyle = plat.color ? plat.text : theme.bg;
        ctx.textAlign = 'center';
        ctx.fillText(pillLabel, px + pw / 2, py + (format === 'story' ? 8 : 6));
        ctx.textAlign = 'left';
        ctx.restore();
      }
      nextY += songCardH + (format === 'story' ? 26 : 16);
    }

    // Legend Strip (uses scope-accurate counts: month counts for Single Month, shelf counts for Collage, year counts for Full Year!)
    const legendCounts = {};
    topic.options.forEach(o => { legendCounts[o.id] = 0; });
    if (scope === 'month') {
      const totalDaysM = new Date(year, monthIdx + 1, 0).getDate();
      for (let d = 1; d <= totalDaysM; d++) {
        const e = getEntry(topic.id, year, formatDateKey(monthIdx, d));
        (e.colors || []).forEach(cid => { if (legendCounts[cid] !== undefined) legendCounts[cid]++; });
      }
    } else if (scope === 'collage') {
      getPosterCollageItems(topic, year).forEach(it => {
        if (it.optId && legendCounts[it.optId] !== undefined) legendCounts[it.optId]++;
      });
    } else {
      topic.options.forEach(o => { legendCounts[o.id] = stats.counts[o.id] || 0; });
    }

    let lx = pad;
    let ly = nextY;
    const slamActiveOpt = animState && animState.activeSlamOptId;
    const slamShownOpts = animState && animState.slamRevealedOptIds;
    ctx.font = `600 ${format === 'story' ? 22 : 18}px ${font}`;
    topic.options.forEach(opt => {
      const txt = `${opt.label} (${legendCounts[opt.id] || 0})`;
      const tw = ctx.measureText(txt).width + 40;
      if (lx + tw > W - pad) { lx = pad; ly += format === 'story' ? 36 : 28; }
      const isSlamActive = Boolean(slamActiveOpt && slamActiveOpt === opt.id);
      const isSlamPending = Boolean(slamShownOpts && !slamShownOpts.has(opt.id));
      ctx.save();
      if (isSlamPending) ctx.globalAlpha = 0.34;
      const optCol = getOptionColor(topic, opt);
      ctx.fillStyle = optCol;
      if (isSlamActive) {
        ctx.shadowColor = optCol;
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(lx + 8, ly + 10, isSlamActive ? 10.5 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = isSlamActive ? optCol : theme.text;
      if (isSlamActive) ctx.font = `800 ${format === 'story' ? 22 : 18}px ${font}`;
      ctx.fillText(txt, lx + 24, ly);
      ctx.restore();
      lx += tw + 12;
    });

    ctx.fillStyle = theme.muted;
    ctx.font = `700 ${format === 'story' ? 18 : 15}px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText(`MADE WITH HUELET  ·  ${year}  ·  100% OFFLINE`, W / 2, H - (format === 'story' ? 48 : 30));
    ctx.textAlign = 'left';
  }

  let posterTitleEditedByUser = false;

  function defaultPosterTitle(topic) {
    const scope = document.getElementById('poster-scope').value;
    const monthIdx = Number(document.getElementById('poster-month-select').value || 0);
    if (scope === 'partner') {
      const p = getActivePartner() || state.partners.find(sp => sp.year === state.currentYear) || state.partners[0];
      const me = (state.prefs.displayName || 'You').trim() || 'You';
      return p ? `${me} + ${p.name} · ${state.currentYear}` : `${state.currentYear} · Partner Match`;
    }
    if (scope === 'month') return `${FULL_MONTHS[monthIdx]} ${state.currentYear} · ${topic.name}`;
    if (scope === 'collage') {
      const rangeVal = document.getElementById('poster-collage-range')?.value || 'year';
      if (rangeVal !== 'year') return `${FULL_MONTHS[Number(rangeVal)]} ${state.currentYear} · ${topic.name}`;
    }
    return `${state.currentYear} · ${topic.name}`;
  }

  function syncPosterScopeUI() {
    const scope = document.getElementById('poster-scope').value;
    document.getElementById('poster-month-row').style.display = scope === 'month' ? 'grid' : 'none';
    const collageRow = document.getElementById('poster-collage-controls');
    if (collageRow) collageRow.style.display = scope === 'collage' ? 'grid' : 'none';
    renderPosterCustomPicker();
  }

  function updatePosterPrimaryButton() {
    const btn = document.getElementById('poster-primary-btn');
    if (!btn || timelapseRecording) return;
    btn.textContent = timelapseStyle === 'none' ? 'Share / Save Image' : 'Export Video';
  }

  function syncTimelapseStylePills() {
    document.querySelectorAll('#tl-style-pills .tl-style-pill').forEach(b => {
      b.classList.toggle('active', b.dataset.style === timelapseStyle);
    });
    updatePosterPrimaryButton();
  }

  function openPosterStudio(opts = {}) {
    populatePosterMonthSelect();
    const topic = getActiveTopic();
    const collageOpt = document.getElementById('poster-scope-collage');
    const partnerOpt = document.getElementById('poster-scope-partner');
    const scopeSel = document.getElementById('poster-scope');
    const isMedia = isMediaTopic(topic);
    const hasPartner = state.partners && state.partners.length > 0;

    collageOpt.disabled = !isMedia;
    collageOpt.style.display = isMedia ? '' : 'none';
    partnerOpt.disabled = !hasPartner;
    partnerOpt.style.display = hasPartner ? '' : 'none';

    if (opts.scope) {
      scopeSel.value = opts.scope;
    } else if (getActivePartner()) {
      scopeSel.value = 'partner';
    } else if (isMedia && viewMode === 'shelf') {
      scopeSel.value = 'collage';
    } else if (!isMedia && scopeSel.value === 'collage') {
      scopeSel.value = 'year';
    } else if (!hasPartner && scopeSel.value === 'partner') {
      scopeSel.value = 'year';
    }

    if (typeof opts.monthIndex === 'number') {
      document.getElementById('poster-month-select').value = String(opts.monthIndex);
    }

    posterTitleEditedByUser = false;
    timelapseStyle = 'none';
    syncTimelapseStylePills();
    clearTimelapsePreview();
    syncPosterScopeUI();
    document.getElementById('poster-title-input').value = defaultPosterTitle(topic);
    updatePosterSongStrip();
    openModal('poster-modal');
    renderPosterCanvas();
  }

  document.getElementById('poster-btn').onclick = () => openPosterStudio();

  document.getElementById('poster-edit-song-btn').onclick = () => {
    const monthIdx = Number(document.getElementById('poster-month-select').value || 0);
    openSongModal(state.currentYear, monthIdx, 'poster');
  };

  ['poster-format', 'poster-scope', 'poster-month-select', 'poster-collage-range', 'poster-collage-order'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.onchange = () => {
      clearTimelapsePreview();
      syncPosterScopeUI();
      if (!posterTitleEditedByUser) {
        document.getElementById('poster-title-input').value = defaultPosterTitle(getActiveTopic());
      }
      updatePosterSongStrip();
      renderPosterCanvas();
    };
  });
  document.getElementById('poster-custom-clear-btn').onclick = () => {
    clearTimelapsePreview();
    posterCustomPickedKeys = [];
    renderPosterCustomPicker();
    renderPosterCanvas();
  };
  document.getElementById('poster-title-input').oninput = () => {
    clearTimelapsePreview();
    posterTitleEditedByUser = true;
    renderPosterCanvas();
  };

  function downloadPosterPng() {
    const canvas = document.getElementById('poster-canvas');
    const topic = getActiveTopic();
    const slug = topic.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `huelet-${state.currentYear}-${slug}.png`;
    a.click();
    showToast('Poster PNG downloaded!');
  }

  // =========================================================
  // ANIMATED TIMELAPSE VIDEO PREVIEW & EXPORT (100% Client-Side)
  // =========================================================
  let timelapseRecording = false;
  let timelapsePreview = null;
  let timelapseStyle = 'none'; // 'none' | 'pop' | 'slam' | 'flip' | 'scrapbook' | 'wave'
  let tlStylePreviewToken = 0;
  let tlStylePreviewRaf = null;
  let tlStylePreviewActive = false;
  const tlLiveImgCache = new Map();
  const TL_STYLE_LABELS = {
    pop: 'Pop',
    slam: 'Slam',
    flip: 'Flip',
    scrapbook: 'Scrapbook',
    wave: 'Wave'
  };

  function cancelTimelapseStylePreview() {
    tlStylePreviewToken++;
    tlStylePreviewActive = false;
    if (tlStylePreviewRaf) {
      cancelAnimationFrame(tlStylePreviewRaf);
      tlStylePreviewRaf = null;
    }
    try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {}
    const badge = document.getElementById('tl-preview-badge');
    if (badge) badge.style.display = 'none';
  }

  async function loadCachedLivePreviewImg(key, loader) {
    if (key && tlLiveImgCache.has(key)) return tlLiveImgCache.get(key);
    const img = await loader();
    if (key) tlLiveImgCache.set(key, img);
    return img;
  }

  async function playTimelapseStylePreview() {
    if (timelapseRecording) return;
    clearTimelapsePreview();
    const myToken = ++tlStylePreviewToken;
    const style = timelapseStyle || 'pop';
    const topic = getActiveTopic();
    const year = state.currentYear;
    const format = document.getElementById('poster-format').value;
    const scope = document.getElementById('poster-scope').value;
    const monthIdx = Number(document.getElementById('poster-month-select').value || 0);
    const yearData = (state.entries[topic.id] || {})[year] || {};
    const validIds = new Set(topic.options.map(o => o.id));
    const badge = document.getElementById('tl-preview-badge');

    const showBadge = () => {
      if (!badge || myToken !== tlStylePreviewToken) return;
      badge.textContent = `Preview · ${TL_STYLE_LABELS[style] || style}`;
      badge.style.display = 'inline-flex';
    };

    const runLoop = (durationMs, renderAtMs) => new Promise((resolve) => {
      const startTs = performance.now();
      const step = async (now) => {
        if (myToken !== tlStylePreviewToken) { resolve(false); return; }
        const elapsed = Math.min(durationMs, Math.max(0, now - startTs));
        await renderAtMs(elapsed);
        if (myToken !== tlStylePreviewToken) { resolve(false); return; }
        if (elapsed >= durationMs) {
          resolve(true);
          return;
        }
        tlStylePreviewRaf = requestAnimationFrame(step);
      };
      tlStylePreviewRaf = requestAnimationFrame(step);
    });

    tlStylePreviewActive = true;
    showBadge();

    try {
      if (scope === 'collage') {
        const perPage = format === 'story' ? 12 : 8;
        const allItems = getPosterCollageItems(topic, year).slice(0, 36).map((it, idx) => ({ ...it, _animKey: idx }));
        const pageItems = allItems.slice(0, perPage);
        if (!pageItems.length) {
          cancelTimelapseStylePreview();
          const orderVal = document.getElementById('poster-collage-order')?.value || 'top';
          showToast(orderVal === 'custom'
            ? 'Tap at least 1 cover above to preview'
            : `No ${topic.name} covers in this range to preview`);
          await renderPosterCanvas(null);
          return;
        }

        const collageImgMap = new Map();
        await Promise.all(pageItems.map(async (it) => {
          const cacheKey = it.photoKey || it.coverUrl || '';
          const img = await loadCachedLivePreviewImg(cacheKey, async () => {
            const cached = it.photoKey ? await PhotoVault.get(it.photoKey) : null;
            return cached ? await loadDataUrlImage(cached) : await loadCanvasSafeImage(it.coverUrl || '');
          });
          collageImgMap.set(it._animKey, img);
        }));
        if (myToken !== tlStylePreviewToken) return;

        const cols = pageItems.length <= 2 ? pageItems.length : (pageItems.length <= 4 ? 2 : (format === 'story' ? 3 : 4));
        const indexed = pageItems.map((_, idx) => ({ idx, diag: (idx % cols) + Math.floor(idx / cols) * 1.15 }));
        indexed.sort((a, b) => a.diag - b.diag || a.idx - b.idx);
        const waveOrder = new Array(pageItems.length);
        indexed.forEach((o, r) => { waveOrder[o.idx] = r; });

        const totalPages = Math.max(1, Math.ceil(allItems.length / perPage));
        const introMs = 150;
        const paintMs = Math.max(1250, Math.min(2350, pageItems.length * 220));
        const holdMs = 450;
        const totalMs = introMs + paintMs + holdMs;
        let frameIdx = 0;
        let lastCollageHapticIdx = -1;
        let lastCollageHapticTs = 0;
        const hitThreshold = style === 'slam' ? (0.52 * 1.35)
          : (style === 'flip' ? (0.50 * 1.35)
            : (style === 'scrapbook' ? (0.82 * 1.35) : (0.45 * 1.35)));

        const completed = await runLoop(totalMs, async (elapsed) => {
          frameIdx++;
          if (elapsed < introMs) {
            await renderPosterCanvas({
              style,
              collageItems: pageItems,
              collageImgMap,
              waveOrder,
              revealItemsFloat: 0,
              cumulativeShown: 0,
              totalCollageCount: allItems.length,
              pageIdx: 0,
              totalPages,
              introAlpha: easeOutCubic(Math.max(0.08, elapsed / introMs))
            });
            return;
          }
          const paintP = Math.min(1, (elapsed - introMs) / paintMs);
          const revealFloat = paintP * (pageItems.length + 1.35);
          const shownOnPage = Math.min(pageItems.length, Math.floor(revealFloat));

          // Synchronized Android haptics per card beat during live preview
          if (state.prefs.haptics && paintP < 1) {
            const beatIdx = Math.min(pageItems.length - 1, Math.floor(revealFloat - hitThreshold));
            if (beatIdx > lastCollageHapticIdx && (elapsed - lastCollageHapticTs) >= 95) {
              lastCollageHapticIdx = beatIdx;
              lastCollageHapticTs = elapsed;
              const isFinal = beatIdx === pageItems.length - 1;
              if (style === 'slam') hapticTap(isFinal ? [28, 35, 18] : 22);
              else if (style === 'flip') hapticTap(7);
              else if (style === 'scrapbook') hapticTap(9);
              else if (style === 'wave') hapticTap(8);
              else hapticTap(isFinal ? 12 : 7);
            }
          }

          const { shakeX, shakeY } = (style === 'slam' && paintP < 1)
            ? computeSlamThudShake(revealFloat, pageItems.length, frameIdx)
            : { shakeX: 0, shakeY: 0 };

          await renderPosterCanvas({
            style,
            collageItems: pageItems,
            collageImgMap,
            waveOrder,
            revealItemsFloat: revealFloat,
            cumulativeShown: shownOnPage,
            totalCollageCount: allItems.length,
            pageIdx: 0,
            totalPages,
            shakeX,
            shakeY
          });
        });

        if (completed && myToken === tlStylePreviewToken) {
          cancelTimelapseStylePreview();
          await renderPosterCanvas(null);
        }
        return;
      }

      // Year, Month, or Partner live style preview
      let filledKeys = [];
      let songImg = null;
      if (scope === 'partner') {
        const rawP = state.partners.find(p => p.id === activePartnerId) || state.partners.find(p => p.year === year && getPartnerTopicView(p, topic)) || state.partners.find(p => p.year === year) || state.partners[0] || null;
        const partnerForPoster = rawP ? (getPartnerTopicView(rawP, topic) || rawP) : null;
        if (!partnerForPoster) {
          cancelTimelapseStylePreview();
          showToast('Add a partner snapshot first to preview');
          await renderPosterCanvas(null);
          return;
        }
        const keySet = new Set();
        Object.keys(yearData).forEach(dk => {
          if ((yearData[dk].colors || []).some(cid => validIds.has(cid))) keySet.add(dk);
        });
        Object.keys(partnerForPoster.days || {}).forEach(dk => {
          if ((partnerForPoster.days[dk] || []).length) keySet.add(dk);
        });
        filledKeys = Array.from(keySet).sort();
      } else {
        filledKeys = Object.keys(yearData)
          .filter(dk => {
            const e = yearData[dk];
            const cols = (e.colors || []).filter(cid => validIds.has(cid));
            const hasReading = isProgressMediaTopic(topic) && (e.status === 'reading' || (Array.isArray(e.extras) && e.extras.some(ex => ex && ex.status === 'reading')));
            if (!cols.length && !hasReading) return false;
            if (scope === 'month') return parseDateKey(dk).monthIndex === monthIdx;
            return true;
          })
          .sort();
        if (scope === 'month' && getMonthlySong(year, monthIdx)) {
          const aKey = songArtKey(year, monthIdx);
          songImg = await loadCachedLivePreviewImg(`song|${aKey}`, async () => {
            const cachedArt = PhotoVault.keys.has(aKey) ? await PhotoVault.get(aKey) : null;
            return await loadDataUrlImage(cachedArt);
          });
          if (myToken !== tlStylePreviewToken) return;
        }
      }

      if (!filledKeys.length) {
        cancelTimelapseStylePreview();
        showToast(scope === 'month'
          ? `Log at least 1 day in ${FULL_MONTHS[monthIdx]} to preview`
          : 'Log at least 1 day first to preview');
        await renderPosterCanvas(null);
        return;
      }

      const isTierSlam = style === 'slam';
      const partnerForTiers = scope === 'partner'
        ? (getActivePartner() || state.partners.find(p => p.year === year) || state.partners[0] || null)
        : null;
      const slamTiers = isTierSlam ? buildGridSlamTiers(topic, year, filledKeys, scope, partnerForTiers) : null;
      const orderedKeys = isTierSlam ? filledKeys : orderGridKeysForStyle(filledKeys, style, scope, year, monthIdx);
      const cellSpan = isTierSlam ? 1.0 : computeGridCellSpan(orderedKeys.length, style, scope);
      const revealKeyOrder = isTierSlam ? slamTiers.revealKeyOrder : new Map();
      if (!isTierSlam) orderedKeys.forEach((dk, i) => revealKeyOrder.set(dk, i));

      const introMs = 150;
      const paintMs = isTierSlam
        ? Math.max(1550, Math.min(3100, slamTiers.tierCount * 540))
        : (scope === 'month' ? 1650 : 2250);
      const finaleMs = (scope === 'partner' || (scope === 'month' && getMonthlySong(year, monthIdx))) ? 420 : 120;
      const holdMs = 420;
      const totalMs = introMs + paintMs + finaleMs + holdMs;

      let gridFrameIdx = 0;
      let lastTierHapticIdx = -1;
      let lastGridPulseBeat = -1;
      const pulseBeats = style === 'flip' ? 10 : (style === 'scrapbook' ? 9 : (style === 'wave' ? 7 : 8));
      const completed = await runLoop(totalMs, async (elapsed) => {
        gridFrameIdx++;
        if (elapsed < introMs) {
          await renderPosterCanvas({
            style,
            cellSpan,
            revealKeyOrder,
            revealFloat: 0,
            revealedCount: 0,
            currentMonthLabel: String(year),
            songImg,
            songReveal: 0,
            vibeReveal: 0,
            slamRevealedOptIds: isTierSlam ? new Set() : null,
            introAlpha: easeOutCubic(Math.max(0.08, elapsed / introMs))
          });
          return;
        }
        const pe = elapsed - introMs;
        const paintP = Math.min(1, pe / paintMs);
        const finaleP = pe <= paintMs ? 0 : Math.min(1, (pe - paintMs) / Math.max(1, finaleMs));
        const maxFloat = isTierSlam ? slamTiers.tierCount : (orderedKeys.length + cellSpan);
        const revealFloat = paintP * maxFloat;

        let revealedCount = 0;
        let latestM = '';
        let slamTierLabel = '';
        let activeSlamOptId = null;
        let slamRevealedOptIds = null;
        let shakeX = 0, shakeY = 0;

        if (isTierSlam) {
          const curTierIdx = Math.min(slamTiers.tierCount - 1, Math.floor(revealFloat));
          const curTier = slamTiers.tierMeta[curTierIdx];
          slamRevealedOptIds = new Set();
          for (let ti = 0; ti <= curTierIdx; ti++) {
            const tm = slamTiers.tierMeta[ti];
            if (revealFloat > ti) slamRevealedOptIds.add(tm.optId);
            if (revealFloat >= ti + 0.52) {
              revealedCount = tm.cumulative;
              if (state.prefs.haptics && ti > lastTierHapticIdx) {
                lastTierHapticIdx = ti;
                const isFinaleTier = ti === slamTiers.tierCount - 1;
                hapticTap(isFinaleTier ? [32, 38, 22] : 24);
              }
            }
          }
          if (paintP < 1 && curTier) {
            activeSlamOptId = curTier.optId;
            slamTierLabel = `${curTier.label} (${curTier.count})`;
            const sh = computeSlamThudShake(revealFloat, slamTiers.tierCount, gridFrameIdx, 1.0, 11);
            shakeX = sh.shakeX;
            shakeY = sh.shakeY;
          } else {
            revealedCount = filledKeys.length;
          }
        } else {
          revealedCount = Math.min(orderedKeys.length, Math.floor(revealFloat));
          const latestKey = revealedCount > 0 ? orderedKeys[revealedCount - 1] : orderedKeys[0];
          latestM = latestKey ? MONTHS_ABBR[parseDateKey(latestKey).monthIndex] : '';
          if (state.prefs.haptics && paintP < 0.96) {
            const beat = Math.floor(paintP * pulseBeats);
            if (beat > lastGridPulseBeat) {
              lastGridPulseBeat = beat;
              if (style === 'flip') hapticTap(5);
              else if (style === 'scrapbook') hapticTap(7);
              else if (style === 'wave') hapticTap(10);
              else hapticTap(beat === pulseBeats - 1 ? 13 : 6);
            }
          }
        }

        await renderPosterCanvas({
          style,
          cellSpan,
          revealKeyOrder,
          revealFloat,
          revealedCount,
          currentMonthLabel: latestM ? `${latestM} ${year}` : (slamTierLabel || String(year)),
          slamTierLabel,
          activeSlamOptId,
          slamRevealedOptIds,
          songImg,
          songReveal: scope === 'month' ? finaleP : 1,
          vibeReveal: scope === 'partner' ? finaleP : 1,
          shakeX,
          shakeY
        });
      });

      if (completed && myToken === tlStylePreviewToken) {
        cancelTimelapseStylePreview();
        await renderPosterCanvas(null);
      }
    } catch (err) {
      if (myToken === tlStylePreviewToken) {
        cancelTimelapseStylePreview();
        await renderPosterCanvas(null);
      }
    }
  }

  document.querySelectorAll('#tl-style-pills .tl-style-pill').forEach(btn => {
    btn.onclick = () => {
      if (timelapseRecording) return;
      timelapseStyle = btn.dataset.style || 'none';
      syncTimelapseStylePills();
      hapticTap(6);
      if (timelapseStyle === 'none') {
        clearTimelapsePreview();
        renderPosterCanvas(null);
      } else {
        playTimelapseStylePreview();
      }
    };
  });

  function clearTimelapsePreview() {
    cancelTimelapseStylePreview();
    const vid = document.getElementById('poster-video-preview');
    const canvas = document.getElementById('poster-canvas');
    const posterRow = document.getElementById('poster-actions-row');
    const videoRow = document.getElementById('poster-video-actions-row');
    if (vid) {
      try { vid.pause(); } catch (e) {}
      vid.removeAttribute('src');
      vid.load();
      vid.style.display = 'none';
    }
    if (canvas) canvas.style.display = 'block';
    if (posterRow) posterRow.style.display = 'flex';
    if (videoRow) videoRow.style.display = 'none';
    if (timelapsePreview && timelapsePreview.url) {
      URL.revokeObjectURL(timelapsePreview.url);
    }
    timelapsePreview = null;
  }

  function downloadTimelapseVideo() {
    if (!timelapsePreview) return;
    const a = document.createElement('a');
    a.href = timelapsePreview.url;
    a.download = timelapsePreview.fileName;
    a.click();
    showToast(`Timelapse video (.${timelapsePreview.ext}) saved!`);
  }

  async function exportTimelapseVideo() {
    if (timelapseRecording) return;
    clearTimelapsePreview();
    const canvas = document.getElementById('poster-canvas');
    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      return showToast('Timelapse recording is not supported in this browser — use Share / Save');
    }

    const mimeCandidates = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
    if (!mimeType) return showToast('No supported video codec found — use Share / Save');

    const btn = document.getElementById('poster-primary-btn');
    const origText = btn.textContent;
    timelapseRecording = true;
    btn.disabled = true;

    try {
      const topic = getActiveTopic();
      const year = state.currentYear;
      const format = document.getElementById('poster-format').value;
      const scope = document.getElementById('poster-scope').value;
      const monthIdx = Number(document.getElementById('poster-month-select').value || 0);
      const yearData = (state.entries[topic.id] || {})[year] || {};
      const validIds = new Set(topic.options.map(o => o.id));

      // Pre-validate & pre-cache assets per scope so every frame renders flicker-free at 30fps (Aesthetic pacing)
      const speedMult = 1.0;
      const style = timelapseStyle === 'none' ? 'pop' : (timelapseStyle || 'pop');
      const perPage = format === 'story' ? 12 : 8;
      let allCollageItems = [];
      let collageImgMap = null;
      let songImg = null;
      let filledKeys = [];

      if (scope === 'collage') {
        // Support up to 36 covers across automatic multi-page chapters (e.g., 31 books -> 3 smooth pages!)
        allCollageItems = getPosterCollageItems(topic, year).slice(0, 36).map((it, idx) => ({ ...it, _animKey: idx }));
        if (!allCollageItems.length) {
          const orderVal = document.getElementById('poster-collage-order')?.value || 'top';
          showToast(orderVal === 'custom'
            ? 'Tap at least 1 cover above to export a video'
            : `No ${topic.name} covers in this range to export`);
          return;
        }
        btn.textContent = 'Loading covers…';
        collageImgMap = new Map();
        await Promise.all(allCollageItems.map(async (it) => {
          const cached = it.photoKey ? await PhotoVault.get(it.photoKey) : null;
          const img = cached ? await loadDataUrlImage(cached) : await loadCanvasSafeImage(it.coverUrl || '');
          collageImgMap.set(it._animKey, img);
        }));
      } else if (scope === 'partner') {
        const rawP = state.partners.find(p => p.id === activePartnerId) || state.partners.find(p => p.year === year && getPartnerTopicView(p, topic)) || state.partners.find(p => p.year === year) || state.partners[0] || null;
        const partnerForPoster = rawP ? (getPartnerTopicView(rawP, topic) || rawP) : null;
        if (!partnerForPoster) {
          showToast('Add a partner snapshot first to record a Partner timelapse');
          return;
        }
        const keySet = new Set();
        Object.keys(yearData).forEach(dk => {
          if ((yearData[dk].colors || []).some(cid => validIds.has(cid))) keySet.add(dk);
        });
        Object.keys(partnerForPoster.days || {}).forEach(dk => {
          if ((partnerForPoster.days[dk] || []).length) keySet.add(dk);
        });
        filledKeys = Array.from(keySet).sort();
        if (!filledKeys.length) {
          showToast('Log some days first to record a Partner timelapse');
          return;
        }
      } else {
        filledKeys = Object.keys(yearData)
          .filter(dk => {
            const e = yearData[dk];
            const cols = (e.colors || []).filter(cid => validIds.has(cid));
            const hasReading = isProgressMediaTopic(topic) && (e.status === 'reading' || (Array.isArray(e.extras) && e.extras.some(ex => ex && ex.status === 'reading')));
            if (!cols.length && !hasReading) return false;
            if (scope === 'month') return parseDateKey(dk).monthIndex === monthIdx;
            return true;
          })
          .sort();
        if (!filledKeys.length) {
          showToast(scope === 'month'
            ? `Log at least 1 day in ${FULL_MONTHS[monthIdx]} to record a timelapse`
            : 'Log at least 1 day first to record a timelapse');
          return;
        }
        if (scope === 'month' && getMonthlySong(year, monthIdx)) {
          const aKey = songArtKey(year, monthIdx);
          const cachedArt = PhotoVault.keys.has(aKey) ? await PhotoVault.get(aKey) : null;
          songImg = await loadDataUrlImage(cachedArt);
        }
      }

      const stream = canvas.captureStream(30);
      const chunks = [];
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4800000 });
      recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
      const stoppedPromise = new Promise(res => { recorder.onstop = res; });

      recorder.start();

      // Build clean frame timeline!
      const introFrames = Math.round(12 * speedMult);
      const holdFrames = Math.round(40 * speedMult);

      if (scope === 'collage') {
        const pages = [];
        for (let start = 0; start < allCollageItems.length; start += perPage) {
          pages.push(allCollageItems.slice(start, start + perPage));
        }
        const totalPages = pages.length;
        const perCardFrames = Math.max(7, Math.round(12 * speedMult));
        const pageHoldFrames = Math.round((totalPages > 1 ? 26 : holdFrames) * speedMult);
        const transFrames = totalPages > 1 ? Math.round(14 * speedMult) : 0;

        // Precompute diagonal wave orders for each page
        const pageWaveOrders = pages.map(pg => {
          const cols = pg.length <= 2 ? pg.length : (pg.length <= 4 ? 2 : (format === 'story' ? 3 : 4));
          const indexed = pg.map((_, idx) => ({ idx, diag: (idx % cols) + Math.floor(idx / cols) * 1.15 }));
          indexed.sort((a, b) => a.diag - b.diag || a.idx - b.idx);
          const rank = new Array(pg.length);
          indexed.forEach((o, r) => { rank[o.idx] = r; });
          return rank;
        });

        const pageFrameCounts = pages.map((pg, pIdx) => {
          const paint = Math.max(24, pg.length * perCardFrames);
          const hold = pIdx === totalPages - 1 ? holdFrames : pageHoldFrames;
          const trans = pIdx < totalPages - 1 ? transFrames : 0;
          return { paint, hold, trans, total: paint + hold + trans };
        });
        const grandTotal = introFrames + pageFrameCounts.reduce((s, x) => s + x.total, 0);
        let doneFrames = 0;

        // Smooth Intro Beat
        for (let f = 0; f < introFrames; f++) {
          await renderPosterCanvas({
            style,
            collageItems: pages[0],
            collageImgMap,
            waveOrder: pageWaveOrders[0],
            revealItemsFloat: 0,
            cumulativeShown: 0,
            totalCollageCount: allCollageItems.length,
            pageIdx: 0,
            totalPages,
            introAlpha: easeOutCubic((f + 1) / introFrames)
          });
          doneFrames++;
          btn.textContent = `Recording ${Math.round((doneFrames / grandTotal) * 100)}%`;
          await new Promise(r => setTimeout(r, 33));
        }

        // Render Each Collage Chapter Page
        let priorShown = 0;
        for (let pIdx = 0; pIdx < totalPages; pIdx++) {
          const pg = pages[pIdx];
          const counts = pageFrameCounts[pIdx];
          const waveOrder = pageWaveOrders[pIdx];

          for (let f = 0; f < counts.paint + counts.hold; f++) {
            const paintP = Math.min(1, f / counts.paint);
            const revealFloat = paintP * (pg.length + 1.35);
            const shownOnPage = Math.min(pg.length, Math.floor(revealFloat));

            // Heavy camera thud synchronized to exact Slam impact frame!
            const { shakeX, shakeY } = (style === 'slam' && f < counts.paint)
              ? computeSlamThudShake(revealFloat, pg.length, f)
              : { shakeX: 0, shakeY: 0 };

            await renderPosterCanvas({
              style,
              collageItems: pg,
              collageImgMap,
              waveOrder,
              revealItemsFloat: revealFloat,
              cumulativeShown: priorShown + shownOnPage,
              totalCollageCount: allCollageItems.length,
              pageIdx: pIdx,
              totalPages,
              shakeX,
              shakeY
            });
            doneFrames++;
            btn.textContent = `Recording ${Math.round((doneFrames / grandTotal) * 100)}%`;
            await new Promise(r => setTimeout(r, 33));
          }

          priorShown += pg.length;

          // Smooth Horizontal Slide-Out Transition to Next Chapter Page
          if (counts.trans > 0) {
            for (let t = 0; t < counts.trans; t++) {
              const tp = easeOutCubic((t + 1) / counts.trans);
              await renderPosterCanvas({
                style,
                collageItems: pg,
                collageImgMap,
                waveOrder,
                revealItemsFloat: pg.length + 2,
                cumulativeShown: priorShown,
                totalCollageCount: allCollageItems.length,
                pageIdx: pIdx,
                totalPages,
                pageSlideX: -Math.round(tp * 980)
              });
              doneFrames++;
              btn.textContent = `Recording ${Math.round((doneFrames / grandTotal) * 100)}%`;
              await new Promise(r => setTimeout(r, 33));
            }
          }
        }
      } else {
        // Year / Month / Partner Pixel Timelapses (distinct choreography per style!)
        const isTierSlam = style === 'slam';
        const partnerForTiers = scope === 'partner'
          ? (getActivePartner() || state.partners.find(p => p.year === year) || state.partners[0] || null)
          : null;
        const slamTiers = isTierSlam ? buildGridSlamTiers(topic, year, filledKeys, scope, partnerForTiers) : null;
        const orderedKeys = isTierSlam ? filledKeys : orderGridKeysForStyle(filledKeys, style, scope, year, monthIdx);
        const cellSpan = isTierSlam ? 1.0 : computeGridCellSpan(orderedKeys.length, style, scope);
        const revealKeyOrder = isTierSlam ? slamTiers.revealKeyOrder : new Map();
        if (!isTierSlam) orderedKeys.forEach((dk, i) => revealKeyOrder.set(dk, i));

        const basePaint = isTierSlam
          ? Math.max(66, slamTiers.tierCount * 22)
          : (scope === 'month'
            ? Math.max(66, Math.min(110, filledKeys.length * 4.2))
            : Math.max(96, Math.min(138, Math.round(filledKeys.length * 0.55) + 64)));
        const paintFrames = Math.round(basePaint * speedMult);
        const finaleFrames = Math.round(((scope === 'partner' || (scope === 'month' && getMonthlySong(year, monthIdx))) ? 30 : 10) * speedMult);
        const totalFrames = introFrames + paintFrames + finaleFrames + holdFrames;

        for (let f = 0; f <= totalFrames; f++) {
          if (f < introFrames) {
            await renderPosterCanvas({
              style,
              cellSpan,
              revealKeyOrder,
              revealFloat: 0,
              revealedCount: 0,
              currentMonthLabel: String(year),
              slamRevealedOptIds: isTierSlam ? new Set() : null,
              songImg,
              songReveal: 0,
              vibeReveal: 0,
              introAlpha: easeOutCubic((f + 1) / introFrames)
            });
          } else {
            const pf = f - introFrames;
            const paintProgress = Math.min(1, pf / paintFrames);
            const finaleProgress = pf <= paintFrames ? 0 : Math.min(1, (pf - paintFrames) / Math.max(1, finaleFrames));
            const maxFloat = isTierSlam ? slamTiers.tierCount : (orderedKeys.length + cellSpan);
            const revealFloat = paintProgress * maxFloat;

            let revealedCount = 0;
            let latestM = '';
            let slamTierLabel = '';
            let activeSlamOptId = null;
            let slamRevealedOptIds = null;
            let shakeX = 0, shakeY = 0;

            if (isTierSlam) {
              const curTierIdx = Math.min(slamTiers.tierCount - 1, Math.floor(revealFloat));
              const curTier = slamTiers.tierMeta[curTierIdx];
              slamRevealedOptIds = new Set();
              for (let ti = 0; ti <= curTierIdx; ti++) {
                const tm = slamTiers.tierMeta[ti];
                if (revealFloat > ti) slamRevealedOptIds.add(tm.optId);
                if (revealFloat >= ti + 0.52) revealedCount = tm.cumulative;
              }
              if (paintProgress < 1 && curTier) {
                activeSlamOptId = curTier.optId;
                slamTierLabel = `${curTier.label} (${curTier.count})`;
                const sh = computeSlamThudShake(revealFloat, slamTiers.tierCount, f, 1.0, 11);
                shakeX = sh.shakeX;
                shakeY = sh.shakeY;
              } else {
                revealedCount = filledKeys.length;
              }
            } else {
              revealedCount = Math.min(orderedKeys.length, Math.floor(revealFloat));
              const latestKey = revealedCount > 0 ? orderedKeys[revealedCount - 1] : orderedKeys[0];
              latestM = latestKey ? MONTHS_ABBR[parseDateKey(latestKey).monthIndex] : '';
            }

            await renderPosterCanvas({
              style,
              cellSpan,
              revealKeyOrder,
              revealFloat,
              revealedCount,
              currentMonthLabel: latestM ? `${latestM} ${year}` : (slamTierLabel || String(year)),
              slamTierLabel,
              activeSlamOptId,
              slamRevealedOptIds,
              songImg,
              songReveal: scope === 'month' ? finaleProgress : 1,
              vibeReveal: scope === 'partner' ? finaleProgress : 1,
              shakeX,
              shakeY
            });
          }
          btn.textContent = `Recording ${Math.round((f / totalFrames) * 100)}%`;
          await new Promise(r => setTimeout(r, 33));
        }
      }

      // Restore clean static canvas after recorder stops so multi-page collage doesn't flash page 1 on last frame
      recorder.stop();
      await stoppedPromise;
      await renderPosterCanvas(null);

      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mimeType });
      const slug = topic.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const scopeSlug = scope === 'month' ? FULL_MONTHS[monthIdx].toLowerCase() : scope;
      const fileName = `huelet-${year}-${slug}-${scopeSlug}-${style}.${ext}`;
      const url = URL.createObjectURL(blob);

      // Show live looping video preview inside Poster Studio before saving/sharing!
      timelapsePreview = { url, blob, fileName, ext, mimeType };
      const vid = document.getElementById('poster-video-preview');
      vid.src = url;
      vid.style.display = 'block';
      canvas.style.display = 'none';
      document.getElementById('poster-actions-row').style.display = 'none';
      document.getElementById('poster-video-actions-row').style.display = 'flex';
      vid.play().catch(() => {});
      showToast('Timelapse preview ready!');
    } catch (err) {
      showToast('Could not render timelapse video');
      await renderPosterCanvas(null);
    } finally {
      timelapseRecording = false;
      btn.disabled = false;
      updatePosterPrimaryButton();
    }
  }

  async function sharePosterImage() {
    if (tlStylePreviewActive) {
      cancelTimelapseStylePreview();
      await renderPosterCanvas(null);
    }
    const canvas = document.getElementById('poster-canvas');
    try {
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      const file = new File([blob], `huelet-${state.currentYear}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `My ${state.currentYear} on Huelet` });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    downloadPosterPng();
  }

  document.getElementById('poster-primary-btn').onclick = () => {
    if (timelapseStyle === 'none') sharePosterImage();
    else exportTimelapseVideo();
  };
  document.getElementById('poster-video-back-btn').onclick = () => {
    clearTimelapsePreview();
    updatePosterPrimaryButton();
  };
  document.getElementById('poster-video-share-btn').onclick = async () => {
    if (!timelapsePreview) return;
    try {
      const file = new File([timelapsePreview.blob], timelapsePreview.fileName, { type: timelapsePreview.mimeType });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `My ${state.currentYear} on Huelet` });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    downloadTimelapseVideo();
  };

  // =========================================================
  // SHAREABLE REVIEW CARD STUDIO (4 Templates + Huelet 1-5 Score)
  // =========================================================
  let activeReviewCardData = null;
  let reviewCardFormat = 'story'; // 'story' | 'square'
  let reviewCardStyle = 'editorial'; // 'editorial' | 'poster' | 'ticket' | 'polaroid'

  function wrapCanvasLines(ctx, text, maxW, maxLines) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const words = clean.split(' ');
    const lines = [];
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const test = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(test).width <= maxW) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = words[i];
        if (lines.length === maxLines - 1) {
          const rem = [current, ...words.slice(i + 1)].join(' ');
          let trimmed = rem;
          while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxW) {
            trimmed = trimmed.slice(0, -1);
          }
          lines.push(trimmed === rem ? trimmed : `${trimmed.trim()}…`);
          return lines;
        }
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, maxLines);
  }

  function loadCanvasSafeImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function updateReviewQuoteCounter() {
    const inp = document.getElementById('review-card-quote-input');
    const ctr = document.getElementById('review-card-quote-counter');
    if (!inp || !ctr) return;
    const len = inp.value.length;
    ctr.textContent = `${len} / 240`;
    ctr.classList.toggle('over', len >= 225);
  }

  function collectTitleSessionNotes(topic, title) {
    if (!isProgressMediaTopic(topic)) return [];
    const normTitle = (title || '').trim().toLowerCase();
    if (!normTitle) return [];
    const byYear = state.entries[topic.id] || {};
    const notes = [];
    const seen = new Set();
    const years = Object.keys(byYear).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    years.forEach(yr => {
      const yearData = byYear[yr] || {};
      Object.keys(yearData).sort().forEach(dk => {
        const e = yearData[dk];
        if (!e) return;
        const p = parseDateKey(dk);
        const dateLbl = `${MONTHS_ABBR[p.monthIndex]} ${p.day}`;
        const addIfMatch = (slotTitle, status, rawNote) => {
          if (status !== 'reading') return;
          if ((slotTitle || '').trim().toLowerCase() !== normTitle) return;
          const clean = String(rawNote || '').replace(/\s+/g, ' ').trim();
          if (!clean) return;
          const dedup = clean.toLowerCase();
          if (seen.has(dedup)) return;
          seen.add(dedup);
          notes.push({ dateLabel: dateLbl, text: clean });
        };
        addIfMatch(e.highlight, e.status, e.note);
        if (Array.isArray(e.extras)) {
          e.extras.forEach(ex => {
            if (!ex) return;
            addIfMatch(ex.title, ex.status, ex.note);
          });
        }
      });
    });
    return notes;
  }

  function openReviewCardModal(data) {
    activeReviewCardData = data;
    document.getElementById('review-fmt-story').classList.toggle('active', reviewCardFormat === 'story');
    document.getElementById('review-fmt-square').classList.toggle('active', reviewCardFormat === 'square');
    document.querySelectorAll('#review-style-pills .review-style-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.style === reviewCardStyle);
    });
    const qInput = document.getElementById('review-card-quote-input');
    const rawFinal = String(data.review || '').replace(/\s+/g, ' ').trim();
    const cap240 = (str) => (str.length > 240 ? `${str.slice(0, 237).trim()}…` : str);
    if (qInput) {
      qInput.value = cap240(rawFinal);
      updateReviewQuoteCounter();
    }

    // 1-Tap Picker for saved daily Reading / Session quotes & moments
    const picksEl = document.getElementById('review-quote-picks');
    if (picksEl) {
      const sessionNotes = collectTitleSessionNotes(data.topic, data.title);
      if (sessionNotes.length) {
        picksEl.innerHTML = '';
        const options = [];
        if (rawFinal) options.push({ label: 'Final Review', text: rawFinal });
        sessionNotes.forEach(sn => {
          const snip = sn.text.length > 28 ? `${sn.text.slice(0, 28).trim()}…` : sn.text;
          options.push({ label: `${sn.dateLabel}: "${snip}"`, text: sn.text });
        });
        const buttons = [];
        options.forEach((opt, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'review-quote-pick-chip' + (rawFinal && idx === 0 ? ' active' : '');
          btn.textContent = opt.label;
          btn.title = opt.text;
          btn.onclick = () => {
            if (!qInput) return;
            qInput.value = cap240(opt.text);
            buttons.forEach(b => b.classList.toggle('active', b === btn));
            updateReviewQuoteCounter();
            renderReviewCardCanvas();
            hapticTap(6);
          };
          buttons.push(btn);
          picksEl.appendChild(btn);
        });
        picksEl.style.display = 'flex';
      } else {
        picksEl.style.display = 'none';
        picksEl.innerHTML = '';
      }
    }

    openModal('review-card-modal');
    renderReviewCardCanvas();
  }

  function drawCoverFramed(ctx, img, cx, cy, cw, ch, rad, accent, surface2, textCol, borderCol, title, font) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = surface2;
    fillRoundRect(ctx, cx, cy, cw, ch, rad);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx, cy, cw, ch, rad);
    else ctx.rect(cx, cy, cw, ch);
    ctx.clip();

    if (img) {
      const iRatio = img.width / img.height;
      const bRatio = cw / ch;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (iRatio > bRatio) { sw = img.height * bRatio; sx = (img.width - sw) / 2; }
      else { sh = img.width / bRatio; sy = Math.round((img.height - sh) * 0.14); }
      ctx.drawImage(img, sx, sy, sw, sh, cx, cy, cw, ch);
    } else {
      const ph = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
      ph.addColorStop(0, accent + '66');
      ph.addColorStop(1, surface2);
      ctx.fillStyle = ph;
      ctx.fillRect(cx, cy, cw, ch);
      ctx.fillStyle = textCol;
      ctx.font = `800 ${Math.round(cw * 0.24)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((title || 'H').slice(0, 2).toUpperCase(), cx + cw / 2, cy + ch / 2);
    }
    ctx.restore();

    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2;
      strokeRoundRect(ctx, cx, cy, cw, ch, rad);
    }
  }

  function drawHueletMark(ctx, x, y, size, bgCol) {
    ctx.fillStyle = bgCol;
    fillRoundRect(ctx, x, y, size, size, size * 0.27);
    const pad = size * 0.19;
    const gap = size * 0.08;
    const cell = (size - pad * 2 - gap) / 2;
    const cols = ['#34b388', '#e5b368', '#e07a5f', '#9d7cd8'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i];
      fillRoundRect(ctx, x + pad + (i % 2) * (cell + gap), y + pad + Math.floor(i / 2) * (cell + gap), cell, cell, cell * 0.28);
    }
  }

  // Draws Huelet's signature 5-block 1..5 sentiment meter + score pill (respects Colorblind-Safe ramp!)
  function drawHueletScoreMeter(ctx, anchorX, y, score, optLabel, centered, darkBg, font, compact = false) {
    if (!score && !optLabel) return 0;
    const pillH = compact ? 52 : 60;
    const sq = compact ? 18 : 22;
    const sqGap = compact ? 6 : 7;
    const meterW = score ? (5 * sq + 4 * sqGap) : 0;
    const scoreCol = score ? getHueletScoreColor(score) : '#e5b368';
    const shortLbl = score
      ? `${score}/5 · ${HUELET_SCORE_LABELS[score]}`
      : optLabel.split('·').pop().trim();

    ctx.font = `800 ${compact ? 23 : 26}px ${font}`;
    const labelW = ctx.measureText(shortLbl).width;
    const padX = compact ? 22 : 28;
    const innerGap = score ? (compact ? 14 : 18) : 0;
    const totalW = padX * 2 + meterW + innerGap + labelW;
    const startX = centered ? (anchorX - totalW / 2) : anchorX;

    // Pill container
    ctx.fillStyle = darkBg ? 'rgba(18, 18, 22, 0.72)' : scoreCol + '1c';
    fillRoundRect(ctx, startX, y, totalW, pillH, pillH / 2);
    ctx.strokeStyle = scoreCol + (darkBg ? 'aa' : '88');
    ctx.lineWidth = 2.5;
    strokeRoundRect(ctx, startX, y, totalW, pillH, pillH / 2);

    // 5-block sentiment ramp (1 Red -> 5 Green; or Colorblind 1 Vermilion -> 5 Cobalt Blue)
    let curX = startX + padX;
    if (score) {
      const sqY = y + (pillH - sq) / 2;
      for (let i = 1; i <= 5; i++) {
        const filled = i <= score;
        ctx.fillStyle = filled ? getHueletScoreColor(i) : (darkBg ? 'rgba(255,255,255,0.18)' : 'rgba(120,110,115,0.22)');
        fillRoundRect(ctx, curX, sqY, sq, sq, 5);
        curX += sq + sqGap;
      }
      curX += innerGap - sqGap;
    }

    ctx.fillStyle = darkBg ? '#ffffff' : scoreCol;
    if (!darkBg && score === 3 && state.prefs.colorblind) ctx.fillStyle = '#6f5c00';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortLbl, curX, y + pillH / 2 + 1);
    return pillH;
  }

  async function renderReviewCardCanvas() {
    if (!activeReviewCardData) return;
    const d = activeReviewCardData;
    const theme = getActiveTheme();
    const meta = MEDIA_META[(d.topic && d.topic.mediaType) || 'movie'] || MEDIA_META.movie;
    const isStory = reviewCardFormat === 'story';
    const W = 1080;
    const H = isStory ? 1920 : 1080;
    const canvas = document.getElementById('review-card-canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const score = d.score || null;
    const accent = score ? getHueletScoreColor(score) : (d.optColor || theme.accent);
    const isLight = theme.id !== 'obsidian';
    const showWm = true;
    const qInput = document.getElementById('review-card-quote-input');
    const reviewStr = (qInput ? qInput.value : (d.review || '')).replace(/\s+/g, ' ').trim();
    const metaBits = [d.creator, d.releaseDate ? `Released ${d.releaseDate}` : ''].filter(Boolean).join('  ·  ');
    const reviewerName = (state.prefs.displayName || '').trim();
    const byLine = reviewerName
      ? `Reviewed by ${reviewerName}  ·  ${d.dateLabel || state.currentYear}`
      : `Logged ${d.dateLabel || state.currentYear}`;

    const img = await loadCanvasSafeImage(d.coverSrc);

    // =========================================================
    // STYLE 2: FULL-BLEED CINEMATIC POSTER
    // =========================================================
    if (reviewCardStyle === 'poster') {
      ctx.fillStyle = '#0c0c10';
      ctx.fillRect(0, 0, W, H);
      if (img) {
        const iRatio = img.width / img.height;
        const bRatio = W / H;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (iRatio > bRatio) { sw = img.height * bRatio; sx = (img.width - sw) / 2; }
        else { sh = img.width / bRatio; sy = Math.round((img.height - sh) * 0.14); }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, accent);
        bgGrad.addColorStop(1, '#101018');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      }

      // Top & dramatic bottom cinematic vignette
      const topFade = ctx.createLinearGradient(0, 0, 0, isStory ? 340 : 220);
      topFade.addColorStop(0, 'rgba(8,8,12,0.72)');
      topFade.addColorStop(1, 'rgba(8,8,12,0)');
      ctx.fillStyle = topFade;
      ctx.fillRect(0, 0, W, isStory ? 340 : 220);

      const botFade = ctx.createLinearGradient(0, isStory ? H * 0.36 : H * 0.22, 0, H);
      botFade.addColorStop(0, 'rgba(8,8,12,0)');
      botFade.addColorStop(0.42, 'rgba(8,8,12,0.76)');
      botFade.addColorStop(1, 'rgba(8,8,12,0.96)');
      ctx.fillStyle = botFade;
      ctx.fillRect(0, 0, W, H);

      const pad = isStory ? 72 : 56;
      const topY = isStory ? 96 : 48;
      drawHueletMark(ctx, pad, topY, 44, 'rgba(20,20,26,0.78)');
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${isStory ? 26 : 22}px ${font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText((d.topic && d.topic.name) || 'Huelet', pad + 58, topY + 22);

      const tagText = meta.reviewTag || 'REVIEW';
      ctx.font = `800 ${isStory ? 21 : 18}px ${font}`;
      const tagW = ctx.measureText(tagText).width + 36;
      ctx.fillStyle = 'rgba(18,18,24,0.76)';
      fillRoundRect(ctx, W - pad - tagW, topY + 2, tagW, 40, 20);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      strokeRoundRect(ctx, W - pad - tagW, topY + 2, tagW, 40, 20);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(tagText, W - pad - tagW / 2, topY + 23);

      // Build bottom-up editorial stack
      let botY = H - (showWm ? (isStory ? 110 : 80) : (isStory ? 66 : 48));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = `600 ${isStory ? 24 : 20}px ${font}`;
      ctx.fillText(byLine, pad, botY);
      botY -= (isStory ? 54 : 40);

      // Translucent glass quote box
      if (reviewStr) {
        const qSize = isStory ? (reviewStr.length <= 85 ? 38 : 31) : (reviewStr.length <= 85 ? 30 : 25);
        const qLineH = Math.round(qSize * 1.38);
        ctx.font = `600 ${qSize}px ${font}`;
        const qLines = wrapCanvasLines(ctx, `“${reviewStr}”`, W - pad * 2 - 72, isStory ? 6 : 4);
        const boxH = qLines.length * qLineH + 58;
        const boxY = botY - boxH;
        ctx.fillStyle = 'rgba(20, 20, 26, 0.74)';
        fillRoundRect(ctx, pad, boxY, W - pad * 2, boxH, 24);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.5;
        strokeRoundRect(ctx, pad, boxY, W - pad * 2, boxH, 24);
        ctx.fillStyle = accent;
        fillRoundRect(ctx, pad + 20, boxY + 20, 6, boxH - 40, 3);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        let qy = boxY + 29;
        qLines.forEach(l => { ctx.fillText(l, pad + 44, qy); qy += qLineH; });
        botY = boxY - (isStory ? 34 : 24);
      }

      // Huelet Score meter pill
      const meterH = drawHueletScoreMeter(ctx, pad, botY - (isStory ? 60 : 52), score, d.optLabel, false, true, font, !isStory);
      if (meterH) botY -= meterH + (isStory ? 30 : 22);

      // Meta + Title
      if (metaBits) {
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.font = `600 ${isStory ? 28 : 23}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(wrapCanvasLines(ctx, metaBits, W - pad * 2, 1)[0] || '', pad, botY);
        botY -= (isStory ? 44 : 34);
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = `850 ${isStory ? 60 : 46}px ${font}`;
      const tLines = wrapCanvasLines(ctx, d.title || 'Untitled', W - pad * 2, 2);
      const tLH = isStory ? 68 : 54;
      let ty = botY - tLines.length * tLH;
      ctx.textBaseline = 'top';
      tLines.forEach(l => { ctx.fillText(l, pad, ty); ty += tLH; });

      if (showWm) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = `700 ${isStory ? 21 : 18}px ${font}`;
        ctx.fillText(`MADE WITH HUELET  ·  ${state.currentYear}`, W / 2, H - (isStory ? 48 : 34));
      }
      ctx.textAlign = 'left';
      return;
    }

    // =========================================================
    // STYLE 3: VINTAGE TICKET STUB (A24 / Concert Aesthetic)
    // =========================================================
    if (reviewCardStyle === 'ticket') {
      ctx.fillStyle = isLight ? '#ece6da' : '#111115';
      ctx.fillRect(0, 0, W, H);
      if (img) {
        ctx.save();
        ctx.filter = 'blur(80px)';
        ctx.globalAlpha = isLight ? 0.16 : 0.24;
        ctx.drawImage(img, -60, -60, W + 120, H + 120);
        ctx.restore();
      }

      const padX = isStory ? 84 : 68;
      const topY = isStory ? 136 : 64;
      const botPad = showWm ? (isStory ? 136 : 92) : (isStory ? 96 : 64);
      const tW = W - padX * 2;
      const tH = H - topY - botPad;
      const notchY = topY + Math.round(tH * (isStory ? 0.72 : 0.70));
      const notchR = 28;
      const paperBg = '#fbf7ee';
      const inkCol = '#1c1917';
      const inkMuted = '#6d655b';

      // Ticket body with semicircular side notches
      const drawTicketPath = () => {
        const r = 28;
        ctx.beginPath();
        ctx.moveTo(padX + r, topY);
        ctx.lineTo(padX + tW - r, topY);
        ctx.quadraticCurveTo(padX + tW, topY, padX + tW, topY + r);
        ctx.lineTo(padX + tW, notchY - notchR);
        ctx.arc(padX + tW, notchY, notchR, -Math.PI / 2, Math.PI / 2, true);
        ctx.lineTo(padX + tW, topY + tH - r);
        ctx.quadraticCurveTo(padX + tW, topY + tH, padX + tW - r, topY + tH);
        ctx.lineTo(padX + r, topY + tH);
        ctx.quadraticCurveTo(padX, topY + tH, padX, topY + tH - r);
        ctx.lineTo(padX, notchY + notchR);
        ctx.arc(padX, notchY, notchR, Math.PI / 2, -Math.PI / 2, true);
        ctx.lineTo(padX, topY + r);
        ctx.quadraticCurveTo(padX, topY, padX + r, topY);
        ctx.closePath();
      };

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.32)';
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = paperBg;
      drawTicketPath();
      ctx.fill();
      ctx.restore();

      // Top colored ticket header stripe
      ctx.save();
      drawTicketPath();
      ctx.clip();
      ctx.fillStyle = accent;
      ctx.fillRect(padX, topY, tW, isStory ? 90 : 70);
      ctx.restore();

      const headerInk = contrastTextColor(accent);
      ctx.fillStyle = headerInk;
      ctx.font = `800 ${isStory ? 24 : 20}px ${font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`ADMIT ONE  ·  ${meta.reviewTag || 'REVIEW'}`, padX + 42, topY + (isStory ? 45 : 35));
      ctx.textAlign = 'right';
      ctx.font = `700 ${isStory ? 22 : 18}px ui-monospace, monospace`;
      ctx.fillText(String(d.dateLabel || state.currentYear).toUpperCase(), padX + tW - 42, topY + (isStory ? 45 : 35));

      const innerX = padX + 46;
      const innerW = tW - 92;
      let curY = topY + (isStory ? 132 : 98);

      if (isStory) {
        const isSqArt = !meta.portrait;
        const covW = isSqArt ? 380 : 310;
        const covH = isSqArt ? 380 : 465;
        drawCoverFramed(ctx, img, (W - covW) / 2, curY, covW, covH, 18, accent, '#eae2d2', inkCol, 'rgba(28,25,23,0.12)', d.title, font);
        curY += covH + 42;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = inkCol;
        ctx.font = `850 46px ${font}`;
        wrapCanvasLines(ctx, d.title || 'Untitled', innerW, 2).forEach(l => {
          ctx.fillText(l, W / 2, curY);
          curY += 54;
        });
        if (metaBits) {
          curY += 4;
          ctx.fillStyle = inkMuted;
          ctx.font = `600 24px ui-monospace, monospace`;
          ctx.fillText(wrapCanvasLines(ctx, metaBits, innerW, 1)[0] || '', W / 2, curY);
          curY += 40;
        }
        curY += 16;
        drawHueletScoreMeter(ctx, W / 2, curY, score, d.optLabel, true, false, font, false);
        curY += 84;
        if (reviewStr) {
          const avail = notchY - 32 - curY;
          if (avail > 60) {
            const qSize = reviewStr.length <= 80 ? 34 : 28;
            const qLH = Math.round(qSize * 1.38);
            ctx.font = `600 ${qSize}px ${font}`;
            const qLines = wrapCanvasLines(ctx, `“${reviewStr}”`, innerW - 24, Math.max(2, Math.floor(avail / qLH)));
            ctx.fillStyle = inkCol;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            let qy = curY + Math.max(0, (avail - qLines.length * qLH) / 2);
            qLines.forEach(l => { ctx.fillText(l, W / 2, qy); qy += qLH; });
          }
        }
      } else {
        const isSqArt = !meta.portrait;
        const covW = isSqArt ? 220 : 176;
        const covH = isSqArt ? 220 : 264;
        drawCoverFramed(ctx, img, innerX, curY, covW, covH, 14, accent, '#eae2d2', inkCol, 'rgba(28,25,23,0.12)', d.title, font);
        const tx = innerX + covW + 34;
        const tw = innerW - covW - 34;
        let ty = curY + 4;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = inkCol;
        ctx.font = `850 38px ${font}`;
        wrapCanvasLines(ctx, d.title || 'Untitled', tw, 2).forEach(l => {
          ctx.fillText(l, tx, ty);
          ty += 46;
        });
        if (metaBits) {
          ty += 4;
          ctx.fillStyle = inkMuted;
          ctx.font = `600 20px ui-monospace, monospace`;
          ctx.fillText(wrapCanvasLines(ctx, metaBits, tw, 1)[0] || '', tx, ty);
          ty += 34;
        }
        ty += 12;
        drawHueletScoreMeter(ctx, tx, ty, score, d.optLabel, false, false, font, true);
        const qStart = Math.max(curY + covH, ty + 60) + 26;
        const avail = notchY - 24 - qStart;
        if (reviewStr && avail > 45) {
          ctx.font = `600 25px ${font}`;
          const qLines = wrapCanvasLines(ctx, `“${reviewStr}”`, innerW, Math.max(2, Math.floor(avail / 34)));
          ctx.fillStyle = inkCol;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          let qy = qStart + Math.max(0, (avail - qLines.length * 34) / 2);
          qLines.forEach(l => { ctx.fillText(l, innerX, qy); qy += 34; });
        }
      }

      // Dashed tear perforation line
      ctx.save();
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = 'rgba(28,25,23,0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(padX + notchR + 12, notchY);
      ctx.lineTo(padX + tW - notchR - 12, notchY);
      ctx.stroke();
      ctx.restore();

      // Stub footer: Reviewer + Vector Barcode
      const stubTop = notchY + (isStory ? 44 : 28);
      const stubBot = topY + tH - (isStory ? 46 : 30);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = inkMuted;
      ctx.font = `700 ${isStory ? 22 : 18}px ui-monospace, monospace`;
      ctx.fillText(byLine.toUpperCase(), W / 2, stubTop);

      // Deterministic crisp vector barcode seeded by title
      const barY = stubTop + (isStory ? 48 : 34);
      const barH = Math.max(48, Math.min(isStory ? 120 : 72, stubBot - barY - 26));
      const barTotalW = Math.min(520, innerW * 0.72);
      const barStartX = (W - barTotalW) / 2;
      const seedStr = `${d.title || 'huelet'}${score || 5}${d.dateLabel || ''}`;
      let hash = 2166136261;
      for (let i = 0; i < seedStr.length; i++) hash = Math.imul(hash ^ seedStr.charCodeAt(i), 16777619);
      ctx.fillStyle = inkCol;
      let bx = barStartX;
      let idx = 0;
      while (bx < barStartX + barTotalW - 6) {
        hash = Math.imul(hash ^ (idx * 31 + 7), 16777619);
        const wBar = ((hash >>> 0) % 3 === 0) ? 7 : (((hash >>> 2) % 2 === 0) ? 4 : 2.5);
        const gapBar = ((hash >>> 4) % 3 === 0) ? 6 : 3.5;
        ctx.fillRect(bx, barY, wBar, barH);
        bx += wBar + gapBar;
        idx++;
      }

      if (showWm) {
        ctx.fillStyle = isLight ? '#6d655b' : 'rgba(255,255,255,0.6)';
        ctx.font = `700 ${isStory ? 22 : 18}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`MADE WITH HUELET  ·  ${state.currentYear}`, W / 2, H - (isStory ? 62 : 42));
      }
      ctx.textAlign = 'left';
      return;
    }

    // =========================================================
    // STYLE 4: TACTILE POLAROID FRAME
    // =========================================================
    if (reviewCardStyle === 'polaroid') {
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, W, H);
      if (img) {
        ctx.save();
        ctx.filter = 'blur(76px)';
        ctx.globalAlpha = isLight ? 0.22 : 0.34;
        ctx.drawImage(img, -80, -80, W + 160, H + 160);
        ctx.restore();
      }
      const glowP = ctx.createRadialGradient(W * 0.5, H * 0.35, 60, W * 0.5, H * 0.5, W * 0.85);
      glowP.addColorStop(0, accent + '33');
      glowP.addColorStop(1, accent + '00');
      ctx.fillStyle = glowP;
      ctx.fillRect(0, 0, W, H);

      const frameW = isStory ? 880 : 880;
      const frameH = isStory ? 1560 : 910;
      const frameX = (W - frameW) / 2;
      const frameY = isStory ? 140 : 52;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.34)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 22;
      ctx.fillStyle = '#faf7f0';
      fillRoundRect(ctx, frameX, frameY, frameW, frameH, 16);
      ctx.restore();

      const photoPad = isStory ? 44 : 36;
      const photoW = frameW - photoPad * 2;
      const photoH = isStory ? 840 : 470;
      const photoX = frameX + photoPad;
      const photoY = frameY + photoPad;
      const inkP = '#1f1c18';
      const mutedP = '#6f675d';

      // Dark tactile Polaroid photo backdrop + centered crisp cover inside
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(photoX, photoY, photoW, photoH, 8);
      else ctx.rect(photoX, photoY, photoW, photoH);
      ctx.clip();
      ctx.fillStyle = '#18161a';
      ctx.fillRect(photoX, photoY, photoW, photoH);
      if (img) {
        ctx.save();
        ctx.filter = 'blur(36px)';
        ctx.globalAlpha = 0.55;
        ctx.drawImage(img, photoX - 40, photoY - 40, photoW + 80, photoH + 80);
        ctx.restore();
        const padIn = isStory ? 44 : 26;
        const maxW = photoW - padIn * 2;
        const maxH = photoH - padIn * 2;
        const iRat = img.width / img.height;
        let dw = maxW, dh = dw / iRat;
        if (dh > maxH) { dh = maxH; dw = dh * iRat; }
        drawCoverFramed(ctx, img, photoX + (photoW - dw) / 2, photoY + (photoH - dh) / 2, dw, dh, 14, accent, '#2a262c', '#fff', 'rgba(255,255,255,0.2)', d.title, font);
      } else {
        drawCoverFramed(ctx, null, photoX, photoY, photoW, photoH, 8, accent, '#2a262c', '#fff', null, d.title, font);
      }
      ctx.restore();

      // Polaroid Chin: Score Meter + Title + Caption Quote + Date
      let cy = photoY + photoH + (isStory ? 42 : 26);
      const meterH = drawHueletScoreMeter(ctx, W / 2, cy, score, d.optLabel, true, false, font, !isStory);
      if (meterH) cy += meterH + (isStory ? 30 : 18);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = inkP;
      ctx.font = `800 ${isStory ? 44 : 34}px ${font}`;
      wrapCanvasLines(ctx, d.title || 'Untitled', photoW - 20, 2).forEach(l => {
        ctx.fillText(l, W / 2, cy);
        cy += isStory ? 52 : 40;
      });
      if (metaBits) {
        cy += 2;
        ctx.fillStyle = mutedP;
        ctx.font = `600 ${isStory ? 23 : 19}px ${font}`;
        ctx.fillText(wrapCanvasLines(ctx, metaBits, photoW - 20, 1)[0] || '', W / 2, cy);
        cy += isStory ? 38 : 28;
      }

      const chinBottom = frameY + frameH - (isStory ? 66 : 44);
      if (reviewStr) {
        const avail = chinBottom - cy - 12;
        if (avail > 40) {
          const qSize = isStory ? (reviewStr.length <= 85 ? 34 : 28) : (reviewStr.length <= 85 ? 26 : 22);
          const qLH = Math.round(qSize * 1.38);
          ctx.font = `italic 500 ${qSize}px Georgia, "Times New Roman", serif`;
          const qLines = wrapCanvasLines(ctx, `“${reviewStr}”`, photoW - 36, Math.max(2, Math.floor(avail / qLH)));
          ctx.fillStyle = '#332e28';
          let qy = cy + Math.max(6, (avail - qLines.length * qLH) / 2);
          qLines.forEach(l => { ctx.fillText(l, W / 2, qy); qy += qLH; });
        }
      }

      ctx.fillStyle = mutedP;
      ctx.font = `600 ${isStory ? 22 : 18}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(byLine, W / 2, frameY + frameH - (isStory ? 34 : 24));

      if (showWm) {
        ctx.fillStyle = theme.muted;
        ctx.globalAlpha = 0.7;
        ctx.font = `700 ${isStory ? 22 : 18}px ${font}`;
        ctx.fillText(`MADE WITH HUELET  ·  ${state.currentYear}`, W / 2, H - (isStory ? 64 : 34));
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = 'left';
      return;
    }

    // =========================================================
    // STYLE 1: EDITORIAL (Default Signature Huelet Card)
    // =========================================================
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);
    if (img) {
      ctx.save();
      ctx.filter = 'blur(70px)';
      ctx.globalAlpha = isLight ? 0.18 : 0.28;
      ctx.drawImage(img, -80, -80, W + 160, H + 160);
      ctx.restore();
    }
    const glow = ctx.createRadialGradient(W * 0.5, isStory ? H * 0.28 : H * 0.32, 40, W * 0.5, H * 0.45, W * 0.85);
    glow.addColorStop(0, accent + (isLight ? '30' : '38'));
    glow.addColorStop(1, accent + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const pad = isStory ? 68 : 54;
    const cardTop = isStory ? 116 : 54;
    const cardBottomPad = isStory ? (showWm ? 120 : 84) : (showWm ? 88 : 54);
    const cardW = W - pad * 2;
    const cardH = H - cardTop - cardBottomPad;

    ctx.save();
    ctx.shadowColor = isLight ? 'rgba(30,20,15,0.10)' : 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = theme.surface;
    fillRoundRect(ctx, pad, cardTop, cardW, cardH, 38);
    ctx.restore();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    strokeRoundRect(ctx, pad, cardTop, cardW, cardH, 38);

    const innerPad = isStory ? 64 : 52;
    const leftX = pad + innerPad;
    const contentW = cardW - innerPad * 2;

    const headY = cardTop + (isStory ? 54 : 42);
    drawHueletMark(ctx, leftX, headY, 40, theme.surface2);

    const tagText = meta.reviewTag || 'REVIEW';
    ctx.font = `800 ${isStory ? 22 : 19}px ${font}`;
    const tagW = ctx.measureText(tagText).width + 34;
    ctx.fillStyle = accent + '24';
    fillRoundRect(ctx, leftX + contentW - tagW, headY + 2, tagW, 38, 19);
    ctx.fillStyle = accent;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(tagText, leftX + contentW - tagW / 2, headY + 21);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.muted;
    ctx.font = `700 ${isStory ? 24 : 21}px ${font}`;
    ctx.fillText((d.topic && d.topic.name) || 'Huelet', leftX + 56, headY + 20);

    let quoteTopY = 0;
    const covBorder = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.12)';

    if (isStory) {
      const isSqArt = !meta.portrait;
      const covW = isSqArt ? 460 : 380;
      const covH = isSqArt ? 460 : 570;
      const covX = (W - covW) / 2;
      const covY = headY + 78;
      drawCoverFramed(ctx, img, covX, covY, covW, covH, 26, accent, theme.surface2, theme.text, covBorder, d.title, font);

      let y = covY + covH + 54;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.text;
      ctx.font = `800 50px ${font}`;
      wrapCanvasLines(ctx, d.title || 'Untitled', contentW, 2).forEach(line => {
        ctx.fillText(line, W / 2, y);
        y += 60;
      });
      if (metaBits) {
        y += 4;
        ctx.fillStyle = theme.muted;
        ctx.font = `600 26px ${font}`;
        wrapCanvasLines(ctx, metaBits, contentW, 2).forEach(line => {
          ctx.fillText(line, W / 2, y);
          y += 34;
        });
      }
      y += 26;
      const mH = drawHueletScoreMeter(ctx, W / 2, y, score, d.optLabel, true, !isLight, font, false);
      if (mH) y += mH + 22;
      quoteTopY = y + 8;
    } else {
      const isSqArt = !meta.portrait;
      const covW = isSqArt ? 280 : 210;
      const covH = isSqArt ? 280 : 315;
      const covY = headY + 66;
      drawCoverFramed(ctx, img, leftX, covY, covW, covH, 20, accent, theme.surface2, theme.text, covBorder, d.title, font);

      const tx = leftX + covW + 38;
      const tw = contentW - covW - 38;
      let ty = covY + 8;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.text;
      ctx.font = `800 42px ${font}`;
      wrapCanvasLines(ctx, d.title || 'Untitled', tw, 3).forEach(line => {
        ctx.fillText(line, tx, ty);
        ty += 50;
      });
      if (metaBits) {
        ty += 6;
        ctx.fillStyle = theme.muted;
        ctx.font = `600 23px ${font}`;
        wrapCanvasLines(ctx, metaBits, tw, 2).forEach(line => {
          ctx.fillText(line, tx, ty);
          ty += 30;
        });
      }
      ty += 18;
      const mH = drawHueletScoreMeter(ctx, tx, ty, score, d.optLabel, false, !isLight, font, true);
      quoteTopY = Math.max(covY + covH, ty + (mH || 0)) + 34;
    }

    const footerAreaH = isStory ? 90 : 72;
    const availQuoteH = Math.max(120, (cardTop + cardH - footerAreaH) - quoteTopY);
    if (reviewStr) {
      const isShort = reviewStr.length <= 75;
      const isMed = reviewStr.length <= 165;
      const qFontSize = isStory ? (isShort ? 44 : (isMed ? 36 : 30)) : (isShort ? 36 : (isMed ? 30 : 26));
      const qLineH = Math.round(qFontSize * 1.4);
      const maxQLines = Math.max(2, Math.floor((availQuoteH - 72) / qLineH));
      ctx.font = `600 ${qFontSize}px ${font}`;
      const qLines = wrapCanvasLines(ctx, `“${reviewStr}”`, contentW - 84, maxQLines);
      const qBlockH = qLines.length * qLineH;
      const boxH = Math.min(availQuoteH, Math.max(150, qBlockH + 84));
      const boxY = quoteTopY + Math.max(0, (availQuoteH - boxH) / 2);

      ctx.fillStyle = theme.surface2;
      fillRoundRect(ctx, leftX, boxY, contentW, boxH, 26);
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.5;
      strokeRoundRect(ctx, leftX, boxY, contentW, boxH, 26);

      ctx.fillStyle = accent;
      fillRoundRect(ctx, leftX + 24, boxY + 26, 7, boxH - 52, 3.5);

      ctx.fillStyle = theme.text;
      ctx.textAlign = isShort && qLines.length <= 2 ? 'center' : 'left';
      ctx.textBaseline = 'top';
      let qy = boxY + (boxH - qBlockH) / 2;
      const textX = (isShort && qLines.length <= 2) ? (leftX + contentW / 2 + 6) : (leftX + 50);
      qLines.forEach(line => {
        ctx.fillText(line, textX, qy);
        qy += qLineH;
      });
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.muted;
    ctx.font = `600 ${isStory ? 24 : 20}px ${font}`;
    ctx.fillText(byLine, W / 2, cardTop + cardH - (isStory ? 42 : 34));

    if (showWm) {
      ctx.fillStyle = theme.muted;
      ctx.globalAlpha = 0.65;
      ctx.font = `700 ${isStory ? 22 : 18}px ${font}`;
      ctx.fillText(`MADE WITH HUELET  ·  ${state.currentYear}`, W / 2, H - (isStory ? 56 : 40));
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'left';
  }

  ['review-fmt-story', 'review-fmt-square'].forEach(id => {
    document.getElementById(id).onclick = (e) => {
      reviewCardFormat = e.currentTarget.dataset.fmt === 'square' ? 'square' : 'story';
      document.getElementById('review-fmt-story').classList.toggle('active', reviewCardFormat === 'story');
      document.getElementById('review-fmt-square').classList.toggle('active', reviewCardFormat === 'square');
      renderReviewCardCanvas();
    };
  });

  document.querySelectorAll('#review-style-pills .review-style-pill').forEach(btn => {
    btn.onclick = () => {
      reviewCardStyle = btn.dataset.style || 'editorial';
      document.querySelectorAll('#review-style-pills .review-style-pill').forEach(b => {
        b.classList.toggle('active', b.dataset.style === reviewCardStyle);
      });
      renderReviewCardCanvas();
      hapticTap(8);
    };
  });

  document.getElementById('review-card-quote-input').addEventListener('input', () => {
    updateReviewQuoteCounter();
    renderReviewCardCanvas();
  });

  document.getElementById('review-card-share-btn').onclick = async () => {
    const canvas = document.getElementById('review-card-canvas');
    const slug = ((activeReviewCardData && activeReviewCardData.title) || 'review').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'review';
    const fileName = `huelet-${reviewCardStyle}-${slug}.png`;
    try {
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `${activeReviewCardData ? activeReviewCardData.title : 'My Review'} — Huelet` });
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName; a.click();
      URL.revokeObjectURL(url);
      showToast('Review card saved (.png)!');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      showToast('Could not export review card');
    }
  };

  // =========================================================
  // PARTNER SHARE & COMPARE MODAL
  // =========================================================
  let currentShareUrl = '';
  let partnerShareScope = 'all'; // 'all' | 'one'

  async function refreshMyShareLink() {
    const topic = getActiveTopic();
    const name = document.getElementById('my-display-name').value;
    state.prefs.displayName = name;
    saveState();
    const includeTitlesEl = document.getElementById('partner-include-titles');
    const includeTitles = includeTitlesEl ? includeTitlesEl.checked : true;
    const includeReviewsEl = document.getElementById('partner-include-reviews');
    const includeReviews = includeReviewsEl ? includeReviewsEl.checked : true;
    const scopeOneBtn = document.getElementById('partner-scope-one');
    const scopeAllBtn = document.getElementById('partner-scope-all');
    if (scopeOneBtn) {
      scopeOneBtn.textContent = `${topic.name} Only`;
      scopeOneBtn.classList.toggle('active', partnerShareScope === 'one');
      scopeOneBtn.setAttribute('aria-selected', String(partnerShareScope === 'one'));
    }
    if (scopeAllBtn) {
      scopeAllBtn.textContent = `All Topics (${state.currentYear})`;
      scopeAllBtn.classList.toggle('active', partnerShareScope === 'all');
      scopeAllBtn.setAttribute('aria-selected', String(partnerShareScope === 'all'));
    }
    const res = await encodePartnerSnapshot(topic, state.currentYear, name || 'Me', {
      scope: partnerShareScope,
      includeTitles,
      includeReviews
    });
    currentShareUrl = `${location.origin}${location.pathname}#share=${res.code}`;
    document.getElementById('my-share-link-box').textContent = currentShareUrl;
    const sumEl = document.getElementById('partner-share-summary');
    if (sumEl) {
      const topicTxt = res.topicCount === 1 ? topic.name : `${res.topicCount} topics`;
      const extraBits = [res.includeTitles ? 'Titles' : '', res.includeReviews ? 'Reviews' : ''].filter(Boolean);
      sumEl.textContent = `${topicTxt} · ${pluralDays(res.totalDays)}${extraBits.length ? ` · + ${extraBits.join(' & ')}` : ''}`;
    }
  }

  function renderSavedPartners() {
    const list = document.getElementById('partner-saved-list');
    list.innerHTML = '';
    if (!state.partners.length) {
      list.innerHTML = `<div class="empty-state" style="padding:16px;">No partner snapshots saved yet.<br/>Ask your partner to tap <strong>Partner → Share Your Year</strong> and text you their link.</div>`;
      return;
    }

    state.partners.forEach(p => {
      const isAct = activePartnerId === p.id;
      const matchTopic = findMatchingLocalTopicForPartner(p);
      const pView = getPartnerTopicView(p, matchTopic) || p;
      const pm = computePartnerMetrics(matchTopic, p.year, pView);
      const topicCount = Array.isArray(p.topics) && p.topics.length ? p.topics.length : 1;
      const daysCount = topicCount > 1
        ? p.topics.reduce((s, tp) => s + Object.keys(tp.days || {}).length, 0)
        : Object.keys(p.days || {}).length;
      const syncTxt = formatRelativeSync(p.savedAt);
      const scopeBadge = topicCount > 1 ? `${topicCount} topics` : p.topicName;
      const card = document.createElement('div');
      card.className = 'partner-card' + (isAct ? ' active' : '');
      card.innerHTML = `
        <div class="partner-card-info">
          <div class="partner-card-title">${escapeHtml(p.name)} · ${p.year} · ${escapeHtml(scopeBadge)}</div>
          <div class="partner-card-sub">
            ${pluralDays(daysCount)}${pm.overlapDays > 0 ? ` · ${pm.overlapDays}d together` : ''}${syncTxt ? ` · ${escapeHtml(syncTxt)}` : ''}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="btn ${isAct ? 'btn-secondary' : 'btn-primary'}" style="padding:7px 10px;font-size:0.76rem;flex:none;">${isAct ? 'Active' : 'View'}</button>
          <button type="button" class="icon-btn" style="width:32px;height:32px;" aria-label="Remove snapshot">✕</button>
        </div>
      `;
      const [cmpBtn, delBtn] = card.querySelectorAll('button');
      cmpBtn.onclick = () => {
        if (isAct) activePartnerId = null;
        else activatePartnerSnapshot(p);
        closeModal('partner-modal');
        render();
        showToast(activePartnerId ? `Comparing with ${p.name}` : 'Exited compare mode');
      };
      delBtn.onclick = () => {
        const snapshotPartner = JSON.parse(JSON.stringify(p));
        const wasActive = activePartnerId === p.id;
        if (wasActive) activePartnerId = null;
        state.partners = state.partners.filter(x => x.id !== p.id);
        saveState();
        renderSavedPartners();
        render();
        showToast(`Removed ${p.name}'s snapshot`, () => {
          state.partners.push(snapshotPartner);
          if (wasActive) activePartnerId = snapshotPartner.id;
          saveState();
          renderSavedPartners();
          render();
          showToast(`Restored ${snapshotPartner.name}`);
        });
      };
      list.appendChild(card);
    });
  }

  function renderHotStreaksPane() {
    const pSel = document.getElementById('hot-streak-partner-select');
    const tSel = document.getElementById('hot-streak-topic-select');
    const createBtn = document.getElementById('hot-streak-create-btn');
    const list = document.getElementById('hot-streak-list');
    if (!pSel || !tSel || !list) return;

    pSel.innerHTML = '';
    if (!state.partners.length) {
      pSel.innerHTML = `<option value="">Add a partner first</option>`;
      pSel.disabled = true;
      createBtn.disabled = true;
    } else {
      pSel.disabled = false;
      createBtn.disabled = false;
      state.partners.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} (${p.year})`;
        pSel.appendChild(opt);
      });
      if (activePartnerId && state.partners.some(p => p.id === activePartnerId)) {
        pSel.value = activePartnerId;
      }
    }

    tSel.innerHTML = '';
    const activeT = getActiveTopic();
    state.topics.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.name;
      tSel.appendChild(opt);
    });
    if (activeT) tSel.value = activeT.id;

    list.innerHTML = '';
    if (!state.hotStreaks.length) {
      list.innerHTML = `<div class="empty-state" style="padding:14px;">No active Hot Streaks yet.<br/>Pick a partner &amp; topic above (like <strong>Books</strong> or <strong>Daily Habits</strong>) to start one!</div>`;
      return;
    }

    state.hotStreaks.forEach(pact => {
      const hs = computeHotStreakState(pact);
      const card = document.createElement('div');
      card.className = 'hot-streak-card' + (hs.atRisk ? ' at-risk' : '');
      const saveTxt = hs.atRisk
        ? `<span class="hot-streak-pill risk">⚠️ Save Needed Today</span>`
        : (hs.saveUsed
          ? `<span class="hot-streak-pill save-used">🛡️ Save Used</span>`
          : `<span class="hot-streak-pill save-ready">🛡️ 1-Time Save Ready</span>`);
      card.innerHTML = `
        <div class="hot-streak-card-info">
          <div class="hot-streak-card-title">🔥 ${hs.streak}d · ${escapeHtml(hs.topicName)} with ${escapeHtml(hs.partnerName)}</div>
          <div class="hot-streak-card-sub">
            <span>Best: ${hs.bestStreak}d</span>
            <span>· You ${hs.youDoneToday ? '✓' : '○'}</span>
            <span>· ${escapeHtml(hs.partnerName.split(' ')[0])} ${hs.partnerDoneToday ? '✓' : '○'}</span>
            ${saveTxt}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="hot-streak-nudge-btn">Nudge</button>
          <button type="button" class="icon-btn" style="width:30px;height:30px;" aria-label="Remove Hot Streak">✕</button>
        </div>
      `;
      const [nudgeBtn, delBtn] = card.querySelectorAll('button');
      nudgeBtn.onclick = () => sendHotStreakNudge(pact, hs);
      delBtn.onclick = () => {
        const snapshotPact = JSON.parse(JSON.stringify(pact));
        state.hotStreaks = state.hotStreaks.filter(x => x.id !== pact.id);
        saveState();
        renderHotStreaksPane();
        render();
        showToast(`Ended ${pact.topicName} Hot Streak`, () => {
          state.hotStreaks.unshift(snapshotPact);
          saveState();
          renderHotStreaksPane();
          render();
          showToast('Hot Streak restored!');
        });
      };
      list.appendChild(card);
    });
  }

  document.getElementById('hot-streak-create-btn').onclick = () => {
    const pId = document.getElementById('hot-streak-partner-select').value;
    const tId = document.getElementById('hot-streak-topic-select').value;
    const partner = state.partners.find(p => p.id === pId);
    const topic = state.topics.find(t => t.id === tId);
    if (!partner || !topic) return showToast('Add a partner snapshot first to start a Hot Streak');

    const dup = state.hotStreaks.find(hs => hs.partnerId === partner.id && hs.topicId === topic.id);
    if (dup) {
      showToast(`You already have a ${topic.name} Hot Streak with ${partner.name}!`);
      return;
    }

    const now = new Date();
    state.hotStreaks.unshift({
      id: 'hs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      partnerId: partner.id,
      partnerName: partner.name,
      topicId: topic.id,
      topicName: topic.name,
      startedAt: `${now.getFullYear()}-${formatDateKey(now.getMonth(), now.getDate())}`,
      createdAt: Date.now()
    });
    state.activeTopicId = topic.id;
    saveState();
    renderHotStreaksPane();
    render();
    hapticTap(14);
    showToast(`🔥 Started ${topic.name} Hot Streak with ${partner.name}!`);
  };

  function setPartnerTab(tab) {
    const isShare = tab === 'share';
    const isCompare = tab === 'compare';
    const isStreak = tab === 'streak';
    document.getElementById('partner-tab-share').classList.toggle('active', isShare);
    document.getElementById('partner-tab-compare').classList.toggle('active', isCompare);
    document.getElementById('partner-tab-streak').classList.toggle('active', isStreak);
    document.getElementById('partner-share-pane').style.display = isShare ? 'block' : 'none';
    document.getElementById('partner-compare-pane').style.display = isCompare ? 'block' : 'none';
    document.getElementById('partner-streak-pane').style.display = isStreak ? 'block' : 'none';
    if (isShare) refreshMyShareLink();
    else if (isCompare) renderSavedPartners();
    else renderHotStreaksPane();
  }

  document.getElementById('partner-btn').onclick = () => {
    document.getElementById('my-display-name').value = state.prefs.displayName || '';
    setPartnerTab(activePartnerId ? 'compare' : 'share');
    openModal('partner-modal');
  };
  document.getElementById('partner-tab-share').onclick = () => setPartnerTab('share');
  document.getElementById('partner-tab-compare').onclick = () => setPartnerTab('compare');
  document.getElementById('partner-tab-streak').onclick = () => setPartnerTab('streak');
  document.getElementById('my-display-name').oninput = () => refreshMyShareLink();
  document.getElementById('partner-scope-all').onclick = () => { partnerShareScope = 'all'; refreshMyShareLink(); };
  document.getElementById('partner-scope-one').onclick = () => { partnerShareScope = 'one'; refreshMyShareLink(); };
  document.getElementById('partner-include-titles').onchange = () => refreshMyShareLink();
  document.getElementById('partner-include-reviews').onchange = () => refreshMyShareLink();
  document.getElementById('partner-view-mine').onclick = () => { partnerViewMode = 'mine'; render(); };
  document.getElementById('partner-view-theirs').onclick = () => { partnerViewMode = 'theirs'; render(); };

  document.getElementById('copy-share-link-btn').onclick = async () => {
    await refreshMyShareLink();
    try { await navigator.clipboard.writeText(currentShareUrl); showToast('Share link copied!'); }
    catch (e) { showToast('Select & copy the link box above'); }
  };

  document.getElementById('native-share-link-btn').onclick = async () => {
    await refreshMyShareLink();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${state.prefs.displayName || 'My'} ${state.currentYear} in Pixels`,
          text: 'Compare your Year in Pixels with mine on Huelet!',
          url: currentShareUrl
        });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(currentShareUrl); showToast('Share link copied — paste in iMessage or WhatsApp!'); }
    catch (e) { showToast('Link ready above'); }
  };

  function activatePartnerSnapshot(snap) {
    activePartnerId = snap.id;
    partnerViewMode = 'theirs';
    state.currentYear = snap.year;
    if (viewMode === 'shelf') viewMode = 'grid';
    const current = getActiveTopic();
    if (!getPartnerTopicView(snap, current)) {
      const match = findMatchingLocalTopicForPartner(snap);
      if (match) state.activeTopicId = match.id;
    }
    saveState();
  }

  document.getElementById('partner-import-btn').onclick = async () => {
    const raw = document.getElementById('partner-import-input').value.trim();
    if (!raw) return showToast('Paste a partner link or code first');
    try {
      const snap = await decodePartnerSnapshot(raw);
      const isBundle = Array.isArray(snap.topics) && snap.topics.length > 1;
      state.partners = state.partners.filter(p => {
        if (p.name.toLowerCase() !== snap.name.toLowerCase() || p.year !== snap.year) return true;
        if (isBundle) return false;
        return p.topicName !== snap.topicName;
      });
      state.partners.unshift(snap);
      activatePartnerSnapshot(snap);
      document.getElementById('partner-import-input').value = '';
      renderSavedPartners();
      render();
      closeModal('partner-modal');
      const scopeMsg = isBundle ? `${snap.topics.length} topics` : snap.topicName;
      showToast(`Comparing with ${snap.name} (${scopeMsg})!`);
    } catch (err) {
      showToast('That partner link looks incomplete or invalid — ask them to resend it');
    }
  };

  document.getElementById('exit-partner-compare').onclick = () => { activePartnerId = null; render(); };

  async function checkIncomingShareHash() {
    if (!location.hash || !location.hash.startsWith('#share=')) return;
    const raw = location.hash;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const snap = await decodePartnerSnapshot(raw);
      const isBundle = Array.isArray(snap.topics) && snap.topics.length > 1;
      state.partners = state.partners.filter(p => {
        if (p.name.toLowerCase() !== snap.name.toLowerCase() || p.year !== snap.year) return true;
        if (isBundle) return false;
        return p.topicName !== snap.topicName;
      });
      state.partners.unshift(snap);
      activatePartnerSnapshot(snap);
      render();
      const scopeMsg = isBundle ? `${snap.topics.length} topics` : snap.topicName;
      showToast(`Loaded ${snap.name}'s ${snap.year} snapshot (${scopeMsg})!`);
    } catch (e) {
      showToast('That partner link looks incomplete or cut off — ask them to resend it!');
    }
  }

  // =========================================================
  // APPEARANCE MODAL (Themes & Pixel Styles)
  // =========================================================
  let nonePreviewTimers = [];

  function clearNonePreviewTimers() {
    nonePreviewTimers.forEach(id => clearTimeout(id));
    nonePreviewTimers = [];
  }

  function renderAppearanceModal() {
    clearNonePreviewTimers();
    const tGrid = document.getElementById('theme-grid');
    tGrid.innerHTML = '';
    THEMES.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-card' + (state.prefs.theme === t.id ? ' active' : '');
      btn.innerHTML = `
        <div class="theme-preview" style="background:${t.bg};">
          <div class="theme-preview-dots">${t.dots.map(c => `<span style="background:${c}"></span>`).join('')}</div>
          <span style="width:13px;height:13px;border-radius:50%;background:${t.accent};display:block;flex-shrink:0;"></span>
        </div>
        <span class="theme-name">${t.name}</span>
        <span class="theme-desc">${t.desc}</span>
      `;
      btn.onclick = () => {
        state.prefs.theme = t.id;
        saveState();
        applyPreferences();
        tGrid.querySelectorAll('.theme-card').forEach((el, idx) => {
          el.classList.toggle('active', THEMES[idx].id === t.id);
        });
      };
      tGrid.appendChild(btn);
    });

    const sGrid = document.getElementById('style-grid');
    sGrid.innerHTML = '';
    const sampleColors = ['#2ea87e', '#e5b368', '#e07a5f', '#9d7cd8'];
    PIXEL_STYLES.forEach(p => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'style-card' + (state.prefs.pixelStyle === p.id ? ' active' : '');
      btn.innerHTML = `
        <div class="style-sample">${sampleColors.map(c => `<span style="background:${c};border-radius:${p.radius};"></span>`).join('')}</div>
        <span>${p.name}</span>
      `;
      btn.onclick = () => {
        state.prefs.pixelStyle = p.id;
        saveState();
        applyPreferences();
        // Update active state in place so the animation preview pixels morph shape live!
        sGrid.querySelectorAll('.style-card').forEach((el, idx) => {
          el.classList.toggle('active', PIXEL_STYLES[idx].id === p.id);
        });
        renderGrid(getActiveTopic(), getActivePartner());
      };
      sGrid.appendChild(btn);
    });

    const aGrid = document.getElementById('anim-grid');
    aGrid.innerHTML = '';
    PIXEL_ANIMS.forEach(a => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'anim-card' + (state.prefs.pixelAnim === a.id ? ' active' : '');
      btn.dataset.animId = a.id;
      const dotClass = a.id === 'none' ? 'anim-demo-dot is-blank' : 'anim-demo-dot';
      btn.innerHTML = `
        <span class="${dotClass}"></span>
        <span>${a.name}</span>
      `;
      btn.onclick = () => {
        clearNonePreviewTimers();
        hapticTap(10);
        state.prefs.pixelAnim = a.id;
        saveState();
        applyPreferences();
        aGrid.querySelectorAll('.anim-card').forEach((el) => {
          const isTarget = el.dataset.animId === a.id;
          el.classList.toggle('active', isTarget);
          const d = el.querySelector('.anim-demo-dot');
          if (!d) return;
          d.classList.remove('pop', 'is-instant-fill');
          if (el.dataset.animId === 'none') d.classList.add('is-blank');
        });
        const activeDot = btn.querySelector('.anim-demo-dot');
        if (!activeDot) return;
        if (a.id === 'none') {
          // Demonstrate instant snap: blank -> immediately filled (0ms, no motion) -> blank
          activeDot.classList.add('is-blank');
          activeDot.classList.remove('is-instant-fill');
          nonePreviewTimers.push(setTimeout(() => {
            activeDot.classList.remove('is-blank');
            activeDot.classList.add('is-instant-fill');
          }, 150));
          nonePreviewTimers.push(setTimeout(() => {
            activeDot.classList.remove('is-instant-fill');
            activeDot.classList.add('is-blank');
          }, 1050));
        } else {
          activeDot.style.setProperty('--pop-color', 'var(--accent)');
          void activeDot.offsetWidth;
          activeDot.classList.add('pop');
        }
      };
      aGrid.appendChild(btn);
    });

    const cbToggle = document.getElementById('colorblind-toggle');
    if (cbToggle) {
      cbToggle.checked = !!state.prefs.colorblind;
      cbToggle.onchange = (e) => {
        state.prefs.colorblind = e.target.checked;
        saveState();
        render();
        showToast(state.prefs.colorblind ? 'Colorblind-Safe Palette enabled' : 'Standard colors restored');
      };
    }
  }

  document.getElementById('open-appearance-btn').onclick = () => {
    closeModal('backup-modal');
    renderAppearanceModal();
    openModal('appearance-modal');
  };

  // =========================================================
  // 2-STEP FIRST-TIME WELCOME ONBOARDING (With 4-Day Kickstart)
  // =========================================================
  let onboardSelectedNames = new Set(['Mood', 'Daily Habits', 'Movies & TV', 'Books']);
  let onboardKickstartMap = {}; // offset (0=today, 1=yesterday, 2, 3) -> optionId

  function openOnboarding(isReplay = false) {
    document.getElementById('onboard-step-1').style.display = 'block';
    document.getElementById('onboard-step-2').style.display = 'none';
    if (isReplay) {
      onboardSelectedNames = new Set(state.topics.map(t => t.name));
    } else {
      onboardSelectedNames = new Set(['Mood', 'Daily Habits', 'Movies & TV', 'Books']);
    }
    onboardKickstartMap = {};
    renderOnboardingStep1();
    openModal('onboarding-modal');
  }

  function renderOnboardingStep1() {
    const starterPresets = TOPIC_PRESETS.slice(0, 6);
    const wrap = document.getElementById('onboard-topics');
    wrap.innerHTML = '';
    starterPresets.forEach(p => {
      const isSel = onboardSelectedNames.has(p.name);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'onboard-topic-card' + (isSel ? ' selected' : '');
      const c = (p.options[0] && p.options[0].color) || '#e5b368';
      btn.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:8px;font-size:0.83rem;font-weight:700;">
          <span class="legend-swatch" style="background:${c}"></span>
          <span>${escapeHtml(p.name)}</span>
        </span>
        <span style="font-weight:800;color:var(--accent);">${isSel ? '✓' : ''}</span>
      `;
      btn.onclick = () => {
        if (onboardSelectedNames.has(p.name)) {
          if (onboardSelectedNames.size <= 1) return;
          onboardSelectedNames.delete(p.name);
        } else {
          onboardSelectedNames.add(p.name);
        }
        renderOnboardingStep1();
      };
      wrap.appendChild(btn);
    });

    const tWrap = document.getElementById('onboard-themes');
    tWrap.innerHTML = '';
    THEMES.forEach(t => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'onboard-theme-pill' + (state.prefs.theme === t.id ? ' active' : '');
      pill.innerHTML = `<span class="legend-swatch" style="background:${t.bg};border:1.5px solid ${t.accent};"></span><span>${t.name}</span>`;
      pill.onclick = () => {
        state.prefs.theme = t.id;
        saveState();
        applyPreferences();
        renderOnboardingStep1();
      };
      tWrap.appendChild(pill);
    });
  }

  function renderOnboardingStep2() {
    const legendEl = document.getElementById('onboard-kickstart-legend');
    const daysEl = document.getElementById('onboard-kickstart-days');
    const moodTopic = state.topics.find(t => t.name.toLowerCase() === 'mood') || state.topics[0];
    const opts = moodTopic.options.slice(0, 5);

    legendEl.innerHTML = opts.map(opt => {
      const col = getOptionColor(moodTopic, opt);
      const shortLbl = opt.label.split(/[\/·]/)[0].trim();
      return `<span class="kickstart-legend-item"><span class="legend-swatch" style="background:${col};width:9px;height:9px;"></span>${escapeHtml(shortLbl)}</span>`;
    }).join('');

    daysEl.innerHTML = '';
    const now = new Date();
    const dayTitles = ['Today', 'Yesterday', '2 days ago', '3 days ago'];
    for (let offset = 0; offset < 4; offset++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const dateSub = `${WEEKDAYS[dt.getDay()]}, ${MONTHS_ABBR[dt.getMonth()]} ${dt.getDate()}`;
      const chosenId = onboardKickstartMap[offset] || null;

      const row = document.createElement('div');
      row.className = 'kickstart-day-row';
      row.innerHTML = `
        <div class="kickstart-day-label">
          <strong>${dayTitles[offset]}</strong>
          <span>${escapeHtml(dateSub)}</span>
        </div>
        <div class="kickstart-dots"></div>
      `;
      const dotsWrap = row.querySelector('.kickstart-dots');
      opts.forEach(opt => {
        const col = getOptionColor(moodTopic, opt);
        const isSel = chosenId === opt.id;
        const dotBtn = document.createElement('button');
        dotBtn.type = 'button';
        dotBtn.className = 'kickstart-dot-btn' + (isSel ? ' selected' : '');
        dotBtn.style.background = col;
        dotBtn.style.color = contrastTextColor(col);
        dotBtn.title = opt.label;
        dotBtn.setAttribute('aria-label', `${dayTitles[offset]}: ${opt.label}`);
        dotBtn.textContent = isSel ? '✓' : '';
        dotBtn.onclick = () => {
          onboardKickstartMap[offset] = isSel ? null : opt.id;
          renderOnboardingStep2();
        };
        dotsWrap.appendChild(dotBtn);
      });
      daysEl.appendChild(row);
    }

    const pickedCount = Object.values(onboardKickstartMap).filter(Boolean).length;
    document.getElementById('onboard-finish-btn').textContent =
      pickedCount > 0 ? `Start My Year (${pickedCount} ${pickedCount === 1 ? 'pixel' : 'pixels'})` : 'Start My Year';
  }

  document.getElementById('onboard-next-btn').onclick = () => {
    // Non-destructively add any selected starter presets not yet in state.topics
    const existingNames = new Set(state.topics.map(t => t.name.toLowerCase()));
    TOPIC_PRESETS.slice(0, 6).forEach((p, idx) => {
      if (onboardSelectedNames.has(p.name) && !existingNames.has(p.name.toLowerCase())) {
        state.topics.push({
          id: 'topic_' + Date.now() + '_' + idx,
          name: p.name,
          multi: p.multi,
          mediaType: p.mediaType || 'none',
          options: JSON.parse(JSON.stringify(p.options))
        });
      }
    });
    state.prefs.onboarded = true;
    saveState();
    render();
    document.getElementById('onboard-step-1').style.display = 'none';
    document.getElementById('onboard-step-2').style.display = 'block';
    renderOnboardingStep2();
  };

  document.getElementById('onboard-back-btn').onclick = () => {
    document.getElementById('onboard-step-2').style.display = 'none';
    document.getElementById('onboard-step-1').style.display = 'block';
  };

  document.getElementById('onboard-finish-btn').onclick = () => {
    state.prefs.onboarded = true;
    const pickedOffsets = Object.entries(onboardKickstartMap).filter(([, optId]) => Boolean(optId));
    if (pickedOffsets.length > 0) {
      const moodTopic = state.topics.find(t => t.name.toLowerCase() === 'mood') || state.topics[0];
      const now = new Date();
      state.currentYear = now.getFullYear();
      state.activeTopicId = moodTopic.id;
      pickedOffsets.forEach(([offStr, optId]) => {
        const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - Number(offStr));
        const y = dt.getFullYear();
        const dk = formatDateKey(dt.getMonth(), dt.getDate());
        const existing = getEntry(moodTopic.id, y, dk);
        setEntry(moodTopic.id, y, dk, {
          colors: [optId],
          note: existing.note || '',
          highlight: existing.highlight || '',
          creator: existing.creator || '',
          coverUrl: existing.coverUrl || ''
        });
        if (Number(offStr) === 0) {
          const opt = moodTopic.options.find(o => o.id === optId);
          lastPoppedKey = dk;
          lastPoppedColor = opt ? getOptionColor(moodTopic, opt) : '';
        }
      });
      showToast(pickedOffsets.length === 1 ? 'Your first pixel is live!' : `Kickstarted your year with ${pickedOffsets.length} pixels!`);
    }
    saveState();
    closeModal('onboarding-modal');
    render();
    setTimeout(() => startSpotlightTour(), 240);
  };

  // =========================================================
  // INTERACTIVE SPOTLIGHT WALKTHROUGH TOUR
  // =========================================================
  const TOUR_STEPS = [
    {
      selectors: ['.topics-scroll-wrap', '#add-topic-btn'],
      radius: 22,
      pad: 6,
      title: 'Track Everything in One Place',
      desc: 'Switch between Mood, Daily Habits, Movies & TV, Books, Video Games, or Music — and tap + Topic anytime to build your own custom tracker.'
    },
    {
      selectors: ['#log-today-btn'],
      radius: 999,
      pad: 6,
      title: 'Your 5-Second Daily Check-In',
      desc: 'Tap Log Today each night to check in across every topic from one unified screen — including ratings, notes, photos, and Song of the Day.'
    },
    {
      selectors: ['#legend-card'],
      radius: 16,
      pad: 6,
      title: 'Quick-Paint & Custom Colors',
      desc: 'Tap any color here to turn on Quick-Paint and color multiple days in one tap, or tap Edit Topic to customize your labels, ratings, and colors.'
    },
    {
      selectors: ['.grid-topbar'],
      radius: 14,
      pad: 6,
      title: 'Views, Memories, Posters & Partner',
      desc: 'Flip between Year, Month, and Cover Shelf views — or open Memories & Soundtrack, create Posters & Timelapses, and compare grids with a Partner.'
    },
    {
      selectors: ['#insights-card'],
      radius: 16,
      pad: 6,
      title: 'Streaks & Smart Habit Patterns',
      desc: 'Watch your streaks, monthly rhythm, and cross-topic Patterns unlock automatically as you log — showing what actually boosts your best days.'
    },
    {
      selectors: ['#backup-btn'],
      radius: 12,
      pad: 6,
      title: 'Settings, Themes & Backup',
      desc: 'Tap the gear icon anytime to change your Theme, Pixel Shape, Fill Animation, Week Start, or save a Cloud Backup.'
    }
  ];

  let tourActive = false;
  let tourIndex = 0;
  let tourScrollTimer = null;

  function getTourTargetRect(step) {
    const rects = (step.selectors || [])
      .map(sel => document.querySelector(sel))
      .filter(Boolean)
      .map(el => el.getBoundingClientRect())
      .filter(r => r.width > 0 && r.height > 0);
    if (!rects.length) return null;
    const left = Math.min(...rects.map(r => r.left));
    const top = Math.min(...rects.map(r => r.top));
    const right = Math.max(...rects.map(r => r.right));
    const bottom = Math.max(...rects.map(r => r.bottom));
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  function positionTourStep(allowScroll = false) {
    if (!tourActive) return;
    const step = TOUR_STEPS[tourIndex];
    if (!step) return;

    const firstEl = (step.selectors || [])
      .map(sel => document.querySelector(sel))
      .find(el => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
    if (allowScroll && firstEl) {
      const r0 = firstEl.getBoundingClientRect();
      const outOfView = r0.top < 16 || r0.bottom > window.innerHeight - 16;
      if (outOfView) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        clearTimeout(tourScrollTimer);
        tourScrollTimer = setTimeout(() => positionTourStep(false), 380);
      }
    }

    const rect = getTourTargetRect(step);
    const spot = document.getElementById('tour-spotlight');
    const card = document.getElementById('tour-card');
    if (!rect) return;

    const pad = step.pad || 6;
    const sx = Math.max(6, rect.left - pad);
    const sy = Math.max(6, rect.top - pad);
    const sw = Math.min(window.innerWidth - sx - 6, rect.width + pad * 2);
    const sh = Math.min(window.innerHeight - sy - 6, rect.height + pad * 2);

    spot.style.left = `${sx}px`;
    spot.style.top = `${sy}px`;
    spot.style.width = `${sw}px`;
    spot.style.height = `${sh}px`;
    spot.style.borderRadius = `${step.radius || 14}px`;

    // Measure tooltip card & choose best side (below -> above -> right -> left -> bottom dock)
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = card.offsetWidth || Math.min(332, vw - 24);
    const ch = card.offsetHeight || 168;
    const gap = 14;
    const margin = 12;

    let cx = sx + sw / 2 - cw / 2;
    let cy = sy + sh + gap;

    if (sy + sh + gap + ch <= vh - margin) {
      // Fits below spotlight
      cy = sy + sh + gap;
      cx = Math.max(margin, Math.min(vw - cw - margin, sx + sw / 2 - cw / 2));
    } else if (sy - gap - ch >= margin) {
      // Fits above spotlight
      cy = sy - gap - ch;
      cx = Math.max(margin, Math.min(vw - cw - margin, sx + sw / 2 - cw / 2));
    } else if (sx + sw + gap + cw <= vw - margin) {
      // Fits to the right (great for tall sidebar cards on desktop/Fold!)
      cx = sx + sw + gap;
      cy = Math.max(margin, Math.min(vh - ch - margin, sy + sh / 2 - ch / 2));
    } else if (sx - gap - cw >= margin) {
      // Fits to the left
      cx = sx - gap - cw;
      cy = Math.max(margin, Math.min(vh - ch - margin, sy + sh / 2 - ch / 2));
    } else {
      // Fallback: dock cleanly near bottom on very short viewports
      cx = Math.max(margin, (vw - cw) / 2);
      cy = Math.max(margin, vh - ch - margin);
    }

    card.style.left = `${cx}px`;
    card.style.top = `${cy}px`;
  }

  function renderTourStep(allowScroll = true) {
    const step = TOUR_STEPS[tourIndex];
    if (!step) return endSpotlightTour();
    document.getElementById('tour-step-pill').textContent = `${tourIndex + 1} / ${TOUR_STEPS.length}`;
    document.getElementById('tour-title').textContent = step.title;
    document.getElementById('tour-desc').textContent = step.desc;

    const dotsWrap = document.getElementById('tour-dots');
    dotsWrap.innerHTML = TOUR_STEPS.map((_, i) =>
      `<span class="tour-dot${i === tourIndex ? ' active' : ''}"></span>`
    ).join('');

    const prevBtn = document.getElementById('tour-prev-btn');
    const nextBtn = document.getElementById('tour-next-btn');
    prevBtn.style.visibility = tourIndex === 0 ? 'hidden' : 'visible';
    nextBtn.textContent = tourIndex === TOUR_STEPS.length - 1 ? 'Got It ✓' : 'Next →';

    positionTourStep(allowScroll);
    requestAnimationFrame(() => positionTourStep(false));
  }

  function startSpotlightTour() {
    tourActive = true;
    tourIndex = 0;
    const layer = document.getElementById('tour-layer');
    layer.classList.add('open');
    layer.setAttribute('aria-hidden', 'false');
    renderTourStep(true);
  }

  function endSpotlightTour() {
    if (!tourActive) return;
    tourActive = false;
    clearTimeout(tourScrollTimer);
    const layer = document.getElementById('tour-layer');
    layer.classList.remove('open');
    layer.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('tour-next-btn').onclick = () => {
    if (tourIndex < TOUR_STEPS.length - 1) {
      tourIndex++;
      renderTourStep(true);
    } else {
      endSpotlightTour();
      showToast('All set — tap any day to log your year!');
    }
  };
  document.getElementById('tour-prev-btn').onclick = () => {
    if (tourIndex > 0) {
      tourIndex--;
      renderTourStep(true);
    }
  };
  document.getElementById('tour-skip-btn').onclick = endSpotlightTour;
  window.addEventListener('resize', () => { if (tourActive) positionTourStep(false); }, { passive: true });
  window.addEventListener('scroll', () => { if (tourActive) positionTourStep(false); }, { passive: true });

  // =========================================================
  // REORDER TOPICS MODAL (Touch/Pointer Drag + Up/Down Arrows)
  // =========================================================
  function moveTopicByIndex(fromIdx, toIdx) {
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= state.topics.length || toIdx >= state.topics.length || fromIdx === toIdx) return;
    const [moved] = state.topics.splice(fromIdx, 1);
    state.topics.splice(toIdx, 0, moved);
    saveState();
    renderReorderTopicsList();
    renderTopicsBar();
    hapticTap(6);
  }

  function renderReorderTopicsList() {
    const list = document.getElementById('reorder-topics-list');
    if (!list) return;
    list.innerHTML = '';

    state.topics.forEach((t, idx) => {
      const row = document.createElement('div');
      row.className = 'reorder-topic-item' + (t.id === state.activeTopicId ? ' is-active' : '');
      row.dataset.topicId = t.id;
      const firstColor = t.options[0] ? getOptionColor(t, t.options[0]) : '#e5b368';

      row.innerHTML = `
        <span class="reorder-drag-handle" title="Drag to reorder" aria-label="Drag ${escapeHtml(t.name)}">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" stroke-width="2.1" stroke-linecap="round"><line x1="5" y1="8" x2="19" y2="8"/><line x1="5" y1="12" x2="19" y2="12"/><line x1="5" y1="16" x2="19" y2="16"/></svg>
        </span>
        <div class="reorder-topic-meta">
          <span class="dot-preview" style="background:${firstColor};width:10px;height:10px;border-radius:50%;flex-shrink:0;"></span>
          <span class="reorder-topic-name">${escapeHtml(t.name)}</span>
          <span class="reorder-topic-pos">#${idx + 1}</span>
        </div>
        <div class="reorder-arrow-btns">
          <button type="button" class="reorder-arrow-btn" data-dir="-1" aria-label="Move ${escapeHtml(t.name)} up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="reorder-arrow-btn" data-dir="1" aria-label="Move ${escapeHtml(t.name)} down" ${idx === state.topics.length - 1 ? 'disabled' : ''}>↓</button>
        </div>
      `;

      row.querySelector('[data-dir="-1"]').onclick = () => moveTopicByIndex(idx, idx - 1);
      row.querySelector('[data-dir="1"]').onclick = () => moveTopicByIndex(idx, idx + 1);

      // Smooth pointer-capture drag on handle (works identically on Android, iOS, and desktop!)
      const handle = row.querySelector('.reorder-drag-handle');
      handle.addEventListener('pointerdown', (ev) => {
        if (state.topics.length <= 1) return;
        ev.preventDefault();
        handle.setPointerCapture(ev.pointerId);
        row.classList.add('dragging-row');
        let curIdx = state.topics.findIndex(x => x.id === t.id);

        const onMove = (mv) => {
          const rows = Array.from(list.querySelectorAll('.reorder-topic-item'));
          for (let i = 0; i < rows.length; i++) {
            if (i === curIdx) continue;
            const r = rows[i].getBoundingClientRect();
            const mid = r.top + r.height / 2;
            if ((i < curIdx && mv.clientY < mid) || (i > curIdx && mv.clientY > mid)) {
              const [moved] = state.topics.splice(curIdx, 1);
              state.topics.splice(i, 0, moved);
              curIdx = i;
              saveState();
              // Reorder DOM nodes directly during drag so pointer capture stays uninterrupted!
              const targetNode = rows[i];
              if (i < rows.indexOf(row)) list.insertBefore(row, targetNode);
              else list.insertBefore(row, targetNode.nextSibling);
              Array.from(list.querySelectorAll('.reorder-topic-item')).forEach((el, pos) => {
                const pEl = el.querySelector('.reorder-topic-pos');
                if (pEl) pEl.textContent = `#${pos + 1}`;
                const upB = el.querySelector('[data-dir="-1"]');
                const dnB = el.querySelector('[data-dir="1"]');
                if (upB) upB.disabled = pos === 0;
                if (dnB) dnB.disabled = pos === state.topics.length - 1;
              });
              renderTopicsBar();
              hapticTap(5);
              break;
            }
          }
        };

        const onUp = () => {
          row.classList.remove('dragging-row');
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
          renderReorderTopicsList();
        };

        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });

      list.appendChild(row);
    });
  }

  function openReorderTopicsModal() {
    renderReorderTopicsList();
    openModal('reorder-topics-modal');
  }

  document.getElementById('open-reorder-topics-btn').onclick = () => {
    closeModal('backup-modal');
    openReorderTopicsModal();
  };
  document.getElementById('open-reorder-from-topic-btn').onclick = () => {
    closeModal('topic-modal');
    openReorderTopicsModal();
  };

  // =========================================================
  // TOPIC MODAL (Create / Edit + Media Type Presets)
  // =========================================================
  let draftOptions = [];

  const FREE_TOPIC_OPTIONS = 5; // Planned free-tier cap (8 unlocked during beta / Pro tier)
  const MAX_TOPIC_OPTIONS = 8;
  const HUELET_CURATED_SWATCHES = [
    '#2ea87e', '#74b868', '#5ca4a9', '#4f86c6', '#6b6fd6', '#9d7cd8', '#c86b98', '#d4749c',
    '#dc5868', '#e07a5f', '#e3874f', '#e5b348', '#d4a373', '#8c9a6e', '#6f7c8a', '#524b5c'
  ];

  function hexToHsv(hex) {
    const clean = String(hex || '#2ea87e').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  }

  function hsvToHex(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (u) => Math.round(Math.max(0, Math.min(255, (u + m) * 255))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  let draftMediaType = 'none';
  let openColorPickerIdx = -1;

  function syncTopicModeControls() {
    const isRatedMode = draftMediaType !== 'none';
    const multiWrap = document.getElementById('topic-multi-wrap');
    const multiCheck = document.getElementById('topic-multi-check');
    if (multiWrap) multiWrap.style.display = isRatedMode ? 'none' : 'flex';
    if (isRatedMode && multiCheck) multiCheck.checked = false;

    const lbl = document.getElementById('topic-options-label');
    const cnt = document.getElementById('topic-options-count');
    const addBtn = document.getElementById('add-option-btn');
    if (isRatedMode) {
      if (lbl) lbl.textContent = 'Huelet Score (1–5 Scale)';
      if (cnt) cnt.textContent = 'Locked · Universal';
      if (addBtn) addBtn.style.display = 'none';
    } else {
      if (lbl) lbl.textContent = 'Colors & Labels';
      if (cnt) cnt.textContent = `${draftOptions.length} / ${MAX_TOPIC_OPTIONS}`;
      if (addBtn) {
        addBtn.style.display = 'block';
        const atMax = draftOptions.length >= MAX_TOPIC_OPTIONS;
        addBtn.disabled = atMax;
        addBtn.textContent = atMax ? `Max ${MAX_TOPIC_OPTIONS} Color Options` : '+ Add Color Option';
      }
    }
  }

  function openTopicModal(topicId) {
    editingTopicId = topicId;
    openColorPickerIdx = -1;
    const isNew = !topicId;
    document.getElementById('topic-modal-title').textContent = isNew ? 'Create New Topic' : 'Edit Topic';
    document.getElementById('presets-section').style.display = isNew ? 'block' : 'none';
    document.getElementById('delete-topic-btn').style.display = (!isNew && state.topics.length > 1) ? 'block' : 'none';
    const delConfirm = document.getElementById('topic-delete-confirm-card');
    if (delConfirm) delConfirm.style.display = 'none';
    const reorderLink = document.getElementById('open-reorder-from-topic-btn');
    if (reorderLink) reorderLink.style.display = (!isNew && state.topics.length > 1) ? 'inline-block' : 'none';

    if (isNew) {
      document.getElementById('topic-name-input').value = '';
      draftMediaType = 'none';
      document.getElementById('topic-multi-check').checked = false;
      draftOptions = [
        { id: 'opt_' + Date.now() + '_1', label: 'Completed', color: '#2ea87e' },
        { id: 'opt_' + Date.now() + '_2', label: 'Partial',   color: '#e6b84c' }
      ];
      renderPresets();
    } else {
      const topic = state.topics.find(t => t.id === topicId);
      document.getElementById('topic-name-input').value = topic.name;
      draftMediaType = topic.mediaType || 'none';
      document.getElementById('topic-multi-check').checked = !!topic.multi;
      draftOptions = JSON.parse(JSON.stringify(topic.options));
    }

    syncTopicModeControls();
    renderTopicOptionsEditor();
    openModal('topic-modal');
  }

  function renderPresets() {
    const wrap = document.getElementById('preset-pills');
    wrap.innerHTML = '';
    TOPIC_PRESETS.forEach(p => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset-btn';
      b.textContent = p.name;
      b.onclick = () => {
        openColorPickerIdx = -1;
        wrap.querySelectorAll('.preset-btn').forEach(btn => btn.classList.toggle('active', btn === b));
        document.getElementById('topic-name-input').value = p.mediaType === 'rated' ? '' : p.name;
        draftMediaType = p.mediaType || 'none';
        document.getElementById('topic-multi-check').checked = p.multi;
        draftOptions = p.options.map((o, i) => ({
          id: 'opt_' + Date.now() + '_' + i, label: o.label, color: o.color
        }));
        syncTopicModeControls();
        renderTopicOptionsEditor();
        if (p.mediaType === 'rated') document.getElementById('topic-name-input').focus();
      };
      wrap.appendChild(b);
    });
  }

  function buildHueletColorTray(idx, swatchBtn) {
    const tray = document.createElement('div');
    tray.className = 'hue-picker-tray';

    let hsv = hexToHsv(draftOptions[idx].color);

    const svBox = document.createElement('div');
    svBox.className = 'hue-sv-box';
    svBox.innerHTML = '<div class="hue-sv-white"></div><div class="hue-sv-black"></div>';
    const svThumb = document.createElement('div');
    svThumb.className = 'hue-sv-thumb';
    svBox.appendChild(svThumb);

    const sliderWrap = document.createElement('div');
    sliderWrap.className = 'hue-slider-wrap';
    const hueSlider = document.createElement('input');
    hueSlider.type = 'range';
    hueSlider.className = 'hue-slider';
    hueSlider.min = '0';
    hueSlider.max = '359';
    hueSlider.value = String(Math.round(hsv.h));
    hueSlider.setAttribute('aria-label', 'Color hue');
    sliderWrap.appendChild(hueSlider);

    const swatchesGrid = document.createElement('div');
    swatchesGrid.className = 'hue-swatches-grid';
    const swatchEls = [];

    const foot = document.createElement('div');
    foot.className = 'hue-picker-foot';
    const hexChip = document.createElement('span');
    hexChip.className = 'hue-hex-chip';
    const hexDot = document.createElement('span');
    hexDot.className = 'hue-hex-dot';
    const hexTxt = document.createElement('span');
    hexChip.appendChild(hexDot);
    hexChip.appendChild(hexTxt);

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'text-link';
    doneBtn.textContent = 'Done';
    doneBtn.onclick = () => {
      openColorPickerIdx = -1;
      renderTopicOptionsEditor();
    };
    foot.appendChild(hexChip);
    foot.appendChild(doneBtn);

    const applyHsvUI = () => {
      const hex = hsvToHex(hsv.h, hsv.s, hsv.v);
      draftOptions[idx].color = hex;
      swatchBtn.style.background = hex;
      svBox.style.background = hsvToHex(hsv.h, 1, 1);
      svThumb.style.left = `${(hsv.s * 100).toFixed(1)}%`;
      svThumb.style.top = `${((1 - hsv.v) * 100).toFixed(1)}%`;
      svThumb.style.background = hex;
      hueSlider.value = String(Math.round(hsv.h));
      hexDot.style.background = hex;
      hexTxt.textContent = hex.toUpperCase();
      swatchEls.forEach(({ el, col }) => {
        el.classList.toggle('active', col.toLowerCase() === hex.toLowerCase());
      });
    };

    HUELET_CURATED_SWATCHES.forEach(col => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'hue-preset-swatch';
      sw.style.background = col;
      sw.title = col.toUpperCase();
      sw.setAttribute('aria-label', `Select color ${col}`);
      sw.onclick = () => {
        hsv = hexToHsv(col);
        applyHsvUI();
        hapticTap(5);
      };
      swatchEls.push({ el: sw, col });
      swatchesGrid.appendChild(sw);
    });

    const updateFromPointer = (ev) => {
      const rect = svBox.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      hsv.s = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      hsv.v = Math.max(0, Math.min(1, 1 - (ev.clientY - rect.top) / rect.height));
      applyHsvUI();
    };

    svBox.addEventListener('pointerdown', (ev) => {
      svBox.setPointerCapture(ev.pointerId);
      updateFromPointer(ev);
    });
    svBox.addEventListener('pointermove', (ev) => {
      if (ev.buttons > 0 || ev.pressure > 0) updateFromPointer(ev);
    });

    hueSlider.oninput = (ev) => {
      hsv.h = Number(ev.target.value) || 0;
      applyHsvUI();
    };

    applyHsvUI();
    tray.appendChild(svBox);
    tray.appendChild(sliderWrap);
    tray.appendChild(swatchesGrid);
    tray.appendChild(foot);
    return tray;
  }

  function renderTopicOptionsEditor() {
    const container = document.getElementById('topic-options-editor');
    container.innerHTML = '';
    const isRatedMode = draftMediaType !== 'none';

    draftOptions.forEach((opt, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'edit-option-item';

      const row = document.createElement('div');
      row.className = 'edit-option-row';

      const swatchBtn = document.createElement('button');
      swatchBtn.type = 'button';
      swatchBtn.className = 'opt-swatch-btn'
        + (openColorPickerIdx === idx && !isRatedMode ? ' open' : '')
        + (isRatedMode ? ' locked' : '');
      swatchBtn.style.background = opt.color;
      swatchBtn.setAttribute('aria-label', isRatedMode ? `Huelet score color ${opt.label}` : `Pick color for ${opt.label}`);
      swatchBtn.title = isRatedMode ? 'Synced with Huelet 1–5 Score scale' : 'Tap to pick color';
      if (!isRatedMode) {
        swatchBtn.onclick = () => {
          openColorPickerIdx = openColorPickerIdx === idx ? -1 : idx;
          hapticTap(5);
          renderTopicOptionsEditor();
        };
      }

      if (isRatedMode) {
        const lockedLabel = document.createElement('div');
        lockedLabel.className = 'opt-locked-label';
        lockedLabel.textContent = opt.label;
        row.appendChild(swatchBtn);
        row.appendChild(lockedLabel);
      } else {
        const textInput = document.createElement('input');
        textInput.type = 'text';
        textInput.value = opt.label;
        textInput.placeholder = 'Label name';
        textInput.oninput = (e) => { draftOptions[idx].label = e.target.value; };
        row.appendChild(swatchBtn);
        row.appendChild(textInput);
      }

      if (!isRatedMode) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'icon-btn';
        delBtn.textContent = '✕';
        delBtn.setAttribute('aria-label', 'Remove option');
        delBtn.onclick = () => {
          if (draftOptions.length <= 1) return;
          draftOptions.splice(idx, 1);
          if (openColorPickerIdx === idx) openColorPickerIdx = -1;
          else if (openColorPickerIdx > idx) openColorPickerIdx--;
          syncTopicModeControls();
          renderTopicOptionsEditor();
        };
        row.appendChild(delBtn);
      }

      wrap.appendChild(row);
      if (!isRatedMode && openColorPickerIdx === idx) {
        wrap.appendChild(buildHueletColorTray(idx, swatchBtn));
      }
      container.appendChild(wrap);
    });
    if (isRatedMode) {
      const note = document.createElement('div');
      note.className = 'opt-locked-note';
      note.textContent = 'Universal Huelet 1–5 Score — locked so ratings always match with Partners.';
      container.appendChild(note);
    }
    syncTopicModeControls();
  }

  document.getElementById('add-option-btn').onclick = () => {
    if (draftMediaType !== 'none' || draftOptions.length >= MAX_TOPIC_OPTIONS) return;
    const used = new Set(draftOptions.map(o => String(o.color || '').toLowerCase()));
    const nextColor = HUELET_CURATED_SWATCHES.find(c => !used.has(c.toLowerCase()))
      || DEFAULT_PALETTE[draftOptions.length % DEFAULT_PALETTE.length];
    draftOptions.push({
      id: 'opt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      label: 'Option ' + (draftOptions.length + 1), color: nextColor
    });
    openColorPickerIdx = draftOptions.length - 1;
    syncTopicModeControls();
    renderTopicOptionsEditor();
  };

  document.getElementById('save-topic-btn').onclick = () => {
    const name = document.getElementById('topic-name-input').value.trim() || 'Untitled Topic';
    const mediaType = draftMediaType || 'none';
    const multi = document.getElementById('topic-multi-check').checked;
    const cleanOptions = draftOptions.filter(o => o.label.trim()).map(o => ({ id: o.id, label: o.label.trim(), color: o.color }));
    if (!cleanOptions.length) return;

    if (editingTopicId) {
      const idx = state.topics.findIndex(t => t.id === editingTopicId);
      if (idx !== -1) state.topics[idx] = { ...state.topics[idx], name, mediaType, multi, options: cleanOptions };
    } else {
      const newId = 'topic_' + Date.now();
      state.topics.push({ id: newId, name, mediaType, multi, options: cleanOptions });
      state.activeTopicId = newId;
    }

    quickPaintOptionId = null;
    shelfFilterOptId = 'all';
    saveState();
    closeModal('topic-modal');
    render();
    showToast('Topic saved');
  };

  document.getElementById('delete-topic-btn').onclick = () => {
    if (!editingTopicId || state.topics.length <= 1) return;
    const t = state.topics.find(x => x.id === editingTopicId);
    const card = document.getElementById('topic-delete-confirm-card');
    const titleEl = document.getElementById('topic-delete-confirm-title');
    if (titleEl) titleEl.textContent = `Delete "${t ? t.name : 'this topic'}"?`;
    const willOpen = card.style.display === 'none';
    card.style.display = willOpen ? 'block' : 'none';
    if (willOpen) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  document.getElementById('topic-delete-cancel-btn').onclick = () => {
    document.getElementById('topic-delete-confirm-card').style.display = 'none';
  };

  document.getElementById('topic-delete-confirm-btn').onclick = async () => {
    if (!editingTopicId || state.topics.length <= 1) return;
    const delId = editingTopicId;
    state.topics = state.topics.filter(x => x.id !== delId);
    delete state.entries[delId];
    if (state.goals) delete state.goals[delId];
    if (state.backlog) delete state.backlog[delId];
    await PhotoVault.deleteByPrefix(delId + '|');
    await PhotoVault.deleteByPrefix('backlog|' + delId + '|');
    state.activeTopicId = state.topics[0].id;
    quickPaintOptionId = null;
    shelfFilterOptId = 'all';
    activePartnerId = null;
    saveState();
    document.getElementById('topic-delete-confirm-card').style.display = 'none';
    closeModal('topic-modal');
    render();
    showToast('Topic deleted');
  };

  document.getElementById('edit-topic-btn').onclick = () => openTopicModal(getActiveTopic().id);

  // =========================================================
  // YEAR NAV, SETTINGS & BACKUP
  // =========================================================
  document.getElementById('prev-year').onclick = () => { state.currentYear--; activePartnerId = null; saveState(); render(); };
  document.getElementById('next-year').onclick = () => { state.currentYear++; activePartnerId = null; saveState(); render(); };

  function countAllLoggedEntries() {
    let total = 0;
    Object.values(state.entries || {}).forEach(byYear => {
      Object.values(byYear || {}).forEach(byDay => {
        Object.values(byDay || {}).forEach(entry => {
          if (!entry) return;
          if ((entry.colors && entry.colors.length) || entry.note || entry.highlight || entry.coverUrl || entry.hasPhoto) total++;
          if (Array.isArray(entry.extras)) total += entry.extras.length;
        });
      });
    });
    return total;
  }

  function updateBackupNudgeDot() {
    const btn = document.getElementById('backup-btn');
    if (!btn) return;
    const total = countAllLoggedEntries();
    const lastBk = state.prefs.lastBackupAt;
    const overdue = total >= 7 && (!lastBk || (Date.now() - lastBk) >= 14 * 86400000);
    btn.classList.toggle('has-badge', overdue);
    btn.title = overdue
      ? 'Settings (Backup recommended)'
      : 'Settings';
  }

  let pendingRestoreData = null;

  function clearRestorePreview() {
    pendingRestoreData = null;
    const card = document.getElementById('restore-preview-card');
    if (card) card.style.display = 'none';
  }

  function detectDevicePlatform() {
    const ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }

  function isStandalonePwa() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }

  function refreshBackupStatusLine() {
    const lastBk = state.prefs.lastBackupAt;
    const statusEl = document.getElementById('backup-status-line');
    if (!statusEl) return;
    if (lastBk) {
      const daysAgo = Math.floor((Date.now() - lastBk) / 86400000);
      statusEl.textContent = daysAgo === 0 ? 'Backed up today' : `Last backed up ${daysAgo} ${daysAgo === 1 ? 'day' : 'days'} ago`;
      statusEl.style.color = daysAgo >= 14 ? 'var(--accent)' : 'var(--text)';
    } else {
      statusEl.textContent = 'Not backed up yet';
      statusEl.style.color = 'var(--accent)';
    }
  }

  function refreshDeviceSettingsHints() {
    const platform = detectDevicePlatform();
    const cloudHint = document.getElementById('backup-device-hint');
    if (cloudHint) {
      if (platform === 'ios') {
        cloudHint.innerHTML = 'Tap <strong>Cloud Backup</strong> → <em>Save to Files → iCloud Drive</em>.';
      } else if (platform === 'android') {
        cloudHint.innerHTML = 'Tap <strong>Cloud Backup</strong> → <em>Save to Drive</em> (Google Drive).';
      } else {
        cloudHint.innerHTML = 'Saves a backup file you can store in <strong>iCloud Drive</strong> or <strong>Google Drive</strong>.';
      }
    }

    const installBlock = document.getElementById('install-settings-block');
    if (installBlock) {
      if (isStandalonePwa()) {
        installBlock.style.display = 'none';
      } else {
        installBlock.style.display = 'block';
        const pwaBtn = document.getElementById('pwa-install-btn');
        const tip = document.getElementById('install-device-tip');
        if (deferredInstallPrompt && pwaBtn) {
          pwaBtn.style.display = 'flex';
          if (tip) tip.style.display = 'none';
        } else if (tip) {
          if (pwaBtn) pwaBtn.style.display = 'none';
          tip.style.display = 'block';
          if (platform === 'ios') {
            tip.innerHTML = '<strong>Add to Home Screen:</strong> In Safari, tap <strong>Share</strong> → <strong>Add to Home Screen</strong> for full-screen offline use.';
          } else if (platform === 'android') {
            tip.innerHTML = '<strong>Install App:</strong> Tap your browser menu (<strong>⋮</strong>) → <strong>Install app</strong> or <strong>Add to Home screen</strong>.';
          } else {
            tip.innerHTML = '<strong>Install App:</strong> Open Huelet on your phone to add it to your Home Screen for full-screen offline use.';
          }
        }
      }
    }
  }

  function syncSettingsPreferencesUI() {
    const nameInput = document.getElementById('settings-display-name');
    if (nameInput) nameInput.value = state.prefs.displayName || '';

    const themeObj = THEMES.find(t => t.id === state.prefs.theme) || THEMES[0];
    const shapeObj = PIXEL_STYLES.find(p => p.id === state.prefs.pixelStyle) || PIXEL_STYLES[0];
    const appSummary = document.getElementById('settings-appearance-summary');
    if (appSummary) appSummary.textContent = `${themeObj.name} · ${shapeObj.name}`;
    const topicsCnt = document.getElementById('settings-topics-count');
    if (topicsCnt) topicsCnt.textContent = `${state.topics.length} ${state.topics.length === 1 ? 'tab' : 'tabs'}`;

    document.getElementById('pref-week-sun').classList.toggle('active', state.prefs.weekStart !== 'mon');
    document.getElementById('pref-week-mon').classList.toggle('active', state.prefs.weekStart === 'mon');
    document.getElementById('pref-view-grid').classList.toggle('active', state.prefs.defaultView !== 'month');
    document.getElementById('pref-view-month').classList.toggle('active', state.prefs.defaultView === 'month');

    const hapToggle = document.getElementById('pref-haptics-toggle');
    if (hapToggle) hapToggle.checked = state.prefs.haptics !== false;

    const eraseCard = document.getElementById('erase-confirm-card');
    if (eraseCard) eraseCard.style.display = 'none';
  }

  async function refreshStorageMeter() {
    const wrap = document.getElementById('storage-meter-wrap');
    const fill = document.getElementById('storage-meter-fill');
    const meta = document.getElementById('storage-meter-meta');
    if (!wrap || !fill || !meta) return;
    try {
      const rawJson = localStorage.getItem(STORAGE_KEY) || '';
      const lsKB = Math.max(1, Math.round((rawJson.length * 2) / 1024));
      const lsPct = Math.min(100, Math.round((lsKB / 5120) * 100));
      let detail = `Journal: ${lsKB} KB (${lsPct}% of 5 MB)`;
      let barPct = Math.max(4, lsPct);

      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        if (est && typeof est.usage === 'number') {
          const mb = (est.usage / (1024 * 1024)).toFixed(1);
          detail += ` · Total offline vault: ${mb} MB`;
        }
      }
      fill.style.width = `${barPct}%`;
      meta.textContent = detail;
      wrap.style.display = 'block';
    } catch (e) {
      wrap.style.display = 'none';
    }
  }

  document.getElementById('backup-btn').onclick = () => {
    clearRestorePreview();
    syncSettingsPreferencesUI();
    document.getElementById('storage-summary').textContent =
      `${state.topics.length} topics · ${PhotoVault.keys.size} saved ${PhotoVault.keys.size === 1 ? 'cover/photo' : 'covers & photos'}`;
    refreshBackupStatusLine();
    refreshDeviceSettingsHints();
    refreshStorageMeter();
    openModal('backup-modal');
  };

  document.getElementById('settings-display-name').oninput = (e) => {
    state.prefs.displayName = e.target.value;
    const partnerNameInput = document.getElementById('my-display-name');
    if (partnerNameInput) partnerNameInput.value = e.target.value;
    saveState();
  };

  ['pref-week-sun', 'pref-week-mon'].forEach(id => {
    document.getElementById(id).onclick = (e) => {
      state.prefs.weekStart = e.currentTarget.dataset.week === 'mon' ? 'mon' : 'sun';
      saveState();
      syncSettingsPreferencesUI();
      render();
    };
  });

  ['pref-view-grid', 'pref-view-month'].forEach(id => {
    document.getElementById(id).onclick = (e) => {
      const next = e.currentTarget.dataset.view === 'month' ? 'month' : 'grid';
      state.prefs.defaultView = next;
      viewMode = next;
      saveState();
      syncSettingsPreferencesUI();
      render();
    };
  });

  document.getElementById('pref-haptics-toggle').onchange = (e) => {
    state.prefs.haptics = e.target.checked;
    saveState();
    if (state.prefs.haptics) hapticTap(12);
  };

  document.getElementById('erase-data-btn').onclick = () => {
    const card = document.getElementById('erase-confirm-card');
    const willOpen = card.style.display === 'none';
    card.style.display = willOpen ? 'block' : 'none';
    if (willOpen) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  document.getElementById('erase-cancel-btn').onclick = () => {
    document.getElementById('erase-confirm-card').style.display = 'none';
  };

  document.getElementById('erase-confirm-btn').onclick = async () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    await PhotoVault.clearAll();
    state = defaultState();
    state.prefs.onboarded = true;
    saveState();
    quickPaintOptionId = null;
    activePartnerId = null;
    shelfFilterOptId = 'all';
    viewMode = 'grid';
    clearRestorePreview();
    applyPreferences();
    closeModal('backup-modal');
    render();
    showToast('All data erased');
  };

  document.getElementById('pwa-install-btn').onclick = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    refreshDeviceSettingsHints();
  };

  document.getElementById('export-btn').onclick = async () => {
    const btn = document.getElementById('export-btn');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Preparing…';
    try {
      const includePhotos = document.getElementById('export-include-photos').checked;
      const nowMs = Date.now();
      const payload = JSON.parse(JSON.stringify(state));
      payload.prefs = { ...(payload.prefs || {}), lastBackupAt: nowMs };
      if (includePhotos && PhotoVault.keys.size > 0) payload.__photos = await PhotoVault.getAllMap();
      const jsonText = JSON.stringify(payload, null, 2);
      const fileName = `huelet-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const blob = new Blob([jsonText], { type: 'application/json' });

      let sharedViaSheet = false;
      try {
        const file = new File([blob], fileName, { type: 'application/json' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'Huelet Backup',
            text: 'Save to iCloud Drive or Google Drive to protect your Huelet year.'
          });
          sharedViaSheet = true;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }

      if (!sharedViaSheet) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = fileName; a.click();
        URL.revokeObjectURL(url);
      }

      state.prefs.lastBackupAt = nowMs;
      saveState();
      refreshBackupStatusLine();
      updateBackupNudgeDot();
      showToast(sharedViaSheet ? 'Backup saved!' : 'Backup downloaded (.json)');
    } catch (err) {
      showToast('Could not create backup');
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  };

  async function smartMergeBackup(importedRaw, importedPhotos) {
    const incoming = ensureStateShape(JSON.parse(JSON.stringify(importedRaw)));
    const topicIdMap = {};
    let addedEntries = 0;
    let enrichedEntries = 0;

    incoming.topics.forEach(inTopic => {
      let existing = state.topics.find(t => t.id === inTopic.id)
        || state.topics.find(t => t.name.toLowerCase() === inTopic.name.toLowerCase() && (t.mediaType || 'none') === (inTopic.mediaType || 'none'));
      if (!existing) {
        state.topics.push(inTopic);
        topicIdMap[inTopic.id] = inTopic.id;
      } else {
        topicIdMap[inTopic.id] = existing.id;
        const haveOptIds = new Set(existing.options.map(o => o.id));
        inTopic.options.forEach(opt => {
          if (!haveOptIds.has(opt.id)) {
            existing.options.push(opt);
            haveOptIds.add(opt.id);
          }
        });
      }
    });

    Object.entries(incoming.entries || {}).forEach(([inTid, byYear]) => {
      const targetTid = topicIdMap[inTid] || inTid;
      if (!state.entries[targetTid]) state.entries[targetTid] = {};
      Object.entries(byYear || {}).forEach(([yr, byDay]) => {
        if (!state.entries[targetTid][yr]) state.entries[targetTid][yr] = {};
        Object.entries(byDay || {}).forEach(([dk, inEntry]) => {
          if (!inEntry) return;
          const local = state.entries[targetTid][yr][dk];
          if (!local) {
            state.entries[targetTid][yr][dk] = inEntry;
            addedEntries++;
          } else {
            let changed = false;
            if ((!local.colors || !local.colors.length) && inEntry.colors && inEntry.colors.length) {
              local.colors = inEntry.colors.slice();
              changed = true;
            }
            if (!local.highlight && inEntry.highlight) { local.highlight = inEntry.highlight; changed = true; }
            if (!local.creator && inEntry.creator) { local.creator = inEntry.creator; changed = true; }
            if (!local.releaseDate && inEntry.releaseDate) { local.releaseDate = inEntry.releaseDate; changed = true; }
            if (!local.grade && inEntry.grade) { local.grade = inEntry.grade; changed = true; }
            if (!local.note && inEntry.note) { local.note = inEntry.note; changed = true; }
            if (!local.coverUrl && inEntry.coverUrl) { local.coverUrl = inEntry.coverUrl; changed = true; }
            if (!local.hasPhoto && inEntry.hasPhoto) { local.hasPhoto = true; changed = true; }
            if (!local.status && inEntry.status) { local.status = inEntry.status; changed = true; }
            if (!('primaryOptId' in local) && 'primaryOptId' in inEntry) { local.primaryOptId = inEntry.primaryOptId; changed = true; }
            if (Array.isArray(inEntry.extras) && inEntry.extras.length) {
              if (!Array.isArray(local.extras)) local.extras = [];
              const haveIds = new Set(local.extras.map(ex => ex && ex.id).filter(Boolean));
              const haveTitles = new Set(local.extras.map(ex => (ex && ex.title || '').trim().toLowerCase()).filter(Boolean));
              inEntry.extras.forEach(ex => {
                if (!ex) return;
                const exTitle = (ex.title || '').trim().toLowerCase();
                if ((ex.id && haveIds.has(ex.id)) || (exTitle && haveTitles.has(exTitle))) return;
                local.extras.push(ex);
                if (ex.id) haveIds.add(ex.id);
                if (exTitle) haveTitles.add(exTitle);
                changed = true;
              });
            }
            if (changed) enrichedEntries++;
          }
        });
      });
    });

    if (incoming.monthlySongs && typeof incoming.monthlySongs === 'object') {
      if (!state.monthlySongs) state.monthlySongs = {};
      Object.entries(incoming.monthlySongs).forEach(([k, val]) => {
        if (!state.monthlySongs[k] && val) state.monthlySongs[k] = val;
      });
    }

    if (incoming.goals && typeof incoming.goals === 'object') {
      if (!state.goals) state.goals = {};
      Object.entries(incoming.goals).forEach(([inTid, byYear]) => {
        const targetTid = topicIdMap[inTid] || inTid;
        if (!state.goals[targetTid]) state.goals[targetTid] = {};
        Object.entries(byYear || {}).forEach(([yr, val]) => {
          if (!state.goals[targetTid][yr] && Number(val) > 0) state.goals[targetTid][yr] = Number(val);
        });
      });
    }

    if (incoming.backlog && typeof incoming.backlog === 'object') {
      if (!state.backlog) state.backlog = {};
      Object.entries(incoming.backlog).forEach(([inTid, list]) => {
        const targetTid = topicIdMap[inTid] || inTid;
        const existing = getTopicBacklog(targetTid);
        const haveTitles = new Set(existing.map(x => (x.title || '').toLowerCase()));
        (Array.isArray(list) ? list : []).forEach(item => {
          const key = (item && item.title || '').toLowerCase();
          if (key && !haveTitles.has(key)) {
            existing.push(item);
            haveTitles.add(key);
          }
        });
      });
    }

    if (Array.isArray(incoming.partners)) {
      const havePartners = new Set((state.partners || []).map(p => `${(p.name || '').toLowerCase()}|${p.year}|${p.topicName}`));
      incoming.partners.forEach(p => {
        const sig = `${(p.name || '').toLowerCase()}|${p.year}|${p.topicName}`;
        if (!havePartners.has(sig)) {
          state.partners.push(p);
          havePartners.add(sig);
        }
      });
    }

    if (Array.isArray(incoming.hotStreaks)) {
      if (!Array.isArray(state.hotStreaks)) state.hotStreaks = [];
      const haveHs = new Set(state.hotStreaks.map(h => `${(h.partnerName || '').toLowerCase()}|${(h.topicName || '').toLowerCase()}`));
      incoming.hotStreaks.forEach(h => {
        if (!h) return;
        const sig = `${(h.partnerName || '').toLowerCase()}|${(h.topicName || '').toLowerCase()}`;
        if (!haveHs.has(sig)) {
          state.hotStreaks.push({ ...h, topicId: topicIdMap[h.topicId] || h.topicId });
          haveHs.add(sig);
        }
      });
    }

    if (importedPhotos && typeof importedPhotos === 'object') {
      const mappedPhotos = {};
      Object.entries(importedPhotos).forEach(([pk, dataUrl]) => {
        const parts = pk.split('|');
        let remappedKey = pk;
        if (parts[0] === 'backlog' && parts.length >= 3 && topicIdMap[parts[1]]) {
          remappedKey = ['backlog', topicIdMap[parts[1]], ...parts.slice(2)].join('|');
        } else if (parts.length >= 3 && topicIdMap[parts[0]]) {
          remappedKey = [topicIdMap[parts[0]], ...parts.slice(1)].join('|');
        }
        if (!PhotoVault.keys.has(remappedKey)) mappedPhotos[remappedKey] = dataUrl;
      });
      if (Object.keys(mappedPhotos).length) await PhotoVault.bulkPut(mappedPhotos);
    }

    state.prefs.onboarded = true;
    saveState();
    return { addedEntries, enrichedEntries };
  }

  document.getElementById('import-btn').onclick = () => document.getElementById('import-file').click();
  document.getElementById('import-file').onchange = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (imported && Array.isArray(imported.topics) && imported.entries) {
          let totalEntries = 0;
          Object.values(imported.entries).forEach(byYear => {
            Object.values(byYear || {}).forEach(byDay => { totalEntries += Object.keys(byDay || {}).length; });
          });
          const photoCount = imported.__photos && typeof imported.__photos === 'object'
            ? Object.keys(imported.__photos).length
            : 0;
          pendingRestoreData = {
            imported,
            fileName: file.name,
            topicCount: imported.topics.length,
            totalEntries,
            photoCount
          };
          document.getElementById('restore-preview-title').textContent = `Ready: ${file.name}`;
          document.getElementById('restore-preview-meta').textContent =
            `${imported.topics.length} ${imported.topics.length === 1 ? 'topic' : 'topics'} · ${totalEntries} logged ${totalEntries === 1 ? 'entry' : 'entries'}`
            + (photoCount ? ` · ${photoCount} ${photoCount === 1 ? 'cover/photo' : 'covers & photos'}` : '');
          const card = document.getElementById('restore-preview-card');
          card.style.display = 'block';
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else showToast('Invalid Huelet backup file');
      } catch (err) { showToast('Could not read JSON backup file'); }
    };
    reader.readAsText(file);
  };

  document.getElementById('restore-cancel-btn').onclick = clearRestorePreview;

  document.getElementById('restore-merge-btn').onclick = async () => {
    if (!pendingRestoreData) return;
    const raw = JSON.parse(JSON.stringify(pendingRestoreData.imported));
    const photos = raw.__photos;
    delete raw.__photos;
    const { addedEntries, enrichedEntries } = await smartMergeBackup(raw, photos);
    clearRestorePreview();
    applyPreferences();
    closeModal('backup-modal');
    render();
    const msg = addedEntries || enrichedEntries
      ? `Merged ${addedEntries} new & ${enrichedEntries} updated entries!`
      : 'Everything in that backup is already on this device!';
    showToast(msg);
  };

  document.getElementById('restore-replace-btn').onclick = async () => {
    if (!pendingRestoreData) return;
    const raw = JSON.parse(JSON.stringify(pendingRestoreData.imported));
    const photos = raw.__photos;
    delete raw.__photos;
    state = ensureStateShape(raw);
    saveState();
    if (photos && typeof photos === 'object') await PhotoVault.bulkPut(photos);
    clearRestorePreview();
    applyPreferences();
    closeModal('backup-modal');
    render();
    showToast('Backup restored!');
  };

  // =========================================================
  // MODAL, LIGHTBOX & KEYBOARD HELPERS
  // =========================================================
  function syncBodyModalLock() {
    const anyOpen = Boolean(document.querySelector('.modal-backdrop.open, #lightbox-modal.open'));
    document.body.classList.toggle('modal-open', anyOpen);
  }

  const modalFocusStack = [];

  function openModal(id) {
    if (document.activeElement && document.activeElement instanceof HTMLElement) {
      modalFocusStack.push({ id, el: document.activeElement });
    }
    const modalEl = document.getElementById(id);
    modalEl.classList.add('open');
    syncBodyModalLock();
  }
  function closeModal(id) {
    if (id === 'day-modal') { cancelDayCoverSearch(); pendingBacklogMoveId = null; }
    if (id === 'song-modal') cancelSongSearch();
    if (id === 'appearance-modal') clearNonePreviewTimers();
    if (id === 'poster-modal') {
      clearTimelapsePreview();
      tlLiveImgCache.clear();
    }
    document.getElementById(id).classList.remove('open');
    if (id === 'day-modal' && dayModalReturnToCapsule) {
      restoreFromDayModalToCapsule();
      return;
    }
    syncBodyModalLock();
    for (let i = modalFocusStack.length - 1; i >= 0; i--) {
      if (modalFocusStack[i].id === id) {
        const prev = modalFocusStack.splice(i, 1)[0].el;
        if (prev && document.contains(prev) && !document.querySelector('.modal-backdrop.open')) {
          try { prev.focus({ preventScroll: true }); } catch (e) {}
        }
        break;
      }
    }
  }

  function openLightbox(src) {
    document.getElementById('lightbox-img').src = src;
    document.getElementById('lightbox-modal').classList.add('open');
    syncBodyModalLock();
  }
  document.getElementById('lightbox-modal').onclick = () => {
    document.getElementById('lightbox-modal').classList.remove('open');
    syncBodyModalLock();
  };

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.onclick = () => closeModal(btn.getAttribute('data-close'));
  });
  document.querySelectorAll('.modal-backdrop').forEach(bg => {
    bg.onclick = (e) => { if (e.target === bg) closeModal(bg.id); };
  });

  document.addEventListener('keydown', (e) => {
    if (tourActive) {
      if (e.key === 'Escape') { e.preventDefault(); endSpotlightTour(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); document.getElementById('tour-next-btn').click(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); document.getElementById('tour-prev-btn').click(); }
      return;
    }
    if (e.key === 'Escape') {
      if (document.getElementById('lightbox-modal').classList.contains('open')) {
        document.getElementById('lightbox-modal').classList.remove('open');
        syncBodyModalLock();
      } else if (document.getElementById('song-modal').classList.contains('open')) {
        closeModal('song-modal');
      } else {
        const openModals = document.querySelectorAll('.modal-backdrop.open');
        if (openModals.length) {
          closeModal(openModals[openModals.length - 1].id);
        } else if (quickPaintOptionId) {
          quickPaintOptionId = null;
          render();
        }
      }
    }
  });

  // Auto-refresh Today highlight & Check-In CTA when a long-lived phone PWA crosses midnight
  let lastSeenDayStr = new Date().toDateString();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const nowStr = new Date().toDateString();
      if (nowStr !== lastSeenDayStr) {
        lastSeenDayStr = nowStr;
        render();
      }
    }
  });

  // =========================================================
  // BOOT
  // =========================================================
  window.addEventListener('hashchange', () => { checkIncomingShareHash(); });

  (async function boot() {
    applyPreferences();
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
    await PhotoVault.loadAllKeys();

    const hadHash = Boolean(location.hash && location.hash.startsWith('#share='));
    await checkIncomingShareHash();
    seedAchievedMilestones();
    render();

    // Auto-open Welcome Onboarding ONLY for genuinely fresh users (0 entries & no incoming partner link)
    if (!state.prefs.onboarded && !hadHash) {
      let totalLogged = 0;
      Object.values(state.entries || {}).forEach(byY => {
        Object.values(byY || {}).forEach(byD => { totalLogged += Object.keys(byD || {}).length; });
      });
      if (totalLogged === 0) {
        openOnboarding(false);
      } else {
        state.prefs.onboarded = true;
        saveState();
      }
    }
  })();
})();
