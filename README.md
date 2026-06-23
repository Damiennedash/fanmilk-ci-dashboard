# 🍦 Fanmilk Côte d'Ivoire — Vendor Scorecard Dashboard

Live dashboard for Côte d'Ivoire vendor activity.

## Deploy

### 1. Apps Script (data API)
- Open your CI Google Sheet → Extensions → Apps Script
- Paste `apps_script.js`, replace `SHEET_ID`
- Deploy → Web App → Anyone → Copy URL

### 2. Vercel (dashboard)
- Import this repo on vercel.com
- Add env var: `VITE_APPS_SCRIPT_URL` = your Apps Script URL
- Deploy → get your public link

## Local dev
```bash
npm install
echo "VITE_APPS_SCRIPT_URL=your_url" > .env.local
npm run dev
```
