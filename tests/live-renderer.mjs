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
for(const v of ['sourceLayer.append(host)','liveReplayCanvas(livePlayers.get(source.id))',"'Retry '+playerName",'Copy New Music image','directorNext(s)','Search for missing replays','Restart replay','routeReplayAudio'])assert.ok(html.includes(v),v)
assert.ok(!html.includes("livePlayers.get(source.id)?.host.querySelector('canvas')"))
assert.ok(!liveRendererScript.includes("renderer:'canvas2d'"))
assert.ok(html.includes('new RTCPeerConnection')&&html.includes('pc.addTrack(track,programStream)'))
console.log('Shadow DOM replay compositing, director readiness and WebRTC output passed')

const {liveForcedOptions,livePreservedOptions,liveTapIndicators,selectLiveReplayFiles}=await import('../src/live-replay-profile.ts')
for(const [name,value] of Object.entries({'Skill Effect':0,'Fever Effect':2,'Forced Fever Chance':0,'Custom Score Indicator':0,'Auto Judgment Display':0,'Custom Tag':0,'#MIRROR':0,'#STAGE':1,'#STAGE_ASPECTRATIO_LOCK':1,'Guide Alpha':.6,'#EFFECT':0,'#EFFECT_AUTO':0,'#HAPTIC':0,'Score Mode':1}))assert.equal(liveForcedOptions[name],value,name)
for(const name of livePreservedOptions)assert.equal(Object.hasOwn(liveForcedOptions,name),false,name)
assert.equal(Object.hasOwn(liveForcedOptions,'#SPEED'),false)
assert.deepEqual(livePreservedOptions,['#NOTE_SPEED','#SIMLINE','#HIDDEN','Note Margin','Late/Fast/Flick'])
assert.equal(liveTapIndicators.size,1.3);assert.equal(liveTapIndicators.opacity,.9)
assert.ok(liveRendererScript.includes('overrideReplayOptions:true,rememberReplayOverride:false'))
assert.ok(liveRendererScript.includes('if(player.sfxVolume!==0)player.sfxVolume=0'))
assert.ok(liveRendererScript.includes('sfxVolume:0'))
const {gzipSync}=await import('node:zlib')
const config={optionNames:['Note Perspective','#NOTE_SPEED','Note Margin','#MIRROR','Late/Fast/Flick','#HIDDEN','#SIMLINE'],options:[1,11.11,.08,1,1,.25,0]}
const bytes=gzipSync(JSON.stringify(config)),requests=[]
const profile=runInNewContext(liveRendererScript+'\n({prepareLiveReplaySettings,restoreLegacyLiveOptions,recordedLiveOptions})',{fetch:async(url)=>{requests.push(url);return new Response(bytes)},Uint8Array,Response,Blob,DecompressionStream,TextDecoder})
const files={replay:{configuration:'/config'}}
assert.equal(await profile.prepareLiveReplaySettings(files,new AbortController().signal),true)
assert.equal(requests.length,1);assert.deepEqual(Buffer.from(files.replay.configuration),bytes)
for(const [name,value] of Object.entries({'#NOTE_SPEED':11.11,'Note Margin':.08,'Late/Fast/Flick':1,'#HIDDEN':.25,'#SIMLINE':0,'#MIRROR':0,'Skill Effect':0}))assert.equal(files.runtime.options[name],value,name)
const changes=[]
await profile.restoreLegacyLiveOptions({getRecordedOptions:()=>({'#NOTE_SPEED':10.5,'#SIMLINE':0,'#MIRROR':1,'#SPEED':1.2}),getWatchOptions:()=>({'#NOTE_SPEED':6,'#SIMLINE':1,'#MIRROR':0}),setOptions:async v=>changes.push(v)})
assert.deepEqual(JSON.parse(JSON.stringify(changes)),[{'#NOTE_SPEED':10.5,'#SIMLINE':0}])
const source={assetProfile:'unch-v3',replayData:'data',replayConfiguration:'config',backgroundImage:'chart-specific',backgroundData:'https://untitledcharts.com/sonolus/repository/e828a817166aa4c81edfbfe8f8b38ad3fbb2e567',backgroundConfiguration:'custom'}
for(const name of ['NR-V3-S1-EN','NR-V3-S1-JP','NR-V3-S2-EN','NR-V3-S2-JP']){
 const selected=selectLiveReplayFiles({...source,skinTexture:'https://cdn.untitledcharts.com/resources/official/skin/'+name+'/old'})
 assert.ok(selected.skinTexture.includes('/'+name+'/'));assert.ok(selected.skinData.includes('/'+name+'/'))
 assert.equal(selected.backgroundImage,'chart-specific');assert.equal(selected.replayData,'data');assert.equal(selected.replayConfiguration,'config')
 assert.ok(selected.particleData.includes('cc8e4a52496ae037204c4f88bde043e6c33fefa9'));assert.ok(selected.effectAudio.includes('ac1af2f312c0ab3c82ca999c6333a3d515452700'))
}
const fallback=selectLiveReplayFiles({...source,skinTexture:'v1',backgroundData:'custom'})
assert.ok(fallback.skinTexture.includes('/NR-V3-S1-EN/'));assert.equal(fallback.backgroundImage,undefined)
assert.equal(selectLiveReplayFiles({...source,assetProfile:'sekai'}).backgroundConfiguration,'custom')
console.log('Live option defaults, named legacy option preservation, four skin variants, chart backgrounds, SFX and touch markers passed')

for(const removed of ['Manual scene selection','Round settings'])assert.ok(!html.includes(removed))
