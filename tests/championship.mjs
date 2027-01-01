import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import assert from 'node:assert/strict'

// Run with Node 24. Only the Cloudflare runtime, network and storage are stubbed.
const mocks = {
    'cloudflare:workers': 'export class DurableObject {constructor(ctx,env){Object.assign(this,{ctx,env})}}',
    './ranking.ts': 'export const isRankedTier=()=>false,seasonAt=()=>({})',
    './users.ts': 'export const readUserDirectory=()=>[]',
    './crypto.ts': 'export const randomId=()=>""',
    './sheets.ts': 'export const getLiveEdition=()=>"WINTER 2027",pickRankedLevel=()=>null',
    './google-sheets.ts': `
        export const ensureChampionshipSheets=()=>{},ensureEditionSheets=()=>{},deleteChampionshipSheetTabs=()=>{},
        listChampionshipSheetNames=()=>['W27'],readChampionshipSheetRanges=()=>[],
        readChampionshipSheetTabs=()=>{globalThis.sheetReads++;return structuredClone(globalThis.tabs)},
        replaceChampionshipSheetTabs=(_,tabs)=>{
            if(globalThis.offline)throw Error('offline')
            for(const [code,rows] of Object.entries(tabs))globalThis.tabs[code]=rows.map(r=>r.map(String))
        }`,
}
registerHooks({
    resolve(name,ctx,next){if(name==='./sheets.ts'&&!ctx.parentURL?.endsWith('/room.ts'))return next(name,ctx);return mocks[name]?{shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(mocks[name])}:next(name,ctx)},
    load(url,ctx,next){
        if(url.endsWith('/championship.ts'))return {shortCircuit:true,format:'module-typescript',source:readFileSync(new URL(url),'utf8')+'\nexport {editionSheetRows}'}
        return next(url,ctx)
    }
})
const {Room}=await import('../src/room.ts')
const {Championship,normalizeChampionshipEdition,editionSheetRows,readChampionshipStore,writeChampionshipStore}=await import('../src/championship.ts')
const {renderSitePage,DEFAULT_SITE_CONFIG}=await import('../src/frontend.ts')
const {parseSettings,roomForms}=await import('../src/forms.ts')
const forms=roomForms(true,['WINTER 2027','ULTIMATE 2027'])
const groupOption=forms.find(form=>form.type==='tournament').options.find(option=>option.query==='group')
assert.equal(groupOption.name,'Group/Bracket')
assert.equal(groupOption.placeholder,'(A-K,X/L,M,U)')
for(const type of ['tournament','ultimateRoom']){
    const access=forms.find(f=>f.type===type).options.find(o=>o.query==='visibility')
    assert.equal(access.values.find(v=>v.name==='private').title,'Private')
    assert.equal(forms.find(f=>f.type===type).options.some(o=>o.query==='scoring'),false)
    const edition=type==='tournament'?'WINTER 2027':'ULTIMATE 2027'
    assert.equal(parseSettings(new URLSearchParams({type,edition,scoring:'rankedMatch'})).scoring,'pp')
}
assert.ok(forms.find(f=>f.type==='casualRoom').options.some(o=>o.query==='scoring'))
assert.equal(parseSettings('type=rankedRoom&scoring=pp').scoring,'rankedMatch')
const html=renderSitePage({base:'https://test',config:DEFAULT_SITE_CONFIG})
for(const [,script] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Script(script)
assert.ok(!html.includes('/api/championship/revision'))
const pasteSource=html.slice(html.indexOf('async function pasteChartText('),html.indexOf('var $=function(id)',html.indexOf('async function pasteChartText(')))
const web={clipboard:{readText:async()=> 'browser'}}
const native={XXNativeMedia:{readClipboard:()=> '  https://untitledcharts.com/levels/test  '}}
const paste=new Script(pasteSource+';pasteChartText').runInNewContext({window:native,navigator:web})
let focused=false
const field={isConnected:true,value:'old',focus(){focused=true}}
const apply=value=>field.value=value
await paste(field,apply)
assert.equal(field.value,'https://untitledcharts.com/levels/test')
native.XXNativeMedia.readClipboard=()=>null
await paste(field,apply)
assert.equal(field.value,'browser')
delete web.clipboard
await paste(field,apply)
assert.ok(focused)
assert.equal(field.value,'browser')
const spotlightCode=html.slice(html.indexOf('function spotlightPhaseTiming('),html.indexOf('function updateChampionshipCountdowns('))
const spotlightTiming=new Script(spotlightCode+';spotlightPhaseTiming').runInNewContext()
const visibleEditions=new Script(spotlightCode+';championshipVisibleEditions').runInNewContext()
const periods={spotlight:{startsAt:'2026-12-01T00:00:00Z',endsAt:'2026-12-26T00:00:00Z'},qualification:{startsAt:'2027-01-01T12:00:00Z'}}
const start=Date.parse(periods.spotlight.startsAt),end=Date.parse(periods.spotlight.endsAt),close=end+3*86400000
for(const [time,phase,heading,deadline] of [[start-1,'before','Spotlight Submissions',start],[start,'submission','Submission deadline',end],[end-1,'submission','Submission deadline',end],[end,'voting','Spotlight Submissions',close],[close-1,'voting','Spotlight Submissions',close],[close,'closed','Spotlight Submissions',0]]){
 const timing=spotlightTiming(periods,time)
 assert.deepEqual([timing.phase,timing.heading,timing.deadline],[phase,heading,deadline])
}
const future={code:'future',periods:{spotlight:{startsAt:'2027-03-01T00:00:00Z'}}},upcoming={code:'upcoming',periods}
assert.equal(visibleEditions([future,upcoming],start-1,false).map(e=>e.code).join(','),'upcoming')
assert.equal(visibleEditions([future,upcoming],start-1,true).length,2)
const difficultyCode=html.slice(html.indexOf('function resolveChampionshipDifficulty('),html.indexOf('function openChampionshipSong('))
const difficultyLabel=new Script(difficultyCode+';formatChampionshipDifficultyLabel').runInNewContext()
assert.equal(difficultyLabel('APPEND',29,{isPlus:true}),'APPEND Lvl.29+')
assert.equal(difficultyLabel('APPEND',29,{isPlus:false}),'APPEND Lvl.29')
const titleCode=html.slice(html.indexOf('function groupRoundTime('),html.indexOf('function renderGroupRounds('))
const roundTitle=new Script(titleCode+';groupRoundTitle').runInNewContext()
assert.equal(roundTitle({label:'Round 1',song:'Engelsjagd',difficulty:'master',rating:31,endedAtUTC:'2026-12-17T06:38:31.123Z'}),'Engelsjagd · MASTER Lvl.31 · 17/12/26 06:38:31 UTC')
const chart=id=>({id,title:id,jacketUrl:'https://test.local/'+id+'.jpg',url:'https://test.local/levels/'+id,rating:31,difficulty:'MASTER',noteCount:1000})
const edition=normalizeChampionshipEdition({name:'WINTER 2027',qualification:{A:[{...chart('Q-A1'),alternateUrls:[chart('alt').url],alternateCharts:[chart('alt'),chart('alt2')]}],B:[{...chart('Q-B1'),isPlus:true}]},spotlightSubmissions:[{...chart('submission'),difficulty:'APPEND',rating:29,isPlus:true}],groupStage:{A:[chart('G-A1'),chart('G-A2')]},finalsCharts:{upper:[{},chart('F2'),{},chart('F4')]},participants:[{handle:'123',displayName:'Test'}]})
edition.periods.qualification={startsAt:'2020-01-01T00:00:00Z',endsAt:'2099-01-01T00:00:00Z'}
const karma=chart('Karma')
const single=normalizeChampionshipEdition({...edition,qualification:{A:[{...karma,alternateCharts:[{...karma,url:karma.url+'/'},{url:'',difficulty:'EXPERT'}]}],B:[]}})
assert.equal(single.qualification.A[0].alternateCharts?.length||0,0)
assert.equal(edition.qualification.A[0].alternateCharts.length,2)
globalThis.tabs={W27:editionSheetRows(edition).map(r=>r.map(String))}
globalThis.WebSocketRequestResponsePair=class {}
const configUrl='https://cdn.untitledcharts.com/config'
globalThis.fetch=async url=>String(url)===configUrl
 ? Response.json({options:[{name:'#NOTE_SPEED'},{name:'Skill Mode'},{name:'#SPEED'},{name:'Disable Timescale'}]})
 : Response.json({item:{engine:{configuration:{url:configUrl}},title:'Song',rating:31,description:'Combo • 1000'}})
const env={GOOGLE_SERVICE_ACCOUNT_EMAIL:'fake',GOOGLE_SERVICE_ACCOUNT_KEY:'fake',LOBBY:{get:()=>({upsert(){}}),idFromName:String}}
class MapStorage extends Map {put(key,value){this.set(key,value)}}
const writer=new Championship({storage:new MapStorage()},env)
env.CHAMPIONSHIP={idFromName:String,get:()=>writer}
const owner={id:'host',name:'AXX!A',handle:'163292'}
const player={id:'p',name:'Test',handle:'123'}
const sockets=[]
async function room(group,visibility='public'){
    let ready
    const ctx={storage:{get(){},put(){},setAlarm(){},deleteAlarm(){}},getWebSockets:()=>sockets,setWebSocketAutoResponse(){},blockConcurrencyWhile(fn){ready=fn()}}
    const room=new Room(ctx,env)
    await ready
    await room.reserve('invite'+group,{key:'key',hostId:owner.id,hostHandle:owner.handle})
    const settings=parseSettings(new URLSearchParams({type:'tournament',edition:edition.name,group,visibility,scoring:'rankedMatch'}))
    assert.ok(await room.configure('key',settings,owner))
    room.st.members=[player]
    return room
}
const q=await room('Q'),group=await room('Group XX!')
assert.equal(q.st.settings.visibility,'public')
assert.equal(q.st.settings.scoring,'pp')
assert.equal(q.st.poolCharts.length,4)
assert.equal(group.st.settings.group,'XX!')
const socket=userId=>({deserializeAttachment:()=>({userId}),send(){}})
sockets.push(socket('p'),socket('last'))
q.st.members.push({id:'last',handle:'456',name:'Last'})
assert.equal(q.effectiveLeadId(),'last')
sockets.pop()
assert.equal(q.effectiveMasterId(),'p')
assert.equal(q.view('p').suggestions.length,4)
async function play(room,index=0,great=0,grade='fullCombo'){
    const send=(type,data)=>room.handle('p',{type,...data})
    if(index!==null){
        const {address,name}=room.st.poolCharts[index]
        await send('updateLevel',{level:{address,name}})
    }
    await send('updateStatus',{status:'preparing'})
    await send('updateUserStatus',{status:'ready'})
    if(room.st.status==='preparing')await send('updateStatus',{status:'playing'})
    assert.equal(room.st.status,'playing')
    const state=room.st.round.state
    await send('startGameplay',{state})
    await send('finishGameplay',{state,result:{grade,combo:1000,perfect:1000-great,great,good:0,miss:0,totalCount:1000,arcadeScore:0,accuracyScore:0}})
    assert.equal(room.st.status,'selecting')
}
const stale=await readChampionshipStore(env)
await Promise.all([play(q,1),play(group)])
assert.equal(q.st.level,null)
const read=async()=> (await readChampionshipStore(env)).editions[0]
let saved=await read()
assert.equal(saved.rounds.length,2)
const groupPlay=saved.rounds.find(r=>r.group==='XX!')
assert.equal(groupPlay.mode,'pp')
assert.equal(groupPlay.jacketUrl,'https://test.local/G-A1.jpg')
const oldRow=globalThis.tabs.W27.find(row=>row[0]===groupPlay.id)
oldRow.splice(-3)
const legacy=(await read()).rounds.find(row=>row.id===groupPlay.id)
assert.equal(legacy.jacketUrl,'')
assert.equal(legacy.points,groupPlay.points)
assert.ok(groupPlay.points>0)
assert.equal(groupPlay.points,saved.rounds.find(r=>r.group==='Q').points)
assert.ok(group.sections('p').some(section=>section.title.startsWith('Standings')))
assert.ok(!q.sections('p').some(section=>section.title.startsWith('Standings')))
assert.ok(q.sections('p').some(section=>section.title.includes('Round 1')))
assert.equal(saved.participants[0].qualificationScores[0].chartId,'Q-A1')
assert.equal(saved.qualification.B[0].isPlus,true)
assert.equal(saved.qualification.B[0].rating,31)
assert.equal(saved.spotlightSubmissions[0].isPlus,true)
assert.equal(saved.spotlightSubmissions[0].rating,29)
const skill=saved.participants[0].skill
assert.ok(skill>0)
assert.equal(q.sections('p')[0].scores[0].value,Math.round(skill)+' · Best • '+skill.toFixed(1)+'pp')
{
 const {qualificationView}=await import('../src/championship.ts')
 const a={...saved.participants[0],results:[{phase:'qualification',value:'private'}]}
 const b={...a,handle:'456',skill:1234,qualificationScores:[{pp:1234}]}
 const ed={participants:[a,b],entryStandard:296,qualificationStandard:960}
 for(const ended of [false,true]){
  for(const handle of ['123','456','','unknown']){
   const view=qualificationView(ed,handle,false,ended)
   for(const p of view.participants){
    if(p.handle!==handle){
     assert.equal(p.skill,null)
     assert.deepEqual(p.qualificationScores,[])
     assert.deepEqual(p.results,[])
    }else{
     assert.equal(p.skill,handle==='123'?skill:1234)
     assert.equal(p.qualificationScores.length,ended?0:1)
    }
   }
   assert.equal(view.counts?.qualified,ended?Number(skill>=960)+1:undefined)
  }
  assert.deepEqual(qualificationView(ed,'163292',true,ended).participants,[a,b])
 }
 sockets.push(socket('last'))
 q.st.qualificationSkills['456']={total:1234,best:1000}
 for(const uid of ['p','last',undefined,'unknown']){
  const rows=q.sections(uid).find(section=>section.title==='SK!LL').scores
  assert.deepEqual(rows.map(r=>r.userId),['p','last'].includes(uid)?[uid]:[])
  if(uid==='last')assert.equal(rows[0].value,'1234 · Best • 1000.0pp')
 }
 sockets.pop()
 console.log('Private website and multiplayer qualification totals passed')
}
await writer.submitRound('W27',[saved.rounds[0]])
assert.equal((await read()).rounds.length,2)
await assert.rejects(writeChampionshipStore(env,stale,stale.updatedAt),/CONFLICT/)
await play(q,0,50)
assert.equal((await read()).participants[0].skill,skill)
globalThis.offline=true
await play(q,3)
assert.equal(q.st.pendingRounds.length,1)
globalThis.offline=false
await q.alarm()
assert.equal(q.st.pendingRounds.length,0)
assert.equal((await read()).participants[0].skill,skill+skill*0.6)
globalThis.sheetReads=0
await Promise.all(Array.from({length:10},()=>writer.publicSheetSnapshot()))
assert.equal(globalThis.sheetReads,1)
const admin=await readChampionshipStore(env)
admin.editions[0].rounds=admin.editions[0].rounds.filter(r=>r.group!=='XX!')
const beforeSave=globalThis.sheetReads
await writeChampionshipStore(env,admin,admin.updatedAt)
assert.equal(globalThis.sheetReads-beforeSave,2)
assert.equal((await writer.publicSheetSnapshot()).editions[0].rounds.length,3)
assert.equal(globalThis.sheetReads-beforeSave,3)
assert.equal((await read()).rounds.length,3)
console.log('Championship tests passed')
const {Lobby}=await import('../src/lobby.ts')
let ready
const open=new Set()
const lobby=new Lobby({storage:{get(){},put(){}},blockConcurrencyWhile(fn){ready=fn()}},{
    ROOM:{idFromName:String,get:name=>({reserve(){open.add(name)},closeForOwner(){open.delete(name)}})}
})
await ready
for(const handle of ['163292','123'])for(const name of ['first','second','third']){
    await lobby.reserveHostRoom(handle,handle+name,{hostHandle:handle,hostId:handle,key:'key'})
}
assert.deepEqual([...open],['163292first','163292second','163292third','123third'])
console.log('Concurrent hosting exemption passed')

function checkOptions(room,uid){
    const {options,optionValues}=room.view(uid)
    const params=new URLSearchParams(optionValues)
    const form=options.find(f=>f.type===params.get('type'))
    assert.ok(form,'Missing form for '+optionValues)
    for(const [key,value] of params){
        if(key==='type')continue
        const option=form.options.find(o=>o.query===key)
        assert.ok(option?.values.some(v=>v.name===value),'Invalid '+key+'='+value)
    }
}
const confirm=r=>r.handle('p',{type:'updateStatus',status:'preparing'})
const skip=r=>r.handle('p',{type:'updateUserStatus',status:'skipped'})
// Confirm can arrive on the socket while a previous command is still awaiting the engine.
{
 const r=await room('Q'), original=globalThis.fetch, events=[]
 const sock=sockets[0],send=sock.send
 sock.send=raw=>events.push(JSON.parse(raw))
 const select=i=>r.handle('p',{type:'updateLevel',level:r.st.poolCharts[i]})
 try{
  const slow=Promise.withResolvers()
  globalThis.fetch=async url=>String(url).endsWith('/Q-A1')?slow.promise:original(url)
  const picking=select(0),confirming=confirm(r)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(r.st.status,'selecting')
  slow.resolve(await original('test'))
  await Promise.all([picking,confirming])
  assert.equal(r.st.status,'preparing','Confirm must wait for metadata')
  assert.equal(r.st.level.name,'Q-A1')
  assert.equal(events.filter(e=>e.type==='updateStatus'&&e.status==='preparing').length,1)
  await r.handle('p',{type:'updateUserStatus',status:'ready'})
  assert.equal(r.st.status,'playing')
  assert.equal(events.filter(e=>e.type==='startRound').length,1)
 }finally{globalThis.fetch=original;sock.send=send}
}
// A delayed lookup or Confirm must never select or confirm a subsequent pick.
{
 const r=await room('Q'), original=globalThis.fetch,slow=Promise.withResolvers()
 try{
  globalThis.fetch=async url=>String(url).endsWith('/Q-A1')?slow.promise:original(url)
  const picking=r.handle('p',{type:'updateLevel',level:r.st.poolCharts[0]})
  const confirming=confirm(r)
  await r.handle('p',{type:'updateLevel',level:r.st.poolCharts[1]})
  slow.resolve(await original('test'))
  await Promise.all([picking,confirming])
  assert.equal(r.st.status,'selecting')
  assert.equal(r.st.level.name,'alt')
  await r.handle('p',{type:'updateLevel',level:{name:'not-in-pool',address:'https://test.local'}})
  await confirm(r)
  assert.equal(r.st.level,null)
  assert.equal(r.st.status,'selecting')
 }finally{globalThis.fetch=original}
}
// Everyone sees the exact pick. Ready waits for the other player and a disconnect
// or a skip cannot leave the remaining ready player stuck.
for(const otherAction of ['ready','skipped','disconnect']){
 const r=await room('Q'),a=[],b=[],original=sockets[0].send
 const other=socket('other')
 other.send=raw=>b.push(JSON.parse(raw))
 sockets[0].send=raw=>a.push(JSON.parse(raw))
 sockets.push(other)
 try{
  r.st.members.push({id:'other',handle:'456',name:'Other'})
  r.st.masterId=r.st.leadId='p'
  const choice=r.st.poolCharts[2]
  await r.handle('p',{type:'updateLevel',level:{address:choice.address+'/sonolus/',name:choice.name}})
  await r.handle('other',{type:'updateLevel',level:r.st.poolCharts[0]})
  await confirm(r)
  assert.equal(r.st.status,'preparing')
  assert.equal(r.st.level.name,choice.name)
  for(const log of [a,b]){
   assert.deepEqual(log.filter(x=>x.type==='updateLevel').map(x=>x.level.name),[choice.name])
   assert.ok(log.findIndex(x=>x.type==='updateLevelOptions')>log.findIndex(x=>x.type==='updateLevel'))
   assert.ok(log.findIndex(x=>x.status==='preparing')>log.findIndex(x=>x.type==='updateLevelOptions'))
  }
  await r.handle('p',{type:'updateUserStatus',status:'ready'})
  assert.equal(r.st.status,'preparing')
  if(otherAction==='disconnect')await r.webSocketClose(other)
  else await r.handle('other',{type:'updateUserStatus',status:otherAction})
  assert.equal(r.st.status,'playing')
  assert.equal(a.filter(x=>x.type==='startRound').length,1)
  assert.equal(b.filter(x=>x.type==='startRound').length,otherAction==='ready'?1:0)
 }finally{sockets.pop();sockets[0].send=original}
}
for(const preparing of [false,true]){
 const r=await room('Q')
 await r.handle('p',{type:'updateLevel',level:r.st.poolCharts[2]})
 if(preparing)await confirm(r)
 await r.webSocketClose(sockets[0])
 assert.equal(r.st.level,null)
 assert.equal(r.st.levelInfo,null)
 assert.equal(r.st.status,'selecting')
}
for(const visibility of ['private','locked','public']){
    const r=await room('Q',visibility)
    assert.equal(r.st.settings.visibility,visibility)
    checkOptions(r,'p')
    sockets.push(socket('host'))
    r.st.members.push(owner)
    checkOptions(r,'host')
    checkOptions(r,'p')
    sockets.pop()
    r.st.members.pop()
    await confirm(r)
    assert.equal(r.st.level,null)
    const {address,name}=r.st.poolCharts[0]
    await r.handle('p',{type:'updateLevel',level:{address,name}})
    await confirm(r)
    assert.equal(r.st.level.name,'Q-A1')
    const locks=[{index:1,value:0},{index:2,value:1},{index:3,value:0}]
    assert.deepEqual(r.view('p').levelOptions,locks)
    await r.handle('p',{type:'updateLevelOption',levelOption:{index:1,value:3}})
    assert.deepEqual(r.view('p').levelOptions,locks)
    await skip(r)
    assert.equal(r.st.level,null)
    assert.equal(r.st.history.length,0)
}
{
 const r=await room('Q'),fetchBefore=globalThis.fetch
 try{
  globalThis.fetch=async()=>Response.json({item:{title:'Song',rating:31}})
  const {address,name}=r.st.poolCharts[0]
  await r.handle('p',{type:'updateLevel',level:{address,name}})
  await confirm(r)
  assert.equal(r.st.status,'selecting')
  assert.deepEqual(r.view('p').levelOptions,[])
  globalThis.fetch=fetchBefore
  await confirm(r)
  assert.equal(r.st.status,'preparing')
  assert.equal(r.st.level.name,name)
 }finally{globalThis.fetch=fetchBefore}
}
await confirm(group)
assert.equal(group.st.level.name,'G-A1')
await skip(group)
assert.equal(group.st.level.name,'G-A2')
const finals=await room('upper')
await play(finals,null)
assert.equal(finals.st.level.name,'F2')
await play(finals,null)
assert.equal(finals.st.history[1].roundKind,'rewind')
await confirm(finals)
await skip(finals)
assert.equal(finals.st.level.name,'F4')
assert.equal(finals.st.status,'preparing')
await skip(finals)
assert.equal(finals.st.level,null)
await confirm(finals)
assert.equal(finals.st.status,'selecting')
const ultimate=await room('upper')
ultimate.st.settings.type='ultimateRoom'
ultimate.st.edition='ULTIMATE 2027'
await play(ultimate,null)
assert.equal(ultimate.st.level,null)
await ultimate.handle('p',{type:'updateLevel',level:ultimate.st.poolCharts[0]})
assert.equal(ultimate.st.level,null)
await play(ultimate,null)
assert.equal(ultimate.st.history[1].level.name,'F4')
await confirm(ultimate)
assert.equal(ultimate.st.status,'selecting')
assert.equal(ultimate.st.level,null)
console.log('Tournament options, Confirm, replay, Skip and Ultimate passed')

const effective=new Script(titleCode+';effectiveGroupPlays').runInNewContext()
const replayRoom=await room('A')
await play(replayRoom,0,0,'X')
await play(replayRoom,0,5)
await play(replayRoom,0,10)
const attempts=(await read()).rounds.filter(r=>r.group==='A')
assert.equal(attempts.length,3)
const [original,retry,extra]=attempts
assert.equal(retry.rewindOf,original.id)
assert.equal(retry.rewindApplied,'yes')
assert.equal(extra.rewindApplied,'no')
const second={...original,handle:'456',points:300,grade:'pass'}
const skipped={...retry,handle:'456',points:0,grade:'X',rewindApplied:'no'}
const combined=effective([original,second,retry,skipped,extra])
assert.equal(combined.plays.length,2)
assert.equal(combined.plays[0],retry)
assert.equal(combined.base.get(retry),original)
assert.equal(combined.attempts.get(retry).length,3)
assert.equal(combined.plays[1],second)
const older=[original,retry].map(({rewindApplied,rewindOf,...row})=>row)
assert.equal(effective(older).plays[0],older[1])
for(const finalsBracket of ['lower','middle','upper']){
    const store=await readChampionshipStore(env)
    const groupId=finalsBracket==='lower'?'':'A'
    Object.assign(store.editions[0].participants[0],{finalsBracket,groupId})
    await writeChampionshipStore(env,store,store.updatedAt)
    const participant=(await read()).participants[0]
    assert.equal(participant.finalsBracket,finalsBracket)
    assert.equal(participant.groupId,groupId)
}
console.log('Rewind merging, legacy rows and bracket storage passed')

// Inactive broadcasts expire even if a spectator is still watching or the
// director is browsing the show list. The director alone renews the lease.
{
    const {createLiveSession}=await import('../src/live-session.ts')
    const {initialBroadcast}=await import('../src/live-state.ts')
    const originalNow=Date.now
    let now=100000
    Date.now=()=>now
    try{
        for(const test of [true,false]){
            now=100000
            let alarm=null
            const values=new Map()
            const storage={
                get:async k=>values.get(k),put:async(k,v)=>values.set(k,v),
                delete:async keys=>keys.forEach(k=>values.delete(k)),
                getAlarm:async()=>alarm,setAlarm:async value=>{alarm=value},
                deleteAlarm:async()=>{alarm=null},transaction:async f=>f(storage),
            }
            const live=new Championship({storage},env)
            const session=createLiveSession({edition:'W27',stage:'upper',test,public:!test,handles:['123'],host:owner.handle,startsAt:now,round:'F1'})
            await live.liveInitialize(initialBroadcast(session,120000,now),owner.handle)
            assert.equal(alarm,1900000)
            now+=600000
            assert.equal(await live.liveStatus(owner.handle),true)
            assert.ok(await live.liveRead('123'))
            assert.equal(alarm,1900000)
            await live.liveRead(owner.handle)
            assert.equal(alarm,2500000)
            now=2499999
            assert.ok(await live.liveRead('123'))
            assert.equal(await live.liveStatus(owner.handle),true)
            now+=1
            await live.alarm()
            assert.equal(await live.liveStatus(owner.handle),false)
            assert.equal(await live.liveRead(owner.handle),null)
            assert.equal(alarm,null)
            assert.equal(values.size,0)
        }
    }finally{Date.now=originalNow}
}
console.log('Live host lease, spectator inactivity, passive listing and 30-minute cleanup passed')

// The badge uses the same weighted point total as the ranking.
assert.ok(html.includes('finalResults.get(id)?.score'))
assert.ok(html.includes("line('Total score'"))
async function verifySpotlightSplit(){
 const pick=(id,points,weight=1)=>({id,points,weight})
 const ballot=(admin,...choices)=>({admin,choices})
 const cases=[
  [[ballot(true,pick('A',26),pick('B',13)),ballot(false,pick('A',66),pick('B',247),pick('C',343))],[503,466]],
  [[ballot(true,pick('A',20),pick('B',11),pick('C',8)),ballot(false,pick('C',40))],[21,11]],
  [[ballot(true,pick('A',40),pick('B',40)),ballot(false,pick('A',60),pick('B',60))],[120,120]],
  [[ballot(true,pick('A',39)),...Array(20).fill(ballot(false,pick('B',39)))],[780,780]],
  [[ballot(true,pick('A',26),pick('B',13)),ballot(false,pick('B',39))],[26,52]],
  [[ballot(true,pick('A',39)),ballot(false,pick('A',26),pick('B',13,2))],[78,26]],
  [[ballot(true,pick('A',39)),ballot(false,pick('A',39,2))],[156,0]],
  [[ballot(false,pick('B',39))],[0,39]],
  [[ballot(true,pick('A',39))],[39,0]],
  [[],[0,0]]
 ]
 for(const [ballots,expected] of cases){
  const storage=new MapStorage()
  storage.set('spotlight-ballots:W27',ballots)
  const rows=await new Championship({storage},env).spotlightTotals('W27')
  assert.ok(rows.every(r=>Number.isInteger(r.score)&&r.votes.every(v=>Number.isInteger(v.weightedPoints))))
  if(ballots.some(b=>b.admin)&&ballots.some(b=>!b.admin)){
   const total=admin=>rows.flatMap(r=>r.votes).filter(v=>v.admin===admin).reduce((s,v)=>s+v.weightedPoints,0)
   assert.equal(total(true),total(false))
  }
  assert.deepEqual(['A','B'].map(id=>Number((rows.find(r=>r.id===id)?.score||0).toFixed(2))),expected)
 }
}
await verifySpotlightSplit()

// Both editor representations must stay empty after saving and reloading.
{
 const edit=new Script(html.slice(html.indexOf('function champAlternateRows('),html.indexOf('function scheduleChampionshipChartPreview('))+';({champAlternateRows,champSetAlternates,champRetargetChart})').runInNewContext()
 globalThis.tabs={W27:editionSheetRows(edition).map(r=>r.map(String))}
 const store=await readChampionshipStore(env)
 const main=store.editions[0].qualification.A[0]
 assert.equal(edit.champAlternateRows(main).length,2)
 edit.champSetAlternates(main,[main.alternateCharts[1]])
 assert.equal(main.alternateUrls[0],chart('alt2').url)
 edit.champSetAlternates(main,[])
 assert.equal(main.alternateUrls.length,0)
 await writer.saveSheets(store,store.updatedAt)
 const fresh=(await writer.publicSheetSnapshot()).editions[0].qualification.A[0]
 assert.equal(fresh.url,main.url)
 assert.equal(edit.champAlternateRows(fresh).length,0)
}

{
 const {visibleSpotlightScores,spotlightSlots}=await import('../src/championship.ts')
 const entries=['first','second','third','fourth'].map(chart)
 entries[0].author='Alice#12345, Bob#67890'
 const scores=entries.map(({id},i)=>({id,score:[12,89,11,101][i],votes:[{voter:'private'}]}))
 const publicRows=[{id:'second',score:89,winner:true},{id:'fourth',score:101,winner:true}]
 for(const handle of ['', '123', '7890','123456'])assert.deepEqual(visibleSpotlightScores(entries,scores,handle),publicRows)
 for(const handle of ['12345','67890'])assert.deepEqual(visibleSpotlightScores(entries,scores,handle),[{id:'first',score:12,winner:false},...publicRows])
 const reveal=close+15*60000
 assert.equal(spotlightSlots(periods.spotlight.endsAt,reveal-1,false,false),0)
 assert.equal(spotlightSlots(periods.spotlight.endsAt,reveal,false,false),2)
 assert.equal(spotlightSlots(periods.spotlight.endsAt,reveal,false,true),1)
 assert.equal(spotlightSlots(periods.spotlight.endsAt,reveal,true,false),0)
 assert.equal(spotlightSlots('',reveal,false,false),0)
}

{
 const code=html.slice(html.indexOf('function loadSpotlightResults()'),html.indexOf('function loadSpotlightBallot()'))
 const submissions=[{id:'early'},{id:'late'}],order=[],finalResults=new Map()
 const state={admin:false,handle:'283420'}
 let results=[{id:'late',score:40},{id:'early',score:20}]
 const noop=()=>{}
 const load=new Script(code+';loadSpotlightResults').runInNewContext({state,edition,submissions,spotlightPhase:'closed',published:false,voting:false,finalResults,
  tiles:new Map(submissions.map(x=>[x.id,{button:x.id}])),submissionGrid:{append:id=>order.push(id)},
  fetch:async()=>({ok:true,json:()=>({published:true,results})}),syncVoteButton:noop,refreshTiles:noop,refreshOpenSpotlightDetails:noop})
 await load()
 assert.equal(finalResults.size,0)
 assert.deepEqual(order.splice(0),['early','late'])
 results=[{id:'late',score:40,winner:true}]
 await load()
 assert.deepEqual([...finalResults.keys()],['late'])
 assert.deepEqual(order,['early','late'])
}

// Cross-source best PP, including an alternate difficulty and an explicit correction.
{
 const ed=structuredClone(edition)
 ed.active=true
 ed.participants=[]
 const song=ed.qualification.A[0]
 song.url='https://untitledcharts.com/levels/main'
 const url='https://untitledcharts.com/levels/alt'
 song.alternateCharts=[{...chart('alt'),difficulty:'EXPERT',url}]
 song.alternateUrls=[url]
 ed.periods.qualification={startsAt:'2027-01-01T00:00:00Z',endsAt:'2027-02-06T23:59:59Z'}
 globalThis.tabs={W27:editionSheetRows(ed).map(r=>r.map(String))}
 const t=Date.parse('2027-01-10T00:00:00Z')
 const replay=(hash,great)=>writer.submitQualificationReplay({handle:'123',hash,submittedAt:t,playedAt:t,startedAt:t,url,difficulty:'EXPERT',level:31,rating:31,grade:'fullCombo',noteCount:1000,perfect:1000-great,great,good:0,miss:0,combo:1000})
 const best=async()=>{
  const p=(await read()).participants[0]
  assert.equal(p.qualificationScores.length,1)
  assert.equal(p.skill,p.qualificationScores[0].pp)
  return p.qualificationScores[0]
 }
 const manual=async(pp,override=false)=>{
  const store=await readChampionshipStore(env)
  const p=store.editions[0].participants[0]
  const row=p.qualificationScores[0]
  if(pp===null)p.qualificationScores=[]
  else Object.assign(row,{pp,great:17})
  await writeChampionshipStore(env,store,store.updatedAt,override?[JSON.stringify(['W27','123',song.id])]:[])
 }
 const roomScore=(id,points)=>writer.submitRound('W27',[{...groupPlay,endedAtUTC:new Date(t).toISOString(),group:'Q',id,points,chartId:song.id,handle:'123',difficulty:'MASTER'}])
 const attempt={handle:'789',displayName:'Replay Player',hash:'replay-test',submittedAt:t,playedAt:t,startedAt:t,url,difficulty:'EXPERT',level:31,rating:31,grade:'fullCombo',noteCount:1000,perfect:999,great:1,good:0,miss:0,combo:1000}
 await writer.submitQualificationReplay({...attempt,submittedAt:t+90*86400000})
 await writer.submitQualificationReplay({...attempt,url:url+'wrong'})
 for(const [id,changes] of [['dq',{grade:'X'}],['late',{endedAtUTC:'2027-03-01T00:00:00Z'}],['bad',{chartId:'not-in-pool'}],['invalid',{combo:5000}]]){
  await writer.submitRound('W27',[{...groupPlay,endedAtUTC:new Date(t).toISOString(),group:'Q',id,points:10,chartId:song.id,handle:'555',...changes}])
 }
 assert.equal((await read()).participants.length,0)
 await roomScore('first',1)
 await writer.submitQualificationReplay(attempt)
 await writer.submitQualificationReplay(attempt)
 const roster=(await read()).participants
 assert.deepEqual(roster.map(p=>p.handle),['123','789'])
 assert.equal(roster[1].displayName,'Replay Player')
 assert.ok(roster[1].skill>0)
 assert.equal(roster[1].qualificationScores.length,1)
 assert.equal((await best()).pp,1)
 await replay('high',1)
 const high=await best()
 assert.equal(high.difficulty,'EXPERT')
 assert.ok(high.pp>1)
 await replay('low',100)
 await replay('tie',1)
 await roomScore('lower',1)
 await roomScore('equal',high.pp)
 await manual(high.pp-1)
 await manual(high.pp)
 assert.deepEqual(await best(),high)
 await manual(high.pp+1)
 await replay('again',1)
 assert.equal((await best()).pp,high.pp+1)
 await roomScore('higher',high.pp+2)
 assert.equal((await best()).pp,high.pp+2)
 await manual(2,true)
 assert.equal((await best()).pp,2)
 await replay('new',1)
 assert.deepEqual(await best(),high)
 await manual(null,true)
 assert.equal((await read()).participants[0].qualificationScores.length,0)
 console.log('Qualification room, replay, manual best and admin correction passed')
}

{
 const nodes=[],pendingPP=new Set(),resultSnapshot={corrections:new Set()}
 function make(tag,cls,textContent){
  const node={tag,cls,textContent,style:{},dataset:{},replaceWith(){},classList:{toggle(){}},setAttribute(k,v){this[k]=v},getBoundingClientRect:()=>({top:0}),click(){this.onclick()},append(){},appendChild(){},addEventListener(key,fn){this[key]=fn}}
  nodes.push(node)
  return node
 }
 const ed=structuredClone(edition)
 ed.qualification.A[0].alternateCharts=[{...chart('alt'),difficulty:'EXPERT'}]
 const scores=ed.participants[0].qualificationScores=[{chartId:'Q-A1',difficulty:'EXPERT',pp:200,great:1,good:0,miss:0,combo:1000}]
 const code=html.slice(html.indexOf('function qualificationStatusBadge('),html.indexOf('function renderPublicChampResults('))+html.slice(html.indexOf('function qualificationChartEntries('),html.indexOf('var champSaveQueue='))
 const render=new Script(code+';renderChampResults').runInNewContext({
  state:{admin:true},champResultsEditCode:ed.code,adminUsers:[],make,playerLink:()=>({}),qualificationSkill:()=>0,
  window:{xxSongTitles:{bind:n=>n}},pendingPP,resultSnapshot,failedPP:new Set(),markChampResultsDirty(){},api:async()=>({pp:150})
 })
 ed.participants.push({...ed.participants[0],handle:'9876',qualificationScores:[]})
 const root=make('div')
 root.querySelector=()=>nodes.find(n=>n['aria-expanded']==='true')
 render(ed,root)
 const headings=nodes.filter(n=>n.cls?.includes('qualification-toggle'))
 const lists=nodes.filter(n=>n.cls==='qualification-score-list')
 assert.ok(headings.length>=2&&lists.every(l=>l.hidden))
 headings[0].click()
 assert.equal(lists[0].hidden,false)
 const great=nodes.find(n=>n.tag==='input')
 assert.equal(great.value,'1')
 great.value='12'
 great.change()
 headings[1].click()
 assert.equal(lists[0].hidden,true)
 assert.equal(lists[1].hidden,false)
 headings[0].click()
 assert.equal(lists.filter(l=>!l.hidden).length,1)
 assert.equal(great.value,'12')
 headings[0].click()
 assert.ok(lists.every(l=>l.hidden))
 await Promise.all([...pendingPP])
 assert.equal(scores.length,1)
 assert.equal(scores[0].chartId,'Q-A1')
 assert.equal(scores[0].pp,150)
 assert.ok(!nodes.some(n=>['Keep best','Override best'].includes(n.textContent)))
 assert.deepEqual([...resultSnapshot.corrections],['["W27","123","Q-A1"]'])
 console.log('Direct Results edit for alternate difficulty passed')
}
