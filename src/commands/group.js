'use strict';

const { loadBaileys } = require('../utils/baileys');
const { getTargetJid, jidToNumber } = require('../utils/helpers');

async function getGroupAdminState(ctx) {
  if (!ctx.isGroup) {
    await ctx.reply('👥 This command works only inside a group.');
    return null;
  }
  const meta = await ctx.sock.groupMetadata(ctx.chatId);
  const botId = jidToNumber(ctx.sock.user?.id);
  const senderId = jidToNumber(ctx.sender);
  const admins = meta.participants.filter((p) => p.admin === 'admin' || p.admin === 'superadmin');
  const isBotAdmin = admins.some((p) => jidToNumber(p.id) === botId);
  const isSenderAdmin = ctx.ownerCheck() || admins.some((p) => jidToNumber(p.id) === senderId);
  return { meta, isBotAdmin, isSenderAdmin };
}

async function add(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  const target = getTargetJid(ctx.msg, ctx.args);
  if (!target) return ctx.reply(`Usage: ${ctx.settings.prefix}add 947XXXXXXXX`);
  await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'add');
  await ctx.reply(`✅ Added @${jidToNumber(target)}`, { mentions: [target] }).catch(() =>
    ctx.sock.sendMessage(ctx.chatId, { text: `✅ Requested add for @${jidToNumber(target)}`, mentions: [target] })
  );
}

async function kick(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  const target = getTargetJid(ctx.msg, ctx.args);
  if (!target) return ctx.reply(`Tag/reply a user or provide a number.`);
  await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'remove');
  await ctx.sock.sendMessage(ctx.chatId, { text: `🚪 Removed @${jidToNumber(target)}`, mentions: [target] });
}

async function promote(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  const target = getTargetJid(ctx.msg, ctx.args);
  if (!target) return ctx.reply('Tag or reply to a member to promote.');
  await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'promote');
  await ctx.sock.sendMessage(ctx.chatId, { text: `⭐ Promoted @${jidToNumber(target)}`, mentions: [target] });
}

async function demote(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  const target = getTargetJid(ctx.msg, ctx.args);
  if (!target) return ctx.reply('Tag or reply to a member to demote.');
  await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'demote');
  await ctx.sock.sendMessage(ctx.chatId, { text: `⬇️ Demoted @${jidToNumber(target)}`, mentions: [target] });
}

async function group(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  const sub = (ctx.args[0] || '').toLowerCase();
  if (sub === 'open') {
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'not_announcement');
    return ctx.reply('🔓 Group opened — all members can message.');
  }
  if (sub === 'close') {
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'announcement');
    return ctx.reply('🔒 Group closed — only admins can message.');
  }
  return ctx.reply(`Usage: ${ctx.settings.prefix}group open | close`);
}

async function groupinfo(ctx) {
  if (!ctx.isGroup) return ctx.reply('👥 This command works only inside a group.');
  const meta = await ctx.sock.groupMetadata(ctx.chatId);
  const admins = meta.participants.filter((p) => p.admin).length;
  await ctx.reply([
    `👥 *${meta.subject}*`,
    `• ID: \`${meta.id}\``,
    `• Members: ${meta.participants.length}`,
    `• Admins: ${admins}`,
    `• Locked info: ${meta.restrict ? 'Yes' : 'No'}`,
    `• Announce only: ${meta.announce ? 'Yes' : 'No'}`,
    meta.desc ? `\n📝 *Description:*\n${meta.desc}` : '',
  ].filter(Boolean).join('\n'));
}

async function grouplist(ctx) {
  const groups = await ctx.sock.groupFetchAllParticipating();
  const list = Object.values(groups);
  if (!list.length) return ctx.reply('No participating groups found.');
  const lines = list.map((g, i) => `${i + 1}. *${g.subject}* (${g.participants.length} members)\n   \`${g.id}\``);
  await ctx.reply(`📋 *Groups (${list.length})*\n\n${lines.join('\n')}`);
}

async function groupsetting(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  const opt = (ctx.args[0] || '').toLowerCase();
  if (opt === 'lock') {
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'locked');
    return ctx.reply('🔒 Group settings locked to admins.');
  }
  if (opt === 'unlock') {
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'unlocked');
    return ctx.reply('🔓 Group settings unlocked.');
  }
  await ctx.reply(`Usage: ${ctx.settings.prefix}groupsetting lock | unlock`);
}

async function setgname(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}setgname New Name`);
  await ctx.sock.groupUpdateSubject(ctx.chatId, ctx.rawArgs);
  await ctx.reply(`✅ Group name updated to *${ctx.rawArgs}*.`);
}

async function setgdesc(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}setgdesc New Description`);
  await ctx.sock.groupUpdateDescription(ctx.chatId, ctx.rawArgs);
  await ctx.reply('✅ Group description updated.');
}

async function setgpp(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  if (!st.isBotAdmin) return ctx.reply('⚠️ Make me an admin first.');
  const targetMsg = ctx.quoted?.message?.imageMessage
    ? { message: ctx.quoted.message }
    : ctx.msg?.message?.imageMessage
      ? ctx.msg
      : null;
  if (!targetMsg) return ctx.reply('Reply to or send an image with this command.');
  const { downloadMediaMessage } = await loadBaileys();
  const buffer = await downloadMediaMessage(targetMsg, 'buffer', {});
  await ctx.sock.updateProfilePicture(ctx.chatId, buffer);
  await ctx.reply('✅ Group profile picture updated.');
}

async function tagall(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  const members = st.meta.participants.map((p) => p.id);
  const msgText = ctx.rawArgs || '📢 Attention everyone!';
  const mentionsText = members.map((m) => `@${jidToNumber(m)}`).join(' ');
  await ctx.sock.sendMessage(ctx.chatId, {
    text: `${msgText}\n\n${mentionsText}`,
    mentions: members,
  });
}

async function hidetag(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!st.isSenderAdmin) return ctx.reply('🔒 Admin only command.');
  const members = st.meta.participants.map((p) => p.id);
  const msgText = ctx.rawArgs || '📢 Hello!';
  await ctx.sock.sendMessage(ctx.chatId, { text: msgText, mentions: members });
}

async function groupcast(ctx) {
  if (!ctx.ownerCheck()) return ctx.reply('🔒 Owner only command.');
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}groupcast Your message`);
  const groups = Object.keys(await ctx.sock.groupFetchAllParticipating());
  let sent = 0;
  for (const gid of groups) {
    try {
      await ctx.sock.sendMessage(gid, { text: `📢 *${ctx.settings.botName} Broadcast*\n\n${ctx.rawArgs}` });
      sent += 1;
    } catch {
      // Skip groups where bot cannot post
    }
  }
  await ctx.reply(`✅ Broadcast sent to ${sent}/${groups.length} groups.`);
}

async function gstatus(ctx) {
  if (!ctx.isGroup) return ctx.reply('👥 This command works only inside a group.');
  const meta = await ctx.sock.groupMetadata(ctx.chatId);
  await ctx.reply(
    `📊 *Group Status*\n• Name: ${meta.subject}\n• Members: ${meta.participants.length}\n• Messaging: ${meta.announce ? 'Admins only' : 'Everyone'}\n• Settings edit: ${meta.restrict ? 'Admins only' : 'Everyone'}`
  );
}

async function ghosts(ctx) {
  if (!ctx.isGroup) return ctx.reply('👥 This command works only inside a group.');
  await ctx.reply('👻 Ghost detection requires tracking message history over time. Enable activity logging to track inactive members cleanly.');
}

async function fakechat(ctx) {
  if (!ctx.rawArgs.includes('|')) {
    return ctx.reply(`Usage: ${ctx.settings.prefix}fakechat Label | Message`);
  }
  const [label, ...rest] = ctx.rawArgs.split('|');
  await ctx.reply(`💬 *[Demo Parody]*\n*${label.trim()}:* ${rest.join('|').trim()}`);
}

async function galaxy(ctx) {
  const frames = [
    '🌌 ✦ * ˚ 　 . 　　. 　　　 * 　　 ✦',
    `🍋 ⋆˚✿ *${ctx.settings.botName}* ✿˚⋆ 🍋`,
    '🪐 　. 　 ✦ 　　 * 　　 ˚ 　 . 　✨',
  ];
  await ctx.reply(frames.join('\n'));
}

async function leave(ctx) {
  const st = await getGroupAdminState(ctx);
  if (!st) return;
  if (!ctx.ownerCheck()) return ctx.reply('🔒 Only the bot owner can tell me to leave.');
  await ctx.reply(`👋 Goodbye! Leaving *${st.meta.subject}*.`);
  await ctx.sock.groupLeave(ctx.chatId);
}

module.exports = {
  add,
  kick,
  promote,
  demote,
  group,
  groupinfo,
  grouplist,
  groupsetting,
  setgname,
  setgdesc,
  setgpp,
  tagall,
  hidetag,
  groupcast,
  gstatus,
  ghosts,
  fakechat,
  galaxy,
  leave,
};
