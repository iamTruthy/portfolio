// Books poll: "Physical books or ebooks?"
// GET  /api/poll                -> { physical, ebook, mine }
// POST /api/poll { choice, device } -> { physical, ebook, mine }
// One vote per visitor: a vote is refused if either the visitor's IP address or their
// device id has voted before. IPs are stored only as salted SHA-256 hashes.
// Storage: Upstash Redis, added from the Vercel Marketplace (it sets the env vars below).

const crypto = require('crypto');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const SALT = process.env.POLL_SALT || 'jk-books-poll';
const CHOICES = ['physical', 'ebook'];

async function redis(commands) {
  const res = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error('storage ' + res.status);
  const out = await res.json();
  return out.map((r) => r.result);
}

const hash = (v) => crypto.createHash('sha256').update(SALT + ':' + v).digest('hex').slice(0, 32);

function visitorIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return String(req.headers['x-real-ip'] || fwd || (req.socket && req.socket.remoteAddress) || '');
}

function cleanDevice(d) {
  d = String(d || '');
  return /^[A-Za-z0-9-]{8,64}$/.test(d) ? d : '';
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  return {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ error: 'poll storage is not set up' });

  const ipKey = 'poll:books:ip:' + hash(visitorIp(req));
  try {
    if (req.method === 'GET') {
      const device = cleanDevice(req.query && req.query.device);
      const devKey = device ? 'poll:books:dev:' + hash(device) : ipKey;
      const [p, e, byIp, byDev] = await redis([
        ['GET', 'poll:books:physical'], ['GET', 'poll:books:ebook'], ['GET', ipKey], ['GET', devKey],
      ]);
      return res.status(200).json({ physical: Number(p) || 0, ebook: Number(e) || 0, mine: byDev || byIp || null });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const choice = String(body.choice || '');
      const device = cleanDevice(body.device);
      if (!CHOICES.includes(choice) || !device) return res.status(400).json({ error: 'bad vote' });
      const devKey = 'poll:books:dev:' + hash(device);

      const [byIp, byDev] = await redis([['GET', ipKey], ['GET', devKey]]);
      let mine = byDev || byIp || null;
      if (!mine) {
        // claim the IP first; only the request that sets it counts the vote
        const [claimed] = await redis([['SET', ipKey, choice, 'NX']]);
        if (claimed === 'OK') {
          await redis([['SET', devKey, choice], ['INCR', 'poll:books:' + choice]]);
          mine = choice;
        } else {
          const [again] = await redis([['GET', ipKey]]);
          mine = again || null;
          if (mine) await redis([['SET', devKey, mine]]);
        }
      }
      const [p, e] = await redis([['GET', 'poll:books:physical'], ['GET', 'poll:books:ebook']]);
      return res.status(200).json({ physical: Number(p) || 0, ebook: Number(e) || 0, mine });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (err) {
    return res.status(502).json({ error: 'poll storage unavailable' });
  }
};
