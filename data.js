// CBF Smoovy — single source of truth. Tracks added by artist/admin via
// /admin.html (YouTube links synced when verified, MP3 uploads supported).
// Artist picks 10 FREE songs (free display + free download). Everything else:
// $2.99/mo subscription unlocks new music; downloads 99c each, subscribers only.
// Prices: A-list local Pittsburgh tier (researched 23 Dec 2026) — Wesley/CBF approve.
const ARTIST = {
  name: 'CBF Smoovy',
  handle: '@smoovy412',
  tagline: 'A-List Local • Pittsburgh Hip Hop • Legendary Legacy',
  bio: 'CBF Smoovy — A-list local artist out of Pittsburgh. Ten songs free right here. Subscribe $2.99/month for all the new music, downloads 99 cents. Book him through Christy — live shows, live events, features.',
  bookingAgent: 'Christy',
  links: { facebook:'https://facebook.com/smoovy.cityboy', instagram:'https://www.instagram.com/smoovy412/', leakin:'https://distrokid.com/hyperfollow/cbfsmoovy/leakin' }
};
const TRACKS = [
  { title: 'Leakin', url: 'https://distrokid.com/hyperfollow/cbfsmoovy/leakin' },
  { title: 'How Im Comin', url: 'https://www.instagram.com/p/DJ66YmfR7fj/' },
  { title: 'Freebase', url: 'https://www.instagram.com/reel/DK2T1ohx1kX/' },
  { title: 'Worse Way', url: 'https://www.facebook.com/smoovy.cityboy/posts/pfbid02B4WEfBmsqPo857GVe43fi5oGeGX6XidsCFkyQAMmqfxLEF4DGqcPfMfXwAFuHyRBl' },
  { title: 'I Need That (feat. CBF Smoovy) — Guttah', url: 'https://www.youtube.com/playlist?list=OLAK5uy_nrxAu_blt-Kg-_Ysahi5AXU3URXKS5qGU' },
  { title: 'Soul Searching (feat. CBF Smoovy) — Guttah', url: 'https://www.pandora.com/artist/guttah/position-of-power/soul-searching-feat-cbf-smoovy/TRdhtg5fK2nndpX' },
  { title: 'Do It Like Me (feat. CBF Smoovy) — Guttah', url: 'https://www.deezer.com/us/album/307516227' }
]; // seeded from verified links 23 Dec 2026; artist picks his 10 free in admin
const BOOKING_PRICES = [
  { key: 'live-show', label: 'Live Show', price: 2500, note: 'Full set, Pittsburgh/regional — A-list local' },
  { key: 'feature-verse', label: 'Feature Verse', price: 1250, note: 'Verse delivered ready to mix' },
  { key: 'hosting', label: 'Hosting / Appearance', price: 1500, note: 'Host your night, pull up and perform' },
  { key: 'private-event', label: 'Private Event', price: 3500, note: 'Private parties & buyouts' }
];
const MUSIC_MODEL = { freeSongLimit: 10, subscriptionMonthly: 2.99, downloadPrice: 0.99 };
module.exports = { ARTIST, TRACKS, BOOKING_PRICES, MUSIC_MODEL };
