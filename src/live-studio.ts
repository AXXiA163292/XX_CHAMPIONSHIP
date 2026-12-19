import type {LiveSession,LiveScene} from './live-session.ts'
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const scenes:LiveScene[]=['countdown','new-music','gameplay','results','standings','intermission']
export function liveProgram(s:LiveSession):string {
 const slots=s.slots.map(id=>s.sources.find(x=>x.id===id)).filter(x=>!!x)
 return '<section class="live-program" aria-label="Broadcast preview"><header>'+esc(s.edition)+' · '+esc(s.round)+'</header><div class="live-scene">'+esc(s.scene.replace(/-/g,' '))+'</div>'+(s.scene==='gameplay'?'<div class="live-grid" data-count="'+slots.length+'">'+slots.map(x=>'<article><div class="live-media" data-source="'+esc(x.id)+'"></div><footer>'+esc(x.handle)+'</footer></article>').join('')+'</div>':'<div class="live-scene-content" data-scene="'+esc(s.scene)+'"></div>')+'</section>'
}
export function liveStudio(s:LiveSession):string {
 const ready=s.handles.filter(h=>s.sources.some(x=>x.handle===h&&x.kind==='replay')).length
 return '<main class="live-studio">'+liveProgram(s)+'<section class="live-controls"><header>Live Studio · '+esc(s.mode)+' · '+ready+'/'+s.handles.length+' replays</header><nav>'+scenes.map(scene=>'<button type="button" data-live-scene="'+scene+'" aria-pressed="'+(s.scene===scene)+'">'+esc(scene.replace(/-/g,' '))+'</button>').join('')+'</nav><nav aria-label="Replay playback"><button type="button" data-live-playback="play">Play</button><button type="button" data-live-playback="pause">Pause</button><button type="button" data-live-playback="restart">Restart</button></nav><label><input type="checkbox" data-live-auto '+(s.automatic?'checked':'')+'> Automatic transitions</label><label>Music <input type="range" min="0" max="1" step=".01" value="'+s.musicVolume+'" data-live-music></label><div class="live-sources">'+s.sources.map(x=>'<article data-live-source="'+esc(x.id)+'"><strong>'+esc(x.handle)+'</strong> '+esc(x.kind)+'<button type="button" data-live-select="'+esc(x.id)+'" aria-pressed="'+s.slots.includes(x.id)+'">Show</button><label>Volume <input type="range" min="0" max="1" step=".01" value="'+x.volume+'" data-live-volume></label><label><input type="checkbox" data-live-mute '+(x.muted?'checked':'')+'> Mute</label><label>Offset (ms) <input type="number" min="-30000" max="30000" step="10" value="'+x.offsetMs+'" data-live-offset></label></article>').join('')+'</div></section></main>'
}
export const liveStudioStyle=`
.live-studio{display:grid;grid-template-rows:minmax(0,1fr) minmax(0,1fr);height:100dvh;gap:12px;padding:12px;box-sizing:border-box}
.live-program{background:#101018;color:#fff;display:flex;flex-direction:column;min-height:0;overflow:hidden;border-radius:12px;padding:12px}
.live-program header,.live-scene{text-transform:uppercase;letter-spacing:.08em}
.live-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.live-grid[data-count="1"]{grid-template-columns:1fr}
.live-grid[data-count="2"],.live-grid[data-count="4"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.live-grid article{min-height:0;display:flex;flex-direction:column;background:#24242e;border-radius:8px;overflow:hidden}
.live-media{flex:1;min-height:0}.live-media video,.live-media canvas{width:100%;height:100%;object-fit:contain}
.live-controls{overflow:auto;min-height:0;display:flex;flex-direction:column;gap:12px}
.live-controls nav,.live-sources{display:flex;flex-wrap:wrap;gap:8px}
.live-sources article{display:grid;gap:6px;border:1px solid currentColor;border-radius:8px;padding:8px}
.live-controls button[aria-pressed="true"]{outline:2px solid currentColor}
`
