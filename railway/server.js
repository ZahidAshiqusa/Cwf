'use strict';

require('dotenv').config();

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pino = require('pino');
const QRCode = require('qrcode');
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState: loadMultiFileAuthState,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');

const PORT = Number(process.env.PORT || 8080);
const API_SECRET = (process.env.WHATSAPP_API_SECRET || '').trim();
const AUTH_DIR = path.resolve(process.env.WHATSAPP_AUTH_DIR || path.join(__dirname, 'auth_info'));
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || '').trim();

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

let sock = null;
let isConnected = false;
let latestQrDataUrl = null;
let latestQrText = null;
let lastDisconnectReason = null;
let reconnectTimer = null;

function normalizePakistanPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0092')) return `92${digits.slice(4)}`;
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('03')) return `92${digits.slice(1)}`;
  if (digits.startsWith('3') && digits.length === 10) return `92${digits}`;
  return digits;
}

function formatPKR(amount) {
  const value = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
  return `₨ ${value.toLocaleString('en-PK')}`;
}

function safeSecretEqual(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAuth(req, res, next) {
  if (!API_SECRET) {
    return res.status(503).json({
      ok: false,
      error: 'WHATSAPP_API_SECRET is not configured on the Railway service.',
    });
  }

  const headerSecret = String(req.headers['x-api-secret'] || '').trim();
  const authHeader = String(req.headers.authorization || '').trim();
  const bearerSecret = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const candidate = headerSecret || bearerSecret;

  if (!safeSecretEqual(candidate, API_SECRET)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized.' });
  }
  return next();
}

// Lightweight per-IP rate limiter for outbound message endpoints
const rateBuckets = new Map();
function rateLimit(maxPerMinute = 30) {
  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const bucket = rateBuckets.get(key) || { count: 0, resetAt: now + 60_000 };
    if (now > bucket.resetAt) {
      bucket.count = 0;
      bucket.resetAt = now + 60_000;
    }
    bucket.count += 1;
    rateBuckets.set(key, bucket);
    if (bucket.count > maxPerMinute) {
      return res.status(429).json({ ok: false, error: 'Rate limit exceeded. Try again shortly.' });
    }
    return next();
  };
}

async function sendTextMessage(rawPhone, message) {
  const normalizedPhone = normalizePakistanPhone(rawPhone);
  if (!/^923\d{9}$/.test(normalizedPhone)) {
    const err = new Error('Invalid Pakistani phone number (expected 03XX or 923XX).');
    err.statusCode = 400;
    throw err;
  }
  const cleanMessage = String(message || '').trim().slice(0, 4096);
  if (!cleanMessage) {
    const err = new Error('Message content cannot be empty.');
    err.statusCode = 400;
    throw err;
  }
  if (!sock || !isConnected) {
    const err = new Error('WhatsApp session is not connected yet. Scan QR via /qr.');
    err.statusCode = 503;
    throw err;
  }

  const jid = `${normalizedPhone}@s.whatsapp.net`;
  const result = await sock.sendMessage(jid, { text: cleanMessage });
  return {
    id: result?.key?.id || null,
    to: normalizedPhone,
  };
}

async function startWhatsAppSocket() {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  const { state, saveCreds } = await loadMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: ['SBOutfit Hasilpur', 'Chrome', '1.0.0'],
    markOnlineOnConnect: false,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      latestQrText = qr;
      try {
        latestQrDataUrl = await QRCode.toDataURL(qr, { width: 320, margin: 2 });
      } catch (err) {
        logger.error({ err }, 'Failed to render QR data URL');
      }
      logger.info('New WhatsApp QR generated. Fetch /qr with WHATSAPP_API_SECRET to pair.');
    }

    if (connection === 'open') {
      isConnected = true;
      latestQrDataUrl = null;
      latestQrText = null;
      lastDisconnectReason = null;
      logger.info('WhatsApp Web session connected.');
    }

    if (connection === 'close') {
      isConnected = false;
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      lastDisconnectReason = statusCode || 'closed';
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      logger.warn({ statusCode, shouldReconnect }, 'WhatsApp session closed');

      if (shouldReconnect) {
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          void startWhatsAppSocket().catch((err) => logger.error({ err }, 'Reconnect failed'));
        }, 4000);
      }
    }
  });
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: ALLOWED_ORIGIN || false,
    methods: ['GET', 'POST'],
  })
);
app.use(express.json({ limit: '64kb' }));

// Public minimal health endpoint for Railway checks
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    connected: isConnected,
    hasPendingQr: Boolean(latestQrText),
  });
});

// Protected status endpoint
app.get('/status', requireAuth, (_req, res) => {
  res.json({
    ok: true,
    connected: isConnected,
    hasPendingQr: Boolean(latestQrText),
    lastDisconnectReason,
  });
});

// Protected pairing QR endpoint (JSON only for security)
app.get('/qr', requireAuth, (_req, res) => {
  if (isConnected) {
    return res.json({ ok: true, connected: true, qrDataUrl: null });
  }
  if (!latestQrDataUrl) {
    return res.status(202).json({
      ok: true,
      connected: false,
      qrDataUrl: null,
      message: 'QR is being generated. Retry in a few seconds.',
    });
  }
  return res.json({
    ok: true,
    connected: false,
    qrDataUrl: latestQrDataUrl,
  });
});

// Protected generic WhatsApp text message relay
app.post('/send-message', requireAuth, rateLimit(40), async (req, res) => {
  try {
    const { phone, message } = req.body || {};
    const sent = await sendTextMessage(phone, message);
    return res.json({ ok: true, ...sent });
  } catch (err) {
    const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
    return res.status(status).json({
      ok: false,
      error: status < 500 ? err.message : 'Failed to deliver WhatsApp message.',
    });
  }
});

// Protected WhatsApp OTP relay endpoint
app.post('/send-otp', requireAuth, rateLimit(20), async (req, res) => {
  try {
    const { phone, code, expiresMinutes = 5 } = req.body || {};
    const cleanCode = String(code || '').replace(/\D/g, '').slice(0, 8);
    if (cleanCode.length < 4) {
      return res.status(400).json({ ok: false, error: 'Invalid OTP code.' });
    }
    const mins = Math.max(1, Math.min(30, Number(expiresMinutes) || 5));
    const message = [
      '*SBOutfit Hasilpur — Verification Code*',
      '',
      `Your WhatsApp OTP is: *${cleanCode}*`,
      `Valid for ${mins} minutes. Do not share this code with anyone.`,
    ].join('\n');

    const sent = await sendTextMessage(phone, message);
    return res.json({ ok: true, ...sent });
  } catch (err) {
    const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
    return res.status(status).json({
      ok: false,
      error: status < 500 ? err.message : 'Failed to deliver WhatsApp OTP.',
    });
  }
});

// Protected order confirmation receipt relay endpoint
app.post('/send-order-confirmation', requireAuth, rateLimit(30), async (req, res) => {
  try {
    const {
      phone,
      orderNumber,
      customerName,
      city,
      address,
      items = [],
      subtotal,
      discount = 0,
      couponCode,
      shippingFee = 0,
      total,
      paymentMethod = 'COD',
    } = req.body || {};

    const safeItems = Array.isArray(items) ? items.slice(0, 25) : [];
    const lines = [
      `*SBOutfit Hasilpur — Order ${String(orderNumber || '').slice(0, 32)} Confirmed*`,
      '',
      `Assalam-o-Alaikum ${String(customerName || 'Customer').slice(0, 80)},`,
      `Your ${String(paymentMethod).slice(0, 20)} order has been received.`,
      '',
      '*Items:*',
      ...safeItems.map((i) => {
        const qty = Math.max(1, Number(i.quantity) || 1);
        const lineTotal = (Number(i.price) || 0) * qty;
        return `• ${String(i.name || 'Item').slice(0, 80)} (${String(i.size || 'M').slice(0, 12)}) x${qty} — ${formatPKR(lineTotal)}`;
      }),
      '',
      `Subtotal: ${formatPKR(subtotal)}`,
    ];

    if (Number(discount) > 0) {
      lines.push(
        `Discount${couponCode ? ` (${String(couponCode).slice(0, 24)})` : ''}: -${formatPKR(discount)}`
      );
    }

    lines.push(
      `Delivery (${String(city || 'Hasilpur').slice(0, 40)}): ${Number(shippingFee) === 0 ? 'FREE' : formatPKR(shippingFee)}`,
      `*Grand Total: ${formatPKR(total)}*`,
      '',
      address ? `Address: ${String(address).slice(0, 200)}` : '',
      'We will share dispatch updates on WhatsApp shortly. Thank you for choosing SBOutfit Hasilpur.'
    );

    const sent = await sendTextMessage(phone, lines.filter(Boolean).join('\n'));
    return res.json({ ok: true, ...sent });
  } catch (err) {
    const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
    return res.status(status).json({
      ok: false,
      error: status < 500 ? err.message : 'Failed to deliver order confirmation.',
    });
  }
});

// Protected disconnect endpoint to reset session and force fresh QR pairing
app.post('/disconnect', requireAuth, async (_req, res) => {
  try {
    if (sock) {
      try {
        await sock.logout();
      } catch {
        // Ignore logout socket error
      }
      sock = null;
    }
    isConnected = false;
    latestQrDataUrl = null;
    latestQrText = null;
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
    void startWhatsAppSocket().catch((err) => logger.error({ err }, 'Restart failed'));
    return res.json({ ok: true, message: 'Session cleared. A fresh QR will generate shortly.' });
  } catch {
    return res.status(500).json({ ok: false, error: 'Could not reset WhatsApp session.' });
  }
});

const server = app.listen(PORT, '0.0.0.0', () => {
  logger.info({ port: PORT }, 'SBOutfit Railway WhatsApp Relay listening');
  void startWhatsAppSocket().catch((err) => {
    logger.error({ err }, 'Initial WhatsApp socket startup failed');
  });
});

function shutdown() {
  logger.info('Shutting down Railway WhatsApp Relay...');
  if (reconnectTimer) clearTimeout(reconnectTimer);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
