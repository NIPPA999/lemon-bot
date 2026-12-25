'use strict';

const axios = require('axios');
const { API_KEYS } = require('../config');
const { truncate } = require('../utils/helpers');

async function fetchApod() {
  const res = await axios.get(`https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(API_KEYS.nasa)}`, {
    timeout: 12000,
  });
  return res.data;
}

async function nasa(ctx) {
  const d = await fetchApod();
  await ctx.reply([
    `🚀 *NASA APOD: ${d.title}*`,
    `📅 Date: ${d.date}`,
    '',
    truncate(d.explanation, 2200),
    '',
    d.url ? `🔗 ${d.url}` : '',
  ].filter(Boolean).join('\n'));
}

async function nasaimg(ctx) {
  const d = await fetchApod();
  if (d.media_type === 'image' && d.url) {
    return ctx.sock.sendMessage(
      ctx.chatId,
      { image: { url: d.url }, caption: `🌌 *${d.title}* (${d.date})` },
      { quoted: ctx.msg }
    );
  }
  await ctx.reply(`🚀 Today's APOD is not an image (${d.media_type}): ${d.url || ''}`);
}

async function lyrics(ctx) {
  if (!ctx.rawArgs.includes('-')) {
    return ctx.reply(`Usage: ${ctx.settings.prefix}${ctx.command} Artist - Song Title`);
  }
  const [artistPart, ...songParts] = ctx.rawArgs.split('-');
  const artist = artistPart.trim();
  const title = songParts.join('-').trim();
  const res = await axios.get(
    `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`,
    { timeout: 12000, validateStatus: () => true }
  );
  if (res.status !== 200 || !res.data?.lyrics) {
    return ctx.reply(`❌ Lyrics not found for *${artist} - ${title}*.`);
  }
  await ctx.reply(`🎵 *${artist} - ${title}*\n\n${truncate(res.data.lyrics, 3500)}`);
}

async function enlyrics(ctx) {
  return lyrics(ctx);
}

async function pastpapers(ctx) {
  await ctx.reply([
    '📚 *Sri Lanka Past Papers (Official Sources)*',
    '• Department of Examinations: https://www.doenets.lk',
    '• E-Thaksalawa (MOE): https://www.e-thaksalawa.moe.gov.lk',
    '• NIE Resources: https://nie.lk',
  ].join('\n'));
}

async function npm(ctx) {
  const pkg = ctx.rawArgs.trim();
  if (!pkg) return ctx.reply(`Usage: ${ctx.settings.prefix}npm <package-name>`);
  const res = await axios.get(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`, {
    timeout: 12000,
    validateStatus: () => true,
  });
  if (res.status !== 200) return ctx.reply(`❌ npm package \`${pkg}\` not found.`);
  const data = res.data;
  const latest = data['dist-tags']?.latest || 'unknown';
  await ctx.reply([
    `📦 *${data.name}* v${latest}`,
    data.description ? `_${data.description}_` : '',
    `📄 License: ${data.license || 'N/A'}`,
    `🔗 https://www.npmjs.com/package/${encodeURIComponent(data.name)}`,
  ].filter(Boolean).join('\n'));
}

async function googlesearch(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}googlesearch <query>`);
  if (!API_KEYS.googleCseKey || !API_KEYS.googleCseId) {
    return ctx.reply('⚙️ Set `GOOGLE_CSE_API_KEY` and `GOOGLE_CSE_ID` in `.env` to enable Google Search.');
  }
  const res = await axios.get('https://www.googleapis.com/customsearch/v1', {
    params: { key: API_KEYS.googleCseKey, cx: API_KEYS.googleCseId, q: ctx.rawArgs, num: 5 },
    timeout: 12000,
  });
  const items = res.data?.items || [];
  if (!items.length) return ctx.reply('❌ No search results found.');
  const text = items
    .map((it, i) => `${i + 1}. *${it.title}*\n   ${it.snippet || ''}\n   ${it.link}`)
    .join('\n\n');
  await ctx.reply(`🔎 *Search: ${ctx.rawArgs}*\n\n${text}`);
}

async function ytsum(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}ytsum <youtube URL>`);
  await ctx.reply('📝 Connect a transcript + AI summarization API (`OPENAI_API_KEY`) to enable YouTube summaries.');
}

async function phish(ctx) {
  const rawUrl = (ctx.args[0] || '').trim();
  if (!rawUrl) {
    return ctx.reply(`🛡️ *Defensive URL Safety Checker*\nUsage: ${ctx.settings.prefix}phish https://example.com`);
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return ctx.reply('❌ Invalid URL format. Include `http://` or `https://`.');
  }

  const warnings = [];
  if (parsed.protocol !== 'https:') warnings.push('Uses insecure HTTP (not HTTPS)');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) warnings.push('Uses raw IP address instead of a domain');
  if (parsed.hostname.includes('xn--')) warnings.push('Uses punycode/IDN domain (check for lookalike spoofing)');
  if (parsed.hostname.split('.').length >= 4) warnings.push('Has many subdomains');
  if (rawUrl.includes('@')) warnings.push('Contains `@` symbol (can obscure real destination)');
  if (/\.(zip|mov|tk|ml|ga|cf|gq)$/i.test(parsed.hostname)) warnings.push('Uses a higher-risk or frequently abused TLD');
  if (/(login|verify|account|update|secure|bank|wallet)/i.test(parsed.pathname + parsed.search)) {
    warnings.push('Contains sensitive account/login keywords in URL path');
  }

  const risk = warnings.length === 0 ? 'Low (no basic heuristic flags)' : warnings.length <= 2 ? 'Medium (review carefully)' : 'High (suspicious patterns detected)';
  await ctx.reply([
    `🛡️ *URL Safety Check (Defensive)*`,
    `• Host: \`${parsed.hostname}\``,
    `• Heuristic Risk: *${risk}*`,
    warnings.length ? `\n⚠️ *Flags:*\n${warnings.map((w) => `• ${w}`).join('\n')}` : '\n✅ No basic phishing heuristics triggered.',
    '\n_Note: Heuristic check only — never enter passwords on untrusted links._',
  ].join('\n'));
}

async function aidetect(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}aidetect <text to check>`);
  await ctx.reply('🤖 AI-text detection requires an external detector API configured in `.env`.');
}

module.exports = {
  nasa,
  nasaimg,
  lyrics,
  enlyrics,
  pastpapers,
  npm,
  googlesearch,
  ytsum,
  phish,
  aidetect,
};
