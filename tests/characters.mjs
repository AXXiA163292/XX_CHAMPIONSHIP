import test from 'node:test'
import assert from 'node:assert/strict'
import {characterRatings} from '../src/character-ratings.ts'

test('character voting isolates games, retries conflicts and counts each user once',async()=>{
 const data=new Map()
 let conflict=true
 const bucket={
  async get(key){return data.has(key)?{etag:'v',json:()=>JSON.parse(data.get(key))}:null},
  async put(key,value,options){
   assert.ok(options.onlyIf)
   if(conflict){conflict=false;return null}
   data.set(key,value)
   return {}
  }
 }
 const call=(user,tier,id='1',game='pjsk')=>characterRatings(new Request('https://example.org/api/user/characters?game='+game,tier===undefined?{}:{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,tier})}),bucket,user)
 assert.equal((await call(undefined,'A')).status,401)
 assert.equal((await call('a','X')).status,400)
 assert.equal((await call('a','A','04004')).status,400)
 await call('a','E')
 assert.deepEqual((await (await call('a','SSS')).json()).popular,[])
 await call('b','E')
 const result=await (await call()).json()
 assert.deepEqual(result.mine,{})
 assert.deepEqual(result.popular,[{id:'1',average:20,count:2,tier:'A'}])
 assert.equal((await call('a','S','04004','hololive')).status,400)
 assert.equal((await call('a','S','00038','hololive')).status,400)
 assert.equal((await (await call('a','S','00023','hololive')).json()).mine['00023'],'S')
 assert.equal((await (await call('a')).json()).mine['1'],'SSS')
 assert.deepEqual((await (await call('b','')).json()).popular,[])
})
