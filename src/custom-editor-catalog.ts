import {customSongGroupId} from './custom-song-id.ts'
import {descriptionValues,sheetColumn} from './custom-editor-fields.ts'
export const adminCatalogColumns=['id','input','title','title_en','title_jp','romanizedTitle','translatedTitle','title_kr','title_cn','title_tc','artist','charter','difficulty','difficultyOverride','playLevel','privacy','Ranked','IsPlus','jacketUrl','audioLink','audioPreLink','publishedAt','releasedAt','bpm','gameLength','Length','TotalNoteCount','Judgement_en','Elements_en','staffPick','description','unit','type'] as const
const valid=(value:unknown)=>{const s=String(value??'').trim();return !s||s==='-'||/^#(?:N\/A|REF!|VALUE!|ERROR!|DIV\/0!)/i.test(s)?'':s}
const url=(value:unknown)=>/^https:\/\//i.test(String(value??''))?String(value):''
const modes:Record<string,string>={easy:'ez',ez:'ez',normal:'nm',nm:'nm',hard:'hr',hr:'hr',expert:'ex',ex:'ex',master:'ms',ms:'ms',append:'ap',ap:'ap'}
export function adminColumnPlan(headers:unknown[]){
 return adminCatalogColumns.flatMap(key=>{const index=headers.findIndex(h=>String(h).trim().toLowerCase()===key.toLowerCase());return index<0?[]:[{key,range:sheetColumn(index)+'2:'+sheetColumn(index)}]})
}
export function adminColumnRows(plan:{key:string}[],values:unknown[][][]){
 const length=Math.max(0,...values.map(v=>v.length))
 return Array.from({length},(_,i)=>({row:i+2,fields:Object.fromEntries(plan.map((p,j)=>[p.key,valid(values[j]?.[i]?.[0])]))}))
}
type Song=Record<string,unknown>&{id:string;_adminKey:string;_adminRows:Record<string,number>;_catalogKind:'custom';row:number}
export function buildAdminCatalog(rows:{row:number;fields:Record<string,string>}[]){
 const byId=new Map<string,Song[]>(),songs:Song[]=[]
 for(const {row,fields:f} of rows){
  if(!f.input)continue
  const sourceId=f.id||'row-'+row,id=customSongGroupId(sourceId),desc=descriptionValues(f.description||'')
  const mode=[f.difficultyOverride,f.difficulty,...(f.description||'').matchAll(/(?:^|\n)\s*(?:Difficulty\s*[•:]|Custom Tags\s*:)\s*(\w+)/ig)].map(v=>Array.isArray(v)?v[1]:v).map(v=>modes[String(v||'').toLowerCase()]).find(Boolean)||'other'
  const group=byId.get(id)||[];let song=group.find(s=>!s._adminRows[mode])
  if(!song){song={id,_adminKey:'admin-'+row,_adminRows:{},_catalogKind:'custom',row};group.push(song);byId.set(id,group);songs.push(song)}
  const title=f.romanizedTitle||f.title_jp||f.title_en||f.title
  if(!song.displayTitle||song.displayTitle===song.id)song.displayTitle=title||song.id
  for(const [key,value] of Object.entries({jacketUrl:url(f.jacketUrl),displayCreatorArtist:f.artist,translatedTitle:f.translatedTitle,title_kr:f.title_kr,title_cn:f.title_cn,title_tc:f.title_tc,romanizedTitle:f.romanizedTitle,title_en:f.title_en,title_jp:f.title_jp,audioLink:url(f.audioLink),audioPreLink:url(f.audioPreLink),publishedAt:f.publishedAt,releasedAt:f.releasedAt,bpm:desc.bpm||f.bpm,gameLength:desc.length||f.gameLength||f.Length,unit:f.unit,type:f.type}))if(value&&!song[key])song[key]=value
  song._adminRows[mode]=row
   if(sourceId!==id)song[mode+'SourceId']=sourceId
  Object.assign(song,Object.fromEntries(Object.entries({PlayLevel:Number(f.playLevel)>0?f.playLevel:'–',LevelLink:f.input,Charters:f.charter,Privacy:f.privacy,RankedEligible:String(/^true$/i.test(f.Ranked)),IsPlus:String(/^(true|1)$/i.test(f.IsPlus)),PublishedAt:f.publishedAt,TotalNoteCount:desc.combo||f.TotalNoteCount,Judgment_en:/^X/i.test(f.id)&&f.Judgement_en&&f.Judgement_en!=='-'?f.Judgement_en:desc.judgment||f.Judgement_en,Elements_en:desc.elements||f.Elements_en,StaffPick:f.staffPick}).map(([key,value])=>[mode+key,value||''])))
 }
 return songs
}
