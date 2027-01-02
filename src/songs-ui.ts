import {suggestionTierOrder} from './tier-suggestions.ts'
import {chartMetadataScript,chartMetadataStyle} from './chart-metadata-ui.ts'
import {strategyScript,strategyStyle} from './strategy.ts'
import { previewScript } from './songs-preview.ts'

export const songPage = `
<section class="page hidden sb" id="songsPage">
<div id="sbBrowse"><div class="sb-catalog-controls">
<div class="page-heading"><h1>Songs</h1><span id="sbCount" role="status"></span></div>
<div class="rank-tabs" id="sbTabs"><button class="rank-tab" data-kind="all" style="flex:0 0 16%">All</button><button class="rank-tab active" data-kind="official">Project Sekai</button><button class="rank-tab" data-kind="custom">Custom Charts</button><button class="rank-tab" data-kind="hololive">Hololive</button><button id="sbAdminEye" type="button" aria-label="Show all custom charts" aria-pressed="false" hidden></button></div><div id="sbAdminActions" class="sb-editor-actions" hidden></div>
<div class="sb-tools">
<div class="sb-query-wrap"><input id="sbQuery" type="search" aria-label="Search songs" placeholder="Search title, artist, vocalist or charter" autocomplete="off"></div><button type="button" id="sbClearQuery" aria-label="Paste search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 2h6a1 1 0 0 1 1 1v3H8V3a1 1 0 0 1 1-1Z"/></svg></button>
<button id="sbFilter" aria-expanded="false" aria-controls="sbFilters" aria-label="Filters"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg></button>
<select aria-label="Sort songs" id="sbSort"><option value="new">Newest</option><option value="old">Oldest</option><option value="name">Title A-Z</option><option value="name-desc">Title Z-A</option><option value="high">Highest level</option><option value="low">Lowest level</option><option value="bpm">Highest BPM</option><option value="bpm-low">Lowest BPM</option></select>
</div>
<div class="sb-view-tools"><div class="sb-diffs" id="sbDiff"></div><div class="sb-view-choice"><button id="sbViewMode" type="button" aria-label="List view"></button></div></div>
<div class="sb-fields hidden" id="sbFilters">
<label>Minimum level<input type="text" inputmode="decimal" id="sbMin" placeholder="Any"></label><label>Maximum level<input type="text" inputmode="decimal" id="sbMax" placeholder="Any"></label>
<label class="hidden">Charter<input type="search" id="sbCharter" placeholder="Name or handle"></label>
<label>Region<select id="sbRegion"><option value="">All servers</option><option value="jp">Japan</option><option value="en">Global</option><option value="tc">Taiwan</option><option value="kr">Korea</option><option value="cn">China</option></select></label>
<label>Unit<select id="sbUnit"></select></label><label>Character<select id="sbCharacter" multiple size="4"></select></label><label>Type<select id="sbType"></select></label>
<label>Tier<select id="sbTier"></select></label><label class="hidden">Staff picks<select id="sbStaff"><option value="">All</option><option value="yes">Staff picks only</option></select></label>
<label class="hidden">Clear Status<select id="sbClearStatus"><option value="">All</option><option value="ap">No All Perfect</option><option value="fc">No Full Combo</option><option value="pass">No Pass</option><option value="unplayed">Not Played</option></select></label>
<button id="sbReset">Clear filters</button>
</div>
</div><div id="sbGameLayout"><div id="sbGameUnits" role="group" aria-label="Filter by unit" hidden></div><div class="sb-game-results"><div id="sbList"></div><div id="sbMore" class="hidden" aria-hidden="true"></div></div><div id="sbGameSelection" hidden></div></div>
</div>
<div id="sbDetail" class="hidden"></div>
</section>`

export const songSettings = `
<section class="panel" id="sbSettings">
<div class="panel-heading"><div><h2>Song preferences</h2></div></div>
<div class="theme-select-row">
<div class="field theme-select-field"><label for="sbSonolusSource">Sonolus source</label><select id="sbSonolusSource" class="theme-select"><option value="sbuga">Sbuga</option><option value="sekai">Sekai Best</option></select></div>
<div class="field theme-select-field"><label for="sbReplaySfx">Replay note SFX</label><select id="sbReplaySfx" class="theme-select"><option value="on">On</option><option value="off">Off</option></select></div>
<div class="field theme-select-field"><label for="sorterDefaultVersion">Preferred version</label><select id="sorterDefaultVersion" class="theme-select"><option value="sekai">SEKAI</option><option value="virtual">Virtual Singer</option></select></div>

</div>
</section>`

export const songStyle = `${strategyStyle}
${chartMetadataStyle}

.sb-editor-dialog{width:min(720px,94vw);max-height:88vh;overflow:auto;color:var(--ink);background:var(--surface);border:1px solid var(--surface2);border-radius:16px;padding:18px}
.sb-editor-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}
.sb-editor-heading h3{margin:0}.sb-editor-form,.sb-editor-list{display:grid;gap:10px}
.sb-editor-dialog button,.sb-editor-dialog input,.sb-editor-dialog textarea,.sb-editor-dialog select{font:inherit;color:var(--ink);background:var(--surface2);border:0;border-radius:10px;padding:9px 12px}
.sb-editor-dialog button{cursor:pointer}.sb-editor-dialog .sb-primary{background:var(--accent);color:white}
.sb-editor-section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.sb-editor-section summary{grid-column:1/-1;cursor:pointer}.sb-editor-section h4{grid-column:1/-1;margin:10px 0 0}.sb-editor-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.sb-editor-field input,.sb-editor-field select{min-width:0;max-width:100%;box-sizing:border-box}.sb-editor-field textarea{min-height:90px;resize:vertical}.sb-editor-field input[type=checkbox],.sb-editor-check input{width:auto;align-self:start}
.sb-editor-check{grid-column:1/-1;display:flex;align-items:center;gap:8px}.sb-editor-row{text-align:left;display:flex;flex-direction:column;gap:4px}
.sb-inline-editor{scroll-margin-top:84px}.sb-info-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}.sb-info-heading h3{margin:0;min-width:0}.sb .sb-editor-edit{flex:0 0 auto;min-height:32px;padding:4px 12px;border-radius:10px}.sb-editor-dialog p{overflow-wrap:anywhere}
#sbTabs .rank-tab,#communityPage .rank-tab,#metadataPage .rank-tab{min-width:0;padding-inline:4px;white-space:normal;line-height:1.15}#sbTabs{align-items:stretch}@media(max-width:480px){#sbTabs .rank-tab{font-size:12px}}.sb .page-heading #sbCount{margin-left:auto;text-align:right;white-space:nowrap}.sb #sbAdminEye{flex:0 0 38px;width:38px;min-width:38px;min-height:38px;padding:0;border-radius:10px;display:grid;place-items:center;background:var(--surface2)}.sb #sbAdminEye[hidden],.sb-editor-actions[hidden],.sb #sbViewMode[hidden],.sb-inline-editor>[hidden],.sb-editing-song>[hidden]{display:none!important}.sb #sbAdminEye[aria-pressed=true]{background:var(--accent);color:white}.sb #sbTabs{align-items:center}.sb #sbTabs .rank-tab{min-width:0;white-space:nowrap;padding-inline:5px}.sb-editor-actions{display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap}.sb-editor-actions button{min-height:32px;padding:5px 10px}.sb-editor-actions small{margin-left:auto}
.sb-inline-editor .sb-editor-section{margin-top:8px}.sb-inline-editor .sb-editor-field{color:var(--ink)}.sb-inline-editor .sb-editor-field span{font-size:12px;color:var(--muted)}.sb-inline-editor .sb-editor-field input,.sb-inline-editor .sb-editor-field textarea{width:100%;font:inherit;color:var(--ink);background:var(--surface2);border:1px solid transparent;border-radius:10px;padding:9px;min-height:38px;box-sizing:border-box}.sb-inline-editor .sb-editor-field input[type=checkbox]{width:auto;min-height:0}.sb-inline-editor .sb-editor-field :disabled{opacity:.55}.sb-inline-editor .sb-editor-section{grid-template-columns:repeat(2,minmax(0,1fr))}.sb-inline-editor .sb-editor-section h4,.sb-inline-editor .sb-editor-field:has(textarea){grid-column:1/-1}.sb-inline-editor .sb-editor-footer{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.sb-inline-editor .sb-editor-status:empty{display:none}.sb-inline-editor .sb-editor-heading{align-items:center}
.sb-admin-jacket .score-jacket-level[data-diff=other]{background:var(--surface2);color:var(--ink)}.sb-admin-jacket .sb-jacket{width:100%;aspect-ratio:1;height:auto}.sb-admin-jacket .sb-jacket img{object-fit:cover}.sb-admin-jacket:focus-visible{outline:2px solid var(--accent)}
@media(max-width:500px){.sb-editor-section{grid-template-columns:1fr}}

body:has(#songsPage:not(.hidden)) .hero:has(.has-song){display:block!important}
body:has(#songsPage:not(.hidden)) .hero-banner.has-song img:not(.song-back){display:none}
body:has(#songsPage.hidden) .hero-banner .song-back{display:none}
.hero-banner .song-back{object-position:50% 40%}
.hero-banner .jacket-back{filter:blur(8px) brightness(.76);transform:scale(1.09)}
.bottom-nav{grid-template-columns:repeat(7,minmax(0,1fr))}
.bottom-tab{min-width:0;padding:0}
.sb{font:500 14px/1.45 'Red Hat Display',var(--body);color:var(--ink);overflow-wrap:anywhere}
.sb button,.sb input,.sb select,.sb-link{border:0;background:var(--surface2);color:var(--ink);font:inherit;font-weight:700;min-width:0;border-radius:8px;min-height:38px;padding:7px 11px;cursor:pointer}
.sb select,.sb input{width:100%;font-size:13px;text-overflow:ellipsis}
.sb input{cursor:text}
.sb .rank-tab{background:transparent;font-size:13px}
.sb .rank-tab.active,.sb button[aria-expanded=true],.sb button[aria-pressed=true],.sb .sb-primary{background:var(--accent);color:white}
.sb .rank-tabs{border:0;margin-bottom:12px}
.sb :focus-visible{outline:2px solid var(--accent-light);outline-offset:2px}
.sb .page-heading{align-items:center;margin-bottom:14px}
#sbCount,.sb small,.sb label,.sb-muted{color:var(--muted);font-weight:700;font-size:12px}
.sb-leaderboard-card{margin-bottom:5px}.sb .sb-leaderboard-card .personal-result-summary{display:grid;grid-template-columns:26px 56px minmax(0,1fr) auto;gap:8px;align-items:center}.sb-leaderboard-card .personal-result-copy{min-width:0;width:100%}.sb-leaderboard-card .personal-result-copy .rank-player-name{display:flex;align-items:center;gap:8px;width:100%;min-width:0}.sb-leaderboard-card .personal-result-copy>.rank-player-name{justify-content:flex-start;text-align:left}.sb-leaderboard-card .personal-result-copy>.rank-player-name>a{flex:0 0 auto;width:auto;min-width:0;margin:0;padding:0;justify-content:flex-start}.sb-leaderboard-card .personal-result-copy>.rank-player-name>span{flex:0 1 auto;min-width:0;margin:0;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sb-leaderboard-card .rank-player-name img{width:42px;height:42px;flex:none;border-radius:50%;object-fit:cover}.sb-query-wrap{min-width:0}.sb-query-wrap input{width:100%}.sb-query-wrap input::-webkit-search-cancel-button{display:none}.sb #sbClearQuery,.sb #sbFilter{display:flex;align-items:center;justify-content:center;gap:0;width:38px;height:38px;min-width:38px;min-height:38px;max-width:38px;box-sizing:border-box;padding:0;border-radius:10px;align-self:center;position:relative}.sb-data-filter-toggle svg{vertical-align:middle}.sb-tools{display:grid;grid-template-columns:minmax(0,1fr) 38px 38px 125px;gap:6px}
#sbQuery{background:var(--surface);font-size:15px}
.sb .sb-tools>.sb-query-wrap{height:38px;min-height:38px;padding:0;box-sizing:border-box;display:flex;align-items:stretch}.sb .sb-tools #sbQuery,.sb .sb-tools #sbSort{height:38px;min-height:38px;max-height:38px;box-sizing:border-box;margin:0;border-radius:10px}.sb .sb-tools{align-items:center}.sb .sb-tools #sbClearQuery,.sb .sb-tools #sbFilter{padding:0;margin:0;max-height:38px}
.sb-fields{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));align-items:end}
.sb-fields label{min-width:0;display:grid;gap:4px}
.sb-fields input,.sb-fields select{display:block;max-width:100%;min-width:0;height:39px}
#sbFilters{background:var(--surface);border-radius:10px;padding:12px;margin-bottom:12px}
.sb-diffs,.sb-actions{display:flex;flex-wrap:wrap;gap:5px;margin:12px 0}
.sb-diffs button,.sb-chip{font-size:11px;min-height:29px;font-weight:900;padding:4px 10px;border-radius:6px;flex:auto}
.sb-diffs button[data-d]{background:var(--dc);color:var(--dl)}
.sb-diffs button[data-d][aria-pressed=true],.sb-chip{background:var(--dc);color:var(--dl)}
.sb-diffs button[data-d][aria-pressed=true]{box-shadow:inset 0 0 0 2px currentColor}
.sb-diffs button[data-suggestions-only="true"]{outline:2px solid #ff394f;outline-offset:1px}
html[data-theme="dark"] .sb-diffs button[data-d],html[data-theme="dark"] .sb-diffs button[data-d][aria-pressed=true],html[data-theme="dark"] .sb-chip{background:var(--dl);color:var(--dc)}
.sb-chip{display:inline-block;flex:none;min-height:0;padding:2px 6px;font-size:11px;white-space:nowrap;line-height:1.55}
.sb-view-choice{display:flex;gap:3px}.sb .sb-view-choice button{font-size:12px!important;padding:6px!important;min-width:0!important}.sb-view-choice button[aria-pressed="true"]{background:var(--accent);color:var(--surface)}/* XX! stage catalog: full-height workspace, with a compact panel on portrait screens. */
#sbGameUnits[hidden],#sbGameSelection[hidden]{display:none!important}
body:has(#songsPage:not(.hidden) #sbBrowse:not(.hidden) #sbGameLayout.game){padding-bottom:0;overflow:hidden}
body:has(#songsPage:not(.hidden) #sbBrowse:not(.hidden)) .hero{display:none!important}
body:has(#songsPage:not(.hidden) #sbBrowse:not(.hidden)) main.shell{width:100%}
body:has(#songsPage:not(.hidden) #sbBrowse:not(.hidden) #sbGameLayout.game) main.shell{height:calc(100dvh - 68px)}
#songsPage:has(#sbBrowse:not(.hidden)){padding:0}
#songsPage:has(#sbBrowse:not(.hidden) #sbGameLayout.game){height:100%}
#sbBrowse:has(#sbGameLayout.game){height:100%;display:flex;flex-direction:column;min-height:0;background:#141d2e;color:#f4f7ff}
#sbBrowse .sb-catalog-controls{position:relative;z-index:3;flex:none;padding:10px clamp(10px,2vw,24px) 4px;background:var(--surface);color:var(--ink);box-shadow:0 6px 18px #11182720}
#sbBrowse .page-heading{margin:0 0 6px;min-height:0}
#sbBrowse .page-heading h1{font-size:20px;margin:0}
#sbBrowse .rank-tabs{margin-bottom:6px;padding:3px}
#sbBrowse .sb-tools{margin:0}
#sbBrowse .sb-diffs{margin:5px 0}
#sbBrowse:has(#sbGameLayout.game) #sbFilters{position:absolute;inset:100% 10px auto;max-height:55dvh;overflow:auto;box-shadow:0 12px 30px #0005;border:1px solid var(--line);margin:0}
#sbGameLayout.game{position:relative;isolation:isolate;overflow:clip;flex:1;min-height:0;display:grid;grid-template-columns:66px minmax(0,1.3fr) minmax(0,1fr);gap:clamp(8px,1.4vw,20px);padding:clamp(8px,1.4vw,20px);background:#172035;color:#f4f7ff;align-items:stretch}
#sbGameLayout.game:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(115deg,#101827d9,#172035b5),var(--game-cover,none) center/cover;filter:blur(22px);opacity:1;pointer-events:none}
#sbGameLayout.game:has(#sbGameUnits[hidden]){grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}#sbGameLayout.game:has(#sbGameSelection[hidden]){grid-template-columns:66px minmax(0,1fr)}#sbGameLayout.game:has(#sbGameUnits[hidden]):has(#sbGameSelection[hidden]){grid-template-columns:minmax(0,1fr)}
#sbGameUnits{display:flex;flex-direction:column;align-items:stretch;gap:6px;min-height:0;overflow:auto;padding:2px;scrollbar-width:thin}
#sbGameUnits button{min-height:48px;display:grid;gap:4px;justify-items:center;align-content:center;font-size:10px;line-height:1.15;padding:6px 4px;color:#e0e9fa;background:#ffffff0b;border:1px solid #ffffff24;border-radius:12px}
#sbGameUnits button[aria-pressed=true]{background:var(--accent);color:white;border-color:transparent}
#sbGameUnits button b{font-size:17px;font-weight:900;letter-spacing:-.03em}
#sbGameUnits button span{max-width:100%;overflow:hidden;text-overflow:ellipsis}
#sbGameLayout.game .sb-game-results{min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#ffffff30 transparent}
#sbGameLayout.game #sbList{display:grid;grid-template-columns:1fr;gap:5px;padding:2px 3px}
#sbGameLayout.game .sb-card{position:relative;display:flex;align-items:center;text-align:left;gap:12px;min-height:70px;padding:9px 12px;border:1px solid #ffffff12;background:#111b2b83;color:#f4f7ff;border-radius:12px;box-shadow:none}
#sbGameLayout.game .sb-card[aria-pressed=true]{min-height:88px;border-color:var(--accent-light);background:#edf4fff0;color:#142238;box-shadow:inset 4px 0 0 var(--accent)}
#sbGameLayout.game .sb-copy{min-width:0;gap:3px}
#sbGameLayout.game .sb-copy strong{font-size:clamp(14px,1.5vw,19px);font-weight:800;line-height:1.2}
#sbGameLayout.game .sb-copy small{color:inherit;font-size:11px;font-weight:600;line-height:1.2}
#sbGameLayout.game .sb-game-level{background:var(--dc);color:#182235;width:42px;height:42px;border-radius:13px;font-size:19px;font-weight:900;display:grid;place-items:center;flex:none}
#sbGameLayout.game .sb-game-art,#sbGameLayout.game .sb-game-art .sb-jacket{position:relative;width:48px;height:48px;border-radius:7px;flex:none}
#sbGameLayout.game .sb-gallery-progress{position:static;gap:5px;width:max-content;max-width:100%;margin-top:3px;justify-content:flex-start;background:none;padding:0}
#sbGameLayout.game .sb-gallery-mark{width:10px!important;height:10px!important;flex:0 0 10px;filter:none;--mark:#a1acc3}
#sbGameLayout.game .sb-gallery-mark:before{border:0}
#sbGameLayout.game .sb-gallery-mark[data-grade=ap]{--mark:linear-gradient(135deg,#ff80c8,#9d8cff,#5ce6ff)}
#sbGameLayout.game .sb-gallery-mark[data-grade=fc]{--mark:#f598c8}
#sbGameLayout.game .sb-gallery-mark:is([data-grade=pass],[data-grade=clear]){--mark:#f6d05d}
#sbGameLayout.game .sb-gallery-mark[data-grade=fail]{--mark:#192d60}
#sbGameLayout.game .sb-gallery-mark[data-grade=missing]{--mark:#65718a;opacity:.5}#sbGameLayout.game.game-grid .sb-gallery-mark[data-grade=missing]{--mark:#cbd0d9;opacity:1}
#sbGameLayout.game .sb-card[aria-pressed=true] .sb-gallery-mark[data-grade=unplayed]{--mark:#63738e}
#sbGameLayout.game .sb-gallery-mark[data-d=ap]:before{background:var(--mark,#a1acc3)}
#sbGameLayout.game .sb-gallery-mark[data-d=ap]:after{display:none}
#sbGameLayout.game .sb-game-bars{position:absolute;inset:7px 4px;display:none;align-items:flex-end;gap:2px;color:var(--accent);pointer-events:none}
#sbGameLayout.game .sb-card[aria-pressed=true].game-playing .sb-game-bars{display:flex}#sbGameLayout.game .sb-card[aria-pressed=true].game-playing .sb-game-art .sb-jacket{opacity:0}
#sbGameLayout.game .sb-game-bars i{flex:1;background:currentColor;height:100%;transform-origin:bottom;animation:sbGameBars var(--bar-duration,.7s) ease-in-out infinite alternate;animation-delay:var(--bar-delay)}
@keyframes sbGameBars{0%{transform:scaleY(.22)}28%{transform:scaleY(.85)}53%{transform:scaleY(.42)}78%{transform:scaleY(1)}100%{transform:scaleY(.58)}}
#sbGameSelection{min-width:0;min-height:0;overflow:auto;scrollbar-width:thin;align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:12px;border:2px solid #ffffff36;border-radius:22px;background:linear-gradient(155deg,#253b56e8,#142034ed);color:#fff;padding:clamp(12px,2vw,26px);box-shadow:inset 0 3px 0 var(--accent-light),0 10px 24px #0004}
#sbGameSelection .sb-game-info{display:grid;justify-items:center;text-align:center;gap:14px;min-width:0}
#sbGameSelection .sb-game-info>div{min-width:0;width:100%}
#sbGameSelection .sb-game-info .sb-jacket{display:block;width:min(100%,clamp(105px,26dvh,260px));height:auto;aspect-ratio:1;border-radius:14px;margin:0 auto;background-color:#31415a;box-shadow:0 8px 22px #0005}
#sbGameSelection h3{margin:0 0 4px;font-size:clamp(17px,2vw,25px);line-height:1.15;font-weight:900;color:#fff}
#sbGameSelection .sb-game-info small{color:#d9e3f2;font-size:12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#sbGameSelection .sb-game-diffs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;align-items:center}
#sbGameSelection .sb-game-diffs>div{display:grid;justify-items:center;gap:3px;min-width:0}
#sbGameSelection .sb-game-diffs button{width:100%;max-width:54px;aspect-ratio:1;min-height:0;border:2px solid var(--dc);border-radius:50%;background:#0000;color:var(--dc);padding:0;font-size:clamp(12px,1.8vw,22px);font-weight:900}
#sbGameSelection .sb-game-diffs button[aria-pressed=true]{background:var(--dc);color:#182235;box-shadow:0 0 0 3px #ffffff30}
#sbGameSelection .sb-game-diffs button:disabled{opacity:.28;cursor:default}
#sbGameSelection .sb-game-diffs small{font-size:clamp(7px,.8vw,10px);color:#d3ddec;white-space:nowrap;font-weight:800}
#sbGameSelection .sb-game-actions,#sbGameSelection .sb-game-transport{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#sbGameSelection .sb-game-actions .sb-chart-play,#sbGameSelection button{min-height:36px;border-radius:9px;font-size:12px;color:#fff;background:#ffffff14;border:1px solid #ffffff25;text-align:center}
#sbGameSelection .sb-game-actions .sb-chart-play{display:flex;align-items:center;justify-content:center;flex-direction:row;gap:7px}
#sbGameSelection .sb-game-actions .sb-chart-play img{width:19px;height:19px}
#sbGameSelection .sb-game-actions .sb-game-decide{background:var(--accent);border-color:transparent;color:#fff}
#sbGameSelection .sb-game-transport{grid-template-columns:repeat(2,minmax(0,1fr))}#sbGameSelection .sb-game-transport:has(button[hidden]){grid-template-columns:1fr}#sbGameSelection button[hidden],.sb-game-vocal[hidden]{display:none!important}
#sbGameSelection .sb-game-transport button{padding:5px 4px;min-height:32px;font-size:11px}
@media(min-width:760px) and (max-height:600px){#sbBrowse .sb-catalog-controls{display:grid;grid-template-columns:100px minmax(200px,1fr) minmax(280px,1.5fr);align-items:center;gap:4px 8px;padding:4px 10px 0}#sbBrowse .rank-tabs,#sbBrowse .page-heading{margin:0}#sbBrowse .sb-view-tools{grid-column:1/-1}#sbGameSelection{justify-content:flex-start;gap:6px;padding:8px}#sbGameSelection .sb-game-info{display:flex;text-align:left;gap:10px}#sbGameSelection .sb-game-info .sb-jacket{width:68px;flex:none}#sbGameSelection .sb-game-diffs button{max-width:34px}}
@media(max-width:540px){body:has(#songsPage:not(.hidden) #sbBrowse:not(.hidden) #sbGameLayout.game) main.shell{height:calc(100dvh - 61px)}}
@media(max-width:759px){
#sbGameLayout.game,#sbGameLayout.game:has(#sbGameUnits[hidden]){display:flex;flex-direction:column;gap:7px;padding:8px 8px max(8px,env(safe-area-inset-bottom))}
#sbGameUnits{flex:none;flex-direction:row;padding:0;gap:4px;overflow-x:auto;scrollbar-width:none}
#sbGameUnits button{min-width:48px;min-height:35px;padding:4px 7px;display:block;font-size:10px;white-space:nowrap}
#sbGameUnits button b{font-size:13px}#sbGameUnits button span{display:none}
#sbGameLayout.game .sb-game-results{flex:1}
#sbGameLayout.game .sb-card{min-height:57px;gap:8px;padding:6px 8px}
#sbGameLayout.game .sb-card[aria-pressed=true]{min-height:70px}
#sbGameLayout.game .sb-game-level{width:36px;height:36px;font-size:16px}
#sbGameLayout.game .sb-game-art,#sbGameLayout.game .sb-game-art .sb-jacket{width:38px;height:38px}
#sbGameSelection{flex:none;max-height:44dvh;justify-content:flex-start;gap:6px;padding:10px 12px;border-radius:17px}
#sbGameSelection .sb-game-info{display:flex;align-items:center;gap:10px;text-align:left}
#sbGameSelection .sb-game-info .sb-jacket{width:64px;flex:none}
#sbGameSelection .sb-game-info h3{font-size:16px}
#sbGameSelection .sb-game-info small{font-size:10px}
#sbGameSelection .sb-game-diffs button{max-width:35px;font-size:15px}
#sbGameSelection .sb-game-diffs small{font-size:8px}
#sbGameSelection .sb-game-actions .sb-chart-play,#sbGameSelection button{min-height:30px}
#sbGameSelection .sb-game-transport button{min-height:26px}
#sbBrowse .sb-catalog-controls{padding:6px 8px 2px}
#sbBrowse .page-heading h1{font-size:17px}
}
@media(prefers-reduced-motion:reduce){#sbGameLayout.game .sb-game-bars i{animation:none;height:55%}}
.sb-view-tools{display:flex;flex-direction:row;align-items:center;gap:4px}.sb-view-tools .sb-view-choice{flex:none;align-self:stretch}.sb-view-tools .sb-diffs{flex:1;min-width:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}.sb .sb-view-tools .sb-diffs button{min-width:0;padding:6px 1px;font-size:clamp(8px,2.3vw,13px);line-height:1;height:34px;box-sizing:border-box;white-space:nowrap}.sb #sbViewMode{width:34px;height:34px;min-height:0;aspect-ratio:1;border-radius:10px;display:grid;place-items:center;padding:4px!important;align-self:center}.sb-view-tools .sb-view-choice{align-self:center}.sb #sbViewMode svg{width:19px;height:19px}.sb-diffs button:disabled{opacity:.35;cursor:not-allowed}#sbList.sb-gallery{grid-template-columns:repeat(auto-fill,minmax(95px,1fr));gap:6px}.sb #sbList.sb-gallery .sb-card{position:relative;display:block;aspect-ratio:1;min-height:0;padding:0;touch-action:pan-y}.sb #sbList.sb-gallery .sb-card .sb-jacket{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;container-type:inline-size}.sb #sbList.sb-gallery .sb-card{overflow:hidden}.sb-gallery .score-jacket-level,.cm-song .score-jacket-level{font-size:14cqw;width:30cqw;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;min-width:0;min-height:0;padding:2cqw 0;line-height:1.1;white-space:nowrap}.sb-gallery .score-jacket-level,.cm-song .score-jacket-level{z-index:1}.sb-gallery-progress{position:absolute;bottom:1%;left:1%;right:1%;display:flex;align-items:center;justify-content:flex-start;gap:0;pointer-events:none}.sb-gallery-mark{width:12.5%;aspect-ratio:1;display:grid;place-items:center;filter:drop-shadow(0 0 1px #fff)}.sb-gallery-mark:before{content:'';width:72%;height:72%;transform:rotate(45deg);border:1px solid #fff;border-radius:2px;background:var(--mark,#50576e)}.sb-gallery-mark[data-d="ap"]:before{width:100%;height:100%;transform:none;border:0;background:#fff;clip-path:polygon(0 0,50% 20%,100% 0,80% 50%,100% 100%,50% 80%,0 100%,20% 50%)}.sb-gallery-mark[data-d="ap"]:after{content:'';position:absolute;width:85%;height:85%;background:var(--mark,#50576e);clip-path:polygon(0 0,50% 20%,100% 0,80% 50%,100% 100%,50% 80%,0 100%,20% 50%)}.sb-gallery-mark{position:relative}.sb-gallery-mark[data-grade="missing"]{--mark:#b5bbc5;opacity:1}.sb-gallery-mark[data-grade="fail"]{--mark:#192d60}.sb-gallery-mark[data-grade="pass"],.sb-gallery-mark[data-grade="clear"]{--mark:#f6d05d}.sb-gallery-mark[data-grade="fc"]{--mark:#f598c8}.sb-gallery-mark[data-grade="ap"]{--mark:linear-gradient(135deg,#ff80c8,#9d8cff,#5ce6ff)}@media(max-width:480px){#sbList.sb-gallery{grid-template-columns:repeat(3,minmax(0,1fr))}}
#sbList{display:grid;gap:9px;grid-template-columns:repeat(auto-fill,minmax(min(345px,100%),1fr))}
.sb button.sb-card{display:flex;padding:0;text-align:left;background:var(--surface);overflow:hidden;gap:12px;align-items:center;transition:background .15s}
.sb-card:hover,.sb button:hover,.sb-link:hover{filter:brightness(.96)}
.sb-jacket{height:94px;width:94px;flex:none;object-fit:cover;background:var(--surface2) center/cover no-repeat;display:block;overflow:hidden}
.sb-copy{display:grid;min-width:0;gap:2px;padding-right:8px;flex:1}
.sb-copy>span,.sb-copy>strong,.sb-copy>small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sb-copy strong{font-size:16px;line-height:1.22;font-weight:900}
.sb-copy>span{font-size:12px}
.sb-copy .sb-levels{display:flex;gap:3px;margin-top:3px}
.sb-levels .sb-chip{padding-inline:4px;min-width:22px;text-align:center}
.sb-levels .sb-chip.dim{opacity:.36}
.sb-empty{grid-column:1/-1;text-align:center;padding:30px 0}
#sbMore{height:1px}.sb-empty button{display:block;margin:16px auto}
.sb-block{background:var(--surface);border-radius:12px;margin:12px 0;padding:16px;min-width:0}
.sb h2,.sb h3,.sb p{margin:0 0 8px}
.sb h2{line-height:1.15;font-size:clamp(20px,3vw,30px);font-weight:900}
.sb h3{font-size:16px;font-weight:900}
.sb-hero{display:flex;align-items:center;gap:16px;position:relative;padding-right:42px;padding-bottom:24px}.sb-detail-copy{position:absolute;bottom:5px;right:5px;background:var(--accent);color:white!important;border-radius:8px}.sb-hero .sb-jacket{cursor:zoom-in}.sb-hero .sb-jacket[data-playing="preview"]{outline:2px solid var(--accent)}
.sb-hero .sb-jacket{height:clamp(88px,21vw,155px);width:clamp(88px,21vw,155px);border-radius:8px}
.sb-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin:12px 0}
.sb-facts div{min-width:0;background:var(--surface2);padding:10px;border-radius:8px}
.sb-facts b{display:block;font-size:16px}.sb .sb-xx-judgement{font-style:italic!important;font-synthesis:style;font-family:var(--body),system-ui,sans-serif}
.sb .sb-actions>*{font-size:12px;display:inline-flex;align-items:center;justify-content:center;flex:1;text-align:center;min-width:90px}
.sb-vocalists{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:9px}
.sb-vocalists:empty{display:none}
.sb-vocalist{display:inline-flex;align-items:center;min-height:34px;font-size:12px;font-weight:700;background:var(--surface2);border-radius:18px;padding:0 10px}
.sb-vocalist.character{padding:0;min-height:0;border-radius:50%;overflow:hidden}
.sb-vocalist img{width:38px;height:38px;object-fit:cover;border-radius:50%;display:block}
.sb-chart-heading{display:flex;align-items:center;gap:7px;min-height:34px;flex-wrap:wrap}
.sb-chart-difficulty{display:inline-flex;align-items:center;height:34px;flex:none;font-size:20px;font-weight:900;line-height:1;white-space:nowrap;color:var(--dc)}
html[data-theme="dark"] .sb-chart-difficulty{color:var(--dl)}
.sb-chart-heading> b{font-size:11px;white-space:nowrap}
#sbGameLayout.game:not(.game-grid) .sb-card .sb-external-download{width:42px;height:42px;top:50%;bottom:auto;transform:translateY(-50%);border-radius:13px;padding:0;box-sizing:border-box} @media(max-width:600px){#sbGameLayout.game:not(.game-grid) .sb-card .sb-external-download{width:36px;height:36px}} .sb-gallery .sb-card .sb-external-download,#sbGameLayout.game-grid .sb-card .sb-external-download{width:42px;height:42px;right:3px;bottom:3px;top:auto;transform:none;padding:0;box-sizing:border-box}.sb-download-menu{width:min(90vw,360px);box-sizing:border-box;padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink)}.sb-download-menu::backdrop{background:#0008}.sb-download-menu h3{margin:0 0 14px}.sb-download-menu .sb-download-option{display:block;width:100%;margin:7px 0;padding:12px;border:0;border-radius:10px;background:var(--surface2);color:var(--ink);font:inherit;text-align:left;cursor:pointer}.sb-download-menu .sb-download-cancel{text-align:center;opacity:.8}.sb-external-card,.sb-external-art{position:relative}.sb-external-art{display:block;flex:none;aspect-ratio:1}.sb-external-card .sb-game-art .sb-external-art{width:100%;height:100%}.sb-external-card{cursor:pointer}.sb-external-card>.sb-game-level{position:static}.sb .sb-external-card{position:relative}.sb .sb-external-card .sb-copy{padding-right:40px}.sb-gallery .sb-external-card .sb-jacket,.game-grid .sb-external-card .sb-jacket{width:100%;height:100%}.sb-external-card [data-diff=other]{background:#a0a4ad!important;color:#30343b!important}.sb-external-card .score-jacket-level,.sb-external-card .sb-game-level{position:absolute;top:0;left:0;z-index:2}.sb-external-art img{width:100%;height:100%;object-fit:cover;border-radius:8px}.sb-gallery .sb-external-art,.game-grid .sb-external-art{width:100%}.sb .sb-external-download{position:absolute;bottom:5px;right:5px;z-index:3;background:var(--surface2);color:var(--ink)}.sb .sb-card{position:relative}.sb .sb-card .sb-external-download{position:absolute;right:8px;bottom:8px;background:var(--dl);color:#242633;display:grid;place-items:center}.sb .sb-card:not(:has(.sb-gallery-progress)) .sb-external-download{top:50%;bottom:auto;transform:translateY(-50%)}.sb .sb-game-mobile-links .sb-external-download,.sb .sb-chart-links .sb-external-download,.sb .sb-hero .sb-external-download{position:static;background:var(--dl);color:#242633}.sb-chart-links{margin-left:auto;display:flex;align-items:center;gap:5px;flex:none}
.sb .sb-chart-link{display:grid;place-items:center;width:34px;height:34px;min-height:0;color:var(--ink);background:var(--surface2);border-radius:8px;padding:0;text-decoration:none}
.sb-chart-link .sb-download-icon{width:18px;height:18px;position:relative;display:block}
.sb .sb-chart-play{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:auto;padding:0 10px 0 7px;font-size:13px;font-weight:800;white-space:nowrap}
.sb-chart-play img{width:22px;height:22px;object-fit:contain;border-radius:4px;display:block}
.sb-download-icon:before{content:'';position:absolute;top:1px;left:8px;width:2px;height:10px;border-radius:1px;background:currentColor}
.sb-download-icon:after{content:'';position:absolute;left:5px;top:5px;width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);border-radius:1px}
.sb-download-icon{background:linear-gradient(currentColor,currentColor) center bottom/16px 2px no-repeat}
.sb audio[hidden]{display:none}
.sb-audio-bar{display:flex;align-items:center;gap:8px;background:var(--surface2);color:var(--ink);border-radius:9px;padding:4px 9px;margin-top:9px;min-height:40px}
.sb .sb-audio-play{flex:none;display:grid;place-items:center;width:32px;height:32px;min-height:0;background:transparent;color:var(--ink);padding:0;font-size:17px}
.sb .sb-audio-progress{appearance:none;-webkit-appearance:none;display:block;flex:1;min-width:0;width:0;height:26px;min-height:0;margin:0;padding:0;border:0;background:transparent;cursor:pointer}
.sb-audio-progress::-webkit-slider-runnable-track{height:5px;border:0;border-radius:10px;background:linear-gradient(to right,var(--accent) 0%,var(--accent) var(--progress,0%),var(--muted) var(--progress,0%),var(--muted) 100%)}
.sb-audio-progress::-moz-range-track{height:5px;border:0;border-radius:10px;background:linear-gradient(to right,var(--accent) 0%,var(--accent) var(--progress,0%),var(--muted) var(--progress,0%),var(--muted) 100%)}
.sb-audio-progress::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:12px;height:12px;margin-top:-3.5px;background:var(--accent);border:0;border-radius:50%}
.sb-audio-progress::-moz-range-thumb{width:12px;height:12px;background:var(--accent);border:0;border-radius:50%}
.sb-audio-time{font-size:11px;font-weight:700;color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}
.sb-audio-progress:disabled{opacity:.55}
.sb-audio-menu{position:relative;flex:none}
.sb-audio-menu summary{cursor:pointer;list-style:none;padding:5px 8px;font-size:20px;line-height:1}
.sb-audio-menu summary::-webkit-details-marker{display:none}
.sb-audio-menu a{position:absolute;right:0;top:100%;z-index:5;white-space:nowrap;background:var(--surface);color:var(--ink);border:1px solid var(--muted);border-radius:8px;padding:10px;text-decoration:none}
.sb summary{cursor:pointer;font-size:16px;font-weight:900}
.sb details[open]:not(.sb-audio-menu) summary{margin-bottom:12px}
.sb .sb-audio-menu summary{margin:0;font-size:20px;line-height:1;height:32px;box-sizing:border-box;display:grid;place-items:center}
.sb .sb-audio-menu{height:32px;margin:0;padding:0;border:0;background:transparent}
.sb .sb-audio-bar{overflow:visible;flex-wrap:nowrap}
.sb .sb-audio-menu a{top:auto;bottom:100%;margin-bottom:4px}
.sb-scroll{overflow:auto;max-height:62vh;border-radius:6px}
.sb-region-wrap{margin-top:12px}
.sb table{width:100%;border-collapse:collapse;font-size:13px;text-align:left}
.sb td,.sb th{padding:9px 10px;vertical-align:top;white-space:pre-line}
.sb th{background:var(--surface2);position:sticky;top:0;z-index:1}
.sb tr:nth-child(even){background:color-mix(in srgb,var(--surface2) 45%,transparent)}
.sb table:not(.sb-lyrics,.cm-grid) td:first-child,.sb table:not(.sb-lyrics,.cm-grid) th:first-child{white-space:nowrap;overflow-wrap:normal;width:112px;min-width:112px;box-sizing:border-box}
.sb .sb-sonolus{background:#777984;color:#fff}
.sb-lyrics td{min-width:147px;white-space:pre-line}
.sb-prose{white-space:pre-line;line-height:1.6}
.sb-element-tags{display:flex;flex-wrap:wrap;gap:5px;margin:0}
.sb .sb-element-tag{border:1px solid currentColor;border-radius:6px;padding:4px 8px;font-size:12px;line-height:1.3;background:transparent;color:var(--ink);min-height:0;cursor:pointer}
.sb-data-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;margin:6px 0;padding:8px;background:var(--surface2);border-radius:8px}
.sb-data-row img{width:44px;height:44px;object-fit:cover;border-radius:5px}
.sb-data-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
@media(min-width:760px){.sb-data-grid{grid-template-columns:repeat(8,minmax(0,1fr))}}
.sb .sb-data-heading{display:flex;align-items:center;justify-content:flex-start;width:100%;box-sizing:border-box;text-align:left;margin:0!important;padding:0;min-height:0;font-size:42px;line-height:1;color:var(--dc)}
html[data-theme="dark"] .sb-data-heading{color:var(--dl)}
.sb .sb-data-card[aria-busy=true]{opacity:.65}
.sb .sb-data-card{display:flex;flex-direction:column;align-items:stretch;text-align:center;gap:0;padding:3px;min-height:0;background:var(--tier-bg,var(--surface2));color:var(--tier-ink,var(--ink));overflow:hidden;border-radius:6px}
.sb-data-card .sb-data-copy{padding:3px 0;min-height:0}
.sb-data-card .sb-data-copy:empty{display:none}
.sb .sb-data-source{display:flex;justify-content:flex-end;gap:4px;margin:0 0 6px}
.sb .sb-data-source button{min-height:24px;padding:2px 8px;font-size:11px;background:transparent;color:var(--muted)}
.sb .sb-data-source button.active{background:var(--surface2);color:var(--ink)}
.sb .sb-data-source .sb-data-filter-toggle{flex:0 0 auto;margin-right:auto;border:1px solid var(--line);border-radius:5px;color:var(--accent);font-weight:800;white-space:nowrap}.sb .sb-data-source .sb-data-filter-toggle.active{background:var(--surface2);color:var(--accent)}.sb-data-filter-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px;align-items:center}.sb-data-filter-fields select,.sb-data-filter-fields input{width:100%;min-width:0;box-sizing:border-box;font-size:11px;padding:5px 4px}.sb-data-level-range{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;min-width:0}@media(max-width:480px){.sb-data-filter-fields{grid-template-columns:repeat(2,minmax(0,1fr))}.sb-data-level-range{grid-column:1/-1}}.sb-data-level-range input{text-align:center;appearance:textfield;-moz-appearance:textfield}.sb-data-level-range input::-webkit-inner-spin-button,.sb-data-level-range input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.sb-data-card .sb-data-copy strong{font-size:10px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sb-data-card .sb-data-copy small{font-size:10px;color:inherit;line-height:1.2;font-weight:400}
.sb-data-card img{width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:4px;flex:none}
.sb-data-card .sb-chip{flex:none;padding:4px 6px;min-height:0}
.sb-data-copy{flex:1;min-width:0}
.sb-data-copy strong,.sb-data-copy small{display:block}
.sb-patterns[hidden]{display:none}
.sb-patterns{border-top:3px solid var(--dc)}
.sb-pattern-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.sb-pattern-tools input[type=search]{flex:1;min-width:120px}.sb-pattern-tools label{display:flex;align-items:center;gap:4px;font-size:10px;color:var(--muted);justify-content:flex-end}.sb-pattern-tools .sb-lyrics-search-option input{width:12px;height:12px;min-height:0;margin:0;accent-color:var(--accent)}.sb-pattern-result{display:flex;align-items:center;gap:10px}.sb-pattern-jacket-link{display:block;width:64px;height:64px;flex-shrink:0;overflow:hidden;border-radius:8px}.sb-pattern-jacket-link img{width:100%;height:100%;object-fit:cover}.sb-pattern-jacket-link:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.sb-pattern-result>div{flex:1;min-width:0;display:grid;justify-items:start;gap:4px}.sb-pattern-result>button{flex-shrink:0}.sb-lyric-matches{font-size:11px;color:var(--muted);padding:6px 0;display:grid;gap:3px;overflow-wrap:anywhere}.sb-lyric-chart{margin-top:5px;height:clamp(240px,48vw,480px)}.sb-pattern-sentinel{height:1px}.sb-pattern-preview-slot[hidden]{display:none}.sb-lyric-match-line{line-height:1.55}.sb-lyric-match-line small{font-size:10px;color:var(--muted)}.sb-lyric-highlight{background:var(--accent);color:var(--surface);padding:1px 3px;border-radius:3px;font-weight:800}
.sb-pattern-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.sb-pattern-heading h3{margin:0}
.sb-pattern-note{background:var(--surface2);border-radius:8px;padding:10px;margin-bottom:10px}
.sb-pattern-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:8px}
.sb-pattern-card{display:flex;align-items:center;min-width:0;background:var(--surface2);border-radius:8px;overflow:hidden;margin:0}
.sb button.sb-pattern-image{width:clamp(90px,29vw,140px);height:clamp(88px,26vw,124px);flex:none;display:grid;place-items:center;min-height:0;padding:4px;border:0;border-radius:0;background:transparent;cursor:zoom-in}
.sb-pattern-image img{display:block;width:100%;height:100%;min-height:0;object-fit:contain}
.sb-pattern-card figcaption{flex:1;min-width:0;padding:8px 10px;text-align:left}
.xx-crop{height:min(53vh,560px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;position:relative;background:#717175;border-radius:10px;width:min(100%,440px);margin:auto}
.xx-crop canvas{cursor:crosshair}
.xx-pattern-files{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:8px}
.xx-pattern-files img{width:100%;height:160px;object-fit:contain}
.xx-pattern-gallery{display:flex;flex-wrap:wrap;justify-content:center;max-width:100%;gap:3px}
.sb-pattern-card.xx-multiple{flex-direction:column;align-items:stretch}
.xx-multiple .xx-pattern-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(120px,100%),1fr));padding:5px}
.sb .xx-multiple button.sb-pattern-image{width:100%;height:165px}
.sb-pattern-card figcaption{white-space:pre-line;overflow-wrap:anywhere}
.sb-pattern-card strong{display:block;margin-bottom:4px}
.sb-preview-box{position:relative;height:clamp(280px,48vw,560px);box-sizing:border-box;background:#10141e;color:#eef3ff;border-radius:10px;overflow:hidden}
.sb-watch{display:flex;flex-direction:column;padding:0;--sonolus-preview-background:#10141e;--sonolus-preview-accent:#65dccc;--sonolus-preview-button-background:#273345;--sonolus-preview-border:transparent;--sonolus-preview-radius:7px;--sonolus-preview-controls-padding:0;--sonolus-preview-font:12px 'Red Hat Display',sans-serif}
.sb-watch-viewport{position:relative;flex:1;min-height:0;overflow:hidden}
.sb-watch-stage{height:100%;width:100%;min-height:0}
.sb-watch-status,.sb-sheet-loading{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:10px;font-size:12px;font-weight:600;color:#bdc8db;pointer-events:none}
.sb-watch-status{background:#10141e;z-index:4}
.sb-watch-status.sb-watch-warning{inset:0 0 auto;background:transparent;padding:5px;text-shadow:0 1px 5px #000}
.sb .sb-watch-play,.sb .sb-watch-full{display:grid;place-items:center;color:white;background:transparent;border:0;padding:0;line-height:1;min-height:0;box-shadow:none}
.sb .sb-watch-play{position:absolute;z-index:5;top:50%;left:50%;transform:translate(-50%,-50%);width:60px;height:60px}
.sb-play-icon{display:block;width:35px;height:38px;background:currentColor;clip-path:polygon(15% 2%,96% 50%,15% 98%);filter:drop-shadow(0 2px 6px #000)}
.sb-watch.playing .sb-watch-play{opacity:0}
.sb-watch.playing .sb-watch-play:focus-visible{opacity:1}
.sb-watch.playing .sb-play-icon{clip-path:none;background:linear-gradient(to right,transparent 16%,currentColor 16% 38%,transparent 38% 62%,currentColor 62% 84%,transparent 84%)}
.sb-watch-play:disabled{visibility:hidden}
.sb .sb-watch-full{flex:none;width:30px;height:30px}
.sb-full-icon{display:block;width:18px;height:18px;background:linear-gradient(currentColor,currentColor) left top/7px 2px no-repeat,linear-gradient(currentColor,currentColor) left top/2px 7px no-repeat,linear-gradient(currentColor,currentColor) right top/7px 2px no-repeat,linear-gradient(currentColor,currentColor) right top/2px 7px no-repeat,linear-gradient(currentColor,currentColor) left bottom/7px 2px no-repeat,linear-gradient(currentColor,currentColor) left bottom/2px 7px no-repeat,linear-gradient(currentColor,currentColor) right bottom/7px 2px no-repeat,linear-gradient(currentColor,currentColor) right bottom/2px 7px no-repeat;border-radius:2px}
.sb-watch-controls{display:flex;align-items:center;gap:9px;padding:2px 9px;min-height:36px;background:#10141e;flex:none}
.sb .sb-watch-timeline{appearance:none;-webkit-appearance:none;display:block;flex:1;min-width:0;width:0;height:26px;min-height:0;margin:0;padding:0;border:0;background:transparent;cursor:pointer}
.sb-watch-timeline::-webkit-slider-runnable-track{height:6px;border:0;border-radius:10px;background:linear-gradient(to right,#fff 0%,#fff var(--progress,0%),#ffffff38 var(--progress,0%),#ffffff38 100%)}
.sb-watch-timeline::-moz-range-track{height:6px;border:0;border-radius:10px;background:linear-gradient(to right,#fff 0%,#fff var(--progress,0%),#ffffff38 var(--progress,0%),#ffffff38 100%)}
.sb-watch-timeline::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:12px;height:12px;margin-top:-3px;background:white;border:0;border-radius:50%;cursor:grab}
.sb-watch-timeline::-moz-range-thumb{width:12px;height:12px;background:white;border:0;border-radius:50%;cursor:grab}
.sb-watch-time{font-size:10px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;color:#eef3ff}
.sb-watch-options{margin:8px 0;background:var(--surface2);border-radius:8px;padding:10px 12px}
.sb-watch-options summary{font-weight:700;cursor:pointer}
.sb-watch-fields{display:grid;gap:7px;padding-top:10px}
.sb-watch-option,.sb-watch-option label{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;font-weight:600;color:var(--ink)}
.sb-watch-option label{width:100%;cursor:pointer}
.sb .sb-watch-option select{width:auto;min-width:115px;max-width:55%;background:var(--surface);min-height:32px;padding:4px 7px}
.sb-speed-control{display:flex;align-items:center;gap:4px}
.sb .sb-watch-option input[type=number]{width:60px;background:var(--surface);text-align:center;min-height:32px;padding:4px;appearance:textfield;-moz-appearance:textfield}
.sb-watch-option input[type=number]::-webkit-inner-spin-button,.sb-watch-option input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.sb .sb-speed-step{display:grid;place-items:center;width:32px;height:32px;min-height:0;font-size:18px;line-height:1;padding:0;background:var(--surface)}
.sb .sb-speed-step:disabled{opacity:.45}
.sb .sb-watch-option input[type=checkbox]{width:19px;height:19px;min-height:0;accent-color:var(--accent);cursor:pointer}
.sb-watch-option input:disabled{opacity:.5}

dialog.xx-watch-screen[open],.sb .sb-watch:fullscreen,.sb-watch.sb-preview-box:fullscreen,.xx-watch-screen>.sb-watch.sb-preview-box{position:fixed!important;inset:0!important;box-sizing:border-box;width:100vw!important;height:100dvh!important;max-height:none!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:#10141e}
dialog.xx-watch-screen::backdrop{background:#10141e}
.xx-watch-screen .sb-watch-controls,.sb-watch:fullscreen .sb-watch-controls{padding-bottom:max(2px,env(safe-area-inset-bottom))}
.sb .xx-replay-options{display:flex;flex-wrap:nowrap;gap:5px;font-size:clamp(10px,3vw,13px);padding:7px 10px;margin:6px 0 0;white-space:nowrap;min-height:32px}
.sb .xx-replay-options label{width:auto;margin:0 0 0 auto;gap:6px;font-size:inherit}
.sb .xx-replay-options input[type=checkbox]{margin:0;width:17px;height:17px;flex:none}
.xx-mirror-tag{display:inline-flex;align-items:center;justify-content:center;justify-self:start;width:max-content;font:900 10px/1 Rodin,var(--display);letter-spacing:.045em;padding:.35em .72em;border-radius:.5em;color:#74f6e5;background:#444365}
.xx-replay-options .xx-mirror-tag{font-size:clamp(8px,2.4vw,10px)}

.sb-sheet{overflow:auto;overscroll-behavior:contain}
.sb-sheet img{display:block;height:100%;width:auto;max-width:none;transform-origin:center}
.sb-sheet img[hidden]{display:none}
.sb-preview-error{display:grid;place-items:center;text-align:center}
.sb-preview-error .sb-empty{padding:10px;margin:0}
@media(max-width:600px){
.sb-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
.sb-tools{grid-template-columns:minmax(0,1fr) 38px 38px 94px}
.sb .sb-tools>*{font-size:12px;padding:7px}
.sb .sb-tools #sbQuery{font-size:13px}
.sb-block{padding:12px}
.sb-diffs{gap:4px}
.sb-diffs button{padding:5px 4px;font-size:clamp(9px,2.55vw,11px);min-height:34px}
.sb-chart-picker button[data-d]{height:34px;line-height:1;flex:1 1 0;min-width:0;font-size:16px;padding:5px 4px}
.sb-facts{grid-template-columns:repeat(2,minmax(0,1fr))}
.sb-hero{gap:11px}
.sb-hero h2{font-size:19px}
.sb-copy strong{font-size:15px}
.sb-card .sb-jacket{height:90px;width:90px}
}
@media(max-width:370px){.sb-card .sb-jacket{height:82px;width:82px}.sb button.sb-card{gap:7px}.sb-levels .sb-chip{font-size:10px;min-width:18px;padding-inline:3px}}
#sbGameUnits{border-radius:26px;background:#26244999}
#sbGameUnits button{background:transparent;border:none;color:white;padding:5px;font-weight:800;overflow-wrap:anywhere}
#sbGameUnits button[aria-pressed=true]{background:#ffffff19;color:#84fff2}
#sbGameLayout.game.game-grid #sbList{grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(10px,1.4vw,25px);padding:9px}
#sbGameLayout.game.game-grid .sb-card{display:block;width:100%;height:auto;min-height:0;aspect-ratio:1;padding:0;border:0;border-radius:4px;box-shadow:none;background:#242547;overflow:visible}
#sbGameLayout.game.game-grid .sb-card[aria-pressed=true]{outline:3px solid white;outline-offset:3px;color:#91fff2}
#sbGameLayout.game.game-grid .sb-game-art,#sbGameLayout.game.game-grid .sb-game-art .sb-jacket{display:block;width:100%;height:100%;border-radius:4px}
#sbGameLayout.game.game-grid .sb-card{container-type:inline-size}
#sbGameLayout.game.game-grid .sb-game-level{position:absolute;z-index:2;inset:0 auto auto 0;border-radius:4px 0 7px 0;width:30cqw;height:auto;min-width:0;min-height:0;max-width:100%;box-sizing:border-box;font-family:var(--display);font-size:14cqw;display:flex;align-items:center;justify-content:center;text-align:center;padding:2cqw 0;line-height:1.1;white-space:nowrap;box-shadow:0 1px 3px #0002}
#sbGameLayout.game.game-grid .sb-game-level[data-d="ez"]{color:#234a76}
#sbGameLayout.game.game-grid .sb-game-level[data-d="nm"]{color:#355c2c}
#sbGameLayout.game.game-grid .sb-game-level[data-d="hr"]{color:#8b481b}
#sbGameLayout.game.game-grid .sb-game-level[data-d="ex"]{color:#742d35}
#sbGameLayout.game.game-grid .sb-game-level[data-d="ms"]{color:#4b356e}
#sbGameLayout.game.game-grid .sb-game-level[data-d="ap"]{color:#713e58}
#sbGameLayout.game.game-grid .sb-copy{display:contents}
#sbGameLayout.game.game-grid .sb-copy>:not(.sb-gallery-progress){display:none}
#sbGameLayout.game.game-grid .sb-gallery-progress{position:absolute;inset:auto 1% 1%;width:98%;gap:0;display:flex}
#sbGameLayout.game.game-grid .sb-gallery-mark{width:12.5%!important;height:auto!important;flex:0 0 12.5%;aspect-ratio:1;--mark:#444461}
#sbGameLayout.game.game-grid .sb-gallery-mark:before{border:1.5px solid white;box-sizing:border-box}#sbGameLayout.game.game-grid .sb-gallery-mark[data-d=ap]:before{background:white;border:0}
#sbGameLayout.game.game-grid .sb-gallery-mark[data-d=ap]:after{display:block;width:80%;height:80%;background:var(--mark,#444461)}
.sb-gallery .sb-gallery-mark[data-d=ap]:after{width:80%;height:80%}.sb #sbList.sb-gallery .sb-gallery-progress{inset:auto 1% 1%;width:98%;gap:0}.sb #sbList.sb-gallery .sb-gallery-mark{width:12.5%;flex:0 0 12.5%;height:auto;aspect-ratio:1}.sb #sbList.sb-gallery .sb-gallery-mark:before{border:1.5px solid white;box-sizing:border-box}.sb #sbList.sb-gallery .sb-gallery-mark[data-d=ap]:before{border:0}
#sbGameLayout.game.game-grid .sb-gallery-mark[data-grade=ap]{--mark:linear-gradient(135deg,#fc8bea,#80fbff)}
#sbGameLayout.game.game-grid .sb-gallery-mark[data-grade=fc]{--mark:#ff8ad7}
#sbGameLayout.game.game-grid .sb-gallery-mark:is([data-grade=pass],[data-grade=clear]){--mark:#ffd941}
#sbGameLayout.game.game-grid .sb-gallery-mark[data-grade=fail]{--mark:#192d60}
#sbGameLayout.game.game-grid .sb-card[aria-pressed=true].game-playing .sb-game-bars{display:none}#sbGameLayout.game.game-grid .sb-card[aria-pressed=true].game-playing .sb-game-art .sb-jacket{opacity:1}
#sbGameSelection{position:relative;box-sizing:border-box;width:100%;max-width:440px;justify-self:center;justify-content:safe center;gap:8px;padding:24px 14px 12px;border:6px solid #302e56;border-radius:34px;background:linear-gradient(150deg,#656580,#363553 70%);box-shadow:inset 0 0 0 2px #ffffff38,0 0 0 2px #9998ce77,0 4px 12px #08082266}
#sbGameSelection:before{content:"";position:absolute;top:0;left:34%;width:32%;height:12px;background:#302e56;border-radius:0 0 14px 14px}
#sbGameSelection .sb-game-info{gap:7px}
#sbGameSelection .sb-game-info>div{overflow:hidden}
#sbGameSelection .sb-game-info>div>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sbGameSelection .sb-game-info .sb-jacket{width:min(65%,max(70px,calc(100dvh - 535px)),252px)}
#sbGameSelection .sb-game-actions{display:flex;justify-content:center}
#sbGameSelection .sb-game-actions .sb-chart-play{width:46%;border-radius:40px;border:2px solid #81ffeb;color:#81ffeb;font-size:15px;padding:4px}
#sbGameSelection .sb-game-decide{position:absolute;right:9px;top:14px;width:34px;font-size:22px;background:transparent;border:none;z-index:1}
#sbGameSelection .sb-game-transport{display:flex;justify-content:center;gap:24px}
#sbGameSelection .sb-game-transport button,#sbGameSelection .sb-version{display:grid;place-items:center;position:relative;width:48px;min-height:34px;background:transparent;color:white;border:0;padding:0}
#sbGameSelection .sb-version:has(select:disabled){opacity:.35}
#sbGameVocalMenu{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
#sbGameSelection .sb-version:focus-within{outline:2px solid #85ffef}
@media(max-height:700px),(max-width:759px){
#sbGameSelection{padding:14px 10px 5px;gap:3px;border-width:4px;border-radius:23px}
#sbGameSelection:before{height:8px}
#sbGameSelection .sb-game-info{display:flex;text-align:left;align-items:center;padding-right:34px}
#sbGameSelection .sb-game-info .sb-jacket{width:clamp(44px,9dvh,68px);flex:none}
#sbGameSelection .sb-game-info h3{font-size:15px}
#sbGameSelection .sb-game-info>div{font-size:11px}
#sbGameSelection .sb-game-diffs button{max-width:34px;font-size:14px}
#sbGameSelection .sb-game-actions .sb-chart-play{min-height:29px;font-size:13px}
#sbGameSelection .sb-game-transport button,#sbGameSelection .sb-version{min-height:29px}
#sbGameSelection .sb-game-transport svg{width:22px;height:22px}
}
@media(max-width:759px){#sbGameSelection{align-self:center;max-height:47dvh}#sbGameUnits button{flex:none}#sbGameUnits svg{height:21px}}
@media(max-height:490px) and (orientation:landscape){
#sbGameLayout.game{display:grid;grid-template-columns:48px minmax(0,1fr) minmax(265px,42%);padding:6px}
#sbGameUnits{flex-direction:column;overflow:auto}
#sbGameSelection{align-self:stretch;max-height:100%}
#sbGameSelection .sb-game-actions{position:relative}
#sbGameSelection .sb-game-transport{position:absolute;bottom:5px;left:4%;width:92%;justify-content:space-between;pointer-events:none}
#sbGameSelection .sb-game-transport>*{pointer-events:auto}
#sbGameSelection{justify-content:space-between}
}

.sb button.sb-card:has(.sb-list-copy){position:relative;padding-right:30px}.sb-song-copy{display:grid;place-items:center;width:30px;height:30px;cursor:pointer;color:inherit}.sb-song-copy svg{width:18px;height:18px}.sb-list-copy{position:absolute;bottom:2px;right:2px}.sb-game-copy,.sb-game-mv{display:none}@media(pointer:coarse){#sbGameSelection .sb-game-copy{display:grid;position:absolute;right:9px;top:48px;width:34px;height:26px;color:white}#sbGameSelection .sb-game-copy svg{width:14px;height:14px}#sbGameSelection .sb-game-mv{display:grid;place-items:center;position:absolute;right:9px;top:74px;width:34px;height:26px;color:white}#sbGameSelection .sb-game-mv svg{width:14px;height:14px}#sbGameSelection .sb-game-info{padding-right:34px}}

.sb-game-mobile-links{display:contents}@media(pointer:coarse) and (max-width:759px){#sbGameSelection .sb-game-info{position:relative;padding-right:24px}#sbGameSelection .sb-game-info .sb-jacket{border-radius:0}#sbGameSelection .sb-game-info>.sb-game-mobile-links{display:flex;flex-direction:column;justify-content:space-between;align-items:center;position:absolute;right:0;top:0;width:22px;height:clamp(62px,17vw,104px);max-height:100%;overflow:visible}#sbGameSelection .sb-game-mobile-links :is(.sb-game-decide,.sb-game-copy,.sb-game-mv){position:static;display:grid;place-items:center;width:22px;height:20px;min-height:0;padding:0;margin:0;font-size:13px;line-height:1;color:white}#sbGameSelection .sb-game-mobile-links svg{width:12px;height:12px}}

#sbGameSelection .sb-game-cover-row{position:relative;display:flex;align-items:center;justify-content:center;overflow:visible;width:100%}#sbGameSelection .sb-game-cover-row>.sb-game-mobile-links{position:absolute;right:0;top:0;bottom:0;height:auto;width:28px;display:flex;flex-direction:column;justify-content:flex-start;gap:12px;align-items:center;overflow:visible}#sbGameSelection .sb-game-mobile-links :is(.sb-game-copy,.sb-game-mv){position:static;display:grid;place-items:center;width:28px;height:28px;margin:0;color:white}#sbGameSelection .sb-game-mobile-links svg{width:20px;height:20px}#sbGameSelection .sb-game-cover-row .sb-jacket{cursor:pointer;border-radius:0}@media(min-width:760px){#sbGameSelection{gap:clamp(12px,3cqh,28px)}#sbGameSelection .sb-game-info{gap:clamp(12px,3cqh,24px)}#sbGameSelection .sb-game-controls{gap:14px}#sbGameSelection .sb-game-actions .sb-chart-play{width:60%}}@media(max-width:759px){#sbGameSelection .sb-game-info>.sb-game-cover-row{width:clamp(62px,17vw,104px);flex:none;position:static}#sbGameSelection .sb-game-cover-row .sb-jacket{width:100%}#sbGameSelection .sb-game-cover-row>.sb-game-mobile-links{right:0;width:24px;bottom:auto;height:clamp(62px,17vw,104px);justify-content:space-evenly;gap:0}#sbGameSelection .sb-game-mobile-links svg{width:16px;height:16px}}
/* Game picker: docked portrait phone and compact landscape phone */
#sbGameSelection .sb-game-controls{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-width:0}
#sbGameSelection .sb-game-controls .sb-game-actions{flex:1;justify-content:flex-end}
#sbGameSelection .sb-game-controls .sb-chart-play{width:min(100%,150px)}
#sbGameSelection .sb-game-controls .sb-game-transport{position:static;width:auto;gap:8px;pointer-events:auto}
#sbGameSelection .sb-game-controls .sb-game-transport>*{width:34px}
@media(orientation:portrait){
#sbGameLayout.game,#sbGameLayout.game:has(#sbGameUnits[hidden]){display:flex;flex-direction:column;padding:6px 8px 0;gap:6px}
#sbGameUnits{flex:none;flex-direction:row;overflow-x:auto}
#sbGameLayout.game .sb-game-results{flex:1;min-height:0;position:relative;z-index:0;margin-bottom:-32px;padding-bottom:38px}
#sbGameLayout.game #sbGameSelection{z-index:1;isolation:isolate}
#sbGameSelection{flex:none;align-self:center;width:100%;max-width:560px;max-height:46dvh;overflow:auto;border-radius:32px 32px 0 0;border-bottom:0;padding:24px 16px max(12px,env(safe-area-inset-bottom));gap:12px;justify-content:flex-start;background:linear-gradient(150deg,#777894,#555474)}
#sbGameSelection:before{height:13px;left:30%;width:40%}
#sbGameSelection .sb-game-info{display:flex;align-items:flex-start;text-align:left;gap:12px;padding-right:24px}
#sbGameSelection .sb-game-info .sb-jacket{width:clamp(62px,17vw,104px);flex:none;margin:0}
#sbGameSelection .sb-game-info h3{font-size:clamp(15px,4vw,22px)}
#sbGameSelection .sb-game-info>div{font-size:12px}
#sbGameSelection .sb-game-diffs button{max-width:44px;font-size:17px}
#sbGameSelection .sb-game-diffs small{font-size:9px}
}
@media(orientation:landscape){
#sbGameLayout.game{display:grid;grid-template-columns:clamp(40px,6vw,66px) minmax(0,1.35fr) minmax(0,1fr);gap:10px;padding:8px}
#sbGameSelection{align-self:stretch;max-height:100%;max-width:420px;justify-content:safe center;padding:18px 12px 10px;gap:7px;overflow:auto;container-type:size}
#sbGameSelection .sb-game-info{display:flex;flex-direction:column;align-items:stretch;text-align:left;gap:6px;padding:0}
#sbGameSelection .sb-game-info .sb-jacket{width:min(66%,39cqh);max-width:220px;align-self:center;margin:0 auto}
#sbGameSelection .sb-game-info h3{font-size:clamp(12px,5.5cqw,20px)}
#sbGameSelection .sb-game-info>div{font-size:clamp(10px,4cqw,14px)}
#sbGameSelection .sb-game-diffs button{max-width:min(42px,13cqh);font-size:clamp(11px,5cqw,19px)}
#sbGameSelection .sb-game-diffs small{font-size:clamp(6px,2.7cqw,10px)}
#sbGameSelection .sb-game-controls{flex-wrap:wrap;justify-content:center;gap:4px}
#sbGameSelection .sb-game-controls .sb-game-actions{flex:0 0 100%;justify-content:center}
#sbGameSelection .sb-game-controls .sb-game-transport{justify-content:center}
}

`

export const songScript = String.raw`
(()=>{
'use strict'
const $=id=>document.getElementById('sb'+id)
const make=(tag,cls='',str='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=str;return el}
const btn=(label,action,cls='')=>{const el=make('button',cls,label);el.type='button';el.onclick=action;return el}
function safe(s){try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
function sonolusSource(){try{return localStorage.getItem('xx.sonolus.source')||'sbuga'}catch{return 'sbuga'}}
function addLink(box,label,url){if(!safe(url))return;const a=make('a','sb-link',label);if(label==='Sonolus')a.classList.add('sb-sonolus');a.href=safe(url);a.target='_blank';a.rel='noopener noreferrer';box.append(a)}
function select(el,choices,value){el.replaceChildren(...choices.map(([key,label])=>new Option(label,key)));if(choices.some(c=>c[0]===value))el.value=value;return el}
function label(box,title,control){const l=make('label','',title);l.append(control);box.append(l)}
const colors={other:'#a0a4ad',ez:'#a5c4f5',nm:'#b8d9a7',hr:'#facd9d',ex:'#e99999',ms:'#b6a7d5',ap:'#d5a7bb'}
const lightColors={other:'#d5d7dc',ez:'#dceaff',nm:'#e5f4dc',hr:'#ffead5',ex:'#fbd6d6',ms:'#e5dcf5',ap:'#f5dce8'}
const names={ez:'EASY',nm:'NORMAL',hr:'HARD',ex:'EXPERT',ms:'MASTER',ap:'APPEND'}
const modes=Object.keys(names).reverse()
const yes=v=>/^(true|1|yes)$/i.test(v)
const diffs=s=>s._adminRows?[...modes,'other'].filter(d=>s._adminRows[d]):s.externalURL&&s.otherPlayLevel?['other']:modes.filter(d=>+s[d+'PlayLevel']>0)
const level=(s,d)=>s[d+'PlayLevel']+(yes(s[d+'IsPlus'])?'+':'')
const artist=s=>[...new Set([s.displayCreatorArtist,...diffs(s).map(d=>s[d+'Charters'])].filter(Boolean))].join(' · ')||s.unit||s.romanizedTitle||''
const vocalists=s=>[...new Set(Object.entries(s).filter(([k])=>/^(?:v\d+singers|vocalists|singers|characterNames)$/i.test(k)).sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})).flatMap(([,v])=>String(v).split(/[,;、\n]+/).map(x=>x.trim()).filter(Boolean)))].join(', ')
const fold=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'')
function date(v){
 if(!v)return ''
 const m=v.match(/^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})/)
 if(!m)return ''
 const [y,mo,d]=m[1].length===4?[m[1],m[2],m[3]]:[m[3],m[2],m[1]]
 return +y>1970?y+'-'+mo.padStart(2,'0')+'-'+d.padStart(2,'0'):''
}
const unknown='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest'
const loadedSongJackets=new Map()
function jacket(s){
 const slot=make('span','sb-jacket'),key=kind+':'+songRouteId(s),cached=loadedSongJackets.get(key)
 slot.style.backgroundImage='url('+JSON.stringify(cached||unknown)+')';slot.style.backgroundSize='cover';slot.style.backgroundPosition='center'
 const im=make('img');im.alt='';im.loading='lazy';im.style.cssText='width:100%;height:100%;object-fit:cover;opacity:0'
 const ready=()=>{if(!im.naturalWidth)return;loadedSongJackets.set(key,im.currentSrc||im.src);im.style.opacity='1';slot.style.backgroundImage='none'}
 im.addEventListener('load',ready)
 if(s._adminRows){im.src=safe(s.jacketUrl)||unknown;im.onerror=()=>{im.onerror=null;im.src=unknown}}else if(s.externalURL)im.src=s.externalCover||unknown;else window.xxSongCover.set(im,s,songKind(s),unknown);slot.append(im);if(im.complete)ready()
 return slot
}
const chartLeaderboardCache=new Map()
function chartLeaderboard(parent,s,d){
 let endpoint;try{endpoint=new URL(String(s[d+'LevelLink']||s.externalURL||'').replace(/^sonolus:/i,'https:'));if(endpoint.origin!=='https://untitledcharts.com'||!/^\/(?:sonolus\/)?levels\/[\w.-]+\/?$/.test(endpoint.pathname))return;endpoint.pathname=endpoint.pathname.replace(/^\/levels\//,'/sonolus/levels/').replace(/\/$/,'')+'/leaderboards/arcade_score_speed/records/list';endpoint.search='';endpoint.hash=''}catch{return}
 const section=make('details','song-personal-best'),heading=make('summary','','Leaderboard'),list=make('div'),status=make('p'),more=btn('Load more',()=>load());section.append(heading,list,status,more);parent.append(section);more.hidden=true
 let page=0,offset=0,pending=false,finished=false,lastPage=false,buffer=[]
 async function load(){
  if(pending||finished)return;pending=true;more.hidden=true;status.textContent='Loading leaderboard…'
  try{
   if(!buffer.length){endpoint.searchParams.set('page',String(page));const key=endpoint.href;let cached=chartLeaderboardCache.get(key);if(!cached||Date.now()-cached.at>300000){const response=await fetch(key,{credentials:'omit'});if(!response.ok)throw Error('Leaderboard unavailable');const data=await response.json();if(!Array.isArray(data.records)||!Number.isInteger(data.pageCount))throw Error('Invalid leaderboard');cached={at:Date.now(),data};if(chartLeaderboardCache.size>=100)chartLeaderboardCache.delete(chartLeaderboardCache.keys().next().value);chartLeaderboardCache.set(key,cached)}buffer=cached.data.records.slice();page++;lastPage=page>=cached.data.pageCount||!buffer.length}
   for(const record of buffer.splice(0,10)){
    const user=record.playerUser||{},handle=String(user.handle||''),name=String(user.title||user.name||handle||'Unknown player'),card=make('details','personal-result-card sb-leaderboard-card'),head=make('summary','personal-result-summary'),copy=make('div','personal-result-copy'),score=make('div','personal-result-score'),body=make('div','personal-result-body'),value=String(record.value||''),parts=value.split('|'),grade=parts.length>1?parts[0].trim():'';
    copy.append(make('strong','personal-result-title',name));score.append(make('strong','qualification-score-pp',parts.length>1?parts.slice(1).join('|').trim():value));const art=make('span','personal-result-jacket'),img=make('img');img.alt='';if(s.externalURL)img.src=s.externalCover||unknown;else window.xxSongCover.set(img,s,kind,unknown);art.append(img);const marker=make('span','personal-result-status');marker.dataset.grade=({AP:'ap',FC:'fc',P:'pass',F:'fail',CLEAR:'clear',PASS:'pass',FAIL:'fail'})[grade.toUpperCase()]||grade.toLowerCase();marker.dataset.diff=d;marker.title=grade;if(grade)art.append(marker);const badge=make('span','score-jacket-level',level(s,d));badge.dataset.diff=d;art.append(badge);
    head.append(make('span','personal-result-rank','#'+(++offset)),art,copy,score);if(record.description)body.append(make('div','personal-result-comment',String(record.description)));card.append(head,body);list.append(card);
    window.xxLeaderboardPlayer?.(handle,name).then(el=>{if(copy.isConnected)copy.replaceChildren(el)}).catch(()=>{})
    let loaded=false,loading=false;card.addEventListener('toggle',async()=>{if(!card.open||loaded||loading)return;loading=true;const status=make('p','personal-result-meta','Loading score details…');body.append(status);try{
     const recordName=String(record.name||'');if(!/^[\w.-]{1,250}$/.test(recordName))throw Error();
     const detailURL=new URL(endpoint.href);detailURL.pathname=detailURL.pathname.replace(/\/list$/,'/'+encodeURIComponent(recordName));detailURL.search='';
     const response=await fetch(detailURL,{credentials:'omit'});if(!response.ok)throw Error();const detail=await response.json();const replay=detail.replays?.find(r=>String(r.name)===recordName&&String(r.authorUser?.handle)===handle);if(!replay)throw Error();if(replay.level?.name&&String(replay.level.name)!==decodeURIComponent(detailURL.pathname.split('/')[3]||''))throw Error();const replayHost=make('div'),replayButton=btn('Watch replay',()=>{replayButton.remove();window.xxMountPersonalReplay?.(replayHost,recordName,null,true)});body.append(replayButton,replayHost);
     const raw=await fetch('/api/leaderboard/replay?id='+encodeURIComponent(recordName)+'&replay=replayData');if(!raw.ok)throw Error();let bytes=new Uint8Array(await raw.arrayBuffer());if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());const payload=JSON.parse(new TextDecoder().decode(bytes)),result=payload.result;if(!result)throw Error();
     const fields=make('div','personal-result-judgements');for(const k of ['perfect','great','good','bad','miss','combo']){if(result[k]==null&&k!=='bad')continue;const field=make('div','personal-result-stat');field.append(make('small','',k.toUpperCase()),make('strong','',String(result[k]??0)));fields.append(field)}body.insertBefore(fields,replayButton.isConnected?replayButton:replayHost);let playedAt=Number(payload.saveTime??payload.startTime);if(playedAt>0&&playedAt<1e12)playedAt*=1000;if(Number.isFinite(playedAt)&&playedAt>0)body.insertBefore(make('div','personal-result-meta',(d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+' '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}))(new Date(playedAt))),replayButton.isConnected?replayButton:replayHost);status.remove();loaded=true;
    }catch{status.textContent='Detailed judgements unavailable.'}finally{loading=false}});
   }
   finished=lastPage&&!buffer.length;status.textContent=offset?'':'No scores recorded.';more.hidden=finished
  }catch{status.textContent='Leaderboard unavailable. Tap Load more to retry.';more.hidden=false}finally{pending=false}
 }
 section.open=true;section.addEventListener('toggle',()=>{if(section.open&&!offset)load()});load()
}
function chip(el,d){el.style.setProperty('--dc',colors[d]||colors.other);el.style.setProperty('--dl',lightColors[d]||lightColors.other);el.dataset.d=d;return el}
const pools={},songKind=s=>s?.externalURL?'custom':s?.hololive?'hololive':s?._catalogKind||kind,filters=['Query','Sort','Min','Max','Charter','Region','Unit','Character','Type','Tier','Staff','ClearStatus']
let savedSongView="game";try{savedSongView=localStorage.getItem("xx.songs.view")||"game"}catch{}let gameGrid=savedSongView==="game-gallery",game=gameGrid||savedSongView==="game",gameSong=null,gameDiff="",gallery=savedSongView==="gallery",progressBySong=new Map();let kind='official',diff='',limit=36,matches=[],view=0,stop=()=>{},prior=0,active=false,openedId=''
let adminCatalogOpen=false,adminCatalogSongs=null,adminViewState=null,adminAllowed=false
const currentCatalog=(k=kind)=>k==='custom'&&adminCatalogOpen?adminCatalogSongs:pools[k]
const songRouteId=s=>String(s._adminKey||s.id)
const adminHighest=(s,ds)=>[...ds].sort((a,b)=>(Number(s[b+'PlayLevel'])||0)-(Number(s[a+'PlayLevel'])||0)||[...modes,'other'].indexOf(a)-[...modes,'other'].indexOf(b))[0]
function url(row,id){return '/api/songs?v=5&kind='+kind+(row?'&row='+row:'')+(id?'&id='+encodeURIComponent(id):'')}
async function get(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('Request failed');const rows=await r.json();return Array.isArray(rows)&&path.includes('kind=official')&&window.xxCatalogVisible?rows.filter(window.xxCatalogVisible):rows}
function message(box,msg,retry){
 const el=make('div','sb-empty',msg)
 if(retry)el.append(btn('Try again',retry))
 box.replaceChildren(el);return el
}
function firstRelease(s){
 if(s.hololive)return {stamp:Number(s.publishedAt)||Infinity,day:s.releasedAt||s.releaseDate||'',server:''}
 let stamp=Infinity,day='',server=''
 for(const region of ['jp','en','tc','kr','cn']){
  const value=Number(s['stamp_'+region])
  if(value>0&&value<stamp&&s['game_'+region]){
   stamp=value;day=s['game_'+region];server=region
  }
 }
 return {stamp,day,server}
}
function release(s,d){
 if(songKind(s)==='official')return s.first?.day||''
 return date(s[d+'PublishedAt'])||date(s.publishedAt)||date(s.releasedAt)||diffs(s).map(x=>date(s[x+'PublishedAt'])).sort().pop()||''
}
const judgementPalette={'lowest-':['#eeeeee','#222222'],'last place':['#ffffd9','#222222'],'lower':['#e6fbe8','#222222'],'appropriate':['#e3fbfc','#222222'],'high':['#fce8f1','#222222'],'top':['#c9b8f5','#222222'],'top+':['#8265d8','#ffeb66'],'unclear':['#bdbdbd','#222222']}
const judgementLabels=['Top+','Top','High','Appropriate','Lower','Last Place','Lowest-','Unclear']
const judgementKey=value=>String(value||'').trim().replace(/\s*\*+$/,'').toLowerCase()
function tintJudgement(select){
 const tint=judgementPalette[judgementKey(select.value)]
 select.style.backgroundColor=tint?.[0]||''
 select.style.color=tint?.[1]||''
 for(const option of select.options){
  const pair=judgementPalette[judgementKey(option.value)]
  option.style.backgroundColor=pair?.[0]||'Canvas'
  option.style.color=pair?.[1]||'CanvasText'
 }
}
function adminTierStar(current,proposed,individual,held,unrated){
 return !unrated&&current===proposed?!individual:held;
}
function judgementMeta(value,individual=false){
 const raw=String(value||'').trim(),base=raw.replace(/[*]+$/,'').trim(),marks=raw.match(/[*]+$/)?.[0].length||0
 return {label:base+(base&&(individual||marks===1||marks>=3)?'*':''),individual:!!base&&(individual||marks===1||marks>=3),fallback:!!base&&marks>=2}
}
const suggestionTierOrder=${JSON.stringify(suggestionTierOrder)}
function individualTierSuggestionAllowed(individual,hololive,difficulty,current,proposed){
 if(!individual||current===proposed)return true;
 const from=suggestionTierOrder.indexOf(current),to=suggestionTierOrder.indexOf(proposed);
 return from>=0&&to>=0&&Math.abs(to-from)>1;
}
function judgementDisplay(value,individual=false){return judgementMeta(value,individual).label}
function judgementFootnotes(parent,items){
 const note=make('div');note.style.cssText='font-size:11px;color:var(--muted);margin-top:8px;line-height:1.5'
 if(items.some(x=>x.individual))note.append(make('div','','*Chart with strong individual differences'))
 if(items.some(x=>x.fallback)){const source=make('div','','Judgement from XX! server, not pjsekai.com');source.className='sb-xx-judgement';source.style.fontStyle='italic';source.style.fontSynthesis='style';note.append(source)}
 if(note.childElementCount)parent.append(note)
}
 function judgementOptions(){return judgementLabels.map(label=>[judgementKey(label),label])}
function judgementResultRank(value){const key=judgementKey(value);if(key==='unclear')return 0;const i=judgementLabels.findIndex(label=>judgementKey(label)===key);return i<0?judgementLabels.length:i+1}
function matchesClearStatus(status,grade){
 if(!status)return true
 if(status==='unplayed')return !grade
 if(status==='pass')return !grade||grade==='fail'
 if(status==='fc')return grade!=='ap'&&grade!=='fc'
 return grade!=='ap'
}
function chartDownloadMenu(title,options){
 const menu=make('dialog','panel sb-download-menu');menu.append(make('h3','','Download '+title))
 for(const [label,href,name,type] of options)menu.append(btn(label,()=>{menu.close();const absolute=new URL(href,location.href).href;if(window.XXNativeMedia?.download(absolute,name,type))return;const a=make('a');a.href=absolute;a.download=name;document.body.append(a);a.click();a.remove()},'sb-download-option'))
 const raw=options.find(o=>o[2].endsWith('.json.gz'));if(raw)for(const ext of ['sus','usc','mmws','ccmmws','unchmmws','nsld','json'])menu.append(btn(title+' chart (.'+ext+')',async()=>{menu.close();try{const musicId=0;const converter=await import('/chart-converter/converter.mjs');await converter.downloadConverted(raw[1],raw[2],ext,{musicId:Number(musicId)})}catch(e){window.xxMediaNotice?.(String(e));}},'sb-download-option'))
 menu.append(btn('Cancel',()=>menu.close(),'sb-download-option sb-download-cancel'));menu.addEventListener('close',()=>menu.remove());document.body.append(menu);menu.showModal()
}
const externalCache=new Map();let externalPreviewURL='';
let externalEntry=null;
async function externalSongSearch(q){
 try{
  let song=externalCache.get(q);const endpoint='/api/songs?external='+encodeURIComponent(q)
  if(!song){const result=await fetch(endpoint);if(!result.ok)throw Error('Chart unavailable');song=await result.json();externalCache.set(q,song)}
  if($('Query').value.trim()!==q)return
  const isNew=externalEntry?.s.externalURL!==q;
  if(isNew){
   const d=Object.keys(names).find(k=>names[k].toLowerCase()===song.difficulty)||'other'
   const item={id:'external:'+q,externalURL:q,externalEndpoint:endpoint,externalMeta:song,displayTitle:song.title,displayCreatorArtist:song.artist,externalCover:song.cover,audioPreLink:song.preview,audioLink:song.audio,[d+'PlayLevel']:song.rating||'–',[d+'LevelLink']:q,[d+'Charters']:(song.author||'').replace(/#\d+/g,''),[d+'Description']:song.description}
   externalEntry={s:item,ds:[d],date:'',n:Number(song.rating)||0}
  }
  filter(true)
  if(game&&externalEntry&&isNew)selectGameSong(externalEntry,matches.findIndex(x=>x.s===externalEntry.s),true)
 }catch{if($('Query').value.trim()===q){externalEntry=null;filter(true)}}
}
function externalDownload(s,d,cls){
 const meta=s.externalMeta,path=s.externalEndpoint,title=names[d]||'Chart',file=meta.difficulty||'chart'
 const options=[[title+' chart (.json.gz)',path+'&downloadChart=1',file+'.json.gz','application/gzip'],[title+' assets (.zip)',path+'&exportAssets=one',meta.id+(meta.matched&&d!=='other'?d:'')+'.zip','application/zip']]
 if(meta.all)options.push(['Chart assets (.zip)',path+'&exportAssets=all',meta.id+'.zip','application/zip'])
 const el=chip(make('span','sb-chart-link sb-external-download '+cls),d);el.setAttribute('role','button');el.tabIndex=0;el.title='Download chart';el.append(make('span','sb-download-icon'));el.onclick=e=>{e.preventDefault();e.stopPropagation();chartDownloadMenu(title,options)};el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();chartDownloadMenu(title,options)}};return el
}
function syncQueryAction(){const has=!!$('Query').value;$('ClearQuery').innerHTML=has?'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 6 12 12M18 6 6 18"/></svg>':'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 2h6a1 1 0 0 1 1 1v3H8V3a1 1 0 0 1 1-1Z"/></svg>';$('ClearQuery').setAttribute('aria-label',has?'Clear search':'Paste search')}
$('ClearQuery').onclick=async()=>{if($('Query').value){$('Query').value='';syncQueryAction();filter();return;}try{const native=window.XXNativeMedia;let value=typeof native?.readClipboard==='function'?native.readClipboard():null;if(value===null)value=await navigator.clipboard.readText();if(!value){window.xxMediaNotice?.('Clipboard is empty');return}$('Query').value=value;filter()}catch{$('Query').focus();window.xxMediaNotice?.('Clipboard unavailable. Long press the search field to paste.')}}
function filter(ignoreExternal=false){
 syncQueryAction()
 const external=$('Query').value.trim();if(ignoreExternal!==true&&externalEntry?.s.externalURL===external)ignoreExternal=true;if(ignoreExternal!==true&&/^https:\/\/untitledcharts\.com\/(?:sonolus\/)?levels\/UnCh-[\w-]+\/?$/.test(external)){if(kind==='official'||kind==='hololive'){kind='all';history.replaceState({},'','#songs/all');browse('all');return}externalSongSearch(external);return}
 const q=ignoreExternal===true?'':$('Query').value,sort=$('Sort').value,charter=kind==='custom'?fold($('Charter').value):''
 tintJudgement($('Tier'))
 const status=gallery&&!adminCatalogOpen?$('ClearStatus').value:'',staff=kind==='custom'&&$('Staff').value,tier=$('Tier').value,min=+$('Min').value,max=+$('Max').value||Infinity
 const all=currentCatalog(),customMode=kind==='custom'
 if(!all)return
 if(!adminCatalogOpen&&(gallery||game))progressBySong=window.xxGalleryProgress?.(all,kind)||new Map()
 limit=36
 const count=filters.slice(2).filter(k=>$(k).selectedIndex>0||($(k).tagName==='INPUT'&&$(k).value)).length
 $('Filter').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg>'+(count?' '+count:'');$('Filter').setAttribute('aria-label','Filters'+(count?' '+count:''))
 matches=[]
 for(const s of all){
  if(songKind(s)==='official'&&$('Region').value&&!s['game_'+$('Region').value])continue
  if(q&&!Number.isFinite(window.xxSongSearch.score(s.searchIndex,q))||$('Unit').value&&!(s.hololive?singerNames(s.characterGroupNames):[s.unit]).includes($('Unit').value)||![...$('Character').selectedOptions].filter(o=>o.value).every(o=>singerNames(s.hololive?s.characterNames:vocalists(s)).includes(o.value))||$('Type').value&&s.type!==$('Type').value)continue
  const ds=diffs(s).filter(d=>{
   const n=Number(s[d+'PlayLevel'])||0
   if(diff&&diff!==d||n<min||n>max||tier&&tier!==(judgementKey(s[d+'Judgment_en']||s[d+'Judgment'])||'none'))return false
   if(staff&&!yes(s[d+'StaffPick']))return false
   if(status&&!matchesClearStatus(status,progressBySong.get(kind==='all'?songKind(s)+':'+String(s.id):String(s.id))?.[d]))return false
   return !charter||fold(s[d+'Charters']).includes(charter)
  })
  if(ds.length||!customMode&&!diff&&!min&&max===Infinity&&!tier&&!diffs(s).length)matches.push({s,ds,date:release(s,customMode?ds[0]:diff),n:Math.max(...ds.map(d=>(Number(s[d+'PlayLevel'])||0)+(yes(s[d+'IsPlus'])?.5:0)))})
 }
 matches.sort((a,b)=>{
  if(sort==='name'||sort==='name-desc')return String((window.xxSongTitles?.pick(a.s)||a.s.displayTitle)||'').localeCompare(String((window.xxSongTitles?.pick(b.s)||b.s.displayTitle)||''))*(sort==='name-desc'?-1:1)
  if(sort==='bpm'||sort==='bpm-low'){const x=parseFloat(a.s.bpm),y=parseFloat(b.s.bpm);if(!x||!y)return Number(!x)-Number(!y);return (x-y)*(sort==='bpm'?-1:1)}
  if(sort==='high'||sort==='low')return (a.n-b.n)*(sort==='high'?-1:1)
  if(kind==='official'&&sort==='new'){const pending=x=>String(x.s.id).startsWith('tba-')&&!x.date;const order=Number(pending(b))-Number(pending(a));if(order)return order}
  if(!a.date||!b.date)return Number(!a.date)-Number(!b.date)
  const order=(kind==='all'?a.date.localeCompare(b.date):customMode?a.date.localeCompare(b.date):a.s.first.stamp-b.s.first.stamp)||Number(a.s.id)-Number(b.s.id)
  return order*(sort==='new'?-1:1)
 })
 if(ignoreExternal===true&&externalEntry&&externalEntry.s.externalURL===external)matches.unshift(externalEntry);else externalEntry=null
 $('Count').textContent=matches.length+' songs';drawGameUnits()
 $('List').replaceChildren()
 if(game){const previous=gameSong;let remembered='';try{remembered=localStorage.getItem('xx.songs.selected.'+kind)||''}catch{}const selected=matches.find(x=>gameSong&&songKind(x.s)===songKind(gameSong)&&String(x.s.id)===String(gameSong.id))||matches.find(x=>String(x.s.id)===remembered)||matches.find(x=>x.ds.length)||matches[0];gameSong=selected?.s||null;gameDiff=selected?.ds.includes(gameDiff)?gameDiff:selected?.ds[0]||'';if(previous!==gameSong){gameClosed=false;if(!gameSong)stopGameAudio();else if(!$('Browse').classList.contains('hidden'))playGameAudio()}drawGameSelection()}
 if(!matches.length)message($('List'),'No songs match your filters.').append(btn('Clear filters',reset))
 if(game&&gameSong)limit=Math.max(limit,matches.findIndex(x=>x.s===gameSong)+1)
 cards(0)
 if(game&&gameSong&&ignoreExternal!==true)$('List').children[matches.findIndex(x=>x.s===gameSong)]?.scrollIntoView({block:'nearest',behavior:'instant'})
}
const gameHeard=new Set();let gameClosed=false,gamePreviewToken=0,gameAudioKey='',gameAudioPending=false,gamePlayingAudio=null;function syncGamePlayback(){const playing=!!gamePlayingAudio&&!gamePlayingAudio.paused&&!gamePlayingAudio.ended&&!!gameAudioKey;for(const card of $('List').children)card.classList.toggle('game-playing',playing&&card.dataset.gameKey===gameAudioKey);}
function finishGamePreviewOnDetails(song){
 const audio=gamePlayingAudio
 if(!game||!audio||audio.paused||audio.ended){stopGameAudio();return}
 window.xxCancelPreviewFade?.(audio)
 clearInterval(audio._xxGameFadeIn)
 audio._xxGameFadeIn=null
 audio.volume=1
 audio.loop=false
 fadeAtGamePreviewEnd(audio)
}
function fadeAtGamePreviewEnd(audio){
 if(audio.loop||audio.paused||audio.ended||audio._xxFadeTimer||audio._xxGameFadeIn)return
 const remaining=audio.duration-audio.currentTime
 if(remaining>0&&remaining<=2)window.xxFadePreview?.(audio,remaining*1000)
}
function fadeGameView(){const audio=gamePlayingAudio;if(!audio||audio.paused||audio.ended){stopGameAudio();return}clearInterval(audio._xxGameFadeIn);audio._xxGameFadeIn=null;window.xxFadePreview?.(audio,1000)}
function stopGameAudio(){if(gamePlayingAudio){window.xxCancelPreviewFade?.(gamePlayingAudio);clearInterval(gamePlayingAudio._xxGameFadeIn);gamePlayingAudio._xxGameFadeIn=null;gamePlayingAudio.loop=false;gamePlayingAudio.pause()}gameAudioKey='';gameAudioPending=false;++gamePreviewToken;gamePlayingAudio=null;if(game)window.xxStopSorterPreview?.(true);syncGamePlayback()}
async function playGameAudio(step=0,loop=false){if(document.hidden||!active||!game||!gameSong||openedId||gameClosed)return;const song=gameSong,key=songKind(song)+':'+song.id;if(!step&&!loop&&gameAudioKey===key&&(gameAudioPending||gamePlayingAudio&&!gamePlayingAudio.paused&&!gamePlayingAudio.ended)){if(gamePlayingAudio){const audio=gamePlayingAudio;audio.loop=true;const from=audio.volume;window.xxCancelPreviewFade?.(audio);if(from>=.999)return;audio.volume=from;const started=Date.now();clearInterval(audio._xxGameFadeIn);audio._xxGameFadeIn=setInterval(()=>{if(audio.paused||!audio.loop){clearInterval(audio._xxGameFadeIn);audio._xxGameFadeIn=null;return}const p=Math.min(1,(Date.now()-started)/1000);audio.volume=from+(1-from)*p;if(p===1){clearInterval(audio._xxGameFadeIn);audio._xxGameFadeIn=null}},25)}return;}if(gamePlayingAudio){window.xxCancelPreviewFade?.(gamePlayingAudio);clearInterval(gamePlayingAudio._xxGameFadeIn);gamePlayingAudio._xxGameFadeIn=null;gamePlayingAudio.loop=false;gamePlayingAudio.pause()}gameAudioKey=key;gameAudioPending=true;gamePlayingAudio=null;syncGamePlayback();const token=++gamePreviewToken;const audio=await (song.externalURL?(async()=>{const a=new Audio(new URL(song.externalEndpoint+'&audioPreview=1',location.href).href);await a.play();return a})():window.xxGamePreview?.(songKind(song),song,step)).catch(()=>null);if(token!==gamePreviewToken||document.hidden||!active||!game||openedId||gameClosed){if(audio&&audio!==gamePlayingAudio){window.xxCancelPreviewFade?.(audio);audio.loop=false;audio.pause()}if(token===gamePreviewToken){gameAudioPending=false;gameAudioKey='';syncGamePlayback()}return;}gameAudioPending=false;gamePlayingAudio=audio;if(!audio){gameAudioKey='';syncGamePlayback();return;}audio._xxListPreview=true;audio.loop=active&&game&&!openedId&&!gameClosed;syncGamePlayback();refreshGameVocal();const finish=()=>{syncGamePlayback();gameHeard.add(key);for(const card of $('List').children)if(card.dataset.gameKey===key)card.classList.add('game-heard')};audio.addEventListener('timeupdate',()=>{if(token===gamePreviewToken)fadeAtGamePreviewEnd(audio)});audio.addEventListener('ended',()=>{if(token!==gamePreviewToken)return;if(game&&active&&!openedId&&!gameClosed&&gameSong&&songKind(gameSong)+':'+gameSong.id===key)playGameAudio(0,true);else{gameAudioKey='';finish()}},{once:true});audio.addEventListener('pause',()=>{if(token===gamePreviewToken&&!audio.ended){gameAudioKey='';finish()}},{once:true});if(audio.paused&&!audio.ended){gameAudioKey='';finish()}}
function selectGameSong(next,index,scroll=false){
 if(!next)return;index=matches.findIndex(x=>x.s===next.s);if(index<0)return;const results=$('List').parentElement,top=results.scrollTop,changed=gameSong!==next.s||gameClosed
 if(gameSong!==next.s){
  const tick=window.xxSongTick??=new Audio('https://storage.pjsk.moe/storage/en/sound/menu/menu_common/SE_MUSIC_SCROLL.mp3')
  tick.volume=1;tick.currentTime=0;tick.play().catch(()=>{})
 }
 gameClosed=false;gameSong=next.s;gameDiff=next.ds[0]||'';try{localStorage.setItem('xx.songs.selected.'+kind,String(gameSong.id));localStorage.setItem('xx.songs.selected.'+songKind(gameSong),String(gameSong.id));localStorage.setItem('xx.songs.selected.all',String(gameSong.id))}catch{}playGameAudio()
 const list=$('List'),old=list.querySelector('[aria-pressed=true]')
 if(index>=list.children.length){limit=Math.max(limit,index+1);cards(list.children.length)}
 const current=list.children[index]
 if(old!==current){
  old?.setAttribute('aria-pressed','false')
  old?.querySelectorAll('.sb-copy small').forEach(el=>el.remove())
  current?.setAttribute('aria-pressed','true')
  const progress=current?.querySelector('.sb-gallery-progress')
  if(!gameGrid&&!current?.querySelector('.sb-copy small'))progress?.before(make('small','',artist(gameSong)),gameVocal(gameSong))
 }
 if(changed)drawGameSelection();results.scrollTop=top
 if(scroll)$('List').children[index]?.scrollIntoView({block:'nearest',behavior:'instant'})
}
function gameMove(step){const i=matches.findIndex(x=>x.s===gameSong);selectGameSong(matches[i+step],i+step,true)}
function syncGamePhone(){const visible=active&&game&&!gameClosed&&!!gameSong&&!openedId&&!$('Browse').classList.contains('hidden');$('GameSelection').hidden=!visible}
function unitAbbrev(value){const v=value.toLowerCase();if(/virtual|vocaloid/.test(v))return 'VS';if(/leo/.test(v))return 'L/n';if(/more/.test(v))return 'MMJ';if(/vivid/.test(v))return 'VBS';if(/wonder/.test(v))return 'WxS';if(/nightcord|25/.test(v))return 'N25';return value.split(/[\s/・]+/).map(x=>x[0]).join('').slice(0,4).toUpperCase()}
function gameIcon(path){return '<svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" fill="currentColor"><path fill-rule="evenodd" d="'+path+'"/></svg>'}
const unitArt={
 VS:'M12 21V4Q24 6 25 15Q20 11 15 11V23A6 5 0 1 1 12 21',
 'L/n':'M20 3L22 11L30 13L23 17L24 25L18 20L11 24L13 16L7 12L16 11Z M18 2C-6 10 0 39 22 24C1 33 4 11 18 2',
 MMJ:'M16 16C1 4 14 0 16 6C20 0 30 5 16 16 M15 17C0 10 0 24 6 22C4 29 15 31 15 17 M17 17C32 10 32 24 26 22C28 29 17 31 17 17',
 VBS:'M27 8A14 14 0 1 0 29 19A11 11 0 1 1 27 8 M21 9L23 13L28 14L24 17L24 21L21 18L17 21L18 16L15 14L19 13Z',
 WxS:'M3 12L10 17L16 8L22 17L29 12L28 26H4Z M16 1L19 4L16 7L13 4Z M14 21L16 23L18 21L16 19Z',
 N25:'M2 16L10 8L18 16L10 24Z M14 16L22 8L30 16L22 24Z M12 6L16 2L20 6L16 10Z M10 25L16 19L22 25L16 31Z',
 I:'M4 13H7V20H4Z M11 7H14V26H11Z M18 3H21V29H18Z M25 10H28V23H25Z'
}
function drawGameUnits(){const root=$('GameUnits'),order=['All','VS','L/n','MMJ','VBS','WxS','N25','I','O'],options=[...$('Unit').options].sort((a,b)=>{const rank=o=>{const i=order.indexOf(o.value?unitAbbrev(o.value):'All');return i<0?order.length:i};return rank(a)-rank(b)});root.hidden=!game||kind!=='official'||options.length<2;if(root.hidden)return;root.replaceChildren(...options.map(option=>{const b=btn('',()=>{if($('Unit').value!==option.value){$('Unit').value=option.value;filter()}});const symbol=unitArt[unitAbbrev(option.value)]
 if(symbol)b.innerHTML=gameIcon(symbol);else b.textContent=option.value?option.textContent:'All';b.title=option.textContent;b.setAttribute('aria-label',option.textContent);b.setAttribute('aria-pressed',String(option.value===$('Unit').value));return b}))}
window.addEventListener('resize',syncGamePhone);
function refreshGameVocal(){
 const song=gameSong,source=kind;if(!song||!window.xxGameVocalInfo)return
 window.xxGameVocalInfo(source,song).then(info=>{if(gameSong!==song||kind!==source||!game)return;const label=info.singers||vocalists(song)||info.label||'';for(const el of [...$('GameSelection').querySelectorAll('.sb-game-vocal'),...$('List').querySelectorAll('[aria-pressed=true] .sb-game-vocal')]){el.textContent=label?'Vo. '+label:'';el.hidden=!label}const menu=$('GameVocalMenu')
 if(menu&&info.choices){
  menu.replaceChildren(...info.choices.map((name,i)=>new Option(name,String(i))))
  menu.selectedIndex=info.index;menu.disabled=info.count<2;menu.dataset.current=String(info.index)
 }}).catch(()=>{})
}
function gameVocal(s){const label=vocalists(s),el=make('small','sb-game-vocal',label?'Vo. '+label:'');el.hidden=!label;return el}
function drawGameSelection(){
 syncGamePhone();const root=$('GameSelection');root.replaceChildren();if(!game||!gameSong||gameClosed){$('GameLayout').style.removeProperty('--game-cover');return}
 const selectedIndex=matches.findIndex(x=>x.s===gameSong);window.xxPreloadGamePreviews?.(kind,matches.slice(Math.max(0,selectedIndex-2),selectedIndex+3).map(x=>x.s));const s=gameSong,cover=jacket(s),im=cover.querySelector('img');im.loading='eager';const bg=()=>{if(im.src&&gameSong===s)$('GameLayout').style.setProperty('--game-cover','url('+JSON.stringify(im.src)+')')};im.addEventListener('load',bg);bg()
 const info=make('div','sb-game-info'),copy=make('div');copy.append(make('h3','',(window.xxSongTitles?.pick(s)||s.displayTitle)),make('div','',artist(s)),gameVocal(s));const coverRow=make('div','sb-game-cover-row');coverRow.append(cover);info.append(coverRow,copy);root.append(info);info.style.touchAction='none';let x=0,y=0;info.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});info.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.max(Math.abs(dx),Math.abs(dy))<35)return;if(Math.abs(dx)>Math.abs(dy))gameMove(dx>0?1:-1);else if(dy>0){gameClosed=true;stopGameAudio();drawGameSelection()}else openSong(s,gameDiff)},{passive:true})
 const row=make('div','sb-game-diffs'),available=matches.find(x=>x.s===s)?.ds||[]
 for(const d of [...modes].reverse().concat(s.otherPlayLevel?['other']:[]).filter(d=>d!=='ap'||diffs(s).includes(d))){const b=chip(btn(diffs(s).includes(d)?level(s,d):'–',()=>{gameDiff=d;diff=d;tabs();filter()}),d);b.title=names[d];b.setAttribute('aria-label',names[d]);b.disabled=!diffs(s).includes(d);b.setAttribute('aria-pressed',String(gameDiff===d));const cell=make('div');cell.append(b,make('small','',names[d]));row.append(cell)}
 row.style.gridTemplateColumns='repeat('+row.childElementCount+',minmax(0,1fr))';root.append(row);const actions=make('div','sb-game-actions');chartIconLink(actions,'Open Sonolus',kind==='custom'?s[gameDiff+'LevelLink']:sonolusSource()==='sekai'?s[gameDiff+'LevelLink']||s[gameDiff+'LevelLinkSbuga']:s[gameDiff+'LevelLinkSbuga']||s[gameDiff+'LevelLink']);const mobileLinks=make('div','sb-game-mobile-links');mobileLinks.append(s.externalURL?externalDownload(s,gameDiff,''):songCopyControl(s,'sb-game-copy'));coverRow.append(mobileLinks);const mv=safe(s.mv)||Object.entries(s).find(([key,value])=>/mv|movie|youtube|musicvideo/i.test(key)&&typeof value==='string'&&/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i.test(value))?.[1];if(mv){const link=make('a','sb-game-mv');link.href=mv;link.target='_blank';link.rel='noopener noreferrer';link.title='Watch music video';link.setAttribute('aria-label',link.title);link.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M3 5Q12 3 21 5Q23 6 23 12Q23 18 21 19Q12 21 3 19Q1 18 1 12Q1 6 3 5Z M10 8L16 12L10 16Z"/></svg>';mobileLinks.append(link)}bindSongHold(cover,s,kind);cover.addEventListener('click',()=>{openSong(s,gameDiff)});actions.querySelector('a')?.addEventListener('click',()=>{stopGameAudio()});
  const transport=make('div','sb-game-transport'),random=btn('',()=>{if(matches.length<2)return;const i=matches.findIndex(x=>x.s===gameSong);const j=(i+1+Math.floor(Math.random()*(matches.length-1)))%matches.length;selectGameSong(matches[j],j,true)}),version=make('label','sb-version'),menu=make('select')
 random.innerHTML=gameIcon('M3 8H8Q12 8 15 14L13 17Q10 11 8 11H3Z M3 22H8C14 22 15 8 23 8H24V4L31 10L24 16V11H23C18 11 16 25 8 25H3Z M19 17Q21 22 24 22V18L31 24L24 30V25Q20 25 17 20Z')
 random.title='Random song';random.setAttribute('aria-label',random.title);random.disabled=matches.length<2
 version.innerHTML=gameIcon('M11 8A5 5 0 0 1 21 8V15A5 5 0 0 1 11 15Z M6 13H9V15A7 7 0 0 0 23 15V13H26V15A10 10 0 0 1 17.5 25V29H14.5V25A10 10 0 0 1 6 15Z')
 menu.id='sbGameVocalMenu';menu.disabled=true;menu.setAttribute('aria-label','Vocal versions');version.title='Vocal versions'
 menu.onchange=()=>{const delta=menu.selectedIndex-Number(menu.dataset.current);if(delta&&s===gameSong){menu.disabled=true;playGameAudio(delta).finally(refreshGameVocal)}}
 version.append(menu);transport.append(random,version);const controls=make('div','sb-game-controls');controls.append(transport,actions);root.append(controls);syncGamePlayback();refreshGameVocal()
}
function songCopyControl(s,cls=''){const el=make('span','sb-song-copy '+cls);el.setAttribute('role','button');el.tabIndex=0;el.title='Copy song link';el.setAttribute('aria-label',el.title);el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/></svg>';const copy=e=>{e.preventDefault();e.stopPropagation();const url=new URL(location.href);url.pathname='/songs/'+songKind(s)+'/'+encodeURIComponent(s.id);url.hash='';url.search='';Promise.resolve(window.xxCopyText?window.xxCopyText(url.href):navigator.clipboard.writeText(url.href).then(()=>true)).then(ok=>{el.title=ok?'Copied':'Could not copy';window.xxMediaNotice?.(ok?'Song link copied':'Could not copy song link')}).catch(()=>{})};el.onclick=copy;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')copy(e)};return el}
function bindSongHold(element,song,source){
 let down=null,held=false,timer=null
 function cancel(){clearTimeout(timer);timer=null;down=null}
 function play(){if(!down)return;cancel();held=true;stopGameAudio();window.xxPlayFullSong?.(source,song)}
 element.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.isPrimary===false||e.target.closest?.('.sb-song-copy,a,input,select'))return
  cancel();held=false;down={id:e.pointerId,x:e.clientX,y:e.clientY,type:e.pointerType}
  timer=setTimeout(play,550)
 })
 element.addEventListener('pointermove',e=>{if(down?.id===e.pointerId&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>12)cancel()})
 for(const event of ['pointerup','pointercancel','pointerleave'])element.addEventListener(event,e=>{if(down?.id===e.pointerId)cancel()})
 element.addEventListener('contextmenu',e=>{e.preventDefault();if(down?.type==='touch')play()})
 element.addEventListener('click',e=>{if(held){held=false;e.preventDefault();e.stopImmediatePropagation()}},true)
 element.addEventListener('keydown',e=>{if(e.shiftKey&&(e.key==='Enter'||e.key===' ')){e.preventDefault();stopGameAudio();window.xxPlayFullSong?.(source,song)}})
}
function cards(start){
 $('List').classList.toggle('sb-gallery',gallery)
 const fragment=document.createDocumentFragment()
 for(const {s,ds,date:dt} of matches.slice(start,limit)){
  if(adminCatalogOpen&&s._adminRows){
   const d=adminHighest(s,ds),cover=jacket(s),card=btn('',()=>openSong(s,d,card),'sb-card sb-admin-jacket')
   if(d&&Number(s[d+'PlayLevel'])>0){const badge=make('span','score-jacket-level',level(s,d));badge.dataset.diff=d;cover.append(badge)}
   card.title=(window.xxSongTitles?.pick(s)||s.displayTitle);card.setAttribute('aria-label',(window.xxSongTitles?.pick(s)||s.displayTitle)+(d?' '+(names[d]||'Other')+' '+level(s,d):''));card.append(cover);fragment.append(card);continue
  }
  const card=btn('',()=>{openSong(s,ds[0],card)},'sb-card');bindSongHold(card,s,songKind(s))
  if(game){const d=ds[0],copy=make('span','sb-copy'),badge=chip(make('span','sb-game-level',d?level(s,d):'–'),d||'ms'),progress=make('span','sb-gallery-progress');const update=()=>{const grades=progressBySong.get(kind==='all'?songKind(s)+':'+String(s.id):String(s.id))||{};progress.replaceChildren(...[...modes].reverse().filter(k=>k!=='ap'||diffs(s).includes(k)).map(k=>{const mark=make('span','sb-gallery-mark');mark.dataset.d=k;mark.dataset.grade=diffs(s).includes(k)?grades[k]||'unplayed':'missing';return mark}))};update();card.xxUpdateProgress=update;copy.append(make('strong','',(window.xxSongTitles?.pick(s)||s.displayTitle)));if(!gameGrid&&gameSong===s)copy.append(make('small','',artist(s)),gameVocal(s));copy.append(progress);const art=jacket(s),visual=make('span','sb-game-art');const bars=make('span','sb-game-bars');for(let i=0;i<6;i++){const bar=make('i');bar.style.setProperty('--bar-delay',[-.31,-.82,-.12,-.57,-.94,-.44][i]+'s');bar.style.setProperty('--bar-duration',[.83,1.17,.69,1.39,.97,1.53][i]+'s');bars.append(bar)}visual.append(art,bars);card.append(badge,visual,copy);if(s.externalURL)(gameGrid?visual:card).append(externalDownload(s,d,''));card.setAttribute('aria-pressed',String(gameSong===s));card.setAttribute('aria-label',(window.xxSongTitles?.pick(s)||s.displayTitle)+' '+badge.textContent);card.dataset.gameKey=songKind(s)+':'+s.id;card.classList.toggle('game-heard',false);card.onclick=()=>selectGameSong({s,ds},matches.findIndex(x=>x.s===s));card.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();gameMove(e.key==='ArrowDown'?1:-1);$('List').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}};fragment.append(card);continue}
  if(gallery){const d=ds[0],source=kind,cover=jacket(s),badge=make('span','score-jacket-level',level(s,d));badge.dataset.diff=d;cover.append(badge);const progress=make('span','sb-gallery-progress');const update=()=>{const grades=progressBySong.get(kind==='all'?songKind(s)+':'+String(s.id):String(s.id))||{};progress.replaceChildren(...Object.keys(names).filter(k=>k!=='ap'||diffs(s).includes(k)).map(k=>{const mark=make('span','sb-gallery-mark');mark.dataset.d=k;mark.dataset.grade=diffs(s).includes(k)?grades[k]||'unplayed':'missing';mark.title=names[k]+': '+mark.dataset.grade;return mark}))};update();card.xxUpdateProgress=update;cover.append(progress);if(s.externalURL)cover.append(externalDownload(s,d,''));card.append(cover);card.setAttribute('aria-label',(window.xxSongTitles?.pick(s)||s.displayTitle)+' '+names[d]+' '+level(s,d));fragment.append(card);continue}
  const copy=make('span','sb-copy'),row=make('span','sb-levels')
  for(const d of diffs(s)){
   const badge=chip(make('span','sb-chip'+(ds.includes(d)?'':' dim'),level(s,d)),d)
   badge.setAttribute('aria-label',(names[d]||'OTHER')+' Lvl.'+level(s,d));row.append(badge)
  }
  copy.append(make('strong','',(window.xxSongTitles?.pick(s)||s.displayTitle)))
  if(songKind(s)==='custom'){
   if(s.displayCreatorArtist)copy.append(make('span','',s.displayCreatorArtist))
   const charters=[...new Set(diffs(s).map(d=>s[d+'Charters']).filter(Boolean))].join(' · ')
   if(charters)copy.append(make('small','',charters))
  }else copy.append(make('span','',artist(s)),make('small','',[vocalists(s),ds.some(d=>yes(s[d+'StaffPick']))&&'★ Staff Pick'].filter(Boolean).join(' · ')))
  copy.append(row)
  card.append(jacket(s),copy,s.externalURL?externalDownload(s,ds[0],''):songCopyControl(s,'sb-list-copy'));fragment.append(card)
 }
 $('List').append(fragment);if(game)syncGamePlayback();more.unobserve($('More'));if(limit<matches.length)more.observe($('More'));$('More').classList.toggle('hidden',matches.length<=limit)
}
function tabs(){
 $('ClearStatus').parentNode.classList.toggle('hidden',!gallery||adminCatalogOpen)
 if(!gallery||adminCatalogOpen)$('ClearStatus').value=''
 if(kind==='hololive'&&(!diff&&(game||gallery)||diff==='ap'||diff==='ms'))diff='ex'
 if(gallery&&!diff&&!adminCatalogOpen&&kind!=='all')diff='ap';if(game&&!diff&&kind!=='all')diff='ms';$('GameLayout').classList.toggle('game-grid',gameGrid);drawGameUnits();const modeButton=$('ViewMode'),modeName=gameGrid?'Game gallery':game?'Game':gallery?'Gallery':'List',nextMode=gameGrid?'List':game?'Game gallery':gallery?'Game':'Gallery';modeButton.title=modeName+' view · Switch to '+nextMode;modeButton.setAttribute('aria-label',modeButton.title);modeButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(nextMode==='Game'?'<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M7 12h6M10 9v6M16 10h.01M18 14h.01"/>':nextMode==='Gallery'||nextMode==='Game gallery'?'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>':'<path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01"/>')+'</svg>';$('GameLayout').classList.toggle('game',game);syncGamePhone();$('Diff').style.display='';$('ViewMode').parentNode.parentNode.style.justifyContent='';
 $('Diff').replaceChildren(...['',...(kind==='hololive'?['ex','hr','nm','ez']:modes)].map(d=>{
  const b=btn(names[d]||'ALL',()=>{diff=d;tabs();filter()})
  b.setAttribute('aria-pressed',String(diff===d));b.disabled=gallery&&kind!=='all'&&!d&&!adminCatalogOpen;return d?chip(b,d):b
 }))
}
function setSongView(mode){gameGrid=mode==='game-gallery';if(!gameGrid&&mode!=='game'){gameHeard.clear();gameClosed=false;}try{localStorage.setItem('xx.songs.view',mode)}catch{}if(game&&mode!=='game'&&mode!=='game-gallery')fadeGameView();gallery=mode==='gallery';game=gameGrid||mode==='game';if(gallery&&!diff&&kind!=='all')diff='ap';tabs();filter();if(game)playGameAudio()}$('ViewMode').onclick=()=>setSongView(gameGrid?'list':game?'game-gallery':gallery?'game':'gallery');window.xxRefreshGalleryProgress=()=>{
 if(adminCatalogOpen||(!gallery&&!game)||!pools[kind])return
 if($('ClearStatus').value){filter();return}
 progressBySong=window.xxGalleryProgress?.(pools[kind],kind)||new Map()
 for(const card of $('List').children)card.xxUpdateProgress?.()
};
function reset(){for(const k of filters){const el=$(k);if(el.multiple){for(const o of el.options)o.selected=false}else if(el.tagName==='SELECT')el.selectedIndex=0;else el.value=''}diff='';tabs();filter()}
async function browse(next){
 const token=++view;const previousKind=kind;if(gameSong&&!gameSong._catalogKind)gameSong._catalogKind=previousKind==='all'?songKind(gameSong):previousKind;kind=next
 for(const b of $('Tabs').querySelectorAll('[data-kind]'))b.classList.toggle('active',b.dataset.kind===kind)
 updateAdminControls()
 $('Count').textContent='';$('More').classList.add('hidden');tabs()
 const pending=active&&location.hash.startsWith('#songs/'+next+'/')&&location.hash.split('/')[2]
 if(pending){
  $('Browse').classList.add('hidden');$('Detail').classList.remove('hidden')
  message($('Detail'),'Loading chart details…')
 }
 message($('List'),'Loading songs…')
 try{
  const cached=(next==='custom'&&!adminCatalogOpen)||next==='all'?null:currentCatalog(next)
  const songs=Date.now()-cached?.loaded<300000?cached:next==='custom'&&adminCatalogOpen?(await editorRequest('list')).songs:next==='all'?(await Promise.all(['official','custom'].map(async k=>{const rows=await get('/api/songs?v=5&kind='+k);return rows.map(s=>({...s,_catalogKind:s.hololive?'hololive':k,...(k==='official'?{first:firstRelease(s)}:{})}))}))).flat():(await get(url())).filter(s=>next==='hololive'?s.hololive:!s.hololive);songs.loaded=Date.now()
  if(token!==view)return
  if(!Array.isArray(songs)||!songs.length)throw Error()
  if(next==='official'||next==='hololive')for(const s of songs)s.first=firstRelease(s)
  if(next==='custom'&&adminCatalogOpen)adminCatalogSongs=songs;else pools[next]=songs
  for(const s of songs)s.searchIndex=window.xxSongSearch.index(s,[artist(s),s.unit,vocalists(s)])
  for(const k of ['Unit','Character','Type','Tier']){
   const values=[...new Set(songs.flatMap(s=>k==='Tier'?diffs(s).map(d=>s[d+'Judgment_en']||s[d+'Judgment']):k==='Character'?singerNames(s.hololive?s.characterNames:vocalists(s)):k==='Unit'&&s.hololive?singerNames(s.characterGroupNames):[s[k.toLowerCase()]]).filter(Boolean))].sort()
   select($(k),[['','All'],...(k==='Tier'?[...judgementOptions(),['none','None']]:values.map(v=>[v,v]))]);$(k).parentNode.classList.toggle('hidden',k!=='Tier'&&!values.length)
  }
  $('Charter').parentNode.classList.toggle('hidden',kind!=='custom')
  $('Region').parentNode.classList.toggle('hidden',kind==='custom'||kind==='hololive')
  $('Staff').parentNode.classList.toggle('hidden',kind!=='custom')
  $('Staff').value=''
  filter()
  const link=location.hash.split('/')
  if(active&&link[0]==='#songs'&&link[1]===next&&link[2]){
   const id=decodeURIComponent(link.slice(2).join('/').split('?')[0])
   const song=songs.find(s=>songRouteId(s)===id)
   if(!song){message($('Detail'),'Song unavailable.',()=>leave());return}
   openSong(song,new URLSearchParams(location.hash.split('?')[1]||'').get('difficulty'),undefined,true)
  }
 }catch{if(token===view)message($(pending?'Detail':'List'),'Could not load songs.',()=>browse(next))}
}
for(const k of filters)$(k).oninput=filter
$('Reset').onclick=reset
const more=new IntersectionObserver(entries=>{
 if(!entries.some(x=>x.isIntersecting)||limit>=matches.length||!active)return
 const start=limit;limit+=36;cards(start)
},{rootMargin:'700px 0px'})
$('Filter').onclick=()=>{$('Filter').setAttribute('aria-expanded',String(!$('Filters').classList.toggle('hidden')))}
function songRoute(hash,state){history.pushState(state||{},'',hash);window.dispatchEvent(new Event('xx-route'))}
function changeSongKind(next){if(next!=='custom'&&adminCatalogOpen)closeAdminCatalog();diff='';$('Charter').value='';$('Region').selectedIndex=0;$('Query').value='';browse(next)}
for(const b of $('Tabs').querySelectorAll('[data-kind]'))b.onclick=()=>{if(b.dataset.kind!==kind){songRoute('#songs/'+b.dataset.kind);changeSongKind(b.dataset.kind)}}
function block(parent,title,expanded=false){
 const foldable=kind==='custom'&&title==='Description'
 const el=make(foldable?'details':'section','sb-block')
 el.append(make(foldable?'summary':'h3','',title));parent.append(el);return el
}
function table(parent,header,rows,cls=''){
 const clip=make('div','sb-scroll'+(cls==='sb-region-table'?' sb-region-wrap':'')),t=make('table',cls)
 if(header){const tr=t.createTHead().insertRow();for(const key of header)tr.append(make('th','',key))}
 const body=t.createTBody()
 for(const row of rows){const tr=body.insertRow();for(const v of row){const cell=tr.insertCell();if(v instanceof Node)cell.append(v);else cell.textContent=pretty(v)||'–'}}
 clip.append(t);parent.append(clip)
}
function pretty(v){return String(v||'').replace(/\b(\d{4})[./-](\d{1,2})[./-](\d{1,2})\b/g,(all,y,m,d)=>+m>=1&&+m<=12?Number(d)+' '+new Date(Date.UTC(+y,+m-1,1)).toLocaleString('en-GB',{month:'long',timeZone:'UTC'})+' '+y:all)}
function data(parent,entries){
 const items=entries.filter(a=>a[1])
 if(items.length)table(parent,null,items)
}
function lyrics(parent,s){
 const langs=[['japanese','Japanese'],['romaji','Romaji'],['english','English'],['korean','Korean'],['romanja','Romanja'],['chinese','Chinese'],['pinyin','Pinyin']]
 const columns=[],credits=[]
 for(const [key,name] of langs){
  const words=s[key+'Lyrics'];if(!words)continue
  let cleaned=words.trim()
  const credit=cleaned.match(/^\s*(?:(?:Official|Unofficial|Fan)\s+)?(?:English\s+)?Translation\s+by\s*:?\s*(?:\r?\n\s*)?([^\r\n]+)\r?\n/i)
  if(credit){credits.push(name+' translation: '+credit[1].trim());cleaned=cleaned.slice(credit[0].length)}
  const lines=cleaned.replace(/^\s*(Official|Unofficial|Fan)\s+English Translation\s*/i,'').trim().split(/\r?\n\s*\r?\n/).map(x=>x.trim())
  columns.push([name,lines.length===1?lines[0].split(/\r?\n/):lines])
 }
 if(!columns.length)return
 const panel=block(parent,'Lyrics')
 const switches=make('div','sb-actions'),grid=make('div')
 panel.append(switches,grid)
 if(credits.length)panel.append(make('small','',credits.join(' · ')))
 const shown=new Set(columns.slice(0,3))
 function paint(){
  grid.replaceChildren()
  const enabled=columns.filter(c=>shown.has(c))
  const length=Math.max(...enabled.map(c=>c[1].length))
  table(grid,enabled.map(c=>c[0]),Array.from({length},(_,i)=>enabled.map(c=>c[1][i])),'sb-lyrics')
  Array.from(switches.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(shown.has(columns[i]))))
 }
 for(const col of columns)switches.append(btn(col[0],()=>{if(shown.has(col)){if(shown.size>1)shown.delete(col)}else shown.add(col);paint()}))
 paint()
}
const singerCharacters=["Hoshino Ichika","Tenma Saki","Mochizuki Honami","Hinomori Shiho","Hanasato Minori","Kiritani Haruka","Momoi Airi","Hinomori Shizuku","Azusawa Kohane","Shiraishi An","Shinonome Akito","Aoyagi Toya","Tenma Tsukasa","Otori Emu","Kusanagi Nene","Kamishiro Rui","Yoisaki Kanade","Asahina Mafuyu","Shinonome Ena","Akiyama Mizuki","Hatsune Miku","Kagamine Rin","Kagamine Len","Megurine Luka","MEIKO","KAITO"]
const singerIconBase='https://raw.githubusercontent.com/Sekai-World/sekai-viewer/2d2d5dc1cace22a575209c4df69f4389d8f83653/src/assets/chara_icons/chr_ts_'
function singerNames(value){return [...new Set(String(value||'').split(/[,;、\n]+/).map(x=>x.trim()).filter(Boolean))]}
function singerRow(icons,value){
 icons.replaceChildren()
 for(const name of singerNames(value)){
  const id=singerCharacters.findIndex(n=>fold(n)===fold(name)||fold(n.split(' ').reverse().join(' '))===fold(name))+1
  const item=make('span','sb-vocalist',name)
  if(id){
   const im=make('img');im.alt=name;im.title=name;im.loading='lazy';im.decoding='async'
   im.onload=()=>{item.classList.add('character');item.replaceChildren(im)}
   im.onerror=()=>{item.classList.remove('character');item.textContent=name}
   item.classList.add('character');item.replaceChildren(im);im.src=singerIconBase+id+'.png'
  }
  item.title=name;icons.append(item)
 }
}
function audioBar(audio,filename=()=> 'track.mp3'){
 const bar=make('div','sb-audio-bar'),play=btn('▶',toggle,'sb-audio-play'),seek=make('input','sb-audio-progress'),time=make('span','sb-audio-time','0:00 / –:––')
 seek.type='range';seek.min='0';seek.max='1';seek.step='0.1';seek.value='0';seek.disabled=true
 seek.setAttribute('aria-label','Audio playback position')
 function format(seconds){const n=Math.max(0,Math.floor(Number(seconds)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
 function update(){
  const ready=Number.isFinite(audio.duration)&&audio.duration>0,current=Number.isFinite(audio.currentTime)?audio.currentTime:0
  seek.disabled=!ready;seek.max=String(ready?audio.duration:1);seek.value=String(ready?Math.min(current,audio.duration):0)
  seek.style.setProperty('--progress',ready?Math.min(100,100*current/audio.duration)+'%':'0%')
  time.textContent=audio.error?'Audio unavailable':format(current)+' / '+(ready?format(audio.duration):'–:––')
  if(ready)seek.setAttribute('aria-valuetext',format(current)+' of '+format(audio.duration));else seek.removeAttribute('aria-valuetext')
  play.textContent=audio.paused?'▶':'Ⅱ';play.setAttribute('aria-label',audio.paused?'Play audio':'Pause audio')
 }
 function toggle(){if(audio.paused)audio.play().catch(()=>{update();time.textContent='Audio unavailable'});else audio.pause()}
 seek.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=seek.valueAsNumber}
 for(const event of ['play','pause','ended','loadedmetadata','durationchange','timeupdate','emptied','error'])audio.addEventListener(event,update)
 const options=make('details','sb-audio-menu'),dots=make('summary','','⋮'),download=make('a','','Download audio')
 dots.setAttribute('aria-label','Audio options');download.target='_blank';download.rel='noopener noreferrer';download.download='';options.append(dots,download)
 options.addEventListener('toggle',()=>{if(options.open){download.href=safe(audio.src||audio.currentSrc)||'#';download.download=filename()}})
 download.onclick=e=>{options.open=false;if(window.xxDownloadMedia){e.preventDefault();window.xxDownloadMedia(audio.src||audio.currentSrc,filename(),'audio/mpeg',filename())}}
 bar.append(play,seek,time,options);update();return bar
}
function sound(parent,s){
 const tracks=[],singers=new Map(),versions=[],names=new Map();const numericId=[s.externalMeta?.matched?s.externalMeta.id:null,s.id,s.songId].find(x=>/^\d+$/.test(String(x??'')));const unch=[s.externalURL,s.id,s.hrLevelLink,s.exLevelLink,s.msLevelLink,s.apLevelLink].map(x=>String(x||'').match(/UnCh-([a-zA-Z0-9-]+)/i)?.[1]).find(Boolean);const id=String(numericId??unch??s.id??'song').replace(/[^a-zA-Z0-9_-]/g,'_');const official=!s.externalURL&&songKind(s)==='official'
 function add(title,src){if(safe(src)&&!tracks.some(t=>t[0]===src))tracks.push([src,title])}
 for(let i=0;i<30;i++){
  const p='v'+String(i).padStart(2,'0'),src=s[p+'url'],label=s[p+'label'],version=s[p+'version']
  if(safe(src))versions.push({src,label,version,names:s[p+'singers'],index:i,id:s[p+'id']||s[p+'versionId']||s[p+'vocalId']})
 }
 for(const v of versions){
  add([v.version,v.label].filter(Boolean).join(' · ')||'Track '+v.index,v.src)
  const label=String(v.version||v.label||'').toLowerCase();const asset=String(v.src).match(/(?:music_vocal|vocal|music)[_/-](?:[0-9]+[_/-])?([0-9]+)(?:[_/.?-]|$)/i);const versionId=v.id|| (asset&&asset[1]);const preview=/preview|short|_pre\b/i.test(label+' '+v.src);const fandom=/wikia|fandom|nocookie/i.test(v.src);const tags={'game version':'track','full version':'full','instrumental':'instrumental','menu instrumental':'menu','full/game version':'full_game','scrapped version':'scrapped','old game version':'old_track','full version rerelease':'full_rerelease','english version':'english'};const suffix=fandom?(tags[label]|| (preview?'track_pre':label.replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'track')):(preview?'track_pre':'track');names.set(v.src,id+'_'+suffix+(official&&versionId&&!fandom?'_'+String(versionId).replace(/[^a-zA-Z0-9_-]/g,'_'):fandom&&v.label&&String(v.label).toLowerCase()!==label?'_'+String(v.label).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''):'')+'.mp3');const same=[...new Set(versions.filter(other=>other.names&&v.label&&fold(other.label)===fold(v.label)).map(other=>other.names))]
  const related=v.names||(same.length===1?same[0]:'')
  if(related)singers.set(v.src,related)
 }
 const chorus=s.hololive&&s.audioLink?window.xxChorus(s):null
 if(chorus)s.audioPreLink=s.audioLink.split('#')[0]+'#t='+chorus.start+','+chorus.end
 add('Full audio',s.audioLink);add('Preview',s.audioPreLink);if(s.audioLink&&!names.has(s.audioLink))names.set(s.audioLink,id+'_track.mp3');if(s.audioPreLink)names.set(s.audioPreLink,id+'_track_pre.mp3')
 const icons=make('div','sb-vocalists')
 if(!tracks.length){singerRow(icons,vocalists(s));if(icons.childElementCount){const box=make('div','sb-block');box.append(icons);parent.append(box)}return null}
 const first=(safe(s.audioLink)&&tracks.find(t=>t[0]===s.audioLink)?.[0])||tracks.find(t=>singers.has(t[0])&&!/full|フル/i.test(t[1]))?.[0]||tracks.find(t=>!/full|フル/i.test(t[1]))?.[0]||tracks[0][0]
 const el=make('div','sb-block'),menu=select(make('select'),tracks,first),audio=make('audio')
 audio.hidden=true;audio.preload='none';audio.dataset.downloadName=id+'_track.mp3';audio.addEventListener('play',()=>window.xxPauseMusicForPreview?.());menu.setAttribute('aria-label','Audio version')
 menu.onchange=()=>{const resume=audio.currentTime,playing=!audio.paused;audio.src=menu.value;audio.dataset.downloadName=names.get(menu.value)||id+'_track.mp3';if(chorus)audio.currentTime=menu.value===s.audioPreLink?chorus.start:0;else if(resume>0)audio.currentTime=resume;if(playing)audio.play().catch(()=>{});singerRow(icons,singers.get(menu.value)||(!singers.size?vocalists(s):''))};menu.onchange()
 el.append(menu,audio,audioBar(audio,()=>names.get(menu.value)||id+'_track.mp3'),icons);parent.append(el);return audio
}
function chartIconLink(box,label,url,download=false){
 if(!safe(url))return
 const a=make('a','sb-chart-link');a.href=safe(url);a.target='_blank';a.rel='noopener noreferrer';a.title=label;a.setAttribute('aria-label',label)
 if(download){a.append(make('span','sb-download-icon'));a.download=''}
 else{a.classList.add('sb-chart-play');const icon=make('img');icon.src='https://sonolus.com/icon.png';icon.alt='';a.append(icon,make('span','','Play'))}
 box.append(a)
}
function tierGuideDot(node){if(node.querySelector('.tier-guide-dot'))return;node.style.position='relative';node.style.overflow='visible';const dot=make('span','tier-guide-dot');dot.style.cssText='position:absolute;left:0;top:0;transform:translate(-50%,-50%);width:9px;height:9px;background:#ff394f;border-radius:50%;box-shadow:0 0 0 2px var(--card,#fff);pointer-events:none;z-index:2';node.append(dot)}
const tierDotBindings=new WeakMap();function watchTierDot(node,test){tierDotBindings.set(node,test);node.dataset.tierDotWatch='1';syncTierDot(node)}function syncTierDot(node){if(tierDotBindings.get(node)?.())tierGuideDot(node);else node.querySelector('.tier-guide-dot')?.remove()}let tierSuggestions=[];async function refreshTierSuggestions(){try{const r=await fetch('/api/tier-suggestions',{cache:'no-store'});if(r.ok){tierSuggestions=await r.json();document.querySelectorAll('[data-tier-dot-watch]').forEach(syncTierDot);dataSuggestionRefresh?.()}const nav=document.querySelector('[data-page="community"]');if(nav){nav.style.position='relative';nav.querySelector('.tier-suggestion-dot')?.remove();if(tierSuggestions.length){const dot=make('span','tier-suggestion-dot');dot.style.cssText='position:absolute;right:5px;top:5px;width:8px;height:8px;border-radius:50%;background:#ff394f';nav.append(dot)}}}catch{}};void refreshTierSuggestions();
function bindTierHold(node,s,d,tier,community=false,source=kind,editable=judgementMeta(tier,false).fallback){
 editable=editable||source==='custom';
 tier=s[d+'Judgment_en']||s[d+'Judgment']||tier;
 const rawCurrent=judgementKey(tier);let unrated=!rawCurrent||rawCurrent==='-'||rawCurrent==='none',current=unrated?'appropriate':rawCurrent,level=Number(s[d+'PlayLevel']);if(!level||!judgementPalette[current])return
 const readOnly=source==='official'&&!s.hololive&&!unrated&&!judgementMeta(tier).fallback
 if(readOnly&&!community)return
 let individual=judgementMeta(tier,!s[d+'JudgmentOverride']&&/individual differences?/i.test(String(s[d+'Elements_en']||''))).individual;
 const holo=source==='hololive'||!!s.hololive,master=holo||d==='ms'||d==='ap',base=holo?Math.round(level*(1.04+((level-23)/22)**2)*10)/10:level+(master&&yes(s[d+'IsPlus'])?.5:0)
 const expert=!master&&d==='ex'&&source==='official';
 const limits=master?[-1.5,-.7,-.3,.1,.5,1.4]:expert?[-1,-.4,-.1,.2,.5,1.4]:[-1,-.3,0,.4,.7,1.4]
 const keys=suggestionTierOrder.slice()
 const fmt=n=>(Math.round(n*10)/10).toFixed(1)
 let timer=0,overlay=null,start=null,held=false,opening=false
 // Keep the initiating pointer gesture from activating a card if its overlay disappears.
 const protectTierGesture=(event,root)=>{let timeout=0;const cleanup=()=>{clearTimeout(timeout);document.removeEventListener('click',guard,true);document.removeEventListener('pointerdown',next,true);document.removeEventListener('pointerup',finish,true);document.removeEventListener('pointercancel',finish,true)};const guard=e=>{cleanup();if(!root||!root.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}};const next=e=>{if(e!==event)cleanup()};const finish=e=>{if(e.pointerId===event.pointerId){clearTimeout(timeout);timeout=setTimeout(cleanup,750)}};document.addEventListener('click',guard,true);document.addEventListener('pointerdown',next,true);document.addEventListener('pointerup',finish,true);document.addEventListener('pointercancel',finish,true);timeout=setTimeout(cleanup,event.type==='pointerup'?750:30000)}
 const close=()=>{clearTimeout(timer);timer=0;overlay?.remove();overlay=null;start=null;document.removeEventListener('pointerdown',dismiss,true)};const dismiss=e=>{if(!overlay||overlay.contains(e.target))return;protectTierGesture(e,null);close();e.preventDefault();e.stopImmediatePropagation()}
 const show=async(hold=false)=>{if(overlay||opening||node.hasAttribute('aria-busy'))return;if(s[d+'JudgmentOverride']){const updated=judgementKey(s[d+'Judgment_en']);unrated=!updated||updated==='none';current=unrated?'appropriate':updated;individual=judgementMeta(s[d+'Judgment_en']).individual}opening=true;held=true;let admin;try{admin=!readOnly&&await editorAdmin()}finally{opening=false}if(overlay||!node.isConnected)return;window.getSelection()?.removeAllRanges();const rect=node.getBoundingClientRect(),w=Math.min(rect.width,innerWidth-24),currentIndex=6-keys.indexOf(current),height=community?Math.min(rect.height/3,Math.max(1,(innerHeight-40)/7)):Math.min(rect.height,(innerHeight-64)/7),left=Math.max(8,Math.min(innerWidth-w-8,rect.left)),rightSpace=Math.max(0,innerWidth-left-w-12),leftSpace=Math.max(0,left-12),ink={none:'var(--ink)','lowest-':'#777777','last place':'#887b16','lower':'#287c48','appropriate':'#187e89','high':'#96566c','top':'#6946b2','top+':'#ffeb66','unclear':'#222222'};overlay=make('div','sb-tier-overlay');const menu=overlay;menu.addEventListener('pointerdown',e=>{e.stopPropagation();protectTierGesture(e,menu)});for(const type of ['pointermove','pointerup','pointercancel','mousedown','mouseup','touchstart','touchend','click','dblclick'])menu.addEventListener(type,e=>e.stopPropagation());menu.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation()});overlay.style.cssText='position:fixed;z-index:2147483647;isolation:isolate;pointer-events:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;display:flex;flex-direction:column;gap:4px;width:'+Math.min(rect.width,innerWidth-24)+'px';const ordered=hold&&admin?(current==='unclear'?['none','top+','top','high','unclear','appropriate','lower','last place','lowest-']:['none','unclear']):current==='unclear'?['unclear']:keys.slice().reverse();for(const key of ordered){const i=keys.indexOf(key),low=i===6&&expert?base+1.5:i?base+limits[i-1]+.1:null,high=i<6?base+limits[i]:null;const label=key==='none'?'None':key==='unclear'?fmt(base+limits[1]+.1)+' – '+fmt(base+limits[5]):i===0?fmt(high)+'−':i===6?fmt(low)+'+':fmt(low)+' – '+fmt(high);const item=make('div','',label),palette=key==='none'?['var(--surface2)']:judgementPalette[key];item.style.cssText='height:'+height+'px;display:grid;place-items:center;border-radius:9px;font-size:'+Math.min(19,w/6.4)+'px;white-space:nowrap;font-weight:800;background:'+palette[0]+';color:'+ink[key]+(key===current?';outline:2px solid currentColor;outline-offset:-2px':'');const line=make('div');line.style.cssText='display:flex;gap:4px;align-items:stretch;position:relative';item.style.flex='0 0 100%';
 // Official tiers share the scale, but never acquire suggestion or editor handlers.
 if(readOnly){
  item.setAttribute('aria-disabled','true')
  line.append(item)
  if(key===current){
   const constant=Number(String(s[d+'Constant']||'').replace(',','.')),ranked=Number(s[d+'Ranked'])
   const values=[]
   if(Number.isFinite(constant)&&constant>0)values.push('39S · '+fmt(constant))
   if(Number.isFinite(ranked)&&ranked>0){
    const rating=d==='ap'?(ranked*Math.pow(1+((39-ranked)/13)**2,1/13.06)).toFixed(2):fmt(ranked)
    values.push('XX! · '+rating)
   }
   if(values.length){
    const value=make('div','sb-tier-constants')
    value.style.cssText='position:absolute;'+(rightSpace>=leftSpace?'left':'right')+':calc(100% + 4px);top:0;bottom:0;display:grid;align-content:stretch;grid-auto-rows:1fr;white-space:nowrap;border-radius:9px;background:transparent;overflow:hidden;gap:2px;font-weight:800;width:'+w+'px;font-size:'+Math.min(14,w/6.6,height/2.5)+'px'
    for(const text of values){const row=make('div','',text),numeric=Number(text.split(' · ')[1]),tier=keys.find((k,i)=>i===6||numeric<=base+limits[i])||key;row.style.setProperty('color',ink[tier],'important');row.style.setProperty('background',judgementPalette[tier][0],'important');row.style.borderRadius='4px';row.style.padding='1px 5px';row.style.textAlign='center';row.style.display='grid';row.style.placeItems='center';value.append(row)}
    line.append(value)
   }
  }
  overlay.append(line)
  continue
 }
 const allowed=admin||individualTierSuggestionAllowed(individual,holo,d,rawCurrent,key);if(!allowed){item.style.opacity='.38';item.setAttribute('aria-disabled','true');item.title='Choose a tier at least two positions away'}if(allowed&&(admin||editable||unrated)&&(current!=='unclear'||admin&&hold)&&(key!=='unclear'||admin&&hold)){item.style.cursor='pointer';item.style.touchAction='none';item.style.userSelect='none';item.style.webkitUserSelect='none';item.style.webkitTouchCallout='none';let toggleIndividual=false,pressTimer=0,submitted=false;
 if(admin){
  let press=null
  item.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation()})
  item.addEventListener('pointerdown',e=>{
   if(e.button!==0||press||submitted)return
   e.preventDefault()
   press={id:e.pointerId,time:e.timeStamp}
   toggleIndividual=false
   item.setPointerCapture?.(e.pointerId)
   pressTimer=setTimeout(()=>{
    toggleIndividual=true
    if(key!=='none')item.textContent=label+(adminTierStar(current,key,individual,true,unrated)?' *':'')
   },550)
  })
  item.addEventListener('pointerup',e=>{
   if(press?.id!==e.pointerId)return
   clearTimeout(pressTimer)
   toggleIndividual=toggleIndividual||e.timeStamp-press.time>=550
   press=null
   e.preventDefault()
   // Android may suppress click after a long touch. Submit once on release.
   void item.onclick(e)
  })
  item.addEventListener('pointercancel',e=>{
   if(press?.id!==e.pointerId)return
   clearTimeout(pressTimer);press=null;toggleIndividual=false;item.textContent=label
  })
 }
 item.onclick=async e=>{e.stopPropagation();if(submitted)return;submitted=true;clearTimeout(pressTimer);const nextStar=admin?adminTierStar(current,key,individual,toggleIndividual,unrated):undefined;
const apply=value=>{
 const update=song=>{song[d+'Judgment_en']=value;song[d+'JudgmentOverride']='1'};
 update(s);
 for(const pool of [...Object.values(pools),...Object.values(dataCatalog)])if(Array.isArray(pool))for(const song of pool)if(String(song.id)===String(s.id)&&(song.hololive?'hololive':song._catalogKind||source)===source)update(song);
 if(community)node.dispatchEvent(new CustomEvent('xx-tier-updated',{bubbles:true,detail:value}));
};
if(admin){close();node.setAttribute('aria-busy','true')}
try{const response=await fetch('/api/tier-suggestions?kind='+encodeURIComponent(source)+'&id='+encodeURIComponent(s.id)+'&d='+d,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tier:key,row:s.row||2,toggleIndividual,individual:nextStar})});if(!response.ok){const error=await response.json().catch(()=>null);throw Error(error?.message||'Could not save tier.')}const saved=await response.json();if(saved.updated){apply(saved.tier?saved.tier+'**':'None');node.querySelector('.tier-chart-dot')?.remove();const tint=judgementPalette[key]||['var(--surface2)','var(--ink)'];if(community){node.style.setProperty('--tier-bg',tint[0]);node.style.setProperty('--tier-ink',tint[1]);const label=node.querySelector('.sb-data-copy small');if(label){label.textContent=saved.tier;label.style.fontStyle='italic'}}else{node.style.background=tint[0];node.style.color=tint[1];const label=node.querySelector('b');if(label)label.textContent=saved.tier||'None'} }close();await refreshTierSuggestions(); }catch(error){submitted=false;alert(error.message||'Could not save tier.')}finally{node.removeAttribute('aria-busy')}}}else item.onclick=e=>{e.stopPropagation();if(allowed)close()};line.append(item);if(community){const users=tierSuggestions.filter(v=>v.kind===source&&String(v.id)===String(s.id)&&v.d===d&&String(v.tier).trim().toLowerCase()===key);if(users.length){const rightCount=Math.floor(rightSpace/(w+4)),leftCount=Math.floor(leftSpace/(w+4));const sides=rightCount>=users.length||leftCount<1?[[true,users]]:rightCount<1?[[false,users]]:[[true,users.slice(0,rightCount)],[false,users.slice(rightCount)]];for(const [right,group] of sides){if(!group.length)continue;const strip=make('div');strip.style.cssText='position:absolute;'+(right?'left:calc(100% + 4px)':'right:calc(100% + 4px)')+';top:0;display:flex;gap:4px;overflow-x:auto;width:'+Math.min(group.length*(w+4),right?rightSpace:leftSpace)+'px;max-height:'+height+'px';for(const user of group){const card=make('div');card.style.cssText='flex:0 0 '+Math.min(w,Math.max(44,right?rightSpace:leftSpace))+'px;background:'+palette[0]+';color:'+ink[key]+';border-radius:6px;overflow:hidden;text-align:center;font-size:10px';card.style.display='grid';card.style.placeItems='center';card.style.height=height+'px';card.style.fontSize='12px';card.style.fontWeight='700';card.append(make('div','',user.username||user.handle));strip.append(card);void editorAdmin().then(admin=>{if(!admin||!card.isConnected)return;card.style.position='relative';card.style.cursor='pointer';card.style.touchAction='pan-x';let timer=0,fill=null,start=null;const cancel=()=>{clearTimeout(timer);timer=0;fill?.remove();fill=null;start=null};card.addEventListener('contextmenu',e=>e.preventDefault());card.addEventListener('pointerdown',e=>{if(e.button!==0)return;cancel();start=[e.clientX,e.clientY];fill=make('div');fill.style.cssText='position:absolute;left:0;right:0;bottom:0;height:100%;background:currentColor;pointer-events:none;transform:scaleY(0);transform-origin:bottom;transition:transform 2s linear;z-index:3';card.append(fill);void fill.offsetHeight;fill.style.transform='scaleY(1)';timer=setTimeout(async()=>{timer=0;try{const response=await fetch('/api/tier-suggestions?kind='+encodeURIComponent(source)+'&id='+encodeURIComponent(s.id)+'&d='+d+'&handle='+encodeURIComponent(user.handle),{method:'DELETE'});if(!response.ok)throw Error('Delete failed');card.remove();if(!strip.children.length)strip.remove();await refreshTierSuggestions();if(!tierSuggestions.some(v=>v.kind===source&&String(v.id)===String(s.id)&&v.d===d))node.querySelector('.tier-chart-dot')?.remove()}catch{cancel();alert('Could not delete suggestion.')}},2000)});card.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)cancel()});for(const event of ['pointerup','pointercancel','pointerleave'])card.addEventListener(event,cancel);card.addEventListener('click',e=>e.stopPropagation())})}line.append(strip)}}}overlay.append(line)}document.body.append(overlay);document.addEventListener('pointerdown',dismiss,true);const index=ordered.indexOf(hold&&admin?'unclear':current);overlay.style.left=Math.max(8,Math.min(innerWidth-overlay.offsetWidth-8,community?left:rect.left+(rect.width-overlay.offsetWidth)/2))+'px';if(community){const selected=overlay.children[index]||overlay.children[0];overlay.style.top='0px';overlay.style.top=Math.max(8,Math.min(innerHeight-overlay.offsetHeight-8,rect.bottom-selected.getBoundingClientRect().bottom))+'px'}else overlay.style.top=Math.max(8,Math.min(innerHeight-overlay.offsetHeight-8,rect.top+rect.height/2-height/2-index*(height+4)))+'px'}
 node.style.touchAction=community?'pan-y':'manipulation';node.style.userSelect='none';node.style.webkitUserSelect='none';node.style.webkitTouchCallout='none';
 node.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation()});
 node.addEventListener('pointerdown',e=>{if(e.button!==0)return;held=false;start={x:e.clientX,y:e.clientY};if(community){node.setPointerCapture?.(e.pointerId);if(readOnly)return;timer=setTimeout(()=>{if(start){protectTierGesture(e,node);void show(true)}},550)}});
 node.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)clearTimeout(timer)});node.addEventListener('pointerup',e=>{clearTimeout(timer);if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(community&&Math.abs(dx)>=30&&Math.abs(dx)>Math.abs(dy)*1.3){protectTierGesture(e,node);show();e.preventDefault()}});
 node.addEventListener('pointercancel',()=>{clearTimeout(timer);start=null});
 node.addEventListener('click',e=>{if(held||opening||overlay){e.preventDefault();e.stopImmediatePropagation();held=false;return}if(!community){e.preventDefault();e.stopImmediatePropagation();if(!overlay)show();held=false}},true)

}
function facts(parent,entries,s,d){
 const grid=make('div','sb-facts')
 for(const [title,v,italic] of entries)if(v){const cell=make('div');const tint=title==='Tier'&&judgementPalette[judgementKey(v)];if(tint){cell.style.background=tint[0];cell.style.color=tint[1]}const value=make('b','',pretty(v));if(italic){value.className='sb-xx-judgement';value.style.fontStyle='italic';value.style.fontSynthesis='style';}cell.append(make('small','',title),value);if(title==='Song ID'){cell.style.cursor='pointer';cell.tabIndex=0;cell.setAttribute('role','button');cell.title='Copy song ID';cell.onclick=()=>navigator.clipboard.writeText(String(v)).then(()=>{cell.title='Copied'}).catch(()=>{});cell.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cell.click()}}}if(title==='Tier'&&s&&d)bindTierHold(cell,s,d,v,false,kind,!!italic);grid.append(cell)}
 if(grid.childElementCount)parent.append(grid)
}
const hero=document.querySelector('.hero'),banner=hero.querySelector('.hero-banner')
let bannerVersion=0
function songBanner(s,d){
 const token=++bannerVersion
 banner.querySelector('.song-back')?.remove()
 banner.classList.toggle('has-song',!!s)
 if(!s)return
 const im=make('img','song-back');im.alt=(window.xxSongTitles?.pick(s)||s.displayTitle)+' background'
 banner.append(im)
 const show=src=>{
  if(token!==bannerVersion||!safe(src))return
  const probe=new Image()
  probe.onload=()=>{if(token===bannerVersion){im.onerror=null;im.src=probe.src;im.classList.remove('jacket-back')}}
  probe.src=safe(src)
 }
 if(s.externalURL)im.src=s.externalCover||unknown;else window.xxSongCover.set(im,s,kind,unknown);im.classList.add('jacket-back')
 if(kind==='official'&&!s.externalURL){
  const file=s.jacketUrl?.match(/\/(jacket_s_\d+)\./)?.[1]||'jacket_s_'+String(s.id).padStart(3,'0')
  if(/^jacket_s_\d+$/.test(file))show('https://sbugaisthemostsbuga.sbuga.com/pjsk_data/jp/music/jacket/'+file+'/'+file+'_v3.png')
 }else{
  const link=s[d+'LevelLink']
  if(/^https:\/\/untitledcharts\.com\/levels\/[\w-]+\/?$/.test(link))
   get(link.replace('/levels/','/sonolus/levels/')).then(x=>show(x.item?.useBackground?.item?.image?.url)).catch(()=>{})
 }
}
let focusCard, stopSongPreview=()=>{}
function leave(fromHistory=false){
 if(fromHistory!==true){
  if(history.state?.xxSongBack){history.back();return}
  history.replaceState({},'','#songs/'+kind);window.dispatchEvent(new Event('xx-route'))
 }
 openedId='';++view;songBanner(null);stop();stop=()=>{}
 $('Detail').replaceChildren();$('Detail').classList.add('hidden');$('Browse').classList.remove('hidden');syncGamePhone()
 if(active&&game&&gameSong&&!gameClosed){syncGamePhone();queueMicrotask(()=>playGameAudio())}
 if(active){if(!currentCatalog()){const offset=prior;browse(kind).then(()=>window.scrollTo({top:offset,behavior:'instant'}));return}window.scrollTo({top:game?0:prior,behavior:'instant'});focusCard?.focus({preventScroll:true})}
}
let detailFromAll=false;
async function openSong(s,initial,card,restore=false){if(kind==='all'&&!s.externalURL){const target=songKind(s);detailFromAll=true;kind=target;songRoute('#songs/'+target+'/'+encodeURIComponent(s.id)+(initial?'?difficulty='+encodeURIComponent(initial):''),{xxSongBack:true});restore=true}finishGamePreviewOnDetails(s);
 stop();stop=()=>{}
 const token=++view,root=$('Detail')
 if(s.externalURL){openedId=String(s.id)}else if(s.id){const hash='#songs/'+kind+'/'+encodeURIComponent(songRouteId(s));if(!restore&&location.hash!==hash)songRoute(hash,{xxSongBack:true});openedId=songRouteId(s)}
 if(!$('Browse').classList.contains('hidden'))prior=scrollY
 if(card)focusCard=card;songBanner(s,initial)
 $('Browse').classList.add('hidden');root.classList.remove('hidden');syncGamePhone()
 const back=btn('‹  Songs',s.externalURL?()=>leave(true):leave)
 const hero=make('div','sb-block sb-hero'),caption=make('div')
 caption.append(make('h2','',(window.xxSongTitles?.pick(s)||s.displayTitle)))
 if(kind==='custom'||s.externalURL){if(s.displayCreatorArtist)caption.append(make('div','',s.displayCreatorArtist));const charters=[...new Set(diffs(s).map(d=>s[d+'Charters']).filter(Boolean))].join(' · ');if(charters)caption.append(make('div','','Charted by '+charters))}else caption.append(make('div','',artist(s)))
 const cover=jacket(s);bindSongHold(cover,s,kind);hero.append(cover,caption);if(!s._adminRows)hero.append(s.externalURL?externalDownload(s,initial,''):songCopyControl(s,'sb-detail-copy'))
 cover.setAttribute('aria-label','View full song jacket');cover.querySelector('img').alt=(window.xxSongTitles?.pick(s)||s.displayTitle)
 cover.tabIndex=0;cover.onkeydown=e=>{if(!e.shiftKey&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const img=cover.querySelector('img');window.xxOpenImageLightbox?.(img.currentSrc||img.src,(window.xxSongTitles?.pick(s)||s.displayTitle))}}
 cover.onclick=()=>{const img=cover.querySelector('img');window.xxOpenImageLightbox?.(img.currentSrc||img.src,(window.xxSongTitles?.pick(s)||s.displayTitle))}
 const content=make('div')
 root.replaceChildren(back,hero,content);window.scrollTo({top:0,behavior:'instant'});back.focus({preventScroll:true})
 message(content,'Loading chart details…')
 try{
  const song=s._adminRows?await adminSongDetail(s,initial):s.externalURL?s:await get(url(s.row,s.id));if(token!==view)return
  if(s.id?song.id!==s.id:song.displayTitle!==s.displayTitle){
   delete pools[kind];history.replaceState({},'','#songs/'+kind);window.dispatchEvent(new Event('xx-route'));leave(true);await browse(kind);return
  }
  content.replaceChildren()
  renderSong(content,song,s.row,initial)
  const soundAudio=content.querySelector('audio')
  if(soundAudio){
   const isPreview=()=>[safe(song.audioPreLink),safe(song.v00url)].filter(Boolean).includes(safe(soundAudio.currentSrc||soundAudio.src))
   const update=()=>{if(isPreview()&&!soundAudio.paused&&!soundAudio.ended)cover.dataset.playing='preview';else delete cover.dataset.playing}
   soundAudio.addEventListener('play',()=>{stopGameAudio();window.xxStopSorterPreview?.(true);window.xxPauseMusicForPreview?.();update()})
   for(const event of ['playing','pause','ended','error','emptied'])soundAudio.addEventListener(event,update)
  }

 }catch(error){if(token===view)message(content,'Could not load chart details.',()=>openSong(s,initial,card,true))}
}
function renderPatterns(section,s,d,provided,add){
 section.replaceChildren();section.hidden=true
 const {notes,entries}=provided||window.xxPatterns.patternData(s,d)
 if(!notes&&!entries.length&&!add)return
 section.hidden=false;section.style.setProperty('--dc',colors[d])
 const heading=make('div','sb-pattern-heading')
 heading.append(make('h3','','Patterns'),chip(make('span','sb-chip',names[d]+' '+level(s,d)),d))
 if(add)heading.append(btn('Add pattern',add))
 section.append(heading)
 if(notes)section.append(make('div','sb-pattern-note sb-prose',notes))
 const grid=make('div','sb-pattern-grid')
 for(const entry of [...entries].sort((a,b)=>(a.order==null||a.order===''?Infinity:Number(a.order))-(b.order==null||b.order===''?Infinity:Number(b.order))))grid.append(patternCard(entry))
 if(grid.childElementCount)section.append(grid)
}
function patternCard(entry){
 const card=make('figure','sb-pattern-card')
 const images=[...new Set([entry.image,...(entry.images||[])].map(safe).filter(Boolean))]
 const gallery=make('div','xx-pattern-gallery')
 for(const [i,src] of images.entries()){
  const img=make('img'),title=(entry.title||'Chart pattern')+(images.length>1?' · '+(i+1):'')
  img.src=src;img.alt=title;img.loading='lazy'
  const view=btn('',()=>window.xxOpenImageLightbox(src,title),'sb-pattern-image')
  view.setAttribute('aria-label','View full size: '+title);view.append(img);(images.length>1?gallery:card).append(view)
  img.onerror=()=>{view.remove();if(!gallery.childElementCount)gallery.remove();if(!card.childElementCount)card.remove()}
 }
 if(images.length>1)card.append(gallery)
 if(images.length>1)card.classList.add('xx-multiple')
 const caption=make('figcaption','sb-prose')
 if(entry.title)caption.append(make('strong','',entry.title))
 if(entry.explanation)caption.append(make('div','',entry.explanation))
 if(caption.childElementCount)card.append(caption)
 return card
}
function addPattern(api,path,d,done){
 const dialog=editorDialog('Add pattern · '+names[d]),form=make('form','xx-strat-form')
 dialog.append(form)
 const title=make('input'),text=make('textarea'),order=make('input'),files=make('input')
 title.required=true;title.maxLength=160;title.placeholder='Lyrics, MV, choreography…'
 text.rows=2;text.maxLength=5000
 order.type='number';order.min='0';order.max='999999';order.step='any';order.placeholder='Beat'
 files.type='file';files.accept='image/png,image/jpeg,image/webp';files.multiple=true
 label(form,'Reference',title);label(form,'Explanation',text)
 const board=make('div'),preview=make('div','xx-pattern-files'),status=make('small')
 const images=[]
 function show(){
  preview.replaceChildren()
  images.forEach(({url,file},i)=>{
   const card=make('div'),img=make('img'),actions=make('div','xx-strat-bar')
   img.src=url;img.alt=file.name
   if(i)actions.append(btn('Move earlier',()=>{images.splice(i-1,0,images.splice(i,1)[0]);show()}))
   actions.append(btn('Remove',()=>{URL.revokeObjectURL(url);images.splice(i,1);show()}))
   card.append(img,actions);preview.append(card)
  })
 }
 function attach(file,beat){
  if(images.length>=8||images.reduce((n,x)=>n+x.file.size,file.size)>16777216){status.textContent='Use up to 8 images and 16 MB total.';return}
  images.push({file,beat,url:URL.createObjectURL(file)});status.textContent='';show()
 }
 files.onchange=()=>{for(const file of files.files)attach(file);files.value=''}
 dialog.addEventListener('close',()=>images.forEach(x=>URL.revokeObjectURL(x.url)),{once:true})
 const pick=btn('Select chart section',async()=>{
  pick.disabled=true
  try{
   await strategyBoard(board,path,{marks:[]},true,1,(blob,start)=>{
    attach(blob,start);pick.disabled=false
   })
  }catch(e){board.textContent=e.message;pick.disabled=false}
 })
 form.append(pick,board);label(form,'MV screenshots or other images',files)
 const save=make('button','button primary','Save pattern')
 save.type='submit';form.append(preview,status,save)
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!images.length&&!text.value.trim()){status.textContent='Add an image or explanation.';return}
  const data=new FormData()
  data.set('reference',title.value);data.set('description',text.value);data.set('order',images.some(x=>Number.isFinite(x.beat))?String(Math.min(...images.filter(x=>Number.isFinite(x.beat)).map(x=>x.beat))):'')
  for(const entry of images)data.append('image',entry.file)
  status.textContent='Saving…';save.disabled=true
  try{const result=await stratRequest(api,{method:'POST',body:data});dialog.close();done(result)}
  catch(e){status.textContent=e.message;save.disabled=false}
 }
}
function renderSong(parent,s,row,initial){
 const custom=songKind(s)==='custom',audio=sound(parent,s)
 const chart=make('section','sb-block'),choices=make('div','sb-diffs sb-chart-picker'),body=make('div')
 chart.append(make('h3','','Charts'),choices,body);parent.append(chart)
 const patterns=make('section','sb-block sb-patterns');patterns.hidden=true
 const strategies=make('section','sb-block'),strategyContent=make('div'),strategyHeading=make('h3')
 strategies.append(strategyHeading,strategyContent)
 let patternTurn=0
 async function syncPatterns(d){
  const turn=++patternTurn
  renderPatterns(patterns,s,d)
  if(!custom||s.externalURL||s._adminRows||!names[d])return
  const base='?kind=custom&id='+encodeURIComponent(s.id)+'&row='+Number(row||s.row||2)
  const api='/api/patterns'+base+'&d='+d,path='/api/songs'+base+'&v=5&chart='+d
  let admin=false,painted=false
  function paint(data){
   if(turn!==patternTurn)return
   painted=true
   renderPatterns(patterns,s,d,data,admin?()=>addPattern(api,path,d,paint):null)
  }
  const access=editorAdmin().catch(()=>false).then(ok=>{
   admin=ok
   if(admin&&turn===patternTurn)renderPatterns(patterns,s,d,{entries:[]},()=>addPattern(api,path,d,paint))
  })
  try{
   const [result]=await Promise.all([stratRequest(api),access])
   if(!painted)paint(result)
  }catch(e){
   await access
   if(admin&&!painted&&turn===patternTurn)patterns.append(make('small','',e.message),btn('Retry',()=>syncPatterns(d)))
  }
 }
 let strategyObserver
 function syncStrategies(d){
  strategyObserver?.disconnect()
  strategies.hidden=!!(s.externalURL||s._adminRows||s.hololive||!names[d])
  if(strategies.hidden)return
  strategyHeading.textContent='Strategy · '+names[d]
  strategyContent.replaceChildren()
  const show=()=>strategyView(strategyContent,s,custom?'custom':'official',d,row)
  if(!window.IntersectionObserver){show();return}
  const observer=new IntersectionObserver(entries=>{
   if(observer===strategyObserver&&entries.some(e=>e.isIntersecting)){observer.disconnect();show()}
  },{rootMargin:'320px'})
  strategyObserver=observer;observer.observe(strategies)
 }
 let destroy=()=>{}
 stop=()=>{strategyObserver?.disconnect();destroy();audio?.pause()}
 function choose(d){
  destroy();body.replaceChildren();syncPatterns(d);syncStrategies(d);if(custom)songBanner(s,d)
  for(const button of choices.children)button.setAttribute('aria-pressed',String(button.dataset.d===d))
  const val=k=>s[d+k],tier=val('Judgment_en')||val('Judgment'),judgement=judgementMeta(tier,!s[d+'JudgmentOverride']&&dataElements(s,d).some(e=>/individual differences?/i.test(e)))
  const base=Number(val('Ranked'))
  const modified=d==='ap'&&base>0?base*Math.pow(1+((39-base)/13)**2,1/13.06):0
  const heading=make('div','sb-chart-heading'),links=make('div','sb-chart-links')
  heading.append(chip(make('span','sb-chart-difficulty',(names[d]||'Other')+' Lvl.'+level(s,d)),d))
  if(yes(val('StaffPick')))heading.append(make('b','','★ Staff Pick'))
  const levelLink=custom?val('LevelLink'):sonolusSource()==='sekai'?val('LevelLink')||val('LevelLinkSbuga'):val('LevelLinkSbuga')||val('LevelLink')
  if(safe(levelLink)){const copy=make('button','sb-chart-link');copy.type='button';copy.title='Copy Sonolus level link';copy.setAttribute('aria-label',copy.title);copy.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/></svg>';copy.onclick=async()=>{try{const raw=String(levelLink);const href=raw.startsWith('https://open.sonolus.com/')?raw:'https://open.sonolus.com/'+raw.replace(/^sonolus:/i,'https:');const ok=window.xxCopyText?await window.xxCopyText(href):await navigator.clipboard.writeText(href).then(()=>true);window.xxMediaNotice?.(ok?'Sonolus level link copied':'Could not copy link')}catch{window.xxMediaNotice?.('Could not copy link')}};links.append(copy)}
  chartIconLink(links,custom?'Open chart page':'Open Sonolus',levelLink)
  if(s.externalURL){links.append(externalDownload(s,d,''))}else if(!s._adminRows&&(val('LevelLink')||val('LevelLinkSbuga'))){
   const download=new URL(url(row,s.id),location.href);download.searchParams.set('chart',d);download.searchParams.set('downloadChart','1');download.searchParams.set('server',sonolusSource())
   const filename=names[d].toLowerCase()+'.json.gz'
   chartIconLink(links,'Download Sonolus chart',download.href,true)
   const link=links.lastElementChild;link.download=filename;link.removeAttribute('target')
   link.onclick=e=>{
    e.preventDefault()
    const zip=new URL(download);zip.searchParams.delete('downloadChart');zip.searchParams.set('exportAssets','one')
    const options=[[names[d]+' chart (.json.gz)',download.href,filename,'application/gzip'],[names[d]+' assets (.zip)',zip.href,s.id+d+'.zip','application/zip']]
    if(diffs(s).length>1){zip.searchParams.set('exportAssets','all');options.push(['Chart assets (.zip)',zip.href,s.id+'.zip','application/zip'])}
    chartDownloadMenu(names[d],options)
   }
  }
  if(links.childElementCount)heading.append(links)
  body.append(heading)
  facts(body,[['Notes',val('TotalNoteCount')||val('Description')?.match(/combo\s*[•:]?\s*(\d+)/i)?.[1]],['Tier',judgement.label,judgement.fallback],['39S',custom||s.hololive?'':Number(String(val('Constant')||'').replace(',','.'))>0?Number(String(val('Constant')).replace(',','.')).toFixed(1):(['ez','nm'].includes(d)?'':'–')],['XX!',val('Ranked')&&(modified||base).toFixed(modified?2:1)]],s,d)
  judgementFootnotes(body,[judgement])
  if(s.hololive&&!val('TotalNoteCount'))body.append(make('p','muted','No chart notes available yet. Scores are disabled.'))
  const metrics=readChartMetrics(val('Measurements'));if(metrics)chartStats(body,metrics)
  const elements=dataElements(s,d),tags=make('div','sb-element-tags');for(const element of new Set(elements))tags.append(btn(element,()=>openData(element),'sb-element-tag'))
  data(body,[['Charters',val('Charters')],['Published',val('PublishedAt')],['Likes',val('Likes')],['Elements',elements.length?tags:null],['Comments',custom&&val('Comments')],['Comments',val('Comments_en')||(!custom&&val('Comments'))],['History',val('History_en')||val('History')]])
  const player=make('div');body.append(player)
  if(!s._adminRows&&(!s.hololive||val('TotalNoteCount')))destroy=preview(player,s,d,s.externalEndpoint||url(row,s.id),audio);else if(safe(levelLink)&&/^https:\/\/untitledcharts\.com\/levels\/UnCh-[\w-]+\/?$/i.test(levelLink)&&!/^private$/i.test(val('Privacy')||''))destroy=preview(player,s,d,'/api/songs?external='+encodeURIComponent(levelLink),audio)
  if(!s.externalURL&&!s._adminRows){const best=make('section','song-personal-best');best.hidden=true;body.append(best);window.xxRefreshSongPersonalBest=()=>{if(best.isConnected)window.xxRenderPersonalBest?.(best,s,kind,d)};window.xxRefreshSongPersonalBest()}

  chartLeaderboard(body,s,d)
  const prose=chartProse(val('Description'),metrics,s.gameLength,s.bpm);if(prose)block(body,'Description').append(make('div','sb-prose',prose))
 }
 for(const d of diffs(s))choices.append(chip(btn(level(s,d),()=>choose(d)),d))
 if(diffs(s).length)choose(diffs(s).includes(initial)?initial:diffs(s)[0]); 
 const info=block(parent,'Song information',true)
 if(custom&&!s.externalURL)attachCustomEditor(info,s,()=>choices.querySelector('[aria-pressed=true]')?.dataset.d||diffs(s)[0]);
 parent.insertBefore(info,chart);if(!diffs(s).length)chart.remove()
 const released=firstRelease(s),customRelease=date(s.releasedAt)||date(s.publishedAt)||diffs(s).map(d=>date(s[d+'PublishedAt'])).filter(Boolean).sort()[0]||''
 facts(info,[['BPM',s.bpm],['Game length',/^(?:null|undefined|-|0+(?::0+)*(?:\.0+)?)$/i.test(String(s.gameLength||'').trim())?'':s.gameLength],['Full length',s.fullLength],['Song ID',s.externalURL?(s.externalMeta?.matched?s.externalMeta.id:''):String(s.id).startsWith('tba-')?'':s.id],['Release',custom?(customRelease?new Date(customRelease+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):''):released.day+(released.day&&released.server&&released.server!=='jp'?' ('+released.server.toUpperCase()+')':'')]])
 if(s.intro)info.append(make('p','sb-prose',s.intro))
 data(info,[['Artist',s.displayCreatorArtist],['Composer',s.displayComposer],['Arranger',s.displayArranger],['Lyrics',s.displayLyricist],['Unit',s.characterGroupNames||s.unit],['Vocalists',s.hololive?s.characterNames:''],['Type',s.type],['Collaboration',s.musicCollaboration||s.musicCollaboration_jp],['Videos',[yes(s.has3dMv)&&'3D',yes(s.has2dMv)&&'2D',yes(s.hasOgMv||s.hasOgmv)&&'Original'].filter(Boolean).join(' · ')],['Exclusive to',s.exclusivity],['Japanese',s.title_jp],['Romaji',s.romanizedTitle],['English',s.title_en||s.translatedTitle],['Korean',s.title_kr],['Chinese',s.title_cn],['Taiwan',s.title_tc],['Indonesian',s.title_id],['Published',!s.hololive&&s.publishedAt],['Released',!s.hololive&&s.releasedAt]])
 const regions=['jp','en','tc','kr','cn'].map(k=>[k.toUpperCase(),s['game_'+k],date(s['apRelease_'+k])]).filter(r=>r.slice(1).some(Boolean))
 if(regions.length){const append=regions.some(r=>r[2]);table(info,append?['Region','Release','APPEND']:['Region','Release'],append?regions:regions.map(r=>r.slice(0,2)),'sb-region-table')}
 lyrics(parent,s)
 if(s.trivia){const list=make('ul','sb-prose');list.style.cssText='list-style:disc;padding-left:1.4em;margin:0';for(const entry of window.xxPatterns.triviaTree(s.trivia)){const li=make('li','',entry.text);li.style.marginBottom='0.5em';if(entry.children.length){const nested=make('ul');nested.style.cssText='list-style:circle;padding-left:1.4em';for(const child of entry.children)nested.append(make('li','',child.text));li.append(nested)}list.append(li)}block(parent,'Trivia').append(list)}

 parent.append(patterns);if(diffs(s).length)parent.append(strategies)
 const links=make('div','sb-actions');addLink(links,'Hololive',s.pageUrl);addLink(links,'Music video',s.mvUrl);addLink(links,'Sekai Viewer',s.sekaiViewerUrl);addLink(links,'Fandom',s.fandomUrl);parent.append(links)
}

const customEditorRoot='/api/admin/custom-editor/'
async function editorRequest(path,body){
 const response=await fetch(customEditorRoot+path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const value=await response.json().catch(()=>({}))
 if(!response.ok)throw Error(value.message||'Editor unavailable')
 return value
}
async function editorAdmin(){
 try{const response=await fetch('/api/auth/session',{cache:'no-store'});return response.ok&&(await response.json()).admin===true}catch{return false}
}
function editorDialog(title){
 const el=make('dialog','panel sb-editor-dialog'),head=make('div','sb-editor-heading'),close=btn('Close',()=>el.close())
 head.append(make('h3','',title),close);el.append(head);document.body.append(el);el.addEventListener('close',()=>el.remove());el.showModal();return el
}

async function editorJobs(){
 const dialog=editorDialog('Chart uploads'),status=make('p','','Loading…'),list=make('div','sb-editor-list')
 dialog.append(status,list)
 let timer
 const labels={draft:'Draft',queued:'Queued',sending:'Uploading to UnCh',registered:'Registering in Sheets','needs-sheet':'Sheet registration needed',complete:'Complete',failed:'Failed',uncertain:'Check UnCh before retrying'}
 async function refresh(){
  try{
   const data=await editorRequest('jobs');if(!dialog.isConnected)return
   status.textContent='Uploads are sent one at a time, with at least 60 seconds between file writes.'
   list.replaceChildren()
   for(const j of data.jobs||[]){
    const card=make('div','sb-editor-row'),heading=make('strong','',(j.metadata.title||j.songId||j.input||'Chart')+' · '+(labels[j.status]||j.status))
    card.append(heading)
    if(j.error)card.append(make('small','',j.error))
    if(j.chartId){const a=make('a','','Open on UnCh');a.href='https://untitledcharts.com/levels/UnCh-'+j.chartId;a.target='_blank';a.rel='noopener';card.append(a)}
    if(['draft','queued','needs-sheet'].includes(j.status)){
     const action=j.status==='needs-sheet'?'retry-sheet':'cancel-job'
     card.append(btn(action==='retry-sheet'?'Retry Sheets':'Cancel',async()=>{try{await editorRequest(action,{id:j.id});await refresh()}catch(e){status.textContent=e.message}}))
    }
    list.append(card)
   }
   if(!list.childElementCount)list.append(make('p','','No uploads yet.'))
  }catch(e){status.textContent=e.message}
 }
 dialog.addEventListener('close',()=>clearInterval(timer));await refresh();if(dialog.isConnected)timer=setInterval(refresh,10000)
}
async function editorChartMetadata(bytes,source='auto'){
 const converter=await import('/chart-converter/converter.mjs?v=metadata2')
 return converter.inspectChart(bytes,{source})
}
function editorAudioDuration(source){
 return new Promise((resolve,reject)=>{
  const audio=document.createElement('audio');let settled=false
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);audio.onloadedmetadata=audio.onerror=null;audio.removeAttribute('src');audio.load();error?reject(error):resolve(value)}
  const timer=setTimeout(()=>finish(Error('Audio duration could not be read.')),15000)
  audio.preload='metadata';audio.onloadedmetadata=()=>{const seconds=Math.round(audio.duration);if(!Number.isFinite(seconds)||seconds<=0){finish(Error('Invalid audio duration.'));return}finish(null,Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'))};audio.onerror=()=>finish(Error('Audio duration could not be read.'));audio.src=source
 })
}
const editorSongFields=[['title_jp','Japanese title'],['title_en','English title'],['romanizedTitle','Romaji title'],['translatedTitle','Translated title'],['creatorArtist_en','Artist metadata'],['composer_en','Composer'],['arranger_en','Arranger'],['lyricist_en','Lyricist'],['unit','Unit'],['fullLength','Full length'],['gameLength','Game length'],['type','Type'],['difficultyOverride','Difficulty override']]
const editorTextFields=[['intro','Introduction'],['trivia','Trivia'],['japaneseLyrics','Japanese lyrics'],['romajiLyrics','Romaji lyrics'],['englishLyrics','English lyrics'],['koreanLyrics','Korean lyrics'],['romanjaLyrics','Romanja lyrics'],['pinyinLyrics','Pinyin lyrics'],['chineseLyrics','Chinese lyrics']]
async function openUploadEditor(mode,context={}){
 const create=mode==='create',dialog=editorDialog(create?'New custom chart':'Replace chart files'),status=make('p','',''),form=make('form','sb-editor-form')
 dialog.append(status,form)
 function section(title){const el=make('section','sb-editor-section');el.append(make('h4','',title));form.append(el);return el}
 function input(parent,label,value='',type='text',options=[]){
  const wrap=make('label','sb-editor-field');wrap.append(make('span','',label))
  const el=make(options.length?'select':type==='textarea'?'textarea':'input')
  if(options.length){for(const [v,t] of options){const o=make('option','',t);o.value=v;el.append(o)}}else if(type!=='textarea')el.type=type
  if(type!=='file')el.value=String(value??'')
  wrap.append(el);parent.append(wrap);return el
 }
 const info=section('Chart information'),meta={},desc={},files={},sheetFields={}
 let songId;const original={}
 if(create){
  songId=input(info,'Song ID');songId.required=true
  editorRequest('new-id').then(x=>{if(!songId.value)songId.value=x.id}).catch(e=>status.textContent=e.message)
  meta.title=input(info,'Title');meta.artists=input(info,'Artist');meta.author=input(info,'Charter')
  meta.rating=input(info,'Level','','number');meta.rating.min='1';meta.rating.max='999'
  meta.difficulty=input(info,'Difficulty','master','text',['easy','normal','hard','expert','master','append','other'].map(x=>[x,x.toUpperCase()]))
  meta.status=input(info,'Visibility','UNLISTED','text',[['UNLISTED','Unlisted'],['PRIVATE','Private']])
  meta.description=input(info,'Additional description','','textarea')
  for(const key of ['title','artists','author','rating'])meta[key].required=true
 }else if(context.chart){
  const c=context.chart;for(const [k,l,v] of [['title','Title',c.title],['artists','Artist',c.artists],['author','Charter',c.charter],['rating','Level',c.rating],['difficulty','Difficulty',c.difficulty]]){meta[k]=input(info,l,v);original[k]=meta[k].value}
 }
 const details=section('Description metadata')
 for(const [k,l] of [['combo','Note count'],['bpm','BPM'],['length','Audio length (m:ss)'],['judgment','Judgment (e.g. Appropriate*)'],['elements','Elements']])desc[k]=input(details,l)
 if(!create)status.textContent='Only selected files and filled description fields will change.'
 if(create){
  const extra=make('details','sb-editor-section');extra.append(make('summary','','Additional song metadata'));form.append(extra)
  sheetFields.Ranked=input(extra,'Ranked eligibility','','checkbox');sheetFields.IsPlus=input(extra,'Plus','','checkbox')
  for(const [k,l] of editorSongFields)sheetFields[k]=input(extra,l)
  for(const [k,l] of editorTextFields)sheetFields[k]=input(extra,l,'','textarea')
 }
 const assets=section('Files')
 for(const [k,l,accept] of [['jacket','Cover art','.png,.jpg,.jpeg,.webp'],['chart','Chart data','.sus,.usc,.gz,.json,.mmws,.ccmmws,.unchmmws,.nsld'],['audio','Full audio','.mp3'],['preview','Preview audio','.mp3'],['background','Background','.png']]){
  const el=input(assets,l,'','file');el.accept=accept;el.required=create&&['jacket','chart','audio'].includes(k);files[k]=el
 }
 let audioPending=Promise.resolve(),chartPending=Promise.resolve(),audioGeneration=0,chartGeneration=0,autoLength='',autoCombo='',autoBpm=''
 files.audio.onchange=()=>{
  if(autoLength&&desc.length.value===autoLength)desc.length.value='';autoLength=''
  const file=files.audio.files[0],generation=++audioGeneration;if(!file){audioPending=Promise.resolve();return}
  const url=URL.createObjectURL(file),old=desc.length.value
  audioPending=editorAudioDuration(url).then(value=>{if(generation===audioGeneration&&desc.length.value===old){desc.length.value=value;autoLength=value}}).catch(()=>{if(generation===audioGeneration)status.textContent='Audio length could not be detected. Enter it manually.'}).finally(()=>URL.revokeObjectURL(url))
 }
 files.chart.onchange=()=>{
  if(autoCombo&&desc.combo.value===autoCombo)desc.combo.value='';if(autoBpm&&desc.bpm.value===autoBpm)desc.bpm.value='';autoCombo=autoBpm=''
  const file=files.chart.files[0],generation=++chartGeneration;if(!file||file.size>20971520){chartPending=Promise.resolve();return}
  const oldCombo=desc.combo.value,oldBpm=desc.bpm.value
  status.textContent='Analyzing chart…'
  chartPending=(async()=>{
   try{
    const metrics=await editorChartMetadata(await file.arrayBuffer());if(generation!==chartGeneration)return
    if(metrics.combo&&desc.combo.value===oldCombo){desc.combo.value=String(metrics.combo);autoCombo=desc.combo.value}
    if(metrics.bpm&&desc.bpm.value===oldBpm){desc.bpm.value=metrics.bpm;autoBpm=metrics.bpm}
    status.textContent=metrics.combo?'Chart analyzed.':'No reliable combo count. Enter it manually.'
   }catch{if(generation===chartGeneration)status.textContent='Chart metadata could not be detected. Enter note count and BPM manually.'}
  })()
 }
 const save=make('button','sb-primary',create?'Create chart':'Queue changes');save.type='submit';form.append(save)
 let draft
 form.onsubmit=async e=>{
  e.preventDefault()
  const selected=Object.entries(files).filter(([k,el])=>el.files.length).map(([k,el])=>[k,el.files[0]])
  if(!selected.length){status.textContent='Select at least one file.';return}
  const reset=!create&&selected.some(([k])=>k==='chart'||k==='audio')
  if(reset&&!confirm('Replacing chart data or full audio may reset the UnCh leaderboard and replays. Continue?'))return
  save.disabled=true
  try{
   if(draft){await editorRequest('cancel-job',{id:draft});draft=undefined}
   status.textContent='Analyzing selected files…';await Promise.all([audioPending,chartPending])
   if(selected.some(([kind,file])=>files[kind].files[0]!==file))throw Error('Files changed during analysis. Press save again.')
   if(selected.some(([k])=>k==='chart')&&!/^[1-9]\d*$/.test(desc.combo.value.trim()))throw Error('Enter the new chart note count.')
   if(selected.some(([k])=>k==='audio')&&!/^\d+:[0-5]\d(?:\.\d+)?$/.test(desc.length.value.trim()))throw Error('Enter the full audio length (m:ss).')
   status.textContent='Preparing upload…'
   const description=Object.fromEntries(Object.entries(desc).map(([k,el])=>[k,el.value.trim()]).filter(([k,v])=>v))
   const metadata=Object.fromEntries(Object.entries(meta).filter(([k,el])=>create||el.value!==original[k]).map(([k,el])=>[k,el.value]))
   const sheet=Object.fromEntries(Object.entries(sheetFields).flatMap(([k,el])=>el.type==='checkbox'?(el.checked?[[k,true]]:[]):el.value.trim()?[[k,el.value]]:[]))
   const data=await editorRequest('draft',{mode,row:context.row,input:context.input,remoteVersion:context.remoteVersion,songId:songId?.value,metadata,description,sheet});draft=data.id
   for(const [kind,file] of selected){
    status.textContent='Staging '+file.name+'…'
    const response=await fetch(customEditorRoot+'stage?'+new URLSearchParams({job:draft,kind,name:file.name,size:String(file.size)}),{method:'PUT',body:file})
    const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.message||'File staging failed.')
   }
   await editorRequest('submit-job',{id:draft,acceptReset:reset});draft=undefined;dialog.close();editorJobs()
  }catch(e){status.textContent=e.message;save.disabled=false}
 }
}

function closeAdminCatalog(){
 adminCatalogOpen=false;adminCatalogSongs=null
 if(adminViewState){({gallery,game,gameGrid,diff}=adminViewState);adminViewState=null}
 updateAdminControls()
}
function updateAdminControls(){
 const eye=$('AdminEye'),actions=$('AdminActions');if(!eye||!actions)return
 eye.hidden=!adminAllowed||kind!=='custom';eye.setAttribute('aria-pressed',String(adminCatalogOpen))
 eye.title=adminCatalogOpen?'Show ranked catalog only':'Show all custom charts';eye.setAttribute('aria-label',eye.title)
 eye.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>'+(adminCatalogOpen?'':'<path d="m3 3 18 18"/>')+'</svg>'
 actions.hidden=!adminCatalogOpen||kind!=='custom';$('ViewMode').hidden=false
 if(!actions.hidden&&!actions.childElementCount){
  const connect=btn('Connect UnCh',async()=>{try{location.href=(await editorRequest('connect',{})).url}catch(e){status.textContent=e.message}})
  const status=make('small','','');actions.append(btn('New chart',()=>openUploadEditor('create')),btn('Uploads',editorJobs),connect,status)
  editorRequest('status').then(auth=>{connect.textContent=auth.connected?'Reconnect UnCh':'Connect UnCh';status.textContent=auth.connected?'Connected':auth.configured?'Not connected':'OAuth not configured'}).catch(()=>{})
 }
}
async function toggleAdminCatalog(){
 if(!adminAllowed||kind!=='custom')return
 if(adminCatalogOpen){closeAdminCatalog();await browse('custom');return}
 adminViewState=null;adminCatalogOpen=true;adminCatalogSongs=null
 updateAdminControls();await browse('custom')
}
function adminDetailFields(s,d,data){
 const f=data.fields||{},remote=data.chart||{},desc=data.description||{}
 const values={displayTitle:remote.title||f.title,displayCreatorArtist:remote.artists||f.artist,displayComposer:f.composer_en,displayArranger:f.arranger_en,displayLyricist:f.lyricist_en,jacketUrl:remote.files?.jacket?.url||f.jacketUrl,audioLink:remote.files?.music?.url||f.audioLink,audioPreLink:remote.files?.preview?.url||f.audioPreLink,bpm:desc.bpm||f.bpm,gameLength:desc.length||f.gameLength||f.Length,fullLength:f.fullLength,unit:f.unit,type:f.type,publishedAt:f.publishedAt,releasedAt:f.releasedAt,romanizedTitle:f.romanizedTitle,title_jp:f.title_jp,title_en:f.title_en,translatedTitle:f.translatedTitle,intro:f.intro,trivia:f.trivia}
 for(const [k] of editorTextFields)if(k.endsWith('Lyrics'))values[k]=f[k]
 for(const [k,v] of Object.entries(values))if(v&&v!=='-'&&!String(v).startsWith('#'))s[k]=v
 for(const [k,v] of Object.entries({PlayLevel:remote.rating??f.playLevel,Charters:remote.charter||f.charter,Description:remote.description??f.description,TotalNoteCount:desc.combo||f.TotalNoteCount,Judgment_en:desc.judgment||f.Judgement_en,Elements_en:desc.elements||f.Elements_en,Privacy:f.privacy,RankedEligible:String(/^true$/i.test(f.Ranked)),PublishedAt:f.publishedAt}))if(v!==undefined&&v!=='-')s[d+k]=v
 return s
}
async function adminSongDetail(s,initial){
 const d=s._adminRows[initial]?initial:adminHighest(s,diffs(s)),row=s._adminRows[d]
 if(!row)return s
 const data=await editorRequest('row?row='+row)
 if(String(data.fields.id||'row-'+row)!==String(s[d+'SourceId']||s.id)||String(data.fields.input||'').replace(/\/+$/,'')!==String(s[d+'LevelLink']||'').replace(/\/+$/,''))throw Error('Chart row changed. Reload the admin catalog.')
 return adminDetailFields({...s},d,data)
}
async function openCustomEditor(info,s,selectedDifficulty){
 const d=selectedDifficulty();if(!d||!s[d+'LevelLink'])return
 if(info.classList.contains('sb-inline-editor'))return
 const heading=info.querySelector('.sb-info-heading'),edit=heading.querySelector('button'),normal=Array.from(info.children).filter(el=>el!==heading).map(el=>[el,el.hidden]),panel=make('div'),status=make('p','sb-editor-status','Loading chart…')
 const songContent=info.parentNode,priorOffset=scrollY,sections=Array.from(songContent.children).filter(el=>el!==info).map(el=>[el,el.hidden])
 songContent.classList.add('sb-editing-song');for(const [el] of sections)el.hidden=true
 info.classList.add('sb-inline-editor');for(const [el] of normal)el.hidden=true;panel.append(status);info.append(panel)
 info.scrollIntoView({block:'start',behavior:'instant'})
 const chartButtons=Array.from(info.parentNode.querySelectorAll('.sb-chart-picker button')).map(b=>[b,b.disabled]);for(const [b] of chartButtons)b.disabled=true
 let closed=false
 const restore=()=>{closed=true;panel.remove();info.classList.remove('sb-inline-editor');songContent.classList.remove('sb-editing-song');for(const [el,hidden] of sections)el.hidden=hidden;for(const [el,hidden] of normal)el.hidden=hidden;for(const [b,disabled] of chartButtons)b.disabled=disabled;edit.textContent='Edit';edit.disabled=false;edit.onclick=()=>openCustomEditor(info,s,selectedDifficulty);window.scrollTo({top:priorOffset,behavior:'instant'})}
 edit.textContent='Cancel';edit.onclick=restore
 try{
  const row=s._adminRows?.[d],query=row?'row='+row:new URLSearchParams({input:s[d+'LevelLink']||'',id:String(s[d+'SourceId']||s.id)})
  const data=await editorRequest('row?'+query)
  if(closed||!info.isConnected)return
  const f=data.fields,shared=data.sharedFields||f,sharedLocked=new Set(data.sharedLockedFields||[]),remote=data.chart,sourceRow=data.row
  if(String(f.input||'').replace(/\/+$/,'')!==String(s[d+'LevelLink']||'').replace(/\/+$/,''))throw Error('Chart changed. Reopen it before editing.')
  status.textContent=data.warning||(!remote?'Connect UnCh to edit remote metadata. Sheet-owned fields remain editable.':'')
  const form=make('form','sb-editor-form'),sheet={},metadata={},description={}
  function section(title){const el=make('section','sb-editor-section');el.append(make('h4','',title));form.append(el);return el}
  function field(parent,label,value,key,group,options={}){
   const wrap=make('label','sb-editor-field');wrap.append(make('span','',label))
   const input=make(options.long?'textarea':'input')
   if(options.check){input.type='checkbox';input.checked=/^(true|1)$/i.test(String(value))}
   else {if(!options.long)input.type='text';input.value=value==='-'?'':String(value??'')}
   input.disabled=!!options.disabled
   const old=options.check?input.checked:input.value
   if(group)group[key]={input,old,check:!!options.check}
   wrap.append(input);parent.append(wrap)
  }
  const main=section('This difficulty')
  field(main,'Chart ID',f.id,'id',sheet)
  field(main,'UnCh chart title',remote?.title??f.title,'title',metadata,{disabled:!remote})
  field(main,'UnCh artist',remote?.artists??f.artist,'artists',metadata,{disabled:!remote})
  field(main,'Charter',remote?.charter??f.charter,'author',metadata,{disabled:!remote})
  field(main,'Level',remote?.rating??f.playLevel,'rating',metadata,{disabled:!remote})
  field(main,'Difficulty',remote?.difficulty??f.difficulty,'difficulty',metadata,{disabled:!remote})
  field(main,'Ranked eligibility',f.Ranked,'Ranked',sheet,{check:true})
  field(main,'Plus',f.IsPlus,'IsPlus',sheet,{check:true})
  const details=section('Description metadata')
  for(const [key,label,col] of [['combo','Note count','TotalNoteCount'],['bpm','BPM','bpm'],['length','Audio length (m:ss)','Length'],['judgment','Judgment (e.g. Appropriate*)','Judgement_en'],['elements','Elements','Elements_en']])field(details,label,data.description[key]||f[col],key,description)
  if(remote?.files?.chart?.url||remote?.files?.music?.url){
   const detect=btn('Detect from current files',async()=>{
    detect.disabled=true;save.disabled=true;status.textContent='Analyzing current chart…'
    const initial=Object.fromEntries(['combo','bpm','length'].map(k=>[k,description[k].input.value]))
    const apply=(key,value)=>{if(value&&description[key].input.value===initial[key])description[key].input.value=String(value)}
    const readChart=async()=>{if(!remote.files.chart?.url)return;const url=new URL(remote.files.chart.url);if(url.protocol!=='https:')throw Error('Invalid chart URL.');const response=await fetch(url,{credentials:'omit'});if(!response.ok)throw Error('Chart not accessible.');const length=Number(response.headers.get('Content-Length'));if(length>20971520)throw Error('Chart too large.');const bytes=await response.arrayBuffer();if(bytes.byteLength>20971520)throw Error('Chart too large.');const result=await editorChartMetadata(bytes,'json.gz');apply('combo',result.combo);apply('bpm',result.bpm)}
    const readAudio=async()=>{if(!remote.files.music?.url)return;const url=new URL(remote.files.music.url);if(url.protocol!=='https:')throw Error('Invalid audio URL.');apply('length',await editorAudioDuration(url.href))}
    const results=await Promise.allSettled([readChart(),readAudio()])
    status.textContent=results.some(r=>r.status==='rejected')?'Some metadata could not be detected. Review the fields before saving.':'Metadata detected. Review and save.'
    detect.disabled=false;save.disabled=false
   });detect.type='button';details.append(detect)
  }
  const convert=make('input');convert.type='checkbox';convert.checked=!!remote;const convertLabel=make('label','sb-editor-check');convertLabel.append(convert,make('span','','Convert missing lines into the UnCh description template'));convert.disabled=!remote;details.append(convertLabel)
  const music=section('Song metadata · All difficulties')
  for(const [key,label] of editorSongFields){const local=key==='difficultyOverride'||key==='gameLength';field(local?main:music,label,local?f[key]:shared[key],key,sheet,{disabled:!local&&sharedLocked.has(key)})}
  const content=section('Lyrics and information · All difficulties')
  for(const [key,label] of editorTextFields)field(content,label,shared[key],key,sheet,{long:true,disabled:sharedLocked.has(key)})
  sheet.id.input.addEventListener('change',()=>{if(/^X/i.test(sheet.id.input.value)&&!/^X/i.test(sheet.id.old))sheet.Ranked.input.checked=false});
  const footer=make('div','sb-editor-footer'),save=make('button','sb-primary','Save changes');save.type='submit';footer.append(save);if(remote){const replace=btn('Replace files',()=>openUploadEditor('edit',{row:sourceRow,input:f.input,remoteVersion:remote.updated_at,chart:remote}));replace.type='button';footer.append(replace)}form.append(footer);panel.append(form)
  const changed=group=>Object.fromEntries(Object.entries(group).flatMap(([k,x])=>{if(x.input.disabled)return [];const v=x.check?x.input.checked:x.input.value;return v===x.old?[]:[[k,v]]}))
  form.onsubmit=async e=>{
   e.preventDefault();if(sheet.id.input.value!==sheet.id.old&&!confirm('Changing the song ID moves this difficulty to a different song group in XX!. Continue?'))return;save.disabled=true;edit.disabled=true;status.textContent='Saving…'
   try{
    const sheetChanges=changed(sheet),metaChanges=changed(metadata),descChanges={...Object.fromEntries(Object.entries(description).filter(([k,x])=>convert.checked&&!data.description[k]&&x.input.value.trim()).map(([k,x])=>[k,x.input.value])),...changed(description)}
    await editorRequest('save',{row:sourceRow,input:f.input,version:data.version,sharedVersion:data.sharedVersion,remoteVersion:remote?.updated_at,sheet:sheetChanges,metadata:metaChanges,description:descChanges,convert:convert.checked})
    if(closed||!info.isConnected)return
    adminCatalogSongs=null;delete pools.custom;delete pools.all
    const parent=info.parentNode,offset=priorOffset
    Object.assign(f,sheetChanges);for(const [key] of [...editorSongFields,...editorTextFields])if(key in sheetChanges&&key!=='difficultyOverride'&&key!=='gameLength')s[key]=sheetChanges[key];if(metaChanges.title!==undefined)s.displayTitle=metaChanges.title;if(metaChanges.artists!==undefined)s.displayCreatorArtist=metaChanges.artists
    const remoteFields=remote?{...remote,...metaChanges,...(metaChanges.author!==undefined?{charter:metaChanges.author}:{})}:{}
    adminDetailFields(s,d,{fields:f,chart:remoteFields,description:{...data.description,...descChanges}})
    if(sheetChanges.id){restore();leave(true);await browse('custom');window.xxMediaNotice?.('Saved. Chart group updated.');return}
    if(sheetChanges.IsPlus!==undefined)s[d+'IsPlus']=String(sheetChanges.IsPlus)
    restore();stop();parent.replaceChildren();renderSong(parent,s,s.row,d)
    const hero=$('Detail').querySelector('.sb-hero h2');if(hero)hero.textContent=(window.xxSongTitles?.pick(s)||s.displayTitle)
    window.scrollTo({top:offset,behavior:'instant'});window.xxMediaNotice?.('Saved. Catalog refresh required.')
   }catch(e){status.textContent=e.message;save.disabled=false;edit.disabled=false}
  }
 }catch(e){status.textContent=e.message}
}
function attachCustomEditor(info,s,d){
 editorAdmin().then(ok=>{
  if(!ok||!info.isConnected)return
  const title=info.querySelector('h3');if(!title||!s[d()+'LevelLink'])return
  const header=make('div','sb-info-heading'),edit=btn('Edit',()=>openCustomEditor(info,s,d),'sb-editor-edit')
  edit.type='button';edit.setAttribute('aria-label','Edit custom chart');title.before(header);header.append(title,edit)
 })
}
function updateCustomEditorButton(){
 editorAdmin().then(ok=>{
  adminAllowed=ok
  if(!ok&&adminCatalogOpen){closeAdminCatalog();if(openedId)leave(true);if(active)browse('custom')}
  const b=$('AdminEye');if(b)b.onclick=toggleAdminCatalog
  updateAdminControls()
 })
}
updateCustomEditorButton()
window.addEventListener('xx-page',e=>{if(e.detail==='songs')updateCustomEditorButton()})

let dataVersion=0,dataSuggestionRefresh=null
const dataSuggestionOnly={}
function bindSuggestionDifficultyHold(button,enabled,activate){
 let start=null,blocked=false;
 button.style.userSelect='none';button.style.webkitUserSelect='none';button.style.webkitTouchCallout='none';button.style.touchAction='pan-y';
 button.addEventListener('contextmenu',e=>e.preventDefault());
 button.addEventListener('pointerdown',e=>{if(e.button!==0)return;blocked=false;start={x:e.clientX,y:e.clientY,time:e.timeStamp,id:e.pointerId};button.setPointerCapture?.(e.pointerId)});
 button.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)start=null});
 button.addEventListener('pointercancel',()=>{start=null;blocked=false});
 button.addEventListener('pointerup',e=>{const held=start&&e.pointerId===start.id&&e.timeStamp-start.time>=550&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=10;start=null;if(!held)return;blocked=true;e.preventDefault();e.stopPropagation();if(enabled())activate()});
 button.addEventListener('click',e=>{if(blocked){blocked=false;e.preventDefault();e.stopImmediatePropagation()}},true);
}
const dataSelectedDifficulty={},dataCatalog={},dataModes=['ap','ms','ex','hr']
const dataElements=(s,d)=>String(s[d+'Elements_en']||'').split(/[,;|\n、]+/).map(x=>x.trim()).filter(x=>/[A-Za-z]/.test(x)&&!/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(x))
function openData(element){
 const source=kind==='all'?'official':kind
 document.querySelector('[data-page="community"]').click()
 songRoute('#community/'+source+'/filters/'+encodeURIComponent(element))
 renderData()
}
let dataPatternObserver=null
function patternPreviewImages(source,hit){
 const difficulty={ez:'easy',nm:'normal',hr:'hard',ex:'expert',ms:'master',ap:'append'}[hit.d]
 return source==='custom'?['/api/songs?kind=custom&row='+encodeURIComponent(hit.row)+'&id='+encodeURIComponent(hit.id)+'&chart='+hit.d+'&preview=1']:[...new Set([safe(hit.previewImage),...(/^\d+$/.test(hit.id)&&difficulty?['jp','en','tw','kr','cn'].map(r=>'https://sbugaisthemostsbuga.sbuga.com/pjsk_data/'+r+'/music/music_score/'+String(hit.id).padStart(4,'0')+'_01/'+difficulty+'.png'):[])].filter(Boolean))]
}
function patternPreviewPanel(source,hit){
 const wrap=make('div','sb-sheet sb-preview-box sb-lyric-chart'),previewImage=make('img'),loading=make('div','sb-sheet-loading','Loading chart…')
 const images=patternPreviewImages(source,hit);let index=0
 previewImage.alt='Full 2D chart · '+(window.xxSongTitles?.pick(hit)||hit.displayTitle);previewImage.loading='lazy';previewImage.hidden=true
 previewImage.onload=()=>{loading.remove();previewImage.hidden=false}
 previewImage.onerror=()=>{if(++index<images.length)previewImage.src=images[index];else{previewImage.remove();loading.textContent='Chart image unavailable';}}
 wrap.append(loading,previewImage);if(images.length)previewImage.src=images[0];else loading.textContent='Chart image unavailable';return wrap
}
function dataSources(source){return source==='all'?['official','custom']:[source]}
async function dataSongs(source,combined=false){
 if(!dataCatalog[source]||source==='custom'){
  const loaded=await get('/api/songs?v=5&kind='+source)
  if(!Array.isArray(loaded))throw Error('Invalid catalog')
  dataCatalog[source]=loaded
 }
 let rows=dataCatalog[source]
 return rows.filter(s=>combined||(source==='hololive'?s.hololive:!s.hololive))
}
function renderPatternBrowser(source,controls,results,token){
 const query=make('input'),difficulty=make('select'),lyrics=make('input'),label=make('label'),bar=make('div','sb-pattern-tools')
 query.type='search';query.placeholder='Search patterns or song titles';query.maxLength=160;query.setAttribute('aria-label','Pattern keyword or song title')
 select(difficulty,[['','All difficulties'],...['ap','ms','ex','hr','nm','ez'].map(d=>[d,names[d]])],'')
 lyrics.type='checkbox';label.className='sb-lyrics-search-option';label.append(lyrics,document.createTextNode('Lyrics'));label.title='Include lyrics in pattern search';lyrics.setAttribute('aria-label','Search lyrics too');bar.append(query,difficulty,label);controls.append(bar)
 let generation=0,timer,pages=[],loading=false,observer=null
 const stopWatching=()=>{observer?.disconnect();if(dataPatternObserver===observer)dataPatternObserver=null;observer=null}
 function watchNext(){
  if(token!==dataVersion)return
  const sentinel=make('div','sb-pattern-sentinel');sentinel.setAttribute('aria-hidden','true');results.append(sentinel)
  observer=new IntersectionObserver(entries=>{if(token!==dataVersion){stopWatching();return}if(!loading&&entries.some(e=>e.isIntersecting)){stopWatching();load(true)}},{rootMargin:'500px 0px'});dataPatternObserver=observer
  observer.observe(sentinel)
 }
 async function load(append=false){
  if(append&&loading)return
  const turn=++generation;loading=true;stopWatching()
  if(!append){
   pages=dataSources(source).map(kind=>({kind,offset:0,total:0,more:true}))
   results.textContent='Loading patterns…'
  }
  const searched=query.value.trim()
  try{
   const next=await Promise.all(pages.map(async page=>{
    if(!page.more)return {...page,hits:[]}
    const {kind,offset}=page
    const params=new URLSearchParams({kind,patterns:'1',query:searched,difficulty:difficulty.value,lyrics:lyrics.checked?'1':'0',offset:String(offset)})
    const data=await get('/api/songs?'+params)
    const end=offset+data.results.length
    let hits=data.results
    if(kind==='official'&&window.xxRegionFilter){
     const visible=new Set((await dataSongs(kind)).map(s=>String(s.id)))
     hits=hits.filter(hit=>visible.has(String(hit.id)))
    }
    return {kind,offset:end,total:data.total,more:end>offset&&end<data.total,hits}
   }))
   if(turn!==generation||token!==dataVersion)return
   pages=next
   if(!append)results.replaceChildren(make('h3','',pages.reduce((n,page)=>n+page.total,0)+' results'))
   results.querySelector('.sb-pattern-sentinel')?.remove()
   for(const {kind:source,hits} of pages)for(const hit of hits){
    const card=make('article','sb-block'),top=make('div','sb-pattern-result'),img=make('img'),copy=make('div'),jacketLink=make('a','sb-pattern-jacket-link')
    img.alt='';img.loading='lazy';window.xxSongCover.set(img,hit,source,unknown)
    jacketLink.href='#songs/'+source+'/'+encodeURIComponent(hit.id)+'?difficulty='+hit.d;jacketLink.setAttribute('aria-label','Open '+(window.xxSongTitles?.pick(hit)||hit.displayTitle)+' song information');jacketLink.append(img)
    jacketLink.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();history.pushState({},'',jacketLink.getAttribute('href'));window.dispatchEvent(new PopStateEvent('popstate'))}
    copy.append(make('strong','',(window.xxSongTitles?.pick(hit)||hit.displayTitle)),chip(make('span','sb-chip',names[hit.d]+' '+hit.level),hit.d))
    if(hit.lyricsMatch)copy.append(make('small','','Lyrics match'))
    const previewSlot=make('div','sb-pattern-preview-slot');previewSlot.hidden=true
    const previewButton=btn('2D preview',()=>{const show=previewSlot.hidden;previewSlot.hidden=!show;previewButton.textContent=show?'Hide 2D':'2D preview';previewButton.setAttribute('aria-expanded',String(show));if(show&&!previewSlot.childElementCount)previewSlot.append(patternPreviewPanel(source,hit))})
    previewButton.setAttribute('aria-expanded','false');top.append(jacketLink,copy,previewButton);card.append(top)
    if(hit.lyricsMatch){
     const locations=make('div','sb-lyric-matches')
     for(const match of hit.lyricLocations||[]){
      const language=String(match.language||'Original'),line=make('div','sb-lyric-match-line')
      line.append(make('small','',language.charAt(0).toUpperCase()+language.slice(1)+' · Line '+match.line),document.createTextNode(' … '))
      for(let i=0;i<Math.max(1,Math.min(20,Number(match.occurrences)||1));i++){if(i)line.append(document.createTextNode(' … '));line.append(make('mark','sb-lyric-highlight',searched))}
      line.append(document.createTextNode(' …'));locations.append(line)
     }
     if(locations.childElementCount)card.append(locations)
    }else{
     const content=make('section','sb-patterns');renderPatterns(content,{[hit.d+'PlayLevel']:hit.level},hit.d,{notes:hit.notes,entries:hit.entries});content.querySelector('.sb-pattern-heading')?.remove();card.append(content)
    }
    card.append(previewSlot);results.append(card)
   }
   loading=false
   if(pages.some(page=>page.more))watchNext()
  }catch{if(turn===generation&&token===dataVersion){loading=false;results.querySelector('.sb-pattern-sentinel')?.remove();if(!append)results.replaceChildren();const retry=make('div','sb-pattern-retry');message(retry,'Could not load patterns.',()=>{retry.remove();load(append)});results.append(retry)}}
 }
 query.oninput=()=>{clearTimeout(timer);generation++;stopWatching();timer=setTimeout(()=>load(),300)}
 difficulty.onchange=lyrics.onchange=()=>{clearTimeout(timer);load()};load()
}
${strategyScript}
${chartMetadataScript}
const dataFilterMemory=new Map();let dataRenderedHash='',dataRenderedReady=false;
async function renderData(){
 if(dataRenderedReady&&dataRenderedHash===location.hash&&document.getElementById(location.hash.startsWith('#metadata')?'metadataPage':'communityPage')?.childElementCount)return;
 dataRenderedHash=location.hash;dataRenderedReady=false;
 dataPatternObserver?.disconnect();dataPatternObserver=null
 dataSuggestionRefresh=null;const metadata=location.hash.split('/')[0]==='#metadata';const root=document.getElementById(metadata?'metadataPage':'communityPage'),token=++dataVersion
 if(!root)return
 const parts=location.hash.split('/'),source=['all','custom','hololive','official'].includes(parts[1])?parts[1]:metadata?'all':'official',tab=metadata?'metadata':['patterns','strategy','metadata'].includes(parts[2])?parts[2]:'rankings',filterOpen=parts[2]==='filters'
 let selected='';try{selected=decodeURIComponent(parts.slice(3).join('/'))}catch{}
 const navigate=(s,t)=>{songRoute((metadata?'#metadata/':'#community/')+s+'/'+t);renderData()}
 const filterKey=location.hash,saved=dataFilterMemory.get(filterKey)||{};
 const heading=make('div','page-heading');heading.append(make('h1','',metadata?'Metadata':'Community'));root.replaceChildren(heading)
 const switcher=make('div','sb-data-source'),tabs=make('div','rank-tabs')
 if(tab==='rankings'){const toggle=btn('',()=>navigate(source,filterOpen?'rankings':'filters'),'sb-data-filter-toggle'+(filterOpen?' active':''));toggle.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg>';toggle.setAttribute('aria-label','Filters');toggle.setAttribute('aria-expanded',String(filterOpen));if(filterOpen)toggle.setAttribute('aria-controls','sbDataFilterFields');switcher.append(toggle)}
 if(tab==='rankings')await refreshTierSuggestions();if(token!==dataVersion)return;
 for(const [key,title] of [['all','All'],['official','Project Sekai'],['custom','Custom'],['hololive','Hololive']]){const b=btn(title,()=>navigate(key,filterOpen?'filters':tab),'rank-tab'+(source===key?' active':''));b.setAttribute('aria-pressed',String(source===key));b.disabled=tab==='strategy'&&key==='hololive';if(tab==='rankings')watchTierDot(b,()=>tierSuggestions.some(v=>key==='all'||v.kind===key));switcher.append(b)}
 for(const [key,title] of [['rankings','Tiers'],['patterns','Patterns'],['strategy','Strategy']])tabs.append(btn(title,()=>navigate(source,key),'rank-tab'+(tab===key?' active':'')))
 const controls=make('div','sb-block'),results=make('div','sb-block')
 root.append(switcher);if(!metadata)root.append(tabs);root.append(controls,results);results.textContent='Loading charts…'
 if(tab==='metadata'){await showMetadata(source,controls,results,token);if(token===dataVersion)dataRenderedReady=true;return}
 if(tab==='strategy'){if(source==='hololive'){navigate('official','strategy');return}return strategyBrowser(controls,results,token,selected,source)}
 if(tab==='patterns'&&source==='hololive'){results.textContent='No Hololive patterns yet.';return}
 if(tab==='patterns'){renderPatternBrowser(source,controls,results,token);return}
 try{
  const catalogs=await Promise.all(dataSources(source).map(async kind=>({kind,songs:await dataSongs(kind,source==='all')})))
  if(token!==dataVersion)return
  const charts=catalogs.flatMap(({kind,songs})=>songs.flatMap(s=>diffs(s).filter(d=>dataModes.includes(d)).map(d=>({
   kind:s.hololive?'hololive':kind,s,d,n:Number(s[d+'PlayLevel'])+(yes(s[d+'IsPlus'])?.5:0),tier:s[d+'Judgment_en']||s[d+'Judgment']||'',elements:dataElements(s,d)
  }))))
  let mode=dataSelectedDifficulty[source];if(mode!==''&&!charts.some(x=>x.d===mode))mode=dataModes.find(d=>charts.some(x=>x.d===d))||'';dataSelectedDifficulty[source]=mode
  let suggestionOnly=Object.hasOwn(dataSuggestionOnly,source)&&dataSuggestionOnly[source]===mode;
  const hasSuggestion=x=>tierSuggestions.some(v=>v.kind===x.kind&&String(v.id)===String(x.s.id)&&v.d===x.d);
  const hasDifficultySuggestion=d=>charts.some(x=>(!d||x.d===d)&&hasSuggestion(x));
  if(suggestionOnly&&!hasDifficultySuggestion(mode)){suggestionOnly=false;delete dataSuggestionOnly[source]}
  const picker=make('div','sb-diffs'),minLevel=make('input'),maxLevel=make('input'),element=make('select'),tier=make('select')
  controls.append(picker)
  function choices(){
   const subset=charts.filter(x=>!mode||x.d===mode)
   const elements=[...new Set(subset.flatMap(x=>x.elements))].sort((a,b)=>a.localeCompare(b))
   select(element,[['','All elements'],...elements.map(x=>[x,x])],element.value||selected)
   select(tier,[['','All judgements'],...judgementOptions(),['none','None']],tier.value);for(const option of tier.options)option.disabled=!!option.value&&!subset.some(x=>(judgementKey(x.tier)||'none')===option.value);if(tier.selectedOptions[0]?.disabled)tier.value=''
  }
  function drawPicker(){
   picker.replaceChildren()
   for(const d of ['',...dataModes]){
    const selectDifficulty=only=>{mode=d;dataSelectedDifficulty[source]=d;suggestionOnly=only;if(only)dataSuggestionOnly[source]=d;else delete dataSuggestionOnly[source];selected='';drawPicker();choices();paint()};
    const b=btn(names[d]||'ALL',()=>selectDifficulty(suggestionOnly&&mode===d));
    if(d)chip(b,d);b.disabled=!!d&&!charts.some(x=>x.d===d);b.setAttribute('aria-pressed',String(mode===d));
    const active=suggestionOnly&&mode===d;b.setAttribute('data-suggestions-only',String(active));b.setAttribute('aria-label',(names[d]||'ALL')+(active?', suggestions only':''));b.title=active?'Long press to show all charts':'Long press to show charts with suggestions';
    watchTierDot(b,()=>hasDifficultySuggestion(d));bindSuggestionDifficultyHold(b,()=>hasDifficultySuggestion(d)||(suggestionOnly&&mode===d),()=>selectDifficulty(!(suggestionOnly&&mode===d)));picker.append(b)
   }
  }
  const search=make('input')
  if(filterOpen){
   search.type='search';search.placeholder='Search songs or artists';search.setAttribute('aria-label',search.placeholder)
   search.oninput=paint;controls.append(search)
   for(const {songs} of catalogs)for(const s of songs)s.searchIndex??=window.xxSongSearch.index(s,[artist(s)])
  }
  if(filterOpen){const fields=make('div','sb-data-filter-fields');fields.id='sbDataFilterFields';const range=make('div','sb-data-level-range');for(const [input,label] of [[minLevel,'Min lvl'],[maxLevel,'Max lvl']]){input.type='text';input.placeholder=label;input.maxLength=4;input.autocomplete='off';input.setAttribute('aria-label',label);range.append(input)}fields.append(range,tier,element);controls.append(fields)}
  const parseLevel=value=>{const match=/^([0-9]+)([+])?$/.exec(value.trim());return match?Number(match[1])+(match[2]?0.5:0):null}
  const isHolo=x=>x.kind==='hololive'||!!x.s.hololive;
  const holoRating=x=>Math.round(x.n*(1.04+((x.n-23)/22)**2)*10)/10;
  const appendRating=x=>x.n*Math.pow(1+((39-x.n)/13)**2,1/13.06);
  const sortLevel=x=>source==='all'?(isHolo(x)?holoRating(x):x.d==='ap'?appendRating(x):x.n):x.n;
  function paint(){
   dataFilterMemory.set(filterKey,{search:search.value,min:minLevel.value,max:maxLevel.value,tier:tier.value,element:element.value});
   tintJudgement(tier)
   const min=parseLevel(minLevel.value),max=parseLevel(maxLevel.value)
   const list=charts.filter(x=>(!suggestionOnly||hasSuggestion(x))&&(!search.value||Number.isFinite(window.xxSongSearch.score(x.s.searchIndex,search.value)))&&(!mode||x.d===mode)&&(!filterOpen||((min===null||x.n>=min)&&(max===null||x.n<=max)&&(!tier.value||(judgementKey(x.tier)||'none')===tier.value)&&(!element.value||x.elements.includes(element.value))))).sort((a,b)=>sortLevel(b)-sortLevel(a)||Number(isHolo(b))-Number(isHolo(a))||b.n-a.n||dataModes.indexOf(a.d)-dataModes.indexOf(b.d)||judgementResultRank(a.tier)-judgementResultRank(b.tier)||String((window.xxSongTitles?.pick(a.s)||a.s.displayTitle)||'').localeCompare(String((window.xxSongTitles?.pick(b.s)||b.s.displayTitle)||'')))
   results.replaceChildren(make('h3','',list.length+' charts'))
   let grid=null,group=''
   for(const x of list){
     const key=(isHolo(x)?'hololive:':'')+x.d+':'+x.n
     if(key!==group){group=key;const heading=chip(make('h3','sb-data-heading',level(x.s,x.d)),x.d);const rating=isHolo(x)?holoRating(x):x.d==='ap'?appendRating(x):0;if(rating>0){const converted=make('span','',rating.toFixed(isHolo(x)?1:2));converted.style.cssText='font-size:0.40em;color:#8795a1;margin-left:3px;font-weight:600;line-height:1;display:inline-block;white-space:nowrap;vertical-align:baseline';heading.style.setProperty('display','block','important');heading.style.setProperty('white-space','nowrap','important');converted.style.setProperty('display','inline','important');converted.style.setProperty('vertical-align','baseline','important');converted.style.setProperty('position','static','important');converted.style.setProperty('transform','none','important');converted.style.userSelect='none';converted.style.webkitUserSelect='none';converted.style.webkitTouchCallout='none';converted.style.cursor='help';converted.setAttribute('role','button');converted.tabIndex=0;let formulaTimer,formulaStart;const showFormula=()=>{document.querySelector('.sb-rating-formula')?.remove();const pop=make('div','sb-rating-formula');pop.style.cssText='position:fixed;z-index:99999;max-width:calc(100vw - 24px);padding:12px 16px;border-radius:12px;background:var(--card,#fff);color:var(--text,#222);box-shadow:0 4px 24px #0005;font-size:13px;line-height:1.6;user-select:none';const formula=isHolo(x)?'x × (1.04 + ((x − 23) / 22)²)':'x × (1 + ((39 − x) / 13)²)^(1 / 13.06)';pop.append(make('strong','',isHolo(x)?'Hololive conversion':'APPEND conversion'),make('div','',formula),make('div','','x = '+x.n+' → '+rating.toFixed(isHolo(x)?1:2)));document.body.append(pop);const rect=converted.getBoundingClientRect();pop.style.left=Math.max(12,Math.min(rect.left,innerWidth-pop.offsetWidth-12))+'px';pop.style.top=Math.max(12,Math.min(rect.bottom+8,innerHeight-pop.offsetHeight-12))+'px';document.addEventListener('pointerdown',()=>pop.remove(),{once:true,capture:true})};converted.addEventListener('contextmenu',e=>e.preventDefault());converted.addEventListener('pointerdown',e=>{formulaStart=[e.clientX,e.clientY];formulaTimer=setTimeout(showFormula,450)});converted.addEventListener('pointermove',e=>{if(formulaStart&&Math.hypot(e.clientX-formulaStart[0],e.clientY-formulaStart[1])>10)clearTimeout(formulaTimer)});for(const event of ['pointerup','pointercancel','pointerleave'])converted.addEventListener(event,()=>clearTimeout(formulaTimer));converted.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showFormula()}});heading.append(converted)}watchTierDot(heading,()=>list.some(y=>((isHolo(y)?'hololive:':'')+y.d+':'+y.n)===key&&tierSuggestions.some(v=>v.kind===y.kind&&String(v.id)===String(y.s.id)&&v.d===y.d)));grid=make('div','sb-data-grid');heading.style.setProperty('margin','16px 0','important');heading.style.setProperty('padding','0','important');heading.style.setProperty('line-height','1','important');heading.style.setProperty('min-height','0','important');heading.style.setProperty('font-size','42px','important');results.append(heading,grid)}
     const row=btn('',()=>{history.pushState({},'','#songs/'+x.kind+'/'+encodeURIComponent(x.s.id)+'?difficulty='+x.d);window.dispatchEvent(new PopStateEvent('popstate'))},'sb-data-card')
     const cover=make('img');cover.loading='lazy';cover.alt='';window.xxSongCover.set(cover,x.s,x.kind,unknown)
     const copy=make('span','sb-data-copy'),individual=!x.s[x.d+'JudgmentOverride']&&x.elements.some(e=>/individual differences?/i.test(e)),judgement=judgementKey(x.tier)
     const unrated=!judgement||judgement==='none'||judgement==='-'
     const tint=unrated?null:judgementPalette[judgement];if(tint){row.style.setProperty('--tier-bg',tint[0]);row.style.setProperty('--tier-ink',tint[1])}
     if(!unrated){const meta=judgementMeta(x.tier,individual),label=make('small','',meta.label);if(meta.fallback){label.className='sb-xx-judgement';label.style.fontStyle='italic';label.style.fontSynthesis='style';}copy.append(label)}
     row.title=(window.xxSongTitles?.pick(x.s)||x.s.displayTitle);row.setAttribute('aria-label',(window.xxSongTitles?.pick(x.s)||x.s.displayTitle)+' '+level(x.s,x.d));row.append(cover,copy);bindTierHold(row,x.s,x.d,x.tier,true,x.kind);row.addEventListener('xx-tier-updated',e=>{x.tier=e.detail;paint()});watchTierDot(row,()=>tierSuggestions.some(v=>v.kind===x.kind&&String(v.id)===String(x.s.id)&&v.d===x.d));grid.append(row)
    }
   judgementFootnotes(results,list.map(x=>judgementMeta(x.tier,!x.s[x.d+'JudgmentOverride']&&x.elements.some(e=>/individual differences?/i.test(e)))))
  }
  drawPicker();choices();search.value=saved.search||'';minLevel.value=saved.min||'';maxLevel.value=saved.max||'';if(saved.tier!==undefined)tier.value=saved.tier;if(saved.element!==undefined)element.value=saved.element;minLevel.oninput=maxLevel.oninput=tier.onchange=element.onchange=paint;paint();dataRenderedReady=true;
  dataSuggestionRefresh=()=>{if(token!==dataVersion||!suggestionOnly)return;if(!hasDifficultySuggestion(mode)){suggestionOnly=false;delete dataSuggestionOnly[source];drawPicker()}paint()};
 }catch(error){if(token===dataVersion)results.textContent='Could not load chart data.'}
}
${previewScript}
const sourceMenu=$('SonolusSource');sourceMenu.value=sonolusSource()==='sekai'?'sekai':'sbuga';sourceMenu.onchange=()=>{try{localStorage.setItem('xx.sonolus.source',sourceMenu.value)}catch{}}
window.xxStopSongMedia=(immediate=false)=>{stopSongPreview(immediate);pauseWatchPlayers();for(const audio of $('Detail').querySelectorAll('audio,video'))audio.pause()};function suspendSongPreviews(){if(gamePlayingAudio)gamePlayingAudio.loop=false;stopGameAudio();window.xxStopSongMedia(true)}function resumeGamePreview(){if(!document.hidden&&active&&game&&gameSong&&!gameClosed&&!openedId&&!$('Browse').classList.contains('hidden'))playGameAudio()}document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendSongPreviews();else resumeGamePreview()});window.addEventListener('pagehide',suspendSongPreviews);window.addEventListener('pageshow',resumeGamePreview);
window.addEventListener('xx-catalog-preferences',()=>{delete pools.official;delete dataCatalog.official;delete pools.all;if(active&&(kind==='official'||kind==='all')&&!openedId)browse(kind);});
window.addEventListener('xx-page',e=>{
 if(e.detail==='community'||e.detail==='metadata')renderData();else{++dataVersion;dataPatternObserver?.disconnect();dataPatternObserver=null}
 active=e.detail==='songs';syncGamePhone()
 if(active){
  const link=location.hash.split('/'),next=['all','official','custom','hololive'].includes(link[1])?link[1]:'official'
  let id='';try{id=decodeURIComponent(link.slice(2).join('/').split('?')[0])}catch{}
  if(next==='custom'&&/^X/i.test(id)&&adminCatalogOpen)closeAdminCatalog()
  if(next==='official'&&/^m\d{4,}$/.test(id)){history.replaceState(history.state,'',location.hash.replace('#songs/official/','#songs/hololive/'));changeSongKind('hololive');return}
  if(detailFromAll&&next==='all'&&!id){detailFromAll=false;kind='all';leave(true);return}
  if(next!==kind){detailFromAll=false;if(openedId||!$('Detail').classList.contains('hidden'))leave(true);changeSongKind(next);return}
  if(!id&&(openedId||!$('Detail').classList.contains('hidden'))){leave(true);return}
  if(!currentCatalog(next)||(next==='custom'&&id&&/^X/i.test(id)&&!currentCatalog(next).some(s=>songRouteId(s)===id))){browse(next);return}
   if(!id&&game&&gameSong&&!gameClosed)queueMicrotask(()=>playGameAudio());
  if(id&&id!==openedId){const song=currentCatalog(next).find(s=>songRouteId(s)===id);if(song)openSong(song,new URLSearchParams(location.hash.split('?')[1]||'').get('difficulty'),undefined,true)}
 }
 else {if(gamePlayingAudio||gameAudioPending)fadeGameView();gameHeard.clear();stopSongPreview();pauseWatchPlayers();for(const audio of $('Detail').querySelectorAll('audio,video'))audio.pause()}
})
document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'&&!document.fullscreenElement&&!document.querySelector('dialog[open]')&&!$('Detail').classList.contains('hidden'))leave()})
})()
`
