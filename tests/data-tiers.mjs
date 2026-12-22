import vm from 'node:vm'
import assert from 'node:assert/strict'
import {songScript} from '../src/songs-ui.ts'
new vm.Script(songScript)
const context=vm.createContext({})
const start=songScript.indexOf('const judgementLabels='),end=songScript.indexOf('let externalEntry=',start)
vm.runInContext(songScript.slice(start,end)+';globalThis.options=judgementOptions;globalThis.rank=judgementResultRank;globalThis.key=judgementKey;',context)
assert.deepEqual(Array.from(context.options(),x=>x[1]),['Top+','Top','High','Appropriate','Lower','Last Place','Lowest-','Unclear'])
assert.deepEqual(['Lowest-','Top+','Unclear','High','Top','Last Place','Appropriate','Lower'].sort((a,b)=>context.rank(a)-context.rank(b)),['Unclear','Top+','Top','High','Appropriate','Lower','Last Place','Lowest-'])
assert.equal(context.key('Top+ *'),'top+');assert.equal(context.rank('Unclear*'),0)
assert.ok(songScript.includes('switcher.append(toggle)'))
assert.ok(!songScript.includes('controls.prepend(toggle)'))
console.log('Data tier ordering, selector order and inline filter toggle: PASS')
