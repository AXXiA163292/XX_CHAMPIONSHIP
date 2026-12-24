import {cpSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
const root='node_modules/.xx-watch-assets'
rmSync(root,{recursive:true,force:true})
mkdirSync(root,{recursive:true})
cpSync('node_modules/@untitledcharts/sonolus-next-rush-preview/dist',root+'/watch-runtime',{recursive:true})
writeFileSync(root+'/_headers','/watch-runtime/*\n  Cache-Control: public, max-age=86400\n  X-Content-Type-Options: nosniff\n')
