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
await replace('src/frontend.ts',/^const holoArtCards=.*;$/m,'const holoArtCards='+JSON.stringify(art)+';')
await replace('src/live-card-selection.ts',/^const holoCards:.*$/m,'const holoCards:Record<number,[number,string,string,boolean,string|null,string|null,number][]>= '+JSON.stringify(groups))
await replace('src/site-shell.ts',/;\[\[10\d{4},[^\n]*?\.forEach\(\(\[id,name\]\)=>character\.append\(new Option\('Hololive · '\+name,String\(id\)\)\)\)/,';'+JSON.stringify(characters.map(x=>[100000+Number(x.data.assetId),x.data.nameEng]))+".forEach(([id,name])=>character.append(new Option('Hololive · '+name,String(id))))")
