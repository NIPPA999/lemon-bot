'use strict';

const axios = require('axios');
const { loadBaileys } = require('../utils/baileys');
const { API_KEYS } = require('../config');
const { assertSafeUrl, getTargetJid, jidToNumber } = require('../utils/helpers');

function getMediaWrapper(ctx) {
  const q = ctx.quoted?.message;
  if (q && (q.imageMessage || q.videoMessage || q.stickerMessage || q.audioMessage || q.documentMessage)) {
    return { message: q };
  }
  const m = ctx.msg?.message;
  if (m && (m.imageMessage || m.videoMessage || m.stickerMessage || m.audioMessage || m.documentMessage)) {
    return ctx.msg;
  }
  return null;
}

async function sticker(ctx) {
  const target = getMediaWrapper(ctx);
  if (!target) return ctx.reply('Reply to an image or short video with `.sticker`.');
  try {
    const { downloadMediaMessage } = await loadBaileys();
    const buffer = await downloadMediaMessage(target, 'buffer', {});
    await ctx.sock.sendMessage(ctx.chatId, { sticker: buffer }, { quoted: ctx.msg });
  } catch (err) {
    await ctx.reply(`⚠️ Failed to create sticker (for video stickers install ffmpeg on host): ${err?.message || err}`);
  }
}

async function take(ctx) {
  const target = ctx.quoted?.message?.stickerMessage ? { message: ctx.quoted.message } : null;
  if (!target) return ctx.reply('Reply to a sticker with `.take Pack | Author`.');
  const { downloadMediaMessage } = await loadBaileys();
  const buffer = await downloadMediaMessage(target, 'buffer', {});
  await ctx.sock.sendMessage(ctx.chatId, { sticker: buffer }, { quoted: ctx.msg });
}

async function srename(ctx) {
  return take(ctx);
}

async function shedu(ctx) {
  const delaySec = Math.min(Math.max(parseInt(ctx.args[0], 10) || 0, 1), 3600);
  const text = ctx.args.slice(1).join(' ');
  if (!delaySec || !text) {
    return ctx.reply(`Usage: ${ctx.settings.prefix}shedu <seconds 1-3600> <message>`);
  }
  await ctx.reply(`⏰ Reminder scheduled for ${delaySec}s.`);
  setTimeout(() => {
    ctx.sock.sendMessage(ctx.chatId, { text: `⏰ *Reminder:*\n${text}` }).catch(() => {});
  }, delaySec * 1000);
}

async function save(ctx) {
  const target = getMediaWrapper(ctx);
  if (!target) return ctx.reply('Reply to a status/media message to save it.');
  const { downloadMediaMessage } = await loadBaileys();
  const buffer = await downloadMediaMessage(target, 'buffer', {});
  const m = target.message;
  if (m.imageMessage) {
    return ctx.sock.sendMessage(ctx.chatId, { image: buffer, caption: m.imageMessage.caption || 'Saved ✅' }, { quoted: ctx.msg });
  }
  if (m.videoMessage) {
    return ctx.sock.sendMessage(ctx.chatId, { video: buffer, caption: m.videoMessage.caption || 'Saved ✅' }, { quoted: ctx.msg });
  }
  if (m.audioMessage) {
    return ctx.sock.sendMessage(ctx.chatId, { audio: buffer, mimetype: m.audioMessage.mimetype || 'audio/mpeg' }, { quoted: ctx.msg });
  }
  return ctx.sock.sendMessage(ctx.chatId, { document: buffer, fileName: 'saved-file', mimetype: 'application/octet-stream' }, { quoted: ctx.msg });
}

async function vv(ctx) {
  const q = ctx.quoted?.message;
  const viewOnce = q?.viewOnceMessageV2?.message || q?.viewOnceMessage?.message || null;
  if (!viewOnce) {
    return ctx.reply('Reply to a view-once image/video message.');
  }
  const { downloadMediaMessage } = await loadBaileys();
  const buffer = await downloadMediaMessage({ message: viewOnce }, 'buffer', {});
  if (viewOnce.imageMessage) {
    return ctx.sock.sendMessage(ctx.chatId, { image: buffer, caption: viewOnce.imageMessage.caption || '' }, { quoted: ctx.msg });
  }
  if (viewOnce.videoMessage) {
    return ctx.sock.sendMessage(ctx.chatId, { video: buffer, caption: viewOnce.videoMessage.caption || '' }, { quoted: ctx.msg });
  }
  await ctx.reply('Unsupported view-once media type.');
}

async function tourl(ctx) {
  if (!API_KEYS.uploadUrl) {
    return ctx.reply('⚙️ Set `UPLOAD_API_URL` in `.env` to enable file-to-URL uploads.');
  }
  const target = getMediaWrapper(ctx);
  if (!target) return ctx.reply('Reply to an image/file to upload.');
  await ctx.reply('📤 Upload endpoint configured. Connect your multipart handler for `UPLOAD_API_URL` to enable direct links.');
}

async function getpp(ctx) {
  const target = getTargetJid(ctx.msg, ctx.args) || ctx.sender;
  try {
    const url = await ctx.sock.profilePictureUrl(target, 'image');
    await ctx.sock.sendMessage(ctx.chatId, { image: { url }, caption: `🖼️ Profile picture of @${jidToNumber(target)}`, mentions: [target] }, { quoted: ctx.msg });
  } catch {
    await ctx.reply('⚠️ Profile picture is hidden or unavailable.');
  }
}

async function fulldp(ctx) {
  return getpp(ctx);
}

async function rmbg(ctx) {
  if (!API_KEYS.removeBg) {
    return ctx.reply('⚙️ Set `REMOVEBG_API_KEY` in `.env` (from remove.bg) to use background removal.');
  }
  const target = ctx.quoted?.message?.imageMessage ? { message: ctx.quoted.message } : ctx.msg?.message?.imageMessage ? ctx.msg : null;
  if (!target) return ctx.reply('Reply to an image with `.rmbg`.');
  const { downloadMediaMessage } = await loadBaileys();
  const buffer = await downloadMediaMessage(target, 'buffer', {});
  const res = await axios.post(
    'https://api.remove.bg/v1.0/removebg',
    { image_file_b64: buffer.toString('base64'), size: 'auto' },
    {
      headers: { 'X-Api-Key': API_KEYS.removeBg },
      responseType: 'arraybuffer',
      timeout: 20000,
    }
  );
  await ctx.sock.sendMessage(ctx.chatId, { image: Buffer.from(res.data), caption: '✨ Background removed!' }, { quoted: ctx.msg });
}

async function ssweb(ctx) {
  if (!ctx.args[0]) return ctx.reply(`Usage: ${ctx.settings.prefix}ssweb https://example.com`);
  await assertSafeUrl(ctx.args[0]);
  if (!API_KEYS.screenshotUrl) {
    return ctx.reply('⚙️ Set `SCREENSHOT_API_URL` in `.env` (template containing `{url}`) to enable website screenshots.');
  }
  const url = API_KEYS.screenshotUrl.replace('{url}', encodeURIComponent(ctx.args[0]));
  await ctx.sock.sendMessage(ctx.chatId, { image: { url }, caption: `📸 Screenshot: ${ctx.args[0]}` }, { quoted: ctx.msg });
}

async function imggen(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}imggen a glowing lemon neon logo`);
  if (!API_KEYS.openai) {
    return ctx.reply('⚙️ Set `OPENAI_API_KEY` in `.env` to enable image generation.');
  }
  const res = await axios.post(
    'https://api.openai.com/v1/images/generations',
    { prompt: ctx.rawArgs, n: 1, size: '1024x1024' },
    { headers: { Authorization: `Bearer ${API_KEYS.openai}` }, timeout: 30000 }
  );
  const imgUrl = res.data?.data?.[0]?.url;
  if (!imgUrl) return ctx.reply('⚠️ No image returned.');
  await ctx.sock.sendMessage(ctx.chatId, { image: { url: imgUrl }, caption: `🎨 *Prompt:* ${ctx.rawArgs}` }, { quoted: ctx.msg });
}

async function logo(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}logo LEMON BOT`);
  ctx.rawArgs = `Clean modern minimalist vector logo with text "${ctx.rawArgs}", vibrant lemon yellow theme, dark background`;
  return imggen(ctx);
}

async function winfo(ctx) {
  const target = getTargetJid(ctx.msg, ctx.args) || ctx.sender;
  const num = jidToNumber(target);
  const [exists] = await ctx.sock.onWhatsApp(num).catch(() => []);
  await ctx.reply([
    `📱 *WhatsApp Info*`,
    `• Number: \`${num}\``,
    `• On WhatsApp: ${exists?.exists ? 'Yes ✅' : 'Unknown/No'}`,
    `• JID: \`${exists?.jid || target}\``,
  ].join('\n'));
}

async function wpcheck(ctx) {
  const num = (ctx.args[0] || '').replace(/\D/g, '');
  if (!num) return ctx.reply(`Usage: ${ctx.settings.prefix}wpcheck 947XXXXXXXX`);
  const [exists] = await ctx.sock.onWhatsApp(num).catch(() => []);
  await ctx.reply(exists?.exists ? `✅ *${num}* is registered on WhatsApp.` : `❌ *${num}* was not found on WhatsApp.`);
}

async function ffstalk(ctx) {
  const uid = ctx.args[0];
  if (!uid) return ctx.reply(`Usage: ${ctx.settings.prefix}ffstalk <UID>`);
  await ctx.reply(`🎮 Free Fire UID \`${uid}\` lookup requires a third-party game stats API key configured in \`.env\`.`);
}

module.exports = {
  sticker,
  take,
  srename,
  shedu,
  save,
  vv,
  tourl,
  getpp,
  fulldp,
  rmbg,
  ssweb,
  imggen,
  logo,
  winfo,
  wpcheck,
  ffstalk,
};
