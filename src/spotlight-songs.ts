import {linkedCustomSong} from './custom-song-id.ts'
import type {ChampionshipEdition,ChampionshipChartAlternate} from './championship.ts'
import {unchChartId,descriptionValues} from './custom-editor-fields.ts'
import {championshipReleased,judgmentConstant} from './sheets.ts'

export function spotlightCharts(editions:ChampionshipEdition[],slots:(ed:ChampionshipEdition)=>number,admin=false){
 const charts=new Map<string,ChampionshipChartAlternate>()
 for(const ed of editions){
  if(!ed.active)continue
  const count=slots(ed)
  const sets=[ed.qualification.A,ed.qualification.B]
  const selected=admin?[...sets.flat(),...ed.groupStage.A,...ed.groupStage.B,...ed.finalsCharts.standard,...ed.finalsCharts.upper,...ed.finalsCharts.middle,...ed.finalsCharts.lower]:sets.flatMap(set=>set.slice(0,count))
  for(const song of selected)for(const chart of [song,...song.alternateCharts||[]]){
   const key=unchChartId(chart.url)
   if(key)charts.set(key,{...chart,jacketUrl:chart.jacketUrl||song.jacketUrl,title:chart.title||song.title})
  }
 }
 return charts
}

export function spotlightSongs([headers,...rows]:string[][],charts:ReturnType<typeof spotlightCharts>,admin=false){
 const songs=Object.assign(new Map<string,Record<string,string>>(),{reservedLinks:new Set<string>()})
 const modes:Record<string,string>={easy:'ez',normal:'nm',hard:'hr',expert:'ex',master:'ms',append:'ap'}
 for(const row of rows){
  const get=(k:string)=>{const v=row[headers.indexOf(k)]?.trim()||'';return v==='-'||v.startsWith('#')?'':v}
  const id=get('id'),input=get('input'),key=unchChartId(input),chart=charts.get(key||'')
  const ranked=/^true$/i.test(get('Ranked'))
  if(/^X/i.test(id)&&key)songs.reservedLinks.add(key)
  if(!/^X/i.test(id)||!key||(!admin&&(!ranked||!championshipReleased(id,get('privacy'),!!chart))))continue
  const jacket=get('jacketUrl')||chart?.jacketUrl,title=get('romanizedTitle')||get('title_jp')||get('title_en')||get('title')||chart?.title
  const d=modes[(get('difficultyOverride')||get('difficulty')||chart?.difficulty||'').toLowerCase()]
  const level=Number(get('playLevel')||chart?.rating)
  if(!d||!(level>0)||!linkedCustomSong(id)&&(!title||!jacket?.startsWith('https://')))continue
  const song:Record<string,string>=songs.get(id)||{id,row:'2',displayTitle:title||'',title:get('title')||chart?.title||title||'',jacketUrl:jacket||'',displayCreatorArtist:get('artist')||chart?.artists||'',audioPreLink:get('audioPreLink')||chart?.previewUrl||''}
  const desc=get('description')||chart?.description||'',info=descriptionValues(desc)
  song.bpm=get('bpm')||info.bpm||'';song.gameLength=get('gameLength')||info.length||''
  const tier=get('Judgement_en')||info.judgment||'',plus=/^true$/i.test(get('IsPlus')||String(chart?.isPlus))
  Object.assign(song,{[d+'LevelLink']:input,[d+'PlayLevel']:String(level),[d+'IsPlus']:String(plus),[d+'RankedEligible']:String(ranked),[d+'Privacy']:get('privacy'),[d+'Charters']:get('charter')||chart?.author||'',[d+'TotalNoteCount']:String(get('TotalNoteCount')||chart?.noteCount||info.combo||''),[d+'Judgment_en']:tier?tier+'**':'',[d+'Ranked']:String(judgmentConstant(level,tier.replace(/\*+$/,''),d as 'ms',plus)??level+(plus ? 0.5 : 0))})
  for(const k of ['title_en','title_jp','translatedTitle','romanizedTitle','intro','trivia','romajiLyrics','japaneseLyrics','englishLyrics','koreanLyrics','romanjaLyrics','chineseLyrics','pinyinLyrics'])if(get(k))song[k]=get(k)
  songs.set(id,song)
 }
 return songs
}
