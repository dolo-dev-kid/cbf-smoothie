// CBF Smoovy — legacy artist app (Legendary Legacy).
// Music + booking + AI agent chat. Bookings go to MongoDB when MONGODB_URI
// is set, otherwise in-memory (lost on restart). Agent chat proxies to the
// Legendary Legacy agent sync network when AGENT_SYNC_URL is configured.
const express = require('express');
const path = require('path');
const { TRACKS, BOOKING_PRICES, ARTIST, MUSIC_MODEL } = require('./data');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- storage ----------
let dbPromise = null;
function getDb() {
  if (!process.env.MONGODB_URI) return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = (async () => {
      const { MongoClient } = require('mongodb'); // optional dependency
      const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
      await client.connect();
      return client.db(process.env.MONGO_DB_NAME || 'cbf_smoothie');
    })().catch((e) => { dbPromise = null; throw e; });
  }
  return dbPromise;
}
const memBookings = [];

// ---------- settings (admin-editable page content) ----------
// Default: top 3 tracks by plays are free promo, the rest subscriber-locked.
// Track list is admin-editable: add / delete / substitute tracks.
const MAX_TRACKS = 50;
function defaultTracks() {
  return TRACKS.map((t, i) => ({ title: t.title, url: t.url, previewUrl: t.previewUrl || '', downloadUrl: t.downloadUrl || '', duration: t.duration || '', plays: t.plays || 0, free: i < MUSIC_MODEL.freeSongLimit }));
}
// In-app playback: a track plays in the app player when its url is a direct
// audio file (incl. admin MP3 uploads under /uploads/) or it has a previewUrl.
function isAudioUrl(url) {
  const u = String(url || '');
  return u.startsWith('/uploads/') || /\.(mp3|m4a|wav|ogg|aac)(\?|#|$)/i.test(u);
}
function seedPreviewUrl(title) {
  const seed = TRACKS.find((t) => t.title === title);
  return (seed && seed.previewUrl) || '';
}
function trackAudio(t) {
  if (isAudioUrl(t.url)) return { audioUrl: t.url, audioKind: 'full' };
  const preview = t.previewUrl || seedPreviewUrl(t.title);
  if (preview) return { audioUrl: preview, audioKind: 'preview' };
  return { audioUrl: null, audioKind: null };
}
function defaultSettings() {
  const tracks = defaultTracks();
  return {
    headline: ARTIST.tagline,
    bio: ARTIST.bio,
    bookingPrices: BOOKING_PRICES.map((p) => ({ ...p })),
    tracks,
    trackAccess: Object.fromEntries(tracks.map((t) => [t.title, t.free ? 'free' : 'locked']))
  };
}
let memSettings = null;

async function getSettings() {
  const db = await getDb().catch(() => null);
  if (db) {
    const doc = await db.collection('settings').findOne({ _id: 'page' }).catch(() => null);
    if (doc && doc.settings) return mergeSettings(doc.settings);
  }
  return mergeSettings(memSettings);
}

function validTrackUrl(url) {
  if (String(url||'').startsWith('/uploads/')) return true;
  try { const u = new URL(String(url || '').trim()); return u.protocol === 'http:' || u.protocol === 'https:'; }
  catch { return false; }
}
// Returns error string or null. Strict validation for admin saves.
function validateTracks(tracks) {
  if (!Array.isArray(tracks)) return 'tracks must be an array.';
  if (tracks.length > MAX_TRACKS) return `Too many tracks (max ${MAX_TRACKS}).`;
  for (const t of tracks) {
    if (!t || !String(t.title || '').trim()) return 'Every track needs a title.';
    if (!validTrackUrl(t.url)) return `Track "${String(t.title).slice(0, 60)}" needs a valid http(s) URL.`;
  }
  return null;
}
function sanitizeTracks(tracks) {
  return tracks.slice(0, MAX_TRACKS)
    .filter((t) => t && String(t.title || '').trim() && validTrackUrl(t.url))
    .map((t) => ({
      title: String(t.title).trim().slice(0, 200),
      url: String(t.url).trim().slice(0, 1000),
      previewUrl: validTrackUrl(t.previewUrl) ? String(t.previewUrl).trim().slice(0, 1000) : '',
      duration: String(t.duration || '').trim().slice(0, 20),
      plays: Number.isFinite(Number(t.plays)) && Number(t.plays) >= 0 ? Number(t.plays) : 0,
      downloadUrl: validTrackUrl(t.downloadUrl) || String(t.downloadUrl||'').startsWith('/uploads/') ? String(t.downloadUrl).slice(0,1000) : '',
      free: t.free === true || t.access === 'free'
    }));
}

function enforceFreeLimit(tracks){ let n=0; for(const t of tracks){ if(t.free){ n++; if(n>MUSIC_MODEL.freeSongLimit) t.free=false; } } return tracks; }
function mergeSettings(saved) {
  const d = defaultSettings();
  if (!saved || typeof saved !== 'object') return d;
  if (typeof saved.headline === 'string' && saved.headline.trim()) d.headline = saved.headline.slice(0, 200);
  if (typeof saved.bio === 'string' && saved.bio.trim()) d.bio = saved.bio.slice(0, 1000);
  if (Array.isArray(saved.bookingPrices)) {
    for (const p of d.bookingPrices) {
      const s = saved.bookingPrices.find((x) => x && x.key === p.key);
      if (s && Number.isFinite(Number(s.price)) && Number(s.price) >= 0) p.price = Number(s.price);
      if (s && typeof s.note === 'string') p.note = s.note.slice(0, 200);
    }
  }
  if (Array.isArray(saved.tracks)) {
    d.tracks = enforceFreeLimit(sanitizeTracks(saved.tracks));
  } else if (saved.trackAccess && typeof saved.trackAccess === 'object') {
    // legacy saves: free/locked map over the default 12
    for (const t of d.tracks) {
      const v = saved.trackAccess[t.title];
      if (v === 'free' || v === 'locked') t.free = v === 'free';
    }
  }
  enforceFreeLimit(d.tracks);
  d.trackAccess = Object.fromEntries(d.tracks.map((t) => [t.title, t.free ? 'free' : 'locked']));
  return d;
}

async function saveSettings(settings) {
  const clean = mergeSettings(settings);
  const db = await getDb().catch(() => null);
  if (db) {
    await db.collection('settings').updateOne({ _id: 'page' }, { $set: { settings: clean, updatedAt: new Date() } }, { upsert: true });
  } else {
    memSettings = clean;
  }
  return clean;
}

function requireAdmin(req, res) {
  const pin = process.env.ADMIN_PIN;
  if (!pin) { res.status(503).json({ ok: false, error: 'ADMIN_PIN not configured.' }); return false; }
  if (req.get('x-admin-pin') !== pin) { res.status(401).json({ ok: false, error: 'Unauthorized.' }); return false; }
  return true;
}

/* ---- proprietary analytics (Legendary Legacy pattern, 25 Dec 2026) ----
   POST /api/track {type, ref, item, visitor} — types include 'play'
   (item = track title, fired by the in-app player). Ref sanitize
   uppercase [A-Z0-9_-] max 24, default DOLO45. Mongo 'trackEvents'
   with in-memory fallback. Bookings/subscribes are ref-stamped and
   counted from the booking docs themselves. */
const crypto = require('crypto');
const DEFAULT_REF = 'DOLO45';
const TRACK_TYPES = ['visit', 'click', 'signup', 'booking', 'order', 'play'];
function cleanTrackRef(v) { const r = String(v || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24); return r || DEFAULT_REF; }
const memTrack = [];
async function recordTrack(type, ref, item, visitor) {
  const e = { type: TRACK_TYPES.includes(type) ? type : 'visit', ref: cleanTrackRef(ref), item: String(item || '').slice(0, 120), visitorId: visitor ? crypto.createHash('sha256').update(String(visitor)).digest('hex').slice(0, 24) : '', ts: new Date().toISOString() };
  const db = await getDb().catch(() => null);
  if (db) { try { await db.collection('trackEvents').insertOne({ ...e }); return e; } catch (err) {} }
  memTrack.push(e); if (memTrack.length > 20000) memTrack.splice(0, memTrack.length - 20000);
  return e;
}
async function listTrack() {
  const db = await getDb().catch(() => null);
  if (db) { try { return await db.collection('trackEvents').find({}).sort({ ts: -1 }).limit(5000).toArray(); } catch (e) {} }
  return [...memTrack].reverse();
}

async function saveBooking(booking) {
  const db = await getDb().catch(() => null);
  if (db) {
    const r = await db.collection('bookings').insertOne(booking);
    return String(r.insertedId);
  }
  memBookings.push(booking);
  console.log('[booking] (in-memory)', JSON.stringify(booking));
  return 'mem-' + memBookings.length;
}

async function listBookings() {
  const db = await getDb().catch(() => null);
  if (db) return db.collection('bookings').find({}).sort({ createdAt: -1 }).limit(200).toArray();
  return [...memBookings].reverse();
}

// ---------- routes ----------
app.post('/api/track', async (req, res) => {
  const b = req.body || {};
  const e = await recordTrack(b.type, b.ref, b.item, b.visitor);
  res.json({ ok: true, ref: e.ref, type: e.type });
});

app.get('/api/admin/analytics', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const [ev, bookings] = await Promise.all([listTrack(), listBookings()]);
  const rows = {};
  const row = (r) => rows[r] || (rows[r] = { ref: r, visits: 0, visitors: new Set(), clicks: 0, plays: 0, bookings: 0 });
  let visits = 0, clicks = 0, plays = 0; const visitors = new Set(); const playItems = {};
  for (const e of ev) {
    const r = row(cleanTrackRef(e.ref));
    if (e.type === 'visit') { visits++; r.visits++; if (e.visitorId) { visitors.add(e.ref + ':' + e.visitorId); r.visitors.add(e.visitorId); } }
    else if (e.type === 'click') { clicks++; r.clicks++; }
    else if (e.type === 'play') { plays++; r.plays++; if (e.item) playItems[e.item] = (playItems[e.item] || 0) + 1; }
  }
  for (const b of bookings) row(cleanTrackRef(b.ref)).bookings++;
  const db = await getDb().catch(() => null);
  res.json({
    ok: true, app: 'cbf-smoovy', storage: db ? 'mongo' : 'memory',
    trackedLink: req.protocol + '://' + req.get('host') + '/?ref=' + DEFAULT_REF,
    totals: { visits, uniqueVisitors: visitors.size, clicks, plays, bookings: bookings.length },
    byRef: Object.values(rows).map((r) => ({ ref: r.ref, visits: r.visits, visitors: r.visitors.size, clicks: r.clicks, plays: r.plays, bookings: r.bookings })).sort((a, z) => z.bookings - a.bookings || z.plays - a.plays || z.visits - a.visits),
    byItem: Object.entries(playItems).map(([item, count]) => ({ item, count })).sort((a, z) => z.count - a.count),
    generatedAt: new Date().toISOString(),
  });
});
app.get('/health', (req, res) => res.json({ ok: true, artist: ARTIST.name, ts: new Date().toISOString() }));

app.get('/api/artist', (req, res) => res.json({ artist: ARTIST, tracks: TRACKS, bookingPrices: BOOKING_PRICES, musicModel: MUSIC_MODEL, paymentConfigured: Boolean(process.env.PAYMENT_LINK) }));

app.post('/api/booking', async (req, res) => {
  const b = req.body || {};
  const booking = {
    name: String(b.name || '').trim(),
    contact: String(b.contact || '').trim(), // email or phone
    eventType: String(b.eventType || '').trim(),
    date: String(b.date || '').trim(),
    city: String(b.city || '').trim(),
    budget: String(b.budget || '').trim(),
    message: String(b.message || '').trim(),
    ref: cleanTrackRef(b.ref),
    status: 'new',
    createdAt: new Date()
  };
  if (!booking.name || !booking.contact || !booking.eventType) {
    return res.status(400).json({ ok: false, error: 'Name, email/phone, and event type are required.' });
  }
  try {
    const id = await saveBooking(booking);
    res.json({ ok: true, id, message: 'Booking request received. We will confirm availability and price before anything is final — no payment taken here.' });
  } catch (e) {
    console.error('[booking] save failed', e.message);
    res.status(500).json({ ok: false, error: 'Could not save booking. Try again.' });
  }
});

app.post('/api/subscribe', async (req, res) => {
  const contact = String((req.body || {}).contact || '').trim();
  if (!contact) return res.status(400).json({ ok: false, error: 'Email or phone required.' });
  try {
    const id = await saveBooking({ name: 'Subscriber', contact, eventType: 'Subscription $2.99/mo', ref: cleanTrackRef((req.body || {}).ref), status: 'subscriber', createdAt: new Date() });
    res.json({ ok: true, id, message: 'You are in. $2.99/month — all the new music first, 99c downloads for subscribers. Payment link sent to your contact once configured.' });
  } catch (e) {
    res.status(500).json({ ok: false, error: 'Could not save subscription. Try again.' });
  }
});

app.get('/api/bookings', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  res.json({ ok: true, bookings: await listBookings() });
});

// Public page settings: headline, bio, prices, tracks (locked urls withheld).
app.get('/api/settings', async (req, res) => {
  const settings = await getSettings();
  const tracks = settings.tracks.map((t) => ({
    title: t.title, duration: t.duration, plays: t.plays, free: t.free,
    access: t.free ? 'free' : 'locked',
    url: t.free ? t.url : null,
    ...(t.free ? trackAudio(t) : { audioUrl: null, audioKind: null }),
    downloadUrl: t.free ? (t.downloadUrl || null) : null,
    downloadPrice: t.free ? 0 : MUSIC_MODEL.downloadPrice,
    downloadNote: t.free ? 'Free download' : 'Subscribers only — 99c download after subscribing'
  }));
  res.json({ ok: true, settings: { ...settings, tracks }, tracks });
});

// Admin: full settings incl. locked track urls (PIN required).
app.get('/api/admin/settings', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  res.json({ ok: true, settings: await getSettings() });
});

// Admin: save page settings incl. add/delete/substitute tracks (PIN required).
app.post('/api/admin/settings', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const body = req.body || {};
  if (body.tracks !== undefined) {
    const err = validateTracks(body.tracks);
    if (err) return res.status(400).json({ ok: false, error: err });
  }
  try {
    const settings = await saveSettings(body);
    res.json({ ok: true, settings });
  } catch (e) {
    console.error('[settings] save failed', e.message);
    res.status(500).json({ ok: false, error: 'Could not save settings.' });
  }
});

// Admin MP3 upload: raw audio body, PIN-gated. Stored under public/uploads
// (note: ephemeral on free Render — re-upload after redeploy, or use track URL).
app.post('/api/admin/upload-track', express.raw({ type: ['audio/*','application/octet-stream'], limit: '25mb' }), (req, res) => {
  if (!requireAdmin(req, res)) return;
  const name = String(req.query.name || 'track.mp3').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  if (!/\.(mp3|wav|m4a)$/i.test(name)) return res.status(400).json({ ok:false, error:'MP3/WAV/M4A only.' });
  if (!req.body || !req.body.length) return res.status(400).json({ ok:false, error:'Empty upload.' });
  const dir = path.join(__dirname, 'public', 'uploads'); fs.mkdirSync(dir, { recursive:true });
  fs.writeFileSync(path.join(dir, name), req.body);
  res.json({ ok:true, url:'/uploads/'+name, bytes:req.body.length });
});

// ---------- AI agent (Legendary Legacy sync network) ----------
function cannedReply(message) {
  const prices = BOOKING_PRICES.map((p) => `${p.label}: $${p.price.toLocaleString()}`).join(' • ');
  const m = String(message || '').toLowerCase();
  if (/book|price|cost|show|feature|host|private|event/.test(m)) {
    return `CBF Smoovy booking — A-list local Pittsburgh, handled by Christy: ${prices}. Drop your date, city, and event type in the booking form and Christy confirms availability — nothing final until confirmed, no payment taken on the site.`;
  }
  if (/music|song|track|listen|download|subscribe/.test(m)) {
    return `CBF Smoovy: his songs play right on this page — tap Play on a track to hear it in the app player (free previews, full tracks where posted). Subscribe $2.99/month for all the new music — downloads are 99 cents each and only for subscribers.`;
  }
  return `Peace — I'm Christy, CBF Smoovy's booking agent. Ask me about his music or booking him: ${prices}. Use the booking form to lock a date.`;
}

app.post('/api/agent/chat', async (req, res) => {
  const message = String((req.body || {}).message || '').trim();
  if (!message) return res.status(400).json({ ok: false, error: 'message required' });

  const syncUrl = process.env.AGENT_SYNC_URL;
  if (syncUrl) {
    try {
      const r = await fetch(syncUrl.replace(/\/$/, '') + '/chat', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(process.env.AGENT_SYNC_TOKEN ? { authorization: 'Bearer ' + process.env.AGENT_SYNC_TOKEN } : {})
        },
        body: JSON.stringify({
          agent: 'cbf-smoothie',
          artist: ARTIST.name,
          message,
          context: { bookingAgent: 'Christy', bookingPrices: BOOKING_PRICES, musicModel: MUSIC_MODEL }
        }),
        signal: AbortSignal.timeout(15000)
      });
      if (r.ok) {
        const data = await r.json().catch(() => ({}));
        const reply = data.reply || data.message || data.text;
        if (reply) return res.json({ ok: true, reply, source: 'agent-sync' });
      }
      console.error('[agent] sync responded', r.status);
    } catch (e) {
      console.error('[agent] sync unreachable:', e.message);
    }
  }
  res.json({ ok: true, reply: cannedReply(message), source: 'local' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`CBF Smoovy legacy app on :${PORT}`));
}
module.exports = app;
