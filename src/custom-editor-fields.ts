// Admin custom metadata editing. Only the server may choose the spreadsheet and columns.
export const CUSTOM_EDITOR_SHEET = '1Fpp_sJbGjuKxUAcWhZOM1YqHJJrUHTWE56lO4dthhak'
export const SHEET_FIELDS = ['id','Ranked','title_jp','title_en','romanizedTitle','translatedTitle','intro','trivia','creatorArtist_en','lyricist_en','composer_en','arranger_en','unit','fullLength','gameLength','type','bpm','TotalNoteCount','Judgement_en','Elements_en','Length','IsPlus','romajiLyrics','japaneseLyrics','englishLyrics','koreanLyrics','romanjaLyrics','pinyinLyrics','chineseLyrics','difficultyOverride'] as const
export const CREATION_SHEET_FIELDS = SHEET_FIELDS.filter(k=>!['id','bpm','TotalNoteCount','Elements_en','Length'].includes(k))
export const validSongId=(value:unknown):value is string=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/.test(value)
export const DESCRIPTION_FIELDS = {combo:'Combo',bpm:'BPM',length:'Length',judgment:'Judgment',elements:'Elements'} as const
export type DescriptionField = keyof typeof DESCRIPTION_FIELDS
const patterns:Record<DescriptionField,RegExp> = {
 combo:/^(\s*Combo\s*[•:]\s*)(.*)$/i,
 bpm:/^(\s*BPM\s*[•:]\s*)(.*)$/i,
 length:/^(\s*Length\s*[•:]\s*)(.*)$/i,
 judgment:/^(\s*Judg(?:e)?ment\s*[•:]\s*)(.*)$/i,
 elements:/^(\s*Elements\s*[•:]\s*)(.*)$/i
}
export function descriptionValues(description:string){
 const result:Partial<Record<DescriptionField,string>>={}
 for(const line of description.split(/\r?\n/))for(const key of Object.keys(patterns) as DescriptionField[]){const match=line.match(patterns[key]);if(match&&!(key in result))result[key]=match[2].trim()}
 return result
}
export function updateDescription(description:string, changes:Partial<Record<DescriptionField,string>>,convert:boolean){
 const lines=description.split(/\r?\n/),newline=description.includes('\r\n')?'\r\n':'\n'
 const missing:DescriptionField[]=[]
 for(const key of Object.keys(DESCRIPTION_FIELDS) as DescriptionField[]){
  if(!(key in changes))continue
  const value=String(changes[key]??'').trim()
  if(!value||/[\r\n]/.test(value))throw new Error('Invalid '+DESCRIPTION_FIELDS[key])
  if(key==='combo'&&!/^[1-9]\d*$/.test(value))throw new Error('Combo must be a positive whole number.')
  if(key==='length'&&!/^\d+:[0-5]\d(?:\.\d+)?$/.test(value))throw new Error('Length must be m:ss.')
  const matches=lines.map((l,i)=>patterns[key].test(l)?i:-1).filter(i=>i>=0)
  if(matches.length>1)throw new Error('Multiple '+DESCRIPTION_FIELDS[key]+' lines. Resolve them before saving.')
  if(matches.length===1){const i=matches[0];lines[i]=lines[i].replace(patterns[key],(_,prefix)=>prefix+value)}
  else if(convert){if(lines.length===1&&!lines[0])lines.length=0;lines.push(DESCRIPTION_FIELDS[key]+' • '+value)}
  else missing.push(key)
 }
 const text=lines.join(newline)
 if(text.length>1000)throw new Error('UnCh descriptions are limited to 1000 characters.')
 return {text,missing}
}
export function unchChartId(input:string){
 try{const u=new URL(input);if(u.origin!=='https://untitledcharts.com')return null;return u.pathname.match(/^\/levels\/UnCh-([a-f0-9]{32})\/?$/i)?.[1]?.toLowerCase()||null}catch{return null}
}
export function sheetColumn(n:number){let c='';for(n++;n;n=Math.floor((n-1)/26))c=String.fromCharCode(65+(n-1)%26)+c;return c}

// Reuse the loaded championship chart. Never replace a formula or a manual value.
export function missingChartFields(chart:Record<string,unknown>,headers:unknown[],cells:unknown[],changes:Record<string,unknown>={}){
 const info=descriptionValues(String(chart.description||''))
 const media=(v:unknown)=>typeof v==='string'&&/^https:\/\/cdn\.untitledcharts\.com\/[a-f0-9/]+$/i.test(v)?v:''
 const notes=Number(chart.noteCount||info.combo?.replace(/,/g,''))
 const values:Record<string,string|number>={
  jacketUrl:media(chart.jacketUrl),audioPreLink:media(chart.previewUrl),
  TotalNoteCount:Number.isSafeInteger(notes)&&notes>0?notes:0,bpm:info.bpm||'',gameLength:info.length||''
 }
 return Object.entries(values).flatMap(([key,value])=>{
  const index=headers.findIndex(h=>String(h).trim()===key)
  return value&&index>=0&&!(key in changes)&&!String(cells[index]??'').trim()?[{index,value}]:[]
 })
}

import type {ChampionshipChart} from './championship.ts'

// Only link alternates to an unambiguous, already registered championship song.
export function missingAlternates(songs:ChampionshipChart[],xx:unknown[][],regular:unknown[][]){
 const key=(value:unknown)=>unchChartId(String(value))||String(value??'').trim().toLowerCase()
 const known=new Set([...xx,...regular].map(row=>key(row[2])))
 const owners=new Map<string,Set<string>>()
 for(const row of xx.slice(1)){
  const id=String(row[0]??'').trim(),url=key(row[2])
  if(!validSongId(id)||!/^X/i.test(id)||!url)continue
  if(!owners.has(url))owners.set(url,new Set())
  owners.get(url)!.add(id)
 }
 const plans=new Map<string,{songId:string;chart:ChampionshipChart}>()
 const conflicts=new Set<string>()
 for(const song of songs){
  const ids=owners.get(key(song.url))
  if(ids?.size!==1)continue
  const [songId]=ids
  for(const chart of song.alternateCharts??[]){
   const chartId=unchChartId(chart.url)
   if(!chartId||known.has(chartId)||!chart.difficulty||!Number(chart.rating)||!chart.title)continue
   if(plans.has(chartId)&&plans.get(chartId)!.songId!==songId)conflicts.add(chartId)
   plans.set(chartId,{songId,chart})
  }
 }
 for(const id of conflicts)plans.delete(id)
 return plans
}
