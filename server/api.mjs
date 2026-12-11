import express from 'express';

const app = express();
const port = Number(process.env.PORT || 4300);
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const windowMs = 15 * 60 * 1000;
const limit = 8;
const requests = new Map();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[+\d().\-\s]{7,24}$/;

app.disable('x-powered-by');
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  } else if (origin) {
    return res.status(403).json({ message: 'This website is not allowed to submit this form.' });
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/contact', async (req, res) => {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  if (!requests.has(key) && requests.size >= 10_000) {
    for (const [address, entry] of requests) {
      if (now - entry.start >= windowMs) requests.delete(address);
    }
    if (requests.size >= 10_000) {
      return res.status(503).json({ message: 'The service is temporarily busy. Please try again shortly.' });
    }
  }
  const bucket = requests.get(key);
  if (bucket && now - bucket.start < windowMs && bucket.count >= limit) {
    res.setHeader('Retry-After', String(Math.ceil((windowMs - (now - bucket.start)) / 1000)));
    return res.status(429).json({ message: 'Too many requests. Please try again later.' });
  }
  if (!bucket || now - bucket.start >= windowMs) requests.set(key, { start: now, count: 1 });
  else bucket.count += 1;

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ message: 'Please submit a valid form.' });
  }
  const { type, name, email, phone = '' } = body;
  if (!['quote', 'contact'].includes(type)) {
    return res.status(400).json({ message: 'Invalid enquiry type.' });
  }
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    return res.status(400).json({ message: 'Enter a name between 2 and 100 characters.' });
  }
  if (typeof email !== 'string' || email.length > 254 || !emailPattern.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }
  if (phone !== '' && (typeof phone !== 'string' || !phonePattern.test(phone))) {
    return res.status(400).json({ message: 'Enter a valid phone number.' });
  }

  if (type === 'contact') {
    if (typeof body.message !== 'string' || body.message.trim().length < 10 || body.message.trim().length > 3000) {
      return res.status(400).json({ message: 'Your message must be between 10 and 3,000 characters.' });
    }
  } else {
    const validProperty = ['home', 'small-business', 'commercial'].includes(body.propertyType);
    const validUsage = ['light', 'typical', 'heavy'].includes(body.usageLevel);
    const validSpend = Number.isFinite(body.monthlySpend) && body.monthlySpend >= 1000 && body.monthlySpend <= 1_000_000_000;
    if (!validProperty || !validUsage || !validSpend) {
      return res.status(400).json({ message: 'Please provide valid quote details and a monthly spend from ₦1,000 to ₦1,000,000,000.' });
    }
  }

  const webhookUrl = process.env.ENQUIRY_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(503).json({ message: 'Enquiry delivery is not configured yet. Please contact us on WhatsApp.' });
  }
  let deliveryUrl;
  try {
    deliveryUrl = new URL(webhookUrl);
  } catch {
    return res.status(503).json({ message: 'Enquiry delivery is not configured correctly. Please contact us on WhatsApp.' });
  }
  const isLocalWebhook = ['localhost', '127.0.0.1', '[::1]'].includes(deliveryUrl.hostname);
  if (deliveryUrl.protocol !== 'https:' && !(deliveryUrl.protocol === 'http:' && isLocalWebhook)) {
    return res.status(503).json({ message: 'The enquiry webhook must use HTTPS. Please contact us on WhatsApp.' });
  }

  const enquiry = type === 'contact'
    ? { type, name: name.trim(), email: email.trim(), phone: phone.trim(), message: body.message.trim() }
    : {
        type,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        monthlySpend: body.monthlySpend,
        propertyType: body.propertyType,
        usageLevel: body.usageLevel,
      };

  try {
    const delivery = await fetch(deliveryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.ENQUIRY_WEBHOOK_TOKEN
          ? { Authorization: `Bearer ${process.env.ENQUIRY_WEBHOOK_TOKEN}` }
          : {}),
      },
      body: JSON.stringify(enquiry),
      signal: AbortSignal.timeout(8000),
    });
    if (!delivery.ok) {
      console.error(`Enquiry webhook returned HTTP ${delivery.status}.`);
      return res.status(502).json({ message: 'We could not deliver your enquiry. Please try WhatsApp instead.' });
    }
  } catch {
    console.error('Enquiry webhook delivery failed.');
    return res.status(502).json({ message: 'We could not deliver your enquiry. Please try WhatsApp instead.' });
  }

  return res.status(202).json({ message: 'Thanks — your request has been received. We’ll be in touch soon.' });
});

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Form submission is too large.' });
  }
  if (error instanceof SyntaxError) {
    return res.status(400).json({ message: 'Please submit valid JSON.' });
  }
  console.error('Contact API error:', error);
  return res.status(500).json({ message: 'Unable to process the request right now.' });
});

app.listen(port, () => console.info(`Tim's Energy API listening on port ${port}`));
