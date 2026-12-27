import {liveArtCards} from './live-art-cards.ts'

export type BroadcastCard={character:number;id:number}
export function validCharacter(value:unknown):value is number{
 return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=26
}
export function catalogueCard(character:number,id:number,now=Date.now()){
 return validCharacter(character)&&Number.isSafeInteger(id)?liveArtCards[character]?.find(c=>c[0]===id&&c[6]<=now):undefined
}
export function isTwoStar(card:NonNullable<ReturnType<typeof catalogueCard>>){
 // New catalogues carry explicit rarity. Older entries have a rarity tag in their mirror filename.
 const rarity=(card as unknown as {7?:string})[7]
 return !card[3]&&(rarity!==undefined?rarity==='rarity_2':/\[2\]/.test(card[4]||''))
}
export function twoStarCards(character:number,now=Date.now()){
 return (liveArtCards[character]||[]).filter(card=>card[6]<=now&&isTwoStar(card))
}
export function broadcastCard(value: unknown,artCharacter?:number,now=Date.now()):BroadcastCard|null{
 if(!value||typeof value!=='object')return null
 const {character,id}=value as BroadcastCard
 if(!validCharacter(character)||!Number.isSafeInteger(id)||validCharacter(artCharacter)&&artCharacter!==character)return null
 const card=catalogueCard(character,id,now)
 return card&&isTwoStar(card)?{character,id}:null
}
export function broadcastCardImage(value:unknown,artCharacter?:number){
 const selected=broadcastCard(value,artCharacter)
 if(!selected)return null
 const card=catalogueCard(selected.character,selected.id)!
 return 'https://asset3.pjsekai.moe/thumbnail/chara/'+card[1]+'_normal.png'
}
export function broadcastCharacterIcon(value:unknown,artCharacter?:number){
 const card=broadcastCard(value,artCharacter)
 return card?'https://raw.githubusercontent.com/Sekai-World/sekai-viewer/2d2d5dc1cace22a575209c4df69f4389d8f83653/src/assets/chara_icons/chr_ts_'+card.character+'.png':null
}
