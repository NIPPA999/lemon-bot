'use strict';

require('dotenv').config();

const DEFAULT_SETTINGS = {
  prefix: process.env.BOT_PREFIX || '.',
  mode: process.env.BOT_MODE === 'self' ? 'self' : 'public',
  autoRead: false,
  welcomeEnabled: false,
  antiLink: false,
  botName: process.env.BOT_NAME || 'LEMON BOT',
  ownerName: process.env.OWNER_NAME || 'Owner',
  ownerNumber: (process.env.OWNER_NUMBER || '').replace(/\D/g, ''),
  footer: process.env.BOT_FOOTER || '🍋 LEMON BOT 💛',
  website: process.env.BOT_WEBSITE || 'https://github.com/NIPPA999/lemon-bot',
  supportLink: process.env.SUPPORT_LINK || 'https://github.com/NIPPA999/lemon-bot',
};

const API_KEYS = {
  nasa: process.env.NASA_API_KEY || 'DEMO_KEY',
  openai: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  omdb: process.env.OMDB_API_KEY || '',
  removeBg: process.env.REMOVEBG_API_KEY || '',
  googleCseKey: process.env.GOOGLE_CSE_API_KEY || '',
  googleCseId: process.env.GOOGLE_CSE_ID || '',
  screenshotUrl: process.env.SCREENSHOT_API_URL || '',
  uploadUrl: process.env.UPLOAD_API_URL || '',
  customAiUrl: process.env.CUSTOM_AI_API_URL || '',
  customDownloadUrl: process.env.CUSTOM_DOWNLOAD_API_URL || '',
};

module.exports = {
  DEFAULT_SETTINGS,
  API_KEYS,
  PAIR_NUMBER: (process.env.PAIR_NUMBER || '').replace(/\D/g, ''),
  PORT: Number(process.env.PORT) || 3000,
  DASHBOARD_PASSWORD: process.env.DASHBOARD_PASSWORD || '',
  SESSION_DIR: process.env.SESSION_DIR || 'auth_info',
  MAX_FETCH_BYTES: 1024 * 256,
  FETCH_TIMEOUT_MS: 12000,
};
