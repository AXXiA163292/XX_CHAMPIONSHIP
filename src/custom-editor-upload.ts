// File upload rules mirror the UnCh API; requests are staged individually to avoid
// holding every large file in Worker memory. New charts default to unlisted.
export const ASSETS={
 jacket:{field:'jacket_image',flag:'includes_jacket',max:7864320,extensions:['png','jpg','jpeg','webp']},
 chart:{field:'chart_file',flag:'includes_chart',max:20971520,extensions:['sus','usc','gz','json','mmws','ccmmws','unchmmws','nsld']},
 audio:{field:'audio_file',flag:'includes_audio',max:52428800,extensions:['mp3']},
 preview:{field:'preview_file',flag:'includes_preview',max:5242880,extensions:['mp3']},
 background:{field:'background_image',flag:'includes_background',max:15728640,extensions:['png']}
} as const
export type AssetKind=keyof typeof ASSETS
export type StagedAsset={kind:AssetKind;name:string;size:number;type:string}
export const isAssetKind=(v:unknown):v is AssetKind=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(ASSETS,v)
export function assetName(kind:AssetKind,name:string){
 // Multipart filenames must not introduce new headers.
 const ext=name.split('.').pop()?.toLowerCase()||''
 if(!(ASSETS[kind].extensions as readonly string[]).includes(ext))throw Error('Unsupported '+kind+' file extension.')
 return kind+'.'+ext
}
export function nextCustomSongId(ids:unknown[]){
 const max=ids.map(String).filter(id=>/^60\d{3}$/.test(id)).reduce((n,id)=>Math.max(n,Number(id)),60000)
 if(max>=60999)throw Error('No remaining automatic 60xxx IDs. Enter an ID manually.')
 return String(max+1)
}
export function normalizedCreate(raw:Record<string,unknown>){
 const result:Record<string,unknown>={status:'UNLISTED'}
 for(const key of ['title','artists','author'] as const){
  const value=typeof raw[key]==='string'?String(raw[key]).trim():''
  if(!value||value.length>50)throw Error('Enter '+key+' (1–50 characters).')
  result[key]=value
 }
 const rating=Number(raw.rating)
 if(!Number.isInteger(rating)||rating<1||rating>999)throw Error('Invalid rating.')
 result.rating=rating
 const difficulty=String(raw.difficulty||'').toLowerCase()
 if(!['easy','normal','hard','expert','master','append','other'].includes(difficulty))throw Error('Choose a difficulty.')
 result.difficulty=difficulty
 if(raw.status==='PRIVATE')result.status='PRIVATE'
 const description=typeof raw.description==='string'?raw.description.trim():''
 if(!description||description.length>1000)throw Error('Description must have 1–1000 characters.')
 result.description=description
 return result
}
export function editableAssets(mode:'create'|'edit',kind:AssetKind){
 return (mode==='create'||mode==='edit')&&isAssetKind(kind)
}
export function requiredAssets(mode:'create'|'edit',assets:StagedAsset[]){
 return mode==='create'?(['jacket','chart','audio'] as const).every(k=>assets.some(a=>a.kind===k)):assets.length>0&&assets.every(a=>editableAssets(mode,a.kind))
}
export function multipartParts(boundary:string,metadata:Record<string,unknown>,assets:StagedAsset[]){
 const enc=new TextEncoder()
 const start=enc.encode('--'+boundary+'\r\nContent-Disposition: form-data; name="data"\r\n\r\n'+JSON.stringify(metadata)+'\r\n')
 const files=assets.map(asset=>({asset,header:enc.encode('--'+boundary+'\r\nContent-Disposition: form-data; name="'+ASSETS[asset.kind].field+'"; filename="'+asset.name+'"\r\nContent-Type: application/octet-stream\r\n\r\n')}))
 const end=enc.encode('--'+boundary+'--\r\n'),newline=enc.encode('\r\n')
 return {start,files,end,newline,length:start.byteLength+end.byteLength+files.reduce((n,f)=>n+f.header.byteLength+f.asset.size+newline.byteLength,0)}
}
