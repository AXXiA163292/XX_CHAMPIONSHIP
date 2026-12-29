import type {LiveSession,LiveScene} from './live-session.ts'
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const scenes:LiveScene[]=['countdown','new-music','gameplay','results','standings','intermission']
export function liveProgram(s:LiveSession):string {
 const slots=s.slots.map(id=>s.sources.find(x=>x.id===id)).filter(x=>!!x)
 return '<section class="live-program" aria-label="Broadcast preview"><header>'+esc(s.edition.replace(/^([WPSFU])(\d\d)$/,(_,k:string,y:string)=>({W:'Winter',P:'Spring',S:'Summer',F:'Fall',U:'Ultimate'}[k]||k)+' 20'+y))+' · '+esc('Round '+Number(s.round.slice(1)))+'</header><div class="live-scene">'+esc(s.scene.replace(/-/g,' '))+'</div>'+(s.scene==='gameplay'?'<div class="live-grid" data-count="'+slots.length+'">'+slots.map(x=>'<article><div class="live-media" data-source="'+esc(x.id)+'"></div><footer>'+esc(x.handle)+'</footer></article>').join('')+'</div>':'<div class="live-scene-content" data-scene="'+esc(s.scene)+'"></div>')+'</section>'
}
export function liveStudio(s:LiveSession):string {
 const ready=s.handles.filter(h=>s.sources.some(x=>x.handle===h&&x.kind==='replay')).length
 return '<main class="live-studio">'+liveProgram(s)+'<section class="live-controls"><header>Replay Studio · '+ready+'/'+s.handles.length+' replays</header><nav>'+scenes.map(scene=>'<button type="button" data-live-scene="'+scene+'" aria-pressed="'+(s.scene===scene)+'">'+esc(scene.replace(/-/g,' '))+'</button>').join('')+'</nav><nav aria-label="Replay playback"><button type="button" data-live-playback="play">Play</button><button type="button" data-live-playback="pause">Pause</button><button type="button" data-live-playback="restart">Restart</button></nav><label><input type="checkbox" data-live-auto '+(s.automatic?'checked':'')+'> Automatic transitions</label><div class="live-sources">'+s.sources.map(x=>'<article data-live-source="'+esc(x.id)+'"><strong>'+esc(x.handle)+'</strong> '+esc(x.kind)+'<button type="button" data-live-select="'+esc(x.id)+'" aria-pressed="'+s.slots.includes(x.id)+'">Show</button><label>Offset (ms) <input type="number" min="-30000" max="30000" step="10" value="'+x.offsetMs+'" data-live-offset></label></article>').join('')+'</div></section></main>'
}
export const liveStudioStyle=`
:root{
color-scheme:light;
--bg:#f7e8f0;--surface:#fff9fc;--surface2:#f0d9e6;--surface3:#e7c4d7;
--ink:#55233f;--muted:#9a6f86;--line:#e3bfd2;
--accent:#a34e79;--accent-soft:#f6dce9;--accent-light:#d69ab9;
--pink:#a34e79;--discord:#5865f2;--sonolus:#343943;
--success:#238b5b;--danger:#c94c58;
--display:'Space Grotesk','Red Hat Display',system-ui,sans-serif;--body:'DM Sans',system-ui,sans-serif;
font-family:var(--body);color:var(--ink);background:var(--bg);
font-synthesis:none;text-rendering:optimizeLegibility
}
html[data-theme="light"][data-season="WINTER"]{--bg:#edf5fc;--surface:#fff;--surface2:#e1edf7;--surface3:#d2e2f1;--ink:#203247;--muted:#6b8198;--line:#cbdbea;--accent:#3C78D8;--accent-soft:#dcebf8;--accent-light:#8ab9df;--pink:#3C78D8}html[data-theme="light"][data-season="SPRING"]{--bg:#f0f7ed;--surface:#fff;--surface2:#e3efdf;--surface3:#d4e5ce;--ink:#263d2a;--muted:#72856f;--line:#cbdcc5;--accent:#6AA84F;--accent-soft:#e0efdc;--accent-light:#8fbd8b;--pink:#6AA84F}html[data-theme="light"][data-season="SUMMER"]{--bg:#fff8ed;--surface:#fff;--surface2:#f9ecd5;--surface3:#f0dfbf;--ink:#3b3023;--muted:#88765d;--line:#e9d8bd;--accent:#E69138;--accent-soft:#f8e6cc;--accent-light:#e4b16e;--pink:#E69138}html[data-theme="light"][data-season="FALL"]{--bg:#f8f0e9;--surface:#fff;--surface2:#efe0d2;--surface3:#e3cdb9;--ink:#3b2b24;--muted:#897267;--line:#e3d0c2;--accent:#AA260B;--accent-soft:#f4dfd1;--accent-light:#d18b65;--pink:#AA260B}html[data-theme="light"][data-season="ULTIMATE"]{--bg:#f0ebf8;--surface:#fcfaff;--surface2:#e5dcf2;--surface3:#d7c9e9;--ink:#35234f;--muted:#79688f;--line:#cfc0e2;--accent:#674EA7;--accent-soft:#e5dcf2;--accent-light:#a894cf;--pink:#674EA7}html[data-theme="dark"]{
color-scheme:dark;
--bg:#111318;--surface:#191c23;--surface2:#20242d;--surface3:#292e39;
--ink:#f1f2f5;--muted:#9299a8;--line:#303541;
--accent:#a34e79;--accent-soft:#382b35;--accent-light:#d69ab9;
--success:#55bd88;--danger:#e06d75
}
html[data-theme="dark"][data-season="WINTER"]{--bg:#111d2b;--surface:#192a3d;--surface2:#22374e;--surface3:#2c4661;--ink:#e8f2fc;--muted:#9bb2c9;--line:#354e67;--accent:#6fa8f5;--accent-soft:#263e59;--accent-light:#a9ccf8;--pink:#6fa8f5}html[data-theme="dark"][data-season="SPRING"]{--bg:#142018;--surface:#1d2c20;--surface2:#293b2b;--surface3:#354d37;--ink:#e9f4e8;--muted:#a4bca1;--line:#3c5540;--accent:#8bc878;--accent-soft:#2b432d;--accent-light:#b3dfa4;--pink:#8bc878}html[data-theme="dark"][data-season="SUMMER"]{--bg:#21170f;--surface:#302015;--surface2:#40291b;--surface3:#553522;--ink:#fbefe4;--muted:#c09a7d;--line:#59402e;--accent:#ed8742;--accent-soft:#4b2d1d;--accent-light:#f3ae78;--pink:#ed8742}html[data-theme="dark"][data-season="FALL"]{--bg:#1d1515;--surface:#2a1d1b;--surface2:#382724;--surface3:#49312c;--ink:#f8ece6;--muted:#c5a69a;--line:#634238;--accent:#D56B55;--accent-soft:#482720;--accent-light:#e49a87;--pink:#D56B55}html[data-theme="dark"][data-season="ULTIMATE"]{--bg:#1b1525;--surface:#292039;--surface2:#382b4b;--surface3:#49385f;--ink:#f0e9fb;--muted:#b3a2ca;--line:#514064;--accent:#aa91e8;--accent-soft:#3c2d52;--accent-light:#c9b8f4;--pink:#aa91e8}

*{box-sizing:border-box}
:root{--display:'Space Grotesk','Red Hat Display',system-ui,sans-serif;--body:'DM Sans',system-ui,sans-serif}
body{margin:0;background:var(--bg);color:var(--ink);font:500 14px var(--body);min-height:100dvh}
button,input,select{font:inherit;color:inherit}a{color:inherit;text-decoration:none}
button,.live-button{background:var(--surface2);color:var(--ink);border:0;border-radius:7px;min-height:36px;padding:8px 12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
button:disabled{opacity:.42;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--accent)}
button[aria-pressed=true],button.primary,.live-button.primary{background:var(--accent);color:white}
input:not([type=checkbox]):not([type=range]),select{border:1px solid var(--line);border-radius:6px;background:var(--surface);padding:7px;min-width:0;width:100%}input[type=range],input[type=checkbox]{accent-color:var(--accent)}input[type=number]{max-width:95px}
.live-header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;background:var(--surface);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:10}.live-header h1{font-size:20px;margin:0;font-weight:900}.live-brand{font-weight:900;color:var(--accent);font-size:23px}
.live-wrap{max-width:1120px;margin:auto;padding:12px}.live-panel{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:10px}.live-panel h2,.live-panel h3{margin:0 0 8px;font-size:16px}.live-panel p{margin:5px 0}.live-panel summary{cursor:pointer;font-weight:800}
.live-event{display:grid;grid-template-columns:1fr auto;align-items:center;gap:8px;padding:12px 0;border-bottom:1px solid var(--line)}.live-event:last-child{border-bottom:0}.live-event-info{display:grid;gap:3px}.live-event-info span{color:var(--muted);font-size:12px}.live-event-actions,.live-toolbar,.live-scenes{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.live-create{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin-top:8px;align-items:end}.live-create label{display:grid;gap:3px;font-size:12px;font-weight:700}.live-create button{align-self:end}
.live-studio{display:grid;gap:10px;grid-template-columns:minmax(0,1fr);align-content:start}
.live-program{background:#101018;color:#fff;display:flex;flex-direction:column;min-height:0;overflow:hidden;border-radius:10px;padding:0;position:relative}
.live-program h2{padding:10px;margin:0;font-size:16px}.live-program>button{margin:10px}
.live-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.live-grid[data-count="1"]{grid-template-columns:1fr}
.live-grid[data-count="3"] article:last-child{grid-column:1/-1;width:calc(50% - 4px);justify-self:center}
.live-grid[data-count="3"],.live-grid[data-count="2"],.live-grid[data-count="4"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.live-grid article{min-height:0;display:flex;flex-direction:column;background:#24242e;border-radius:8px;overflow:hidden}
.live-media{flex:1;min-height:0}.live-media video,.live-media canvas{width:100%;height:100%;object-fit:contain}
.live-controls{display:grid;grid-template-columns:1fr 1fr;gap:10px;min-width:0;align-items:start}.live-control-card{border:1px solid var(--line);background:var(--surface);border-radius:9px;padding:10px;display:grid;gap:8px;min-width:0}.live-control-card h3{font-size:14px;color:var(--accent);margin:0}.live-control-card label{display:flex;align-items:center;gap:6px;font-size:12px;flex-wrap:wrap}.live-control-card p{margin:0;font-size:12px}.live-control-card select{width:auto}.live-control-card .live-toolbar{gap:6px}
.live-full{grid-column:1/-1}.live-sources{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px}.live-source{display:grid;gap:6px;background:var(--surface2);padding:9px;border-radius:7px}.live-source strong{font-size:14px}.live-source div{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.live-source input[type=range]{width:100px}.live-source button{background:var(--surface);min-height:30px}
.live-source[data-selected=true]{outline:1px solid var(--accent)}.live-source[data-selected=true] button:first-of-type{background:var(--accent);color:white}
#status{font-size:13px;color:var(--muted);margin:5px 0}#status:empty{display:none}
@media(min-width:700px){.live-studio .live-program{max-height:46dvh;position:sticky!important;top:57px;z-index:3;justify-content:center}.live-studio .live-program canvas{max-height:46dvh;width:100%;object-fit:contain}}
@media(max-width:600px){.live-controls{grid-template-columns:1fr}.live-event{grid-template-columns:1fr}.live-studio .live-program{position:sticky!important;top:57px;z-index:3}.live-header{padding:9px 12px}.live-wrap{padding:8px}}

/* Director workspace: the actual program remains above its controls. */
[hidden]{display:none!important}.broadcast-open #events,.broadcast-open #create,.broadcast-open #idPanel{display:none!important}.broadcast-open .live-wrap{max-width:1440px;padding:8px 12px}.broadcast-open .live-studio{gap:10px}.broadcast-open .live-studio>.live-program{position:sticky!important;top:56px;z-index:5;aspect-ratio:16/9;width:min(100%,calc(44dvh * 16 / 9));max-height:44dvh;justify-self:center;box-shadow:0 3px 14px #0002;border:1px solid var(--line);border-radius:8px}.broadcast-open .live-studio>.live-program canvas{width:100%;height:100%;max-height:none;object-fit:contain}.live-controls{gap:8px}.live-control-card{padding:10px}.live-scenes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.live-scenes button{font-size:12px;padding:7px 4px;min-height:42px}.live-control-card>.primary{min-height:44px;font-size:16px}.round-status{font-weight:800;color:var(--ink)}.test-pools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:12px 0}.test-pools section{display:grid;gap:6px;align-content:start}.test-pools label{display:grid;grid-template-columns:32px minmax(0,1fr);align-items:center;font-weight:800;gap:5px}.test-pools h3{margin:0;color:var(--accent)}.live-source[data-selected=true]{outline:2px solid var(--accent)}.live-control-card #collection{max-height:160px;overflow:auto;background:var(--surface2);padding:8px;border-radius:6px}.live-control-card #collection h3{margin-bottom:4px}@media(max-width:600px){.test-pools{grid-template-columns:1fr}.broadcast-open .live-wrap{padding:6px}.broadcast-open .live-studio>.live-program{top:54px;width:min(100%,calc(42dvh * 16 / 9))}.live-scenes{grid-template-columns:repeat(2,minmax(0,1fr))}}

.live-source-layer{position:fixed;left:0;top:0;width:640px;height:360px;opacity:0;pointer-events:none;z-index:-1;overflow:hidden}.live-source-layer>div{position:absolute;inset:0;width:640px;height:360px;overflow:hidden}.director-round{display:grid;gap:4px;background:var(--surface2);border-radius:12px;padding:12px}.director-round strong{font-size:18px}.director-progress{display:flex;gap:4px;overflow:auto;padding:2px 0}.director-progress span{white-space:nowrap;padding:7px 10px;border-radius:6px;background:var(--surface2);color:var(--muted);font-size:12px;font-weight:700}.director-progress span[data-active=true]{background:var(--accent);color:white}.director-progress span[data-done=true]{color:var(--ink)}.director-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.director-actions .primary{flex:1;min-height:44px;font-size:16px}.live-details{border-top:1px solid var(--line);padding-top:8px}.live-details summary{cursor:pointer;font-size:13px;font-weight:800;color:var(--muted);padding:4px 0 7px}.live-details[open]>div{margin-top:5px}.live-source p{color:var(--muted);overflow-wrap:anywhere}.live-source button[hidden]{display:none}
.viewer-actions{display:flex;justify-content:center;gap:8px;padding:12px}.live-program:fullscreen{justify-content:center;background:#111827}.live-program:fullscreen canvas{max-height:100vh;object-fit:contain}.live-control-card{border-radius:14px;padding:14px}.live-source{border-radius:12px;padding:12px}.director-actions .primary{border-radius:10px}.test-pools label input{font-size:13px}.source-mix label{flex:1;min-width:90px}.director-progress span{border-radius:20px}.live-control-card h3{font-size:16px}.test-pools input{min-height:40px}.live-event-actions button{min-height:40px}.viewer-actions button{min-height:42px}

.live-studio .live-controls{gap:14px}
.live-wrap .live-panel,.live-studio .live-control-card{padding:clamp(12px,2vw,22px);border:1px solid var(--line);border-radius:16px;box-shadow:0 6px 20px #11193208;gap:12px}
.live-wrap :is(h2,h3),.live-header strong,.director-round strong{font-family:var(--display);letter-spacing:-.03em}
.live-studio .live-control-card h3,.live-wrap .live-panel h3{display:flex;align-items:center;gap:10px;font-size:19px;color:var(--ink);margin:0 0 4px}
.live-studio .live-control-card h3::before,.live-wrap .live-panel h3::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--accent);box-shadow:5px 5px var(--accent-light);margin-right:4px;flex-shrink:0}
.director-progress{display:flex;gap:5px;flex-wrap:wrap}
.director-progress span{padding:7px 10px;border-radius:6px;color:var(--ink);font-weight:700}
.director-progress span[data-active=true]{background:var(--accent);color:white}
.director-actions .live-button{white-space:normal;overflow-wrap:anywhere;max-width:100%}
.live-art-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,100%),1fr));gap:14px}
.live-art-grid canvas{box-shadow:0 3px 12px #11193220}
@media(max-width:440px){.live-art-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}

.live-program .viewer-actions{padding:0;opacity:0;pointer-events:none;transition:opacity .18s}
.live-program[data-tools=show] .viewer-actions,.live-program .viewer-actions:has(:focus-visible){opacity:1;pointer-events:auto}
.live-event-info,.director-round{min-width:0;overflow-wrap:anywhere}
.director-switch{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;min-height:44px}
.director-switch input[type=checkbox]{appearance:none;flex:none;width:40px;height:24px;padding:3px;margin:0;border:0;border-radius:20px;background:#737984;cursor:pointer}
.director-switch input:checked{background:var(--accent)}
.director-switch input:before{content:'';display:block;width:18px;height:18px;background:white;border-radius:50%}
.director-switch input:checked:before{transform:translateX(16px)}
[data-search-replays][hidden],[data-ready-hint][hidden]{display:none!important}
@media(max-width:600px){
 .director-primary .primary{flex:1 0 100%}
 .director-primary{justify-content:space-between}
 .director-primary .live-button{min-height:44px}
 .live-event-actions{flex-wrap:wrap}
}
`
