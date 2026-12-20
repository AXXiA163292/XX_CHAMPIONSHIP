import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {liveRendererScript} from '../src/live-renderer.ts'
import {livePage} from '../src/live-page.ts'
import {LiveSFU,LiveRelayError} from '../src/live-sfu.ts'
const canvas={width:640,height:360}
const host={querySelector:s=>s==='.sonolus-next-rush-preview'?{shadowRoot:{querySelector:()=>canvas}}:null}
const helpers=runInNewContext(liveRendererScript+'\n({liveReplayCanvas,liveReplayStatus})')
assert.equal(helpers.liveReplayCanvas({host}),canvas)
assert.equal(helpers.liveReplayCanvas({host,player:{canvas}}),canvas)
assert.equal(helpers.liveReplayStatus({host,player:{}}),'Ready to play')
assert.equal(helpers.liveReplayStatus({host,error:'HTTP 503'}),'Failed: HTTP 503')
assert.equal(helpers.liveReplayStatus({host,status:'Downloading replay'}),'Downloading replay')
const html=livePage(true)
for(const v of ['jacketBackdrop(ctx,programJacket','imageCard(ctx,programJacket','function pill(','function surface(','Red Hat Display'])assert.ok(html.includes(v),v)
assert.ok(!html.includes("ctx.fillStyle='#fffffff5'"))
for(const v of ['sourceLayer.append(host)','liveReplayCanvas(livePlayers.get(source.id))','Retry replay','Manual scene selection','directorNext(s)','Search for missing replays','Restart replay','routeReplayAudio'])assert.ok(html.includes(v),v)
assert.ok(!html.includes("livePlayers.get(source.id)?.host.querySelector('canvas')"))
assert.ok(!liveRendererScript.includes("renderer:'canvas2d'"))
const env={REALTIME_APP_ID:' app ',REALTIME_APP_SECRET:' secret '}
let sent
const relay=new LiveSFU(env,async(url,init)=>{sent={url,init};return Response.json({sessionId:'session'})})
assert.deepEqual(await relay.createSession(),{sessionId:'session'})
assert.match(sent.url,/\/apps\/app\/sessions\/new$/)
assert.equal(sent.init.headers.Authorization,'Bearer secret')
assert.equal(sent.init.body,undefined)
assert.equal(sent.init.headers['Content-Type'],'application/json')
// Workers rejects calling its native global fetch with a custom object's receiver.
const nativeFetch=globalThis.fetch
try{
 globalThis.fetch=async function(url,init){
  if(this!==globalThis)throw TypeError('Illegal invocation')
  assert.match(url,/\/sessions\/new$/)
  assert.equal(init.method,'POST')
  return Response.json({sessionId:'worker-session'})
 }
 assert.deepEqual(await new LiveSFU(env).createSession(),{sessionId:'worker-session'})
}finally{globalThis.fetch=nativeFetch}
const denied=new LiveSFU(env,async()=>Response.json({errorCode:'unauthorized',errorDescription:'private secret'}, {status:403}))
await assert.rejects(denied.createSession(),e=>e instanceof LiveRelayError&&e.status===502&&e.message.includes('REALTIME_APP_ID')&&!e.message.includes('private secret'))
const rejected=new LiveSFU(env,async()=>Response.json({tracks:[{errorCode:'invalid_track'}]}))
await assert.rejects(rejected.publish('session',{type:'offer',sdp:'sdp'},[{location:'local',mid:'0',trackName:'video'}]),/track negotiation.*invalid_track/)
console.log('Shadow DOM replay compositing, director readiness and SFU diagnostics passed')
