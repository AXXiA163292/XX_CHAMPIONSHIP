// Plain text copied from Google Sheets. Match columns by headers instead of
// assuming each player's workbook has an identical layout.
export const sheetPasteScript=String.raw`
function splitSheetRows(text){
 const rows=[];let row=[],cell='',quoted=false;
 function finishCell(){row.push(cell);cell=''}
 function finishRow(){finishCell();rows.push(row);row=[]}
 text=String(text||'').replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'&&(quoted||!cell)){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
  else if(!quoted&&c==='\t')finishCell();
  else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;finishRow()}
  else cell+=c;
 }
 if(cell||row.length)finishRow();
 return rows;
}
function parseSheetsPaste(text){
 const rows=splitSheetRows(text),normal=s=>String(s??'').trim().toLowerCase();
 const headerIndex=rows.findIndex(row=>['difficulty','combo','perfect','great','good','bad','miss','date'].every(key=>row.some(cell=>normal(cell)===key))&&row.some(cell=>['spd','speed'].includes(normal(cell))));
 if(headerIndex<0)throw Error('Copy the header row with Difficulty, Date, SPD and judgement columns.');
 const headers=rows[headerIndex].map(normal),col=key=>headers.indexOf(key),diff=col('difficulty'),speed=headers.findIndex(x=>x==='spd'||x==='speed');
 const named=()=>headers.findIndex(x=>['song name','song title','title','song'].includes(x));
 const titleIndex=named()>=0&&headers[named()+1]!==''?named():diff-1;
 if(titleIndex<0)throw Error('Song title column not found.');
 const count=value=>{let s=String(value??'').trim();if(/^\d+$/.test(s))return Number(s);if(/^\d{1,3}(?:[ .,'\u00a0\u202f]\d{3})+$/.test(s))return Number(s.replace(/[^\d]/g,''));return -1};
 const date=value=>{
  const s=String(value??'').trim();if(!s)return 0;
  let m=s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  let y,mo,d,h=0,mi=0,sec=0;
  if(m){d=+m[1];mo=+m[2];y=+m[3]+(m[3].length===2?2000:0);h=+(m[4]||0);mi=+(m[5]||0);sec=+(m[6]||0)}
  else{m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return -1;y=+m[1];mo=+m[2];d=+m[3]}
  const t=Date.UTC(y,mo-1,d,h,mi,sec),check=new Date(t);
  return check.getUTCFullYear()===y&&check.getUTCMonth()===mo-1&&check.getUTCDate()===d&&h<24&&mi<60&&sec<60?t:-1;
 };
 const out=[];
 for(let i=headerIndex+1;i<rows.length;i++){
  const row=rows[i],title=String(row[titleIndex]??'').trim(),difficulty=String(row[diff]??'').trim().toUpperCase();
  if(!title&&!difficulty)continue;
  const counts=Object.fromEntries(['perfect','great','good','bad','miss','combo'].map(key=>[key,count(row[col(key)])]));
  const noteCount=['perfect','great','good','bad','miss'].reduce((sum,key)=>sum+counts[key],0);
  const rawSpeed=String(row[speed]??'').trim().replace(/^[x×]\s*|\s*[x×]$/gi,'').replace(',','.');
  const detail=col('detail'),comment=detail>=0?row.slice(detail,speed).map(s=>String(s||'').trim()).filter(Boolean).join(' · '):'';
  out.push({row:i+1,title,difficulty,playedAt:date(row[col('date')]),speed:rawSpeed&&Number.isFinite(Number(rawSpeed))?Number(rawSpeed):-1,noteCount,...counts,comment});
 }
 if(!out.length)throw Error('No score rows found.');
 return out;
}
`
