# Service Call Transcript & Compliance Analysis (Static Web App)

This is a **self-contained static site** that displays:

- The **transcript** (from `transcript.srt`, converted to `data.json`)
- A staged **compliance analysis** aligned to the transcript:
  - Introduction
  - Diagnosis
  - Solution Explanation
  - Upsell Attempts
  - Maintenance Plan Offer
  - Closing & Thank You
- **Sales insights** + highlighted quotes

## Files

- `index.html` – UI
- `styles.css` – styling
- `app.js` – client-side rendering (loads `data.json`)
- `data.json` – transcript + stage analysis

## Run locally

Any static server works.

### Option A: VSCode Live Server
Open the folder and click “Go Live”.

### Option B: Python
```bash
python -m http.server 5173
```
Then open: http://localhost:5173

## Deploy

### GitHub Pages
1. Create a repo and commit these files at the repo root.
2. In GitHub: **Settings → Pages**
3. Source: **Deploy from a branch**, Branch: `main`, Folder: `/ (root)`
4. Your site will appear at the GitHub Pages URL.

### Vercel (static)
1. Import the repo into Vercel
2. Framework preset: **Other**
3. Build command: *(none)*
4. Output directory: *(root)*

## Notes
- No backend is required; everything is static.
- If you need to update the transcript/analysis, regenerate `data.json` from a new SRT file.
