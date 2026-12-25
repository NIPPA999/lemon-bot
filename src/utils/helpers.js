'use strict';

const dns = require('dns').promises;
const net = require('net');
const axios = require('axios');
const { FETCH_TIMEOUT_MS, MAX_FETCH_BYTES } = require('../config');

function extractText(msg) {
  const m = msg?.message;
  if (!m) return '';
  if (m.conversation) return m.conversation;
  if (m.extendedTextMessage?.text) return m.extendedTextMessage.text;
  if (m.imageMessage?.caption) return m.imageMessage.caption;
  if (m.videoMessage?.caption) return m.videoMessage.caption;
  if (m.documentMessage?.caption) return m.documentMessage.caption;
  if (m.buttonsResponseMessage?.selectedButtonId) return m.buttonsResponseMessage.selectedButtonId;
  if (m.listResponseMessage?.singleSelectReply?.selectedRowId) {
    return m.listResponseMessage.singleSelectReply.selectedRowId;
  }
  return '';
}

function getContextInfo(msg) {
  const m = msg?.message;
  if (!m) return null;
  return (
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.videoMessage?.contextInfo ||
    m.documentMessage?.contextInfo ||
    m.audioMessage?.contextInfo ||
    m.stickerMessage?.contextInfo ||
    null
  );
}

function getQuotedMessage(msg) {
  const ctx = getContextInfo(msg);
  if (!ctx?.quotedMessage) return null;
  return {
    message: ctx.quotedMessage,
    stanzaId: ctx.stanzaId,
    participant: ctx.participant,
  };
}

function isGroupJid(jid) {
  return typeof jid === 'string' && jid.endsWith('@g.us');
}

function normalizePhone(input) {
  return String(input || '').replace(/\D/g, '');
}

function jidToNumber(jid) {
  if (!jid) return '';
  return String(jid).split(':')[0].split('@')[0];
}

function formatUptime(totalSeconds) {
  const s = Math.floor(totalSeconds);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  parts.push(`${sec}s`);
  return parts.join(' ');
}

function isOwner(msg, senderJid, settings) {
  if (msg?.key?.fromMe) return true;
  const senderNum = jidToNumber(senderJid);
  return Boolean(settings.ownerNumber) && senderNum === settings.ownerNumber;
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80:')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

async function assertSafeUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }
  const hostname = parsed.hostname;
  if (hostname === 'localhost' || hostname.endsWith('.local')) {
    throw new Error('Local addresses are blocked.');
  }
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error('Private/internal IP addresses are blocked.');
    }
  } else {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length || records.some((r) => isPrivateIp(r.address))) {
      throw new Error('Resolved address is private or blocked.');
    }
  }
  return parsed;
}

async function safeHttpGet(rawUrl) {
  const parsed = await assertSafeUrl(rawUrl);
  const res = await axios.get(parsed.toString(), {
    timeout: FETCH_TIMEOUT_MS,
    maxContentLength: MAX_FETCH_BYTES,
    maxBodyLength: MAX_FETCH_BYTES,
    maxRedirects: 0,
    responseType: 'text',
    validateStatus: () => true,
    headers: { 'User-Agent': 'LEMON-BOT/1.0' },
  });
  return {
    status: res.status,
    contentType: String(res.headers['content-type'] || ''),
    data: typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2),
  };
}

function getTargetJid(msg, args) {
  const ctx = getContextInfo(msg);
  if (ctx?.mentionedJid?.length) return ctx.mentionedJid[0];
  if (ctx?.participant) return ctx.participant;
  const phone = normalizePhone(args[0]);
  if (phone.length >= 7) return `${phone}@s.whatsapp.net`;
  return null;
}

function truncate(text, max = 3000) {
  const str = String(text || '');
  return str.length > max ? `${str.slice(0, max)}\n... [truncated]` : str;
}

module.exports = {
  extractText,
  getContextInfo,
  getQuotedMessage,
  isGroupJid,
  normalizePhone,
  jidToNumber,
  formatUptime,
  isOwner,
  assertSafeUrl,
  safeHttpGet,
  getTargetJid,
  truncate,
};
