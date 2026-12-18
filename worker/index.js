const json = (status) => Response.json({ ok: status === 200 }, {
  status, headers: { 'Cache-Control': 'no-store' },
})

async function submit(request, env) {
  const url = new URL(request.url)
  if (url.pathname !== '/api/inquiry') return json(404)
  if (request.method !== 'POST') return json(405)
  if (request.headers.get('Origin') !== url.origin) return json(403)
  if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return json(415)
  const size = Number(request.headers.get('Content-Length'))
  if (!size || size > 80000) return json(413)
  const form = new URLSearchParams(await request.text())
  const field = key => form.get(key)?.trim() || ''
  const name = field('name'), email = field('email'), message = field('message')
  const token = field('cf-turnstile-response'), id = field('id')
  if (field('bot-field')) return json(200)
  if (!name || name.length > 120 || /[\r\n]/.test(name) ||
      !message || message.length > 6000 || email.length > 254 ||
      !/^[^<>\s,;@]+@[^<>\s,;@]+\.[^<>\s,;@]+$/.test(email) ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return json(400)
  if (!env.TURNSTILE_SECRET) return json(503)
  if (!token || token.length > 2048) return json(403)
  const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({secret: env.TURNSTILE_SECRET, response: token}),
  })
  if (!check.ok) return json(503)
  const proof = await check.json()
  if (!proof.success || proof.hostname !== url.hostname || proof.action !== 'inquiry') return json(403)

  // Acknowledge a saved note even if the notification must wait for email
  // verification. Reserve the first send so a concurrent retry cannot claim it.
  const row = await env.DB.prepare(`INSERT INTO inquiries(id,name,email,message,status,next_attempt)
    VALUES(?,?,?,?,'pending',unixepoch()+900) ON CONFLICT(id) DO NOTHING
    RETURNING id,name,email,message`).bind(id, name, email, message).first()
  if (!row) {
    const saved = await env.DB.prepare(`SELECT id FROM inquiries
      WHERE id=? AND name=? AND email=? AND message=?`).bind(id,name,email,message).first()
    return json(saved ? 200 : 409)
  }
  await notify(env, row)
  return json(200)
}

async function notify(env, {id, name, email, message}) {
  let delivery
  try {
    delivery = await env.EMAIL.send({
      from: { name: 'Studio Macaya', email: 'website@notes.studiomacaya.com' },
      to: 'lisamacaya@gmail.com',
      replyTo: email,
      subject: 'A note from the Studio Macaya website',
      text: [name, email, '', message].join('\n'),
    })
  } catch {
    await env.DB.prepare("UPDATE inquiries SET status='failed' WHERE id=?").bind(id).run()
    return false
  }
  await env.DB.prepare("UPDATE inquiries SET status='sent',delivery_id=? WHERE id=?")
    .bind(delivery.messageId ?? null, id).run()
  return true
}

export default {
  async scheduled(_event, env) {
    // Claim one at a time, including interrupted requests whose lease expired.
    // Bound the work and stop on a provider failure until the next tick.
    for (let i = 0; i < 10; i++) {
      const row = await env.DB.prepare(`UPDATE inquiries SET status='pending', next_attempt=unixepoch()+900
        WHERE id=(SELECT id FROM inquiries WHERE status != 'sent' AND next_attempt<=unixepoch()
          ORDER BY next_attempt LIMIT 1) RETURNING id,name,email,message`).first()
      if (!row || !await notify(env, row)) break
    }
  },
  async fetch(request, env) {
    try {
      return await submit(request, env)
    } catch {
      return json(503)
    }
  },
}
