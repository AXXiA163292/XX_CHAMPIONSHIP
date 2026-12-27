import {build} from 'esbuild'
import {execFileSync} from 'node:child_process'
import {cpSync,mkdirSync,rmSync,writeFileSync,existsSync} from 'node:fs'
const root='node_modules/.xx-watch-assets'
rmSync(root,{recursive:true,force:true})
mkdirSync(root,{recursive:true})
cpSync('node_modules/@untitledcharts/sonolus-next-rush-preview/dist',root+'/watch-runtime',{recursive:true})
writeFileSync(root+'/_headers','/watch-runtime/*\n  Cache-Control: public, max-age=86400\n  X-Content-Type-Options: nosniff\n')

// Bundle static ESM dependencies while preserving worker and dynamic asset paths.
const entry=root+'/watch-runtime/index.js'
await build({entryPoints:[entry],outfile:root+'/watch-runtime/index.bundle.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,external:['*.wasm'],logLevel:'warning'})

// Compile the converter automatically when preparing deployment assets.
if(true){
 execFileSync('bash',['scripts/ensure-chart-converter.sh'],{stdio:'inherit'})
}
// Serve the converter alongside the existing runtime assets.
if(existsSync('public/chart-converter'))cpSync('public/chart-converter',root+'/chart-converter',{recursive:true})

cpSync('public/studio-audio',root+'/studio-audio',{recursive:true})

cpSync('assets/live-bgm',root+'/watch-runtime/bgm',{recursive:true})
