import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {renderSitePage,DEFAULT_SITE_CONFIG} from '../src/frontend.ts'

test('Game cards loads and highlights each PJSK character independently, including after Hololive',async()=>{
 const html=renderSitePage({base:'https://test',config:DEFAULT_SITE_CONFIG})
 const buttons=[], requests=[]
 const nodes={artCharacter:{add(){}},artCharacterIcons:{children:buttons,append:b=>buttons.push(b)},artCardGrid:{replaceChildren(){}},artCardStatus:{}}
 const ctx={
  $:id=>nodes[id],make:()=>({dataset:{},style:{},append(){},setAttribute(k,v){this[k]=v}}),
  Option:class {},favoriteVocalistIconBase:'icons/',holoCharacterIcon:id=>id,holoCharacterAssets:{Test:'123'},
  holoArtCards:[[1,'123-a']],artBrowseRequest:0,artCardLoaded:0,renderArtCards(){},
  api:async url=>{requests.push(url);return [url]}
 }
 runInNewContext(html.match(/const artCharacters=\[[^\n]+?\]/)[0]+';'+html.slice(html.indexOf("let holoArtCharacter="),html.indexOf('function artCardThumb('))+html.slice(html.indexOf('async function loadArtCards('),html.indexOf('var artAvatarMode=')),ctx)
 assert.equal(buttons.length,27)
 for(const i of [...Array(26).keys(),26,0]){
  await buttons[i].onclick()
  assert.deepEqual(buttons.filter(b=>b['aria-pressed']==='true'),[buttons[i]])
  if(i===26)assert.equal(ctx.artCards[0][1],'123-a')
  else {
   assert.equal(nodes.artCharacter.value,String(i+1))
   assert.equal(requests.at(-1),'/api/live-art/cards?character='+(i+1))
   assert.equal(ctx.artCardLoaded,i+1)
  }
 }
})
