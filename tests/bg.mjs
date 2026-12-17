import {gunzipSync} from 'node:zlib'
for(const endpoint of ['https://sonolus.sekai.best/sonolus/levels/sekai-best-1-1-master',...['c3183142579848c298c0c38ce1cc29ef','8947eab487f54038906d1b7b02d060f1','87e3f0d80a0d47f29aa418557cfd6bb8','7055a3d9700f4bfebf428e760321aa47'].map(x=>'https://untitledcharts.com/sonolus/levels/UnCh-'+x)]){
 try{
 const obj=await (await fetch(endpoint)).json(),x=obj.item
 console.log('META',x.rating,x.engine.skin.name,x.description?.slice(-140),obj.description?.slice(-180),x.tags.map(a=>a.title),Object.keys(obj))
 if(x.rating===26||x.rating===32){
 const chart=JSON.parse(gunzipSync(await (await fetch(new URL(x.data.url,endpoint))).arrayBuffer()))
 const counts={}
 for(const e of chart.entities)counts[e.archetype]=(counts[e.archetype]||0)+1
 console.log('NOTES',JSON.stringify(counts),JSON.stringify(chart.entities.find(e=>e.archetype.includes('TIMESCALE_CHANGE'))))
 }
 }catch(e){console.log(e.message)}
}
