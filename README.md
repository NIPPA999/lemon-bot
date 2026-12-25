# 🍋 LEMON BOT

Modular WhatsApp Multi-Device bot built with Node.js, `@whiskeysockets/baileys`, and a built-in **Web Pairing & Settings Dashboard** (QR Code + 8-Digit Pairing Code).

## Features Included
- **Built-in Web Dashboard (Heroku-ready):**
  - Password-protected login (`DASHBOARD_PASSWORD`)
  - **Dual WhatsApp Pairing:** live **QR Code** AND **8-digit Pairing Code** right in the browser
  - Live settings editor (bot name, prefix, mode, owner info, footer, website, toggles)
  - Reconnect & Reset Session / Generate New QR buttons
- **System (13):** `.alive`, `.ping`, `.menu`, `.allmenu`, `.list`, `.setting`, `.owner`, `.pair`, `.helpcenter`, `.support`, `.jid`, `.cinfo`, `.resetsetting`
- **Group (20):** `.add`, `.kick`, `.promote`, `.demote`, `.group open/close`, `.groupinfo`, `.grouplist`, `.groupsetting`, `.setgname`, `.setgdesc`, `.setgpp`, `.tagall`, `.hidetag`, `.groupcast`, `.gstatus`, `.ghosts`, `.fakechat`, `.galaxy`, `.leave`
- **Media (16):** `.sticker`, `.take`, `.srename`, `.shedu`, `.save`, `.vv`, `.tourl`, `.getpp`, `.fulldp`, `.rmbg`, `.ssweb`, `.imggen`, `.logo`, `.winfo`, `.ffstalk`, `.wpcheck`
- **Download (15):** `.github` (live GitHub API) + configurable API hooks for `.song`, `.play`, `.video`, `.mp4`, `.tiktok`, `.instagram`, `.facebook`, `.telegram`, `.mediafire`, `.gdrive`, `.apk`, `.csend`, `.mangadl`, `.wattpad`
- **Anime SFW (7):** `.animeimg neko|waifu|fox_girl|hug|kiss|pat`, `.animemvdl`
- **Info (10):** `.nasa`, `.nasaimg`, `.lyrics`, `.enlyrics`, `.pastpapers`, `.npm`, `.googlesearch`, `.ytsum`, `.phish` (defensive URL safety checker), `.aidetect`
- **Fun & AI (16):** `.gpt3`, `.gpt4`, `.thenuxai`, `.turboseek`, `.aigirl`, `.aimusic`, `.aividgen`, `.vid2`, `.prompt`, `.tr`, `.arcade`, `.walkatha`, `.htmlpreview`, `.curl`, `.get`, `.fetch` (owner-only, SSRF-safe GET)
- **Movie & Series (3):** `.movie`, `.tvseries`, `.seriez` (via OMDb API key)
- **Extras (2):** `.creact`, `.mreact`

## Excluded for Safety / Compliance
- Explicit NSFW (18+) scrapers and `.hanime`
- `.undress` (non-consensual nudification)
- `.bomb` (message bombing / spam harassment)
- Copyrighted / piracy movie scraper commands

## Deploy to Heroku (GitHub Connected)
1. Push this repo to GitHub (`https://github.com/NIPPA999/lemon-bot`).
2. In **Heroku Dashboard → New → Create new app**.
3. Go to **Deploy → Deployment method → GitHub** and connect `NIPPA999/lemon-bot`.
4. Go to **Settings → Config Vars** and add:
   - `OWNER_NUMBER` = your WhatsApp number (e.g. `94771234567`)
   - `DASHBOARD_PASSWORD` = strong password for your pairing/settings website
   - `BOT_NAME` = `LEMON BOT`
   - Optional: `OPENAI_API_KEY`, `OMDB_API_KEY`, `REMOVEBG_API_KEY`, `GOOGLE_CSE_API_KEY`, `GOOGLE_CSE_ID`
5. Go to **Deploy → Manual Deploy** → **Deploy Branch** (`main`) (also enable **Automatic Deploys** if you want auto-updates on every GitHub push!).
6. Open your app URL: `https://<your-heroku-app>.herokuapp.com`
   - Log in with `DASHBOARD_PASSWORD`
   - Pair WhatsApp using **QR Code** OR **Pairing Code**
   - Manage bot settings live from the dashboard!

> **Heroku Storage Note:** Heroku clears local dyno files (`auth_info/`, `data/settings.json`) when a dyno restarts (roughly every 24h). Config Vars persist across restarts; after a dyno restart you can re-pair quickly from your dashboard URL.

## Quick Local Start
```bash
npm install
copy .env.example .env
# Edit .env (set OWNER_NUMBER and DASHBOARD_PASSWORD)
npm start
```
Then open `http://localhost:3000` in your browser.
