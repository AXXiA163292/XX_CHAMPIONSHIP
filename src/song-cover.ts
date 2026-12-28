export const songCoverScript=String.raw`
window.xxSongCover={set(img,song,kind,unknown){
 const direct=String(song.jacketUrl||''),urls=[];
 if(/^https:\/\//i.test(direct)&&!/unknownalbumart/i.test(direct))urls.push(direct);
 if(['official','custom','hololive'].includes(kind)&&song.id)urls.push('/api/songs?v=10&kind='+kind+'&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&cover=1');
 if(unknown)urls.push(unknown);
 const sources=[...new Set(urls)];let index=0;
 img.referrerPolicy='no-referrer';img.decoding='async';
 img.onerror=()=>{index++;if(index<sources.length)img.src=sources[index];else img.onerror=null;};
 if(sources.length&&(img.getAttribute?.('src')??img.src)!==sources[0])img.src=sources[0];
}};
`
