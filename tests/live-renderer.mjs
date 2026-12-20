import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {liveRendererScript} from '../src/live-renderer.ts'
import {livePage} from '../src/live-page.ts'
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
assert.ok(!html.includes('RTCPeerConnection'))
console.log('Shadow DOM replay compositing, director readiness and relay-free viewing passed')
