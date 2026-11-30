# Daily Notebook

A minimal to-do app designed like a personal paper diary. One page per day, page-turn animations, automatic saving and monthly progress. Plain HTML, CSS and JavaScript: **no dependencies and no build step**.

## Features
- One notebook page per day, with a page number (day of year) and month label
- The "Started" timestamp is set once, when the first task is added to an empty page, and never changes afterwards
- Tasks: add, edit in place (click the text), delete, reorder (drag the handle or use ↑ ↓), star, priority (low/medium/high)
- Checking a task draws a strikethrough and records the completion time; unchecking restores it
- Daily progress bar, notes per page, Previous / Next / Today, jump-to-date, keyboard arrows
- Month overview: calendar with per-day progress, total / done / pending, month %, daily % chart (leap years handled by `Date`)
- Clear page and Reset all, both behind a confirmation dialog
- Light and dark mode; responsive; autosave to `localStorage`

## Run locally
Open `index.html` in a browser, or serve the folder:
```bash
npm start        # or: python3 -m http.server 8000
```

## Deploy to GitHub Pages
1. Create a new repository on GitHub and push this folder:
   ```bash
   git init && git add . && git commit -m "Daily Notebook"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/pages.yml`) publishes the site on every push to `main` at `https://<you>.github.io/<repo>/`.

Alternative: Settings → Pages → Deploy from branch → `main` / root.

## Structure
```
index.html          markup and dialogs
css/style.css       paper, themes, animations, responsive rules
js/storage.js       localStorage persistence and date helpers
js/app.js           UI, navigation, tasks, month overview
```

## Data
Everything lives in your browser under the key `daily-notebook:v1`. Clearing site data or using another browser or device starts a new notebook.

## Android APK (built on GitHub)
1. Push the project to GitHub (see above).
2. Open the **Actions** tab, then **Build Android APK**. It runs on every push to `main`; you can also click **Run workflow**.
3. When it finishes (about 5-10 minutes), open the run and download the **daily-notebook-apk** artifact. Unzip it to get `app-debug.apk`.
4. Copy the APK to your phone, allow "Install unknown apps", and install it.

This is a debug APK, fine for personal use. A Play Store release needs a signed release build.
