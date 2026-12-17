import {songRoute} from '../src/songs.ts'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.caches={default:{match:async()=>null,put:async()=>{}}}
fs.writeFileSync('site.html',renderSitePage({base:'https://test.local',config:DEFAULT_SITE_CONFIG,hasIcon:true,hasSocialCard:true}))
const realFetch=fetch
globalThis.fetch=async (url,options)=>{
 const res=await realFetch(url,options)
 const host=new URL(url).hostname
 if(host!=='docs.google.com')console.log(host,res.status,res.headers.get('Content-Type'),res.headers.has('location')?new URL(res.headers.get('location'),url).hostname:'')
 return res
}
const result={}
await Promise.all(['official','custom'].map(async kind=>{
 const query=async (suffix='')=>songRoute(new URL('https://test.local/api/songs?kind='+kind+suffix))
 const list=await (await query()).json()
 console.log(kind,list.length)
 assert.ok(list.length>2)
 const samples=kind==='official'?[list.find(s=>s.id==='1'),list.find(s=>s.id==='450')]:[list.find(s=>s.displayTitle==='Reblossia'&&s.msPrivacy==='Public'),list.find(s=>s.apPrivacy==='Public')]
 result[kind]=samples
 await Promise.all(samples.map(async s=>{
  assert.ok(s)
  const detail=await (await query('&row='+s.row)).json()
  assert.equal(s.displayTitle,detail.displayTitle)
  if(kind==='official'){
    assert.ok(detail.msChartSvg)
    if(s.id==='1'){
      const fallback=await query('&row='+s.row+'&cover=1')
      console.log('Cover fallback',fallback.status,fallback.headers.get('Content-Type'))
      assert(fallback.ok)
      const image=await fetch(detail.msChartSvg)
      console.log('Official SVG',image.status)
      if(image.ok)fs.writeFileSync('official.svg',await image.text())
    }
  }
  if(kind==='custom')assert.ok(detail.msChartData||detail.apChartData)
  result[kind+s.row]=detail
 }))
 const d=await query('&row='+samples[0].row+'&chart=ms')
 console.log(kind,'chart response',d.status)
 if(d.ok)fs.writeFileSync(kind+'.bin',Buffer.from(await d.arrayBuffer()))
}))
fs.writeFileSync('fixtures.json',JSON.stringify(result))

import {previewAsset} from '../src/preview-assets.ts'
for(const key of ['skin1','skin2','sfx1','sfx2','particles'])fs.writeFileSync(key+'.json',await previewAsset(key).text())
