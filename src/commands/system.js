'use strict';

const os = require('os');
const { formatUptime, jidToNumber } = require('../utils/helpers');
const { CATEGORIES, buildFullMenu, buildShortMenu, buildCategoryMenu } = require('../utils/menu');

async function alive(ctx) {
  const uptime = formatUptime((Date.now() - ctx.startTime) / 1000);
  const memMb = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
  await ctx.react('🍋');
  await ctx.reply([
    `🍋 *${ctx.settings.botName} is Online!*`,
    '',
    `⏱️ Uptime: ${uptime}`,
    `💾 RAM: ${memMb} MB`,
    `🖥️ Node: ${process.version}`,
    `📡 Platform: ${os.platform()} (${os.arch()})`,
    `🔧 Prefix: *${ctx.settings.prefix}* | Mode: *${ctx.settings.mode}*`,
    '',
    `Type *${ctx.settings.prefix}menu* to see commands.`,
  ].join('\n'));
}

async function ping(ctx) {
  const start = Date.now();
  const sent = await ctx.reply('🏓 Pinging...');
  const latency = Date.now() - start;
  await ctx.sock.sendMessage(
    ctx.chatId,
    { text: `🍋 *Pong!* ${latency} ms`, edit: sent.key }
  ).catch(() => ctx.reply(`🍋 *Pong!* ${latency} ms`));
}

async function menu(ctx) {
  await ctx.react('📋');
  if (ctx.args[0]) {
    const sub = buildCategoryMenu(ctx.args[0], ctx.settings);
    if (!sub) {
      const valid = CATEGORIES.map((c) => c.key).join(', ');
      return ctx.reply(`❌ Unknown category.\nAvailable: ${valid}`);
    }
    return ctx.reply(sub);
  }
  await ctx.reply(buildShortMenu(ctx.settings));
}

async function allmenu(ctx) {
  await ctx.react('🍋');
  await ctx.reply(buildFullMenu(ctx.settings));
}

async function list(ctx) {
  const lines = CATEGORIES.map(
    (c) => `• *${c.key}* (${c.items.length}): ${c.items.map((i) => ctx.settings.prefix + i).join(', ')}`
  );
  await ctx.reply(`🍋 *${ctx.settings.botName} Command List*\n\n${lines.join('\n\n')}`);
}

async function setting(ctx) {
  const { settings, args, saveSettings, ownerCheck } = ctx;
  if (!args.length) {
    return ctx.reply([
      `⚙️ *${settings.botName} Settings*`,
      `• prefix: \`${settings.prefix}\``,
      `• mode: \`${settings.mode}\``,
      `• autoRead: \`${settings.autoRead}\``,
      `• antiLink: \`${settings.antiLink}\``,
      `• welcomeEnabled: \`${settings.welcomeEnabled}\``,
      '',
      `Usage (owner only):`,
      `• ${settings.prefix}setting prefix !`,
      `• ${settings.prefix}setting mode public|self`,
      `• ${settings.prefix}setting autoread on|off`,
      `• ${settings.prefix}setting antilink on|off`,
      `• ${settings.prefix}setting welcome on|off`,
    ].join('\n'));
  }
  if (!ownerCheck()) return ctx.reply('🔒 Only the bot owner can change settings.');

  const key = args[0].toLowerCase();
  const val = args[1];
  if (!val) return ctx.reply('❌ Provide a value.');

  if (key === 'prefix') {
    settings.prefix = val.slice(0, 3);
  } else if (key === 'mode' && (val === 'public' || val === 'self')) {
    settings.mode = val;
  } else if (key === 'autoread') {
    settings.autoRead = val === 'on' || val === 'true';
  } else if (key === 'antilink') {
    settings.antiLink = val === 'on' || val === 'true';
  } else if (key === 'welcome') {
    settings.welcomeEnabled = val === 'on' || val === 'true';
  } else {
    return ctx.reply('❌ Unknown setting or invalid value.');
  }

  saveSettings(settings);
  await ctx.reply(`✅ Updated *${key}* to \`${val}\`.`);
}

async function resetsetting(ctx) {
  if (!ctx.ownerCheck()) return ctx.reply('🔒 Only the bot owner can reset settings.');
  const fresh = ctx.resetSettings();
  await ctx.reply(`♻️ Settings reset to defaults.\nPrefix: \`${fresh.prefix}\` | Mode: \`${fresh.mode}\``);
}

async function owner(ctx) {
  const num = ctx.settings.ownerNumber || 'Not configured';
  const lines = [
    `👑 *${ctx.settings.botName} Owner*`,
    `• Name: ${ctx.settings.ownerName}`,
    `• Number: ${num}`,
    `• Support: ${ctx.settings.supportLink}`,
  ];
  await ctx.reply(lines.join('\n'));
  if (ctx.settings.ownerNumber) {
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${ctx.settings.ownerName}`,
      `TEL;type=CELL;type=VOICE;waid=${ctx.settings.ownerNumber}:+${ctx.settings.ownerNumber}`,
      'END:VCARD',
    ].join('\n');
    await ctx.sock.sendMessage(ctx.chatId, {
      contacts: { displayName: ctx.settings.ownerName, contacts: [{ vcard }] },
    });
  }
}

async function pair(ctx) {
  if (!ctx.ownerCheck()) return ctx.reply('🔒 Only the bot owner can generate pairing info.');
  const phone = (ctx.args[0] || '').replace(/\D/g, '');
  if (!phone || phone.length < 8) {
    return ctx.reply(
      `📲 To pair on startup, set \`PAIR_NUMBER=947XXXXXXXX\` in your \`.env\` file and restart the bot.\n` +
      `Or run: \`${ctx.settings.prefix}pair 947XXXXXXXX\``
    );
  }
  try {
    const code = await ctx.sock.requestPairingCode(phone);
    const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
    await ctx.reply(`🔑 Pairing code for *${phone}*:\n\`${formatted}\`\n\n(Enter in WhatsApp → Linked Devices → Link with phone number)`);
  } catch (err) {
    await ctx.reply(`⚠️ Could not request pairing code right now: ${err?.message || 'already registered or unavailable.'}`);
  }
}

async function helpcenter(ctx) {
  const p = ctx.settings.prefix;
  await ctx.reply([
    `🆘 *${ctx.settings.botName} Help Center*`,
    `• ${p}menu — Short category menu`,
    `• ${p}allmenu — Full command menu`,
    `• ${p}menu <category> — Commands in one category`,
    `• ${p}setting — View/edit bot settings`,
    `• ${p}owner — Contact bot owner`,
    `• ${p}support — GitHub & documentation`,
  ].join('\n'));
}

async function support(ctx) {
  await ctx.reply([
    `💬 *${ctx.settings.botName} Support*`,
    `🌐 Repo / Guide: ${ctx.settings.supportLink}`,
    `👑 Owner: ${ctx.settings.ownerName}`,
  ].join('\n'));
}

async function jid(ctx) {
  const target = ctx.quoted?.participant || ctx.sender;
  await ctx.reply([
    `🆔 *JID Info*`,
    `• Chat JID: \`${ctx.chatId}\``,
    `• Your JID: \`${ctx.sender}\``,
    `• Target JID: \`${target}\``,
    `• Number: \`${jidToNumber(target)}\``,
  ].join('\n'));
}

async function cinfo(ctx) {
  const type = ctx.isGroup ? 'Group Chat' : 'Private Chat';
  const lines = [
    `ℹ️ *Chat Info*`,
    `• Bot: ${ctx.settings.botName}`,
    `• Type: ${type}`,
    `• Chat ID: \`${ctx.chatId}\``,
    `• Sender: \`${ctx.sender}\``,
  ];
  if (ctx.isGroup) {
    const meta = await ctx.sock.groupMetadata(ctx.chatId).catch(() => null);
    if (meta) {
      lines.push(`• Group Name: ${meta.subject}`);
      lines.push(`• Members: ${meta.participants.length}`);
    }
  }
  await ctx.reply(lines.join('\n'));
}

module.exports = {
  alive,
  ping,
  menu,
  allmenu,
  list,
  setting,
  resetsetting,
  owner,
  pair,
  helpcenter,
  support,
  jid,
  cinfo,
};
