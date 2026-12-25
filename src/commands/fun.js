'use strict';

const axios = require('axios');
const { API_KEYS } = require('../config');
const { safeHttpGet, truncate } = require('../utils/helpers');

async function callAiChat(ctx, systemPrompt) {
  if (!ctx.rawArgs) {
    return ctx.reply(`Usage: ${ctx.settings.prefix}${ctx.command} <your question>`);
  }

  if (API_KEYS.openai) {
    const res = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: API_KEYS.openaiModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: ctx.rawArgs },
        ],
      },
      { headers: { Authorization: `Bearer ${API_KEYS.openai}` }, timeout: 25000 }
    );
    const answer = res.data?.choices?.[0]?.message?.content?.trim();
    return ctx.reply(answer || '⚠️ Empty response from AI.');
  }

  if (API_KEYS.customAiUrl) {
    const res = await axios.get(
      `${API_KEYS.customAiUrl}?q=${encodeURIComponent(ctx.rawArgs)}&model=${encodeURIComponent(ctx.command)}`,
      { timeout: 25000 }
    );
    const answer = res.data?.result || res.data?.answer || res.data?.text;
    return ctx.reply(answer || JSON.stringify(res.data).slice(0, 1500));
  }

  return ctx.reply(
    `🤖 Set \`OPENAI_API_KEY\` (or \`CUSTOM_AI_API_URL\`) in \`.env\` to enable \`${ctx.settings.prefix}${ctx.command}\`.`
  );
}

async function gpt3(ctx) {
  return callAiChat(ctx, `You are ${ctx.settings.botName}, a helpful WhatsApp assistant.`);
}

async function gpt4(ctx) {
  return callAiChat(ctx, `You are ${ctx.settings.botName}, a smart and concise WhatsApp assistant.`);
}

async function thenuxai(ctx) {
  return callAiChat(ctx, `You are ${ctx.settings.botName} AI assistant. Respond helpfully and clearly.`);
}

async function turboseek(ctx) {
  return callAiChat(ctx, `You are ${ctx.settings.botName}. Give structured, concise answers.`);
}

async function aigirl(ctx) {
  return callAiChat(ctx, `You are a friendly, upbeat virtual assistant inside ${ctx.settings.botName}. Keep responses wholesome and helpful.`);
}

async function prompt(ctx) {
  return callAiChat(ctx, 'Improve and expand the user idea into a vivid, detailed, safe image generation prompt.');
}

async function aimusic(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}aimusic <song idea>`);
  await ctx.reply('🎵 Connect an AI music provider API key in `.env` to generate audio tracks.');
}

async function aividgen(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}aividgen <video prompt>`);
  await ctx.reply('🎬 Connect an AI video provider API key in `.env` to generate video clips.');
}

async function vid2(ctx) {
  return aividgen(ctx);
}

async function tr(ctx) {
  const lang = (ctx.args[0] || '').toLowerCase();
  const text = ctx.args.slice(1).join(' ');
  if (!lang || !text) {
    return ctx.reply(`Usage: ${ctx.settings.prefix}tr <target-lang-code> <text>\nExample: ${ctx.settings.prefix}tr si Hello friend`);
  }
  const res = await axios.get('https://api.mymemory.translated.net/get', {
    params: { q: text, langpair: `en|${lang}` },
    timeout: 12000,
  });
  const translated = res.data?.responseData?.translatedText;
  if (!translated) return ctx.reply('⚠️ Translation failed.');
  await ctx.reply(`🌐 *Translated (${lang}):*\n${translated}`);
}

const ARCADE_TRIVIA = [
  { q: 'What planet is known as the Red Planet?', a: 'Mars' },
  { q: 'What is the capital of Sri Lanka (legislative)?', a: 'Sri Jayawardenepura Kotte' },
  { q: 'Which language runs natively in Node.js?', a: 'JavaScript' },
  { q: 'How many continents are there on Earth?', a: '7' },
];

async function arcade(ctx) {
  const sub = (ctx.args[0] || '').toLowerCase();
  if (sub === 'rps') {
    const choice = (ctx.args[1] || '').toLowerCase();
    const valid = ['rock', 'paper', 'scissors'];
    if (!valid.includes(choice)) return ctx.reply(`Usage: ${ctx.settings.prefix}arcade rps rock|paper|scissors`);
    const bot = valid[Math.floor(Math.random() * valid.length)];
    let result = 'Draw 🤝';
    if (
      (choice === 'rock' && bot === 'scissors') ||
      (choice === 'paper' && bot === 'rock') ||
      (choice === 'scissors' && bot === 'paper')
    ) {
      result = 'You win! 🎉';
    } else if (choice !== bot) {
      result = `${ctx.settings.botName} wins! 🍋`;
    }
    return ctx.reply(`✊✋✌️ You: *${choice}* | Bot: *${bot}*\nResult: *${result}*`);
  }
  if (sub === 'dice') {
    return ctx.reply(`🎲 You rolled: *${Math.floor(Math.random() * 6) + 1}*`);
  }
  if (sub === 'coin') {
    return ctx.reply(`🪙 Flip result: *${Math.random() < 0.5 ? 'Heads' : 'Tails'}*`);
  }
  if (sub === 'trivia') {
    const item = ARCADE_TRIVIA[Math.floor(Math.random() * ARCADE_TRIVIA.length)];
    return ctx.reply(`🧠 *Trivia:*\n${item.q}\n\n||Answer: ${item.a}||`);
  }
  const p = ctx.settings.prefix;
  await ctx.reply([
    `🕹️ *${ctx.settings.botName} Arcade*`,
    `• ${p}arcade rps rock|paper|scissors`,
    `• ${p}arcade dice`,
    `• ${p}arcade coin`,
    `• ${p}arcade trivia`,
  ].join('\n'));
}

async function walkatha(ctx) {
  await ctx.reply('📖 Story module ready! Add your own custom safe stories in `src/commands/fun.js`.');
}

async function htmlpreview(ctx) {
  if (!ctx.rawArgs) return ctx.reply(`Usage: ${ctx.settings.prefix}htmlpreview <h1>Hello</h1>`);
  const stripped = ctx.rawArgs.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  await ctx.reply(`📄 *HTML Text Preview:*\n${truncate(stripped, 2000) || '(no visible text)'}`);
}

async function safeFetchCommand(ctx) {
  if (!ctx.ownerCheck()) return ctx.reply('🔒 Owner only command.');
  const url = ctx.args[0];
  if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}${ctx.command} https://api.github.com`);
  const res = await safeHttpGet(url);
  await ctx.reply([
    `🌐 *GET ${url}*`,
    `• Status: ${res.status}`,
    `• Content-Type: ${res.contentType || 'unknown'}`,
    '',
    truncate(res.data, 2500),
  ].join('\n'));
}

module.exports = {
  gpt3,
  gpt4,
  thenuxai,
  turboseek,
  aigirl,
  aimusic,
  aividgen,
  vid2,
  prompt,
  tr,
  arcade,
  walkatha,
  htmlpreview,
  curl: safeFetchCommand,
  get: safeFetchCommand,
  fetch: safeFetchCommand,
};
