
# MedGrid: Hospital Equipment Finder

A web app that helps patients and families find verified hospitals with critical medical equipment, and gives hospital staff a dashboard to keep stock levels up to date.

**Live demo:** https://medgrid-hospital-equipment-finder.vercel.app
**Backend API:** [hospital-equipment-site](https://github.com/animasaunfarouk0-prog/hospital-equipment-site)

## Features

- **Equipment search:** find items such as oxygen concentrators, ventilators or dialysis machines, with an optional state filter
- **Location-aware sorting:** share your location to see the nearest matches first
- **Data freshness:** shows when stock was last updated and flags entries older than 24 hours
- **Staff dashboard:** hospital accounts update availability (Available, Limited, Unavailable) and quantities
- **Registration and verification:** new hospitals can sign up, and appear in search once an admin verifies them

## Tech stack

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Lucide Icons · Motion · Vercel

## Project structure

```text
src/
├── api/          # backend API client
├── assets/       # images
├── components/   # search, staff portal, hospital details
├── types/        # API types
├── App.tsx
└── main.tsx
```

## Getting started

You need Node.js 20.19+ or 22.12+, and a running copy of the [backend API](https://github.com/animasaunfarouk0-prog/hospital-equipment-site).

```bash
git clone https://github.com/animasaunfarouk0-prog/medgrid-hospital-equipment-finder.git
cd medgrid-hospital-equipment-finder
npm install
```

Create a `.env` file in the root folder:

```env
VITE_API_BASE_URL=http://localhost:5001
```

Start the app, then open http://localhost:3000:

```bash
npm run dev
```

## Scripts

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`     | Start the development server on port 3000 |
| `npm run build`   | Build for production into `dist/`       |
| `npm run preview` | Preview the production build              |
| `npm run lint`    | Type-check with `tsc --noEmit`          |

## Author

Animasaun Farouk · [GitHub](https://github.com/animasaunfarouk0-prog) · [LinkedIn](https://www.linkedin.com/in/farouk-animasaun-80960b306/)
