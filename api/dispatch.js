export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'method' }); return; }
  const url = process.env.POKE_INGEST_URL;
  const secret = process.env.POKE_INGEST_SECRET;
  if (!url || !secret) { res.status(500).json({ ok: false, error: 'bridge not configured' }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  const payload = {
    source: 'comms-hub',
    type: 'tactical-dispatch',
    user: String(body.user || '').slice(0, 40),
    callsign: String(body.callsign || '').slice(0, 40),
    message: String(body.message || '').slice(0, 2000),
    timestamp: new Date().toISOString(),
    clientTimestamp: String(body.timestamp || '')
  };
  if (!payload.message) { res.status(400).json({ ok: false, error: 'empty' }); return; }
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + secret, 'X-Webhook-Secret': secret },
      body: JSON.stringify(payload)
    });
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status });
  } catch (e) {
    res.status(502).json({ ok: false, error: 'upstream' });
  }
}
