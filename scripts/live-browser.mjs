import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {LiveRoom} from '../src/live-room.ts'
import {livePage} from '../src/live-page.ts'
import {createLiveSession} from '../src/live-session.ts'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
const ctx=await browser.newContext()
const room=new LiveRoom()
const state={session:createLiveSession({host:'1',handles:[],stage:'group',group:'A',edition:'W27',test:true,round:'G1',startsAt:Date.now()+60000}),timeline:{playing:false,positionMs:0,anchorMs:0},revision:1,roundCount:6,replays:{},standings:[],results:[]}
await ctx.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.pathname==='/live')return r.fulfill({contentType:'text/html',body:livePage(u.searchParams.has('studio'))})
 if(u.pathname.startsWith('/api/'))return r.fulfill({json:{events:[],editions:[],state,serverTime:Date.now()}})
 return r.abort()
})
await ctx.routeWebSocket('**/*',ws=>{
 const u=new URL(ws.url())
 const socket=new EventTarget()
 socket.send=data=>ws.send(data)
 socket.close=()=>ws.close()
 ws.onMessage(data=>socket.dispatchEvent(new MessageEvent('message',{data})))
 ws.onClose(()=>socket.dispatchEvent(new Event('close')))
 room.connect(socket,u.searchParams.get('guest'),u.searchParams.get('signal')==='studio',[])
})
async function open(role){
 const p=await ctx.newPage()
 p.on('pageerror',e=>console.log(e.stack?.slice(0,200)))
 await p.goto('https://localhost/live?id=test&'+role+'=1')
 return p
}
try{
 const s=await open('studio')
 const v=await open('watch')
 await s.waitForFunction(()=>!!programStream,null,{timeout:10000})
 console.log(await s.evaluate(()=>[status.textContent,!!programStream,programFailure]))
 await s.evaluate(()=>{const osc=programAudio.createOscillator();osc.connect(programMix);osc.start()})
 await v.waitForFunction(()=>remoteVideo.videoWidth>0&&!remoteVideo.paused,null,{timeout:6000})
 await v.evaluate(()=>{
  const ctx=new AudioContext(),meter=ctx.createAnalyser()
  ctx.createMediaStreamSource(remoteVideo.srcObject).connect(meter)
  window.signalMeter=meter
 })
 await v.waitForFunction(()=>{
  const samples=new Uint8Array(signalMeter.frequencyBinCount)
  signalMeter.getByteFrequencyData(samples)
  return Math.max(...samples)>50
 },null,{timeout:10000})
 await s.waitForFunction(()=>audience.value==='1')
 console.log(await v.evaluate(()=>[remoteVideo.videoWidth,remoteVideo.currentTime,remoteVideo.srcObject.getTracks().map(t=>[t.kind,t.muted]),remoteVideo.webkitAudioDecodedByteCount]))
 console.log('audience',await s.locator('#audience').innerText())
 const v2=await open('watch')
 await v2.waitForFunction(()=>remoteVideo.videoWidth>0&&!remoteVideo.paused)
 assert.equal(room.members.size,3)
 assert.equal(room.count(),1)
 console.log('duplicate tabs',room.members.size,room.count())
 await v.close()
 await v2.close()
 await s.waitForFunction(()=>audience.value==='0')
 console.log('remaining',room.count())
}finally{await browser.close();clearInterval(room.timer)}
