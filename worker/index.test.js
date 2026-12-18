import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './index.js'

const origin = 'https://www.studiomacaya.com'
function setup(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync(new URL('./migrations/0001_inquiries.sql', import.meta.url), 'utf8'))
  db.exec(readFileSync(new URL('./migrations/0002_delivery_queue.sql', import.meta.url), 'utf8'))
  const sent = []
  const env = {
    TURNSTILE_SECRET: 'test',
    DB: {
      prepare(sql) {
        const query = db.prepare(sql)
        return {first: () => query.get(), bind: (...params) => ({first: () => query.get(...params), run: () => query.run(...params)})}
      },
    },
    EMAIL: {send: async note => { sent.push(note); return {messageId:'test-only'} }},
  }
  const id = crypto.randomUUID()
  const post = (fields = {}, from = origin) => {
    const body = new URLSearchParams({
      id, name:'Avery', email:'avery@example.com', message:'My living room', 'cf-turnstile-response':'test', ...fields,
    })
    return worker.fetch(new Request(origin+'/api/inquiry', {
      method:'POST', headers:{origin:from, 'content-length':String(body.toString().length)}, body,
    }), env)
  }
  const verify = t.mock.method(globalThis, 'fetch', async () => Response.json({
    hostname:'www.studiomacaya.com', action:'inquiry', success:true,
  }))
  return {db,env,sent,post,verify,rows: () => db.prepare('SELECT * FROM inquiries').all()}
}

test('valid messages are saved and delivered once, with replies directed to the visitor', async t => {
  const {post,sent,rows} = setup(t)
  assert.equal((await post()).status,200)
  assert.equal((await post()).status,200)
  assert.equal((await post({message:'Different message'})).status,409)
  assert.equal(sent.length,1)
  assert.equal(sent[0].replyTo,'avery@example.com')
  assert.equal(sent[0].to,'lisamacaya@gmail.com')
  assert.equal(rows()[0].delivery_id,'test-only')
  assert.equal(rows()[0].status,'sent')
})
test('reject invalid, cross-origin, bot and mismatched Turnstile submissions',async t=>{
  const {post,sent,rows,verify} = setup(t)
  assert.equal((await post({email:'invalid'})).status,400)
  assert.equal((await post({message:' '})).status,400)
  assert.equal((await post({},'https://example.org')).status,403)
  assert.equal((await post({'bot-field':'spam'})).status,200)
  assert.equal((await post({'cf-turnstile-response':''})).status,403)
  assert.equal(verify.mock.callCount(),0)
  for(const proof of [{success:false},{success:true,hostname:'example.org',action:'inquiry'},{success:true,hostname:'www.studiomacaya.com',action:'other'}]){
    verify.mock.mockImplementationOnce(async()=>Response.json(proof))
    assert.equal((await post()).status,403)
  }
  assert.equal(sent.length,0)
  assert.equal(rows().length,0)
})
test('saved notes wait for verification and are retried once the lease expires', async t=>{
  const {db,post,env,rows,sent} = setup(t)
  t.mock.method(env.EMAIL,'send').mock.mockImplementationOnce(async()=>{throw Error('unavailable')})
  assert.equal((await post()).status,200)
  assert.equal(rows()[0].status,'failed')
  assert.equal((await post()).status,200)
  assert.equal(rows().length,1)
  await worker.scheduled({},env)
  assert.equal(sent.length,0)
  db.exec('UPDATE inquiries SET next_attempt=0')
  await Promise.all([worker.scheduled({},env),worker.scheduled({},env)])
  assert.equal(sent.length,1)
  assert.equal(rows()[0].status,'sent')
})
