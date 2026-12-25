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
// previewUrl = the song's official ~30s preview audio (from the artist's own
// DistroKid hyperfollow page / Apple Music listing), played IN the app player.
// Full songs play in-app too whenever a track's url is a direct audio file
// (MP3/M4A/WAV) or an admin MP3 upload (/uploads/...) — see server.js audioUrl.
// Tracks with no previewUrl and no direct-audio url have no audio file
// anywhere (social posts only) and stay external-link cards.
const TRACKS = [
  { title: 'Leakin', url: 'https://distrokid.com/hyperfollow/cbfsmoovy/leakin', previewUrl: 'https://s3.amazonaws.com/audio.distrokid.com/preview_32674544_FAC0BE42-D629-471B-94F7C42BEC09F769.mp3' },
  { title: 'How Im Comin', url: 'https://www.instagram.com/p/DJ66YmfR7fj/' },
  { title: 'Freebase', url: 'https://www.instagram.com/reel/DK2T1ohx1kX/' },
  { title: 'Worse Way', url: 'https://www.facebook.com/smoovy.cityboy/posts/pfbid02B4WEfBmsqPo857GVe43fi5oGeGX6XidsCFkyQAMmqfxLEF4DGqcPfMfXwAFuHyRBl' },
  { title: 'I Need That (feat. CBF Smoovy) — Guttah', url: 'https://www.youtube.com/playlist?list=OLAK5uy_nrxAu_blt-Kg-_Ysahi5AXU3URXKS5qGU', previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview122/v4/96/27/38/962738b9-61e8-12e0-5245-9ff8a1cef514/mzaf_16438827896484595109.plus.aac.p.m4a' },
  { title: 'Soul Searching (feat. CBF Smoovy) — Guttah', url: 'https://www.pandora.com/artist/guttah/position-of-power/soul-searching-feat-cbf-smoovy/TRdhtg5fK2nndpX', previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/c1/d1/ee/c1d1eebd-5e8f-5547-a074-58ba7d69a8f3/mzaf_4212382072281866627.plus.aac.p.m4a' },
  { title: 'Do It Like Me (feat. CBF Smoovy) — Guttah', url: 'https://www.deezer.com/us/album/307516227', previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview112/v4/11/53/64/11536434-7b4c-2187-1d4e-02e2e2b91a2f/mzaf_1441846549236055294.plus.aac.p.m4a' }
]; // seeded from verified links 23 Dec 2026; previews verified live 25 Dec 2026; artist picks his 10 free in admin
const BOOKING_PRICES = [
  { key: 'live-show', label: 'Live Show', price: 2500, note: 'Full set, Pittsburgh/regional — A-list local' },
  { key: 'feature-verse', label: 'Feature Verse', price: 1250, note: 'Verse delivered ready to mix' },
  { key: 'hosting', label: 'Hosting / Appearance', price: 1500, note: 'Host your night, pull up and perform' },
  { key: 'private-event', label: 'Private Event', price: 3500, note: 'Private parties & buyouts' }
];
const MUSIC_MODEL = { freeSongLimit: 10, subscriptionMonthly: 2.99, downloadPrice: 0.99 };
module.exports = { ARTIST, TRACKS, BOOKING_PRICES, MUSIC_MODEL };
