# SYNTRA 🚌
### Synchronizing every mode of transport

A complete multi-modal Indian transit web app — bus, metro, auto, cab, train — with women safety mode, anti-surge fare protection, live ETA, and offline support.

---

## 🚀 Quick Start (3 steps)

### Step 1 — Install dependencies
```bash
cd syntra
npm run install:all
```

### Step 2 — Set up environment
```bash
cd backend
cp .env.example .env
```
Open `.env` and fill in your API keys (optional for prototype — mock data works without keys).

### Step 3 — Run everything
```bash
cd ..
npm run dev
```

Then open your browser at: **http://localhost:5500/pages/home.html**

---

## 📁 Folder Structure

```
syntra/
├── backend/               ← Node.js/Express API (port 3000)
│   └── src/
│       ├── server.js      ← Entry point
│       ├── routes/        ← 8 API route files
│       ├── services/      ← 7 business logic services
│       ├── controllers/   ← Route controller
│       └── middleware/    ← i18n (8 Indian languages)
└── frontend/              ← Plain HTML/CSS/JS (port 5500)
    ├── api.js             ← Bridge connecting UI to backend
    └── pages/
        ├── home.html      ← Search + live updates
        ├── routes.html    ← Route options with filters
        ├── route-detail.html  ← Fare breakdown + steps
        ├── live-trip.html ← Navigation + ETA + feedback
        ├── sos.html       ← Emergency SOS
        ├── safety-guard.html  ← Police + verified drivers
        └── profile.html   ← User stats + settings
```

---

## 🗺️ API Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /api/routes/find` | Find best routes (recommended/fastest/cheapest/safest) |
| `GET /api/transit/live-delays` | All live delays across metro/bus |
| `GET /api/transit/nearby-stations` | Nearest stops by GPS |
| `GET /api/fares/estimate` | Govt-approved fare (anti-surge) |
| `POST /api/fares/journey` | Full journey fare breakdown |
| `POST /api/safety/sos` | Trigger SOS alert |
| `GET /api/safety/police-stations` | Nearest police stations |
| `POST /api/eta/predict` | Predict full journey ETA |
| `GET /api/drivers/:id` | Driver profile + reviews |
| `GET /api/users/:id` | User profile + stats |
| `GET /api/cache/offline-data` | Download data for offline use |

Full API docs: see `backend/README.md`

---

## 🌐 Languages Supported
English · हिंदी · मराठी · தமிழ் · తెలుగు · বাংলা · ಕನ್ನಡ · ગુજરાતી

Pass `?lang=hi` to any endpoint, or toggle in the Profile page.

---

## 📶 Offline Support
On first load, SYNTRA automatically caches essential data. If you lose connection mid-journey, the app continues working with cached routes and fares.

---

## 🔌 Connecting Real APIs (for production)
Replace mock data in `/backend/src/services/` with:
- **Google Maps Directions API** — real routing
- **GTFS feeds** — official bus/metro schedules
- **BMTC / DMRC / NMMT** — real-time vehicle tracking
- **FCM** — push notifications for delay alerts
