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

const START_TIME = Date.now();
const AUTH_PATH = path.resolve(process.cwd(), SESSION_DIR);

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

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_PATH);
  let version;
  try {
    const latest = await fetchLatestBaileysVersion();
    version = latest.version;
  } catch {
    version = undefined;
  }

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: [settings.botName || 'LEMON BOT', 'Chrome', '1.0.0'],
  });

  if (PAIR_NUMBER && !sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(PAIR_NUMBER);
        const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
        console.log(`\n🍋 [${settings.botName}] Pairing Code for ${PAIR_NUMBER}: ${formatted}\n`);
      } catch (err) {
        console.error('[LEMON BOT] Failed to request pairing code:', err?.message || err);
      }
    }, 3000);
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr && !PAIR_NUMBER) {
      console.log(`\n🍋 [${settings.botName}] Scan this QR code in WhatsApp -> Linked Devices:\n`);
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      console.log(`\n✅ [${settings.botName}] Connected successfully as ${sock.user?.id || 'WhatsApp Bot'}!\n`);
    }

    if (connection === 'close') {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log(`[LEMON BOT] Connection closed (code: ${statusCode || 'unknown'}). Reconnect: ${shouldReconnect}`);
      if (shouldReconnect) {
        setTimeout(startLemonBot, 3000);
      } else {
        console.log(`[LEMON BOT] Logged out. Delete "${SESSION_DIR}" folder and restart to pair again.`);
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

startLemonBot().catch((err) => {
  console.error('[LEMON BOT] Fatal startup error:', err);
  process.exit(1);
});
