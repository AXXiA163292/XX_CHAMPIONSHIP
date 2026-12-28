export const songCoverScript=String.raw`
const xxResolvedCovers=new Map();
window.xxSongCover={set(img,song,kind,unknown){
 kind=song.hololive?'hololive':kind;const direct=String(song.jacketUrl||''),urls=[],key=kind+':'+song.id+':'+direct;const resolved=xxResolvedCovers.get(key);if(resolved)urls.push(resolved);
 if(/^https:\/\//i.test(direct)&&!/unknownalbumart/i.test(direct))urls.push(direct);
 if(['official','custom','hololive'].includes(kind)&&song.id)urls.push('/api/songs?v=10&kind='+kind+'&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&cover=1');
 if(unknown)urls.push(unknown);
 const sources=[...new Set(urls)];let index=0;
 img.referrerPolicy='no-referrer';img.decoding='async';
 img.onload=()=>{if(sources[index]&&sources[index]!==unknown){xxResolvedCovers.set(key,sources[index]);if(xxResolvedCovers.size>2000)xxResolvedCovers.delete(xxResolvedCovers.keys().next().value);}};
 img.onerror=()=>{if(xxResolvedCovers.get(key)===sources[index])xxResolvedCovers.delete(key);index++;if(index<sources.length)img.src=sources[index];else img.onerror=null;};
 if(sources.length&&(img.getAttribute?.('src')??img.src)!==sources[0])img.src=sources[0];
}};
`
