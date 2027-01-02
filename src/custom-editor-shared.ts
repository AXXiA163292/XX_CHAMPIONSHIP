import {customSongGroupId} from './custom-song-id.ts'
import {sheetColumn} from './custom-editor-fields.ts'

// These describe the audio/song, not the playable chart. Chart IDs, ranking,
// difficulty, plus, judgments, notes, chart timing and remote edits stay local.
export const SHARED_SONG_FIELDS=['title_jp','title_en','romanizedTitle','translatedTitle','intro','trivia','creatorArtist_en','lyricist_en','composer_en','arranger_en','unit','fullLength','type','romajiLyrics','japaneseLyrics','englishLyrics','koreanLyrics','romanjaLyrics','pinyinLyrics','chineseLyrics'] as const
const shared=new Set<string>(SHARED_SONG_FIELDS)
export const isSharedSongField=(key:string)=>shared.has(key)
export type SharedRow={row:number;xx:boolean;headers:unknown[];fields:Record<string,string>;formulas:unknown[]}
const clean=(v:unknown)=>String(v??'').trim()
const present=(v:unknown)=>{const s=clean(v);return s==='-'||/^#(?:N\/A|REF!|VALUE!|ERROR!|DIV\/0!)/i.test(s)?'':s}
export const formulaCell=(v:unknown)=>String(v??'').startsWith('=')
export const sharedRows=(rows:SharedRow[],id:string)=>rows.filter(r=>customSongGroupId(r.fields.id)===customSongGroupId(id)).sort((a,b)=>Number(a.xx)-Number(b.xx)||a.row-b.row)
const column=(r:SharedRow,key:string)=>r.headers.findIndex(h=>clean(h)===key)
export function sharedSongState(rows:SharedRow[]){
 const fields:Record<string,string>={},lockedFields:string[]=[]
 for(const key of SHARED_SONG_FIELDS){
  const available=rows.filter(r=>column(r,key)>=0)
  const manual=available.filter(r=>!formulaCell(r.formulas[column(r,key)]))
  fields[key]=[...manual,...available].map(r=>present(r.fields[key])).find(Boolean)||''
  if(!manual.length)lockedFields.push(key)
 }
 return {fields,lockedFields}
}
export function splitSongChanges(changes:Record<string,unknown>){
 const song:Record<string,unknown>={},chart:Record<string,unknown>={}
 for(const [key,value] of Object.entries(changes))(isSharedSongField(key)?song:chart)[key]=value
 return {song,chart}
}
export function sharedSongUpdates(rows:SharedRow[],changes:Record<string,unknown>){
 const updates:{row:number;xx:boolean;column:string;value:string}[]=[]
 for(const [key,value] of Object.entries(changes)){
  if(!isSharedSongField(key)||typeof value!=='string'||value.length>20000)throw Error('Invalid shared song field: '+key)
  const writable=rows.filter(r=>column(r,key)>=0&&!formulaCell(r.formulas[column(r,key)]))
  if(!writable.length&&rows.length)throw Error(key+' has no writable song metadata cell.')
  for(const r of writable){
   // An explicit clear clears all manual copies; never overwrite a formula.
   if(String(r.fields[key]??'')!==value)updates.push({row:r.row,xx:r.xx,column:sheetColumn(column(r,key)),value})
  }
 }
 return updates
}
