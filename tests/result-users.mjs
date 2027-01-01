import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'

test('qualification directory prompt waits for membership, confirms and hides across editions',async()=>{
 const html=renderSitePage({base:'https://test',config:DEFAULT_SITE_CONFIG})
 const buttons=[], calls=[], row={appendChild:b=>buttons.push(b)}, event={preventDefault(){},stopPropagation(){}}
 const ctx={
  state:{admin:false},adminUsers:[{handle:'123',displayName:'Same'}],
  document:{querySelectorAll:()=>buttons},make:()=>({dataset:{},style:{},setAttribute(){}}),
  confirm:()=>false,alert:assert.fail,publicDirectoryPromise:{},publicDirectoryAt:10,
  renderUserDirectory:()=>ctx.refreshResultUserButtons(),syncUserSelects(){},
  api:async(path,options)=>{const user=JSON.parse(options.body);calls.push([path,options.method,user]);return {user}}
 }
 runInNewContext(html.slice(html.indexOf('var resultDirectoryHandles='),html.indexOf('function qualificationSkill(')),ctx)
 const add=handle=>ctx.appendResultUserButton(row,{handle,displayName:'Same'})
 add('456')
 assert.equal(buttons.length,0)
 ctx.state.admin=true
 add('123');add('456');add('456')
 assert.ok(buttons.every(b=>b.hidden))
 ctx.refreshResultUserButtons()
 assert.deepEqual(buttons.map(b=>b.hidden),[true,false,false])
 await buttons[1].onclick(event)
 assert.equal(calls.length,0)
 ctx.confirm=()=>true
 await buttons[1].onclick(event)
 assert.deepEqual(calls,[['/api/admin/users','POST',{handle:'456',displayName:'Same'}]])
 assert.ok(buttons.every(b=>b.hidden))
 assert.equal(ctx.publicDirectoryPromise,null)
 assert.equal(ctx.adminUsers.length,2)
})
