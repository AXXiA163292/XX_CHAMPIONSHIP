export const songCoverScript=String.raw`
window.xxSongCover={set(img,song,kind,unknown){
 const direct=String(song.jacketUrl||''),urls=[];
 if(/^https:\/\//i.test(direct)&&!/unknownalbumart/i.test(direct))urls.push(direct);
 if(kind==='official'&&song.id)urls.push('/api/songs?v=10&kind=official&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&cover=1');
 if(unknown)urls.push(unknown);
 let index=0;
 img.referrerPolicy='no-referrer';
 img.onerror=()=>{index++;if(index<urls.length)img.src=urls[index];else img.onerror=null;};
 if(urls.length)img.src=urls[0];
}};
`
