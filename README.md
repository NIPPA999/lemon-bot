# 🍋 LEMON BOT

Modular WhatsApp Multi-Device bot built with Node.js and `@whiskeysockets/baileys`.

## Features Included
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

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`:**
   ```bash
   copy .env.example .env
   ```
   Edit `.env` with your `OWNER_NUMBER` (e.g. `94771234567`).  
   To pair using a 8-digit pairing code instead of QR, also set `PAIR_NUMBER=94771234567`.

3. **Run the bot:**
   ```bash
   npm start
   ```

4. **Link WhatsApp:**
   - If `PAIR_NUMBER` is blank, scan the QR code in terminal via **WhatsApp → Linked Devices → Link a Device**.
   - If `PAIR_NUMBER` is set, enter the printed pairing code in **WhatsApp → Linked Devices → Link with phone number**.

## Optional API Keys (`.env`)
- `NASA_API_KEY` — Defaults to `DEMO_KEY` (works immediately for `.nasa` and `.nasaimg`)
- `OPENAI_API_KEY` — Enables `.gpt3`, `.gpt4`, `.thenuxai`, `.turboseek`, `.aigirl`, `.prompt`, `.imggen`, `.logo`
- `OMDB_API_KEY` — Free key from https://www.omdbapi.com for `.movie`, `.tvseries`, `.seriez`
- `REMOVEBG_API_KEY` — Enables `.rmbg`
- `GOOGLE_CSE_API_KEY` & `GOOGLE_CSE_ID` — Enables `.googlesearch`
- `SCREENSHOT_API_URL`, `UPLOAD_API_URL`, `CUSTOM_AI_API_URL`, `CUSTOM_DOWNLOAD_API_URL` — Custom backend hooks

## Connect to GitHub
> Never commit `.env` or `auth_info/` — both are already listed in `.gitignore`.

1. Create a new repository on GitHub (e.g. `lemon-bot`).
2. Install Git if not installed (https://git-scm.com/download/win).
3. Inside this folder, run:
   ```bash
   git init
   git add .
   git commit -m "Initial LEMON BOT setup"
   git branch -M main
   git remote add origin https://github.com/NIPPA999/lemon-bot.git
   git push -u origin main
   ```
4. Deploy easily on Railway / Render / VPS by connecting that GitHub repository and adding your `.env` values as environment variables. Start command: `npm start`.
