import {readFile,writeFile} from 'node:fs/promises'
const get=async name=>{const r=await fetch('https://raw.githubusercontent.com/HolodoriDB/holodori-db-eng-diff/main/'+name+'.json');if(!r.ok)throw Error(name+' '+r.status);return r.json()}
const [cards,characters]=await Promise.all([get('Card'),get('Character')])
if(cards.length<200||characters.length<50)throw Error('Incomplete Hololive catalogue')
const names=Object.fromEntries(characters.map(x=>[x.id,x.data.nameEng]))
const art=[],groups={}
for(const x of cards){const d=x.data,rarity=Number(d.rarity.slice(-1)),ch=100000+Number(d.characterId.slice(4)),name=names[d.characterId]||d.characterId
if(rarity===3)(groups[ch]??=[]).push([Number(d.assetId.replace(/\D/g,'')),d.assetId,name,false,null,null,0])
else art.push([x.id,d.assetId,name,false,null,null,0])
}
async function replace(path,pattern,value){const file=new URL('../'+path,import.meta.url),old=await readFile(file,'utf8');if(!pattern.test(old))throw Error('Missing catalogue in '+path);await writeFile(file,old.replace(pattern,()=>value))}
const playable=new Set(art.map(card=>card[1].slice(0,5)))
for(const key of Object.keys(groups))if(!playable.has(String(Number(key)-100000).padStart(5,'0')))delete groups[key]
await replace('src/profile-game-art.ts',/^export const holoArtCards:.*$/m,'export const holoArtCards:[string,string,string,boolean,string|null,string|null,number][]= '+JSON.stringify(art))
await replace('src/frontend.ts',/^const holoCharacterAssets=.*;$/m,'const holoCharacterAssets='+JSON.stringify(Object.fromEntries(characters.filter(x=>playable.has(String(x.data.assetId).padStart(5,'0'))).map(x=>[x.data.nameEng,String(x.data.assetId).padStart(5,'0')])) )+';')
await replace('src/live-card-selection.ts',/^const holoCards:.*$/m,'const holoCards:Record<number,[number,string,string,boolean,string|null,string|null,number][]>= '+JSON.stringify(groups))

