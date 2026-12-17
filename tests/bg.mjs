for(const endpoint of ['https://sonolus.sekai.best/sonolus/levels/sekai-best-1-1-master','https://sonolus.sbuga.com/sonolus/levels/sss-1-1-master','https://untitledcharts.com/sonolus/levels/UnCh-5df6616939cc4061afa11e54550251a0']){
 try{const x=(await (await fetch(endpoint)).json()).item
 console.log('BG',endpoint,x.useBackground?.item?.name,x.useBackground?.item?.image?.url,x.engine?.background?.name,x.engine?.background?.image?.url)}catch{}
}
