# CBF Smoovy — Legacy Artist App
Legendary Legacy official artist app. A-list local Pittsburgh.
- Music: artist picks 10 FREE songs (free play + free download). $2.99/mo subscription for all new music; downloads 99c, subscribers only.
- Booking via Christy: live shows / live events / features / private. Prices in data.js (A-list local, Wesley/CBF approve).
- Agent chat: Christy persona (AGENT_SYNC_URL optional).
- Admin: /admin.html PIN-gated (ADMIN_PIN env). Add/delete/substitute tracks, choose 10 free, upload MP3s, edit bio/prices, view bookings.
- Payment: set PAYMENT_LINK env when CBF's payment handle is confirmed — placeholder shown until then. No invented handles.
- Deploy: new Render workspace (Destiny lane). Env: MONGODB_URI, ADMIN_PIN, PAYMENT_LINK.
