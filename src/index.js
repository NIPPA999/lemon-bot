'use strict';

const fs = require('fs');
const path = require('path');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const { Boom } = require('@hapi/boom');
const { loadBaileys } = require('./utils/baileys');

const { PAIR_NUMBER, SESSION_DIR } = require('./config');
const { loadSettings } = require('./utils/settings');
const { handleIncomingMessage } = require('./handler');
const { startWebServer } = require('./web/server');

const START_TIME = Date.now();
const AUTH_PATH = path.resolve(process.cwd(), SESSION_DIR);

const botState = {
  status: 'connecting',
  qr: null,
  pairingCode: null,
  pairingNumber: null,
  user: null,
  isRegistered: false,
  lastDisconnectCode: null,
  startTime: START_TIME,
};

let activeSock = null;
let reconnectTimer = null;
let manualRestart = false;

function scheduleReconnect(delayMs = 3000) {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    startLemonBot().catch((err) => {
      console.error('[LEMON BOT] Reconnect error:', err?.message || err);
      scheduleReconnect(5000);
    });
  }, delayMs);
}

async function startLemonBot() {
  const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
  } = await loadBaileys();

  const settings = loadSettings();
  if (!fs.existsSync(AUTH_PATH)) {
    fs.mkdirSync(AUTH_PATH, { recursive: true });
  }

  botState.status = 'connecting';
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_PATH);
  let version;
  try {
    const latest = await fetchLatestBaileysVersion();
    version = latest.version;
  } catch {
    version = undefined;
  }

  if (activeSock) {
    try {
      activeSock.ev.removeAllListeners();
      activeSock.ws?.close();
    } catch {
      // Ignore cleanup errors
    }
    activeSock = null;
  }

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: [settings.botName || 'LEMON BOT', 'Chrome', '1.0.0'],
  });
  activeSock = sock;
  botState.isRegistered = Boolean(sock.authState.creds.registered);

  if (PAIR_NUMBER && !sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(PAIR_NUMBER);
        const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
        botState.pairingCode = formatted;
        botState.pairingNumber = PAIR_NUMBER;
        console.log(`\n🍋 [${settings.botName}] Pairing Code for ${PAIR_NUMBER}: ${formatted}\n`);
      } catch (err) {
        console.error('[LEMON BOT] Failed to request pairing code:', err?.message || err);
      }
    }, 3000);
  }

  sock.ev.on('creds.update', async () => {
    await saveCreds();
    botState.isRegistered = Boolean(sock.authState.creds.registered);
  });

  sock.ev.on('connection.update', (update) => {
    if (sock !== activeSock) return;
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      botState.qr = qr;
      botState.status = 'qr';
      if (!PAIR_NUMBER) {
        console.log(`\n🍋 [${settings.botName}] Scan this QR code in WhatsApp -> Linked Devices (or open the Web Dashboard):\n`);
        qrcode.generate(qr, { small: true });
      }
    }

    if (connection === 'open') {
      botState.status = 'open';
      botState.qr = null;
      botState.pairingCode = null;
      botState.user = sock.user?.id || null;
      botState.isRegistered = true;
      botState.lastDisconnectCode = null;
      console.log(`\n✅ [${settings.botName}] Connected successfully as ${sock.user?.id || 'WhatsApp Bot'}!\n`);
    }

    if (connection === 'close') {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
      botState.lastDisconnectCode = statusCode || null;
      botState.qr = null;
      botState.user = null;

      if (manualRestart) {
        manualRestart = false;
        return;
      }

      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log(`[LEMON BOT] Connection closed (code: ${statusCode || 'unknown'}). Reconnect: ${shouldReconnect}`);
      if (shouldReconnect) {
        botState.status = 'closed';
        scheduleReconnect(3000);
      } else {
        botState.status = 'logged_out';
        botState.isRegistered = false;
        console.log(`[LEMON BOT] Logged out. Use the Web Dashboard "Reset Session" button or delete "${SESSION_DIR}" to pair again.`);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify' || !Array.isArray(messages)) return;
    for (const msg of messages) {
      await handleIncomingMessage(sock, msg, START_TIME);
    }
  });

  return sock;
}

const webActions = {
  async requestPairingCode(phone) {
    if (!activeSock) {
      throw new Error('WhatsApp socket is not ready yet. Wait a few seconds and retry.');
    }
    if (botState.status === 'open') {
      throw new Error('Already connected! Click "Reset Session / New QR" first to link another number.');
    }
    const code = await activeSock.requestPairingCode(phone);
    const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
    botState.pairingCode = formatted;
    botState.pairingNumber = phone;
    return formatted;
  },

  async reconnect() {
    manualRestart = true;
    clearTimeout(reconnectTimer);
    if (activeSock) {
      try {
        activeSock.ev.removeAllListeners();
        activeSock.ws?.close();
      } catch {
        // Ignore cleanup errors
      }
      activeSock = null;
    }
    botState.qr = null;
    manualRestart = false;
    await startLemonBot();
  },

  async resetSession() {
    manualRestart = true;
    clearTimeout(reconnectTimer);
    if (activeSock) {
      try {
        await activeSock.logout().catch(() => {});
        activeSock.ev.removeAllListeners();
        activeSock.ws?.close();
      } catch {
        // Ignore cleanup errors
      }
      activeSock = null;
    }
    fs.rmSync(AUTH_PATH, { recursive: true, force: true });
    botState.qr = null;
    botState.pairingCode = null;
    botState.pairingNumber = null;
    botState.user = null;
    botState.isRegistered = false;
    manualRestart = false;
    await startLemonBot();
  },
};

startWebServer(botState, webActions);

startLemonBot().catch((err) => {
  console.error('[LEMON BOT] Fatal startup error:', err);
  process.exit(1);
});
