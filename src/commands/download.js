'use strict';

const axios = require('axios');
const { API_KEYS } = require('../config');

async function github(ctx) {
  const query = ctx.rawArgs.trim();
  if (!query) return ctx.reply(`Usage: ${ctx.settings.prefix}github owner/repo`);

  if (/^[\w.-]+\/[\w.-]+$/.test(query)) {
    const res = await axios.get(`https://api.github.com/repos/${query}`, {
      timeout: 12000,
      headers: { 'User-Agent': 'LEMON-BOT/1.0' },
      validateStatus: () => true,
    });
    if (res.status !== 200) return ctx.reply(`❌ GitHub repo \`${query}\` not found.`);
    const r = res.data;
    return ctx.reply([
      `🐙 *${r.full_name}*`,
      r.description ? `_${r.description}_` : '',
      '',
      `⭐ Stars: ${r.stargazers_count} | 🍴 Forks: ${r.forks_count}`,
      `🐛 Open Issues: ${r.open_issues_count}`,
      `💻 Language: ${r.language || 'N/A'}`,
      `📄 License: ${r.license?.spdx_id || 'None'}`,
      `🔗 ${r.html_url}`,
    ].filter(Boolean).join('\n'));
  }

  const search = await axios.get(
    `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`,
    { timeout: 12000, headers: { 'User-Agent': 'LEMON-BOT/1.0' } }
  );
  const items = search.data?.items || [];
  if (!items.length) return ctx.reply('❌ No repositories found.');
  const text = items
    .map((r, i) => `${i + 1}. *${r.full_name}* (⭐ ${r.stargazers_count})\n   ${r.html_url}`)
    .join('\n\n');
  await ctx.reply(`🐙 *GitHub Search: ${query}*\n\n${text}`);
}

function makeDownloadStub(label, example) {
  return async function downloadHandler(ctx) {
    if (!ctx.rawArgs) {
      return ctx.reply(`Usage: ${ctx.settings.prefix}${ctx.command} ${example}`);
    }
    if (!API_KEYS.customDownloadUrl) {
      return ctx.reply(
        `📥 *${label}*\n` +
        `Configure \`CUSTOM_DOWNLOAD_API_URL\` in \`.env\` (pointing to your own compliant download service/API) to enable \`${ctx.settings.prefix}${ctx.command}\`.\n` +
        `Query received: \`${ctx.rawArgs}\``
      );
    }
    try {
      const url = `${API_KEYS.customDownloadUrl}?service=${encodeURIComponent(ctx.command)}&q=${encodeURIComponent(ctx.rawArgs)}`;
      const res = await axios.get(url, { timeout: 20000 });
      const dlUrl = res.data?.url || res.data?.downloadUrl;
      if (!dlUrl) return ctx.reply('⚠️ Download API did not return a media URL.');
      await ctx.reply(`✅ *${label} Ready:*\n${dlUrl}`);
    } catch (err) {
      await ctx.reply(`⚠️ Download API error: ${err?.message || err}`);
    }
  };
}

module.exports = {
  github,
  song: makeDownloadStub('Song Downloader', '<song name or URL>'),
  play: makeDownloadStub('Play Audio', '<song name or URL>'),
  video: makeDownloadStub('Video Downloader', '<video name or URL>'),
  mp4: makeDownloadStub('MP4 Downloader', '<URL>'),
  tiktok: makeDownloadStub('TikTok Downloader', '<tiktok URL>'),
  instagram: makeDownloadStub('Instagram Downloader', '<instagram URL>'),
  facebook: makeDownloadStub('Facebook Downloader', '<facebook URL>'),
  telegram: makeDownloadStub('Telegram Downloader', '<telegram URL>'),
  mediafire: makeDownloadStub('MediaFire Downloader', '<mediafire URL>'),
  gdrive: makeDownloadStub('Google Drive Downloader', '<drive URL>'),
  apk: makeDownloadStub('APK Lookup', '<app name>'),
  csend: makeDownloadStub('Channel Send', '<file URL>'),
  mangadl: makeDownloadStub('Manga Lookup', '<title>'),
  wattpad: makeDownloadStub('Wattpad Lookup', '<story URL or title>'),
};
