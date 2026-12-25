'use strict';

async function mreact(ctx) {
  const emoji = ctx.args[0] || '🍋';
  if (!ctx.quoted?.stanzaId) {
    return ctx.reply(`Reply to a message with \`${ctx.settings.prefix}mreact 🍋\``);
  }
  await ctx.sock.sendMessage(ctx.chatId, {
    react: {
      text: emoji,
      key: {
        remoteJid: ctx.chatId,
        id: ctx.quoted.stanzaId,
        participant: ctx.quoted.participant,
      },
    },
  });
}

async function creact(ctx) {
  const emoji = ctx.args[0] || '💛';
  await ctx.react(emoji);
  await ctx.reply(`Channel/chat reaction sent: ${emoji}`);
}

module.exports = {
  creact,
  mreact,
};
