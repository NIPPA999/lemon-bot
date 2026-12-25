'use strict';

const axios = require('axios');

const ALLOWED_SFW = new Set(['neko', 'waifu', 'fox_girl', 'hug', 'kiss', 'pat']);

async function animeimg(ctx) {
  const category = (ctx.args[0] || 'waifu').toLowerCase();
  if (!ALLOWED_SFW.has(category)) {
    return ctx.reply(
      `🫧 *SFW Anime Categories:* ${Array.from(ALLOWED_SFW).join(', ')}\n` +
      `Usage: \`${ctx.settings.prefix}animeimg neko\``
    );
  }

  let imgUrl = '';
  if (category === 'fox_girl') {
    const res = await axios.get('https://nekos.best/api/v2/kitsune', { timeout: 12000 });
    imgUrl = res.data?.results?.[0]?.url || '';
  } else {
    const res = await axios.get(`https://api.waifu.pics/sfw/${category}`, { timeout: 12000 });
    imgUrl = res.data?.url || '';
  }

  if (!imgUrl) return ctx.reply('⚠️ Could not fetch anime image right now.');
  await ctx.sock.sendMessage(
    ctx.chatId,
    { image: { url: imgUrl }, caption: `🫧 *${category}* | ${ctx.settings.botName}` },
    { quoted: ctx.msg }
  );
}

async function animemvdl(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}animemvdl <anime clip query>`);
  await ctx.reply('🎬 Connect `CUSTOM_DOWNLOAD_API_URL` in `.env` to enable anime AMV clip downloads.');
}

module.exports = {
  animeimg,
  animemvdl,
};
