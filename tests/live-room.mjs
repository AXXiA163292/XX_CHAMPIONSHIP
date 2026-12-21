import test from 'node:test'
import assert from 'node:assert/strict'
import {LiveRoom} from '../src/live-room.ts'
import {livePage} from '../src/live-page.ts'

function join(room,identity,studio=false){
 const socket=new EventTarget(),messages=[]
 socket.send=data=>messages.push(JSON.parse(data))
 socket.close=()=>socket.dispatchEvent(new Event('close'))
 room.connect(socket,identity,studio,[])
 return {messages,send:data=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(data)})),close:socket.close}
}
test('count playback, deduplicate tabs, ignore Studio and expire at 15 seconds',t=>{
 t.mock.timers.enable({apis:['Date','setInterval'],now:100})
 const room=new LiveRoom()
 const host=join(room,'director',true),a=join(room,'web'),b=join(room,'web'),c=join(room,'app')
 assert.equal(room.count(),0)
 for(const client of [host,a,b,c])client.send({ping:true,playing:true})
 assert.equal(host.messages.at(-1).count,2)
 a.close()
 assert.equal(room.count(),2)
 t.mock.timers.tick(10000)
 for(const client of [host,b])client.send({ping:true,playing:true})
 t.mock.timers.tick(4999)
 assert.equal(room.count(),2)
 t.mock.timers.tick(1)
 assert.equal(room.count(),1)
 assert.equal(room.members.size,2)
 b.send({ping:true,playing:false})
 assert.equal(room.count(),0)
 host.close()
 b.close()
})
test('signal only between Studio and intended viewer and rejoin after replacement',t=>{
 const room=new LiveRoom()
 t.after(()=>clearInterval(room.timer))
 const a=join(room,'a'),studio=join(room,'host',true),peer=studio.messages.at(-1).join,b=join(room,'b')
 studio.send({peer,sdp:{type:'offer'}})
 assert.equal(a.messages.at(-1).sdp.type,'offer')
 assert.equal(b.messages.length,1)
 b.send({peer,sdp:{type:'offer'}})
 assert.equal(a.messages.length,3)
 a.send({peer:'fake',sdp:{type:'answer'}})
 assert.equal(studio.messages.at(-1).peer,peer)
 const next=join(room,'host',true)
 assert.equal(studio.messages.at(-1).replaced,true)
 assert.equal(next.messages.filter(m=>m.join).length,2)
})
test('both generated scripts parse and only management has the counter',()=>{
 for(const studio of [true,false]){
  const html=livePage(studio)
  assert.equal(html.includes('id="audience"'),studio)
  new Function(html.split('<script>')[1].split('</script>')[0])
 }
})
