'use strict';

const {
  extractText,
  getQuotedMessage,
  isGroupJid,
  isOwner,
} = require('./utils/helpers');
const { loadSettings, saveSettings, resetSettings } = require('./utils/settings');

const systemCommands = require('./commands/system');
const groupCommands = require('./commands/group');
const mediaCommands = require('./commands/media');
const downloadCommands = require('./commands/download');
const animeCommands = require('./commands/anime');
const infoCommands = require('./commands/info');
const funCommands = require('./commands/fun');
const movieCommands = require('./commands/movie');
const extrasCommands = require('./commands/extras');

const ALL_COMMANDS = {
  ...systemCommands,
  ...groupCommands,
  ...mediaCommands,
  ...downloadCommands,
  ...animeCommands,
  ...infoCommands,
  ...funCommands,
  ...movieCommands,
  ...extrasCommands,
};

async function handleIncomingMessage(sock, msg, startTime) {
  try {
    if (!msg?.message) return;
    const chatId = msg.key.remoteJid;
    if (!chatId || chatId === 'status@broadcast') return;

    const settings = loadSettings();
    const isGroup = isGroupJid(chatId);
    const sender = msg.key.fromMe
      ? (sock.user?.id || chatId)
      : (isGroup ? msg.key.participant : chatId);

    const text = extractText(msg).trim();
    if (!text) return;

    if (settings.autoRead && !msg.key.fromMe) {
      await sock.readMessages([msg.key]).catch(() => {});
    }

    const prefix = settings.prefix || '.';
    if (!text.startsWith(prefix)) return;

    const withoutPrefix = text.slice(prefix.length).trim();
    if (!withoutPrefix) return;

    const tokens = withoutPrefix.split(/\s+/);
    const command = tokens[0].toLowerCase();
    const args = tokens.slice(1);
    const rawArgs = withoutPrefix.slice(command.length).trim();

    if (settings.mode === 'self' && !isOwner(msg, sender, settings)) {
      return;
    }

    const fn = ALL_COMMANDS[command];
    if (!fn) return;

    const ctx = {
      sock,
      msg,
      chatId,
      sender,
      isGroup,
      command,
      args,
      rawArgs,
      quoted: getQuotedMessage(msg),
      settings,
      saveSettings,
      resetSettings,
      ownerCheck: () => isOwner(msg, sender, settings),
      startTime,
      reply: (content) => {
        if (typeof content === 'string') {
          return sock.sendMessage(chatId, { text: content }, { quoted: msg });
        }
        return sock.sendMessage(chatId, content, { quoted: msg });
      },
      react: (emoji) =>
        sock.sendMessage(chatId, {
          react: { text: emoji, key: msg.key },
        }).catch(() => {}),
    };

    await fn(ctx);
  } catch (err) {
    console.error('[LEMON BOT] Handler error:', err?.message || err);
    try {
      const chatId = msg?.key?.remoteJid;
      if (chatId) {
        await sock.sendMessage(
          chatId,
          { text: `⚠️ Error: ${err?.message || 'Unexpected error occurred.'}` },
          { quoted: msg }
        );
      }
    } catch {
      // Ignore secondary send errors
    }
  }
}

module.exports = {
  handleIncomingMessage,
  ALL_COMMANDS,
};
