'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const QRCode = require('qrcode');

const { PORT, DASHBOARD_PASSWORD, API_KEYS } = require('../config');
const { loadSettings, saveSettings, resetSettings } = require('../utils/settings');
const { CATEGORIES } = require('../utils/menu');
const { formatUptime, normalizePhone } = require('../utils/helpers');

const PUBLIC_HTML = path.join(__dirname, 'public', 'index.html');
const COOKIE_NAME = 'lemon_session';

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request body too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function sanitizeUrlField(val, fallback) {
  const str = String(val || '').trim().slice(0, 300);
  if (!str) return fallback;
  try {
    const u = new URL(str);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
    return fallback;
  } catch {
    return fallback;
  }
}

function startWebServer(botState, actions) {
  const effectivePassword = DASHBOARD_PASSWORD || crypto.randomBytes(9).toString('base64url');
  const sessionSecret = crypto.createHash('sha256').update(`lemon-dash:${effectivePassword}`).digest();

  if (!DASHBOARD_PASSWORD) {
    console.log('\n======================================================');
    console.log('⚠️  DASHBOARD_PASSWORD is not set in .env / Heroku!');
    console.log(`🔑 Temporary Dashboard Password: ${effectivePassword}`);
    console.log('   (Set DASHBOARD_PASSWORD in Config Vars for a fixed password.)');
    console.log('======================================================\n');
  }

  function makeToken() {
    const exp = Date.now() + 1000 * 60 * 60 * 24;
    const payload = String(exp);
    const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('hex');
    return `${payload}.${sig}`;
  }

  function verifyToken(token) {
    if (!token || typeof token !== 'string') return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [expStr, sig] = parts;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return false;
    const expected = crypto.createHmac('sha256', sessionSecret).update(expStr).digest('hex');
    return safeEqual(sig, expected);
  }

  function isAuthenticated(req) {
    const cookies = parseCookies(req.headers.cookie);
    return verifyToken(cookies[COOKIE_NAME]);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = urlObj.pathname;

      if (pathname === '/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, status: botState.status });
      }

      if (pathname === '/' && req.method === 'GET') {
        const html = fs.readFileSync(PUBLIC_HTML, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
        });
        return res.end(html);
      }

      if (pathname === '/api/login' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (!safeEqual(body.password || '', effectivePassword)) {
          return sendJson(res, 401, { error: 'Incorrect dashboard password.' });
        }
        const token = makeToken();
        const isSecure = req.headers['x-forwarded-proto'] === 'https';
        const cookie = `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${isSecure ? '; Secure' : ''}`;
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
      }

      if (pathname === '/api/logout-ui' && req.method === 'POST') {
        const cookie = `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie });
      }

      if (pathname === '/api/auth-check' && req.method === 'GET') {
        return sendJson(res, 200, { authenticated: isAuthenticated(req) });
      }

      if (pathname.startsWith('/api/')) {
        if (!isAuthenticated(req)) {
          return sendJson(res, 401, { error: 'Unauthorized. Please log in.' });
        }
      }

      if (pathname === '/api/status' && req.method === 'GET') {
        let qrDataUrl = null;
        if (botState.qr) {
          qrDataUrl = await QRCode.toDataURL(botState.qr, {
            width: 280,
            margin: 2,
            color: { dark: '#111827', light: '#FFFFFF' },
          });
        }
        const settings = loadSettings();
        const totalCommands = CATEGORIES.reduce((sum, c) => sum + c.items.length, 0);
        return sendJson(res, 200, {
          status: botState.status,
          connectedUser: botState.user,
          lastDisconnectCode: botState.lastDisconnectCode,
          uptime: formatUptime((Date.now() - botState.startTime) / 1000),
          qrDataUrl,
          pairingCode: botState.pairingCode,
          pairingNumber: botState.pairingNumber,
          isRegistered: botState.isRegistered,
          settings,
          totalCommands,
          categories: CATEGORIES.map((c) => ({ key: c.key, count: c.items.length })),
          apis: {
            nasa: Boolean(API_KEYS.nasa),
            openai: Boolean(API_KEYS.openai),
            omdb: Boolean(API_KEYS.omdb),
            removeBg: Boolean(API_KEYS.removeBg),
            googleSearch: Boolean(API_KEYS.googleCseKey && API_KEYS.googleCseId),
            customDownload: Boolean(API_KEYS.customDownloadUrl),
            customAi: Boolean(API_KEYS.customAiUrl),
            screenshot: Boolean(API_KEYS.screenshotUrl),
            upload: Boolean(API_KEYS.uploadUrl),
          },
          onHeroku: Boolean(process.env.DYNO),
        });
      }

      if (pathname === '/api/settings' && req.method === 'GET') {
        return sendJson(res, 200, { settings: loadSettings() });
      }

      if (pathname === '/api/settings' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const current = loadSettings();
        const next = {
          ...current,
          botName: String(body.botName ?? current.botName).trim().slice(0, 40) || 'LEMON BOT',
          prefix: String(body.prefix ?? current.prefix).trim().slice(0, 3) || '.',
          mode: body.mode === 'self' ? 'self' : 'public',
          ownerName: String(body.ownerName ?? current.ownerName).trim().slice(0, 40) || 'Owner',
          ownerNumber: normalizePhone(body.ownerNumber ?? current.ownerNumber).slice(0, 18),
          autoRead: Boolean(body.autoRead),
          antiLink: Boolean(body.antiLink),
          welcomeEnabled: Boolean(body.welcomeEnabled),
          footer: String(body.footer ?? current.footer).trim().slice(0, 80) || '🍋 LEMON BOT 💛',
          website: sanitizeUrlField(body.website ?? current.website, current.website),
          supportLink: sanitizeUrlField(body.supportLink ?? current.supportLink, current.supportLink),
        };
        saveSettings(next);
        return sendJson(res, 200, { ok: true, settings: next });
      }

      if (pathname === '/api/settings/reset' && req.method === 'POST') {
        const fresh = resetSettings();
        return sendJson(res, 200, { ok: true, settings: fresh });
      }

      if (pathname === '/api/pair' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const phone = normalizePhone(body.phone);
        if (!phone || phone.length < 8 || phone.length > 16) {
          return sendJson(res, 400, { error: 'Enter a valid WhatsApp number with country code (e.g. 94771234567).' });
        }
        const code = await actions.requestPairingCode(phone);
        return sendJson(res, 200, { ok: true, phone, code });
      }

      if (pathname === '/api/reconnect' && req.method === 'POST') {
        await actions.reconnect();
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/session-reset' && req.method === 'POST') {
        await actions.resetSession();
        return sendJson(res, 200, { ok: true });
      }

      return sendJson(res, 404, { error: 'Not found.' });
    } catch (err) {
      return sendJson(res, 400, { error: err?.message || 'Request failed.' });
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 [LEMON BOT Web] Dashboard listening on http://localhost:${PORT}`);
  });

  return server;
}

module.exports = {
  startWebServer,
};
