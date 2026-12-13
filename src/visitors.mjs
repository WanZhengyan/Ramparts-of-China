// Loaded separately from the game so a failed counter cannot block play.
const endpoint = 'https://ramparts-of-china.gifteddream3.chatgpt.site/api/visitors?v=2';
const HOUR = 3_600_000;
const pacific = new Intl.DateTimeFormat('en-US', {
  timeZone:'America/Los_Angeles', year:'numeric', month:'2-digit', day:'2-digit'
});
export function losAngelesDay(now = Date.now()) {
  const parts = Object.fromEntries(pacific.formatToParts(now).map(p=>[p.type,p.value]));
  return [parts.year,parts.month,parts.day].join('-');
}

// Index tokens by the date of the closing midnight, preserving the launch
// bucket. This advances a calendar label, not a timer across a DST change.
export const closingDate = day => new Date(Date.parse(day)+24*HOUR).toISOString().slice(0,10);

export function dailyToken(day) {
  // A read/write transaction serializes first visits from simultaneous tabs.
  return new Promise(resolve => {
    const timeout = setTimeout(() => resolve(null), 2500);
    function finish(id) {
      clearTimeout(timeout);
      resolve(id);
    }
    try {
      const open = indexedDB.open('ramparts-visits', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('days');
      open.onerror = open.onblocked = () => finish(null);
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction('days', 'readwrite');
          const days = tx.objectStore('days');
          const key = closingDate(day);
          const read = days.get(key);
          let id;
          read.onsuccess = () => {
            id = read.result;
            if (!id) {
              id = crypto.randomUUID();
              days.add(id, key);
              // Allow one overlapping day for tabs either side of midnight.
              days.delete(IDBKeyRange.upperBound(day, true));
            }
          };
          tx.oncomplete = () => finish(id);
          tx.onabort = tx.onerror = () => finish(null);
        } catch { finish(null); }
        finally { db.close(); }
      };
    } catch { finish(null); } // Storage blocked. Read the shared total only.
  });
}

export async function readVisitors(day, getToken = dailyToken, send = fetch) {
  try {
    for (let attempt=0; attempt<2; attempt++) {
      const id = await getToken(day);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      let data;
      try {
        const options = {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal};
        if (id) Object.assign(options, {method:'POST', body:day+':'+id});
        const response = await send(endpoint, options);
        if (!response.ok) return null;
        data = await response.json();
      } finally { clearTimeout(timeout); }
      if (!Number.isSafeInteger(data.visitors) || data.visitors<0 ||
          !Number.isInteger(data.resetInMs) || data.resetInMs<=0 || data.resetInMs>25*HOUR ||
          !/^\d{4}-\d\d-\d\d$/.test(data.day)) return null;
      if (!id || data.day===day) return data;
      // The server supplies the day when a request crosses midnight or a clock is wrong.
      day = data.day;
    }
  } catch { /* A failed request must never be displayed as zero visitors. */ }
  return null;
}

function startCounter() {
  const output = document.getElementById('visitor-count');
  let pending = false, timer, resetAt = 0, lastRequest = -Infinity;
  async function refresh() {
    if (document.hidden || pending) return;
    const now = Date.now();
    if (now < resetAt && now-lastRequest < 10_000) return;
    if (output && now >= resetAt) output.textContent = '—';
    pending = true;
    lastRequest = now;
    clearTimeout(timer);
    const result = await readVisitors(losAngelesDay(now));
    pending = false;
    if (output) output.textContent = result ? result.visitors.toLocaleString(document.documentElement.lang) : '—';
    const remaining = result ? result.resetInMs + 100 : 60_000;
    resetAt = Date.now() + remaining;
    // Only the homepage displays the number. Gameplay needs no periodic polling.
    timer = setTimeout(refresh, output ? Math.min(300_000,remaining) : remaining);
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('online', refresh);
  refresh();
}

if (typeof document !== 'undefined' && location.origin === 'https://wanzhengyan.github.io'
    && location.pathname.startsWith('/Ramparts-of-China/')) startCounter();
