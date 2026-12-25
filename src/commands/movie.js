'use strict';

const axios = require('axios');
const { API_KEYS } = require('../config');

async function lookupOmdb(ctx, type) {
  if (!ctx.rawArgs) {
    return ctx.reply(`Usage: ${ctx.settings.prefix}${ctx.command} <title>`);
  }
  if (!API_KEYS.omdb) {
    return ctx.reply(
      `🎥 Set \`OMDB_API_KEY\` in \`.env\` (free key at https://www.omdbapi.com) to search legal ${type} info & ratings.`
    );
  }
  const params = { apikey: API_KEYS.omdb, t: ctx.rawArgs };
  if (type === 'movie' || type === 'series') params.type = type;

  const res = await axios.get('https://www.omdbapi.com/', { params, timeout: 12000 });
  const d = res.data;
  if (d?.Response !== 'True') {
    return ctx.reply(`❌ No ${type} found for *${ctx.rawArgs}*.`);
  }

  const caption = [
    `🎬 *${d.Title}* (${d.Year})`,
    `⭐ IMDb: ${d.imdbRating}/10 | ⏱️ ${d.Runtime}`,
    `🎭 Genre: ${d.Genre}`,
    `🎬 Director: ${d.Director}`,
    `👥 Cast: ${d.Actors}`,
    '',
    d.Plot,
  ].join('\n');

  if (d.Poster && d.Poster !== 'N/A') {
    return ctx.sock.sendMessage(ctx.chatId, { image: { url: d.Poster }, caption }, { quoted: ctx.msg });
  }
  await ctx.reply(caption);
}

module.exports = {
  movie: (ctx) => lookupOmdb(ctx, 'movie'),
  tvseries: (ctx) => lookupOmdb(ctx, 'series'),
  seriez: (ctx) => lookupOmdb(ctx, 'series'),
};
