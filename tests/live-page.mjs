import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {livePage} from '../src/live-page.ts'
for(const studio of [true,false]){
 const html=livePage(studio)
 const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
 assert.equal(scripts.length,1)
 new Script(scripts[0][1])
 assert.ok(html.includes('const studio='+studio))
 assert.ok(html.includes('mountLiveReplay'))
 assert.ok(html.includes('syncLiveReplay'))
 assert.ok(html.includes('musicVolume'))
 assert.ok(html.includes('move.onclick'))
 assert.ok(html.includes('disposeLivePlayer'))
}
console.log('Live Studio and spectator script syntax passed')
