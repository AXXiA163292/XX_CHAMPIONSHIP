import {liveArtCards} from './live-art-cards.ts'

const holoCards:Record<number,[number,string,string,boolean,string|null,string|null,number][]>= {"100001":[[13000000,"00001-3-nrml-0000-00","Tokino Sora",false,null,null,0]],"100002":[[23000100,"00002-3-nrml-0001-00","Robocosan",false,null,null,0]],"100004":[[43000500,"00004-3-nrml-0005-00","Aki Rosenthal",false,null,null,0]],"100005":[[53000600,"00005-3-nrml-0006-00","Akai Haato",false,null,null,0]],"100006":[[63000700,"00006-3-nrml-0007-00","Shirakami Fubuki",false,null,null,0]],"100007":[[73000800,"00007-3-nrml-0008-00","Natsuiro Matsuri",false,null,null,0]],"100010":[[103001000,"00010-3-nrml-0010-00","Nakiri Ayame",false,null,null,0]],"100011":[[113001100,"00011-3-nrml-0011-00","Yuzuki Choco",false,null,null,0]],"100012":[[123001200,"00012-3-nrml-0012-00","Oozora Subaru",false,null,null,0]],"100013":[[133000200,"00013-3-nrml-0002-00","AZKi",false,null,null,0]],"100014":[[143001300,"00014-3-nrml-0013-00","Ookami Mio",false,null,null,0]],"100015":[[153000300,"00015-3-nrml-0003-00","Sakura Miko",false,null,null,0]],"100016":[[163001400,"00016-3-nrml-0014-00","Nekomata Okayu",false,null,null,0]],"100017":[[173001500,"00017-3-nrml-0015-00","Inugami Korone",false,null,null,0]],"100018":[[183000400,"00018-3-nrml-0004-00","Hoshimachi Suisei",false,null,null,0]],"100019":[[193001600,"00019-3-nrml-0016-00","Usada Pekora",false,null,null,0]],"100021":[[213001700,"00021-3-nrml-0017-00","Shiranui Flare",false,null,null,0]],"100022":[[223001800,"00022-3-nrml-0018-00","Shirogane Noel",false,null,null,0]],"100023":[[233001900,"00023-3-nrml-0019-00","Houshou Marine",false,null,null,0]],"100026":[[263002100,"00026-3-nrml-0021-00","Tsunomaki Watame",false,null,null,0]],"100027":[[273002200,"00027-3-nrml-0022-00","Tokoyami Towa",false,null,null,0]],"100028":[[283002300,"00028-3-nrml-0023-00","Himemori Luna",false,null,null,0]],"100030":[[303002400,"00030-3-nrml-0024-00","Yukihana Lamy",false,null,null,0]],"100031":[[313002500,"00031-3-nrml-0025-00","Momosuzu Nene",false,null,null,0]],"100032":[[323002600,"00032-3-nrml-0026-00","Shishiro Botan",false,null,null,0]],"100034":[[343002700,"00034-3-nrml-0027-00","Omaru Polka",false,null,null,0]],"100035":[[353002800,"00035-3-nrml-0028-00","La+ Darknesss",false,null,null,0]],"100036":[[363002900,"00036-3-nrml-0029-00","Takane Lui",false,null,null,0]],"100037":[[373003000,"00037-3-nrml-0030-00","Hakui Koyori",false,null,null,0]],"100039":[[393003200,"00039-3-nrml-0032-00","Kazama Iroha",false,null,null,0]],"103001":[[30013003300,"03001-3-nrml-0033-00","Ayunda Risu",false,null,null,0]],"103002":[[30023003400,"03002-3-nrml-0034-00","Moona Hoshinova",false,null,null,0]],"103003":[[30033003500,"03003-3-nrml-0035-00","Airani Iofifteen",false,null,null,0]],"103004":[[30043003600,"03004-3-nrml-0036-00","Kureiji Ollie",false,null,null,0]],"103005":[[30053003700,"03005-3-nrml-0037-00","Anya Melfissa",false,null,null,0]],"103006":[[30063003800,"03006-3-nrml-0038-00","Pavolia Reine",false,null,null,0]],"103007":[[30073003900,"03007-3-nrml-0039-00","Vestia Zeta",false,null,null,0]],"103008":[[30083004000,"03008-3-nrml-0040-00","Kaela Kovalskia",false,null,null,0]],"103009":[[30093004100,"03009-3-nrml-0041-00","Kobo Kanaeru",false,null,null,0]],"104001":[[40013004200,"04001-3-nrml-0042-00","Mori Calliope",false,null,null,0]],"104002":[[40023004300,"04002-3-nrml-0043-00","Takanashi Kiara",false,null,null,0]],"104003":[[40033004400,"04003-3-nrml-0044-00","Ninomae Ina'nis",false,null,null,0]],"104007":[[40073004700,"04007-3-nrml-0047-00","IRyS",false,null,null,0]],"104010":[[40103004900,"04010-3-nrml-0049-00","Ouro Kronii",false,null,null,0]],"104012":[[40123005100,"04012-3-nrml-0051-00","Hakos Baelz",false,null,null,0]],"104013":[[40133005200,"04013-3-nrml-0052-00","Shiori Novella",false,null,null,0]],"104014":[[40143005300,"04014-3-nrml-0053-00","Koseki Bijou",false,null,null,0]],"104015":[[40153005400,"04015-3-nrml-0054-00","Nerissa Ravencroft",false,null,null,0]],"104016":[[40163005500,"04016-3-nrml-0055-00","Fuwawa Abyssgard",false,null,null,0]],"104017":[[40173005600,"04017-3-nrml-0056-00","Mococo Abyssgard",false,null,null,0]],"106002":[[60023005800,"06002-3-nrml-0058-00","Otonose Kanade",false,null,null,0]],"106003":[[60033005900,"06003-3-nrml-0059-00","Ichijou Ririka",false,null,null,0]],"106004":[[60043006000,"06004-3-nrml-0060-00","Juufuutei Raden",false,null,null,0]],"106005":[[60053006100,"06005-3-nrml-0061-00","Todoroki Hajime",false,null,null,0]]}
export type BroadcastCard={character:number;id:number}
export function validCharacter(value:unknown):value is number{
 return typeof value==='number'&&Number.isInteger(value)&&(value>=1&&value<=26||Object.hasOwn(holoCards,value))
}
export function catalogueCard(character:number,id:number,now=Date.now()){
 return validCharacter(character)&&Number.isSafeInteger(id)?(holoCards[character]||liveArtCards[character])?.find(c=>c[0]===id&&c[6]<=now):undefined
}
export function isTwoStar(card:NonNullable<ReturnType<typeof catalogueCard>>){
 // New catalogues carry explicit rarity. Older entries have a rarity tag in their mirror filename.
 const rarity=(card as unknown as {7?:string})[7]
 return /^\d{5}-3-/.test(card[1])||!card[3]&&(rarity!==undefined?rarity==='rarity_2':/\[2\]/.test(card[4]||''))
}
export function twoStarCards(character:number,now=Date.now()){
 return (holoCards[character]||liveArtCards[character]||[]).filter(card=>card[6]<=now&&isTwoStar(card))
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
 return selected.character>=100000?'https://cdn.holodori.dev/assets/assetbundles/img_card_full_'+card[1]+'/img_card_full_'+card[1]+'_unsquished.webp':'https://asset3.pjsekai.moe/thumbnail/chara/'+card[1]+'_normal.png'
}
export function broadcastCharacterIcon(value:unknown,artCharacter?:number){
 const card=broadcastCard(value,artCharacter)
 return card&&card.character>=100000?('https://cdn.holodori.dev/assets/assetbundles/img_chr_icon_mini_'+String(card.character-100000).padStart(5,'0')+'/img_chr_icon_mini_'+String(card.character-100000).padStart(5,'0')+'.webp'):card?'https://raw.githubusercontent.com/Sekai-World/sekai-viewer/2d2d5dc1cace22a575209c4df69f4389d8f83653/src/assets/chara_icons/chr_ts_'+card.character+'.png':null
}
