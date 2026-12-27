export const songCoverScript=String.raw`
const xxCoverPending=new Map(),xxCoverMemory=new Map(),xxCoverChecked=new Map();
const xxCoverRecheck=5*60*1000;
async function xxCachedCover(url){
 if(xxCoverMemory.has(url)&&Date.now()-(xxCoverChecked.get(url)||0)<xxCoverRecheck)return xxCoverMemory.get(url);
 if(xxCoverPending.has(url))return xxCoverPending.get(url);
 const task=(async()=>{
  if(typeof caches==='undefined'||typeof fetch==='undefined')return url;
  try{
   const cache=await caches.open('xx-public-covers-v1'),hit=await cache.match(url);
   let response=hit;
   if(hit){try{const fresh=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});if(fresh.ok&&String(fresh.headers.get('Content-Type')).startsWith('image/')){response=fresh;await cache.put(url,fresh.clone()).catch(()=>{});}}catch{}}
   if(!response){response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});if(!response.ok||!String(response.headers.get('Content-Type')).startsWith('image/'))return url;await cache.put(url,response.clone()).catch(()=>{});const keys=await cache.keys();for(const key of keys.slice(0,Math.max(0,keys.length-1800)))await cache.delete(key);}
   const blob=await response.blob();if(!blob.size)return url;
   const previous=xxCoverMemory.get(url);const object=URL.createObjectURL(blob);xxCoverMemory.set(url,object);xxCoverChecked.set(url,Date.now());if(previous)URL.revokeObjectURL(previous);return object;
  }catch{return url;}
 })();xxCoverPending.set(url,task);try{return await task}finally{xxCoverPending.delete(url)}
}
window.xxSongCover={set(img,song,kind,unknown){
 const direct=String(song.jacketUrl||''),urls=[];
 if(/^https:\/\//i.test(direct)&&!/unknownalbumart/i.test(direct))urls.push(direct);
 if(kind==='official'&&song.id)urls.push('/api/songs?v=10&kind=official&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&cover=1');
 if(unknown)urls.push(unknown);
 let index=0;
 img.referrerPolicy='no-referrer';
 img.onerror=()=>{index++;if(index<urls.length)img.src=urls[index];else img.onerror=null;};
 if(urls.length){
  const first=urls[0];img.src=xxCoverMemory.get(first)||first;
  if(Date.now()-(xxCoverChecked.get(first)||0)>=xxCoverRecheck&&typeof caches!=='undefined'&&typeof IntersectionObserver!=='undefined'){
   const observer=new IntersectionObserver(entries=>{if(!entries.some(e=>e.isIntersecting))return;observer.disconnect();xxCachedCover(first).then(src=>{if(index===0&&src!==first&&img.getAttribute('src')!==src)img.src=src;});},{rootMargin:'400px'});observer.observe(img);
  }
 }
}};
`
