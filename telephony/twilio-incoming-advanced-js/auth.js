import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import 'dotenv/config';

const TOOLS_SECRET = process.env.TOOLS_SECRET ?? '';
const ULTRAVOX_WEBHOOK_SECRET = process.env.ULTRAVOX_WEBHOOK_SECRET;
const MAX_WEBHOOK_AGE_MS = 60 * 1000;

if (TOOLS_SECRET.length < 16) throw new Error('TOOLS_SECRET must have at least 16 characters');

// Hashes have the same length, which timingSafeEqual needs.
function isEqual(a, b) {
  const sha256 = (text) => createHash('sha256').update(text).digest();
  return timingSafeEqual(sha256(a), sha256(b));
}

// Lets in only our agent's tool calls. Ultravox sends the secret that ultravox-config.js gives it.
export function requireToolsSecret(req, res, next) {
  if (!isEqual(req.get('Authorization') ?? '', `Bearer ${TOOLS_SECRET}`)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// Lets in only webhooks that Ultravox signed.
// See https://docs.ultravox.ai/webhooks/securing-webhooks
export function requireUltravoxSignature(req, res, next) {
  if (!ULTRAVOX_WEBHOOK_SECRET) {
    console.error('Set ULTRAVOX_WEBHOOK_SECRET to receive webhooks');
    return res.status(503).json({ error: 'Webhooks are not set up' });
  }

  const timestamp = req.get('X-Ultravox-Webhook-Timestamp') ?? '';
  const signatures = (req.get('X-Ultravox-Webhook-Signature') ?? '').split(',');
  const expected = createHmac('sha256', ULTRAVOX_WEBHOOK_SECRET)
    .update(req.rawBody ?? '')
    .update(timestamp)
    .digest('hex');

  // An invalid timestamp gives NaN, which fails this check too.
  const isRecent = Math.abs(Date.now() - Date.parse(timestamp)) < MAX_WEBHOOK_AGE_MS;
  if (!isRecent || !signatures.some((signature) => isEqual(signature, expected))) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
