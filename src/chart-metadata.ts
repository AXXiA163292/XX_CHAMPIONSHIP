// The packed catalog reserves directory entry 1 for the optional measurement table.
// Normal catalog and score requests never parse the full table.
export const metricFields=["songSeconds","lastNoteSeconds","totalNoteCount","tap","flick","trace","holdStart","holdEnd","holdTick","hiddenTick","bpmMin","bpmMax","skill1Start","skill1End","skill1Seconds","skill1Notes","skill1Weight","skill2Start","skill2End","skill2Seconds","skill2Notes","skill2Weight","skill3Start","skill3End","skill3Seconds","skill3Notes","skill3Weight","skill4Start","skill4End","skill4Seconds","skill4Notes","skill4Weight","skill5Start","skill5End","skill5Seconds","skill5Notes","skill5Weight","skill6Start","skill6End","skill6Seconds","skill6Notes","skill6Weight","feverChanceStart","feverChanceEnd","feverChanceSeconds","feverChanceNotes","feverChanceWeight","feverStart","feverEnd","feverSeconds","feverNotes","feverWeight"] as const
export type Measurements=Partial<Record<typeof metricFields[number],number>>
export function chartMeasurements(rows:string[][]){
 const result=new Map<string,Measurements>()
 const [header,...values]=rows
 if(!header||header.slice(0,4).join()!=='source,songId,difficulty,chartKey')return result
 const fields=metricFields.map(field=>[field,header.indexOf(field)] as const)
 for(const row of values){
  const [kind,id,mode,key]=row
  if(!kind||!mode||!['official','custom'].includes(kind)||!id||!key||!/^(ez|nm|hr|ex|ms|ap)$/.test(mode))continue
  const metrics:Measurements={}
  for(const [field,i] of fields){
   const raw=row[i]?.trim().replace(',','.')
   if(!raw||!/^\d+(?:\.\d+)?$/.test(raw))continue
   const value=Number(raw)
   if(Number.isFinite(value)&&value<=100000&&(!field.endsWith('Weight')||value<=100))metrics[field]=value
  }
  if(!metrics.totalNoteCount||!Number.isSafeInteger(metrics.totalNoteCount))continue
  if([metrics.tap,metrics.flick,metrics.trace,metrics.holdStart,metrics.holdEnd,metrics.holdTick,metrics.hiddenTick].reduce<number>((n,v)=>n+(v??NaN),0)!==metrics.totalNoteCount)continue
  result.set([kind,id,mode,key].join('/'),metrics)
 }
 return result
}
export function attachMeasurements(song:Record<string,string>,custom:boolean,lookup:Map<string,Measurements>,table:Record<string,Measurements>){
 for(const d of ['ap','ms','ex','hr','nm','ez']){
  if(!Number(song[d+'PlayLevel']))continue
  const key=custom?song[d+'ChartData']?.split('/').pop():[song.id,d,song[d+'TotalNoteCount']].join(':')
  const m=lookup.get([custom?'custom':'official',song.id,d,key].join('/'))
  if(!m)continue
  table[song.id+'/'+d]=m
  song[d+'Measurements']=JSON.stringify(m)
 }
}
