'use strict';

const CATEGORIES = [
  {
    key: 'system',
    header: '🛠️ 𝓢𝓨𝓢𝓣𝓔𝓜',
    items: [
      'alive', 'ping', 'menu', 'allmenu', 'list', 'setting', 'owner',
      'pair', 'helpcenter', 'support', 'jid', 'cinfo', 'resetsetting',
    ],
  },
  {
    key: 'group',
    header: '👥 𝓖𝓡𝓞𝓤𝓟',
    items: [
      'add', 'kick', 'promote', 'demote', 'group open', 'group close',
      'groupinfo', 'grouplist', 'groupsetting', 'setgname', 'setgdesc',
      'setgpp', 'tagall', 'hidetag', 'groupcast', 'gstatus', 'ghosts',
      'fakechat', 'galaxy', 'leave',
    ],
  },
  {
    key: 'media',
    header: '🖼️ 𝓜𝓔𝓓𝓘𝓐',
    items: [
      'sticker', 'take', 'srename', 'shedu', 'save', 'vv', 'tourl',
      'getpp', 'fulldp', 'rmbg', 'ssweb', 'imggen', 'logo', 'winfo',
      'ffstalk', 'wpcheck',
    ],
  },
  {
    key: 'download',
    header: '📥 𝓓𝓞𝓦𝓝𝓛𝓞𝓐𝓓',
    items: [
      'song', 'play', 'video', 'mp4', 'tiktok', 'instagram', 'facebook',
      'telegram', 'mediafire', 'gdrive', 'apk', 'github', 'csend',
      'mangadl', 'wattpad',
    ],
  },
  {
    key: 'anime',
    header: '🫧 𝓐𝓝𝓘𝓜𝓔',
    items: [
      'animemvdl', 'animeimg neko', 'animeimg waifu', 'animeimg fox_girl',
      'animeimg hug', 'animeimg kiss', 'animeimg pat',
    ],
  },
  {
    key: 'info',
    header: '🌐 𝓘𝓝𝓕𝓞',
    items: [
      'nasa', 'nasaimg', 'lyrics', 'enlyrics', 'pastpapers', 'npm',
      'googlesearch', 'ytsum', 'phish', 'aidetect',
    ],
  },
  {
    key: 'fun',
    header: '🎯 𝓕𝓤𝓝 & 𝓐𝓘',
    items: [
      'gpt3', 'gpt4', 'thenuxai', 'turboseek', 'aigirl', 'aimusic',
      'aividgen', 'vid2', 'prompt', 'tr', 'arcade', 'walkatha',
      'htmlpreview', 'curl', 'get', 'fetch',
    ],
  },
  {
    key: 'movie',
    header: '🎥 𝓜𝓞𝓥𝓘𝓔 & 𝓢𝓔𝓡𝓘𝓔𝓢',
    items: ['movie', 'tvseries', 'seriez'],
  },
  {
    key: 'extras',
    header: '💎 𝓔𝓧𝓣𝓡𝓐𝓢',
    items: ['creact', 'mreact'],
  },
];

function renderCategory(cat, prefix) {
  const lines = [`╭───❀ ${cat.header} ❀───╮`];
  for (const item of cat.items) {
    lines.push(`│ ✦ ${prefix}${item}`);
  }
  lines.push(`╰──── ${cat.items.length} cmds ────╯`);
  return lines.join('\n');
}

function buildFullMenu(settings) {
  const p = settings.prefix;
  const total = CATEGORIES.reduce((acc, c) => acc + c.items.length, 0);
  const blocks = CATEGORIES.map((c) => renderCategory(c, p)).join('\n\n');
  return [
    `🍋 *${settings.botName}* (${total} commands)`,
    `Prefix: *${p}* | Mode: *${settings.mode}*`,
    '',
    blocks,
    '',
    '─────────────── 🌸',
    `🌐 *${settings.botName} Mini Bot* 💛`,
    `> ${settings.website}`,
  ].join('\n');
}

function buildShortMenu(settings) {
  const p = settings.prefix;
  const lines = [
    `╭───❀ 🍋 ${settings.botName} ❀───╮`,
    `│ ✦ Owner: ${settings.ownerName}`,
    `│ ✦ Prefix: ${p}`,
    `│ ✦ Mode: ${settings.mode}`,
    `│ ✦ Full list: ${p}allmenu`,
    `╰────────────────────────╯`,
    '',
    '📂 *Categories:*',
  ];
  for (const cat of CATEGORIES) {
    lines.push(`• ${cat.header} (${cat.items.length}) → *${p}menu ${cat.key}*`);
  }
  lines.push('');
  lines.push('─────────────── 🌸');
  lines.push(`🌐 *${settings.botName} Mini Bot* 💛`);
  lines.push(`> ${settings.website}`);
  return lines.join('\n');
}

function buildCategoryMenu(categoryKey, settings) {
  const cat = CATEGORIES.find((c) => c.key === categoryKey.toLowerCase());
  if (!cat) return null;
  return [
    renderCategory(cat, settings.prefix),
    '',
    `> ${settings.footer}`,
  ].join('\n');
}

module.exports = {
  CATEGORIES,
  buildFullMenu,
  buildShortMenu,
  buildCategoryMenu,
};
