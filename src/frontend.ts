import {songTitlesScript} from './song-titles.ts'
import {holoArtCards as hololiveProfileCards} from './profile-game-art.ts'
import {mediaUIScript} from './media-ui.ts'
import {musicImageScript} from './live-program-output.ts'
import {progressScript,progressStyle} from './profile-progress.ts'
import {shellScript} from './site-shell.ts'
import { scpBatchScript } from './scp-batches.ts'
import { favoritePlayerScript } from './favorite-player.ts'
import { songCoverScript } from './song-cover.ts'
import { songPatternBrowserScript } from './song-patterns.ts'
import { songSearchScript } from './song-search.ts'
import { songPage, songSettings, songStyle, songScript } from './songs-ui.ts'
import {
    SERVER_DESCRIPTION,
    SERVER_TITLE,
} from './config.ts'

export type SiteConfig = {
    title: string
    description: string
    tagline: string
    discordUrl: string
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
    title: SERVER_TITLE,
    description: SERVER_DESCRIPTION,
    tagline: "AXX!A's server",
    discordUrl: 'https://discord.gg/9zgRFWaeU',
}

export function normalizeSiteConfig(value: unknown): SiteConfig {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}

    const read = (key: string, fallback: string, maxLength: number) =>
        String(raw[key] ?? fallback).trim().slice(0, maxLength)

    let discordUrl = read('discordUrl', DEFAULT_SITE_CONFIG.discordUrl, 300)

    try {
        const parsed = new URL(discordUrl)
        if (parsed.protocol !== 'https:') discordUrl = DEFAULT_SITE_CONFIG.discordUrl
        else if (parsed.hostname.toLowerCase() === 'discord.gg' && parsed.pathname.replace(/^\/+|\/+$/g, '') === ['xxsr', 'G9G6f'].join('')) discordUrl = DEFAULT_SITE_CONFIG.discordUrl
    } catch {
        discordUrl = DEFAULT_SITE_CONFIG.discordUrl
    }

    return {
        title: read('title', DEFAULT_SITE_CONFIG.title, 60) || DEFAULT_SITE_CONFIG.title,
        description: read('description', DEFAULT_SITE_CONFIG.description, 500),
        tagline: read('tagline', DEFAULT_SITE_CONFIG.tagline, 100),
        discordUrl,
    }
}

function escapeHtml(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[char]!)
}

export function renderSitePage(args: {
    base: string
    config: SiteConfig
    hasSocialCard: boolean
    hasIcon: boolean
    embed?: {title:string;description:string;image:string;path:string}
}): string {
    const base = args.base.replace(/\/+$/, '')
    const config = normalizeSiteConfig(args.config)
    const iconUrl = `${base}/site/icon.png`
    const bannerUrl = `${base}/sonolus/server/banner`
    const sonolusHost = base.replace(/^https?:\/\//, '')
    const sonolusUrl = `https://open.sonolus.com/${sonolusHost}/`
    const embedTitle = args.embed?.title || "AXX!A's Server"
    const embedDescription = args.embed?.description ?? 'XX!'
    const embedImage = args.embed?.image || iconUrl
    const embedUrl = base+(args.embed?.path||'/')

    const favicon = args.hasIcon
        ? `<link rel="icon" type="image/png" href="${escapeHtml(iconUrl)}">`
        : ''

    return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(args.embed?.title||'XX!')}</title>
<script>if(/^\\/songs\\/(official|custom|hololive)\\/[^/]+$/.test(location.pathname)){history.replaceState(null,' ',location.pathname+location.search+'#'+location.pathname.slice(1)+location.search)}</script>
<meta name="application-name" content="XX!">
<meta name="apple-mobile-web-app-title" content="XX!">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#a34e79"><script>try{var t=localStorage.getItem('xx_theme_user')||localStorage.getItem('xx_theme')||'system',c=localStorage.getItem('xx_color_user')||localStorage.getItem('xx_color')||'default',m=new Date().getMonth();document.documentElement.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t;document.documentElement.dataset.season=c==='seasonal'?(m<2||m===11?'WINTER':m<5?'SPRING':m<8?'SUMMER':'FALL'):c==='default'?'':c;}catch(e){}</script>
<link rel="canonical" href="${escapeHtml(embedUrl)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${escapeHtml(embedUrl)}">
<meta property="og:title" content="${escapeHtml(embedTitle)}">
<meta property="og:description" content="${escapeHtml(embedDescription)}">
<meta property="og:image" content="${escapeHtml(embedImage)}">
<meta property="og:image:secure_url" content="${escapeHtml(embedImage)}">
<meta property="og:image:alt" content="${escapeHtml(embedTitle)}">
<meta name="twitter:card" content="${args.embed?.path.startsWith('/replay/')?'summary':'summary_large_image'}">
<meta name="twitter:title" content="${escapeHtml(embedTitle)}">
<meta name="twitter:description" content="${escapeHtml(embedDescription)}">
<meta name="twitter:image" content="${escapeHtml(embedImage)}">
${favicon}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,700&family=Space+Grotesk:wght@400;500;600;700&family=Red+Hat+Display:wght@400;500;600;700;800;900&family=Roboto+Condensed:wght@400;500;600;700;800;900&family=Archivo+Black&display=swap"rel="stylesheet">
<style>
:root{
color-scheme:light;
--bg:#f7e8f0;--surface:#fff9fc;--surface2:#f0d9e6;--surface3:#e7c4d7;
--ink:#55233f;--muted:#9a6f86;--line:#e3bfd2;
--accent:#a34e79;--accent-soft:#f6dce9;--accent-light:#d69ab9;
--pink:#a34e79;--discord:#5865f2;--sonolus:#343943;
--success:#238b5b;--danger:#c94c58;
--display:'Space Grotesk',sans-serif;--body:'DM Sans',sans-serif;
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
html{scroll-behavior:smooth;scroll-padding-top:85px}
body{margin:0;min-height:100vh;background:var(--bg);padding-bottom:86px}
button,input,textarea,select{font:inherit}
button,a{-webkit-tap-highlight-color:transparent}
a{color:inherit;text-decoration:none}
button{color:inherit}
.shell{width:min(1120px,calc(100% - 44px));margin:0 auto}
.hidden{display:none!important}
.topbar{
position:sticky;top:0;z-index:1000;height:68px;padding:0 24px;
background:var(--accent);border-bottom:1px solid var(--accent);color:white;overflow:hidden
}
.topbar:after{
content:attr(data-user-watermark);position:absolute;left:0;right:0;top:0;bottom:0;
display:flex;align-items:center;font-family:var(--display);
font-size:66px;line-height:1;font-weight:800;letter-spacing:-0.01em;
color:#ffffff22;white-space:nowrap;pointer-events:none;overflow:hidden
}
.topbar-inner{
position:relative;z-index:1;width:100%;max-width:none;height:100%;
display:flex;align-items:center;justify-content:space-between;gap:18px;margin:auto
}
.brand{display:flex;align-items:center;gap:10px;min-width:0;font-family:var(--display);font-size:24px;font-weight:800;white-space:nowrap;line-height:1}
.brand-icon{width:48px;height:48px;flex:0 0 48px;object-fit:contain;border-radius:10px;background:#ffffff20}
.header-actions{display:flex;align-items:center;gap:8px}
.header-link,.header-login{
min-height:36px;display:inline-flex;align-items:center;justify-content:center;
padding:0 12px;border:0;border-radius:5px;font-size:11px;font-weight:800;cursor:pointer
}
.header-link.discord{background:#5865f2;color:white}
.header-link.sonolus{background:#343943;color:white}
.header-login{background:#ffffff24;color:white}
.header-link.brand-link-icon,.button.brand-link-icon{width:40px;height:40px;min-width:40px;min-height:40px;padding:0;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;border-radius:13px;flex:0 0 40px}
.brand-link-icon img{display:block;width:25px;height:25px;object-fit:contain}
.brand-link-icon.sonolus img{width:100%;height:100%;object-fit:cover}
.join-actions .brand-link-icon{width:46px;height:46px;min-width:46px;min-height:46px;flex-basis:46px;border-radius:14px}
.join-actions .brand-link-icon.discord img{width:29px;height:29px}
.xx-studio-page .hero{display:none!important}.hero{width:100%;margin:0;overflow:hidden;border-bottom:1px solid var(--line);background:var(--surface2)}
.hero-banner{width:100%;aspect-ratio:16/5;max-height:320px;overflow:hidden;background:var(--surface2)}
.hero-banner img{display:block;width:100%;height:100%;object-fit:cover;object-position:42% center}
main{min-height:65vh}
.page{padding:27px 0 55px}
.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:21px}
.page-heading h1{margin:0;font-family:var(--display);font-size:26px;font-weight:700}
.page-heading p{margin:5px 0 0;color:var(--muted);font-size:12px}
.ranked-header-row{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%}
.theme-select{width:100%}.season-sync{display:inline-flex;align-items:center;gap:7px;min-height:30px;margin:0;padding:0 9px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--muted);font-size:10px;font-weight:700;white-space:nowrap;cursor:pointer;transition:background .15s,border-color .15s,color .15s}.season-sync input{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;clip-path:inset(50%)}.season-sync span{display:inline-flex;align-items:center;gap:6px}.season-sync span:before{content:"";position:relative;display:block;width:25px;height:15px;flex:0 0 25px;border-radius:99px;background:var(--surface3);transition:background .15s}.season-sync span:after{content:"";position:absolute;width:9px;height:9px;margin-left:3px;border-radius:50%;background:var(--muted);transition:transform .15s,background .15s}.season-sync:has(input:checked){border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}.season-sync:has(input:checked) span:before{background:var(--accent)}.season-sync:has(input:checked) span:after{transform:translateX(10px);background:#fff}.season-sync:focus-within{outline:2px solid var(--accent);outline-offset:2px}.season-sync:hover{border-color:var(--accent)}.theme-select-row{display:flex;align-items:center;gap:8px}.theme-select-row .theme-select{flex:1;min-width:0}.season-inline-select{
appearance:none;-webkit-appearance:none;
min-height:34px;padding:0 28px 0 11px;border:1px solid var(--line);border-radius:6px;
background:var(--surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23737b89' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") no-repeat right 9px center;
color:var(--ink);font-family:var(--body);font-size:12px;font-weight:600;cursor:pointer;margin-left:auto;flex-shrink:0
}
.season-inline-select:hover:not(:disabled){border-color:var(--accent)}
.season-inline-select:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.season-inline-select:disabled{opacity:.7;cursor:default}
.panel{padding:20px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.panel+.panel{margin-top:14px}
.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:16px}
.panel-heading h2{margin:0;font-family:var(--display);font-size:16px}
.panel-heading p{margin:4px 0 0;color:var(--muted);font-size:11px}
.status{min-height:16px;color:var(--muted);font-size:11px}
.status.success{color:var(--success)}
.status.error{color:var(--danger)}
.filters{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:16px}
.filter{min-height:32px;padding:0 12px;border:1px solid var(--line);border-radius:5px;background:transparent;color:var(--muted);font-size:11px;font-weight:700;cursor:pointer}
.filter.active{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
.post-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.post-card.xx-unread-news,.home-announcement.xx-unread-news{background:color-mix(in srgb,var(--accent) 15%,var(--surface));border-color:var(--accent);box-shadow:inset 4px 0 var(--accent)}
.xx-unread-news .category-label:before{content:'';display:inline-block;width:8px;height:8px;background:var(--accent);border-radius:50%;margin-right:7px}
.post-card{display:flex;flex-direction:column;min-width:0;min-height:185px;padding:18px;border:1px solid var(--line);border-radius:7px;background:var(--surface);cursor:pointer}
.post-card:hover{border-color:var(--accent);background:var(--surface2)}
.post-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.category-label{color:var(--accent);font-size:10px;font-weight:800;letter-spacing:.7px;text-transform:uppercase}
.post-date{color:var(--muted);font-size:10px}
.post-title{margin:0 0 8px;font-family:var(--display);font-size:17px;line-height:1.4;overflow-wrap:anywhere}
.post-description{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;margin:0;color:var(--muted);font-size:12px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
.post-image{width:100%;max-height:220px;margin:0 0 13px;border-radius:5px;object-fit:cover;background:var(--surface2)}
.post-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:15px}
.post-author{color:var(--muted);font-size:10px;font-weight:600}
.post-open{padding:0;border:0;background:transparent;color:var(--accent);font-size:11px;font-weight:800;cursor:pointer}
.post-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:11px}
.empty-state{grid-column:1/-1;padding:35px 20px;border:1px dashed var(--line);border-radius:7px;color:var(--muted);text-align:center;font-size:12px}
.empty-state strong{display:block;margin-bottom:5px;color:var(--ink);font-family:var(--display);font-size:14px}
.empty-state .button{margin-top:12px}
.button{min-height:35px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;border:1px solid var(--line);border-radius:5px;background:var(--surface2);color:var(--ink);font-size:11px;font-weight:700;cursor:pointer}
.button:hover{background:var(--surface3)}
.button:disabled{opacity:.5;cursor:wait}
.button.primary{border-color:var(--accent);background:var(--accent);color:white}
.button.danger{border-color:#d58b91;background:#fae9ea;color:#9e303b}
.button.small{min-height:28px;padding:0 9px;font-size:10px}
.button.discord{border:0;background:#5865f2;color:white}
.button.sonolus{border:0;background:#343943;color:white}
.join-section{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-top:22px;padding:19px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.join-section h2{margin:0;font-family:var(--display);font-size:15px}
.join-section p{margin:4px 0 0;color:var(--muted);font-size:11px}
.join-actions{display:flex;gap:8px;flex-wrap:wrap}
.rank-tabs{display:flex;gap:5px;margin-bottom:16px;padding:4px;border:1px solid var(--line);border-radius:7px;background:var(--surface)}
.rank-tab{flex:1;min-height:35px;border:0;border-radius:5px;background:transparent;color:var(--muted);font-size:11px;font-weight:700;cursor:pointer}
.rank-tab.active{background:var(--surface3);color:var(--ink)}
.rank-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rank-controls input,.rank-controls select{min-height:28px;padding:0 8px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink);font-size:10px;font-weight:700;cursor:pointer}
.table-wrap{width:100%;max-height:432px;overflow-x:auto;overflow-y:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:6px}
.data-table{width:100%;border-collapse:collapse;white-space:nowrap}
.data-table th{position:sticky;top:0;z-index:2;height:36px;padding:0 11px;border-bottom:1px solid var(--line);background:var(--surface);color:var(--muted);text-align:left;font-size:9px;font-weight:800;text-transform:uppercase}
.data-table td{height:44px;padding:0 11px;border-bottom:1px solid var(--line);font-size:11px;vertical-align:middle}
.data-table tbody tr:last-child td{border-bottom:0}
.data-table tbody tr:hover{background:var(--surface2)}
.data-table tbody tr.is-me{background:var(--accent-soft)}
.data-table tbody tr.is-me td:first-child{box-shadow:inset 3px 0 0 var(--accent)}
.data-table tbody tr.is-me:hover{background:var(--surface3)}
.rank-number{color:var(--muted);font-family:var(--display);font-weight:700}
.cell-scroll{display:block;max-width:190px;overflow-x:auto;overflow-y:hidden;white-space:nowrap;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none}
.cell-scroll::-webkit-scrollbar{display:none}
.player-name{font-weight:700}.rank-player-name{display:inline-flex;align-items:center;gap:6px;vertical-align:middle}.rank-player-name img{width:24px;height:24px;flex:none;border-radius:50%;object-fit:cover;background:var(--surface3)}
.player-handle{margin-left:5px;color:var(--muted);font-size:9px}
.stat{font-variant-numeric:tabular-nums}
.pp-stat{color:var(--accent);font-family:var(--display);font-weight:800;font-variant-numeric:tabular-nums}
.player-summary{margin-bottom:15px}
.player-summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-bottom:14px}
.summary-stat{padding:12px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.summary-stat span{display:block;color:var(--muted);font-size:9px;font-weight:700;text-transform:uppercase}
.summary-stat strong{display:block;margin-top:5px;font-family:var(--display);font-size:19px}
.player-summary-name{margin:0 0 13px;font-family:var(--display);font-size:21px;font-weight:800;color:var(--accent)}
.performance-scroll{max-height:432px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;border:1px solid var(--line);border-radius:6px}
.performance-table{width:100%;table-layout:fixed}
.performance-table th:nth-child(1),.performance-table td:nth-child(1){width:64px}
.performance-table th:nth-child(2),.performance-table td:nth-child(2){width:68px}
.performance-table.has-user th:nth-child(3),.performance-table.has-user td:nth-child(3){width:140px}
.performance-table.has-user th:nth-child(4),.performance-table.has-user td:nth-child(4){width:calc(100% - 272px)}
.performance-table:not(.has-user) th:nth-child(3),.performance-table:not(.has-user) td:nth-child(3){width:calc(100% - 132px)}
.performance-table tbody tr.performance-row{cursor:pointer}
.performance-table tbody tr.performance-row td{height:44px;padding:0 11px;vertical-align:middle}
.performance-user-cell{overflow:hidden}
.performance-song{display:flex;align-items:center;gap:9px;width:100%;min-width:0;height:44px;overflow:hidden}
.performance-jacket{width:30px;height:30px;flex:0 0 30px;border:1px solid var(--line);border-radius:4px;object-fit:cover;background:var(--surface3)}
.performance-song-title-scroll{min-width:0;flex:1;overflow-x:auto;overflow-y:hidden;white-space:nowrap;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none}
.performance-song-title-scroll::-webkit-scrollbar{display:none}
.performance-song-title{display:inline-block;line-height:1.2;padding-right:14px;font-family:'Space Grotesk',sans-serif;font-weight:700}
.constant-badge{
display:inline-flex;align-items:center;justify-content:center;
min-width:44px;padding:3px 7px;border:1.5px solid var(--line);border-radius:999px;
background:var(--surface2);color:var(--ink);
font-family:var(--display);font-size:11px;font-weight:800;font-variant-numeric:tabular-nums
}
.constant-badge.diff-easy{border-color:#56a98e;background:#56a98e1f}
.constant-badge.diff-normal{border-color:#c4a52f;background:#c4a52f1f}
.constant-badge.diff-hard{border-color:#e28b42;background:#e28b421f}
.constant-badge.diff-expert{border-color:#e45b68;background:#e45b681f}
.constant-badge.diff-master{border-color:#a487dc;background:#a487dc1f}
.constant-badge.diff-append{border-color:#dc82b5;background:#dc82b51f}
.diff-easy{color:#56a98e}
.diff-normal{color:#c4a52f}
.diff-hard{color:#e28b42}
.diff-expert{color:#e45b68}
.diff-master{color:#a487dc}
.diff-append{color:#dc82b5}
.performance-detail-row td{height:auto!important;padding:15px!important;background:var(--surface2);white-space:normal}
.performance-detail{display:flex;align-items:flex-start;gap:16px;white-space:normal}
.performance-detail-jacket{width:104px;height:104px;flex:0 0 104px;border:1px solid var(--line);border-radius:7px;object-fit:cover;background:var(--surface3)}
.performance-detail-main{min-width:0;flex:1}
.performance-detail-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:6px}
.performance-detail-title{margin:0;font-size:15px;overflow-wrap:anywhere;font-family:'Space Grotesk',sans-serif;font-weight:700}
.performance-grade{font-family:var(--display);font-size:20px;font-weight:800;line-height:1;flex-shrink:0}
.grade-fail{color:#283b7a}
html[data-theme="dark"] .grade-fail{color:#5a78d6}
.grade-clear{color:#f2a6cc}
.grade-fc{color:#f598c8}
.grade-ap{
background:linear-gradient(135deg,#ff80c8 0%,#9d8cff 50%,#5ce6ff 100%);
-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#9d8cff
}
.performance-detail-level{font-family:var(--display);font-size:22px;font-weight:800;line-height:1.2}
.performance-detail-meta{margin-top:4px;color:var(--muted);font-size:10px}
.performance-judgments{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin-top:14px}
.judgment-stat{padding:9px 5px;border:1px solid var(--line);border-radius:5px;background:var(--surface);text-align:center}
.judgment-stat span{display:block;color:var(--muted);font-size:9px;text-transform:uppercase;text-align:center}
.judgment-stat strong{display:block;margin-top:4px;font-family:var(--display);font-size:16px;color:var(--ink);text-align:center}
.judgment-stat.is-combo{border-color:var(--accent);background:var(--accent-soft)}
.judgment-stat.is-combo span{color:var(--accent)}
.judgment-stat.is-combo strong{color:var(--accent)}
.settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px}
.field{min-width:0}
.field.full{grid-column:1/-1}
.field label{display:block;margin-bottom:6px;color:var(--ink);font-size:11px;font-weight:700}
.field input,.field textarea,.field select{width:100%;min-height:38px;padding:9px 10px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink);font-size:12px}
.field textarea{min-height:90px;resize:vertical}
.form-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px}
.theme-select{max-width:none;width:100%}.theme-select-field{flex:1;min-width:0}
.admin-panel{border-color:var(--accent)}
.admin-heading-status{display:flex;align-items:center;gap:7px;color:var(--success);font-size:10px;font-weight:800}
.admin-dot{width:7px;height:7px;border-radius:50%;background:var(--success)}
.admin-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.admin-stat{padding:13px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.admin-stat span{display:block;color:var(--muted);font-size:9px;font-weight:700;text-transform:uppercase}
.admin-stat strong{display:block;margin-top:5px;font-family:var(--display);font-size:21px}
.admin-subsection{margin-top:21px;padding-top:18px;border-top:1px solid var(--line)}
.admin-subsection h3{margin:0 0 12px;font-family:var(--display);font-size:14px}
.admin-post-form{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.admin-post-form .field.full{grid-column:1/-1}
.image-preview{display:none;width:100%;max-height:180px;margin-top:8px;border-radius:5px;object-fit:contain;background:var(--surface2)}
.admin-room-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:440px;overflow-y:auto}
.admin-room{position:relative;padding:11px 38px 11px 11px;border:1px solid var(--line);border-radius:5px;background:var(--surface2);font-size:11px}
.admin-room strong{display:block;margin-bottom:4px}
.admin-room span{color:var(--muted);font-size:10px;overflow-wrap:anywhere}
.registered-user-list{display:grid;gap:7px;max-height:440px;overflow-y:auto}
.registered-user-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border:1px solid var(--line);border-radius:5px;background:var(--surface2)}
.registered-user-details{min-width:0;display:grid;gap:3px}
.registered-user-details strong{font-size:11px;overflow-wrap:anywhere}
.registered-user-details span{color:var(--muted);font-size:10px;overflow-wrap:anywhere}
.registered-user-actions{display:flex;gap:6px;flex-shrink:0}
.dialog{width:min(720px,calc(100% - 24px));max-height:85vh;padding:0;overflow:hidden;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);box-shadow:0 25px 90px #0005}
.dialog::backdrop{background:#10131acc;backdrop-filter:blur(3px)}
.dialog-inner{display:flex;flex-direction:column;max-height:85vh}
.dialog-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 18px;border-bottom:1px solid var(--line);background:var(--surface2)}
.dialog-category{color:var(--accent);font-size:10px;font-weight:800;text-transform:uppercase}
.dialog-close{width:31px;height:31px;border:0;border-radius:5px;background:var(--surface3);color:var(--ink);font-size:20px;cursor:pointer}
.dialog-content{padding:21px;overflow-y:auto}
.dialog-title{margin:0 0 9px;font-family:var(--display);font-size:23px}
.dialog-meta{display:flex;flex-wrap:wrap;gap:8px 13px;margin-bottom:17px;color:var(--muted);font-size:10px}
.dialog-description{margin:0;color:var(--ink);font-size:13px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}
.dialog-image{display:none;width:100%;max-height:400px;margin:0 0 16px;border-radius:6px;object-fit:contain;background:var(--surface2);cursor:zoom-in}
.image-lightbox{width:100vw;height:100dvh;max-width:none;max-height:none;inset:0;margin:0;padding:0;overflow:hidden;border:0;border-radius:0;background:transparent;color:white}
.image-lightbox::backdrop{background:#090b10e6;backdrop-filter:blur(4px)}
.image-lightbox-wrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;user-select:none;cursor:zoom-in}
.image-lightbox img{display:block;max-width:calc(100% - 24px);max-height:calc(100% - 110px);width:auto;height:auto;object-fit:contain;border-radius:6px;transform-origin:center;pointer-events:none;user-select:none;-webkit-user-drag:none}
.image-lightbox-wrap.zoomed{cursor:grab}.image-lightbox-wrap.zoomed:active{cursor:grabbing}
.image-lightbox-actions{position:absolute;bottom:calc(18px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:11;display:flex;gap:8px}.image-lightbox-actions button{display:grid;place-items:center;width:48px;height:44px;color:white;background:#ffffff28;border:0;border-radius:10px;cursor:pointer}.image-lightbox-actions svg{width:24px;height:24px;fill:currentColor}.rank-tab:disabled,.sb-diffs button:disabled{opacity:.35;cursor:default;pointer-events:none}#xxMediaNotice{position:fixed;z-index:9999;bottom:calc(80px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);background:var(--ink);color:var(--surface);padding:10px 16px;border-radius:12px;max-width:90vw;text-align:center;pointer-events:none}.image-lightbox-close{position:fixed;top:16px;right:16px;z-index:10;width:36px;height:36px;border:0;border-radius:50%;background:#ffffff28;color:white;font-size:22px;cursor:pointer}
.bottom-nav{
position:fixed;right:0;bottom:0;left:0;z-index:1100;display:grid;
grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;
padding:8px max(4px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom));
border-top:1px solid var(--accent);background:var(--accent);box-shadow:0 -5px 20px #0000000a
}

.favorite-playlist{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;margin:6px 0;align-items:center}.favorite-tier-filters{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px}.favorite-tier-filters button{min-width:0;height:34px;box-sizing:border-box;padding:0 1px;border:0;border-radius:5px;background:var(--tier-bg,var(--accent));color:var(--tier-ink,#fff);font:800 11px var(--display);cursor:pointer;opacity:.35}.favorite-tier-filters button[aria-pressed="true"]{opacity:1}.favorite-playlist select{min-width:0;width:100%;height:34px;background:var(--surface2);color:var(--accent);border:0;border-radius:6px;font:800 12px var(--display);padding:4px 7px}.favorite-playlist .button{height:34px;min-height:34px;box-sizing:border-box;font-size:12px;padding:4px 8px;white-space:nowrap}.music-controls [aria-pressed="true"]{background:var(--music-control,var(--accent));color:white}.music-now-playing{position:fixed;left:0;bottom:0;z-index:1099;width:100%;height:var(--music-expanded-height,100px);box-sizing:border-box;overflow:visible;background:var(--surface);border-top:1px solid var(--line);box-shadow:0 -4px 16px #0001;color:var(--ink);transition:width .3s cubic-bezier(.2,.8,.2,1),height .3s cubic-bezier(.2,.8,.2,1),left .3s cubic-bezier(.2,.8,.2,1),bottom .3s cubic-bezier(.2,.8,.2,1),border-radius .3s ease,box-shadow .3s ease}.music-bar-clip{width:100%;height:100%;overflow:hidden;border-radius:inherit}.music-expanded-content{box-sizing:border-box;width:var(--music-content-width,100vw);padding:7px max(8px,env(safe-area-inset-right)) 5px max(8px,env(safe-area-inset-left));opacity:1;transition:opacity .2s ease;cursor:pointer}.music-collapse-toggle{display:flex;align-items:center;gap:7px;min-width:0;flex:1;background:none;border:0;color:inherit;padding:0;text-align:left;cursor:pointer}.music-mini-jacket{position:absolute;inset:0;display:grid;place-items:center;box-sizing:border-box;width:100%;height:100%;padding:3px;border:0;border-radius:9px;background:var(--tier-bg,var(--accent));opacity:0;visibility:hidden;pointer-events:none;cursor:pointer;transition:opacity .2s ease,visibility 0s linear .2s}.music-mini-jacket img{display:block;width:100%;height:100%;min-width:0;min-height:0;object-fit:cover;border-radius:6px}.music-now-playing.collapsed{left:max(8px,env(safe-area-inset-left));bottom:0;width:62px;height:62px;overflow:hidden;border-top:0;border-radius:9px;box-shadow:0 3px 12px #0004}.music-now-playing.collapsed .music-expanded-content{opacity:0;pointer-events:none}.music-now-playing.collapsed .music-mini-jacket{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .2s ease .1s,visibility 0s}.music-panel,.music-progress,.music-options{cursor:default}@media(prefers-reduced-motion:reduce){.music-now-playing,.music-expanded-content,.music-mini-jacket{transition:none!important}}.music-now-playing[data-tier]{background:var(--tier-bg,var(--surface));color:var(--tier-ink,var(--ink));border-top-color:color-mix(in srgb,var(--tier-ink,var(--accent)) 25%,transparent);--music-control:var(--tier-ink,var(--accent));--music-track:color-mix(in srgb,var(--tier-ink,var(--accent)) 22%,transparent)}.music-now-playing.hidden{display:none}.music-main,.music-progress{max-width:1120px;margin:auto;display:flex;align-items:center;gap:7px}.music-main img{width:42px;height:42px;object-fit:cover;border-radius:5px;flex-shrink:0}.music-copy{flex:1;min-width:0;display:grid;gap:2px}.music-copy strong,.music-copy span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.music-copy strong{font:900 14px var(--display)}.music-copy span{font-size:11px;color:inherit;opacity:.8}.music-controls{display:flex;gap:3px;align-items:center;flex-shrink:0}.music-controls button{border:0;border-radius:6px;background:transparent;color:inherit;width:29px;height:34px;padding:0;cursor:pointer;font-size:16px;display:grid;place-items:center}.music-controls button:disabled{opacity:.35;cursor:default}#musicToggle{background:var(--music-control,var(--accent));color:white;font-size:15px;width:34px;border-radius:50%}#musicClose{font-size:23px;color:inherit;opacity:.8}.music-progress{gap:6px;margin-top:3px}.music-progress span{font-size:10px;min-width:29px;text-align:center;color:inherit;opacity:.85;font-variant-numeric:tabular-nums}#musicSeek{appearance:none;flex:1;min-width:0;height:12px;margin:0;padding:0;background:transparent;accent-color:var(--accent);cursor:pointer}#musicSeek::-webkit-slider-runnable-track{height:4px;border-radius:4px;background:linear-gradient(to right,var(--music-control,var(--accent)) var(--music-progress,0%),var(--music-track,var(--surface3)) var(--music-progress,0%))}#musicSeek::-webkit-slider-thumb{appearance:none;width:10px;height:10px;border-radius:50%;margin-top:-3px;background:var(--music-control,var(--accent))}#musicSeek::-moz-range-track{height:4px;border-radius:4px;background:var(--music-track,var(--surface3))}#musicSeek::-moz-range-progress{height:4px;background:var(--music-control,var(--accent))}#musicSeek::-moz-range-thumb{width:10px;height:10px;border:0;border-radius:50%;background:var(--music-control,var(--accent))}body.music-player-open{padding-bottom:calc(86px + var(--music-player-height,76px))}@media(max-width:360px){.music-controls{gap:0}.music-controls button{width:25px}.music-main img{width:35px;height:35px}.music-copy strong{font-size:12px}.music-main{gap:4px}}
 .music-options{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;max-width:1120px;margin:5px auto 0}.music-options button{min-width:0;border:1px solid transparent;border-radius:8px;background:color-mix(in srgb,currentColor 8%,transparent);color:inherit;display:flex;align-items:center;justify-content:center;gap:4px;padding:5px 2px;min-height:32px;font:800 10px var(--display);cursor:pointer}.music-options button[aria-pressed="true"]{background:var(--music-control,var(--accent));color:var(--surface)}.music-options button:disabled{opacity:.35;cursor:default}.music-options svg{flex:none}.music-options button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.music-panel{position:absolute;left:0;right:0;bottom:100%;display:grid;grid-template-rows:1fr;opacity:1;visibility:visible;pointer-events:auto;overflow:hidden;transition:grid-template-rows .26s cubic-bezier(.2,.8,.2,1),opacity .2s ease,visibility 0s;z-index:1}.music-panel.hidden{display:grid!important;grid-template-rows:0fr;opacity:0;visibility:hidden;pointer-events:none;transition:grid-template-rows .26s cubic-bezier(.2,.8,.2,1),opacity .2s ease,visibility 0s linear .26s}.music-panel-inner{min-height:0;overflow:hidden}.music-panel-scroll{max-width:1120px;max-height:min(53vh,460px);overflow:auto;overscroll-behavior:contain;margin:0 auto 8px;padding:8px;border:1px solid var(--music-track,var(--line));border-radius:10px;background:var(--surface);color:var(--ink);box-shadow:0 -3px 12px #0002;box-sizing:border-box}.music-now-playing.collapsed .music-panel{visibility:hidden;pointer-events:none;opacity:0;grid-template-rows:0fr}@media(prefers-reduced-motion:reduce){.music-panel,.music-panel.hidden{transition:none!important}}.music-panel-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;font:800 14px var(--display)}.music-panel-heading span{color:var(--muted);font-size:11px}.music-panel select{min-width:0;max-width:100%;background:var(--surface2);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:6px;font:700 12px var(--display)}.music-queue-list{display:grid;gap:4px}.music-queue-row{display:flex;align-items:center;gap:5px;min-width:0;background:var(--surface2);border-radius:7px;padding:4px}.music-queue-row.current{background:var(--music-track,var(--surface3));outline:1px solid var(--music-control,var(--accent));border-radius:12px}.music-queue-track{display:flex;align-items:center;gap:8px;text-align:left;background:none;border:0;color:inherit;padding:0;flex:1;min-width:0;cursor:pointer}.music-queue-track img{width:42px;height:42px;object-fit:cover;border-radius:5px;flex:none}.music-queue-track div{min-width:0;display:grid;gap:3px}.music-queue-track strong,.music-queue-track small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.music-queue-track strong{font:800 13px var(--display)}.music-queue-track small{font-size:11px;color:var(--muted)}.music-queue-row>.music-queue-action{border:0;background:transparent;color:inherit;font-weight:800;font-size:16px;min-width:28px;min-height:36px;border-radius:5px;cursor:pointer}.music-lyric-text{white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;font:700 clamp(15px,4vw,22px)/1.7 var(--display);padding:8px 4px 16px}.music-lyric-line{margin:8px 0;color:var(--muted)}.music-lyric-line.active{color:var(--ink);background:var(--surface2);border-radius:6px}.music-sleep-time{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}.music-sleep-time label{display:grid;gap:4px;font-size:12px;color:var(--muted);font-weight:700}.music-sleep-time input{min-width:0;width:100%;box-sizing:border-box;font:900 24px var(--display);text-align:center;background:var(--surface2);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:9px}.music-sleep-actions{display:flex;gap:5px;flex-wrap:wrap}.music-sleep-actions button{flex:1;white-space:nowrap}@media(max-width:400px){.music-options button{flex-direction:column;gap:2px;font-size:9px;padding:4px 1px}.music-panel-scroll{max-height:46vh}}
.bottom-tab{min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:6px;background:transparent;color:#ffffffb8;font-size:10px;font-weight:700;cursor:pointer}.bottom-tab span:last-child{white-space:nowrap;font-size:clamp(8px,2.4vw,10px)}.bottom-tab .tab-icon{flex:0 0 18px}
.bottom-tab .tab-icon{display:inline-flex;align-items:center;justify-content:center;font-size:17px;line-height:1}
.bottom-tab.active{background:#ffffff24;color:white}
@media(max-width:760px){
.shell{width:calc(100% - 30px)}.post-list{grid-template-columns:1fr}
.join-section{align-items:flex-start;flex-direction:column}
.admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:540px){
.shell{width:calc(100% - 22px)}.topbar{height:61px;padding:0 11px}
.brand{gap:8px;font-size:21px}.brand-icon{width:42px;height:42px;flex-basis:42px}
.header-actions{gap:5px}.header-link,.header-login{min-height:32px;padding:0 8px;font-size:10px}
.topbar:after{font-size:59px}
.hero-banner{aspect-ratio:16/7}
.page{padding-top:21px}.page-heading h1{font-size:23px}.season-inline-select{font-size:12px}.panel{padding:14px}
.settings-grid,.admin-post-form{grid-template-columns:1fr}
.field.full,.admin-post-form .field.full{grid-column:auto}
.admin-room-list{grid-template-columns:1fr}.dialog-content{padding:17px}
.dialog-title{font-size:20px}
.performance-table.has-user th:nth-child(3),.performance-table.has-user td:nth-child(3){width:105px}
.performance-table.has-user th:nth-child(4),.performance-table.has-user td:nth-child(4){width:calc(100% - 237px)}
.performance-detail{align-items:flex-start;gap:11px}
.performance-detail-jacket{width:88px;height:88px;flex-basis:88px}
.performance-detail-level{font-size:19px}
.performance-judgments{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.judgment-stat{padding:7px 3px}.judgment-stat strong{font-size:13px}
}
.championship-chart{display:flex;align-items:stretch;position:relative;width:100%;min-width:0;min-height:0;overflow:hidden;border:0;border-radius:4px;background:#f0d9e7;color:#55233f;cursor:pointer;text-transform:uppercase;transition:filter .12s}.championship-type-spotlight{background:#f5edbd;color:#4b3b0a}.championship-type-spotlight .championship-chart-source{background:#d8aa20;color:#fff}.championship-type-official{background:#d5edf0;color:#174e57}.championship-type-official .championship-chart-source{background:#176c78;color:#fff}.championship-type-custom{background:#f0d9e7;color:#55233f}.championship-type-custom .championship-chart-source{background:#9e4777;color:#fff}.championship-chart:hover{filter:brightness(.97)}.championship-chart:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.championship-jacket{display:block;position:relative;z-index:1;width:104px;height:104px;flex:0 0 104px;object-fit:cover}.championship-difficulty-band{height:104px}.championship-difficulty-band{position:relative;z-index:1;display:block;flex:0 0 8px;width:8px;height:104px;align-self:flex-start;padding:0;pointer-events:none}.championship-url-editor-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;width:100%;margin-top:5px}.championship-url-slot{display:flex;align-items:stretch;gap:4px;width:100%;min-width:0}.championship-url-actions{display:flex;flex:0 0 29px;flex-direction:column;gap:3px}.championship-url-top-actions{display:flex;gap:3px}.championship-url-clear,.championship-url-reset,.championship-url-paste{display:flex;flex:0 0 29px;align-items:center;justify-content:center;width:29px;height:29px;padding:0;border:1px solid currentColor;border-radius:5px;background:color-mix(in srgb,currentColor 13%,transparent);color:inherit;cursor:pointer}.championship-url-clear{border-radius:3px}.championship-url-paste:active,.championship-url-clear:active,.championship-url-reset:active{filter:brightness(.9)}.championship-url-slot .championship-url-input{flex:1;min-width:0;width:0;height:61px;min-height:61px}.championship-url-editor-grid .championship-url-slot{min-width:0}.championship-url-input{width:100%;min-width:0;height:27px;min-height:27px;padding:3px 5px;border:1px solid var(--line);border-radius:4px;background:var(--surface);color:var(--ink);font-size:9px}.championship-song-details{display:flex;flex:1;flex-direction:column;justify-content:center;gap:3px;min-width:0;padding:7px 9px}.championship-chart-editing .championship-song-details{justify-content:space-between;position:relative}.championship-chart-editing .championship-song-details>.championship-url-slot{margin-top:auto}.championship-chart-editing .championship-song-details>.championship-url-editor-grid{position:absolute;right:9px;bottom:7px;left:9px;width:auto;margin:0}.championship-chart-source{align-self:flex-start;display:block;padding:3px 6px;border-radius:2px;font-family:'Red Hat Display',sans-serif;font-size:9px;font-weight:900;letter-spacing:.04em}.championship-song-title{display:-webkit-box;position:relative;z-index:2;margin:0;padding:0;font-size:clamp(15px,2.4vw,21px);line-height:1.06;overflow:hidden;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-family:'Space Grotesk',sans-serif;font-weight:700}.championship-song-meta{display:grid;gap:1px;padding:0;color:inherit;font-family:'Red Hat Display',sans-serif;font-size:10px;font-weight:700;overflow-wrap:anywhere}.championship-song-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0 14px}.championship-song-dialog{width:min(560px,calc(100% - 20px));padding:0;overflow:hidden}.championship-song-dialog .dialog-inner{padding:0}.championship-song-dialog .dialog-top{position:absolute;z-index:3;top:0;left:0;right:0;padding:10px 12px;background:linear-gradient(#0008,transparent);color:white;border:0}.championship-song-dialog .dialog-content{padding:0}.champ-song-modal-jacket{display:block;width:100%;height:auto;max-height:58vh;aspect-ratio:1/1;object-fit:cover;background:#d4dce0}.champ-song-modal-info{padding:15px 17px 8px}.champ-song-modal-info h2{margin:0 0 7px;font-size:clamp(24px,6vw,36px);line-height:1.02;text-transform:uppercase;font-family:'Space Grotesk',sans-serif;font-weight:700}.champ-song-modal-info div{margin-top:3px;color:var(--muted);font-family:'Red Hat Display',sans-serif;font-size:12px;font-weight:700}.champ-song-difficulty-buttons{display:flex;flex-wrap:nowrap;gap:5px;padding:8px 17px 17px;overflow:hidden;white-space:nowrap;width:100%}.champ-song-difficulty-button{display:inline-flex;flex:1 1 0;min-width:0;align-items:center;justify-content:center;min-height:30px;white-space:nowrap;padding:5px 4px;border-radius:3px;background:inherit;color:inherit;font-family:'Red Hat Display',sans-serif;font-size:clamp(8px,2.4vw,11px);font-weight:900;text-decoration:none;overflow:hidden;text-overflow:ellipsis}.championship-type-spotlight .champ-song-difficulty-button{background:#d8aa20;color:#fff}.championship-type-official .champ-song-difficulty-button{background:#176c78;color:#fff}.championship-type-custom .champ-song-difficulty-button{background:#9e4777;color:#fff}@media(max-width:760px){.championship-jacket{width:88px;height:88px;flex-basis:88px}.championship-difficulty-band{height:88px}.championship-song-grid{grid-template-columns:1fr;gap:6px}}@media(max-width:420px){.championship-jacket{width:76px;height:76px;flex-basis:76px}.championship-difficulty-band{height:76px}.championship-song-title{font-size:15px;font-family:'Space Grotesk',sans-serif;font-weight:700}.championship-song-meta{font-size:9px}}
.championship-slot-entry{display:block;padding:3px 6px;gap:3px}.championship-slot-entry .field{margin:0}.championship-slot-entry .field label{margin-bottom:3px;font-size:10px}.championship-slot-entry input{height:24px;min-height:24px;padding:2px 6px;font-size:10px;line-height:1.1}.championship-slot-entry .admin-editor-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:3px}.championship-song-dialog{width:min(560px,calc(100% - 20px))}.champ-song-modal-head{display:flex;align-items:center;gap:15px;margin-bottom:18px}.champ-song-modal-head img{width:132px;height:132px;flex:0 0 132px;object-fit:cover;border-radius:4px;background:#d4dce0}.champ-song-modal-head h2{margin:0 0 8px;font-family:var(--display);font-size:clamp(22px,5vw,32px);line-height:1.08;text-transform:uppercase}.champ-song-modal-head div div{margin-top:4px;color:var(--muted);font-size:11px}.championship-song-dialog .field label{font-size:10px;font-weight:900}.championship-song-dialog .form-actions{margin-top:15px}.championship-song-dialog .button{text-decoration:none;text-align:center}@media(max-width:760px){.championship-song-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.championship-jacket{width:64px;height:64px;flex-basis:64px}.championship-difficulty-band{height:64px}.championship-chart-top{min-height:64px}.championship-card-side{max-width:78px;padding:3px 5px}.champ-song-modal-head img{width:112px;height:112px;flex-basis:112px}}@media(max-width:420px){.championship-song-grid{grid-template-columns:1fr}.championship-slot-entry .admin-editor-grid{grid-template-columns:1fr}.champ-song-modal-head img{width:92px;height:92px;flex-basis:92px}}
.championship-song-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:10px 0 18px}.championship-meta{color:var(--muted);font-size:13px}@media(max-width:760px){.championship-song-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.championship-jacket{width:68px;height:68px;flex-basis:68px}.championship-difficulty-band{height:68px}.championship-chart-top{min-height:68px}}@media(max-width:420px){.championship-song-grid{grid-template-columns:1fr}}.championship-group,.championship-phase{padding:12px 0;border-top:1px solid var(--line)}.championship-participant{display:flex;justify-content:space-between;gap:12px;padding:6px 0}.admin-json{width:100%;min-height:300px;font:12px/1.5 ui-monospace,monospace}.pp-grid{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:6px}.pp-grid .field label{font-size:10px}.pp-grid .field input,.pp-grid .field select{min-height:32px;padding:5px 7px;font-size:11px}.pp-grid .field.full{grid-column:auto}.pp-grid .field.full label input{width:auto}.admin-editor-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.admin-editor-grid .field.full{grid-column:1/-1}.admin-entry-list{display:grid;gap:7px;margin-top:10px}.admin-entry{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border:1px solid var(--line);border-radius:5px;background:var(--surface2)}.admin-entry-info{min-width:0;display:grid;gap:3px}.admin-entry-info strong{font-size:11px;overflow-wrap:anywhere}.admin-entry-info span{font-size:10px;color:var(--muted);overflow-wrap:anywhere}.admin-entry-actions{display:flex;gap:5px;flex-shrink:0}.admin-editor-block{margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}.admin-editor-block h4{margin:0 0 10px;font-size:12px}.admin-editor-block:not(.editing):not(.always-open)>.admin-editor-grid,.admin-editor-block:not(.editing):not(.always-open)>.form-actions,.admin-editor-block:not(.editing):not(.always-open)>button{display:none!important}.pp-input-judgments{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.pp-input-judgments .field{min-width:0;padding:8px;border:1px solid var(--line);border-radius:7px;background:var(--surface2)}.pp-input-judgments .field label{font-size:10px;text-align:center}.pp-input-judgments .field input{min-width:0;text-align:center;padding:5px 3px}.pp-result{font-family:var(--display);font-size:28px;font-weight:800;color:var(--accent)}.pp-result-card{margin-top:8px;padding:10px;border:1px solid var(--line);border-radius:7px;display:grid;gap:7px;color:var(--ink)}.pp-result-metrics{display:flex;align-items:center;justify-content:space-between;gap:8px}.pp-result-metrics div{display:flex;flex-wrap:wrap;gap:12px}.pp-result-metrics strong,.pp-result-score{font-size:11px;font-weight:700}.pp-result-metrics>strong{font-family:var(--display);font-size:17px}.pp-result-grade{font-size:11px;font-weight:800;letter-spacing:.06em}.pp-result-rates{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:10px;font-weight:700}.pp-result-rates span{padding:0;border:0;background:transparent;text-align:left}.admin-editor-block.collapsible>h4{cursor:pointer;user-select:none}.admin-editor-block:not(.editing):not(.always-open)>.admin-editor-grid,.admin-editor-block:not(.editing):not(.always-open)>.form-actions,.admin-editor-block:not(.editing):not(.always-open)>button{display:none!important}.admin-editor-block.collapsible>h4{position:relative;z-index:2;pointer-events:auto}.admin-window-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.admin-window-tabs .active{border-color:var(--accent);color:var(--accent)}.admin-window{display:block}.admin-window.hidden{display:none}.admin-editor-block h4{user-select:none}.admin-editor-block.collapsible>h4{cursor:pointer}.admin-editor-block:not(.editing):not(.always-open)>.admin-editor-grid,.admin-editor-block:not(.editing):not(.always-open)>.form-actions,.admin-editor-block:not(.editing):not(.always-open)>button{display:none!important}@media(max-width:600px){.pp-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.pp-input-judgments{grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}.pp-input-judgments .field{padding:5px 2px}.pp-input-judgments .field label{font-size:8px}.pp-input-judgments .field input{font-size:10px;padding:4px 1px}.pp-result-rates{gap:8px;font-size:9px}.admin-editor-grid{grid-template-columns:1fr}.admin-editor-grid .field.full{grid-column:auto}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important}}

.championship-edit-grid{display:none;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0 14px}.championship-edit-slot{display:flex;align-items:center;gap:8px;min-width:0;padding:7px;border:1px solid var(--line);border-radius:5px;background:var(--surface2)}.championship-edit-slot img{width:54px;height:54px;flex:0 0 54px;object-fit:cover;border-radius:3px}.championship-edit-slot.loading{visibility:hidden}.championship-edit-slot.loaded{visibility:visible}.championship-edit-fields{display:grid;grid-template-columns:1fr;align-content:stretch;gap:4px;min-width:0;flex:1}.championship-edit-fields .field{display:flex;flex-direction:column;justify-content:flex-end;min-height:100%}.championship-edit-fields .field input{margin-top:auto}.championship-edit-slot[data-phase="groupStage"],.championship-edit-slot[data-phase="finalsStandard"]{grid-column:1/-1}.championship-edit-slot[data-phase="groupStage"] .championship-edit-fields,.championship-edit-slot[data-phase="finalsStandard"] .championship-edit-fields{grid-template-columns:minmax(0,1fr)}.championship-edit-fields .field{margin:0}.championship-edit-fields label{font-size:9px;margin-bottom:2px}.championship-edit-fields input{min-height:27px;height:27px;padding:3px 6px;font-size:10px}.championship-edit-heading{grid-column:1/-1;font-size:11px;font-weight:800;margin:3px 0}.championship-chart-editor{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}.championship-chart-editor>h4{margin:0 0 8px;font-size:13px;font-weight:800}.championship-chart-set-actions{grid-column:1/-1;justify-content:flex-end;margin-top:8px}.championship-inline-set-actions{display:flex;justify-content:flex-start;gap:6px;margin-top:8px}.championship-inline-set-button:not(.danger){border-color:var(--season-accent);background:var(--season-accent);color:#fff}.championship-set-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}.championship-set-heading .championship-date-control{margin-left:auto}.championship-group-set-select{min-height:26px;padding:0 6px;border:1px solid var(--season-border);border-radius:5px;background:var(--season-sheet);color:var(--season-accent);font-size:10px;font-weight:700}.champ-group-edit-fields{display:grid;grid-template-columns:80px minmax(0,1fr);gap:8px;width:100%}.champ-group-edit-fields .field{margin:0}.champ-group-edit-fields input{width:100%;min-width:0;min-height:32px;height:32px;padding:4px 7px;font-size:11px}.championship-participant-form{grid-template-columns:repeat(2,minmax(0,1fr))}.championship-tabs{display:flex;gap:5px;margin:0 0 16px;padding:4px;border:1px solid var(--line);border-radius:7px;background:var(--surface)}.championship-tabs .rank-tab{flex:1}.championship-results-heading{margin:16px 0 10px;font-family:var(--display);font-size:14px}.championship-skill-row{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line)}.championship-skill-row:has(.championship-group-picker){grid-template-columns:42px minmax(0,1fr) auto 34px}.championship-skill-group{display:flex;justify-content:flex-end}.championship-group-picker{appearance:none;-webkit-appearance:none;width:30px;height:28px;padding:0;border:1px solid var(--line);border-radius:10px;background:var(--surface2);color:var(--ink);font-size:11px;font-weight:800;text-align:center;text-align-last:center;cursor:pointer;background-image:none}.championship-group-picker option{background:var(--surface);color:var(--ink)}.championship-skill-rank,.championship-skill-value{font-family:var(--display);font-weight:800}.championship-skill-value{color:var(--accent)} .championship-result-performance{display:block;border:1px solid var(--line);border-left:0 solid #888;border-radius:7px;background:var(--surface);overflow:hidden}.championship-result-performance-summary{border-left:8px solid var(--result-difficulty-color,#888);display:grid;grid-template-columns:84px minmax(0,1fr) 64px;align-items:stretch;min-height:84px;cursor:pointer;list-style:none}.championship-result-performance-summary::-webkit-details-marker{display:none}.championship-result-performance-summary::marker{content:''}.championship-result-performance-jacket{display:block;width:84px;height:84px;min-height:84px;object-fit:cover;background:var(--surface3)}.championship-result-performance-info{display:flex;flex-direction:column;justify-content:center;gap:5px;min-width:0;padding:8px 10px}.championship-result-performance-title{font-size:20px;line-height:1.18;overflow-wrap:anywhere;font-family:'Space Grotesk',sans-serif;font-weight:700}.championship-result-full-combo{font-size:15px;font-weight:900;color:var(--muted);letter-spacing:.25px}.championship-result-performance-pp{align-self:stretch;display:flex;align-items:center;justify-content:flex-end;padding:0 10px 0 2px;font-family:var(--display);font-size:16px;font-weight:900;color:var(--accent);white-space:nowrap;font-variant-numeric:tabular-nums}.championship-result-performance-details{padding:0 10px 10px}.championship-result-performance-judgments{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:0}.championship-result-performance-judgments .judgment-stat{padding:7px 3px}.championship-result-performance-judgments .judgment-stat span{font-size:8px}.championship-result-performance-judgments .judgment-stat strong{font-size:14px}@media(max-width:520px){.championship-result-performance-summary{grid-template-columns:70px minmax(0,1fr) 58px;min-height:72px}.championship-result-performance-jacket{width:70px;height:72px;min-height:72px}.championship-result-performance-title{font-size:18px;font-family:'Space Grotesk',sans-serif;font-weight:700}.championship-result-full-combo{font-size:14px}.championship-result-performance-pp{font-size:14px;padding-right:7px}.championship-result-performance-details{padding:0 7px 8px}.championship-result-performance-judgments{gap:4px}.championship-result-performance-judgments .judgment-stat{padding:6px 2px}.championship-result-performance-judgments .judgment-stat span{font-size:7px}.championship-result-performance-judgments .judgment-stat strong{font-size:12px}}.championship-results-user{display:block;padding:10px 0;border-bottom:1px solid var(--line)}.championship-results-user [data-result-user][hidden]{display:none!important}.championship-results-user summary{font-size:12px;font-weight:700;cursor:pointer}.qualification-skill-editor{max-width:180px;margin-top:10px}.qualification-result-song{display:flex;align-items:center;gap:8px;min-width:0}.qualification-result-song strong{font-size:11px;line-height:1.2;min-height:2.4em;overflow-wrap:anywhere}.qualification-result-song .performance-jacket{width:34px;height:34px;flex-basis:34px}.qualification-score-list{display:grid;gap:8px;margin-top:12px}#adminCompetitionManagement>.admin-editor-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#adminCompetitionManagement>.admin-editor-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.qualification-score-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line)} .qualification-score-fields{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.qualification-score-row{padding:4px 0;gap:5px}.qualification-score-list{gap:4px;margin-top:6px}.qualification-score-field{gap:1px;font-size:7px}.participant-inline-edit{font-size:10px;min-height:24px;height:24px;padding:2px 5px;margin:3px 4px 0 0}.admin-management-dialog{width:min(760px,calc(100% - 18px))}.admin-management-dialog .dialog-content{padding:10px}.admin-management-dialog .admin-subsection{margin:0}.admin-management-dialog .admin-entry{padding:6px}.admin-management-dialog .registered-user-row{padding:6px}.qualification-score-field{display:grid;gap:3px;color:var(--muted);font-size:8px;font-weight:800} .qualification-score-field input{width:100%;min-width:0;min-height:22px;height:22px;padding:2px 3px;border:1px solid var(--line);border-radius:4px;background:var(--surface);color:var(--ink);font-size:11px}@media(max-width:520px){.qualification-score-row{grid-template-columns:1fr}}.qualification-score-row{grid-template-columns:minmax(0,1.35fr) minmax(0,1.6fr) 54px!important;align-items:center}.qualification-user-results .qualification-score-list[hidden]{display:none!important}
.qualification-user-results button.qualification-toggle{background:transparent;color:inherit;font:inherit;border:0;text-align:left;padding:4px 0;cursor:pointer}
.qualification-toggle:before{content:'▶';font-size:10px}
.qualification-toggle[aria-expanded=true]:before{transform:rotate(90deg)}
.qualification-score-list>.championship-results-inline-remove{justify-self:end}
.qualification-user-results{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:8px;width:100%;min-width:0}.qualification-user-heading{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:2px;width:100%;padding-bottom:7px}.qualification-user-name{font-size:12px;font-weight:800;overflow-wrap:anywhere}.qualification-user-skill{flex-shrink:0;font-size:11px;font-weight:900;color:var(--accent)}.qualification-result-song{min-height:40px}.qualification-result-song-info{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;align-self:stretch;gap:4px;min-width:0}.qualification-difficulty-picker,.qualification-difficulty-label{appearance:none;-webkit-appearance:none;display:inline-block;width:auto;max-width:100%;height:19px;min-height:19px;padding:1px 5px;border:0;border-radius:3px;background:#888;color:#fff;font-family:'Red Hat Display',sans-serif;font-size:8px;font-weight:900;line-height:1;text-align:center;text-align-last:center;cursor:pointer;box-shadow:none}.qualification-difficulty-picker option{background:var(--surface);color:var(--ink)}.qualification-difficulty-label{cursor:default}.qualification-perfect-value{display:block;min-height:20px;padding:3px 2px;color:var(--ink);font-size:10px;font-weight:900;font-variant-numeric:tabular-nums}.qualification-score-pp{min-width:48px;text-align:right;font-family:var(--display);font-size:10px;font-weight:900;color:var(--accent);font-variant-numeric:tabular-nums}.qualification-score-fields{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.qualification-score-field{font-size:7px}.qualification-score-field input{font-size:10px;min-height:20px;height:20px}.qualification-score-field input::placeholder{color:var(--muted);opacity:.8}@media(max-width:520px){.qualification-score-row{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 46px!important}.qualification-result-song strong{font-size:10px}.qualification-score-pp{font-size:9px}}.championship-management-save{display:flex;justify-content:flex-end;align-items:center;gap:10px;padding-top:14px;margin-top:16px;border-top:1px solid var(--line)}.championship-schedule-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.championship-schedule-grid .field input{font-size:10px;min-height:28px;height:28px;padding:3px 5px}.championship-schedule-grid .field{margin:0}.championship-schedule-grid label{font-size:9px;margin-bottom:2px}.championship-schedule-grid input{min-height:30px;height:30px;padding:4px 6px;font-size:10px}@media(max-width:520px){.championship-edit-grid{grid-template-columns:1fr}.championship-schedule-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.championship-edit-slot img{width:46px;height:46px;flex-basis:46px}}body.championship-url-editing .championship-edit-grid{display:grid!important}.championship-edit-grid{display:grid!important}.championship-edit-fields{grid-template-columns:repeat(3,minmax(0,1fr))}.championship-edit-fields .field{min-width:0}.championship-edit-fields input{width:100%;min-width:0}
/* Championship card alignment and label placement */
.championship-chart{height:104px;min-height:104px;max-height:104px;align-items:stretch;}
.championship-jacket{width:104px;height:104px;flex:0 0 104px;}.championship-difficulty-band{height:104px}
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&display=swap');
.championship-song-details{height:104px;min-height:0;justify-content:flex-start;padding:7px 9px;}
.championship-chart-source{position:absolute;top:6px;right:7px;z-index:3;align-self:auto;}
.championship-song-title{text-transform:uppercase;font-family:'Space Grotesk',sans-serif;font-weight:700}.champ-song-modal-info h2{;font-family:'Space Grotesk',sans-serif;font-weight:700}.championship-song-meta{ text-transform:none!important;font-weight:500}.championship-song-details{position:relative;justify-content:flex-start;padding:7px 9px 27px}.championship-song-title{text-transform:uppercase;letter-spacing:-.025em;font-family:'Space Grotesk',sans-serif;font-weight:700}.champ-song-modal-info h2{letter-spacing:-.025em;font-family:'Space Grotesk',sans-serif;font-weight:700}.championship-song-meta{ text-transform:none!important;font-weight:500}.championship-song-difficulty{position:absolute;right:9px;bottom:7px;margin:0;padding:0;font-family:'Red Hat Display',sans-serif;font-size:13px;font-weight:900;line-height:1;text-transform:none;white-space:nowrap}.championship-chart-static{cursor:default!important}.championship-chart-static:hover{filter:none}.championship-song-dialog .dialog-top{justify-content:flex-end}.championship-song-dialog #champSongDialogClose{font-size:0;background:transparent;color:transparent;width:31px;height:31px;padding:0}.championship-song-dialog #champSongDialogClose::before{content:''}
@media(max-width:760px){.championship-chart{height:88px;min-height:88px;max-height:88px}.championship-jacket{width:88px;height:88px;flex-basis:88px}.championship-difficulty-band{height:88px}.championship-song-details{height:88px;padding:7px 7px}}
@media(max-width:420px){.championship-chart{height:76px;min-height:76px;max-height:76px}.championship-jacket{width:76px;height:76px;flex-basis:76px}.championship-difficulty-band{height:76px}.championship-song-details{height:76px;padding:6px}.championship-chart-source{top:4px;right:5px;font-size:8px}}

/* Championship typography refinement */
.championship-song-title{font-size:clamp(16px,2.55vw,23px);line-height:1.04;letter-spacing:-.025em;font-family:'Space Grotesk',sans-serif;font-weight:700}
.champ-song-modal-info h2{font-size:clamp(25px,6.2vw,38px);line-height:1.02;letter-spacing:-.025em;font-family:'Space Grotesk',sans-serif;font-weight:700}
.championship-song-meta{font-size:11.5px;font-weight:600;line-height:1.18;gap:2px}
.championship-chart-source{font-size:10px;font-weight:900;padding:3px 7px}
.championship-song-difficulty{font-family:'Red Hat Display',sans-serif;font-size:12px;font-weight:800}
.championship-song-title{font-size:clamp(16px,2.55vw,23px);line-height:1.04;letter-spacing:-.025em;font-family:'Space Grotesk',sans-serif;font-weight:700}.champ-song-modal-info h2{font-size:clamp(25px,6.2vw,38px);line-height:1.02;letter-spacing:-.025em;font-family:'Space Grotesk',sans-serif;font-weight:700}.championship-song-meta{font-size:12px;font-weight:700;line-height:1.2}.championship-chart-source{font-size:10px;font-weight:900;letter-spacing:.055em}.champ-song-modal-info div{font-size:13px;font-weight:700}.champ-song-difficulty-buttons{gap:5px;overflow:hidden}.champ-song-difficulty-button{font-size:clamp(8px,2.4vw,11px);font-weight:900;min-height:30px;padding:4px 3px}
.champ-song-modal-info div{font-size:13px;font-weight:700;line-height:1.3}
.champ-song-difficulty-button{font-size:13px;font-weight:900}

#champEditionWorkspace>.admin-editor-block.always-open>.admin-editor-grid{display:grid!important}#champEditionWorkspace>.admin-editor-block.always-open>.form-actions{display:flex!important}.championship-song-difficulty{text-transform:none!important}
.championship-heading-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;min-width:0}.championship-year-select{-webkit-appearance:none;appearance:none;background-image:none;box-sizing:border-box;width:104px;min-width:104px;max-width:104px;height:42px;min-height:42px;padding:0 6px;border:1px solid var(--line);border-radius:6px;background-color:var(--surface);color:var(--ink);font-family:'Montserrat',sans-serif;font-size:18px;font-weight:900;letter-spacing:.045em;text-align:center;text-align-last:center}.championship-page-heading{gap:12px}.championship-page-heading>div:first-child{min-width:0}@media(max-width:600px){.championship-heading-actions{gap:6px}.championship-year-select{width:88px;min-width:88px;max-width:88px;height:42px;min-height:42px;padding:0 4px;font-size:17px;letter-spacing:.045em}}
.championship-season-card{position:relative}.championship-card-header{position:relative;display:block;width:100%;padding:0;border:0;background:transparent;color:inherit;text-align:left;cursor:pointer}.championship-card-header.has-timing{padding-right:0}.championship-card-timing{position:absolute;right:clamp(16px,3vw,28px);top:auto;bottom:clamp(16px,3vw,28px);max-width:calc(100% - 56px);margin:0;color:var(--season-accent);font-family:var(--display);font-size:12px;font-weight:800;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}.championship-card-timing .championship-countdown{margin:0;font-size:12px;line-height:1.2}.championship-card-header:after{content:'+';position:absolute;right:0;top:0;transform:none;color:var(--season-accent);font-size:23px;font-weight:900;line-height:1}.championship-card-header[aria-expanded=true]:after{content:'−'}.championship-card-header[aria-expanded=true]:after{content:'−'}.championship-card-details.hidden{display:none}.championship-season-card{padding:clamp(16px,3vw,28px);border:1px solid var(--season-border);background:var(--season-sheet);color:var(--season-ink);--season-sheet:#e5effb;--season-border:#b4cde8;--season-ink:#17385f;--season-accent:#2869ad}.championship-season-winter{--season-sheet:#e5effb;--season-border:#b4cde8;--season-ink:#17385f;--season-accent:#2869ad}.championship-season-spring{--season-sheet:#e7f3e5;--season-border:#b9d8b3;--season-ink:#24512d;--season-accent:#43874c}.championship-season-fall{--season-sheet:#f1e4df;--season-border:#d5b5a8;--season-ink:#5c3027;--season-accent:#AA260B}.championship-season-summer{--season-sheet:#faebd8;--season-border:#e9c79d;--season-ink:#75431c;--season-accent:#bd742b}.panel.championship-season-card.championship-season-ultimate{--season-sheet:#f0ebf8;--season-border:#cfc0e2;--season-ink:#35234f;--season-accent:#674EA7;background:var(--season-sheet);border-color:var(--season-border);color:var(--season-ink)}.championship-season-ultimate .championship-chart{background:#e5dcf2;color:#35234f;border-color:#cfc0e2}.championship-season-ultimate .championship-chart-source{background:#674EA7;color:#fff}.championship-season-ultimate .championship-ultimate-slot-winter{background:#e5effb;border-color:#b4cde8;color:#17385f}.championship-season-ultimate .championship-ultimate-slot-winter .championship-chart-source{background:#2869ad}.championship-season-ultimate .championship-ultimate-slot-spring{background:#e7f3e5;border-color:#b9d8b3;color:#24512d}.championship-season-ultimate .championship-ultimate-slot-spring .championship-chart-source{background:#43874c}.championship-season-ultimate .championship-ultimate-slot-summer{background:#faebd8;border-color:#e9c79d;color:#75431c}.championship-season-ultimate .championship-ultimate-slot-summer .championship-chart-source{background:#bd742b}.championship-season-ultimate .championship-ultimate-slot-fall{background:#f1e4df;border-color:#d5b5a8;color:#5c3027}.championship-season-ultimate .championship-ultimate-slot-fall .championship-chart-source{background:#8f4938}.championship-season-ultimate .championship-ultimate-slot-loved{background:#f8e5ec;border-color:#e7b8c8;color:#702d48}.championship-season-ultimate .championship-ultimate-slot-loved .championship-chart-source{background:#ad496c}.championship-season-ultimate .championship-ultimate-slot-ultimate{background:#f0ebf8;border-color:#cfc0e2;color:#35234f}.championship-season-ultimate .championship-ultimate-slot-ultimate .championship-chart-source{background:#674EA7}.championship-season-ultimate .championship-chart[data-phase="qualification"].championship-type-official{background:#d5edf0;border-color:#a9d6dc;color:#174e57}.championship-season-ultimate .championship-chart[data-phase="qualification"].championship-type-official .championship-chart-source{background:#176c78;color:#fff}.championship-season-ultimate .championship-chart[data-phase="qualification"].championship-type-custom{background:#f0d9e7;border-color:#dfb4ca;color:#55233f}.championship-season-ultimate .championship-chart[data-phase="qualification"].championship-type-custom .championship-chart-source{background:#9e4777;color:#fff}.championship-season-title{margin:0;color:var(--season-accent);font-family:var(--display);font-size:clamp(30px,5vw,46px);font-weight:900;line-height:1.05;letter-spacing:-.04em}.championship-season-theme{display:block;min-height:17px;margin-top:5px;color:var(--season-ink);font-size:13px;font-weight:700} .championship-card-edit-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}.championship-phase-edit-actions{flex-wrap:nowrap;align-items:center;gap:6px}.championship-phase-edit-actions .button{min-width:0;white-space:nowrap;padding-inline:8px}.championship-phase-edit-actions .championship-inline-set-button{margin-right:auto}.championship-results-participant-editor{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;margin-top:8px;padding:8px!important}.championship-results-participant-editor .qualification-user-heading{grid-column:1/-1;padding:0;margin:0}.championship-results-user-select{width:100%;max-width:none;min-width:0;height:30px;min-height:30px;padding:3px 8px;font-size:11px}.championship-results-participant-editor>.button{height:30px;min-height:30px;padding:0 9px;font-size:10px}.championship-results-participant-editor .admin-entry{padding:6px 8px}.championship-results-participant-editor .qualification-user-heading{display:flex;flex-direction:row;align-items:center;gap:8px}.championship-results-participant-editor .qualification-user-name{font-size:11px}.championship-results-participant-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(110px,.55fr) minmax(125px,.65fr) auto;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line)}.championship-results-participant-row .button{white-space:nowrap}@media(max-width:560px){.championship-results-participant-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr);}.championship-results-participant-row strong{grid-column:1/-1}}.championship-card-edit-actions .championship-edit-delete{margin-right:auto!important;border-color:var(--danger)!important;background:var(--danger)!important;color:#fff!important}.championship-card-edit-actions .button{min-width:64px;border-color:var(--season-accent);background:var(--season-accent);color:#fff}.championship-card-edit-actions .button:hover{filter:brightness(.92)}.championship-card-edit-actions .championship-edit-cancel{border-color:var(--season-border);background:var(--season-sheet);color:var(--season-accent)}.championship-card-edit-actions .championship-edit-cancel:hover{filter:brightness(.97)}.championship-season-card .championship-results-edit-cancel{border-color:var(--season-border);background:var(--season-sheet);color:var(--season-ink)}.championship-season-card .championship-results-edit-cancel:hover{filter:brightness(.97)}.championship-url-editor-grid{display:grid;gap:6px;margin:8px 0 16px}.championship-chart-edit-url{display:flex;flex:0 0 100%;align-items:center;gap:5px;min-width:0;padding:7px;background:var(--season-sheet);border-top:1px solid var(--season-border)}.championship-url-editor-row{display:flex;align-items:center;gap:5px;min-width:0}.championship-url-copy{width:32px;min-width:32px;height:32px;min-height:32px;padding:0;border:1px solid var(--season-border);border-radius:7px;background:var(--season-sheet);color:var(--season-accent);font-size:16px}.championship-url-input{width:100%;min-width:0;height:32px;min-height:32px;padding:5px 8px;border:1px solid var(--season-border);border-radius:5px;background:#fff;color:#222;font-size:10px}.championship-season-title:is(input){display:block;width:100%;padding:0;border:1px solid var(--season-border);border-radius:5px;background:var(--season-sheet);color:var(--season-accent);font:inherit;font-size:clamp(30px,5vw,46px);font-weight:900;line-height:1.05;letter-spacing:-.04em}.championship-season-theme:is(input){width:100%;padding:2px 0;border:0;border-bottom:1px solid var(--season-border);background:transparent;color:var(--season-ink);font:inherit;font-size:13px;font-weight:700}@media(max-width:1024px){#championshipPage>.page-heading{align-items:center;flex-wrap:nowrap}} .championship-inline-period{display:flex;align-items:center;gap:6px;margin:0 0 0 auto}.championship-date-control{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:112px;height:29px;padding:0 7px;border:1px solid var(--season-border);border-radius:5px;background:var(--season-sheet);color:var(--season-accent);font-size:10px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;cursor:pointer}.championship-date-control.championship-date-unset{border-color:var(--season-accent);background:var(--season-accent);color:#fff}.championship-date-display{pointer-events:none}.championship-date-native{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.championship-phase-heading>.championship-inline-period{margin-left:auto}.championship-spotlight .championship-inline-period{margin-left:auto}.championship-edit-group-date-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;margin:3px 0;border-bottom:1px solid var(--season-border);font-size:12px}.championship-group-date-actions{display:flex;align-items:center;gap:6px}.championship-group-name-editor{display:flex;align-items:center;gap:3px}.championship-group-letter{width:24px;padding:2px 3px;border:0;border-bottom:1px solid var(--season-border);border-radius:0;background:transparent;color:var(--season-accent);font:inherit;font-weight:800;text-align:center;text-transform:uppercase}.championship-group-manager{margin:8px 0 12px}.championship-group-manager-rows{display:grid;gap:2px}.championship-group-add{margin-left:auto;flex-shrink:0;border-color:var(--season-accent);background:var(--season-accent);color:#fff}.championship-spotlight .championship-date-control{border-color:var(--season-border);background:var(--season-sheet);color:var(--season-accent)}@media(max-width:480px){.championship-date-control{min-width:104px;font-size:9px}.championship-inline-period{gap:4px}}.championship-phase-section{margin-top:22px;padding-top:16px;border-top:1px solid var(--season-border)}.championship-phase-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.championship-phase-heading h3,.championship-spotlight h3{margin:0;color:var(--season-accent);font-family:var(--display);font-size:19px;font-weight:800}.championship-countdown{font-family:var(--display);font-size:16px;font-weight:800;color:var(--season-accent);font-variant-numeric:tabular-nums}.championship-setlist-toggle{margin-top:12px;border-color:var(--season-border);background:transparent;color:var(--season-accent)}.championship-public-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.championship-public-type{padding:10px 7px;border:1px solid var(--season-border);border-radius:5px;background:#ffffff55;color:var(--season-accent);font-size:10px;font-weight:900;text-align:center;letter-spacing:.03em}.championship-spotlight{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:18px;padding:0;border:0;border-radius:0;background:transparent}.championship-spotlight h3{margin:0;color:var(--season-accent);font-family:var(--display);font-size:19px;font-weight:800}.championship-spotlight .button{flex-shrink:0}.championship-spotlight .button.primary{border-color:var(--season-accent);background:var(--season-accent);color:#fff}.championship-discord-channel{margin-top:8px;color:var(--season-ink);font-size:11px;font-weight:700}.championship-season-card .championship-song-grid{margin-top:12px}.championship-season-card .championship-chart{border:1px solid var(--season-border)}.championship-season-card .championship-phase-section .championship-song-grid{grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:600px){.championship-public-list{grid-template-columns:repeat(2,minmax(0,1fr))}.championship-season-card .championship-phase-section .championship-song-grid{grid-template-columns:1fr}}
 .championship-skill-row{grid-template-columns:34px minmax(0,1fr) 28px minmax(42px,auto) auto!important;gap:8px!important;border-bottom-color:var(--season-border)!important}.championship-skill-user{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.championship-skill-user.rank-player-name{display:flex;align-items:center;gap:7px}.championship-skill-status{display:grid;place-items:center;min-height:26px;border-radius:7px;font-weight:800}.championship-skill-status[data-status="Q"]{background:var(--season-accent);color:#fff}.championship-skill-status[data-status="q"]{background:var(--season-border);color:var(--season-ink)}.championship-skill-user img{width:30px;height:30px;flex:none;border-radius:50%;object-fit:cover}.championship-skill-user span{min-width:0;overflow:hidden;text-overflow:ellipsis}.championship-skill-group{display:flex;align-items:center;justify-content:center;min-width:26px}.championship-group-picker{appearance:none;-webkit-appearance:none;background-image:none;width:30px;height:28px;min-height:28px;padding:0;border:1px solid var(--season-border);border-radius:10px;background-color:var(--season-sheet);color:var(--season-accent);font-size:11px;font-weight:800;text-align:center;text-align-last:center;cursor:pointer}.qualification-user-heading{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:2px;width:100%;padding-bottom:7px}.qualification-user-name{font-size:12px;font-weight:800;overflow-wrap:anywhere}.qualification-user-skill{flex-shrink:0;font-size:11px;font-weight:900;color:var(--accent)}.qualification-score-row{grid-template-columns:minmax(0,1.35fr) minmax(0,1.6fr) 54px!important;align-items:center}.championship-season-card .championship-results-participant-editor{background:var(--season-sheet);border-color:var(--season-border);color:var(--season-ink)}.championship-season-card .championship-skill-ranking,.championship-season-card .qualification-user-results,.championship-season-card .championship-results-participant-editor{background:var(--season-sheet)!important;border-color:var(--season-border)!important;color:var(--season-ink)!important}.championship-season-card .championship-skill-row{border-bottom-color:var(--season-border)!important}.championship-season-card .qualification-score-row{border-top-color:var(--season-border)!important}.championship-season-card .qualification-user-heading{display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:8px;width:100%;padding-bottom:7px}.championship-season-card .qualification-user-name{min-width:0;flex:1;font-size:12px;font-weight:800;overflow-wrap:anywhere}.championship-season-card .qualification-user-skill{flex:0 0 auto;white-space:nowrap;color:var(--accent)}.championship-season-card .championship-results-inline-remove{flex:0 0 auto;margin-left:auto}.championship-season-card .championship-results-participant-editor .button{border-color:var(--season-border);background:var(--season-sheet);color:var(--season-accent)}.championship-season-card .championship-results-participant-editor .qualification-user-results{background:var(--season-sheet);border:1px solid var(--season-border);border-radius:6px;padding:8px}.championship-season-card .championship-results-participant-editor .qualification-score-row{border-top-color:var(--season-border)!important}.championship-season-card .championship-skill-row{border-bottom-color:var(--season-border)!important}.championship-season-card .qualification-score-row{border-top-color:var(--season-border)!important}.championship-season-card .qualification-result-song img.championship-qualification-jacket{display:block;width:38px!important;height:38px!important;min-width:38px;max-width:38px;flex:0 0 38px!important;object-fit:cover;border-radius:5px}.championship-season-card .qualification-result-song-info{min-width:0;max-width:100%}
/* Keep the performance list on the edition palette even in dark mode. */
.championship-season-card .championship-performance-list{
 display:grid;gap:5px;margin-top:6px;color:var(--season-ink);
 --surface:color-mix(in srgb,var(--season-sheet) 65%,white);
 --surface3:var(--season-sheet);--line:var(--season-border);--ink:var(--season-ink);
 --muted:color-mix(in srgb,var(--season-ink) 80%,var(--season-accent));
 --accent:color-mix(in srgb,var(--season-accent) 35%,var(--season-ink));
 --accent-soft:var(--season-sheet)
}
.championship-season-card .qualification-user-skill{color:color-mix(in srgb,var(--season-accent) 40%,var(--season-ink))}.championship-season-card .qualification-user-skill,.championship-season-card .championship-skill-value{font-size:20px;font-weight:900;color:var(--season-accent)}.championship-season-card .championship-skill-group{font-size:19px;font-weight:900;color:var(--season-ink)}.championship-season-card .championship-group-picker{font-size:17px;font-weight:900}
.championship-performance-list .championship-result-performance-details{padding-top:7px}

.championship-season-card .championship-results-participant-editor,.championship-season-card .qualification-user-results{background:var(--season-sheet)!important;border-color:var(--season-border)!important;color:var(--season-ink)!important}.championship-season-card .championship-results-participant-editor .button{border-color:var(--line);background:var(--surface);color:var(--ink)}
/* Championship URL editor control alignment */
.championship-url-editor-grid{align-items:end;}
.championship-url-slot{display:grid!important;grid-template-columns:29px minmax(0,1fr);grid-template-rows:29px 29px;column-gap:5px;row-gap:4px;align-items:stretch;align-self:end;height:62px;min-height:62px;width:100%;min-width:0;}
.championship-url-slot .championship-url-clear{grid-column:1;grid-row:1;}
.championship-url-slot .championship-url-paste{grid-column:1;grid-row:2;}
.championship-url-slot .championship-url-reset{grid-column:2;grid-row:1;justify-self:start;}
.championship-url-slot .championship-url-input{grid-column:2;grid-row:2;width:100%;height:29px;min-height:29px;max-height:29px;align-self:stretch;box-sizing:border-box;padding:5px 8px;border:1px solid #c9c9c9;border-radius:5px;background:#fff;color:#222;font-size:10px;}
.championship-url-slot button{display:inline-flex;align-items:center;justify-content:center;width:29px;min-width:29px;height:29px;min-height:29px;padding:0;border:1px solid currentColor;border-radius:4px;background:color-mix(in srgb,currentColor 13%,transparent);color:inherit;cursor:pointer;}
.championship-url-slot .championship-url-clear{grid-column:1;grid-row:1;border-radius:3px;}
.championship-url-slot .championship-url-reset{width:auto;min-width:29px;padding:0 9px;font-size:10px;font-weight:800;}
.championship-url-slot:not(:has(.championship-url-paste)) .championship-url-reset{grid-column:1;grid-row:1;}
.championship-url-slot:not(:has(.championship-url-paste)) .championship-url-clear{grid-column:1;grid-row:2;}
.championship-url-slot:not(:has(.championship-url-paste)) .championship-url-input{grid-column:2;grid-row:2;}
.championship-url-slot button:hover{filter:brightness(.94);}

.performance-song-title,.performance-detail-title,.championship-song-title,.champ-song-modal-info h2,.championship-result-performance-title,.qualification-result-song-info strong{font-family:'Space Grotesk',sans-serif;font-weight:700}
.round-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.round-fields input{width:100%;min-width:0}.group-results>summary{font-size:16px;font-weight:800}
.group-round-tabs{display:grid;gap:4px;margin:12px 0}
.group-round-tab{display:block;width:100%;text-align:left;font:inherit;font-weight:700;font-size:14px;line-height:1.45;overflow-wrap:anywhere;white-space:normal;color:inherit;background:transparent;border:0;border-left:4px solid transparent;padding:8px 10px;border-radius:4px;cursor:pointer}
.group-round-tab time{display:inline-block;white-space:nowrap}
.group-round-tab[aria-selected=true]{border-left-color:var(--accent);background:color-mix(in srgb,var(--accent) 10%,var(--surface));color:var(--accent)}
.group-round-tab:hover{background:var(--surface)}
.group-rewind{font-size:11px;color:var(--muted);padding:4px 2px 6px;font-variant-numeric:tabular-nums}
.group-round[hidden]{display:none}
.group-round .group-play{margin-top:8px}
.group-play>.championship-result-performance-summary{grid-template-columns:84px minmax(0,1fr) auto}
.group-play .championship-result-performance-info{gap:2px}
.group-play .championship-result-full-combo{font-size:12px}
.group-play .round-fields{margin:8px 0}
@media(max-width:600px){.group-play>.championship-result-performance-summary{grid-template-columns:70px minmax(0,1fr) auto}.group-round-tab{font-size:13px}}

.championship-season-card .championship-results-heading{font-size:22px;line-height:1.2;color:var(--season-ink);margin:20px 0 12px}.championship-season-card .group-results>summary{font-size:18px}.championship-season-card .championship-results-users,.championship-season-card .championship-round-results,.championship-season-card .group-results,.championship-season-card .championship-group,.championship-season-card .championship-phase{border-color:var(--season-border)}.championship-season-card .championship-card-edit-actions{border-top:0!important}.championship-season-card .championship-results-participant-editor,.championship-season-card .qualification-user-results{border-color:var(--season-border)!important}
.championship-standard-row{display:flex;align-items:center;gap:8px;margin:6px 0;color:var(--season-ink);font-weight:700}.championship-standard-row input{width:110px;margin-left:auto;background:var(--season-sheet)!important;color:var(--season-ink)!important;border:1px solid var(--season-border)!important;border-radius:8px;font-weight:700}
.championship-standards .qs-toggle{margin-left:auto;background:transparent;color:inherit;font:inherit;border:0;box-shadow:none;padding:0 6px;min-height:0;cursor:pointer}
.qs-panel{color:var(--season-ink);font-size:13px;container-type:inline-size}
.qs-chart{padding:9px 0;border-top:1px solid var(--season-border)}
.qs-head,.qs-options:not([hidden]){display:flex;align-items:center;gap:6px}
.qs-head strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.qs-options:not([hidden]){flex-wrap:wrap;justify-content:flex-end;margin-top:6px}
.qs-panel button.qs-diff{color:white;opacity:1;font-size:11px;font-weight:800;border:0;border-radius:9px;padding:5px 8px;min-height:29px;white-space:nowrap;width:auto}
.qs-head button.qs-diff[aria-expanded]:after{content:' ▾'}
.qs-fields{display:grid;grid-template-columns:1fr 1fr .85fr .85fr .8fr 1.1fr 1fr;gap:clamp(2px,1cqi,7px);margin-top:5px;text-align:center}
.qs-fields>*{min-width:0;display:grid;gap:3px;font-size:clamp(9px,3cqi,12px);font-weight:700;color:inherit}
.qs-panel .qs-fields input{appearance:textfield;box-sizing:border-box;width:100%;min-width:0;padding:0;height:34px;border:0;border-radius:8px;text-align:center;background:#ffffffbf;color:var(--season-ink);font:inherit;font-size:clamp(10px,3.35cqi,14px)}
.qs-fields input::-webkit-inner-spin-button,.qs-fields input::-webkit-outer-spin-button{appearance:none;margin:0}
.qs-pp,.qs-total{font-weight:900;color:#a52e67;font-variant-numeric:tabular-nums}
.qs-pp{line-height:34px;font-size:clamp(11px,3.7cqi,16px)}
.qs-total{display:block;text-align:right;padding-bottom:8px}
.championship-standards{margin:12px 0}.group-reset-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.group-reset-actions:empty{display:none}.championship-qualification-stats{display:grid;gap:4px;margin:8px 0;color:var(--season-ink);font-size:12px}.championship-results-card>:last-child{border-bottom:0!important}.championship-results-card>.championship-card-edit-actions{border:0!important}.championship-results-card>:has(+.championship-card-edit-actions){border-bottom:0!important}${songStyle}
 .bottom-nav{grid-template-columns:repeat(7,minmax(0,1fr))!important;gap:2px}.bottom-tab{min-width:0;padding:2px 0}
#homePage>.panel{background:transparent;border:0;padding:0;box-shadow:none}
#homePage #personalContent{display:grid;gap:12px}#homePage #personalContent.hidden{display:none}
#homePage .home-profile{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--surface2);border:0}
.home-profile h2{margin:0;font-size:clamp(20px,4vw,30px)}.home-profile p{margin:3px 0}
#personalHomeDetails{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}
#personalHomeDetails>.panel{margin:0;min-width:0}#personalHomeDetails>.panel:not(.championship-season-card){background:var(--surface2);border:0}#personalHomeDetails>.panel.championship-season-card{background:var(--season-sheet);border:1px solid var(--season-border);color:var(--season-ink);padding:clamp(16px,3vw,28px)}#personalHomeDetails>.championship-season-card h3,#personalHomeDetails>.championship-season-card p{color:var(--season-ink)}#personalHomeDetails>.championship-season-card .home-edition-phase{color:var(--season-accent);font-weight:700}
#personalFavorites{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px;margin-top:10px}
.favorite-tier-heading{display:flex;align-items:center;gap:8px;margin:12px 0 4px;padding:6px 0;border-bottom:1px solid var(--border)}.home-favorite select{max-width:90px;font-size:12px}.home-favorite{display:flex;align-items:center;gap:8px;background:var(--surface2);border-radius:5px;min-width:0;overflow:hidden;padding-right:6px}
.home-favorite img{width:52px;height:52px;object-fit:cover;flex:none}.home-favorite-rank{font-weight:800;font-variant-numeric:tabular-nums;color:var(--muted);font-size:12px}
.home-favorite a{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.home-favorite button{padding:2px 5px;min-width:0}
#personalScoreList,.public-b39-list{display:grid;gap:6px;margin-top:8px} .public-b39-list{max-height:420px;overflow:auto;overscroll-behavior:contain} #personalScoreList{max-height:none;overflow:visible}#personalScoreList>.panel{margin:0;padding:9px;background:var(--surface2);border:0}#personalScoreList p{margin:3px 0;font-size:12px}
@media(max-width:480px){#personalHomeDetails{gap:6px}#personalHomeDetails>.panel,#personalHomeDetails>.panel.championship-season-card{padding:10px;overflow-wrap:anywhere}#personalHomeDetails>.championship-season-card .home-edition-phase{font-size:14px}#personalFavorites{grid-template-columns:1fr}}
#sorterKind{background:var(--surface2);color:var(--accent);border:0;border-radius:6px;font-weight:800;min-width:100px;padding:7px 12px} #personalScoreGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:5px;max-height:65vh;overflow:auto;margin-top:8px}.score-jacket{border:0;background:transparent;padding:0;cursor:pointer;aspect-ratio:1}.score-jacket img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px}#personalScoreDialog{width:min(94vw,480px);max-height:90vh;overflow:auto}#personalScoreDialog .form-actions{flex-wrap:wrap}#personalScoreDialog .field{min-width:65px}#personalScoreForm>.form-actions:nth-of-type(2){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.score-jacket{position:relative;min-width:0;aspect-ratio:1;text-align:left}.personal-score-imports{display:flex;flex-wrap:nowrap;gap:6px;margin:6px 0}.personal-score-imports>.button,.personal-score-imports>.scp-picker{flex:1;min-width:0;min-height:38px}#personalPhotoReview{width:min(94vw,560px);max-height:90dvh;overflow:auto;border:1px solid var(--border,#444);border-radius:16px;padding:14px;background:var(--panel,#1d232c);color:inherit}#personalPhotoReview>.form-actions{display:flex;justify-content:space-between;align-items:center;margin:0}#personalPhotoReview h2{font-size:18px;margin:0}#personalPhotoResults{display:grid;gap:12px}#personalPhotoResults [hidden]{display:none!important}#personalPhotoResults>section{display:grid;gap:8px;padding:12px;border:1px solid var(--border,#444);border-radius:12px}#personalPhotoResults p{margin:0;overflow-wrap:anywhere}#personalPhotoResults input:not([type=checkbox]),#personalPhotoResults select,#personalPhotoResults textarea{width:100%;min-width:0;box-sizing:border-box;border-radius:8px;padding:8px;font:inherit}#personalPhotoResults label{display:grid;gap:4px;font-size:12px}#personalPhotoResults .personal-score-input-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#personalPhotoResults canvas{display:block;width:100%;height:auto;border-radius:8px}#personalPhotoResults pre{font-size:11px;max-height:100px;overflow:auto}.personal-score-imports .button{flex:1;min-width:0;font-size:12px;padding:7px 8px;white-space:normal;line-height:1.15}.personal-score-imports .button.hidden{display:none}.scp-picker{position:relative;display:flex;flex:1;min-width:0}.scp-picker input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0;min-width:0}.scp-picker input:disabled{pointer-events:none}.scp-picker:focus-within .button{outline:2px solid var(--accent);outline-offset:2px}#scpProgress:not([hidden]){display:block;width:100%;height:12px;margin:10px 0 4px;accent-color:var(--accent)}.personal-score-import-status{margin:4px 0;font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}.personal-score-import-status:empty{display:none}.score-jacket-level{position:absolute;top:3px;right:3px;background:var(--surface);color:var(--ink);padding:2px 6px;border-radius:4px;font-weight:900}#personalScoreGrid{grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:7px}.score-jacket:focus-visible{outline:2px solid var(--accent);outline-offset:2px}#personalHomeDetails>.panel.championship-season-card{background:var(--season-sheet);border-left:5px solid var(--season-accent)}#personalHomeDetails>.championship-season-card .home-edition-phase{font-size:clamp(16px,3vw,23px);font-weight:900;line-height:1.15;margin:9px 0 5px} .pp-song-picker{position:relative;margin:0 0 12px}.pp-song-searchline{display:flex;gap:7px;align-items:center}.pp-song-searchline input{flex:1;min-width:0;width:100%}.pp-song-results{position:absolute;z-index:20;top:66px;left:0;right:0;background:var(--surface);border:1px solid var(--line);border-radius:8px;max-height:300px;overflow:auto;box-shadow:0 10px 24px #0002;padding:4px}.pp-song-result{display:flex;align-items:center;gap:9px;width:100%;text-align:left;background:transparent;color:var(--ink);border:0;padding:5px;border-radius:4px;cursor:pointer}.pp-song-result:hover,.pp-song-result:focus-visible{background:var(--surface2)}.pp-song-result img{height:42px;width:42px;object-fit:cover;border-radius:4px;flex:none}.pp-song-result small{display:block}.pp-song-selected{display:flex;gap:10px;align-items:center;margin-top:8px;background:var(--surface2);padding:6px;border-radius:6px}.pp-song-selected img{width:64px;height:64px;object-fit:cover;border-radius:4px;flex:none}.pp-song-selected strong{font-family:var(--display);font-size:17px}.pp-song-picker .status:empty{display:none}.sorter-pair{display:grid;grid-template-columns:repeat(2,minmax(0,180px));justify-content:center;gap:10px}.sorter-pair.sorter-single{grid-template-columns:minmax(0,180px)}.sorter-choose{width:100%;margin-top:4px;min-height:48px;height:48px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;white-space:normal;line-height:1.2}.favorite-toolbar{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:5px}.favorite-toolbar>*{min-width:0!important;height:36px;padding:4px 5px!important;font-size:12px!important}.favorite-toolbar>.hidden{display:none}#songSorter .form-actions>.button{min-width:78px;height:36px;font-size:12px;padding:4px 8px}.home-favorite-rank:not(:empty){color:var(--ink);font-size:14px}.sorter-song-title{font-size:13px;font-weight:800;display:block;text-align:center;overflow-wrap:anywhere;margin:4px 0}.sorter-tier-buttons{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;max-width:380px;margin:10px auto}.sorter-tier-badge{display:inline-flex;align-items:center;justify-content:center;background:var(--tier-bg,var(--surface2));color:var(--tier-ink,var(--ink));border:0;border-radius:5px;font-weight:900;font-family:var(--display);padding:4px 8px;min-width:30px;font-size:12px}.sorter-tier-buttons .sorter-tier-badge{font-size:18px;min-height:44px;cursor:pointer}.sorter-tier-badge[data-tier="SSS"],.popular-song-row[data-tier="SSS"],.favorite-tier-filters button[data-tier="SSS"],.favorite-song-card[data-tier="SSS"],.favorite-tier-heading[data-tier="SSS"],.music-now-playing[data-tier="SSS"]{--tier-bg:linear-gradient(120deg,#f8c5dd 0%,#ffdec6 55%,#fff0ab 100%);--tier-ink:#803d60;box-shadow:inset 0 0 0 1px #dca4bc,inset 0 1px 0 #fff8;letter-spacing:.02em}.sorter-tier-badge[data-tier="SS"],.popular-song-row[data-tier="SS"],.favorite-tier-filters button[data-tier="SS"],.favorite-song-card[data-tier="SS"],.favorite-tier-heading[data-tier="SS"],.music-now-playing[data-tier="SS"]{--tier-bg:#f5b5d5;--tier-ink:#8b365f}.sorter-tier-badge[data-tier="S"],.popular-song-row[data-tier="S"],.favorite-tier-filters button[data-tier="S"],.favorite-song-card[data-tier="S"],.favorite-tier-heading[data-tier="S"],.music-now-playing[data-tier="S"]{--tier-bg:#f8cfaa;--tier-ink:#914515}.sorter-tier-badge[data-tier="A"],.popular-song-row[data-tier="A"],.favorite-tier-filters button[data-tier="A"],.favorite-song-card[data-tier="A"],.favorite-tier-heading[data-tier="A"],.music-now-playing[data-tier="A"]{--tier-bg:#f2b5b5;--tier-ink:#962d3e}.sorter-tier-badge[data-tier="B"],.popular-song-row[data-tier="B"],.favorite-tier-filters button[data-tier="B"],.favorite-song-card[data-tier="B"],.favorite-tier-heading[data-tier="B"],.music-now-playing[data-tier="B"]{--tier-bg:#b9d6f6;--tier-ink:#285989}.sorter-tier-badge[data-tier="C"],.popular-song-row[data-tier="C"],.favorite-tier-filters button[data-tier="C"],.favorite-song-card[data-tier="C"],.favorite-tier-heading[data-tier="C"],.music-now-playing[data-tier="C"]{--tier-bg:#bfe3b4;--tier-ink:#326d39}.sorter-tier-badge[data-tier="D"],.popular-song-row[data-tier="D"],.favorite-tier-filters button[data-tier="D"],.favorite-song-card[data-tier="D"],.favorite-tier-heading[data-tier="D"],.music-now-playing[data-tier="D"]{--tier-bg:#f7e3a0;--tier-ink:#806011}.sorter-tier-badge[data-tier="E"],.popular-song-row[data-tier="E"],.favorite-tier-filters button[data-tier="E"],.favorite-song-card[data-tier="E"],.favorite-tier-heading[data-tier="E"],.music-now-playing[data-tier="E"]{--tier-bg:#d8c6ed;--tier-ink:#694591}.sorter-tier-buttons .sorter-tier-badge:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.sorter-tier-buttons.hidden{display:none} #ppResultPanel{margin-top:10px;padding:12px;background:var(--surface2);border:0}.pp-result-header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.pp-result-header .pp-result{font-size:clamp(29px,6vw,42px);line-height:1;font-weight:900;white-space:nowrap;letter-spacing:-.03em}.pp-result-header .pp-result-grade{background:var(--surface);color:var(--accent);padding:5px 8px;border-radius:5px;letter-spacing:.025em;white-space:nowrap}.pp-compact-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.pp-compact-stat{display:flex;flex-direction:column;justify-content:center;gap:1px;padding:5px 7px;background:var(--surface);border-radius:5px;min-width:0}.pp-compact-stat span{font-size:10px;font-weight:700;color:var(--muted);white-space:nowrap}.pp-compact-stat strong{font-family:var(--display);font-size:clamp(12px,3vw,16px);font-weight:900;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}.personal-score-tools{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,.9fr) minmax(0,1.4fr);gap:5px;margin:9px 0;align-items:center}.personal-score-tools select,.personal-score-tools input{width:100%;min-width:0;min-height:35px;height:35px;padding:5px 7px;border:0;border-radius:6px;background:var(--surface2);color:var(--ink);font-family:var(--display);font-size:clamp(10px,2.7vw,13px);font-weight:800;text-overflow:ellipsis}.personal-score-tools select{color:var(--accent);appearance:none;text-align:center}.personal-score-tools input{font-weight:600}.personal-score-tools :focus-visible{outline:2px solid var(--accent);outline-offset:1px}.score-jacket{position:relative;overflow:hidden;border-radius:5px}.score-jacket img{border-radius:5px}.score-jacket-level{left:0;top:0;right:auto;min-width:23px;min-height:22px;display:grid;place-items:center;padding:2px 6px;border-radius:4px 0 7px 0;background:var(--score-diff-bg);color:var(--score-diff-ink);font-family:var(--display);font-weight:900;font-size:clamp(13px,3.8vw,18px);line-height:1.05;box-shadow:0 1px 3px #0002}.score-jacket-level[data-diff="ez"],#personalScoreFilter[data-diff="ez"],.xx-levels b[data-diff="ez"]{--score-diff-bg:#a5c4f5;--score-diff-ink:#234a76}.score-jacket-level[data-diff="nm"],#personalScoreFilter[data-diff="nm"],.xx-levels b[data-diff="nm"]{--score-diff-bg:#b8d9a7;--score-diff-ink:#355c2c}.score-jacket-level[data-diff="hr"],#personalScoreFilter[data-diff="hr"],.xx-levels b[data-diff="hr"]{--score-diff-bg:#facd9d;--score-diff-ink:#8b481b}.score-jacket-level[data-diff="ex"],#personalScoreFilter[data-diff="ex"],.xx-levels b[data-diff="ex"]{--score-diff-bg:#e99999;--score-diff-ink:#742d35}.score-jacket-level[data-diff="ms"],#personalScoreFilter[data-diff="ms"],.xx-levels b[data-diff="ms"]{--score-diff-bg:#b6a7d5;--score-diff-ink:#4b356e}.score-jacket-level[data-diff="ap"],#personalScoreFilter[data-diff="ap"],.xx-levels b[data-diff="ap"]{--score-diff-bg:#d5a7bb;--score-diff-ink:#713e58}#personalScoreFilter[data-diff]:not([data-diff=""]){background:var(--score-diff-bg);color:var(--score-diff-ink)}#personalFavorites{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:5px;max-height:62vh;overflow:auto;align-content:start;margin-top:5px;overscroll-behavior:contain}#personalFavorites.hidden{display:none}.home-favorite{min-height:52px;display:grid;grid-template-columns:36px 52px minmax(0,1fr) auto;gap:7px;align-items:center;padding:0 6px 0 0}.home-favorite-rank{font-family:var(--display);font-weight:900;text-align:center;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}.home-favorite img{width:52px;height:52px;object-fit:cover;border-radius:3px}.home-favorite-copy{min-width:0;display:grid;gap:1px}.home-favorite-copy a{display:block;color:var(--ink);font-size:14px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.home-favorite-version{font-size:10px;font-weight:600;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.home-favorite-version:empty{display:none}.home-favorite-actions{grid-column:2/-1;display:flex;gap:4px;padding-bottom:4px}.home-favorite-actions button{font-size:10px;padding:3px 6px}#favoriteOverviewStatus{font-size:11px;margin:5px 0}#personalFavorites .sorter-tier-badge{min-width:26px;padding:3px 5px} 
#personalScoreList{gap:4px} #personalScoreExpand{align-self:center;display:block;margin:10px auto 0}#personalScoreExpand.hidden{display:none}
.personal-result{display:grid;grid-template-columns:24px 54px minmax(0,1fr) auto;gap:7px;align-items:center;padding:6px 0;border-top:1px solid var(--line);min-width:0}.personal-result.no-rank{grid-template-columns:54px minmax(0,1fr) auto}.personal-result-rank{font-family:var(--display);font-size:11px;font-weight:900;color:var(--muted);text-align:center}.personal-result-jacket{position:relative;display:block;width:54px;height:54px;border-radius:4px;overflow:hidden}.personal-result-jacket img{display:block;width:100%;height:100%;object-fit:cover}.personal-result-status{position:absolute;left:4px;bottom:4px;width:11px;height:11px;box-sizing:border-box;transform:rotate(45deg);border:1.5px solid #fff;border-radius:2px;box-shadow:0 0 2px #172339,0 1px 3px #0006;pointer-events:none;background:#50576e}.personal-result-status[data-grade="ap"]{background:linear-gradient(135deg,#ff80c8 0%,#9d8cff 50%,#5ce6ff 100%)}.personal-result-status[data-grade="fc"]{background:#f598c8}.personal-result-status[data-grade="clear"]{background:#f6d05d}.personal-result-status[data-grade="pass"]{background:#69b8f5}.personal-result-status[data-grade="fail"]{background:#50576e}.personal-result-copy{min-width:0;display:grid;gap:3px}.personal-result-title{font-family:var(--display);font-size:13px;font-weight:800;line-height:1.15;overflow-wrap:anywhere}.personal-result-diff{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.personal-result-grade{font-size:9px;font-weight:900;color:var(--accent);white-space:nowrap}.personal-result-grade.grade-ap{color:var(--accent)}.personal-result-score{text-align:right;align-self:start;display:grid;gap:4px;justify-items:end;min-width:56px}.personal-result-score .qualification-score-pp{font-size:15px;white-space:nowrap}.personal-result-judgements{grid-column:2/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}.personal-result.no-rank .personal-result-judgements{grid-column:1/-1}.personal-result-stat{display:grid;text-align:center;gap:1px;background:var(--surface2);border-radius:4px;padding:3px 1px;min-width:0}.personal-result-stat small{font-size:8px;color:var(--muted);font-weight:700;white-space:nowrap}.personal-result-stat strong{font-family:var(--display);font-size:12px;line-height:1.1;font-variant-numeric:tabular-nums}.personal-result-meta{grid-column:2/-1;display:flex;align-items:center;gap:5px;flex-wrap:wrap;color:var(--muted);font-size:10px;overflow-wrap:anywhere}.personal-result.no-rank .personal-result-meta{grid-column:1/-1}.personal-result-actions{display:flex;gap:3px}.personal-result-action{background:transparent;border:0;color:var(--muted);padding:2px 6px;min-width:25px;min-height:25px;border-radius:4px;cursor:pointer;font-size:15px;line-height:1}.personal-result-action:hover,.personal-result-action:focus-visible{background:var(--surface2);color:var(--ink)}.personal-result-edit{grid-column:1/-1;display:grid;gap:5px}.personal-result-edit input,.personal-result-edit textarea{min-height:30px;font-size:12px;padding:5px}.personal-result-comment{grid-column:2/-1;font-size:11px;overflow-wrap:anywhere}.personal-result.no-rank .personal-result-comment{grid-column:1/-1}.personal-result-section-title{font-size:13px;margin:9px 0 2px;color:var(--muted)}.song-personal-best{margin:8px 0 12px}.song-personal-best h3{margin:0 0 3px;font-size:14px}.song-personal-best .personal-result{border-top:0}.song-personal-best[hidden]{display:none}
#personalScoreDialog{padding:12px;width:min(94vw,400px)}#personalScoreForm{display:grid;gap:7px}#personalScoreForm>.form-actions{justify-content:space-between;margin:0;align-items:center}#personalScoreForm h2{font-size:17px;line-height:1.2;margin:0;flex:1}#personalScoreForm .field{margin:0;gap:2px;min-width:0}#personalScoreForm .field label{font-size:11px;margin:0}#personalScoreForm input,#personalScoreForm select,#personalScoreForm textarea{min-height:30px;padding:4px 6px;font-size:13px}#personalScoreForm textarea{min-height:48px;resize:vertical}#personalScoreForm .personal-score-input-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}#personalScoreForm .personal-score-input-grid input{width:100%;text-align:center;font-family:var(--display);font-weight:800;min-height:33px;height:33px}#personalScoreForm .personal-score-input-grid label{text-align:center}#personalScoreForm .personal-score-input-grid input[aria-invalid="true"],.personal-result-card .personal-result-stat input[aria-invalid="true"]{color:#e44949;border-color:#e44949;outline-color:#e44949}#personalScoreForm .personal-score-diff-line{display:flex;align-items:end;gap:8px}#personalScoreForm .personal-score-diff-line .field{flex:1}#personalScoreNotes{margin:0 0 5px;font-size:11px;color:var(--muted);white-space:nowrap}#personalScoreForm>button[type=submit]{min-height:34px;padding:6px 10px}#personalScoreDialogStatus:empty{display:none}

.personal-result-card{border:1px solid var(--line);border-left:4px solid var(--result-diff);border-radius:8px;overflow:hidden;background:var(--surface2);margin:0}.personal-result-summary{list-style:none;display:grid;grid-template-columns:24px 54px minmax(0,1fr) auto;align-items:center;gap:7px;padding:5px 8px 5px 3px;cursor:pointer;min-height:64px}.personal-result-summary::-webkit-details-marker{display:none}.personal-result-summary.no-rank{grid-template-columns:54px minmax(0,1fr) auto;padding-left:6px}.personal-result-card[open] .personal-result-summary{border-bottom:1px solid var(--line)}.personal-result-band{display:inline-block;max-width:100%;width:fit-content;background:var(--result-diff);color:var(--result-ink);font-family:var(--display);font-size:10px;font-weight:900;border-radius:4px;padding:2px 6px;line-height:1.15;white-space:nowrap}.personal-result-summary .personal-result-title{font-size:14px}.personal-result-summary .personal-result-score{align-self:center;min-width:0}.personal-result-summary .qualification-score-pp{font-size:16px}.personal-result-body{padding:7px;display:grid;gap:6px;background:var(--surface)}.personal-result-body .personal-result-judgements,.personal-result-body .personal-result-meta,.personal-result-body .personal-result-comment{grid-column:auto}.personal-result-body .personal-result-stat{padding:3px 1px}.personal-result-stat input{min-width:0;max-width:100%;width:100%;padding:2px 0;height:24px;min-height:24px;font-family:var(--display);font-weight:800;font-size:12px;text-align:center;border:1px solid transparent;border-radius:3px;background:transparent;color:var(--ink);appearance:textfield;-moz-appearance:textfield}.personal-result-stat input::-webkit-inner-spin-button,.personal-result-stat input::-webkit-outer-spin-button{appearance:none;margin:0}.personal-result-stat input[readonly]{cursor:pointer}.personal-result-card.editing .personal-result-stat input{border-color:var(--line);background:var(--surface)}.personal-result-body .personal-result-meta{flex-wrap:nowrap;min-width:0}.personal-result-meta-text{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.personal-result-card .personal-result-actions{justify-content:flex-end;gap:2px;flex-shrink:0;margin-left:auto}.personal-result-meta .personal-result-action{padding:3px 4px;white-space:nowrap}.personal-result-meta .personal-result-replay{flex-shrink:0}.personal-result-card .personal-result-actions.hidden,.personal-result-edit.hidden{display:none}.personal-result-action{font-size:11px;font-weight:800;min-height:25px;padding:3px 7px}.personal-result-delete:hover{color:#c64e4e}.personal-result-replay{font-size:11px;font-weight:800;color:var(--accent);margin-left:auto}.personal-result-video{width:100%;max-height:300px;border-radius:6px;background:#111}.personal-result-body .status:empty{display:none}.personal-result-body .status{font-size:11px;margin:0}.favorite-tier-heading{grid-column:1/-1}
.favorite-list-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}.favorite-list-toolbar #favoriteOverviewStatus{flex:1;margin:0}.favorite-row-controls{display:flex;gap:3px;align-items:center}.favorite-row-controls select{max-width:60px;padding:4px 3px;min-height:25px;font-size:11px}.favorite-remove{display:grid;place-items:center;min-width:24px;min-height:24px;border:0;border-radius:4px;font-size:20px;line-height:1;background:transparent;color:var(--muted);cursor:pointer;padding:0}.favorite-remove:hover,.favorite-remove:focus-visible{color:#d34d55;background:var(--surface2)}#personalFavorites>p{grid-column:1/-1}.favorite-editing .home-favorite{grid-template-columns:36px 48px minmax(0,1fr) auto}.favorite-editing .home-favorite img{width:48px;height:48px}.favorite-editing .home-favorite-actions{justify-content:flex-end}
.favorite-comparison{margin-top:20px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--surface2)}.favorite-comparison h3{margin:0 0 10px;font-family:var(--display);font-weight:900;color:var(--accent)}.favorite-share{display:flex;align-items:center;gap:8px;margin:10px 0 2px;color:var(--muted);font-size:12px;line-height:1.35}.favorite-share input{accent-color:var(--accent);width:15px;height:15px;flex-shrink:0;margin:0}.favorite-compare-form{display:grid;gap:6px}.favorite-compare-select{width:100%;min-width:0;background:var(--surface);color:var(--accent);border:1px solid var(--line);border-radius:7px;padding:9px 10px;font:800 13px var(--display);cursor:pointer;text-overflow:ellipsis}.favorite-compare-select:focus-visible{outline:2px solid var(--accent);outline-offset:1px}.favorite-compare-select:disabled{opacity:.65;cursor:default}.favorite-compare-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:12px 0}.favorite-compare-stat{display:grid;gap:2px;justify-items:center;text-align:center;padding:8px 4px;background:var(--surface);border:1px solid var(--line);border-radius:7px;min-width:0}.favorite-compare-stat strong{font:900 19px var(--display);color:var(--accent)}.favorite-compare-stat span{font-size:10px;color:var(--muted);line-height:1.2}.favorite-compare-row{display:grid;grid-template-columns:42px minmax(0,1fr) 44px 44px;gap:6px;align-items:center;padding:5px;border:1px solid var(--line);border-radius:7px;background:var(--surface);margin-bottom:4px}.sorter-tier-badge:disabled{opacity:.5;cursor:not-allowed;filter:none}.favorite-compare-row{cursor:pointer;touch-action:pan-y}.favorite-compare-row[data-playing]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:var(--surface2)}.favorite-compare-row .favorite-compare-tier-picker,#musicTierPicker{appearance:none;-webkit-appearance:none;text-align:center;text-align-last:center}.favorite-compare-row .favorite-compare-tier-picker{width:100%;min-width:0;cursor:pointer;border:0;font:inherit;font-weight:800}#homePage:not([data-view="favorites"]) #musicCounts,#musicCounts:has(+ #personalFavoritesPanel.hidden){display:none!important}.music-counts{display:flex;justify-content:flex-end;margin:0 0 6px;padding:0 2px}.music-counts p{font-size:11px;color:var(--muted);margin:0;text-align:right}.music-counts [hidden]{display:none!important}#musicPopularList .popular-rating-strip{display:flex;overflow-x:auto;gap:8px;padding:8px 4px;white-space:nowrap}.popular-rating-strip[hidden]{display:none!important}.popular-rating-cell{display:flex;align-items:center;gap:5px;flex:none;font-size:12px}.music-popular-search{display:flex;align-items:center;gap:9px;padding:0 12px;margin:6px 0 10px;background:var(--surface2);border:1px solid var(--line);border-radius:9px;color:var(--muted)}.music-popular-search:focus-within{border-color:var(--accent)}.music-popular-search svg{flex:none}.music-popular-search input{appearance:none;min-width:0;width:100%;min-height:42px;padding:8px 0;border:0;background:transparent;color:var(--ink);font:inherit;font-size:16px;outline:none;box-shadow:none}.music-popular-search input::placeholder{color:var(--muted)}.popular-song-row{grid-template-columns:64px minmax(0,1fr) auto;gap:9px;padding:8px;min-height:80px;margin-bottom:6px;border-radius:9px}#musicPopularList .popular-cover{position:relative;width:64px;height:64px}#musicPopularList .popular-cover img{width:64px;height:64px;border-radius:5px}#musicPopularList .popular-cover .home-favorite-rank{position:absolute;top:3px;left:3px;padding:2px 4px;line-height:1.2;font-size:12px;min-width:0;min-height:0}#musicPopularList .popular-song-row[data-tier]{background:var(--tier-bg);border-color:color-mix(in srgb,var(--tier-ink) 24%,transparent);color:var(--tier-ink)}#musicPopularList .popular-song-row[data-playing]{box-shadow:inset 0 0 0 2px var(--tier-ink);border-color:var(--tier-ink)}#musicPopularList .popular-song-row[data-tier] strong{color:var(--tier-ink)}#musicPopularList .popular-song-row .popular-cover .home-favorite-rank{background:var(--tier-bg);color:var(--tier-ink);border:1px solid color-mix(in srgb,var(--tier-ink) 25%,transparent)}#musicPopularList .popular-song-row strong{font-size:15px;font-weight:900}#musicPopularList .popular-score{background:none;box-shadow:none;padding:0;min-width:0;min-height:64px;display:flex;align-items:center;font-size:clamp(23px,7vw,34px);font-weight:900;letter-spacing:-.04em;font-variant-numeric:tabular-nums;color:var(--tier-ink,var(--ink))}#musicPopularList .popular-score[data-tier="SSS"]{background:none;color:var(--tier-ink)}.favorite-compare-row img{width:42px;aspect-ratio:1;border-radius:4px;object-fit:cover}.favorite-compare-row .sorter-tier-badge{font-size:13px;padding:4px;text-align:center;min-height:28px;cursor:default}.favorite-compare-row strong{font-size:12px;overflow-wrap:anywhere;line-height:1.2}.favorite-compare-row .favorite-no-tier{color:var(--muted);background:var(--surface2)}.favorite-compare-heading{display:grid;grid-template-columns:minmax(0,1fr) 44px 44px;gap:6px;padding:0 5px;text-align:center;font-size:11px;font-weight:800;color:var(--muted);margin:10px 0 5px}.favorite-compare-heading span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.favorite-compare-heading span:first-child{text-align:left}.favorite-compare-more{width:100%;margin-top:5px}.favorite-compare-status{color:var(--muted);font-size:12px;margin:8px 0}.favorite-compare-retry{margin-top:6px}
#personalFavorites{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;align-items:stretch}
#personalFavorites.favorite-editing{grid-template-columns:minmax(0,1fr);gap:4px}
.favorite-editing .favorite-song-card{display:grid;grid-template-columns:48px minmax(0,1fr) auto 28px 28px;align-items:center;gap:6px;padding:4px}
.favorite-editing .favorite-jacket{width:48px;height:48px;aspect-ratio:1}.favorite-editing .favorite-jacket[data-playing="preview"]::before{display:none}.favorite-editing .favorite-song-card:has(.favorite-jacket[data-playing="preview"]){outline-color:var(--tier-ink,var(--accent));box-shadow:0 0 0 2px var(--tier-ink,var(--accent))}
.favorite-editing .favorite-card-info{text-align:left;padding:0}
.favorite-editing .favorite-card-controls{display:flex;align-items:center;gap:4px;padding:0;margin:0}
.favorite-editing .favorite-card-controls select{width:48px;min-height:36px}
.favorite-editing .favorite-card-controls button{width:36px;min-height:36px;touch-action:manipulation}
.favorite-editing .favorite-card-remove{position:static;grid-column:4;grid-row:1;background:transparent;color:inherit}
.favorite-editing .favorite-card-controls{grid-column:3;grid-row:1}
.favorite-editing .favorite-card-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
.favorite-editing .home-favorite-version:empty{display:none}
.favorite-editing .home-favorite-version{font-size:10px}
.favorite-editing .favorite-version-select{display:block;width:100%;max-width:180px;min-width:0;font-size:10px;padding:2px 3px;border:1px solid currentColor;border-radius:4px;background:var(--surface);color:var(--ink)}
#favoriteUnit{background:var(--surface2);color:var(--accent);border:0;border-radius:6px;font-weight:800;text-overflow:ellipsis}
.favorite-toolbar{grid-template-columns:minmax(0,3fr) minmax(0,2fr);align-items:center}.favorite-toolbar>#songSorterOpen{grid-area:1/1}.favorite-toolbar>#favoriteEditOrder{grid-area:1/2}.favorite-toolbar>#songSorterOpen.hidden{display:none!important}.favorite-toolbar>#songSorterOpen.hidden~#favoriteEditOrder{grid-area:1/1/2/3;width:100%}#homePage:not([data-view="favorites"]) #musicHeaderActions{display:none}#homePage[data-view="favorites"]>.page-heading{margin-bottom:4px;align-items:center;gap:6px}.music-header-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px;align-items:center}.music-header-actions #musicCounts{flex-basis:100%;margin:0}.favorite-toolbar{display:block!important}.favorite-toolbar #favoriteKindSwitch{display:grid;grid-template-columns:1.55fr .65fr 1fr 1.15fr;width:100%}#favoriteUnit{display:none!important}#musicSubtabs .rank-tab{min-height:44px;font-size:15px}#homePage:not([data-view='favorites']) #musicSubtabs,#musicSubtabs:has(+ #personalFavoritesPanel.hidden){display:none!important}#musicSubtabs:has(+ #personalFavoritesPanel.hidden){display:none!important}#favoriteUnitIcons .unit-filter{width:auto;min-width:36px;padding:0 7px;border-radius:12px}#favoriteUnitIcons .unit-filter[data-unit]{width:44px;padding:3px}#favoriteUnitIcons{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}#favoriteUnitIcons.hidden{display:none!important}#favoriteUnitIcons .unit-filter,#favoriteUnitIcons .unit-filter[data-unit]{width:100%;min-width:0;height:32px;box-sizing:border-box}#favoriteUnitIcons .favorite-vocalist-clear{justify-self:center}#favoriteUnitIcons .unit-filter img{width:100%;height:100%;object-fit:contain;border-radius:0}.favorite-tier-actions{display:flex;align-items:center;justify-content:flex-end;gap:5px;margin-left:auto;grid-column:1/-1}.favorite-tier-actions button{min-height:30px;font-size:11px;padding:3px 9px}.favorite-tier-actions .hidden{display:none!important}#musicSubtabs{margin-top:12px}#homePage[data-view='favorites']>.page-heading{min-height:38px}.music-header-actions button{width:88px;height:30px;font-size:11px;padding:3px 4px;position:relative}.music-header-actions .hidden{display:none!important}#songSorterOpen{position:relative}#songSorterOpen[data-unrated="true"]:after,.music-header-actions [data-unrated="true"]:after,[data-page="favorites"][data-unrated="true"]:after,[data-music-view="favorites"][data-unrated="true"]:after{content:'';position:absolute;top:2px;right:2px;width:7px;height:7px;border-radius:50%;background:#e53b46}.tab-icon,[data-music-view="favorites"],[data-page="favorites"]{position:relative}[data-page="favorites"][data-unrated="true"]:after{top:5px;right:5px;width:9px;height:9px;box-shadow:0 0 0 2px var(--accent);z-index:2}#songSorterOpen,[data-music-view="favorites"]{overflow:visible}#songSorterOpen[data-unrated="true"]:after,[data-music-view="favorites"][data-unrated="true"]:after{top:-3px;right:-3px;width:9px;height:9px;box-shadow:0 0 0 2px var(--accent);z-index:2}.favorite-toolbar>#favoriteKindSwitch{grid-area:1/1!important}.favorite-toolbar>#favoriteUnit{grid-area:1/2!important}.favorite-vocalist-clear{width:32px!important;height:32px!important;min-height:0!important;padding:0!important;font-size:15px!important;border-radius:50%!important}.favorite-toolbar>#sorterKind{display:none!important}.favorite-toolbar>#favoriteKindSwitch{grid-area:2/1;display:flex;align-items:center;gap:4px;padding:0!important}.favorite-toolbar>#favoriteUnit{grid-area:2/2;width:100%}.favorite-toolbar>#favoriteKindSwitch.hidden,.favorite-toolbar>#favoriteUnit.hidden{display:none!important}#favoriteKindSwitch .rank-tab{white-space:normal;line-height:1.15;padding-inline:3px}.favorite-kind-switch .rank-tab{min-width:0;min-height:24px;padding:2px 6px;font-size:11px;background:transparent;color:var(--muted);white-space:nowrap}.favorite-kind-switch .rank-tab.active{background:var(--surface2);color:var(--ink)}.favorite-kind-switch .rank-tab:disabled{opacity:.5;cursor:default}.favorite-vocalist-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;margin-top:7px;padding:6px 9px;border:0;border-radius:6px;background:var(--surface2);color:var(--accent);font:800 12px var(--display);cursor:pointer}.favorite-vocalist-toggle span:last-child{font-size:18px;line-height:1}.favorite-vocalist-filters.hidden{display:none}.favorite-vocalist-filters{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:9px 0 4px}.favorite-vocalist-filter{display:inline-flex;justify-content:center;align-items:center;gap:4px;width:32px;height:32px;min-height:0;padding:2px;border:1px solid var(--line);border-radius:50%;background:var(--surface2);color:var(--muted);cursor:pointer;overflow:hidden;font:800 10px var(--display)}.favorite-vocalist-filter img{width:26px;height:26px;object-fit:cover;border-radius:50%;display:block;opacity:.72}.favorite-vocalist-filter[aria-pressed="true"]{border:2px solid var(--accent);background:var(--surface);color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.favorite-vocalist-filter[aria-pressed="true"] img{opacity:1}.favorite-vocalist-filter:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.favorite-vocalist-filter.instrumental{box-sizing:border-box;flex:0 0 104px;width:104px;height:32px;padding:0 8px;border-radius:8px;font-size:11px}.favorite-vocalist-clear{min-height:29px;font-size:11px;padding:4px 7px}.favorite-vocalist-filter-fallback{font-size:9px;text-align:center;line-height:1.05;overflow-wrap:anywhere}
.favorite-drag-handle{grid-column:5;grid-row:1;touch-action:none;cursor:grab;background:transparent;color:inherit;border:0;padding:0;min-height:40px;font-size:20px}
.favorite-song-card.favorite-drop-before{outline:2px solid currentColor;outline-offset:-2px;box-shadow:inset 0 4px currentColor}
.favorite-song-card.favorite-drop-after{outline:2px solid currentColor;outline-offset:-2px;box-shadow:inset 0 -4px currentColor}
#personalFavorites .favorite-tier-heading{margin:12px 0 2px;padding:6px 0;border:0;border-radius:0;background:none;color:var(--ink);box-shadow:none;font-family:var(--display);gap:8px}#personalFavorites .favorite-tier-heading strong{font-size:30px;font-weight:900;line-height:1.15;color:var(--tier-bg,var(--ink));background:var(--tier-bg,var(--ink));background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}#personalFavorites .favorite-tier-heading .muted{font-size:13px;font-weight:600;color:var(--muted);opacity:1}
.favorite-song-card{position:relative;min-width:0;background:var(--tier-bg,var(--surface2));color:var(--tier-ink,var(--ink));border-radius:7px;overflow:hidden;display:flex;flex-direction:column}
.favorite-jacket[data-queue-feedback]::after{content:attr(data-queue-feedback);position:absolute;inset:auto 4px 4px;padding:5px 3px;border-radius:4px;background:var(--surface);color:var(--ink);font:800 11px var(--display);box-shadow:0 2px 6px #0003;pointer-events:none}.favorite-jacket{position:relative;display:block;width:100%;aspect-ratio:1;border:0;padding:0;background:var(--surface);cursor:pointer;touch-action:pan-y;user-select:none;-webkit-touch-callout:none;overflow:hidden}
.favorite-jacket img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
.favorite-jacket .home-favorite-rank{position:absolute;top:3px;left:3px;padding:2px 5px;background:var(--tier-bg,var(--surface));border-radius:4px;line-height:1.2;font-size:12px;color:var(--tier-ink,var(--ink));box-shadow:0 1px 3px #0003}
.favorite-jacket .home-favorite-rank:empty{display:none}
.favorite-card-remove{position:absolute;top:3px;right:3px;z-index:1;width:25px;height:25px;padding:0;border:0;border-radius:5px;background:var(--surface);color:var(--ink);font-size:19px;font-weight:800;line-height:1;cursor:pointer}.favorite-card-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:0 5px 5px;margin-top:auto}.favorite-card-controls select{grid-column:1/-1;width:100%;min-width:0;background:var(--tier-bg,var(--surface));color:var(--tier-ink,var(--ink));font-size:11px;text-align:center;padding:3px 4px;min-height:26px;border:1px solid currentColor;border-radius:4px}.favorite-card-controls button{min-width:0;border:1px solid currentColor;background:transparent;color:var(--tier-ink,var(--ink));font-size:13px;font-weight:800;border-radius:4px;min-height:27px;padding:3px;cursor:pointer}.favorite-card-controls button:disabled{opacity:.3;cursor:default}
.favorite-song-card .favorite-jacket[data-playing="preview"]::before,.favorite-song-card .favorite-jacket[data-playing="preview"]::after{display:none}.favorite-song-card .favorite-jacket[data-playing="preview"]{outline:none;box-shadow:none}.favorite-song-card:has(.favorite-jacket[data-playing="preview"]){outline:2px solid var(--tier-ink,var(--accent));outline-offset:0;box-shadow:0 0 0 2px var(--tier-ink,var(--accent))}.xx-preview-cover{position:relative;isolation:isolate}.xx-preview-cover[data-playing="preview"]::before{content:"";position:absolute;inset:0;border:3px solid var(--accent);box-shadow:inset 0 0 12px color-mix(in srgb,var(--accent) 45%,transparent);border-radius:inherit;pointer-events:none;z-index:5;box-sizing:border-box}.sorter-preview-jacket{border-radius:8px}.personal-replay-player{min-width:0}.personal-replay-player .sb-preview-box{margin:0}.personal-replay-heading{display:flex;align-items:center;justify-content:space-between;margin:3px 0 5px}.personal-replay-heading h3{margin:0;font-size:13px}
.favorite-card-info{display:block;padding:5px 5px 6px;min-width:0;text-decoration:none;text-align:center;color:var(--tier-ink,var(--ink))}
.favorite-card-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font-weight:800;font-size:clamp(10px,2.7vw,13px);line-height:1.2;height:2.4em}
.favorite-card-info .home-favorite-version{margin-top:2px;font-size:10px;color:inherit;opacity:.85}.favorite-card-info .home-favorite-version:empty{display:none}
.favorite-card-info:focus-visible,.favorite-jacket:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
@media(max-width:480px){#personalFavorites{gap:5px}.favorite-card-info{padding:4px 3px}.favorite-jacket .home-favorite-rank{font-size:10px;padding:2px 3px}}
.profile-avatar-wrap{position:relative;width:72px;height:72px;flex:none;border-radius:50%;background:var(--surface2)}#personalEditPanel{margin-top:12px}#personalNameForm{display:flex;align-items:end;gap:8px}#personalNameForm .field{flex:1;min-width:0}.admin-quick-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.admin-quick-link{display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 6px;border-radius:8px;color:#fff!important;text-decoration:none;font-weight:700;font-size:13px;text-align:center;min-width:0}.admin-quick-link img{width:18px;height:18px;flex:none}.admin-quick-link.cf{background:#c65c0b}.admin-quick-link.gh{background:#505761}.admin-quick-link.gs{background:#168447}.admin-quick-link:hover{filter:brightness(1.12)}.profile-main{flex-wrap:nowrap;align-items:center}.profile-name-wrap{flex:1;min-width:0}#personalName,#personalNameInput{font-family:"Red Hat Display",var(--display);font-size:28px;font-weight:800;line-height:36px;color:var(--accent);height:36px;margin:0;padding:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;box-sizing:border-box}#personalNameInput{border:0;border-radius:0;background:transparent;box-shadow:inset 0 -1px var(--accent);outline:none}#personalEditPanel{margin:0}#personalNameForm{display:block;margin:0} .home-profile #personalAvatarReset{display:none}.profile-editing #personalAvatarReset:not(.hidden){display:inline-flex}.profile-edit-actions{display:flex;align-items:center;gap:8px;min-height:32px}.profile-edit-actions #personalEditOpen{min-width:90px}#personalEditStatus:empty{display:none}.favorite-editing .favorite-version-select{background:transparent;color:var(--tier-ink,var(--ink));border-color:currentColor}.favorite-editing .favorite-version-select option{background:var(--surface);color:var(--ink)}.favorite-song-card .home-favorite-version{color:var(--tier-ink,var(--ink))}.personal-result-jacket{overflow:visible}.personal-result-jacket img{border-radius:4px}.personal-result-jacket{container-type:inline-size}.personal-result-jacket .score-jacket-level{z-index:1;font-size:16cqw;min-width:0;min-height:0;padding:3cqw 6cqw;line-height:1.1;border-radius:2px 0 4px 0}.personal-result-status{left:auto;top:auto;right:0;bottom:5px;width:11.3px;height:11.3px;transform:translate(50%,50%) rotate(45deg);border-color:#30354c;z-index:2}.personal-result-status[data-grade="pass"]{background:#f6d05d}.personal-result-status[data-grade="fail"]{background:#192d60}.personal-result-status[data-diff="ap"]{width:16px;height:16px;transform:translate(50%,50%);border:0;border-radius:0;box-shadow:none;background:#30354c;clip-path:polygon(0 0,50% 20%,100% 0,80% 50%,100% 100%,50% 80%,0 100%,20% 50%)}.personal-result-status[data-diff="ap"]::after{content:'';position:absolute;inset:2px;background:var(--status-fill,#192d60);clip-path:inherit}.personal-result-status[data-grade="pass"]{--status-fill:#f6d05d}.personal-result-status[data-grade="clear"]{--status-fill:#f6d05d}.personal-result-status[data-grade="fc"]{--status-fill:#f598c8}.personal-result-status[data-grade="ap"]{--status-fill:linear-gradient(135deg,#ff80c8,#9d8cff,#5ce6ff)}.personal-result-summary{column-gap:11px}.personal-score-header{display:flex;justify-content:space-between;align-items:flex-start}.personal-score-header #personalB39{color:var(--accent);font-family:var(--display);font-size:clamp(48px,10vw,64px);font-weight:900;line-height:1;margin:0}.personal-score-header small{color:var(--muted);font-size:11px}.personal-score-header #personalScoreOpen{border:1px solid var(--line);background:transparent;color:var(--ink);font-size:23px;line-height:1;min-width:34px;padding:5px 9px}.personal-other-attempts>summary{cursor:pointer}.personal-other-attempts>.personal-result-card{margin-top:4px}.xx-login-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%;margin-top:8px}.xx-login-options .button{width:100%;min-width:0;white-space:normal}.xx-login-options button[id$="HandleLogin"]{background:var(--accent);color:var(--surface)}#personalLogin{background:#5865f2;color:white}input[id$="LoginHandle"],#headerLoginSubmitHandle,#playerLoginButtonHandle{width:100%;box-sizing:border-box}.xx-sub-banner{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;background:var(--surface2);border-radius:8px;margin:8px 0}.personal-result-speed{display:block;color:var(--muted);font-size:11px;font-weight:600;line-height:1.2}.personal-result-constant{color:var(--muted);font-size:11px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}#siteDrawer{position:fixed;inset:0 auto 0 0;margin:0;padding:0;width:min(49vw,182px);height:100dvh;max-height:none;border:0;background:var(--accent);color:white;overscroll-behavior:contain}
#siteDrawer::backdrop{background:#090c1e85}
#siteDrawer nav.bottom-nav{position:static;display:flex;flex-direction:column;gap:4px;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom))}
#siteDrawer .bottom-tab{flex-direction:row;justify-content:flex-start;padding:0 8px;gap:8px;border-radius:12px;color:white;font:700 18px var(--display)}
#siteDrawer .bottom-tab span:last-child{font-size:16px}
#siteDrawer .bottom-tab:is(:hover,.active){background:#ffffff24;box-shadow:inset 3px 0 white}
@media(prefers-reduced-motion:no-preference){#siteDrawer[open]{animation:slideMenu .18s ease-out}@keyframes slideMenu{from{transform:translateX(-100%)}}}
#siteMenu{position:relative}#siteMenu.new-updates:after{content:'';position:absolute;top:6px;right:2px;width:8px;height:8px;border-radius:50%;background:#ff394f;box-shadow:0 0 0 2px var(--accent)}#siteDrawer .bottom-tab.new-updates:after{content:'';width:8px;height:8px;border-radius:50%;background:#ff394f;margin-left:auto;flex:none}
#siteMenu,#quickSettings{background:none;color:inherit;border:0;font:22px/1 var(--display);width:38px;min-height:42px;padding:0;cursor:pointer}
.topbar-inner{gap:6px}.topbar-inner .brand{margin-right:auto}.header-actions{gap:5px}
:root{--music-nav-height:env(safe-area-inset-bottom,0px)!important}
#homePage[data-view="favorites"] #personalScoresPanel,#homePage:not([data-view="favorites"]) #personalFavoritesPanel,#homePage:not([data-view="home"]) :is(#personalHomeDetails,#updatesPanel,#announcementsPanel,#judgmentChangesPanel,#personalContent,#resultArtPanel){display:none!important}
#catalogSettings .settings-hint{font-size:.8em;color:var(--muted);font-weight:400}#catalogSettings label{display:flex;gap:12px;align-items:center;justify-content:space-between;min-height:46px}
#catalogSettings input{width:20px;height:20px;accent-color:var(--accent)}
#catalogSettings select{width:auto;max-width:52%}
.public-user-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}.public-user-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:110px;padding:12px 6px;background:var(--surface2);color:var(--ink);border:1px solid var(--line);border-radius:10px;text-decoration:none;text-align:center;overflow-wrap:anywhere}.public-user-card img{width:64px;height:64px;border-radius:50%;object-fit:cover}.public-user-card strong{font-size:15px;display:block;width:100%;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:20px}.public-user-card{height:122px;box-sizing:border-box;min-width:0;overflow:hidden}.public-user-card img{flex:none}img[data-xx-user-handle],a[data-xx-user-handle] img{-webkit-touch-callout:none;user-select:none;-webkit-user-drag:none}.public-user-card:hover,.public-user-card:focus-visible{border-color:var(--accent);color:var(--accent)}#personalHomeDetails>.panel.ranked-home-card,#personalHomeDetails>.panel.championship-season-card{padding:10px 12px}#personalHomeDetails h3{margin:0 0 4px}#personalHomeDetails .ranked-home-value,#personalHomeDetails>.championship-season-card .home-edition-phase{margin:5px 0;font-size:clamp(16px,3vw,23px)}#personalHomeDetails p:last-child{margin-bottom:0}#announcementList p{margin:8px 0}.xx-release{display:flex;align-items:center;gap:10px;padding:7px 0;color:inherit;text-decoration:none}
.xx-release img{width:44px;height:44px;object-fit:cover;border-radius:8px}
.xx-release>span{display:grid;flex:1;min-width:0;gap:3px}
.xx-release small{display:flex;align-items:baseline;flex-wrap:wrap;gap:3px 8px}
.xx-levels{display:flex;margin-left:auto;gap:clamp(5px,1.8vw,10px);font-variant-numeric:tabular-nums}
.xx-levels b{color:color-mix(in srgb,var(--score-diff-ink) 25%,var(--score-diff-bg) 75%)}
html[data-theme="dark"] .xx-levels b{color:var(--score-diff-bg)}
.xx-release strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xx-release small{color:var(--muted);font-size:14px}.xx-release strong{font-size:17px}#personalHomeDetails>.ranked-home-card{background:var(--surface2);border-left:5px solid var(--accent);padding:clamp(16px,3vw,28px)}.ranked-home-card .ranked-home-value{font-size:clamp(19px,4vw,30px);font-weight:900;color:var(--accent);line-height:1.2;margin:9px 0}.ranked-home-card h3{color:var(--season-ink)}#personalHomeDetails>.ranked-home-card.championship-season-card{background:var(--season-sheet);border-left:5px solid var(--season-accent)}#personalHomeDetails .ranked-home-index{font-weight:700;font-variant-numeric:tabular-nums;margin:0}#personalHomeDetails .ranked-index-number{display:block;font-size:clamp(34px,8vw,60px);line-height:1;font-weight:900;color:var(--season-accent)}#personalHomeDetails .ranked-home-index{line-height:1.15}#personalHomeDetails .home-edition-name{display:block;font-size:clamp(19px,4vw,30px);line-height:1.1;font-weight:900}#personalHomeDetails .home-edition-label{display:block;margin-top:2px;font-size:clamp(20px,7vw,34px);line-height:1.05}#personalHomeDetails>.panel.championship-season-card{container-type:inline-size;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;gap:5px;padding:10px 12px}#personalHomeDetails>.panel.championship-season-card h3{margin:0;font-size:clamp(15px,9cqw,26px);line-height:1.1}#personalHomeDetails>.championship-season-card .home-edition-phase{margin:0;line-height:1.05}#personalHomeDetails .ranked-home-value{font-size:clamp(19px,12cqw,36px)}#personalHomeDetails .ranked-index-number{font-size:clamp(38px,28cqw,88px);line-height:.98}#personalHomeDetails .ranked-home-index{font-size:clamp(16px,10cqw,30px);margin:0}#personalHomeDetails .home-edition-name{font-size:clamp(12px,7cqw,22px);line-height:1.15;white-space:normal}#personalHomeDetails .home-edition-label{font-size:clamp(23px,15cqw,48px);font-weight:900;line-height:1.1;overflow-wrap:normal}#personalHomeDetails>.championship-season-card:not(.ranked-home-card)>p:last-child{font-size:clamp(17px,11cqw,32px);line-height:1.1;margin:0}#personalHomeDetails>.championship-season-card>p{margin:0}#personalHomeDetails>.championship-season-card:not(.ranked-home-card)>p:last-child{margin-top:auto;font-size:clamp(12px,7cqw,20px)}#personalHomeDetails>.panel.championship-season-card>h3{margin-bottom:auto}#personalHomeDetails>.championship-season-card:not(.ranked-home-card)>.home-edition-phase{margin-block:auto}#personalHomeDetails>.ranked-home-card>.ranked-home-index{margin-top:auto}.home-announcement{display:flex;flex-direction:column;align-items:flex-start;gap:4px;width:100%;text-align:left;background:var(--surface2);color:var(--ink);border:0;border-radius:8px;padding:12px;cursor:pointer}.home-announcement strong{font-size:17px}.home-announcement small{color:var(--muted)}#catalogSettings label{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0}#catalogSettings select{background:var(--surface2);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px 12px;max-width:55%}input[type=checkbox]:not([hidden]){appearance:none;-webkit-appearance:none;box-sizing:border-box;inline-size:1.15rem;min-inline-size:1.15rem;block-size:1.15rem;min-block-size:1.15rem;vertical-align:middle;border:2px solid var(--muted);border-radius:5px;padding:0;background:var(--surface2);cursor:pointer}
input[type=checkbox]:not([hidden]):checked{border-color:var(--accent);background:var(--accent) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3 8l3 3 7-7' fill='none' stroke='white' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat}
input[type=checkbox]:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
input[type=checkbox]:disabled{opacity:.55;cursor:default}
@media(forced-colors:active){input[type=checkbox]:not([hidden]){appearance:auto}}
#updateList{max-height:none;overflow:visible}#updateList p{padding:9px 0;margin:0;border-bottom:1px solid color-mix(in srgb,currentColor 12%,transparent)}
#personalFavorites{overflow-anchor:none;max-height:none;overflow:visible;overscroll-behavior:auto}
#artPreview{max-width:440px;aspect-ratio:16/9;background:var(--accent);border-radius:14px;overflow:hidden;margin:12px 0}
#artPreview img{width:100%;height:100%;object-fit:cover}
#resultArtPanel summary{font-weight:800;cursor:pointer}
.art-dialog{width:min(720px,94vw);max-height:90dvh;overflow:auto;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:18px}
.art-dialog>.form-actions{position:sticky;bottom:0;background:var(--surface);padding:10px 0;z-index:1}
.art-dialog::backdrop{background:#0009}.art-dialog h2{margin-top:0}.art-dialog canvas{display:block;width:100%;height:auto;border-radius:10px;background:var(--surface3)}.art-editor-grid{display:grid;grid-template-columns:2fr 1fr;gap:14px}.art-dialog label{display:block;margin:8px 0}.art-dialog input[type=range]{width:100%;accent-color:var(--accent)}.art-dialog .form-actions{position:sticky;bottom:0;background:var(--surface);padding:10px 0}
#artCardGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:8px;margin:12px 0}.art-game-card{background:var(--surface2);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:6px;min-width:0;cursor:pointer}button.art-game-card[aria-pressed=true]{position:relative;background:var(--accent);border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
button.art-game-card[aria-pressed=true]::after{content:'✓';position:absolute;top:6px;right:6px;display:grid;place-items:center;box-sizing:border-box;width:24px;height:24px;border:2px solid white;border-radius:50%;background:color-mix(in srgb,var(--accent) 72%,black);color:white;font:900 16px/1 system-ui;box-shadow:0 1px 4px #0006;pointer-events:none}
.art-game-card img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;display:block}.art-game-card .art-card-preview{display:block;width:100%;border:0;background:transparent;padding:0;cursor:zoom-in}.art-game-card .art-card-choose{width:100%;margin-top:5px;text-align:center;white-space:normal;height:auto;min-height:32px}.art-game-card span{display:block;font-size:12px;line-height:1.3;margin-top:4px;overflow-wrap:anywhere}
@media(max-width:520px){.art-editor-grid{grid-template-columns:1fr}.art-editor-grid section:last-child canvas{max-width:180px;margin:auto}}
${progressStyle}
select{color-scheme:light dark;background-color:var(--surface2);color:var(--ink);border:1px solid var(--line);border-radius:8px;font-family:var(--display);font-weight:700;accent-color:var(--accent)}select option,select optgroup{background:var(--surface2);color:var(--ink)}select:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.topbar.has-admin-sub{height:auto;padding:0;overflow:hidden}.topbar.has-admin-sub:after{bottom:auto;height:68px}@media(max-width:600px){.topbar.has-admin-sub:after{height:61px}}.topbar.has-admin-sub .topbar-inner{height:68px;padding:0 24px;box-sizing:border-box}.topbar.has-admin-sub .xx-sub-banner{position:relative;z-index:2;margin:0;border-radius:0;color:var(--ink);padding:4px 12px;min-height:26px;font-size:12px}.topbar.has-admin-sub .xx-sub-banner span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.topbar.has-admin-sub .xx-sub-banner button{flex:none;min-height:24px;padding:3px 8px;font-size:10px}@media(max-width:600px){.topbar.has-admin-sub .topbar-inner{height:61px;padding:0 11px}}
.castRow{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.castRow [aria-pressed=true]{background:var(--accent);color:white}
#charactersPage .music-popular-search{margin:12px 0}#characterViews .rank-tab{min-height:44px;font-size:15px}#characterBody .sorter-tier-buttons{width:100%}#characterBody .sorter-tier-buttons button[aria-pressed=true]{outline:2px solid var(--accent);outline-offset:-2px}
#characterGrid,.castGallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(138px,45%),1fr));gap:10px}
.castCard,#characterBody{display:flex;align-items:center;text-align:center;flex-direction:column;gap:8px}
.castCard{background:var(--surface2);color:var(--ink);border:1px solid transparent;border-radius:20px;padding:14px 6px;cursor:pointer;font:inherit}
.castCard:hover,.castCard:focus-visible{border-color:var(--accent)}
.castCard img{width:min(84px,100%);aspect-ratio:1;object-fit:contain}#characterGrid{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}#characterGrid .pjskCast{padding:4px;background:transparent;min-width:0}#characterGrid .pjskCast img{display:block;border-radius:50%;width:100%;max-width:84px;aspect-ratio:1;object-fit:cover;margin:auto}#characterGrid[data-game=hololive]{grid-template-columns:repeat(3,minmax(0,1fr))}.castCard{min-width:0;overflow-wrap:anywhere}.castCard.holoCast{padding:0;background:transparent;border-radius:12px}.castCard.holoCast img{display:block;width:100%;aspect-ratio:3/2;border-radius:999px;object-fit:cover}
.castCard b{color:var(--accent);margin-top:auto}
#characterProfile .castClose{display:flex;justify-content:flex-end;margin:0}#characterProfile .castClose button{border:0;background:transparent;color:var(--ink);font-size:28px;line-height:1;cursor:pointer;padding:4px 8px}#characterProfile{width:min(94vw,540px);max-height:88dvh;overflow:auto}
#characterBody :is(h2,h3,p){margin:0}
.castHero{width:100%;height:24vh;object-fit:contain}.holoProfileDialog{overflow:hidden!important;max-height:94dvh;padding:8px!important}.holoProfileDialog .castClose{display:none}.holoProfileDialog #characterBody{max-height:88dvh;overflow:hidden;gap:6px}.holoProfileDialog .holoPhoneFrame{width:100%;box-sizing:border-box;min-height:0;flex:1;overflow:hidden}.holoProfileDialog .holoPhonePanel{min-height:0;display:flex;flex-direction:column;max-height:76dvh;padding:10px 12px 0}.holoProfileDialog .holoProfileVideo{max-height:24dvh;flex-shrink:0;margin-bottom:8px}.holoProfileDialog .holoPhonePanel .castHero{min-height:0;height:32dvh;max-height:32dvh;flex-shrink:1}.holoProfileDialog .holoPhonePanel .holoSelectedCard{height:auto;max-height:28dvh}.holoProfileNav{display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px;flex-shrink:0}.holoProfileNav button{border:2px solid var(--holo-primary);color:var(--holo-primary);background:var(--panel);border-radius:24px;padding:8px 14px;font-weight:700}.holoProfileDialog .castGallery[hidden]{display:none}.holoProfileDialog .holoBrowsingCards .holoPhoneFrame{display:none}.holoProfileDialog .holoBrowsingCards .castGallery{overflow:auto;max-height:72dvh;width:100%}.holoOfficialCover{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;z-index:4}.holoPhoneFrame{position:relative;padding:10px;border:2px solid #fff9;border-radius:32px;background:color-mix(in srgb,var(--holo-primary) 30%,white);box-shadow:inset 0 0 0 3px #ffffff80,0 4px 16px #0002;overflow:hidden}.holoPhonePanel{position:relative;isolation:isolate;overflow:hidden;border-radius:23px;background:color-mix(in srgb,var(--holo-primary) 9%,white);padding:20px 14px 0;color:white;min-height:320px}.holoPhonePanel:before,.holoPhonePanel:after{content:'';position:absolute;z-index:-1;pointer-events:none}.holoPhonePanel:before{inset:-40% -30% 28% -30%;background:var(--holo-primary);border-radius:35% 45% 48% 42%;transform:rotate(-12deg)}.holoPhonePanel:after{width:60%;height:36%;right:-18%;top:-12%;border-radius:50%;background:var(--holo-secondary)}.holoPhonePanel .castHero{display:block;width:100%;height:clamp(240px,45vh,460px);object-fit:contain;object-position:center bottom}.holoProfileVideo{pointer-events:none;display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#0002;border:3px solid white;border-radius:16px;margin-bottom:16px}.holoProfileHeading{display:flex;align-items:center;justify-content:space-between;gap:8px}.holoProfileHeading>div:first-child{min-width:0;flex:1}.holoProfileHeading .sorter-tier-buttons{flex:none;margin:0}.holoProfileHeading .castTierSelect{min-width:64px;max-width:100px;padding:8px 12px;background:color-mix(in srgb,var(--holo-primary) 55%,white);color:#18202a;border:2px solid #fff9}.holoPhonePanel h2{margin:8px 0;color:white;font-size:clamp(22px,5vw,36px);font-weight:900;text-align:left}.holoPhonePanel strong{display:block;text-align:left;letter-spacing:2px}.castTierSelect{appearance:none;-webkit-appearance:none;background-image:none;text-align:center;border-radius:12px;padding:8px 20px;min-width:100px;font-weight:700;color:inherit;background-color:var(--panel);border:1px solid currentColor}.holoPhonePanel .castHero{object-fit:contain;object-position:center bottom;height:clamp(200px,36vh,380px);width:100%;max-width:100%;margin:0 auto}.holoPhonePanel .castHero.holoSelectedCard{width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;object-position:center;border:3px solid white;border-radius:16px;background:#0002;margin:16px auto 20px;box-sizing:border-box}.holoPhonePanel strong{color:white}.holoProfileDialog{background:transparent!important;border:0!important;box-shadow:none!important;width:min(92vw,480px)!important;max-width:none!important;padding:0!important;overflow:visible!important}.holoProfileDialog::backdrop{background:rgba(127,174,219,.75);backdrop-filter:blur(7px)}.holoProfileDialog>button,.holoProfileDialog .castClose{display:none!important}.holoProfileDialog #characterBody{overflow:visible!important;display:flex;flex-direction:column;align-items:stretch;gap:12px}.holoProfileDialog .holoPhoneFrame{overflow:visible;flex:none;width:100%;padding:10px;border-radius:28px}.holoProfileDialog .holoPhoneFrame.hasOfficialCover{border:0;background:transparent;box-shadow:none;padding:2.5% 3.5% 3% 3.5%}.holoProfileDialog .holoOfficialCover{left:-8%;width:108%;top:0;height:100%;max-width:none;object-fit:fill}.holoProfileDialog .holoPhonePanel{padding:10px 12px 0;max-height:73dvh;border-radius:20px}.holoProfileDialog .holoProfileHeading{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;width:100%;gap:6px}.holoProfileDialog .holoProfileHeading>div:first-child{width:auto!important;min-width:0}.holoProfileDialog .holoProfileHeading strong,.holoProfileDialog .holoProfileHeading h2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0;font-size:clamp(12px,3.8vw,22px);margin:3px 0}.holoProfileDialog .holoProfileHeading strong{font-size:clamp(10px,2.7vw,15px)}.holoProfileDialog .holoProfileHeading .sorter-tier-buttons{position:static!important;display:flex!important;width:auto!important;justify-content:flex-end;transform:none!important;margin:0!important}.holoProfileDialog .holoProfileNav{padding:0 2px}.holoProfileDialog .holoProfileNav button{background:#fff;color:var(--holo-primary);width:44px;height:44px;padding:0;font-size:30px;line-height:1;border-radius:50%}.holoProfileDialog .holoProfileNav button:nth-child(2){width:auto;background:transparent;color:white;border:0;font-size:23px;border-radius:0}.holoProfileDialog .castHero{touch-action:pan-y;user-select:none}.pjskProfileDialog{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;width:min(88vw,420px)!important;max-height:94dvh!important;overflow:visible!important}.pjskProfileDialog::backdrop{background:rgba(110,145,185,.48);backdrop-filter:blur(12px)}.pjskProfileDialog #characterBody{display:flex;flex-direction:column;align-items:center;gap:12px;padding:0}.pjskProfileCard{position:relative;width:min(78vw,34dvh,350px);aspect-ratio:9/20;overflow:hidden;border-radius:12px}.pjskProfileCard .castHero{display:block;width:100%;height:100%;max-height:none;object-fit:contain;margin:0;border-radius:0}#characterBody .pjskProfileCard .sorter-tier-buttons{position:absolute;bottom:1.6%;left:5%;margin:0;width:21%;height:6.5%;display:flex}.pjskProfileCard .castTierSelect{background:#494962!important;color:white!important;border:0!important;border-radius:0!important;font-family:Rodin,sans-serif;font-weight:900;font-size:clamp(12px,min(3.6vw,1.9dvh),19px);padding:0;min-width:0;width:100%;height:100%;text-align-last:center}.pjskProfileDialog .holoProfileNav{display:flex;width:100%;align-items:center;justify-content:space-between}.pjskProfileDialog .holoProfileNav button{border-radius:50%;width:44px;height:44px;background:white;color:#596579;border:2px solid #596579;font-size:24px}.pjskProfileDialog .holoProfileNav button:nth-child(2){width:auto;background:transparent;color:white;border:0;font-size:18px;font-weight:900}.pjskProfileDialog .castGallery[hidden]{display:none}.holoProfileDialog .holoPhonePanel{height:min(68dvh,740px);max-height:none;box-sizing:border-box}.holoProfileDialog .holoProfileHeading h2{font-size:clamp(20px,5.5vw,32px);font-weight:900}.holoProfileDialog .holoProfileHeading strong{font-size:clamp(12px,3.2vw,17px);font-weight:800}.holoProfileDialog .holoPhonePanel .castHero,.holoProfileDialog .holoPhonePanel .castHero.holoSelectedCard{flex:1 1 0;min-height:0;height:0;max-height:none;width:100%;margin:0 auto;object-fit:contain;object-position:center bottom;aspect-ratio:auto;box-sizing:border-box;-webkit-touch-callout:none}.holoProfileDialog .holoHeroSlot{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden}.holoProfileDialog .holoHeroSlot .castHero{flex:none;height:100%;max-height:100%;width:100%}.holoProfileDialog .holoHeroSlot .castHero.holoSelectedCard{height:auto;max-height:100%;aspect-ratio:16/9;object-position:center;object-fit:contain;border:3px solid white;border-radius:16px;background:transparent}.holoPreviewSlot{position:relative;flex:none;width:100%;aspect-ratio:16/9;max-height:24dvh;box-sizing:border-box;overflow:hidden;border:3px solid white;border-radius:16px;margin-bottom:8px;background:color-mix(in srgb,var(--holo-primary) 60%,white)}
.holoProfileDialog .holoPreviewSlot .holoProfileVideo{width:100%;height:100%;border:0;border-radius:0;margin:0;background:transparent}
.holoPreviewSlot .holoProfileVideo,.holoHeroSlot .castHero,.holoOfficialCover{opacity:0;transition:opacity .16s ease-out}
.holoPreviewSlot.ready .holoProfileVideo,.holoHeroSlot .castHero.ready,.holoOfficialCover.ready{opacity:1}
.holoPreviewSlot:not(.ready):not(.failed):after{content:'';position:absolute;inset:0;margin:auto;width:20px;height:20px;border:3px solid #fff6;border-top-color:white;border-radius:50%;animation:holoWait .8s linear infinite}
@keyframes holoWait{to{transform:rotate(360deg)}}
.holoPreviewSlot.failed:after{content:'Preview unavailable';position:absolute;inset:0;display:grid;place-items:center;background:var(--holo-primary);color:white}
@media(prefers-reduced-motion:reduce){.holoPreviewSlot:not(.ready):not(.failed):after{animation:none}.holoPreviewSlot .holoProfileVideo,.holoHeroSlot .castHero,.holoOfficialCover{transition:none}}.holoProfileDialog .holoProfileHeading{flex:none}
.castGallery{width:100%;grid-template-columns:repeat(3,1fr)}
.castGallery img{width:100%;height:88px;object-fit:contain}
.qualification-status-wrap{position:relative;display:inline-flex;align-items:center;vertical-align:middle}.qualification-status-wrap button{cursor:pointer;border:0}.qualification-status-tip{display:none;position:absolute;z-index:20;right:0;top:100%;width:max-content;max-width:220px;white-space:normal;padding:8px;border-radius:8px;background:var(--season-ink);color:var(--season-sheet);font-size:12px;font-weight:600;box-shadow:0 2px 8px #0003}.qualification-status-wrap:hover .qualification-status-tip,.qualification-status-wrap.open .qualification-status-tip,.qualification-status-wrap:focus-within .qualification-status-tip{display:block}.championship-season-card .qualification-user-skill,.championship-season-card .championship-skill-value,.championship-season-card .championship-result-performance-pp{color:#a52e67}.championship-season-card .qualification-user-skill,.championship-season-card .championship-skill-value{font-size:20px;font-weight:900}.championship-season-card .championship-skill-group{font-size:19px;font-weight:900}.championship-results-user summary.qualification-result-user-summary{display:flex;align-items:center;gap:8px;list-style:none}.qualification-result-user-summary::-webkit-details-marker{display:none}.qualification-result-user-summary:before{content:'▸';flex:none}.championship-results-user[open] .qualification-result-user-summary:before{content:'▾'}.qualification-result-user-identity{min-width:0;overflow-wrap:anywhere}.championship-season-card .championship-skill-row .championship-skill-value{color:#a52e67!important;text-align:center!important;justify-self:stretch!important}.championship-season-card .qualification-user-skill{color:#a52e67!important}.qualification-next-standard{font-size:13px;font-weight:700;color:var(--season-ink);margin:4px 0 8px}#updateList .xx-levels b{color:color-mix(in srgb,var(--score-diff-ink) 25%,var(--score-diff-bg) 75%)!important}html[data-theme="dark"] #updateList .xx-levels b{color:var(--score-diff-bg)!important}</style>
</head>
<body>
<header class="topbar" id="topbar" data-user-watermark=""><script>try{var h=localStorage.getItem('xx_player_handle'),n=localStorage.getItem('xx_player_name');if(h&&n)document.getElementById('topbar').setAttribute('data-user-watermark',(n+'#'+h).repeat(12));}catch(e){}</script>
<div class="topbar-inner">
<button id="siteMenu" aria-label="Open menu" aria-controls="siteDrawer" aria-expanded="false">☰</button><a class="brand" href="/#home" aria-label="XX! home"><img class="brand-icon" src="${escapeHtml(iconUrl)}" alt="" onerror="this.style.display='none'"><span>XX!</span></a>
<div class="header-actions" id="headerActions">
<button class="header-login hidden" id="headerLogin" type="button">Log in</button>
<a class="header-link brand-link-icon discord" id="discordNav" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener" aria-label="Discord" title="Discord"><img src="https://cdn.simpleicons.org/discord/FFFFFF" alt=""></a>
<a class="header-link brand-link-icon sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener" aria-label="Sonolus" title="Sonolus"><img src="https://sonolus.com/icon.png" alt=""></a>
<button id="quickSettings" aria-label="Settings"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3h4l.7 2.5 2 .9 2.3-1.2 2 3.5-1.8 1.8v2.8l1.8 1.8-2 3.5-2.3-1.2-2 .9L14 21h-4l-.7-2.7-2-.9L5 18.6l-2-3.5 1.8-1.8v-2.8L3 8.7l2-3.5 2.3 1.2 2-.9z"/><circle cx="12" cy="12" r="3"/></svg></button></div>
</div>
</header>
<section class="hero">
<div class="hero-banner"><img src="${escapeHtml(bannerUrl)}" alt="XX! banner" onerror="this.parentElement.parentElement.style.display='none'"></div>
</section>
<dialog id="artEditor" class="art-dialog"><h2>Display Art</h2><section><h3>Banner · 16:9</h3><canvas id="artLandscape" width="1280" height="720"></canvas></section><section id="artLiveCardSection"><h3>Card · 1:1</h3><div id="artLiveCardGrid" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px"></div></section><p role="status" id="artEditorStatus"></p><div class="form-actions"><button type="button" class="button" id="cancelArt">Cancel</button><button type="button" class="button primary" id="saveArt">Save</button></div></dialog>
<dialog id="artCardBrowser" class="art-dialog"><h2>Game cards</h2><select id="artCharacter" hidden></select><div id="artCharacterIcons" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(36px,1fr));gap:5px;margin-bottom:12px"></div><p id="artCardStatus" role="status"></p><div id="artCardGrid"></div><div class="form-actions"><button class="button" type="button" id="closeArtCards">Close</button></div></dialog>
<main class="shell">
<section class="page" id="homePage"><div class="page-heading"><h1>Home</h1><div id="musicHeaderActions" class="music-header-actions"><div id="musicCounts" class="music-counts"><p id="favoriteOverviewStatus" class="status"></p><p id="musicPopularStatus" class="muted" hidden></p></div><button class="button primary" id="songSorterOpen">Rate songs</button><button class="button small hidden" type="button" id="favoriteRankRated">Rank songs</button><button class="button small hidden" type="button" id="favoriteEditOrder">Edit order</button></div></div><section class="panel"><h2 id="personalHomeName" class="hidden">Welcome to XX!</h2><p id="personalHomeSummary" class="hidden">Sign in to view your account.</p><div id="userPage"><section class="panel hidden" id="personalGuest"><div class="xx-login-options"><button class="button primary" type="button" id="personalLoginHandleLogin">Sign in with Sonolus</button><button class="button primary" id="personalLogin">Sign in with Discord</button></div></section><div id="personalContent" class="hidden"><section class="panel home-profile"><div class="form-actions profile-main"><div class="profile-avatar-wrap"><img id="personalAvatar" alt="" style="width:72px;height:72px;object-fit:cover;border-radius:50%" hidden></div><div class="profile-name-wrap"><h2 id="personalName"></h2><div class="hidden" id="personalEditPanel"><form id="personalNameForm"><input id="personalNameInput" aria-label="Display name" maxlength="48" required></form></div><p id="personalHandle"></p></div></div><div class="profile-edit-actions"><button class="button small" type="button" id="personalEditOpen">Edit profile</button><button type="button" class="button small hidden" id="personalAvatarReset">Use Discord pfp</button><button type="button" class="button small hidden" id="avatarGameCard">Use game card</button></div><p id="personalEditStatus" class="status"></p><span id="personalStatus" class="status"></span><details open class="panel hidden" id="resultArtPanel"><summary>Banner</summary><div id="artPreview"><img id="resultArtImage" loading="lazy" alt="Result artwork" hidden></div><div class="form-actions"><button type="button" class="button small" id="browseArt">Browse game cards</button><button type="button" class="button small" id="editArtCrop">Edit card</button><button type="button" class="button small" id="removeArt">Remove</button></div><p id="artStatus" role="status"></p></details>
</section></div></div><div id="personalHomeDetails"></div><section class="panel" id="updatesPanel" hidden><div class="panel-heading"><h2>Latest releases</h2><button class="button small" id="updateSettings">Notifications</button></div><div id="updateList" aria-live="polite"></div></section><section class="panel" id="announcementsPanel" hidden><h2>Latest announcements</h2><div id="announcementList" aria-live="polite"></div></section><section class="panel" id="judgmentChangesPanel"><h2>Data updates</h2><div id="judgmentChangesList">Loading changes…</div></section><section class="panel hidden" id="personalScoresPanel"><div id="profileProgress"></div><div class="personal-score-header"><div><p id="personalB39"></p><small>B39</small></div><button class="button" id="personalScoreOpen" aria-label="Add scores" aria-expanded="false">+</button></div><div id="personalScorePicker" class="hidden"><div class="personal-score-tools"><select id="personalScoreKind" aria-label="Chart category"><option value="official">Project Sekai</option><option value="custom">Custom</option><option value="hololive">Hololive</option></select><select id="personalScoreFilter" aria-label="Difficulty"><option value="">All</option><option value="ap">APPEND</option><option value="ms">MASTER</option><option value="ex">EXPERT</option><option value="hr">HARD</option><option value="nm">NORMAL</option><option value="ez">EASY</option></select><input id="personalScoreSearch" type="search" placeholder="Search songs" aria-label="Search songs"></div><div class="personal-score-imports"><button class="button small hidden" type="button" id="personalImportRanked">Import Sonolus Ranked Match</button><button class="button small hidden" type="button" id="personalImportSonolus">Import Sonolus</button><span class="scp-picker"><button class="button small" type="button" id="personalImportScp">Upload SCP</button><input type="file" id="personalScpFile" accept=".scp,application/zip,application/octet-stream" aria-label="Upload SCP"></span><button class="button small" type="button" id="personalImportPhotos" hidden style="display:none!important">Import photos</button><input type="file" id="personalPhotoFiles" accept="image/*" multiple hidden></div><dialog id="personalPhotoReview"><div class="form-actions"><h2>Photo score review</h2><button class="button small" type="button" id="personalPhotoClose">Close</button></div><p class="muted">Recognizing scores automatically. Review only unresolved information.</p><div id="personalPhotoResults"></div></dialog><progress id="scpProgress" aria-label="SCP upload" max="100" value="0" hidden></progress><p id="personalImportStatus" class="personal-score-import-status" role="status"></p><div id="personalScoreGrid"></div></div><dialog id="personalScoreDialog"><form id="personalScoreForm"><div class="form-actions"><h2 id="personalScoreTitle"></h2><button class="button small" type="button" id="personalScoreClose">Close</button></div><select id="personalScoreSong" class="hidden" aria-hidden="true"></select><div class="personal-score-diff-line"><div class="field"><label>Difficulty</label><select id="personalScoreDiff" required></select></div><p id="personalScoreNotes"></p></div><div class="personal-score-input-grid"><div class="field"><label>Perfect</label><input type="number" min="0" step="1" id="personalScorePerfect" required value="0"></div><div class="field"><label>Great</label><input type="number" min="0" step="1" id="personalScoreGreat" required value="0"></div><div class="field"><label>Good</label><input type="number" min="0" step="1" id="personalScoreGood" required value="0"></div><div class="field"><label>Bad</label><input type="number" min="0" step="1" id="personalScoreBad" required value="0"></div><div class="field"><label>Miss</label><input type="number" min="0" step="1" id="personalScoreMiss" required value="0"></div><div class="field"><label>Combo</label><input type="number" min="0" step="1" id="personalScoreCombo" required value="0"></div></div><div class="field"><label>Date</label><input type="datetime-local" id="personalScoreDate"></div><div class="field"><label>Comment</label><textarea id="personalScoreComment" maxlength="1000"></textarea></div><div class="field hidden" id="personalReplayField"><label>Replay URL</label><input type="url" id="personalScoreReplay" placeholder="https://"></div><button class="button primary" type="submit" disabled>Record score</button><p id="personalScoreDialogStatus" class="status"></p></form></dialog><p id="personalScoreStatus" class="status"></p><div id="personalScoreList"></div><button class="button small hidden" type="button" id="personalScoreExpand" aria-expanded="false">Show all performances</button></section><div id="musicSubtabs" class="favorite-kind-switch" role="group" aria-label="Music view" style="display:grid;grid-template-columns:1fr 1fr;margin-bottom:12px"><button type="button" class="rank-tab active" data-music-view="favorites" aria-pressed="true">Favorites</button><button type="button" class="rank-tab" data-music-view="popular" aria-pressed="false">Popular</button></div><section class="panel hidden" id="personalFavoritesPanel"><div class="form-actions favorite-toolbar"><select id="sorterKind" aria-label="Song category" hidden><option value="all">All</option><option value="official" selected>Project Sekai</option><option value="custom">Custom</option><option value="hololive">Hololive</option></select><div id="favoriteKindSwitch" class="favorite-kind-switch" role="group" aria-label="Song category"><button class="rank-tab" type="button" data-kind="all" aria-pressed="false">All</button><button class="rank-tab active" type="button" data-kind="official" aria-pressed="true">Project Sekai</button><button class="rank-tab" type="button" data-kind="custom" aria-pressed="false">Custom</button><button class="rank-tab" type="button" data-kind="hololive" aria-pressed="false">Hololive</button></div><select id="favoriteUnit" aria-label="Unit" hidden><option value="">All units</option></select></div><div id="favoriteUnitPanel"><button type="button" id="favoriteUnitToggle" class="favorite-vocalist-toggle" aria-expanded="false"><span>Units</span><span>+</span></button><div id="favoriteUnitIcons" class="favorite-vocalist-filters hidden"></div></div><div id="favoriteVocalistPanel"><button id="favoriteVocalistToggle" type="button" class="favorite-vocalist-toggle" aria-expanded="false" aria-controls="favoriteVocalistFilters"><span>Characters</span><span id="favoriteVocalistToggleIcon">+</span></button><div id="favoriteVocalistFilters" class="favorite-vocalist-filters hidden" role="group" aria-label="Filter by singing characters"></div></div><section id="musicPopular" hidden><div class="music-popular-search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg><input id="musicPopularSearch" type="search" placeholder="Search songs" aria-label="Search popular songs" autocomplete="off"></div><div id="musicPopularList"></div></section><div id="musicFavoritesContent"><div id="songSorter" class="hidden"><p id="sorterProgress"></p><div id="sorterPair" class="sorter-pair"></div><div id="sorterTierButtons" class="sorter-tier-buttons hidden"></div><div class="form-actions"><button class="button" id="sorterSkip">Skip</button><button class="button" id="sorterUndo">Undo</button><button class="button small hidden" type="button" id="sorterRankRated">Rank songs</button><button class="button small hidden" type="button" id="sorterRateMore">Rate songs</button><button class="button" id="sorterClose">Done</button></div></div><div id="favoritePlaylist" class="favorite-playlist hidden"><div id="favoritePlaylistTier" class="favorite-tier-filters" aria-label="Filter tiers"><button type="button" data-tier="SSS" aria-pressed="true">SSS</button><button type="button" data-tier="SS" aria-pressed="true">SS</button><button type="button" data-tier="S" aria-pressed="true">S</button><button type="button" data-tier="A" aria-pressed="true">A</button><button type="button" data-tier="B" aria-pressed="true">B</button><button type="button" data-tier="C" aria-pressed="true">C</button><button type="button" data-tier="D" aria-pressed="true">D</button><button type="button" data-tier="E" aria-pressed="true">E</button></div><button id="favoritePlaylistPlay" class="button primary small" type="button" disabled>Play all</button></div><div id="personalFavorites"></div><section id="favoriteComparison" class="favorite-comparison hidden"><h3>Compare ratings</h3><div class="favorite-compare-form"><select id="favoriteCompareHandle" class="favorite-compare-select" aria-label="User to compare ratings with" disabled><option value="">Loading users…</option></select></div><div id="favoriteCompareResults" aria-live="polite"></div><label class="favorite-share"><input type="checkbox" id="favoriteShare"> Share with other users</label></section></div></section></section></section>

<section class="page hidden" id="charactersPage">
<div class="page-heading"><h1>Characters</h1></div>
<div class="favorite-kind-switch" id="characterViews" role="group" aria-label="Character view" style="display:grid;grid-template-columns:1fr 1fr;margin-bottom:12px"></div>
<div class="panel"><div class="favorite-kind-switch" id="characterTabs" role="group" aria-label="Game" style="display:grid;grid-template-columns:1fr 1fr"></div>
<div id="characterUnits" class="castRow" style="display:flex;flex-wrap:wrap;margin:12px 0"></div><div style="display:flex;justify-content:flex-end;margin-bottom:12px"><button id="characterManage" class="button small">Manage</button></div>
<div role="status" id="characterStatus"></div><div id="characterGrid"></div></div>
<dialog id="characterProfile" class="art-dialog"><form method="dialog" class="castClose"><button type="submit" aria-label="Close character profile">×</button></form><div id="characterBody"></div></dialog>
</section>
<section class="page hidden" id="usersPage"><div class="page-heading"><h1>Users</h1></div><div id="publicUsers" class="public-user-grid" aria-live="polite"></div></section><section class="page hidden" id="newsPage">
<div class="page-heading"><div><h1>Latest updates</h1><p id="postTotal">Community updates</p></div><button class="button primary hidden" id="createPostOpen" type="button">＋ Create post</button></div>
<div class="filters" id="postFilters">
<button class="filter active" type="button" data-filter="all">All</button>
<button class="filter" type="button" data-filter="announcements">Announcements</button>
<button class="filter" type="button" data-filter="posts">Posts</button>
<button class="filter" type="button" data-filter="results">Results</button>
</div>
<div class="post-list" id="postList"><div class="empty-state"><strong>Loading updates</strong></div></div>
<section class="join-section"><div><h2>XX! Community</h2><p>Join the community and play through Sonolus.</p></div><div class="join-actions"><a class="button brand-link-icon discord" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener" aria-label="Discord" title="Discord"><img src="https://cdn.simpleicons.org/discord/FFFFFF" alt=""></a><a class="button brand-link-icon sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener" aria-label="Sonolus" title="Sonolus"><img src="https://sonolus.com/icon.png" alt=""></a></div></section>
</section>
${songPage}
<section id="communityPage" class="page sb hidden"></section><section id="metadataPage" class="page sb hidden"></section>
<section class="page hidden" id="rankedPage">
<div class="page-heading"><div class="ranked-header-row"><div><h1>Ranked Match</h1><p>Season rankings and ranked performances.</p></div><select id="rankSeason" class="season-inline-select" aria-label="Ranked season"><option value="">Loading...</option></select></div></div>
<div class="rank-tabs" id="rankTabs"><button class="rank-tab active" type="button" data-rank-tab="leaderboard">Standings</button><button class="rank-tab" type="button" data-rank-tab="performances">Top performances</button><button class="rank-tab" type="button" data-rank-tab="calculator">PP calculator</button></div>
<section class="panel" id="rankMainPanel">
<div class="panel-heading"><div><h2 id="rankPanelTitle">Standings</h2><p id="rankPanelSubtitle">Season leaderboard.</p></div><div class="rank-controls"><select id="rankSort" class="hidden" aria-label="Sort performances"><option value="pp">Sort: PP</option><option value="date">Sort: Date</option></select></div></div>
<div id="rankContent"><div class="empty-state"><strong>Loading ranking</strong></div></div>
</section>
<section class="panel hidden" id="ppCalculatorPanel"><div class="panel-heading"><div><h2>PP calculator</h2></div></div>
<form id="ppCalculatorForm"><div class="pp-song-picker"><label for="ppSongSearch">Song</label><div class="pp-song-searchline"><input id="ppSongSearch" type="search" placeholder="Search official or custom songs" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="ppSongResults"><button class="button small hidden" id="ppSongClear" type="button">Clear</button></div><div id="ppSongResults" class="pp-song-results hidden" role="listbox"></div><div id="ppSongSelected" class="pp-song-selected hidden"><img id="ppSongJacket" alt=""><div><strong id="ppSongTitle"></strong><div class="muted" id="ppSongMetadata"></div></div></div><p id="ppSongStatus" class="status" role="status"></p></div><div class="pp-grid">
<div class="field"><label for="ppRating">Constant</label><input id="ppRating" type="number" min="1" max="60" step="any" value="31" required></div>
<div class="field"><label for="ppNoteCount">Note count</label><input id="ppNoteCount" type="number" min="1" step="1" value="1000" required></div>
<div class="field"><label for="ppDifficulty">Difficulty</label><select id="ppDifficulty"><option>MASTER</option><option>APPEND</option><option>EXPERT</option><option>HARD</option><option>NORMAL</option><option>EASY</option></select></div>

<div class="pp-input-judgments"><div class="field"><label for="ppPerfect">Perfect</label><input id="ppPerfect" type="number" min="0" step="1" value="1000" required></div><div class="field"><label for="ppGreat">Great</label><input id="ppGreat" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppGood">Good</label><input id="ppGood" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppBad">Bad</label><input id="ppBad" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppMiss">Miss</label><input id="ppMiss" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppCombo">Combo</label><input id="ppCombo" type="number" min="0" step="1" value="1000" required></div></div>

</div><div class="form-actions"><span class="status" id="ppStatus" role="status"></span></div></form>
<div class="panel hidden" id="ppResultPanel"><div class="pp-result-header"><div class="pp-result" id="ppResultValue">0.0 pp</div><strong id="ppResultGrade" class="pp-result-grade"></strong></div><div id="ppResultDetails"></div></div></section>
<section class="panel player-summary hidden" id="myPlayerPanel"><div id="myPlayerContent"></div></section>
</section>
<section class="page hidden" id="championshipPage"><div class="page-heading championship-page-heading"><div><h1>Championship</h1></div><div class="championship-heading-actions"><a class="button hidden" id="championshipLiveLink" href="/live">Live</a><button class="button primary hidden" id="championshipAddEditionOpen" type="button">Add edition</button><select id="championshipYearSelect" class="championship-year-select" aria-label="Championship year"></select></div></div><div class="championship-tabs"><button class="rank-tab active" type="button" data-champ-tab="overview">Overview</button><button class="rank-tab" type="button" data-champ-tab="results">Results</button></div><div id="championshipOverviewTab"><div id="championshipContent"><div class="empty-state">Loading data...</div></div></div><div id="championshipResultsTab" class="hidden"><div id="championshipResultsContent"><div class="empty-state">Loading results...</div></div></div><section class="panel hidden" id="championshipManagement"><div class="panel-heading"><div><h2>Championship Management</h2><p>Manage editions, set lists, song pools, groups and participants.</p></div></div><div id="championshipAdminMount"></div><div class="championship-management-save"><span class="status" id="championshipAdminSaveStatus" role="status"></span><button class="button primary" id="championshipSaveAll" type="button">Save</button></div></section></section>
<section class="page hidden" id="studioPage"><div class="page-heading"><h1>Studio</h1></div><div class="rank-tabs"><button class="rank-tab active" id="studioAudioTab">Audio Editing</button><button class="rank-tab" id="studioChartTab">Chart Converter</button></div><section class="panel hidden" id="studioChart"><style>#studioChart{padding:14px;min-width:0}#studioChart .sc-head{display:flex;align-items:center;gap:12px;margin-bottom:18px}#studioChart .sc-head h2{margin:0;font-size:18px}#studioChart .sc-head small{opacity:.65}#studioChart svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}#studioChart .sc-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--surface2);color:var(--accent)}#studioChart .sc-tabs{display:flex;gap:4px;padding:4px;background:var(--surface2);border-radius:12px;margin-bottom:12px}#studioChart .sc-tabs button{flex:1;border:0;background:transparent;color:inherit;padding:10px;border-radius:9px;font:inherit;cursor:pointer}#studioChart .sc-tabs button[aria-pressed=true]{background:var(--surface);color:var(--accent);font-weight:700}#studioChart .sc-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:132px;border:1px dashed var(--accent);border-radius:14px;background:var(--surface2);cursor:pointer;padding:14px;text-align:center;overflow-wrap:anywhere}#studioChart .sc-drop svg{width:30px;height:30px;color:var(--accent)}#studioChart .sc-drop small{opacity:.65}#studioChart input[type=file]{position:absolute;width:1px;height:1px;opacity:0}#studioChart .sc-url{display:flex;gap:8px;align-items:center}#studioChart .sc-url input{flex:1;min-width:0}#studioChart .sc-formats{display:grid;grid-template-columns:minmax(0,1fr) 24px minmax(0,1fr);align-items:end;gap:8px;margin:18px 0}#studioChart .sc-formats>svg{margin-bottom:12px;opacity:.65}#studioChart .sc-formats label{display:grid;gap:6px;font-size:12px}#studioChart select,#studioChart input[type=url]{width:100%;min-width:0;background:var(--surface2);color:inherit;border:0;border-radius:10px;padding:12px;font:inherit}#studioConvert{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;border-radius:12px}#studioStatus{font-size:12px;margin:10px 0 0;overflow-wrap:anywhere}#studioChart .sc-local{display:flex;align-items:center;justify-content:center;gap:6px;opacity:.65;font-size:11px;margin-top:12px}#studioChart [hidden]{display:none!important}</style><div class="sc-head"><span class="sc-icon"><svg viewBox="0 0 24 24"><path d="M4 7h15l-4-4m4 4-4 4M20 17H5l4-4m-4 4 4 4"/></svg></span><div><h2>Chart Converter</h2><small>Convert rhythm game charts</small></div></div><div class="sc-tabs"><button id="studioLocalMode" aria-pressed="true" type="button">Local file</button><button id="studioLinkMode" aria-pressed="false" type="button">UntitledCharts</button></div><label class="sc-drop" id="studioDrop"><svg viewBox="0 0 24 24"><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/></svg><strong id="studioFileName">Choose a chart</strong><small>Tap to browse or drop a file</small><input id="studioFile" type="file" accept=".sus,.usc,.mmws,.ccmmws,.unchmmws,.nsld,.json,.gz"></label><div class="sc-url" id="studioLinkInput" hidden><button class="button" id="studioPaste" type="button" aria-label="Paste URL"><svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2"/></svg></button><input id="studioURL" type="url" placeholder="UntitledCharts level URL"></div><div class="sc-formats"><label>From<select id="studioSource"><option value="auto">Auto detect</option>${['sus','usc','mmws','ccmmws','unchmmws','nsld','json','json.gz'].map(f=>'<option value="'+f+'">'+f.toUpperCase()+'</option>').join('')}</select></label><svg viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg><label>To<select id="studioTarget">${['sus','usc','mmws','ccmmws','unchmmws','nsld','json','json.gz'].map(f=>'<option value="'+f+'">'+f.toUpperCase()+'</option>').join('')}</select></label></div><button class="button primary" id="studioConvert"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>Convert and download</button><p class="status" id="studioStatus" role="status" aria-live="polite"></p><div class="sc-local">Local conversion · No chart upload</div></section><section class="panel" id="studioAudio"><h2>Audio Editing</h2></section></section><section class="page hidden" id="settingsPage">
<div class="page-heading"><div><h1>Settings</h1><p>Account and display preferences.</p></div></div>
<section class="panel hidden" id="adminCloudflareUsage"><style>#cfUsageRefresh{width:44px;height:44px;padding:0;display:grid;place-items:center;border-radius:12px;flex:none}#cfUsageSummary{font-size:14px;font-weight:400;line-height:1.2;margin:8px 0;color:inherit;min-height:52.8px;display:flex;align-items:center}#cfUsageSummary[data-count]{font-size:44px;font-weight:800;color:#f48120}#cfUsageProgress{display:block;width:100%;height:18px;border:0;border-radius:9px;overflow:hidden;appearance:none;background:var(--surface2);accent-color:#f48120}#cfUsageProgress::-webkit-progress-bar,#cfServiceData progress::-webkit-progress-bar{background:var(--surface2);border-radius:9px}#cfUsageProgress::-webkit-progress-value,#cfServiceData progress::-webkit-progress-value{background:#f48120;border-radius:9px}#cfUsageProgress::-moz-progress-bar,#cfServiceData progress::-moz-progress-bar{background:#f48120;border-radius:9px}#cfUsageMeta{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:6px 0 12px}#cfUsageRate{text-align:right;font-size:12px;white-space:nowrap;flex:none}#cfUsageDetails{font-size:12px;min-width:0}#cfUsageDetails p{margin:0}#cfUsageMode{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:12px 0}#cfUsageMode button{min-width:0;width:100%;padding:8px 2px;font-size:clamp(9px,2.5vw,12px);border-radius:999px;white-space:nowrap}#cfUsageMode button[aria-pressed="true"]{background:var(--accent);color:var(--surface);border-color:var(--accent)}</style><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><h2>Cloudflare usage</h2><button type="button" class="button small" id="cfUsageRefresh" aria-label="Refresh Cloudflare usage" title="Refresh"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.34 6.66"/><path d="M20 4v7h-7"/></svg></button></div><div id="cfServiceTabs" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:12px 0"><button class="button small" data-service="workers" aria-pressed="true">Workers</button><button class="button small" data-service="durable">Durable Objects</button><button class="button small" data-service="r2">R2</button></div><div id="cfStorageTabs" hidden style="margin:12px 0"><button class="button small" data-storage="false" aria-pressed="true">Operations</button> <button class="button small" data-storage="true" aria-pressed="false">Storage</button></div><div id="cfServiceData" hidden></div><div id="cfWorkersData"><div id="cfUsageSummary" role="status">Press Refresh to load usage.</div><progress id="cfUsageProgress" max="100" value="0" aria-label="Daily quota used"></progress><div id="cfUsageMeta"><div id="cfUsageDetails"></div><div id="cfUsageRate" class="muted"></div></div><div id="cfUsageMode" role="group" aria-label="Request breakdown"><button type="button" class="button small" data-mode="workers" aria-pressed="true">Workers</button><button type="button" class="button small" data-mode="endpoints" aria-pressed="false">Endpoints</button><button type="button" class="button small" data-mode="countries" aria-pressed="false">Countries</button><button type="button" class="button small" data-mode="methods" aria-pressed="false">Methods</button><button type="button" class="button small" data-mode="users" aria-pressed="false">Users</button></div><div id="cfUsageBreakdown" class="muted"></div></div></section>
<section class="panel"><div class="panel-heading"><div><h2>Appearance</h2><p>Choose the website theme and color.</p></div></div><div class="theme-select-row"><div class="field theme-select-field"><label for="themeSelect">Theme</label><select id="themeSelect" class="theme-select"><option value="light">Light</option><option value="dark">Dark</option><option value="system" selected>System</option></select></div><div class="field theme-select-field"><label for="colorSelect">Color</label><select id="colorSelect" class="theme-select"><option value="default" selected>Default</option><option value="seasonal">Seasonal</option><option value="WINTER">Winter</option><option value="SPRING">Spring</option><option value="FALL">Fall</option><option value="SUMMER">Summer</option><option value="ULTIMATE">Ultimate</option></select></div></div></section>
<section class="panel" id="catalogSettings"><h2>Navigation</h2><label>Default tab<select id="startPage"></select></label><label>Song title language<select id="songTitleLanguage"><option value="displayTitle">Display title</option><option value="romanizedTitle">Romanized</option><option value="title_en">English</option><option value="title_jp">Japanese</option><option value="translatedTitle">Translated</option><option value="title_kr">Korean</option><option value="title_cn">Simplified Chinese</option><option value="title_tc">Traditional Chinese</option></select></label><h2>Spoilers</h2><label>Show upcoming songs<input type="checkbox" id="notify-upcoming"></label><label>Show songs released in<select id="catalogRegion"><option value="">All songs</option><option value="jp">JP</option><option value="en">EN</option><option value="kr">KR</option><option value="cn">CN</option><option value="tc">TW</option></select></label></section>
${songSettings}
<section class="panel hidden" id="playerLoginPanel">
<div class="panel-heading"><div><h2>Player login</h2><p>Sign in with your linked Discord account.</p></div></div>
<form id="playerLoginForm"><input type="hidden" id="playerHandle"><input type="hidden" id="adminPassword"><div class="form-actions"><div class="xx-login-options"><button class="button primary" type="button" id="playerLoginButtonHandleLogin">Sign in with Sonolus</button><button class="button primary" id="playerLoginButton" type="submit" style="background:#5865f2;color:white">Sign in with Discord</button></div><span class="status" id="playerLoginStatus"></span></div></form>
</section>
<section class="panel admin-panel hidden" id="adminPanel">
<div class="panel-heading"><div><h2>Administrator Panel</h2><p>Website and ranked data.</p></div><span class="admin-heading-status"><span class="admin-dot"></span> Authenticated</span></div>
<div class="admin-stats" id="adminStats"><div class="admin-stat"><span>Rooms</span><strong>—</strong></div><div class="admin-stat"><span>Posts</span><strong>—</strong></div><div class="admin-stat"><span>Ranked match users</span><strong>—</strong></div><div class="admin-stat"><span>Performances</span><strong>—</strong></div></div>
<div class="form-actions"><span class="status" id="adminStatus" role="status"></span></div>
<div class="admin-subsection"><h3>Server Assets</h3><button class="button small" id="serverAssetsOpen" type="button">Manage assets</button><div id="serverAssetsList" hidden></div></div><div class="admin-subsection"><div class="panel-heading"><div><h3>Active rooms</h3><p id="adminRoomsTotal"></p></div></div><div class="admin-room-list" id="adminRooms"></div></div><div class="admin-window" id="adminChampionshipWindow"><button class="button primary" id="champEditionNew" type="button">Add edition</button><div class="admin-subsection"><div class="admin-editor-grid"><div class="field"><label for="champEditionSelect">Edition</label><select id="champEditionSelect"></select></div></div><div class="form-actions"><button class="button" id="champEditionEdit" type="button">Edit edition details</button><span class="status" id="championshipAdminStatus" role="status"></span></div><div id="champEditionWorkspace" class="hidden"><div class="admin-editor-grid" id="champEditionDetails"><div class="field"><label for="champEditionName">Edition name</label><input id="champEditionName" maxlength="80" placeholder="WINTER 2027"></div><div class="field"><label for="champEditionTheme">Theme</label><input id="champEditionTheme" maxlength="120"></div></div><div class="admin-editor-block always-open"><h4>Schedule</h4><div class="admin-editor-grid championship-schedule-grid"><div class="field"><label for="champSpotStart">Spotlight start</label><input id="champSpotStart" type="datetime-local"></div><div class="field"><label for="champSpotEnd">Spotlight end</label><input id="champSpotEnd" type="datetime-local"></div><div class="field"><label for="champQualStart">Qualification start</label><input id="champQualStart" type="datetime-local"></div><div class="field"><label for="champQualEnd">Qualification end</label><input id="champQualEnd" type="datetime-local"></div><div class="field"><label for="champGroupPhaseStart">Group Phase start</label><input id="champGroupPhaseStart" type="datetime-local"></div><div class="field"><label for="champFinalDate">Final</label><input id="champFinalDate" type="datetime-local"></div></div></div><div class="admin-editor-block always-open"><h4>Group Phase</h4><div class="admin-editor-grid championship-schedule-grid"><div class="field"><label for="champGroupId">Group</label><input id="champGroupId" maxlength="4" placeholder="A" required></div><div class="field"><label for="champGroupDate">Date</label><input id="champGroupDate" type="datetime-local" disabled placeholder="Set automatically"></div></div><div class="form-actions"><button class="button" id="champGroupAdd" type="button">Add group</button></div><div id="champGroupList" class="admin-entry-list"></div></div><div class="admin-editor-block always-open championship-chart-editor"><h4>Qualifications</h4><div id="champChartQualification" class="championship-edit-grid"></div></div><div class="admin-editor-block always-open championship-chart-editor"><h4>Group Stage</h4><div id="champChartGroupStage" class="championship-edit-grid"></div></div><div class="admin-editor-block always-open championship-chart-editor"><h4>Finals</h4><div id="champChartFinals" class="championship-edit-grid"></div></div></div></div></div><dialog class="dialog admin-management-dialog" id="participantsDialog"><div class="dialog-inner"><div class="dialog-top"><strong>Participants</strong><button class="dialog-close" type="button" data-close-dialog="participantsDialog">×</button></div><div class="dialog-content"><div class="admin-subsection" id="adminCompetitionManagement"><div class="admin-editor-grid championship-participant-form"><div class="field"><label for="champParticipantEdition">Edition</label><select id="champParticipantEdition"></select></div><div class="field"><label for="champParticipantUser">Select user from User list</label><select id="champParticipantUser"></select></div><div class="field"><label for="champParticipantGroup">Group</label><select id="champParticipantGroup"></select></div><div class="field"><label for="champParticipantBracket">Finals bracket</label><select id="champParticipantBracket"><option value="">Not qualified</option><option value="upper">Upper Bracket</option><option value="middle">Middle Bracket</option><option value="lower">Lower Bracket</option></select></div></div><div class="form-actions"><button class="button" id="champParticipantAdd" type="button">Add participant</button></div><div id="champParticipantList" class="admin-entry-list"></div></div></div></div></dialog><button class="button small" id="userManagementOpen" type="button">User Management</button><dialog class="dialog admin-management-dialog" id="userManagementDialog"><div class="dialog-inner"><div class="dialog-top"><strong>User Management</strong><button class="dialog-close" type="button" data-close-dialog="userManagementDialog">×</button></div><div class="dialog-content"><div class="admin-subsection" id="adminUserManagement"><button class="button small" id="userEntryOpen" type="button">Add user</button><form id="userEntryForm" class="hidden"><div class="admin-editor-grid"><div class="field"><label for="userEntryHandle">Sonolus handle</label><input id="userEntryHandle" inputmode="numeric" maxlength="24" required></div><div class="field"><label for="userEntryName">Display name</label><input id="userEntryName" maxlength="48"></div><div class="field"><label for="userEntryDiscord">Discord UID</label><input id="userEntryDiscord" inputmode="numeric" maxlength="32" placeholder="Optional"></div><div class="field full"><label><input id="userEntryRankedMatch" type="checkbox" checked style="width:auto;min-height:auto;margin-right:6px"> Ranked Match</label></div></div><div class="form-actions"><button class="button primary" id="userEntrySave" type="submit">Add user</button><button class="button hidden" id="userEntryCancel" type="button">Cancel edit</button><span class="status" id="userDirectoryStatus" role="status"></span></div></form><p id="userDirectoryTotal" class="muted"></p><div id="userDirectoryList" class="registered-user-list"></div></div></div></div></dialog></section>

<section class="panel hidden" id="adminQuickLinks"><h2>Quick links</h2><div class="admin-quick-links"><a class="admin-quick-link cf" href="https://dash.cloudflare.com/?to=/:account/workers/services/view/xx/production" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/cloudflare/ffffff" alt="">xx</a><a class="admin-quick-link cf" href="https://dash.cloudflare.com/?to=/:account/workers/services/view/xx-cloudflare/production" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/cloudflare/ffffff" alt="">xx-cloudflare</a><a class="admin-quick-link cf" href="https://dash.cloudflare.com/?to=/:account/workers/services/view/axxia163292/production" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/cloudflare/ffffff" alt="">axxia163292</a><a class="admin-quick-link gh" href="https://github.com/AXXiA163292/XX_CHAMPIONSHIP" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/github/ffffff" alt="">XX Multiplayer</a><a class="admin-quick-link gh" href="https://github.com/AXXiA163292/AXXiA_METADATA" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/github/ffffff" alt="">AXXiA Metadata</a><a class="admin-quick-link gs" href="https://docs.google.com/spreadsheets/d/1Fpp_sJbGjuKxUAcWhZOM1YqHJJrUHTWE56lO4dthhak/edit" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/googlesheets/ffffff" alt="">Project SEKAI Metadata</a><a class="admin-quick-link gs" href="https://docs.google.com/spreadsheets/d/1mBDbWoTsZlg-tgdnX7DBCSX1bx6EdEFIaKW6Gb4SkC8/edit" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/googlesheets/ffffff" alt="">XX! Sheet</a><a class="admin-quick-link cf" href="https://dash.cloudflare.com/?to=/:account/r2/overview" target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/cloudflare/ffffff" alt="">R2 Object Storage</a></div></section><section class="panel hidden" id="logoutSection">
<div class="form-actions" style="margin-top:0"><button class="button danger" id="playerLogout" type="button">Log out</button><span class="status" id="logoutStatus" role="status"></span></div>
</section>
</section>
</main>
<section id="musicNowPlaying" class="music-now-playing hidden" aria-label="Now playing"><div class="music-panel hidden" id="musicQueuePanel" aria-label="Playback queue"><div class="music-panel-inner"><div class="music-panel-scroll"><div class="music-panel-heading"><strong>Queue</strong><span id="musicQueueCount"></span></div><div class="music-queue-list" id="musicQueueList"></div></div></div></div><div class="music-panel hidden" id="musicLyricsPanel" aria-label="Lyrics"><div class="music-panel-inner"><div class="music-panel-scroll"><div class="music-panel-heading"><strong>Lyrics</strong><select id="musicLyricLanguage" aria-label="Lyrics language"></select></div><div id="musicLyricText" class="music-lyric-text"></div></div></div></div><div class="music-panel hidden" id="musicSleepPanel" aria-label="Timer"><div class="music-panel-inner"><div class="music-panel-scroll"><div class="music-panel-heading"><strong>Timer</strong><span id="musicSleepStatus" role="status">Off</span></div><div class="music-sleep-time"><label>Hours<input id="musicSleepHours" type="number" min="0" max="23" value="0" inputmode="numeric"></label><label>Minutes<input id="musicSleepMinutes" type="number" min="0" max="59" value="40" inputmode="numeric"></label></div><div class="music-sleep-actions"><button class="button small" id="musicSleepEnd" type="button">End of song</button><button class="button small" id="musicSleepReset" type="button">Turn off</button><button class="button primary small" id="musicSleepStart" type="button">Start timer</button></div></div></div></div><div class="music-bar-clip"><div class="music-expanded-content" id="musicExpandedContent"><div class="music-main"><button class="music-collapse-toggle" id="musicCollapseToggle" type="button" aria-label="Collapse now playing" aria-expanded="true" aria-controls="musicExpandedContent"><img id="musicCover" alt=""><span class="music-copy"><strong id="musicTitle"></strong><span id="musicSubtitle"></span></span></button><div class="music-controls"><select id="musicTierPicker" aria-label="Change song tier" title="Change song tier" style="width:48px;min-width:0;padding:2px;font:inherit;color:inherit;background:transparent;border:1px solid currentColor;border-radius:8px;appearance:none;-webkit-appearance:none;text-align:center;text-align-last:center"><option>SSS</option><option>SS</option><option>S</option><option>A</option><option>B</option><option>C</option><option>D</option><option>E</option><option value="" selected>None</option></select><button id="musicPrevious" type="button" aria-label="Previous" title="Previous"><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M19 4.5 8 12l11 7.5Z"/><rect x="4" y="4.5" width="2.5" height="15" rx="1"/></svg></button><button id="musicToggle" type="button" aria-label="Play">▶</button><button id="musicNext" type="button" aria-label="Next" title="Next"><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M5 4.5 16 12 5 19.5Z"/><rect x="17.5" y="4.5" width="2.5" height="15" rx="1"/></svg></button><button id="musicClose" type="button" aria-label="Close player" title="Close player">×</button></div></div><div class="music-progress"><span id="musicElapsed">0:00</span><input id="musicSeek" type="range" min="0" max="1" step="0.1" value="0" aria-label="Playback position"><span id="musicDuration">–:––</span></div><div class="music-options"><button id="musicQueue" type="button" aria-label="Queue" title="Queue" aria-pressed="false" aria-controls="musicQueuePanel"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h12M3 10h12M3 15h7M18 16V4l3 2"/><circle cx="15" cy="17" r="3" fill="currentColor" stroke="none"/></svg><span>Queue</span></button><button id="musicSleep" type="button" aria-label="Timer" title="Timer" aria-pressed="false" aria-controls="musicSleepPanel"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/></svg><span>Timer</span></button><button id="musicShuffle" type="button" aria-label="Shuffle" aria-pressed="false" title="Shuffle"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l5 5m6 6 5 5m-5 0h5v-5M4 20 20 4m-5 0h5v5"/></svg><span>Shuffle</span></button><button id="musicLyrics" type="button" aria-label="Lyrics" title="Lyrics" aria-pressed="false" aria-controls="musicLyricsPanel"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4V4ZM8 8h8M8 12h5"/></svg><span>Lyrics</span></button><button id="musicRepeat" type="button" aria-label="Repeat" title="Repeat" aria-pressed="false"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10V6h15m-4-4 4 4-4 4M20 14v4H5m4-4-4 4 4 4"/><text id="musicRepeatOne" x="12" y="15" font-size="9" stroke="none" fill="currentColor" text-anchor="middle" class="hidden">1</text></svg><span>Repeat</span></button></div></div></div><button id="musicMiniJacket" class="music-mini-jacket" type="button" aria-label="Expand now playing" aria-expanded="false" aria-controls="musicExpandedContent" tabindex="-1" aria-hidden="true"><img id="musicMiniCover" alt=""></button></section><dialog id="siteDrawer" aria-label="Navigation"><nav class="bottom-nav" aria-label="Main navigation"><button class="bottom-tab active" type="button" data-page="home"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg></span><span>Home</span></button>
<button class="bottom-tab" type="button" data-page="news"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M2 3h13v14H2zM15 7h3v10h-3M5 7h7M5 10h7M5 13h4"/></svg></span><span>News</span></button>
<button class="bottom-tab" type="button" data-page="championship"><span class="tab-icon">✦</span><span>Championship</span></button>
<button class="bottom-tab" type="button" data-page="songs"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15V6"/><path d="M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M3 6h12M3 12h9M3 18h9"/></svg></span><span>Song List</span></button>
<button class="bottom-tab" type="button" data-page="metadata"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 9v12M15 9v12"/></svg></span><span>Metadata</span></button>
<button class="bottom-tab" type="button" data-page="characters"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg></span><span>Characters</span></button>
<button class="bottom-tab" type="button" data-page="community"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M2 18V9h4v9zm6 0V2h4v16zm6 0V6h4v12z"/></svg></span><span>Community</span></button>
<button class="bottom-tab" type="button" data-page="favorites"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="13" width="5" height="8" rx="2"/><rect x="16" y="13" width="5" height="8" rx="2"/></svg></span><span>Music</span></button>
<button class="bottom-tab" type="button" data-page="users"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/></svg></span><span>Users</span></button>
<button class="bottom-tab" type="button" data-page="scores"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M8.21 13.89 7 22l5-3 5 3-1.21-8.12"/></svg></span><span>Scores</span></button>
<button class="bottom-tab" type="button" data-page="ranked"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M9.5 14.5l-3 3M5 13l6 6M4 20l4-4M3 19l2 2"/></svg></span><span>Ranked</span></button>
<button class="bottom-tab" type="button" data-page="studio"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 3v10m0 4v4M12 3v4m0 4v10M19 3v12m0 4v2M2 13h6m-6 4h6M9 7h6m-6 4h6m1 4h6m-6 4h6"/></svg></span><span>Studio</span></button>
<button class="bottom-tab" type="button" data-page="settings"><span class="tab-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3h4l.7 2.5 2 .9 2.3-1.2 2 3.5-1.8 1.8v2.8l1.8 1.8-2 3.5-2.3-1.2-2 .9L14 21h-4l-.7-2.7-2-.9L5 18.6l-2-3.5 1.8-1.8v-2.8L3 8.7l2-3.5 2.3 1.2 2-.9z"/><circle cx="12" cy="12" r="3"/></svg></span><span>Settings</span></button></nav></dialog>
<dialog class="dialog championship-song-dialog" id="champSongDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category"></span><button class="dialog-close" id="champSongDialogClose" type="button">×</button></div><div class="dialog-content"><img class="champ-song-modal-jacket" id="champSongDialogJacket" alt=""><div class="champ-song-modal-info"><h2 id="champSongDialogTitle"></h2><div id="champSongDialogArtist"></div><div id="champSongDialogAuthor"></div></div><div class="champ-song-difficulty-buttons" id="champSongDialogDifficulty"></div></div></div></dialog><dialog class="dialog" id="loginDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category">Player login</span><button class="dialog-close" id="loginDialogClose" type="button">×</button></div><div class="dialog-content"><form id="headerLoginForm"><input type="hidden" id="headerHandle"><input type="hidden" id="headerPassword"><div class="form-actions"><div class="xx-login-options"><button class="button primary" type="button" id="headerLoginSubmitHandleLogin">Sign in with Sonolus</button><button class="button primary" id="headerLoginSubmit" type="submit" style="background:#5865f2;color:white">Sign in with Discord</button></div><span class="status" id="headerLoginStatus"></span></div><div id="discordJoinPrompt" class="hidden"><p>Your Discord account is not registered or is not a member of our server.</p><a class="button" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener noreferrer">Join Discord</a></div></form></div></div></dialog>
<dialog style="width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:auto;overscroll-behavior:contain" class="dialog" id="publicPlayer" aria-label="Player profile"><div class="dialog-inner"><div class="dialog-top"><strong>Player profile</strong><button class="button small" id="closePlayer" aria-label="Close profile">×</button></div><div id="playerView" style="overflow:visible;min-height:0"></div></div></dialog>
<dialog class="dialog" id="postDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category" id="dialogCategory"></span><button class="dialog-close" id="dialogClose" type="button">×</button></div><div class="dialog-content"><img class="dialog-image" id="dialogImage" alt="" title="Click to view full image"><h2 class="dialog-title" id="dialogTitle"></h2><div class="dialog-meta" id="dialogMeta"></div><p class="dialog-description" id="dialogDescription"></p></div></div></dialog>
<dialog class="image-lightbox" id="imageLightbox"><button class="image-lightbox-close" id="imageLightboxClose" type="button" aria-label="Close image">×</button><div class="image-lightbox-wrap"><img id="imageLightboxImg" alt=""></div><div class="image-lightbox-actions"><button id="imageDownload" type="button" aria-label="Download image" title="Download image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v11l4.6-4.6L19 11l-7 7-7-7 1.4-1.6L11 14V3ZM4 19h16v2H4z"/></svg></button><button id="imageCopyURL" type="button" aria-label="Copy image URL" title="Copy image URL"><svg viewBox="0 0 24 24" aria-hidden="true"><path style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round" d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/></svg></button></div></dialog>
<dialog class="dialog" id="postEditorDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category" id="postEditorHeading">Create post</span><button class="dialog-close" id="postEditorClose" type="button">×</button></div><div class="dialog-content"><form id="postEditorForm"><input id="postEditorId" type="hidden"><div class="admin-post-form">
<div class="field"><label for="postEditorCategory">Category</label><select id="postEditorCategory" required><option value="announcements">Announcement</option><option value="posts">Post</option><option value="results">Results</option></select></div>
<div class="field"><label for="postEditorTitle">Title</label><input id="postEditorTitle" maxlength="100" required></div>
<div class="field full"><label for="postEditorDescription">Description</label><textarea id="postEditorDescription" maxlength="2000" required></textarea></div>
<div class="field full"><label for="postEditorImage">Image</label><input id="postEditorImage" type="file" accept="image/png,image/jpeg,image/webp"><img class="image-preview" id="postEditorPreview" alt="Image preview"></div>
</div><div class="form-actions"><button class="button primary" id="postEditorSave" type="submit">Publish post</button><button class="button hidden" id="postImageRemove" type="button">Remove image</button><button class="button" id="postEditorCancel" type="button">Cancel</button><span class="status" id="postEditorStatus" role="status"></span></div></form></div></div></dialog>
<script>${songCoverScript}
${songPatternBrowserScript}
${songSearchScript}
${songTitlesScript}
${songScript}</script>
<script>
(function(){
'use strict';
async function pasteChartText(field,apply){
 const before=field.value
 let value
 try{value=window.XXNativeMedia?.readClipboard?.()}catch{}
 if(value==null){
  try{value=await navigator.clipboard.readText()}
  catch{field.focus();window.xxMediaNotice?.('Clipboard unavailable. Touch and hold the field to paste.');return}
 }
 if(!field.isConnected||field.value!==before)return
 const text=String(value||'').trim()
 if(!text){field.focus();window.xxMediaNotice?.('Clipboard has no text.');return}
 apply(text)
}
var $=function(id){var n=document.getElementById(id);if(n)return n;n=document.createElement('div');n.showModal=n.close=function(){};return n;};
var SITE_BASE=${JSON.stringify(base)};
var UNKNOWN_JACKET='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest';
var state={
posts:[],rooms:[],filter:'all',page:'home',rankTab:'leaderboard',championships:[],championshipYear:'',
rankData:null,handle:'',playerName:'',
playerData:null,adminToken:'',admin:false,theme:'system',
registeredUsers:[],playerNames:{},perfSort:'pp',
editingRegisteredHandle:'',seasons:[],expandedPerformance:''
};

var LABELS={announcements:'Announcement',posts:'Post',results:'Results'};
var statusTimers=new WeakMap();
function make(tag,cls,text){
var n=document.createElement(tag);
if(cls)n.className=cls;
if(text!==undefined&&text!==null)n.textContent=String(text);
return n;
}
function playerLink(handle,name,cls){
 if(!/^[0-9]{1,24}$/.test(handle))return make('span',cls,name);
 var a=make('a',cls,name);a.href='/profile/'+handle;a.dataset.xxUserHandle=String(handle);a.style.color='inherit';
 a.onclick=e=>{e.stopPropagation();if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();history.pushState({xxProfile:true},'',a.href);showPublicPlayer(handle);};
 a.onkeydown=e=>e.stopPropagation();
 return a;
}
const rankedAvatarFallback='https://raw.githubusercontent.com/Sekai-World/sekai-viewer/2d2d5dc1cace22a575209c4df69f4389d8f83653/src/assets/chara_icons/chr_ts_21.png';
let publicDirectoryPromise=null,publicDirectoryAt=0,publicAvatarMap=new Map();
function publicDirectory(){
 if(publicDirectoryPromise&&Date.now()-publicDirectoryAt<60000)return publicDirectoryPromise;
 publicDirectoryAt=Date.now();publicDirectoryPromise=api('/api/profiles').then(data=>{const users=data.users||[];publicAvatarMap=new Map(users.map(u=>[String(u.handle),u.avatar]));return users}).catch(error=>{publicDirectoryPromise=null;throw error});return publicDirectoryPromise;
}
window.xxLeaderboardPlayer=async function(handle,name){const users=await publicDirectory().catch(()=>[]);const user=users.find(u=>String(u.handle)===handle);if(!user)return make('strong','personal-result-title',name);const link=rankedPlayerLink(handle,name);link.addEventListener('click',event=>event.stopPropagation());const img=link.querySelector('img');if(user.avatar&&img)img.src=user.avatar;const wrap=make('span','rank-player-name');link.querySelector('span')?.remove();link.setAttribute('aria-label','Open '+name+' profile');wrap.append(link,make('span','',name));return wrap};
function rankedPlayerLink(handle,name){
 const link=playerLink(handle,'','player-name rank-player-name'),img=make('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=rankedAvatarFallback;
 img.onerror=()=>{img.onerror=null;img.src=rankedAvatarFallback};link.append(img,make('span','',name));
 publicDirectory().then(()=>{const avatar=publicAvatarMap.get(String(handle));if(avatar)img.src=avatar}).catch(()=>{});
 return link;
}
function setStatus(node,text,type,durationMs){
if(!node)return;
var prev=statusTimers.get(node);
if(prev){clearTimeout(prev);statusTimers.delete(node);}
var msg=text||'';
node.textContent=msg;
node.className='status'+(type?' '+type:'');
if(!msg||type==='error')return;
var delay=typeof durationMs==='number'?durationMs:3500;
if(delay>0){
var timer=setTimeout(function(){
if(node.textContent===msg){
node.textContent='';
node.className='status';
}
statusTimers.delete(node);
},delay);
statusTimers.set(node,timer);
}
}
function isNumericHandle(value){
var t=String(value||'').trim();
return !!t&&/^[0-9]+$/.test(t);
}
function dateText(value){
var d=new Date(Number(value));
return isNaN(d.getTime())?'':d.toLocaleDateString('en-GB',{year:'numeric',month:'short',day:'numeric'});
}
function longDateTimeText(value){
var d=new Date(Number(value));
if(isNaN(d.getTime()))return '';
var datePart=d.toLocaleDateString('en-GB',{year:'numeric',month:'long',day:'numeric'});
var timePart=d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
return timePart?datePart+' • '+timePart:datePart;
}
function numberText(value,digits){
var n=Number(value);
return Number.isFinite(n)?n.toFixed(digits===undefined?1:digits):'—';
}
function intText(value){
var n=Number(value);
return Number.isFinite(n)?String(Math.round(n)):'—';
}
function pickUrl(v){
if(!v)return '';
if(typeof v==='string')return v.trim();
if(typeof v==='object')return String(v.url||v.src||v.href||'').trim();
return '';
}
var JACKET_KEYS=['jacketUrl','coverUrl','jacket','cover','artworkUrl','thumbnailUrl','iconUrl','image'];
function resolveJacketUrl(p){
if(!p||typeof p!=='object')return '';
var sources=[p,p.level&&typeof p.level==='object'?p.level:null,p.song&&typeof p.song==='object'?p.song:null];
for(var s=0;s<sources.length;s++){
var src=sources[s];
if(!src)continue;
for(var k=0;k<JACKET_KEYS.length;k++){
var val=pickUrl(src[JACKET_KEYS[k]]);
if(!val)continue;
if(/^http:/i.test(val))return 'https:'+val.slice(5);
if(/^(https|data|blob):/i.test(val)||val.indexOf('//')===0)return val;
if(val.charAt(0)==='/')return SITE_BASE+val;
return SITE_BASE+'/'+val.replace(/^[/]+/,'');
}
}
return '';
}
function resolvePerfPlayerName(p,fallbackHandle){
var h=String((p&&(p.handle||p.playerHandle||p.userHandle))||fallbackHandle||'').trim();
var direct=p&&(p.playerName||p.username||p.userName||p.name||(p.player&&p.player.name)||(p.user&&p.user.name));
if(direct)return String(direct);
if(h&&state.playerNames[h])return state.playerNames[h];
if(h===state.handle&&state.playerName)return state.playerName;
return h?'Player':'Unknown';
}
function resolvePerfPlayerHandle(p,fallbackHandle){
var h=String((p&&(p.handle||p.playerHandle||p.userHandle||(p.player&&p.player.handle)||(p.user&&p.user.handle)))||fallbackHandle||'').trim();
return h;
}
var publicCatalogCache=new Map(),publicCatalogPending=new Map();
var ratingReadCache=new Map(),ratingReadPending=new Map(),ratingReadEpoch=0;
function invalidateRatingReads(){ratingReadEpoch++;ratingReadCache.clear();ratingReadPending.clear();if(typeof popularCache!=='undefined')popularCache=null;}
function cachedRatingRead(path,options){
 var viewer=String(personalAccount?.handle||''),key=JSON.stringify([viewer,state.adminToken||'',!!state.admin,path]),epoch=ratingReadEpoch;
 if(!viewer)return apiUncached(path,options);
 var entry=ratingReadCache.get(key);
 if(entry&&Date.now()-entry.time<60000)return Promise.resolve(JSON.parse(JSON.stringify(entry.data)));
 if(!ratingReadPending.has(key)){
 var pending=apiUncached(path,options).then(data=>{if(epoch===ratingReadEpoch&&String(personalAccount?.handle||'')===viewer){if(ratingReadCache.size>=128)ratingReadCache.delete(ratingReadCache.keys().next().value);ratingReadCache.set(key,{time:Date.now(),data});}return data;}).finally(()=>{if(ratingReadPending.get(key)===pending)ratingReadPending.delete(key);});
 ratingReadPending.set(key,pending);
 }
 return ratingReadPending.get(key).then(data=>JSON.parse(JSON.stringify(data)));
}
var siteReadCache=null,siteReadPending=null,siteReadEpoch=0;
function invalidateSiteRead(){siteReadEpoch++;siteReadCache=null;siteReadPending=null;}
function cachedSiteRead(path,options){
 var key=JSON.stringify([state.handle||'',state.adminToken||'',!!state.admin]),epoch=siteReadEpoch;
 if(siteReadCache?.key===key&&Date.now()-siteReadCache.time<30000)return Promise.resolve(JSON.parse(JSON.stringify(siteReadCache.data)));
 if(siteReadPending?.key===key)return siteReadPending.promise.then(data=>JSON.parse(JSON.stringify(data)));
 var pending=apiUncached(path,options).then(data=>{if(epoch===siteReadEpoch)siteReadCache={key,time:Date.now(),data};return data;}).finally(()=>{if(siteReadPending?.promise===pending)siteReadPending=null;});
 siteReadPending={key,promise:pending};return pending.then(data=>JSON.parse(JSON.stringify(data)));
}
function api(path,options){
 var url=new URL(path,location.origin),method=String(options?.method||'GET').toUpperCase();
 if(url.origin===location.origin&&url.pathname==='/api/user/scores'&&method!=='GET'){scoreCheckedAt=0;scoreMutationEpoch++;invalidatePublicScores();}
 if(url.origin===location.origin&&method!=='GET'&&['/api/user/sorter','/api/user/account','/api/auth/','/api/admin/users'].some(prefix=>url.pathname.startsWith(prefix)))invalidateRatingReads();
 if(url.origin===location.origin&&url.pathname==='/api/user/rating-comparison'&&method==='GET'&&!options?.signal&&!options?.headers)return cachedRatingRead(path,options);
 if(url.origin===location.origin&&method!=='GET'){invalidateSiteRead();if(url.pathname.startsWith('/api/auth/')||url.pathname==='/api/user/account')invalidatePublicScores();}
 if(url.origin===location.origin&&url.pathname==='/api/site'&&!url.search&&method==='GET'&&!options?.signal&&!options?.headers&&!options?.cache)return cachedSiteRead(path,options);
 var catalog=url.origin===location.origin&&url.pathname==='/api/songs'&&['official','custom','hololive'].includes(url.searchParams.get('kind'))&&Array.from(url.searchParams.keys()).every(k=>['kind','v'].includes(k));
 if(method!=='GET'||!catalog||options?.signal||options?.headers)return apiUncached(path,options);
 var key='xx.catalog.cache.v3.'+url.searchParams.get('kind')+'.'+(url.searchParams.get('v')||'default'),cached=publicCatalogCache.get(key);
 if(!cached)try{cached=JSON.parse(localStorage.getItem(key)||'null');}catch{}
 function visible(rows){var copy=JSON.parse(JSON.stringify(rows));return url.searchParams.get('kind')==='official'?copy.filter(catalogVisible):copy;}
 if(cached&&Array.isArray(cached.rows)&&Date.now()-cached.time<300000)return Promise.resolve(visible(cached.rows));
 if(!publicCatalogPending.has(key)){
 var pending=apiUncached(path,options,true).then(rows=>{if(Array.isArray(rows)){var entry={time:Date.now(),rows};publicCatalogCache.set(key,entry);try{localStorage.setItem(key,JSON.stringify(entry));}catch{}}return rows;}).finally(()=>publicCatalogPending.delete(key));
 publicCatalogPending.set(key,pending);
 }
 return publicCatalogPending.get(key).then(rows=>Array.isArray(rows)?visible(rows):rows);
}
function apiUncached(path,options,rawCatalog){
options=Object.assign({},options||{});
var timeoutMs=Number(options.timeout)||0;
delete options.timeout;
var headers=new Headers(options.headers||{});
headers.set('Accept','application/json');
if(state.adminToken)headers.set('Authorization','Bearer '+state.adminToken);
options.headers=headers;
var timer=null;
if(timeoutMs>0&&typeof AbortController!=='undefined'){
var controller=new AbortController();
options.signal=controller.signal;
timer=setTimeout(function(){controller.abort();},timeoutMs);
}
return fetch(path,options).then(r=>r.json().catch(()=>({})).then(data=>{
if(!r.ok)throw Object.assign(new Error(data.message||('Request failed ('+r.status+')')),{status:r.status});
if(!rawCatalog&&Array.isArray(data)&&String(path).startsWith('/api/songs?')&&String(path).includes('kind=official'))return data.filter(catalogVisible);
return data;
})).catch(err=>{
if(err&&err.name==='AbortError')throw new Error('The request timed out. Please check your connection and retry.');
throw err;
}).finally(()=>{if(timer)clearTimeout(timer);});
}
function currentSeasonTheme(){var m=new Date().getMonth();return m<2||m===11?'WINTER':m<5?'SPRING':m<8?'SUMMER':'FALL';}
function previousSeasonTheme(theme){return ({WINTER:'FALL',SPRING:'WINTER',SUMMER:'SPRING',FALL:'SUMMER'})[theme]||'';}
function applyTheme(theme,color){if(!['light','dark','system'].includes(theme))theme='system';if(!['default','seasonal','WINTER','SPRING','FALL','SUMMER','ULTIMATE'].includes(color))color='default';state.theme=theme;state.color=color;var actualTheme=theme==='system'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme;var actualColor=color==='seasonal'?currentSeasonTheme():color;document.documentElement.setAttribute('data-theme',actualTheme);document.documentElement.setAttribute('data-season',actualColor==='default'?'':actualColor);try{var barColor=getComputedStyle(document.querySelector('.topbar')).backgroundColor;var rgb=barColor.match(/[0-9]+/g);if(rgb&&rgb.length>=3){var hex='#'+rgb.slice(0,3).map(n=>Number(n).toString(16).padStart(2,'0')).join('');document.querySelector('meta[name="theme-color"]')?.setAttribute('content',hex);window.XXNativeBars?.setColor(hex);}}catch(e){}$('themeSelect').value=theme;$('colorSelect').value=color;try{localStorage.setItem('xx_theme',theme);localStorage.setItem('xx_color',color);}catch(e){}}
$('themeSelect').addEventListener('change',function(){localStorage.setItem('xx_theme_user',this.value);applyTheme(this.value,state.color);schedulePersonalSettingsSync();});$('colorSelect').addEventListener('change',function(){localStorage.setItem('xx_color_user',this.value);applyTheme(state.theme,this.value);schedulePersonalSettingsSync();});
if(window.matchMedia)window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){if(state.theme==='system')applyTheme('system',state.color);});

var champAdminWindow=$('adminChampionshipWindow');if(champAdminWindow){champAdminWindow.classList.remove('admin-window','hidden');$('championshipAdminMount').appendChild(champAdminWindow);}var createEditionButton=$('champEditionNew');if(createEditionButton){createEditionButton.textContent='Add edition';createEditionButton.className='button primary';champAdminWindow.appendChild(createEditionButton);createEditionButton.addEventListener('click',createChampionshipEdition);}function createChampionshipEdition(){if(!state.admin){setStatus($('championshipAdminStatus'),'Administrator access required.','error');return;}var season=prompt('Edition type: WINTER, SPRING, SUMMER, FALL or ULTIMATE');if(!season)return;season=season.trim().toUpperCase();if(!['WINTER','SPRING','SUMMER','FALL','ULTIMATE'].includes(season)){setStatus($('championshipAdminStatus'),'Choose Winter, Spring, Summer, Fall or Ultimate.','error');return;}var year=prompt('Edition year, for example 2027');if(!year||!/^20\\d{2}$/.test(year.trim())){setStatus($('championshipAdminStatus'),'Enter a year from 2000 to 2099.','error');return;}year=year.trim();champCardEditCode='';champCardEditSnapshot=null;champCardEditPhase='';var name=season+' '+year,match=name.match(/^(WINTER|SPRING|SUMMER|FALL|ULTIMATE)\\s+(20\\d{2})$/i),prefix=match?({WINTER:'W',SPRING:'P',SUMMER:'S',FALL:'F',ULTIMATE:'U'}[match[1].toUpperCase()]+year.slice(-2)):('X'+year.slice(-2)),code=prefix;if(champStore.editions.some(function(ed){return ed.code===code;})){var suffix=1;while(champStore.editions.some(function(ed){return ed.code===prefix+'-'+suffix;}))suffix++;code=prefix+'-'+suffix;}var previousCode=$('champEditionSelect').value,created=blankEdition(code,name);champStore.editions.push(created);markChampionshipDraftDirty();syncEditionSelect();$('champEditionSelect').value=code;fillEditionFields();setStatus($('championshipAdminStatus'),'Saving '+name+'...','info');saveChampStore('Edition created.').then(function(){syncEditionSelect();$('champEditionSelect').value=code;fillEditionFields();state.championshipYearManual=true;state.championshipYear=championshipYearOf(created);renderChampionship();renderPublicChampResults();renderChampResults();setStatus($('championshipAdminStatus'),name+' created and saved.','success');}).catch(function(error){champStore.editions=champStore.editions.filter(function(ed){return ed!==created;});syncEditionSelect();$('champEditionSelect').value=previousCode;fillEditionFields();setStatus($('championshipAdminStatus'),error.message||'Could not create edition.','error');});}var pagePositions={},pageHashes={},visitedPages={},currentPage='';history.scrollRestoration='manual';
var xxScrollEntry=0,xxScrollRestore=0;
const xxInitialReplayPath=location.pathname;
const xxHistoryPush=history.pushState.bind(history),xxHistoryReplace=history.replaceState.bind(history);
function xxShareRoute(url){if(typeof url!=='string'||!url.startsWith('#'))return url;var route=url.slice(1);return /^songs\\/(official|custom|hololive)\\/[^/?#]+(?:\\?|$)/.test(route)?'/'+route+url:'/'+url;}
function xxSaveScroll(){xxHistoryReplace({...history.state,xxScrollY:window.scrollY,xxScrollEntry:history.state?.xxScrollEntry||++xxScrollEntry},'',location.href);}
xxSaveScroll();
history.pushState=function(data,title,url){xxScrollRestore++;xxSaveScroll();return xxHistoryPush({...data,xxScrollY:0,xxScrollEntry:++xxScrollEntry},title,xxShareRoute(url));};
history.replaceState=function(data,title,url){return xxHistoryReplace({...data,xxScrollY:history.state?.xxScrollY||0,xxScrollEntry:history.state?.xxScrollEntry||++xxScrollEntry},title,xxShareRoute(url));};
window.addEventListener('popstate',function(e){
 const target=e.state?.xxScrollY,token=++xxScrollRestore;
 if(!e.isTrusted||!Number.isFinite(target))return;
 const start=performance.now();
 function restore(){
  if(token!==xxScrollRestore)return;
  window.scrollTo({top:target,behavior:'instant'});
  if(performance.now()-start<1800)requestAnimationFrame(restore);
 }
 requestAnimationFrame(restore);
});
for(const event of ['pointerdown','touchstart','wheel','keydown'])window.addEventListener(event,()=>{xxScrollRestore++;},{passive:true,capture:true});

window.addEventListener('xx-route',()=>{if(currentPage)pageHashes[currentPage]=location.hash;});
(function(){const brand=document.querySelector('.brand'),icon=brand;if(!icon)return;let timer=0,held=false,x=0,y=0;icon.style.webkitTouchCallout='none';icon.style.userSelect='none';icon.draggable=false;function cancel(){clearTimeout(timer);timer=0;}icon.addEventListener('pointerdown',e=>{if(e.button!==0)return;cancel();held=false;x=e.clientX;y=e.clientY;timer=setTimeout(async()=>{held=true;let link=new URL(location.href);if(link.hash==='#favorites')link.hash='#music';try{await navigator.clipboard.writeText(link.href);}catch{const field=document.createElement('textarea');field.value=link.href;field.style.cssText='position:fixed;opacity:0';document.body.append(field);field.select();document.execCommand('copy');field.remove();}},550);});icon.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)cancel();});for(const event of ['pointerup','pointercancel','pointerleave'])icon.addEventListener(event,cancel);icon.addEventListener('contextmenu',e=>e.preventDefault());brand.addEventListener('click',e=>{if(held){e.preventDefault();e.stopImmediatePropagation();held=false;}},true);})();
function pushPageRoute(hash){if(location.hash!==hash){history.pushState({},'',hash);window.dispatchEvent(new Event('xx-route'));}}
${shellScript}
function setPage(page,fromHistory=false){
 document.body.classList.toggle('xx-studio-page',page==='studio');
if(page==='music')page='favorites';
if(page==='data')page='community';
if(location.hash.split('/')[0]==='#data')history.replaceState(history.state||{},'',location.hash.replace(/^#data/,'#community'));
if(!['home','news','scores','favorites','characters','championship','songs','community','metadata','users','ranked','studio','settings'].includes(page))page='home';
if(currentPage===page){if(fromHistory){if(page==='favorites'&&location.hash==='#favorites')history.replaceState(history.state||{},'','#music');pageHashes[page]=location.hash;applySubroute(page);window.dispatchEvent(new CustomEvent('xx-page',{detail:page}));}return;}
var previous=currentPage;
if(previous){pagePositions[previous]=window.scrollY;if(!fromHistory)pageHashes[previous]=location.hash;}
var firstVisit=!visitedPages[page];visitedPages[page]=true;currentPage=page;try{localStorage.setItem('xx.lastPage',page)}catch{}
var route=page==='favorites'?'music':page;
var hash=fromHistory?location.hash:(pageHashes[page]||'#'+route);
if(!hash||hash.split('/')[0]!=='#'+route)hash='#'+route;
if(!previous||fromHistory){if(location.hash!==hash)history.replaceState(history.state||{},'',hash);}
else if(location.hash!==hash){if(history.state?.xxDialogs?.at(-1)==='siteDrawer')history.replaceState({},'',hash);else history.pushState({},'',hash);}
pageHashes[page]=hash;
state.page=page;
$('homePage').classList.toggle('hidden',!['home','scores','favorites'].includes(page));
$('homePage').dataset.view=page;
$('homePage').querySelector('h1').textContent=page==='favorites'?'Music':page.charAt(0).toUpperCase()+page.slice(1);
$('charactersPage').classList.toggle('hidden',page!=='characters');
$('usersPage').classList.toggle('hidden',page!=='users');
$('newsPage').classList.toggle('hidden',page!=='news');

$('songsPage').classList.toggle('hidden',page!=='songs');
$('communityPage').classList.toggle('hidden',page!=='community');$('metadataPage').classList.toggle('hidden',page!=='metadata');
window.dispatchEvent(new CustomEvent('xx-page',{detail:page}));
$('rankedPage').classList.toggle('hidden',page!=='ranked');$('studioPage').classList.toggle('hidden',page!=='studio');
$('championshipPage').classList.toggle('hidden',page!=='championship');
$('settingsPage').classList.toggle('hidden',page!=='settings');$('adminPanel').classList.toggle('hidden',!state.admin||page!=='settings');$('championshipManagement').classList.add('hidden');$('championshipLiveLink').classList.toggle('hidden',!state.admin);$('championshipAddEditionOpen').classList.toggle('hidden',String(state.handle||'')!=='163292'||page!=='championship');
document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-page')===page));
if(page==='ranked'&&firstVisit){
loadSeasons().then(()=>loadRanking());
if(state.handle)loadPlayerProfile();
}
if(page==='championship'&&firstVisit)openChampionshipTab();
if(page==='settings'&&state.admin&&firstVisit)loadAdminDashboard();
applySubroute(page);
window.scrollTo({top:pagePositions[page]||0,behavior:'instant'});
}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{
setPage(b.getAttribute('data-page'));
}));
$('studioChartTab').onclick=()=>{pushPageRoute('#studio/chart');applySubroute('studio')};$('studioAudioTab').onclick=()=>{pushPageRoute('#studio/audio');applySubroute('studio')};
let studioMode='file',studioDroppedFile=null;function studioModeSet(mode){studioMode=mode;$('studioLocalMode').setAttribute('aria-pressed',String(mode==='file'));$('studioLinkMode').setAttribute('aria-pressed',String(mode==='link'));$('studioDrop').hidden=mode!=='file';$('studioLinkInput').hidden=mode!=='link';$('studioStatus').textContent=''}$('studioLocalMode').onclick=()=>studioModeSet('file');$('studioLinkMode').onclick=()=>studioModeSet('link');$('studioFile').onchange=()=>{studioDroppedFile=null;$('studioFileName').textContent=$('studioFile').files[0]?.name||'Choose a chart'};$('studioDrop').ondragover=e=>e.preventDefault();$('studioDrop').ondrop=e=>{e.preventDefault();studioDroppedFile=e.dataTransfer.files[0]||null;$('studioFileName').textContent=studioDroppedFile?.name||'Choose a chart'};$('studioPaste').onclick=()=>pasteChartText($('studioURL'),text=>{$('studioURL').value=text});$('studioConvert').onclick=async()=>{const b=$('studioConvert'),s=$('studioStatus');b.disabled=true;s.textContent='Converting…';try{const m=await import('/chart-converter/converter.mjs'),f=studioMode==='file'?(studioDroppedFile||$('studioFile').files[0]):null,target=$('studioTarget').value,opts={source:$('studioSource').value,musicId:0};if(f){const data=await m.convert(await f.arrayBuffer(),target,opts),u=URL.createObjectURL(new Blob([data])),a=document.createElement('a');a.href=u;a.download=f.name.replace(/\\.json\\.gz$|\\.[^.]+$/i,'')+'.'+target;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}else{if(studioMode==='file')throw Error('Choose a chart file first');const u=new URL($('studioURL').value);if(u.hostname!=='untitledcharts.com'||!/^\\/(sonolus\\/)?levels\\/UnCh-[\\w-]+\\/?$/.test(u.pathname))throw Error('Enter an UntitledCharts level URL');await m.downloadConverted('/api/songs?external='+encodeURIComponent(u.href)+'&downloadChart=1','chart.json.gz',target,opts)}s.textContent='Conversion complete'}catch(e){s.textContent=String(e)}finally{b.disabled=false}};
function applySubroute(page){if(page==='studio'){const audio=location.hash.split('/')[1]!=='chart';if(audio)import('/studio-audio/editor.mjs?v=20261226-timeline-polish').then(m=>m.mount($('studioAudio'))).catch(e=>{$('studioAudio').textContent=String(e)});$('studioChart').classList.toggle('hidden',audio);$('studioAudio').classList.toggle('hidden',!audio);$('studioChartTab').classList.toggle('active',!audio);$('studioAudioTab').classList.toggle('active',audio);}
 var sub=location.hash.split('/')[1];
 if(page==='ranked'){var tab=['leaderboard','performances','calculator'].includes(sub)?sub:'leaderboard';if(state.rankTab!==tab)setRankTab(tab);}
 if(page==='championship'){var tab=sub==='results'?'results':'overview';var button=document.querySelector('[data-champ-tab="'+tab+'"]');if(button&&!button.classList.contains('active'))setChampTab(tab);}
}
// Native dialogs also get history entries, so Android Back closes a popup first.
var dialogs=Array.from(document.querySelectorAll('dialog[id]:not(#publicPlayer)')),restoringDialogs=false;
for(const dialog of dialogs){
 const nativeShow=dialog.showModal.bind(dialog);
 dialog.showModal=function(){
  var wasOpen=this.open;
  // Browsing and confirming one artwork share a single Back entry.
  if(this.id==='artEditor'&&!wasOpen&&!restoringDialogs&&$('artCardBrowser').open){
   const stack=history.state?.xxDialogs||[];
   if(stack.at(-1)==='artCardBrowser'){
    nativeShow();
    history.replaceState({...history.state,xxDialogs:[...stack.slice(0,-1),this.id]},'',location.href);
    $('artCardBrowser').close();
    return;
   }
  }
  nativeShow();
  if(!wasOpen&&!restoringDialogs){var stack=Array.isArray(history.state?.xxDialogs)?history.state.xxDialogs:[];history.pushState({...history.state,xxDialogs:[...stack,this.id]},'',location.href);}
 };
 dialog.addEventListener('close',function(){
  var stack=history.state?.xxDialogs||[];
  if(!restoringDialogs&&stack[stack.length-1]===this.id&&!this.open)history.back();
 });
}
window.addEventListener('popstate',()=>{
 if(profilePath()){showPublicPlayer(profilePath());return;}
 if($('publicPlayer').open)$('publicPlayer').close();
 var wanted=history.state?.xxDialogs||[];
 restoringDialogs=true;
 for(const d of dialogs.slice().reverse())if(d.open&&!wanted.includes(d.id))d.close();
 for(const id of wanted){var d=document.getElementById(id);if(d&&!d.open)d.showModal();}
 restoringDialogs=false;
 var page=location.hash.slice(1).split('/')[0];setPage(page,true);
});


function buildWatermarkText(label){
var base=String(label||'').trim();
if(!base)return '';
return base.repeat(12);
}
var sessionChecking=true;
function updateHeader(){
var logged=!!state.handle;
$('headerLogin').classList.toggle('hidden',logged||sessionChecking);
var effectiveName=(state.playerName&&state.playerName!=='Admin')?state.playerName:(state.playerNames[state.handle]||'Player');
var tag=logged?effectiveName+'#'+state.handle:'';if(sessionChecking&&!logged){try{var cachedHandle=localStorage.getItem('xx_player_handle'),cachedName=localStorage.getItem('xx_player_name');if(cachedHandle&&cachedName)tag=cachedName+'#'+cachedHandle;}catch{}}
$('topbar').setAttribute('data-user-watermark',buildWatermarkText(tag));
$('playerLoginPanel').classList.toggle('hidden',logged||sessionChecking);
$('logoutSection').classList.toggle('hidden',!logged);$('adminQuickLinks').classList.toggle('hidden',!logged||!state.admin);$('adminCloudflareUsage').classList.toggle('hidden',!logged||!state.admin);
$('adminPanel').classList.toggle('hidden',!state.admin||state.page!=='settings');$('championshipManagement').classList.add('hidden');$('championshipLiveLink').classList.toggle('hidden',!state.admin);$('championshipAddEditionOpen').classList.toggle('hidden',String(state.handle||'')!=='163292'||state.page!=='championship');
$('createPostOpen').classList.toggle('hidden',!state.admin);
}
function updateAdminPasswordVisibility(inputId,fieldId){
var input=$(inputId);
var field=$(fieldId);
if(!input||!field)return;
var isAdmin=input.value.trim()==='163292';
field.classList.toggle('hidden',!isAdmin);
var password=field.querySelector('input');
if(password)password.required=isAdmin;
}
function openLoginDialog(){
$('discordJoinPrompt').classList.add('hidden');
$('headerHandle').value=state.handle||'';
$('headerPassword').value='';
updateAdminPasswordVisibility('headerHandle','headerPasswordField');
setStatus($('headerLoginStatus'),'');
$('loginDialog').showModal();
}
$('headerLogin').addEventListener('click',openLoginDialog);
$('loginDialogClose').addEventListener('click',()=>$('loginDialog').close());
$('headerHandle').addEventListener('input',()=>updateAdminPasswordVisibility('headerHandle','headerPasswordField'));
$('playerHandle').addEventListener('input',()=>updateAdminPasswordVisibility('playerHandle','adminPasswordField'));

window.addEventListener('xx-replay-return',()=>{
 if(!state.handle)return;
 scoreCheckedAt=0;scoreMutationEpoch++;invalidatePublicScores();
 if(personalScoresReady)loadPersonalScores(true);
});
function setPlayer(handle,name,data){
state.handle=handle;

var resolvedName=(name&&name!=='Admin')?name:(state.playerNames[String(handle)]||'Player');
state.playerName=resolvedName;
state.playerData=data||null;
if(handle&&resolvedName&&resolvedName!=='Player')state.playerNames[String(handle)]=resolvedName;
try{
localStorage.setItem('xx_player_handle',handle);
localStorage.setItem('xx_player_name',state.playerName);
}catch(e){}
updateHeader();
$('playerHandle').value=handle;
$('headerHandle').value=handle;
}
function clearPlayer(){
sessionChecking=false;state.handle='';
state.playerName='';
state.playerData=null;
try{
localStorage.removeItem('xx_player_handle');
localStorage.removeItem('xx_player_name');
}catch(e){}
updateHeader();
$('playerHandle').value='';
$('headerHandle').value='';
$('myPlayerPanel').classList.add('hidden');$('personalGuest').classList.remove('hidden');$('personalHomeSummary').classList.remove('hidden');
}
function finishLogin(){
if(state.page==='championship')openChampionshipTab();
if(state.page==='ranked'){loadSeasons().then(()=>loadRanking());loadPlayerProfile();}
}
var sonolusLoginPending=false;
async function startSonolusLogin(id,status){
 if(sonolusLoginPending)return;
 var button=$(id+'HandleLogin'),label=button.textContent;
 sonolusLoginPending=true;button.disabled=true;
 try{
  var data=await api('/api/auth/sonolus/start',{method:'POST'});
  button.textContent='Open Sonolus';
  button.disabled=false;
  var link=data.link;
  button.onclick=function(){location.assign(link);};
  location.assign(link);
  button.textContent='Waiting for Sonolus…';
  var end=Date.now()+300000;
  while(Date.now()<end){
   await new Promise(resolve=>setTimeout(resolve,2000));
   var result=await api('/api/auth/sonolus/poll',{method:'POST'});
   if(result.ok){location.reload();return;}
  }
  throw Error('Sonolus sign-in expired. Try again.');
 }catch(err){if($(status))setStatus($(status),err.message,'error');if(id==='personalLogin')alert(err.message);}
 finally{sonolusLoginPending=false;button.disabled=false;button.textContent=label;button.onclick=function(){startSonolusLogin(id,status);};}
}
[['headerLoginSubmit','headerLoginStatus'],['playerLoginButton','playerLoginStatus'],['personalLogin','personalStatus']].forEach(function(pair){$(pair[0]+'HandleLogin').onclick=function(){startSonolusLogin(pair[0],pair[1]);};});
function startDiscordLogin(e){e.preventDefault();location.assign('/auth/discord/login');}
$('headerLoginForm').addEventListener('submit',startDiscordLogin);
$('playerLoginForm').addEventListener('submit',startDiscordLogin);
(()=>{const header=$('topbar');if(!header)return;let start=null,refreshing=false;const indicator=document.createElement('div'),ring=document.createElement('div');indicator.setAttribute('role','status');indicator.setAttribute('aria-label','Refreshing');indicator.style.cssText='position:fixed;left:50%;top:0;z-index:1100;width:38px;height:38px;border-radius:50%;background:var(--surface);box-shadow:0 3px 12px #0004;display:none;place-items:center;pointer-events:none;transform:translateX(-50%)';ring.style.cssText='width:21px;height:21px;box-sizing:border-box;border:3px solid var(--accent);border-right-color:transparent;border-radius:50%';indicator.append(ring);document.body.append(indicator);const spin=ring.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:750,iterations:Infinity});spin.pause();function hide(){indicator.style.display='none';spin.pause()}header.style.touchAction='pan-x';header.addEventListener('touchstart',e=>{if(!refreshing)start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});header.addEventListener('touchmove',e=>{if(!start||refreshing)return;const t=e.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;if(dy>8&&dy>Math.abs(dx)*1.5){indicator.style.display='grid';indicator.style.top=(header.getBoundingClientRect().bottom+Math.min(24,dy*.3))+'px';indicator.style.opacity=String(Math.min(1,dy/65));spin.currentTime=dy*5}else hide()},{passive:true});header.addEventListener('touchcancel',()=>{start=null;if(!refreshing)hide()},{passive:true});header.addEventListener('touchend',e=>{if(!start||refreshing)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(dy>=65&&dy>Math.abs(dx)*1.5){e.preventDefault();refreshing=true;indicator.style.display='grid';indicator.style.opacity='1';indicator.style.top=(header.getBoundingClientRect().bottom+12)+'px';spin.play();setTimeout(()=>location.reload(),350)}else hide()},{passive:false})})();
$('playerLogout').addEventListener('click',()=>{api('/api/auth/logout',{method:'POST'}).then(()=>{state.adminToken='';state.admin=false;syncDirectoryAdminControls();clearPlayer();location.reload();}).catch(err=>setStatus($('logoutStatus'),err.message,'error'));});
var personalAccount=null;
var personalSettingsTimer=0,personalSettingsSnapshot='',personalSettingsReady=false,personalSettingsQueue=Promise.resolve();
function personalDeviceSettings(){var result={};for(var i=0;i<localStorage.length;i++){var key=localStorage.key(i);if(/^(xx[._]|sonolus[._])/.test(key)&&!/token|session|password|player_handle|player_name|cache/i.test(key))result[key]=localStorage.getItem(key);}return result;}
function restorePersonalDeviceSettings(settings){if(!settings)return;Object.keys(settings).forEach(function(key){if(/^(xx[._]|sonolus[._])/.test(key)&&!/token|session|password|player_handle|player_name|cache/i.test(key)&&typeof settings[key]==='string'&&(localStorage.getItem(key)===null))localStorage.setItem(key,settings[key]);});}
function schedulePersonalSettingsSync(){if(!personalSettingsReady||!personalAccount||!state.handle)return;var device=personalDeviceSettings(),snapshot=JSON.stringify(device),handle=state.handle;if(snapshot===personalSettingsSnapshot)return;personalSettingsSnapshot=snapshot;personalSettingsQueue=personalSettingsQueue.catch(()=>{}).then(()=>{if(state.handle!==handle)return;return api('/api/user/account',{method:'PATCH',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({settings:{device:device}})});}).catch(()=>{personalSettingsSnapshot='';});}
['setItem','removeItem','clear'].forEach(function(method){var original=Storage.prototype[method];Storage.prototype[method]=function(){var result=original.apply(this,arguments);if(this===localStorage)schedulePersonalSettingsSync();return result;};});
window.addEventListener('storage',schedulePersonalSettingsSync);
function renderPersonalAccount(){
var a=personalAccount;
$('resultArtPanel').classList.toggle('hidden',!a||!$('personalEditOpen').closest('.home-profile').classList.contains('profile-editing'))
if(a)renderArt(a)
if(!a)$('personalEditPanel').classList.add('hidden');
$('personalGuest').classList.toggle('hidden',!!a||sessionChecking||!!state.handle);
$('personalContent').classList.toggle('hidden',!a);$('personalFavoritesPanel').classList.toggle('hidden',!a);
if(!a)return;
$('personalName').replaceChildren(playerLink(a.handle,a.displayName));

$('personalHandle').textContent='#'+a.handle;
$('personalNameInput').value=a.displayName;$('personalAvatarReset').classList.toggle('hidden',!a.customAvatar||!a.discordLinked);
$('personalAvatar').dataset.xxUserHandle=String(a.handle);$('personalAvatar').hidden=!a.avatar&&!a.discordAvatar&&!a.customAvatar;
if(a.customAvatar)$('personalAvatar').src='/api/user/avatar?v='+Date.now();else if(a.avatar||a.discordAvatar)$('personalAvatar').src=a.avatar||a.discordAvatar;
$('personalHomeName').replaceChildren(playerLink(a.handle,a.displayName));
$('personalHomeSummary').textContent='';$('personalHomeSummary').classList.add('hidden');
renderFavoriteOverview();
}
var favoriteCatalogKeys=[],favoriteCatalogReady=false,favoriteCatalogLoading=false,favoriteEditing=false,favoriteVersionObserver=null,favoriteQueue=Promise.resolve(),favoritePending=new Map(),favoriteRankMoves=[];
var favoriteVocalistNames=['Hoshino Ichika','Tenma Saki','Mochizuki Honami','Hinomori Shiho','Hanasato Minori','Kiritani Haruka','Momoi Airi','Hinomori Shizuku','Azusawa Kohane','Shiraishi An','Shinonome Akito','Aoyagi Toya','Tenma Tsukasa','Otori Emu','Kusanagi Nene','Kamishiro Rui','Yoisaki Kanade','Asahina Mafuyu','Shinonome Ena','Akiyama Mizuki','Hatsune Miku','Kagamine Rin','Kagamine Len','Megurine Luka','MEIKO','KAITO'];
var favoriteVocalistJP=['星乃一歌','天馬咲希','望月穂波','日野森志歩','花里みのり','桐谷遥','桃井愛莉','日野森雫','小豆沢こはね','白石杏','東雲彰人','青柳冬弥','天馬司','鳳えむ','草薙寧々','神代類','宵崎奏','朝比奈まふゆ','東雲絵名','暁山瑞希','初音ミク','鏡音リン','鏡音レン','巡音ルカ','MEIKO','KAITO'];
const holoCharacterAssets={"IRyS":"04007","Ouro Kronii":"04010","Hakos Baelz":"04012","Shiori Novella":"04013","Koseki Bijou":"04014","Todoroki Hajime":"06005","Nerissa Ravencroft":"04015","Fuwawa Abyssgard":"04016","Mococo Abyssgard":"04017","Otonose Kanade":"06002","Ichijou Ririka":"06003","Juufuutei Raden":"06004","Tokino Sora":"00001","Robocosan":"00002","Aki Rosenthal":"00004","Akai Haato":"00005","Shirakami Fubuki":"00006","Natsuiro Matsuri":"00007","Nakiri Ayame":"00010","AZKi":"00013","Hoshimachi Suisei":"00018","Usada Pekora":"00019","Shiranui Flare":"00021","Shirogane Noel":"00022","Houshou Marine":"00023","Tsunomaki Watame":"00026","Tokoyami Towa":"00027","Himemori Luna":"00028","Yukihana Lamy":"00030","Momosuzu Nene":"00031","Shishiro Botan":"00032","Omaru Polka":"00034","La+ Darknesss":"00035","Takane Lui":"00036","Hakui Koyori":"00037","Kazama Iroha":"00039","Ayunda Risu":"03001","Moona Hoshinova":"03002","Yuzuki Choco":"00011","Oozora Subaru":"00012","Nekomata Okayu":"00016","Inugami Korone":"00017","Airani Iofifteen":"03003","Kureiji Ollie":"03004","Anya Melfissa":"03005","Kobo Kanaeru":"03009","Ookami Mio":"00014","Sakura Miko":"00015","Pavolia Reine":"03006","Vestia Zeta":"03007","Kaela Kovalskia":"03008","Mori Calliope":"04001","Takanashi Kiara":"04002","Ninomae Ina'nis":"04003"};
function holoCharacterIcon(id){return 'https://cdn.holodori.dev/assets/assetbundles/img_chr_icon_mini_'+id+'/img_chr_icon_mini_'+id+'.webp'}
if(typeof window!=='undefined')window.xxHololiveIcon=name=>holoCharacterAssets[name]?holoCharacterIcon(holoCharacterAssets[name]):'';
var favoriteVocalistSelection=new Set(),favoriteVocalistAliasMap=null,favoriteVocalistIconBase='https://raw.githubusercontent.com/Sekai-World/sekai-viewer/2d2d5dc1cace22a575209c4df69f4389d8f83653/src/assets/chara_icons/chr_ts_';
function favoriteVocalistFold(value){return String(value||'').normalize('NFKD').toLowerCase().replace(/[^\\p{L}\\p{N}]/gu,'');}
function favoriteSongVocalists(song){var ids=new Set(),tokens=[];for(var [field,value] of Object.entries(song||{})){if(/^(?:v\\d+singers|vocalists|singers)$/i.test(field))tokens.push(...String(value||'').split(/[,;、\\n/&+]+/));if(/^(?:v\\d+(?:singers|musicVocalType|version|label)|vocalists|singers|type)$/i.test(field)&&/\\binstrumental\\b|インストゥルメンタル|^インスト$/i.test(String(value||'')))ids.add('instrumental');}if(!favoriteVocalistAliasMap){favoriteVocalistAliasMap=new Map();for(var i=0;i<favoriteVocalistNames.length;i++){var n=favoriteVocalistNames[i],aliases=[n,n.split(' ').reverse().join(' '),favoriteVocalistJP[i]];if(i===11)aliases.push('Aoyagi Touya','Touya Aoyagi');if(i===13)aliases.push('Ootori Emu','Emu Ootori');for(var a of aliases)favoriteVocalistAliasMap.set(favoriteVocalistFold(a),String(i+1));}}for(var token of tokens){var id=favoriteVocalistAliasMap.get(favoriteVocalistFold(token));if(id)ids.add(id);}return ids;}
function favoriteIndexVocalists(keys){for(var key of keys){var item=sorterCatalog.get(key);if(item)delete item.filterTracks;}}
function favoriteSelectedVocalists(key,item){if(!item)return new Set();var song=item.audioDetail||item.song;if(item.kind==='hololive'||song.hololive||/^official:m[0-9]{4,}:/.test(key+':'))return new Set(String(song.characterNames||item.song.characterNames||'').split(',').map(n=>n.trim()).filter(Boolean).map(n=>'holo:'+n));if(item.kind!=='official')return favoriteSongVocalists(song);var tracks=item.versionTracks||item.filterTracks||(item.filterTracks=sorterTracks(item.song,song)),track=tracks[sorterTrackIndex(key,tracks)];if(track){var ids=favoriteSongVocalists({singers:track.singers||track.label?.split(' · ').slice(1).join(' · '),type:track.type});if(ids.size||track.singers)return ids;}
 var explicit=favoriteSongVocalists({type:song.type,singers:song.singers||song.vocalists});var name=favoriteVocalistFold(song.displayTitle);if(['folern','marbleblue','ingustics'].includes(name)&&!explicit.size)explicit.add('instrumental');if(explicit.has('instrumental'))return explicit;if(track&&track.type!=='game')return new Set();var fields=Object.entries(song).filter(([field,value])=>/^v[0-9]+singers$/i.test(field)&&value);if(fields.length===1)return favoriteSongVocalists({singers:fields[0][1]});return new Set();}
function favoriteMatchesVocalists(key){if($('sorterKind').value==='custom'||!favoriteVocalistSelection.size)return true;var canonical=sorterCanonicalKey(key),ids=favoriteSelectedVocalists(canonical,sorterCatalog.get(canonical));return [...favoriteVocalistSelection].every(id=>ids.has(id));}
function favoriteCategoryValue(value){var kind=String(value||'').replace(/^rated:/,'');return ['official','custom','hololive','all'].includes(kind)?kind:'';}
function favoriteCategoryPreferenceKey(handle){return 'xx.favorites.kind.'+handle;}
function syncFavoriteKindSwitch(){var select=$('sorterKind');for(var button of $('favoriteKindSwitch').children){var active=button.dataset.kind===select.value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));button.disabled=select.disabled;}}
function setFavoriteCategoryDisabled(disabled){$('sorterKind').disabled=disabled;syncFavoriteKindSwitch();}
async function restoreFavoriteCategory(handle){var key=favoriteCategoryPreferenceKey(handle),kind=favoriteCategoryValue(localStorage.getItem(key));if(!kind){try{kind=favoriteCategoryValue((await api('/api/user/sorter'))?.kind);}catch{}if(personalAccount?.handle!==handle)return;if(kind)localStorage.setItem(key,kind);}$('sorterKind').value=kind||'official';syncFavoriteKindSwitch();}
function saveFavoriteCategory(){if(personalAccount?.handle)localStorage.setItem(favoriteCategoryPreferenceKey(personalAccount.handle),favoriteCategoryValue($('sorterKind').value)||'official');}
// Compare counts lexicographically by tier; only a complete count tie uses song ranks.
function favoriteCharacterOrder(keys,assignments,ranked){var stats=favoriteVocalistNames.map((name,i)=>({id:String(i+1),name,counts:sorterTiers.map(()=>0),ranks:[],original:i})),positions=favoriteGlobalPositions(ranked,assignments);const category=$('sorterKind').value;if(category==='hololive')stats=[];if(category==='all'||category==='hololive'){const ids=new Set();for(const key of keys){const item=sorterCatalog.get(key);if(item?.kind==='hololive'||item?.song?.hololive||/^official:m[0-9]{4,}:/.test(key+':'))for(const id of favoriteSelectedVocalists(key,item))ids.add(id);}for(const id of [...ids].sort())stats.push({id,name:id.slice(5),counts:sorterTiers.map(()=>0),ranks:[],original:stats.length});}for(var key of sorterUnique(keys.map(sorterCanonicalKey))){var identity=sorterIdentity(key),tier=sorterTiers.indexOf(assignments[identity]);if(tier<0)continue;var item=sorterCatalog.get(key);if(!item)continue;for(var id of favoriteSelectedVocalists(key,item)){var stat=stats.find(x=>x.id===id);if(!stat)continue;stat.counts[tier]++;var position=positions.get(identity);if(position!==undefined)stat.ranks.push(position);}}for(var stat of stats)stat.ranks.sort((a,b)=>a-b);stats.sort((a,b)=>{for(var i=0;i<sorterTiers.length;i++){var diff=b.counts[i]-a.counts[i];if(diff)return diff;}for(var i=0;i<Math.max(a.ranks.length,b.ranks.length);i++){var x=a.ranks[i]??Infinity,y=b.ranks[i]??Infinity;if(x!==y)return x<y?-1:1;}return a.original-b.original;});return stats.map(({id,name})=>({id,name}));}
function favoriteUnitsFor(song){return song?.hololive?String(song.characterGroupNames||'').split(',').map(n=>n.trim()).filter(Boolean).map(n=>'holo:'+n):[favoriteUnitId(song?.unit)];}function favoriteUnitId(value){const v=String(value||'').toLowerCase().normalize('NFKC').replace(/[^a-z0-9]/g,'');if(/instrumental|instonly|^inst$/.test(v))return 'instrumental';if(/piapro|virtualsinger|^vs$/.test(v))return 'piapro';if(/leoneed|lightsound|^ln$/.test(v))return 'light_sound';if(/moremorejump|idol|^mmj$/.test(v))return 'idol';if(/vividbadsquad|street|^vbs$/.test(v))return 'street';if(/wonderland|themepark|^wxs$|^ws$|^wandasho$/.test(v))return 'theme_park';if(/nightcord|schoolrefusal|25|^niigo$/.test(v))return 'school_refusal';return 'other';}
function renderFavoriteUnits(keys,assignments,ranked){const select=$('favoriteUnit'),root=$('favoriteUnitIcons'),positions=favoriteGlobalPositions(ranked,assignments),stats=Array.from(select.options).slice(1).map(o=>({id:o.value,counts:sorterTiers.map(()=>0),ranks:[]}));for(const key of sorterUnique(keys.map(sorterCanonicalKey))){const id=sorterIdentity(key),tier=sorterTiers.indexOf(assignments[id]),members=favoriteUnitsFor(sorterCatalog.get(key)?.song);if(tier<0)continue;for(const stat of stats.filter(x=>members.includes(x.id))){stat.counts[tier]++;if(positions.has(id))stat.ranks.push(positions.get(id));}}for(const stat of stats)stat.ranks.sort((a,b)=>a-b);stats.sort((a,b)=>{for(let i=0;i<sorterTiers.length;i++)if(a.counts[i]!==b.counts[i])return b.counts[i]-a.counts[i];for(let i=0;i<Math.max(a.ranks.length,b.ranks.length);i++){let x=a.ranks[i]??Infinity,y=b.ranks[i]??Infinity;if(x!==y)return x<y?-1:1;}return 0;});root.replaceChildren();root.classList.toggle('has-selection',Boolean(select.value));for(const stat of stats){const id=stat.id,fold=id.toLowerCase().replace(/[^a-z0-9]/g,''),slug=({virtualsinger:'piapro',piapro:'piapro',vs:'piapro',leoneed:'light_sound',lightsound:'light_sound',ln:'light_sound',moremorejump:'idol',idol:'idol',mmj:'idol',vividbadsquad:'street',street:'street',vbs:'street',wonderlandsshowtime:'theme_park',themepark:'theme_park',wxs:'theme_park',nightcordat2500:'school_refusal',schoolrefusal:'school_refusal',n25:'school_refusal'})[fold],button=make('button','favorite-vocalist-filter unit-filter',slug?({piapro:'VS',light_sound:'L/n',idol:'MMJ',street:'VBS',theme_park:'WxS',school_refusal:'25'})[slug]:id.startsWith('holo:')?id.slice(5):id==='instrumental'?'Instrumental':'Other');button.title=id;button.setAttribute('aria-pressed',String(select.value===id));if(slug){button.dataset.unit=slug;button.dataset.source='https://sekai.best/unit/'+slug;const img=make('img');img.alt=button.textContent;img.src='https://sekai.best/images/en/logol_outline/logo_'+slug+'.png';img.onerror=()=>{button.textContent=img.alt;};button.replaceChildren(img);}button.onclick=()=>{select.value=select.value===id?'':id;select.onchange();};root.append(button);}}
$('favoriteUnitToggle').onclick=function(){const expanded=this.getAttribute('aria-expanded')==='true';this.setAttribute('aria-expanded',String(!expanded));this.lastElementChild.textContent=expanded?'+':'−';$('favoriteUnitIcons').classList.toggle('hidden',expanded);};
function renderFavoriteVocalistFilters(assignments=sorterNormalizeAssignments(personalAccount?.songTiers),ranked=sorterNormalizeRanks(personalAccount?.favorites)){var root=$('favoriteVocalistFilters'),items=favoriteCharacterOrder(favoriteCatalogKeys,assignments,ranked);if($('sorterKind').value!=='hololive')items.push({id:'instrumental',name:'Instrumental'});for(const id of favoriteVocalistSelection)if(!items.some(x=>x.id===id))favoriteVocalistSelection.delete(id);var signature=items.map(x=>x.id+':'+Number(favoriteVocalistSelection.has(x.id))).join('|');if(root.dataset.signature===signature)return;root.dataset.signature=signature;root.replaceChildren();if(favoriteVocalistSelection.size){var clear=make('button','button small favorite-vocalist-clear','×');clear.type='button';clear.title='Clear characters';clear.setAttribute('aria-label','Clear characters');clear.onclick=()=>{if(sorterBusy)return;favoriteVocalistSelection.clear();updateFavoriteVocalistFilters();};root.append(clear);}for(var item of items){let id=item.id,name=item.name,button=make('button','favorite-vocalist-filter'+(id==='instrumental'?' instrumental':''));button.type='button';button.title=name;button.setAttribute('aria-label',name);button.setAttribute('aria-pressed',String(favoriteVocalistSelection.has(id)));if(id==='instrumental')button.textContent='Instrumental';else{var img=make('img');img.alt='';img.loading='lazy';img.src=id.startsWith('holo:')?window.xxHololiveIcon(name):favoriteVocalistIconBase+id+'.png';img.onerror=()=>{img.remove();button.append(make('span','favorite-vocalist-filter-fallback',name.split(' ').at(-1)));};button.append(img);}button.onclick=()=>{if(sorterBusy)return;if(favoriteVocalistSelection.has(id))favoriteVocalistSelection.delete(id);else favoriteVocalistSelection.add(id);updateFavoriteVocalistFilters();};root.append(button);}}
$('favoriteVocalistToggle').onclick=function(){var expanded=this.getAttribute('aria-expanded')==='true';this.setAttribute('aria-expanded',String(!expanded));$('favoriteVocalistToggleIcon').textContent=expanded?'+':'−';$('favoriteVocalistFilters').classList.toggle('hidden',expanded);};
function updateFavoriteVocalistFilters(){renderFavoriteVocalistFilters();if(!$('songSorter').classList.contains('hidden'))startSorter(false);else renderFavoriteOverview();}
function favoriteHasChart(song){return !sorterIsMedley(song)&&['ez','nm','hr','ex','ms','ap'].some(d=>Number(song?.[d+'PlayLevel'])>0);}
function favoriteGlobalPositions(ranked,assignments){assignments=sorterNormalizeAssignments(assignments);var counts=sorterTiers.map(t=>Object.values(assignments).filter(v=>v===t).length),used=sorterTiers.map(()=>0),positions=new Map();for(var key of sorterNormalizeRanks(ranked)){var id=sorterIdentity(key),tier=sorterTiers.indexOf(assignments[id]);if(tier>=0)positions.set(id,counts.slice(0,tier).reduce((a,b)=>a+b,0)+ ++used[tier]);}return positions;}
function favoriteOverviewRows(keys,ranked,category,assignments){var byId=new Map(sorterUnique(keys).map(k=>[sorterIdentity(k),k])),rankedKeys=sorterUnique(ranked).map(k=>byId.get(sorterIdentity(k))).filter(Boolean),placed=new Set(rankedKeys.map(sorterIdentity));var positions=assignments?favoriteGlobalPositions(ranked,assignments):null;var rows=rankedKeys.map((key,i)=>({key,position:positions?(positions.get(sorterIdentity(key))??null):i+1}));var remaining=Array.from(byId.values()).filter(k=>!placed.has(sorterIdentity(k))).sort((a,b)=>String(sorterCatalog.get(a)?.song.displayTitle||'').localeCompare(String(sorterCatalog.get(b)?.song.displayTitle||'')));rows.push(...remaining.map(key=>({key,position:null})));return rows.filter(row=>favoriteCategoryMatches(row.key,category));}
function favoriteCategoryMatches(key,category){
 var source=/^official:m[0-9]{4,}:/.test(key+':')?'hololive':key.split(':')[0];
 return category==='all'||category===source||(typeof favoriteSources!=='undefined'&&!!favoriteSources.get(sorterIdentity(key))?.has(category));
}
function favoriteVersionLabel(key,tracks){if(tracks.length<2)return '';var preference=localStorage.getItem(sorterPreferenceKey(key));return tracks.find(t=>t.id===preference||t.label===preference)?.label||'';}
function favoriteFilteredOverviewRows(keys,ranked,category,unit,managing,assignments){var allRows=favoriteOverviewRows(keys,ranked,managing?'all':category,assignments);if(managing)return allRows;if(unit)allRows=allRows.filter(x=>favoriteUnitsFor(sorterCatalog.get(x.key)?.song).includes(unit));allRows=allRows.filter(x=>favoriteMatchesVocalists(x.key));if(category!=='all'||unit||favoriteVocalistSelection.size){const ordered=allRows.filter(x=>x.position!==null).sort((a,b)=>a.position-b.position);ordered.forEach((row,i)=>{row.position=i+1});}return allRows;}
function favoriteVersionText(key,item,node){if(!localStorage.getItem(sorterPreferenceKey(key)))return;if(item.versionTracks){node.textContent=favoriteVersionLabel(key,item.versionTracks);return;}if(!favoriteVersionObserver){favoriteVersionObserver=new IntersectionObserver(entries=>{for(var entry of entries){if(!entry.isIntersecting)continue;favoriteVersionObserver.unobserve(entry.target);var el=entry.target,meta=el._favoriteTrack;if(!meta)continue;sorterGetTracks(meta.item).then(tracks=>{if(el.isConnected)el.textContent=favoriteVersionLabel(meta.key,tracks);}).catch(()=>{if(el.isConnected)el.textContent='';});}}, {rootMargin:'150px'});}node._favoriteTrack={key,item};favoriteVersionObserver.observe(node);}
function favoriteSongLink(key){var parts=key.split(':');return '#songs/'+(/^official:m[0-9]{4,}:/.test(key+':')?'hololive':parts[0])+'/'+encodeURIComponent(parts[1]||'');}
function favoriteOpenInfo(e,link){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();sorterStop();history.pushState({},'',link.getAttribute('href'));window.dispatchEvent(new PopStateEvent('popstate'));}
function favoriteBindJacket(button,key){
 var down=null,suppress=false,secondTap=false,tapTimer=null,feedbackTimer=null;
 function cancelTap(){if(tapTimer!==null){clearTimeout(tapTimer);tapTimer=null;}}
 function queue(){cancelTap();secondTap=false;var added=musicQueueAdd(key);button.dataset.queueFeedback=added?'Queued':'In queue';clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>{delete button.dataset.queueFeedback;},1100);}
 button.onpointerdown=e=>{if(e.button!==0)return;secondTap=tapTimer!==null;cancelTap();down={x:e.clientX,y:e.clientY,time:Date.now(),id:e.pointerId};suppress=false;};
 button.onpointermove=e=>{if(down&&down.id===e.pointerId&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>12){down=null;suppress=true;secondTap=false;cancelTap();}};
 button.onpointercancel=()=>{down=null;suppress=true;secondTap=false;cancelTap();};
 button.onpointerup=e=>{if(!down||down.id!==e.pointerId)return;var held=Date.now()-down.time>=500;down=null;if(held){cancelTap();secondTap=false;suppress=true;favoritePlay(key,true);}};
 button.oncontextmenu=e=>e.preventDefault();
 button.onclick=e=>{if(suppress){suppress=false;return;}if(e?.detail===0){cancelTap();favoritePlay(key,false);return;}if(secondTap||tapTimer!==null){queue();return;}tapTimer=setTimeout(()=>{tapTimer=null;if(button.isConnected!==false)favoritePlay(key,false);},280);};
 button.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){if(e.shiftKey){e.preventDefault();cancelTap();favoritePlay(key,true);}else if(e.ctrlKey){e.preventDefault();queue();}}};
}
function favoriteCanMove(ranked,assignments,key,direction){var id=sorterIdentity(key),at=ranked.findIndex(k=>sorterIdentity(k)===id),other=ranked[at+direction];return sorterTiers.includes(assignments[id])&&(at<0||!!other&&assignments[sorterIdentity(other)]===assignments[id]);}
function favoriteCard(entry,item,tier,editing,ranked,assignments,quota){
 var key=entry.key,song=item?.song||{},card=make('article','favorite-song-card'),jacket=make('button','favorite-jacket xx-preview-cover'),img=make('img'),rank=make('span','home-favorite-rank',entry.position===null?'':String(entry.position)),link=make('a','favorite-card-info'),title=make('span','favorite-card-title',window.xxSongTitles.pick(song)||'');jacket.type='button';jacket.dataset.favoriteKey=key;jacket.setAttribute('aria-label','Play preview of '+window.xxSongTitles.pick(song)+'; double tap to queue; hold for full audio');jacket.title='Tap to preview · Double tap to queue · Hold for full audio';jacket.setAttribute('aria-pressed',String(favoritePlayingKey===key));if(favoritePlayingKey===key)jacket.dataset.playing=favoritePlayingMode;
 window.xxSongCover.set(img,song,key.split(':')[0],UNKNOWN_JACKET);img.alt='';img.loading='lazy';img.draggable=false;jacket.append(img,rank);
 if(sorterTiers.includes(tier))card.dataset.tier=tier;
 favoriteBindJacket(jacket,key);link.href=favoriteSongLink(key);link.title=window.xxSongTitles.pick(song)||'';link.onclick=e=>favoriteOpenInfo(e,link);link.append(title);
 var version=make('div','home-favorite-version');link.append(version);if(item&&!editing)favoriteVersionText(key,item,version);card.append(jacket,link);if(editing&&item){var info=make('div','favorite-card-info');link.style.padding='0';info.append(link);card.append(info);if(item.kind==='official'){var mountVersion=async()=>{try{var tracks=await sorterGetTracks(item);if(!info.isConnected||tracks.length<2)return;var select=make('select','favorite-version-select');select.setAttribute('aria-label','Audio version');tracks.forEach(t=>select.append(new Option(t.label||t.id,t.id)));select.value=tracks[sorterTrackIndex(key,tracks)].id;select.onchange=()=>{var track=tracks.find(t=>t.id===select.value);localStorage.setItem(sorterPreferenceKey(key),track.id);localStorage.setItem(sorterPreferenceKey(key)+'.cacheLabel',track.label||'');schedulePersonalSettingsSync();if(musicPlayer.key===key)musicStartTrack(musicPlayer.index,!musicPlayer.paused,Number(musicPlayer.audio?.currentTime)||0);else if(favoritePlayingKey===key){var resume=sorterAudio?.currentTime||0;sorterStop();favoritePlay(key,false,resume);}renderFavoriteOverview();};info.append(select);}catch{}};if(item.versionTracks){queueMicrotask(mountVersion);}else{var observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();mountVersion();}else if(!info.isConnected)observer.disconnect();},{rootMargin:'100px'});observer.observe(info);}}}
 if(editing){
  card.dataset.favoriteRankKey=key;var grip=make('button','favorite-drag-handle','☰');grip.type='button';grip.setAttribute('aria-label','Drag to reorder '+window.xxSongTitles.pick(song));favoriteBindDrag(grip,key,tier);card.append(grip);
  var remove=make('button','favorite-card-remove','×');remove.type='button';remove.setAttribute('aria-label','Remove ranking for '+window.xxSongTitles.pick(song));remove.title='Remove ranking';remove.disabled=entry.position===null&&!sorterTiers.includes(tier);remove.onclick=()=>entry.position!==null?favoriteMove(key,0):favoriteSetTier(key,'');card.append(remove);
  var controls=make('div','favorite-card-controls'),selectTier=make('select'),placeholder=make('option','','Change tier');placeholder.value='';placeholder.disabled=true;selectTier.append(placeholder);selectTier.setAttribute('aria-label','Change tier for '+window.xxSongTitles.pick(song));sorterTiers.forEach(t=>{var o=make('option','',t);o.value=t;selectTier.append(o);});selectTier.value=tier||'';if(quota){for(const option of selectTier.options)if(option.value)option.disabled=option.value!==tier&&quota[option.value]===false;}else favoriteTierOptions(selectTier,key);selectTier.onchange=()=>favoriteSetTier(key,selectTier.value);controls.append(selectTier);
  [['↑','Move up',-1],['↓','Move down',1]].forEach(action=>{var b=make('button','',action[0]);b.type='button';b.title=action[1];b.setAttribute('aria-label',action[1]+' '+window.xxSongTitles.pick(song));b.disabled=favoritePending.size>0||!favoriteCanMove(ranked,assignments,key,action[2]);b.onclick=()=>favoriteMove(key,action[2]);controls.append(b);});card.append(controls);
 }return card;
}
function renderFavoriteOverview(){
 var a=personalAccount,list=$('personalFavorites'),status=$('favoriteOverviewStatus'),edit=$('favoriteEditOrder'),rankButton=$('favoriteRankRated');if(!a)return;
 var open=!$('songSorter').classList.contains('hidden'),managing=favoriteEditing&&!open;$('favoriteKindSwitch').classList.toggle('hidden',managing);$('favoriteUnitPanel').classList.toggle('hidden',managing||open||$('sorterKind').value==='custom');$('favoriteVocalistPanel').classList.toggle('hidden',open||managing||$('sorterKind').value==='custom');if($('sorterKind').value==='custom')$('favoriteUnit').value='';list.classList.toggle('hidden',open);status.classList.toggle('hidden',open);edit.classList.toggle('hidden',open||!favoriteCatalogReady||musicView==='popular');rankButton.classList.toggle('hidden',true);edit.textContent=favoriteEditing?'Done':'Manage';$('favoriteComparison').classList.toggle('hidden',open||managing||!favoriteCatalogReady);$('favoritePlaylist').classList.toggle('hidden',open||managing||!favoriteCatalogReady);$('favoriteShare').checked=a.settings?.shareSongRatings===true&&a.settings?.publicFavorites===true;
 var assignments=sorterNormalizeAssignments(a.songTiers),ranked=sorterNormalizeRanks(a.favorites);for(var [id,change] of favoritePending){if(change.tier)assignments[id]=change.tier;else delete assignments[id];ranked=ranked.filter(k=>sorterIdentity(k)!==id);}
 var optimistic={ranked,tierAssignments:assignments};for(var move of favoriteRankMoves)sorterSetRank(optimistic,move.key,move.direction);ranked=optimistic.ranked;$('songSorterOpen').classList.toggle('hidden',true);if(favoriteCatalogReady&&!managing)renderFavoriteVocalistFilters(assignments,ranked);if(open)return;if(favoriteVersionObserver)favoriteVersionObserver.disconnect();var keepY=managing&&list.getClientRects().length?window.scrollY:null;if(!favoriteCatalogReady){status.textContent='Loading songs…';return;}var sessionKeys=Object.values(sorterState?.sessions||{}).flatMap(session=>session.keys||[]),catalogKeys=sorterUnique([...favoriteCatalogKeys,...Array.from(sorterCatalog.keys()).filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song)),...sessionKeys.filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song))].map(sorterCanonicalKey)),allRows,rated;
 var unitSelect=$('favoriteUnit'),selectedUnit=unitSelect.value,category=$('sorterKind').value;if(!managing){var units=[...new Set(catalogKeys.filter(k=>favoriteCategoryMatches(k,category)).flatMap(k=>favoriteUnitsFor(sorterCatalog.get(k)?.song)).filter(Boolean))].sort();unitSelect.replaceChildren(new Option('All units',''),...units.map(u=>new Option(u,u)));unitSelect.value=category!=='custom'&&units.includes(selectedUnit)?selectedUnit:'';renderFavoriteUnits(catalogKeys,assignments,ranked);}allRows=favoriteFilteredOverviewRows(catalogKeys,ranked,category,unitSelect.value,managing,assignments);rated=allRows.filter(x=>sorterTiers.includes(assignments[sorterIdentity(x.key)])).length;var canRate=catalogKeys.some(k=>(favoriteCategoryMatches(k,category))&&(!unitSelect.value||favoriteUnitsFor(sorterCatalog.get(k)?.song).includes(unitSelect.value))&&favoriteMatchesVocalists(k)&&!sorterTiers.includes(assignments[sorterIdentity(k)]));$('songSorterOpen').classList.toggle('hidden',managing||!canRate||musicView==='popular');var anyUnrated=catalogKeys.some(k=>!sorterTiers.includes(assignments[sorterIdentity(k)]));for(const el of document.querySelectorAll('[data-page="favorites"],[data-music-view="favorites"],#songSorterOpen'))el.dataset.unrated=String(anyUnrated);status.textContent=rated+' / '+allRows.length+' tiered · '+allRows.filter(x=>x.position!==null).length+' ranked';rankButton.classList.add('hidden');rankButton.disabled=favoritePending.size>0;
 if(musicView==='popular'){popularLimit=60;renderMusicPopular();return;}if(!managing){loadFavoriteComparisonUsers();renderFavoriteComparison();}var rows=allRows.filter(x=>x.position!==null||sorterTiers.includes(assignments[sorterIdentity(x.key)]));rows.sort((x,y)=>{var tx=sorterTiers.indexOf(assignments[sorterIdentity(x.key)]),ty=sorterTiers.indexOf(assignments[sorterIdentity(y.key)]);return (tx<0?sorterTiers.length:tx)-(ty<0?sorterTiers.length:ty)||(x.position??Infinity)-(y.position??Infinity)||0;});
 if(!managing){rows=rows.filter(x=>favoriteTierVisible(assignments[sorterIdentity(x.key)]));updateFavoritePlaylist(rows,assignments);}if(musicPlayer.key){musicRender();favoriteTierOptions($('musicTierPicker'),musicPlayer.key);}list.classList.toggle('favorite-editing',favoriteEditing);var fragment=document.createDocumentFragment(),group=null;
 var quota=null;if(managing){const counts={};for(const value of Object.values(assignments))counts[value]=(counts[value]||0)+1;const total=sorterUnique(Array.from(sorterCatalog.keys()).filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song))).length;quota=Object.fromEntries(Object.entries({SSS:.06,SS:.12,S:.24,D:.2,E:.09}).map(([t,cap])=>[t,(counts[t]||0)<Math.floor(total*cap)]));}var tierActions=make('div','favorite-tier-actions');tierActions.append($('songSorterOpen'),rankButton,edit);
 for(var entry of rows){
  let key=entry.key,item=sorterCatalog.get(key);
  var tier=assignments[sorterIdentity(key)],section=sorterTiers.includes(tier)?tier:'No tier';if(section!==group){group=section;var header=make('div','favorite-tier-heading');header.dataset.tier=section;header.append(make('strong','',section),make('span','muted',String(rows.filter(x=>(sorterTiers.includes(assignments[sorterIdentity(x.key)])?assignments[sorterIdentity(x.key)]:'No tier')===section).length)));if(!tierActions.parentNode)header.append(tierActions);fragment.append(header);}
  fragment.append(favoriteCard(entry,item,tier,favoriteEditing,ranked,assignments,quota));
 }
 if(!rows.length)fragment.append(tierActions);if(!rows.length)fragment.append(make('p','muted',!managing&&(favoriteVocalistSelection.size||unitSelect.value||Object.keys(assignments).length)?'No rated songs match these filters.':'No songs rated yet.'));list.replaceChildren(fragment);if(keepY!==null&&window.scrollY!==keepY)window.scrollTo({top:keepY,behavior:'instant'});
}
var musicView='favorites',popularCache=null,popularPending=null,popularLimit=60;
const popularityPoints={SSS:39,SS:32,S:26,A:20,B:15,C:10,D:5,E:1};
function popularAggregate(profiles){const totals=new Map();for(const profile of profiles){for(const [id,tier] of Object.entries(sorterNormalizeAssignments(profile.songTiers))){if(!Object.hasOwn(popularityPoints,tier))continue;const t=totals.get(id)||{sum:0,count:0};t.sum+=popularityPoints[tier];t.count++;totals.set(id,t);}}return [...totals].filter(([id,t])=>t.count>=2).map(([id,t])=>{const average=t.sum/t.count,tier=sorterTiers.reduce((best,next)=>Math.abs(popularityPoints[next]-average)<Math.abs(popularityPoints[best]-average)?next:best);return {id,average,tier,count:t.count};}).sort((a,b)=>b.average-a.average||a.id.localeCompare(b.id));}
async function popularProfiles(){const viewer=personalAccount?.handle;if(!viewer)throw Error('Sign in to view community ratings');if(popularCache?.viewer===viewer&&Date.now()-popularCache.time<60000)return popularCache.profiles;if(popularPending?.viewer===viewer)return popularPending.promise;const promise=(async()=>{let offset=0,users=[];do{const page=await api('/api/user/rating-comparison?offset='+offset);users.push(...page.users);offset=page.nextOffset;}while(offset!==null);const profiles=[];for(let i=0;i<users.length;i+=4){profiles.push(...await Promise.all(users.slice(i,i+4).map(u=>api('/api/user/rating-comparison?handle='+encodeURIComponent(u.handle)))));}if(personalAccount?.handle!==viewer)throw Error('Account changed');popularCache={viewer,time:Date.now(),profiles:profiles.filter(p=>p?.songTiers)};return popularCache.profiles;})();popularPending={viewer,promise};try{return await promise;}finally{if(popularPending?.promise===promise)popularPending=null;}}
function canCompareRatings(){return String(personalAccount?.handle)==='163292'||personalAccount?.settings?.shareSongRatings===true;}
async function popularRows(){const viewer=personalAccount?.handle,epoch=ratingReadEpoch;if(popularRowsCache?.viewer===viewer&&popularRowsCache.epoch===epoch&&Date.now()-popularRowsCache.time<60000)return popularRowsCache.rows;let offset=0,totals=new Map();do{const page=await api('/api/user/rating-comparison?community=1&offset='+offset);for(const [id,t] of Object.entries(page.totals)){const key=sorterIdentity(id),old=totals.get(key)||{sum:0,count:0};old.sum+=t.sum;old.count+=t.count;totals.set(key,old);}offset=page.nextOffset;}while(offset!==null);const rows=[...totals].filter(([id,t])=>t.count>=2).map(([id,t])=>{const average=t.sum/t.count,tier=sorterTiers.reduce((best,next)=>Math.abs(popularityPoints[next]-average)<Math.abs(popularityPoints[best]-average)?next:best);return {id,average,tier,count:t.count};}).sort((a,b)=>b.average-a.average||a.id.localeCompare(b.id));if(personalAccount?.handle===viewer&&ratingReadEpoch===epoch)popularRowsCache={viewer,epoch,time:Date.now(),rows};return rows;}
async function communityComparison(){const rows=await popularRows();return {handle:'community',displayName:'Community',shared:true,averages:Object.fromEntries(rows.map(r=>[r.id,r.average])),songTiers:Object.fromEntries(rows.map(r=>[r.id,r.tier]))};}
var popularJumpKey=null;
let popularRowsCache=null,popularRenderVersion=0;
$('musicPopularSearch').oninput=()=>renderMusicPopular();
async function renderMusicPopular(){const version=++popularRenderVersion,status=$('musicPopularStatus'),list=$('musicPopularList');status.textContent='Loading community ratings…';try{const rows=await popularRows();if(musicView!=='popular'||version!==popularRenderVersion)return;const keys=new Map(favoriteCatalogKeys.filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song)).map(k=>[sorterIdentity(k),k]));const category=$('sorterKind').value,unit=$('favoriteUnit').value;const eligible=rows.filter(r=>{const k=keys.get(r.id);return k&&(r.id===popularJumpKey||(favoriteCategoryMatches(k,category))&&(!unit||favoriteUnitsFor(sorterCatalog.get(k)?.song).includes(unit))&&favoriteMatchesVocalists(k)&&Number.isFinite(window.xxSongSearch.score(window.xxSongSearch.index(sorterCatalog.get(k).song),$('musicPopularSearch').value)));});status.textContent=eligible.length+' songs';list.replaceChildren();for(const [i,r] of eligible.entries()){const key=keys.get(r.id),item=sorterCatalog.get(key),row=make('div','favorite-compare-row'),img=make('img');row.classList.add('popular-song-row');row.dataset.tier=r.tier;window.xxSongCover.set(img,item.song,item.kind,UNKNOWN_JACKET);img.loading='lazy';img.alt='';row.dataset.favoriteKey=key;if(favoritePlayingKey===key)row.dataset.playing=favoritePlayingMode;const cover=make('div','popular-cover xx-preview-cover'),rank=make('span','home-favorite-rank sorter-tier-badge',String(rows.indexOf(r)+1));rank.dataset.tier=r.tier;cover.append(img,rank);const title=make('strong','',window.xxSongTitles.pick(item.song));const score=make('span','sorter-tier-badge popular-score',r.average.toFixed(2));score.dataset.tier=r.tier;score.setAttribute('aria-label',r.average.toFixed(2)+' out of 39, '+r.count+' ratings');row.append(cover,title,score);img.draggable=false;favoriteBindJacket(cover,key);favoriteBindJacket(score,key);const wrap=make('div','popular-song-wrap'),details=make('div','popular-rating-strip');details.hidden=true;wrap.append(row,details);list.append(wrap);if(r.id===popularJumpKey){popularJumpKey=null;requestAnimationFrame(()=>{if(wrap.isConnected){const header=document.querySelector('.topbar');wrap.style.scrollMarginTop=((header?.getBoundingClientRect().height||0)+12)+'px';wrap.scrollIntoView({block:'start',behavior:'smooth'});}});}row.setAttribute('aria-expanded','false');row.onclick=async e=>{if(cover.contains(e.target)||score.contains(e.target))return;details.hidden=!details.hidden;row.setAttribute('aria-expanded',String(!details.hidden));if(details.hidden)return;details.replaceChildren();if(!canCompareRatings()){details.append(make('span','muted','Share your song ratings to see individual ratings.'));return;}try{const profiles=await popularProfiles();if(!canCompareRatings()||!wrap.isConnected)return;const self=sorterNormalizeAssignments(personalAccount.songTiers)[r.id];const others=profiles.filter(p=>(p.shared||String(personalAccount?.handle)==='163292')&&p.handle!==personalAccount.handle).map(p=>({name:p.displayName,tier:sorterNormalizeAssignments(p.songTiers)[r.id]})).filter(p=>p.tier).sort((a,b)=>sorterTiers.indexOf(a.tier)-sorterTiers.indexOf(b.tier)||a.name.localeCompare(b.name));for(const p of [{name:'You',tier:self},...others]){const cell=make('div','popular-rating-cell'),badge=make('span','sorter-tier-badge',p.tier||'—');if(p.tier)badge.dataset.tier=p.tier;cell.append(make('span','',p.name),badge);details.append(cell);}}catch(e){details.textContent=e.message;}};}}catch(e){status.textContent=e.message;list.replaceChildren();}}
for(const button of $('musicSubtabs').querySelectorAll('button'))button.onclick=()=>{musicView=button.dataset.musicView;for(const b of $('musicSubtabs').querySelectorAll('button')){b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));}$('musicFavoritesContent').hidden=musicView!=='favorites';$('musicPopular').hidden=musicView!=='popular';$('musicPopularStatus').hidden=musicView!=='popular';$('favoriteOverviewStatus').hidden=musicView!=='favorites';if(musicView==='popular'){favoriteEditing=false;sorterStop();$('songSorter').classList.add('hidden');}renderFavoriteOverview();};
var favoriteComparisonData=null,favoriteComparisonFilter='all',favoriteComparisonOrder='self',favoriteComparisonRequest=0,favoriteComparisonUsersViewer='',favoriteComparisonUsersLoaded=0,favoriteComparisonUsersLoading=false,favoriteComparisonUsersVersion=0;
function favoriteComparisonRows(keys,mine,theirs,includeUnmatched=false){var a=sorterNormalizeAssignments(mine),b=sorterNormalizeAssignments(theirs);return sorterUnique(keys.map(sorterCanonicalKey)).flatMap(key=>{var id=sorterIdentity(key),x=a[id],y=b[id],hasMine=sorterTiers.includes(x),hasTheirs=sorterTiers.includes(y);if(!hasTheirs||!hasMine&&!includeUnmatched)return [];return [{key,mine:hasMine?x:null,theirs:y,diff:hasMine?Math.abs(sorterTiers.indexOf(x)-sorterTiers.indexOf(y)):null}];}).sort((x,y)=>(x.mine===null?sorterTiers.length:sorterTiers.indexOf(x.mine))-(y.mine===null?sorterTiers.length:sorterTiers.indexOf(y.mine))||sorterTiers.indexOf(x.theirs)-sorterTiers.indexOf(y.theirs)||String(sorterCatalog.get(x.key)?.song.displayTitle||'').localeCompare(String(sorterCatalog.get(y.key)?.song.displayTitle||'')));}
function groupRatingRows(keys,mine,players,order='self'){
 const maps=[mine,...players.map(p=>p.songTiers)].map(x=>sorterNormalizeAssignments(x));
 return sorterUnique(keys.map(sorterCanonicalKey)).flatMap(key=>{
  const id=sorterIdentity(key),values=maps.map(m=>m[id]||null);
  if(!values.slice(1).some(Boolean))return [];
  const ranks=values.filter(Boolean).map(t=>sorterTiers.indexOf(t));
  return [{key,values,complete:ranks.length===maps.length,spread:Math.max(...ranks)-Math.min(...ranks)}];
 }).sort((a,b)=>{if(order==='gap'&&a.spread!==b.spread)return b.spread-a.spread;const community=players.find(p=>p.handle==='community');if(order==='community'&&community){const delta=(community.averages?.[sorterIdentity(b.key)]??-1)-(community.averages?.[sorterIdentity(a.key)]??-1);if(delta)return delta;}const selected=order==='self'||order==='gap'?0:players.findIndex(p=>String(p.handle)===order)+1;const columns=[selected,...maps.map((_,i)=>i).filter(i=>i!==selected)];for(const i of columns){const x=a.values[i]?sorterTiers.indexOf(a.values[i]):sorterTiers.length,y=b.values[i]?sorterTiers.indexOf(b.values[i]):sorterTiers.length;if(x!==y)return x-y;}return String(sorterCatalog.get(a.key)?.song.displayTitle||'').localeCompare(String(sorterCatalog.get(b.key)?.song.displayTitle||''));});
}
async function loadFavoriteComparisonUsers(refresh=false){var viewer=personalAccount?.handle,select=$('favoriteCompareHandle');if(!viewer)return;if(favoriteComparisonUsersViewer!==viewer){favoriteComparisonUsersViewer=viewer;for(const extra of compareSelects.slice(1)){extra.replaceChildren();extra.hidden=true;}favoriteComparisonUsersLoading=false;favoriteComparisonUsersLoaded=0;favoriteComparisonData=null;favoriteComparisonRequest++;$('favoriteCompareResults').replaceChildren();select.replaceChildren(new Option('Loading users…',''));select.disabled=true;}if(favoriteComparisonUsersLoading||favoriteComparisonUsersLoaded&&(!refresh||Date.now()-favoriteComparisonUsersLoaded<60000))return;favoriteComparisonUsersLoading=true;var version=++favoriteComparisonUsersVersion,users=[],offset=0;try{do{var page=await api('/api/user/rating-comparison?offset='+offset);if(version!==favoriteComparisonUsersVersion||personalAccount?.handle!==viewer)return;users.push(...page.users);offset=page.nextOffset;}while(offset!==null);users.sort((a,b)=>a.displayName.localeCompare(b.displayName)||a.handle.localeCompare(b.handle));var selected=select.value,counts=new Map();users.forEach(u=>counts.set(u.displayName,(counts.get(u.displayName)||0)+1));select.replaceChildren(new Option(canCompareRatings()?'Select a user':'Share ratings to compare with users',''),new Option('Community','community'),...users.filter(u=>canCompareRatings()&&(u.shared||String(personalAccount?.handle)==='163292')).map(u=>new Option(u.displayName+(counts.get(u.displayName)>1?' #'+u.handle:'')+(u.shared?'':' · Private'),u.handle)));select.disabled=false;if(selected==='community'||users.some(u=>u.handle===selected))select.value=selected;else if(selected){favoriteComparisonData=null;favoriteComparisonRequest++;$('favoriteCompareResults').replaceChildren();}const before=compareSelects.map(o=>o.value).join(',');
syncCompareSelectors();
if(before!==compareSelects.map(o=>o.value).join(','))compareSelects[0].onchange();
favoriteComparisonUsersLoaded=Date.now();}catch(e){if(version!==favoriteComparisonUsersVersion)return;if(!favoriteComparisonUsersLoaded){select.replaceChildren(new Option('Could not load users',''));select.disabled=true;var retry=make('button','button small favorite-compare-retry','Retry');retry.type='button';retry.onclick=()=>loadFavoriteComparisonUsers(true);$('favoriteCompareResults').replaceChildren(retry);}}finally{if(version===favoriteComparisonUsersVersion)favoriteComparisonUsersLoading=false;}}
function renderFavoriteComparison(){var root=$('favoriteCompareResults'),data=favoriteComparisonData;if(!data)return;if(data.viewer!==personalAccount?.handle||(!canCompareRatings()&&data.players.some(p=>p.handle!=='community'))){favoriteComparisonData=null;root.replaceChildren();return;}root.replaceChildren();var keys=favoriteCatalogKeys.filter(k=>($('sorterKind').value==='all'||k.startsWith($('sorterKind').value+':'))&&(!$('favoriteUnit').value||favoriteUnitsFor(sorterCatalog.get(k)?.song).includes($('favoriteUnit').value))&&favoriteMatchesVocalists(k));
 const players=data.players,rows=groupRatingRows(keys,personalAccount.songTiers,players,favoriteComparisonOrder);
 const all=rows.filter(r=>r.complete),same=all.filter(r=>!r.spread);
 const stats=make('div','favorite-compare-summary');
 for(const [value,title] of [[rows.length,'Songs'],[all.length,'Everyone rated'],[all.length?Math.round(same.length/all.length*100)+'%':'–','Same tier']]){
  const stat=make('div','favorite-compare-stat');stat.append(make('strong','',value),make('span','',title));stats.append(stat);
 }
 root.append(stats);
 const filter=make('select','favorite-compare-select');filter.setAttribute('aria-label','Compare rating filter');
 for(const [id,title] of [['all','All rated songs'],['both','Everyone rated'],['different','Different tiers'],['same','Same tier'],['unrated','Not rated by you']])filter.append(new Option(title,id));
 filter.value=favoriteComparisonFilter;filter.onchange=()=>{favoriteComparisonFilter=filter.value;renderFavoriteComparison();};
 const table=make('div','');table.style.overflowX='auto';
 const columns='repeat('+(players.length+1)+',58px)',width=(148+64*(players.length+1))+'px';
 const header=make('div','favorite-compare-heading');header.style.gridTemplateColumns='minmax(0,1fr) '+columns;header.style.minWidth=width;
 header.append(make('span','','Song'),make('span','','You'));
 for(const player of players){
  const name=player.handle==='community'?make('span','','Community'):playerLink(player.handle,player.displayName);name.title=player.displayName+' #'+player.handle;name.style.overflowWrap='anywhere';header.append(name);
 }
 table.append(header);const order=make('select','favorite-compare-select');order.setAttribute('aria-label','Comparison sort order');order.append(new Option('Sort by you','self'),...players.map(p=>new Option('Sort by '+p.displayName,String(p.handle))),new Option('Biggest gap','gap'));if(!Array.from(order.options).some(o=>o.value===favoriteComparisonOrder))favoriteComparisonOrder='self';order.value=favoriteComparisonOrder;order.onchange=()=>{favoriteComparisonOrder=order.value;renderFavoriteComparison();};const controls=make('div','');controls.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px';controls.append(filter,order);root.append(controls,table);
 const filtered=rows.filter(r=>({all:true,both:r.complete,different:r.spread>0,same:r.complete&&!r.spread,unrated:!r.values[0]})[favoriteComparisonFilter]);
 const quotaAssignments=sorterNormalizeAssignments(personalAccount.songTiers);for(const [id,change] of favoritePending){if(change.tier)quotaAssignments[id]=change.tier;else delete quotaAssignments[id];}const counts={};for(const t of Object.values(quotaAssignments))counts[t]=(counts[t]||0)+1;const total=sorterUnique(Array.from(sorterCatalog.keys()).filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song))).length;const quota=Object.fromEntries(Object.entries({SSS:.06,SS:.12,S:.24,D:.2,E:.09}).map(([t,cap])=>[t,(counts[t]||0)<Math.floor(total*cap)]));
 for(const r of filtered){
  const item=sorterCatalog.get(r.key),row=make('div','favorite-compare-row'),img=make('img');
  row.style.gridTemplateColumns='42px minmax(0,1fr) '+columns;row.style.minWidth=width;row.style.contentVisibility='auto';row.style.containIntrinsicSize='54px';
  window.xxSongCover.set(img,item.song,item.kind,UNKNOWN_JACKET);img.loading='lazy';img.alt='';img.draggable=false;row.dataset.favoriteKey=r.key;row.setAttribute('aria-pressed',String(favoritePlayingKey===r.key));if(favoritePlayingKey===r.key)row.dataset.playing=favoritePlayingMode;row.tabIndex=0;row.setAttribute('aria-label','Play '+window.xxSongTitles.pick(item.song)+'; hold for full audio');favoriteBindJacket(row,r.key);row.addEventListener('keydown',e=>{if(e.target===row&&(e.key==='Enter'||e.key===' ')&&!e.shiftKey&&!e.ctrlKey){e.preventDefault();favoritePlay(r.key,false);}});row.append(img,make('strong','',window.xxSongTitles.pick(item.song)));
  for(const [index,tier] of r.values.entries()){
   const badge=make(index===0?'select':'span','sorter-tier-badge'+(tier?'':' favorite-no-tier'),index===0?'':tier||'–');if(tier)badge.dataset.tier=tier;
   if(index===0){badge.classList.add('favorite-compare-tier-picker');badge.setAttribute('aria-label','Change your tier for '+window.xxSongTitles.pick(item.song));badge.append(new Option('–',''),...sorterTiers.map(t=>new Option(t,t)));badge.value=tier||'';for(const option of badge.options)if(option.value)option.disabled=option.value!==quotaAssignments[sorterIdentity(r.key)]&&quota[option.value]===false;for(const event of ['pointerdown','pointerup','pointermove','pointercancel','click','keydown','contextmenu'])badge.addEventListener(event,e=>e.stopPropagation());badge.onchange=()=>{favoriteSetTier(r.key,badge.value);};}else if(players[index-1]?.handle==='community'&&tier){badge.tabIndex=0;badge.style.cursor='pointer';badge.setAttribute('role','button');badge.setAttribute('aria-label','View song in Popular');for(const event of ['pointerdown','pointerup','pointermove','pointercancel','click','keydown','contextmenu'])badge.addEventListener(event,e=>e.stopPropagation());const jump=()=>{popularJumpKey=sorterIdentity(r.key);$('sorterKind').value='all';$('favoriteUnit').value='';favoriteVocalistSelection.clear();syncFavoriteKindSwitch();$('musicSubtabs').querySelector('[data-music-view="popular"]').click();};badge.onclick=jump;badge.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();jump();}};}row.append(badge);
  }
  table.append(row);
 }
 if(!filtered.length)root.append(make('p','favorite-compare-status','No songs match this comparison filter.'));}
$('favoriteShare').onchange=async function(){var share=this.checked;this.disabled=true;try{await patchPersonalAccount({settings:{shareSongRatings:share,publicFavorites:share}});}catch(e){this.checked=!share;$('favoriteCompareResults').textContent=e.message;}finally{this.disabled=false;}};
const compareSelects=[$('favoriteCompareHandle')];
for(let i=2;i<=2;i++){
 const select=make('select','favorite-compare-select');select.setAttribute('aria-label','Compare user '+i);
 select.hidden=true;compareSelects[0].parentNode.append(select);compareSelects.push(select);
}
function syncCompareSelectors(){
 const selected=compareSelects.map(s=>s.value).filter(Boolean);
 compareSelects.forEach((select,i)=>{
  if(i){
   select.replaceChildren(new Option('Add another user',''),...Array.from(compareSelects[0].options).slice(1).map(o=>new Option(o.text,o.value)));
   select.hidden=i>selected.length||compareSelects[0].options.length<=i+1;
  }
  select.value=selected[i]||'';
  for(const opt of select.options)opt.disabled=!!opt.value&&opt.value!==select.value&&selected.includes(opt.value);
 });
}
for(const select of compareSelects){
 select.onfocus=()=>loadFavoriteComparisonUsers(true);
 select.onchange=async function(){
  syncCompareSelectors();
  const request=++favoriteComparisonRequest,viewer=personalAccount?.handle,handles=compareSelects.map(s=>s.value).filter(Boolean),root=$('favoriteCompareResults');
  favoriteComparisonData=null;root.replaceChildren();if(!handles.length)return;if(!canCompareRatings()&&handles.some(h=>h!=='community')){root.textContent='Share your song ratings to compare with other users.';return;}
  root.textContent='Loading ratings…';
  try{
   const players=await Promise.all(handles.map(handle=>handle==='community'?communityComparison():api('/api/user/rating-comparison?handle='+encodeURIComponent(handle))));
   if(request!==favoriteComparisonRequest||viewer!==personalAccount?.handle)return;
   favoriteComparisonData={players,viewer};favoriteComparisonFilter='all';if(!['self','gap',...players.map(p=>String(p.handle))].includes(favoriteComparisonOrder))favoriteComparisonOrder='self';renderFavoriteComparison();
  }catch(e){if(request===favoriteComparisonRequest)root.textContent=e.message;}
 };
}
function favoritePreviewMoved(key){if(!favoriteEditing)return;key=sorterCanonicalKey(key);if(musicPlayer.key&&sorterIdentity(musicPlayer.key)===sorterIdentity(key)&&(!musicPlayer.paused||musicPlayer.loading))return;if(favoritePlayingKey===key&&favoritePlayingMode==='preview')return;favoritePlay(key,false);}
function favoriteTierAllowed(key,tier,source){var caps={SSS:.06,SS:.12,S:.24,D:.2,E:.09};if(!Object.hasOwn(caps,tier))return true;var assignments=sorterNormalizeAssignments(source||personalAccount?.songTiers);if(!source)for(var [id,change] of favoritePending){if(change.tier)assignments[id]=change.tier;else delete assignments[id];}if(assignments[sorterIdentity(key)]===tier)return true;var total=sorterUnique(Array.from(sorterCatalog.keys()).filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song))).length;return Object.values(assignments).filter(t=>t===tier).length<Math.floor(total*caps[tier]);}
function favoriteTierOptions(select,key,source){for(var option of select.options)if(option.value)option.disabled=!favoriteTierAllowed(key,option.value,source);}
var favoriteTierBatch=null;
function favoriteSetTier(key,tier){
 if(!favoriteTierAllowed(key,tier)){renderFavoriteOverview();return Promise.resolve(false);}
 var id=sorterIdentity(key),change={tier},account=personalAccount;
 favoritePending.set(id,change);favoritePreviewMoved(key);renderFavoriteOverview();
 if(favoriteTierBatch&&favoriteTierBatch.account===account){favoriteTierBatch.changes.push({id,key,tier,change});return favoriteTierBatch.promise;}
 var batch={account,changes:[{id,key,tier,change}]};favoriteTierBatch=batch;
 batch.promise=favoriteQueue=favoriteQueue.catch(()=>{}).then(async()=>{
  await new Promise(resolve=>setTimeout(resolve,300));
  if(favoriteTierBatch===batch)favoriteTierBatch=null;
  try{
   if(personalAccount!==account)return false;
   var saved=await api('/api/user/sorter');if(personalAccount!==account)return false;
   if(!saved||saved.tierVersion!==1)saved={tierVersion:1,kind:$('sorterKind').value,ranked:account.favorites||[],pending:[],tierAssignments:{},sessions:{}};
   sorterNormalizeState(saved);var changed=false;
   for(var item of batch.changes){if(!favoriteTierAllowed(item.key,item.tier,saved.tierAssignments)){setStatus($('personalStatus'),'Tier quota reached','error');continue;}sorterRetier(saved,item.key,item.tier);changed=true;}
   if(changed){await api('/api/user/sorter',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(saved)});if(personalAccount===account){sorterState=saved;account.favorites=saved.ranked.slice();account.songTiers={...saved.tierAssignments};}}
   return changed;
  }catch(e){setStatus($('personalStatus'),e.message,'error');return false;}finally{for(var item of batch.changes)if(favoritePending.get(item.id)===item.change)favoritePending.delete(item.id);renderFavoriteOverview();if(musicPlayer.key)musicRender();}
 });return batch.promise;
}
function favoriteBindDrag(grip,key,tier){var target=null,after=false,active=false;function clear(){if(target)target.classList.remove('favorite-drop-before','favorite-drop-after');target=null;}grip.onpointerdown=e=>{if(e.button!==0||favoritePending.size||!sorterTiers.includes(tier))return;e.preventDefault();active=true;grip.setPointerCapture(e.pointerId);};grip.onpointermove=e=>{if(!active)return;clear();var row=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-favorite-rank-key]');if(!row||row.dataset.favoriteRankKey===key||row.dataset.tier!==tier)return;var rect=row.getBoundingClientRect();after=e.clientY>rect.top+rect.height/2;target=row;row.classList.add(after?'favorite-drop-after':'favorite-drop-before');};grip.onpointerup=e=>{if(!active)return;grip.onpointermove(e);active=false;var anchor=target?.dataset.favoriteRankKey;clear();if(anchor)favoriteMove(key,{anchor,after});};grip.onpointercancel=()=>{active=false;clear();};}
function favoriteRefreshRanks(){
 if(!favoriteEditing||favoritePending.size)return false;
 var list=$('personalFavorites'),cards=Array.from(list.querySelectorAll('[data-favorite-rank-key]'));if(!cards.length)return false;
 var assignments=sorterNormalizeAssignments(personalAccount.songTiers),root={ranked:sorterNormalizeRanks(personalAccount.favorites),tierAssignments:assignments};
 for(var move of favoriteRankMoves)sorterSetRank(root,move.key,move.direction);renderFavoriteVocalistFilters(assignments,root.ranked);
 var positions=favoriteGlobalPositions(root.ranked,assignments),groups=new Map();
 for(var card of cards){var key=card.dataset.favoriteRankKey,pos=positions.get(sorterIdentity(key)),tier=card.dataset.tier,rank=card.querySelector('.home-favorite-rank');if(rank)rank.textContent=pos||'';var remove=card.querySelector('.favorite-card-remove');if(remove)remove.disabled=!pos;var buttons=card.querySelectorAll('.favorite-card-controls button');if(buttons[0])buttons[0].disabled=!favoriteCanMove(root.ranked,assignments,key,-1);if(buttons[1])buttons[1].disabled=!favoriteCanMove(root.ranked,assignments,key,1);if(!groups.has(tier))groups.set(tier,[]);groups.get(tier).push(card);}
 for(var [tier,rows] of groups){var sorted=rows.slice().sort((a,b)=>(positions.get(sorterIdentity(a.dataset.favoriteRankKey))??Infinity)-(positions.get(sorterIdentity(b.dataset.favoriteRankKey))??Infinity)||String(sorterCatalog.get(a.dataset.favoriteRankKey)?.song.displayTitle||'').localeCompare(String(sorterCatalog.get(b.dataset.favoriteRankKey)?.song.displayTitle||'')));var header=Array.from(list.querySelectorAll('.favorite-tier-heading')).find(h=>h.dataset.tier===tier);if(!header)continue;var prev=header;for(var row of sorted){if(prev.nextElementSibling!==row)prev.after(row);prev=row;}}
 var status=$('favoriteOverviewStatus');status.textContent=status.textContent.replace(/\d+ ranked$/,String(cards.filter(card=>positions.has(sorterIdentity(card.dataset.favoriteRankKey))).length)+' ranked');return true;
}
function favoriteMove(key,direction){favoriteTierBatch=null;if(direction!==-1&&direction!==1&&direction!==0&&!direction?.anchor)return;var move={key,direction};favoriteRankMoves.push(move);if(direction!==0)favoritePreviewMoved(key);if(!favoriteRefreshRanks())renderFavoriteOverview();favoriteQueue=favoriteQueue.catch(()=>{}).then(async()=>{try{var saved=sorterState?.tierVersion===1?JSON.parse(JSON.stringify(sorterState)):await api('/api/user/sorter');if(!saved||!sorterSetRank(sorterNormalizeState(saved),key,direction))return;await api('/api/user/sorter',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(saved)});sorterState=saved;personalAccount.favorites=saved.ranked.slice();}catch(e){sorterState=null;setStatus($('personalStatus'),e.message,'error');}finally{favoriteRankMoves=favoriteRankMoves.filter(x=>x!==move);if(!favoriteRefreshRanks())renderFavoriteOverview();}});}
async function loadFavoriteOverview(){if(favoriteCatalogLoading)return;favoriteCatalogLoading=true;renderFavoriteOverview();try{var results=await Promise.allSettled(['official','custom','hololive'].map(sorterLoad));var keys=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);favoriteCatalogKeys=sorterIndexAliases('all',keys.filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song)));favoriteCatalogReady=true;renderFavoriteOverview();if(personalScoresReady)renderPersonalScores();if(results.some(r=>r.status==='rejected'))$('favoriteOverviewStatus').textContent+=' · Some songs unavailable';}catch(e){setStatus($('favoriteOverviewStatus'),e.message,'error');}finally{favoriteCatalogLoading=false;}}
$('favoriteUnit').onchange=()=>{if(!$('songSorter').classList.contains('hidden'))startSorter(false);else renderFavoriteOverview();};
$('favoriteEditOrder').onclick=()=>{if(favoritePlayingKey)sorterStop();favoriteEditing=!favoriteEditing;renderFavoriteOverview();};
window.xxToggleFavorite=function(key){if(!personalAccount){openLoginDialog();return Promise.resolve(false);}if(sorterIsMedley(sorterCatalog.get(sorterCanonicalKey(key))?.song))return Promise.resolve(false);var items=sorterNormalizeRanks(personalAccount.favorites),index=items.findIndex(k=>sorterIdentity(k)===sorterIdentity(key));if(index>=0)items.splice(index,1);else items.push(key);return patchPersonalAccount({favorites:items}).then(()=>index<0);};
window.xxIsFavorite=function(key){return !!personalAccount&&(personalAccount.favorites||[]).some(k=>sorterIdentity(k)===sorterIdentity(key));};
async function patchPersonalAccount(body){if(Array.isArray(body.favorites)){var saved=await api('/api/user/sorter')||{kind:'all',pending:[],comparisons:0};sorterNormalizeState(saved);saved.ranked=sorterNormalizeRanks(body.favorites);saved.current=null;saved.lo=0;saved.hi=0;delete saved.undo;await api('/api/user/sorter',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(saved)});personalAccount.favorites=saved.ranked;renderPersonalAccount();return personalAccount;}return api('/api/user/account',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(a=>{var current=personalAccount;if(current&&current.handle===a.handle){a.favorites=current.favorites||a.favorites;a.songTiers=current.songTiers||a.songTiers;}personalAccount=a;renderPersonalAccount();return a;});}
$('personalAvatarReset').onclick=async function(){var button=this;button.disabled=true;try{await api('/api/user/avatar',{method:'DELETE'});await loadPersonalAccount();setStatus($('personalEditStatus'),'Discord avatar restored.','success');}catch(e){setStatus($('personalEditStatus'),e.message,'error');}finally{button.disabled=false;}};
function renderArt(account){
 var panel=$('resultArtPanel'),profile=panel.parentElement.closest('section.panel');if(profile&&profile!==panel)profile.after(panel);
 const image=$('resultArtImage')
 image.hidden=!account.resultArt;$('removeArt').hidden=!account.resultArt;$('editArtCrop').hidden=!account.resultArt||!account.resultArtCharacter
 if(account.resultArt)image.src='/api/profile/'+account.handle+'/result-art?v='+account.resultArt
 else image.removeAttribute('src')
}
let artBitmap=null,artEditorAccount=null,artEditorSource=null,artManagedOwner=null,artSelectedCard=null,artEditorRequest=0
function artOwnerValid(owner){return !!owner&&(owner===personalAccount||!!owner.adminArt&&state.admin&&owner.active())}
function openManagedArt(owner){artManagedOwner=owner;artAvatarMode=false;$('artCardBrowser').showModal();loadArtCards()}
function updateArtPreview(){
 if(!artBitmap)return
 const full=$('artLandscape'),ctx=full.getContext('2d')
 ctx.fillStyle='#222';ctx.fillRect(0,0,full.width,full.height);
 if(artEditorAccount?.adminArt&&!artEditorSource){const w=Math.min(artBitmap.width,artBitmap.height*16/9),h=w*9/16;ctx.drawImage(artBitmap,(artBitmap.width-w)/2,(artBitmap.height-h)/2,w,h,0,0,full.width,full.height)}
 else ctx.drawImage(artBitmap,0,0,full.width,full.height)
}
async function loadArtLiveCardChoices(character,owner){
 const request=++artEditorRequest,grid=$('artLiveCardGrid');grid.replaceChildren();artSelectedCard=null
 $('artLiveCardSection').hidden=!character;$('saveArt').disabled=!!character
 if(!character)return
 $('artEditorStatus').textContent='Loading cards…'
 try{
  const cards=await api('/api/live-art/cards?character='+character+'&rarity=2')
  if(request!==artEditorRequest||!$('artEditor').open||owner!==artEditorAccount)return
  const select=id=>{artSelectedCard={character,id};for(const button of grid.querySelectorAll('button'))button.setAttribute('aria-pressed',String(Number(button.dataset.id)===id));$('saveArt').disabled=false;$('artEditorStatus').textContent=''}
  for(const card of cards){
   const b=make('button','art-game-card'),img=make('img');b.type='button';b.dataset.id=String(card[0]);b.setAttribute('aria-label',card[2]);b.style.cssText='padding:3px;border-radius:9px;min-width:0';img.alt=card[2];img.loading='lazy';img.style.cssText='width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;display:block';img.src=character>=100000?'/api/live-art/hololive?id='+encodeURIComponent(card[1]):artCardThumb(card,false);b.append(img);b.onclick=()=>select(card[0]);grid.append(b)
  }
  if(!cards.length){$('artEditorStatus').textContent='No low-rarity cards available for this character.';return}
  if(owner.liveCard?.character===character&&cards.some(c=>c[0]===owner.liveCard.id))select(owner.liveCard.id)
  else if(cards.length===1)select(cards[0][0])
  else $('artEditorStatus').textContent='Choose a card.'
 }catch(error){if(request===artEditorRequest)$('artEditorStatus').textContent=error.message}
}
async function openArtEditor(file,crop,owner=personalAccount,thumb=null,source=null){
 if(!artOwnerValid(owner))return
 if(file.size>16000000)throw Error('Artwork too large.')
 const bitmap=await createImageBitmap(file)
 if(!artOwnerValid(owner)||source&&!source.existing&&!$('artCardBrowser').open){bitmap.close();return}
 artBitmap?.close();artBitmap=bitmap;artEditorAccount=owner;artEditorSource=source
 const character=source?.existing?Number(owner.resultArtCharacter):Number(source?.character)
 if(!character&&!owner.adminArt){bitmap.close();artBitmap=null;throw Error('Choose a game card for your Display Art first.')}
 $('artEditorStatus').textContent='';updateArtPreview();$('artEditor').showModal();loadArtLiveCardChoices(character,owner)
}
$('artEditor').addEventListener('close',()=>{artEditorRequest++;artBitmap?.close();artBitmap=null;artEditorAccount=null;artEditorSource=null;artSelectedCard=null})
$('cancelArt').onclick=()=>$('artEditor').close()
async function updateArt(body,crop,account=personalAccount){
 if(!artOwnerValid(account))return
 const buttons=['browseArt','editArtCrop','removeArt','saveArt','cancelArt'].map($)
 buttons.forEach(b=>b.disabled=true)
 try{
  const asset=artEditorSource,manual=account.adminArt&&!asset
  if(body&&!manual&&!artSelectedCard)throw Error('Choose a low-rarity card.')
  const request=body?(manual?{method:'PUT',body,headers:{'Content-Type':'image/png'}}:{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({selection:asset,card:artSelectedCard})}):{method:'DELETE'}
  const saved=await api(account.adminArt?'/api/admin/user-result-art?handle='+encodeURIComponent(account.handle):'/api/user/result-art',request)
  if(account===personalAccount){account.resultArt=saved.resultArt;account.resultArtCrop=saved.resultArtCrop;account.resultArtCharacter=saved.resultArtCharacter;account.resultArtCard=saved.resultArtCard;account.resultArtSelection=saved.resultArtSelection;account.liveCard=saved.liveCard;renderArt(account)}
  if(account.adminArt)await account.onSaved(saved);else $('artStatus').textContent=body?'Artwork saved.':'Artwork removed.'
  if($('artEditor').open)$('artEditor').close()
 }catch(error){if(account.adminArt&&!body)account.onError(error);else $(body?'artEditorStatus':'artStatus').textContent=error.message}
 finally{buttons.forEach(b=>b.disabled=false);if($('artEditor').open&&!artSelectedCard&&artEditorSource)$('saveArt').disabled=true}
}
$('saveArt').onclick=async()=>{
 if(!artBitmap||!artOwnerValid(artEditorAccount))return
 const account=artEditorAccount;$('saveArt').disabled=true
 const body=account.adminArt&&!artEditorSource?await new Promise(resolve=>$('artLandscape').toBlob(resolve,'image/png')):true
 if(!body){$('artEditorStatus').textContent='Could not convert image.';$('saveArt').disabled=false;return}
 if(account!==artEditorAccount||!$('artEditor').open){$('saveArt').disabled=false;return}
 await updateArt(body,null,account)
}
$('editArtCrop').onclick=async()=>{const owner=personalAccount;try{const r=await fetch($('resultArtImage').src);if(!r.ok)throw Error('Artwork unavailable.');await openArtEditor(await r.blob(),null,owner,null,{existing:true})}catch(e){$('artStatus').textContent=e.message}}
$('removeArt').onclick=()=>updateArt(null)
const artCharacters=['Ichika Hoshino','Saki Tenma','Honami Mochizuki','Shiho Hinomori','Minori Hanasato','Haruka Kiritani','Airi Momoi','Shizuku Hinomori','Kohane Azusawa','An Shiraishi','Akito Shinonome','Toya Aoyagi','Tsukasa Tenma','Emu Otori','Nene Kusanagi','Rui Kamishiro','Kanade Yoisaki','Mafuyu Asahina','Ena Shinonome','Mizuki Akiyama','Hatsune Miku','Kagamine Rin','Kagamine Len','Megurine Luka','MEIKO','KAITO']
const holoArtCards=${JSON.stringify(hololiveProfileCards)};
{
const jpProfiles=[["星乃 一歌","161"],["天馬 咲希","159"],["望月 穂波","166"],["日野森 志歩","159"],["花里 みのり","158"],["桐谷 遥","163"],["桃井 愛莉","156"],["日野森 雫","168"],["小豆沢 こはね","156"],["白石 杏","160"],["東雲 彰人","174"],["青柳 冬弥","178"],["天馬 司","172"],["鳳 えむ","152"],["草薙 寧々","156"],["神代 類","180"],["宵崎 奏","154"],["朝比奈 まふゆ","162"],["東雲 絵名","158"],["暁山 瑞希","163"],["初音 ミク","158"],["鏡音 リン","152"],["鏡音 レン","156"],["巡音 ルカ","162"],["MEIKO","167"],["KAITO","175"]];
const units=['Leo/need','MORE MORE JUMP!','Vivid BAD SQUAD','Wonderlands×Showtime','Nightcord at 25:00','VIRTUAL SINGER'];
const officialHoloArtwork={'Tokino Sora':{thumb:'https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3a7e997f00454eefb330a41df03f63ea/tokino-sora-thumb.png',art:'https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/769e132ff8644baead78c058d3000b27/tokino-sora.png'}};
Object.assign(officialHoloArtwork,{"Aki Rosenthal":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f848d95faddc4fd7b43b34f188fd572c/aki-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2155f73e8a094a8b9d1d76275ba6c3dc/aki-rosenthal.png"},"Anya Melfissa":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3a5ba19be7b04beb8c2462c1b51feacf/anya-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5f2ed8a152b04b93ba4de128d914920a/anya-melfissa.png"},"Nakiri Ayame":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/95185f179aa3457ca56c4a7632430297/ayame-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bf5943740c5f40459208dcbce8f45a77/nakiri-ayame.png"},"AZKi":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/917f3db6fc27401a8cc20a9ad024825c/azki-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/7617075627584fe680ee9bb246a0ac40/azki.png"},"Hakos Baelz":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/aebe5e38086648aca61c7319c00873f0/baelz-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/117be6ed14bd42f5a487eb8b6a785d4e/hakos-baelz.png"},"Koseki Bijou":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e7f7ce711b1949e2818ee550995093e2/bijou-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f5ad1212d0874928b59bd1b5fe3d2686/koseki-bijou.png"},"Shishiro Botan":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/984d6e499a414367a1c2a4d2e952a713/botan-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/176fb1b07270472ba2a2e5b7b62c725b/shishiro-botan.png"},"Mori Calliope":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b337e9da4cf844f385235b7b5fb0a837/calliope-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/4087ff7195b145c7be2dd5291dac8ae2/mori-calliope.png"},"Yuzuki Choco":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/42f07a56c29d44dfb5707f9a2e43f3a9/choco-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/37ff7ef3bc3643d98f879cc5573f0814/yuzuki-choco.png"},"Shiranui Flare":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/81cadcd56bd24fee80d15f0cb6038713/flare-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/1b44094e237043508c5c1e25ad4c81ab/shiranui-flare.png"},"Shirakami Fubuki":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/26a02f0fa8a5478d81d1aeeaf3845310/fubuki-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/be5eb6c1a1c84c7bb34d4bc5e1a20597/shirakami-fubuki.png"},"Fuwawa Abyssgard":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c1df586021224c91b75d4338c8e40dfc/fuwawa-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bb5858eeb2354de1aa523b5a0d5ecb3f/fuwawa-abyssgard.png"},"Akai Haato":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/328b0e08c0314187b229b815cd2b44ee/haato-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/818ef49f7f0f486db0550b451f03558f/akai-haato.png"},"Todoroki Hajime":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e101f86f5834420d9e53952d4f939556/hajime-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f34b0ce1c2984ce58f4ca2a14c28bab2/todoroki-hajime.png"},"Ninomae Ina'nis":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b2974d0f9dc249e8b0762aa88397a9f7/inanis-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/fdf4453f422144dc8dff7d2f752f1981/ninomae-ina%27nis.png"},"Airani Iofifteen":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/207cc475944549a080a0c7aaf353416d/iofi-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/ad82301cc0cf46ac922b6e321ff42131/airani-iofifteen.png"},"Kazama Iroha":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6a2c9f534dcb404d9ad1aa595029b9d3/iroha-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/21620897804d4c4aa0503474200934a8/kazama-iroha.png"},"IRyS":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c8caedbc91ed448d83e6303e19dc6e80/irys-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/32a8a788007b451aad3b7ad80b50e8b2/irys.png"},"Kaela Kovalskia":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/9295a1461ad44730ab7ab6ea8fbb6365/kaela-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f02f6fb6c43a40f6b088966c00ec701e/kaela-kovalskia.png"},"Otonose Kanade":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5f46a4adcc0d410b978fd4385289e30e/kanade-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f1659bfb19d14e1da7b2dc4d1f96eb2b/otonose-kanade.png"},"Takanashi Kiara":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/8ffc14508c8a469b925a6e98ca1ff1d3/kiara-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f9777c8b8f4f49949f1a3b78e101052a/takanashi-kiara.png"},"Kobo Kanaeru":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5c6adab15fbc4c2eb50643073064c940/kobo-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c5c6773af4544bc6ab9db7d79013433b/kobo-kanaeru.png"},"Inugami Korone":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/514f345adaa44287a1b2376c081ef5ba/korone-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3c57d338c8cc474dae27be4502b846e5/inugami-korone.png"},"Hakui Koyori":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c5405f9bf1aa41da8a722ae3cd402f75/koyori-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e862f451b5bb49b7be6d3009069e2159/hakui-koyori.png"},"Ouro Kronii":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/66dfe4cfda194bb5aed236743f4c1ab5/kuronii-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e024d84e3ce34642a708487d5d80ab8a/ouro-kronii.png"},"La+ Darknesss":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/7e98a0c2018c4d7c935bce849fcbdfb0/la%2B-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/d3d007175df340ba92b9971199809e2d/la-darknesss.png"},"Yukihana Lamy":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/39c701f7dd604c4fa0e0adc37517f318/lamy-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/384db14ea05f4b53b07cd8d202d5b31c/yukihana-lamy.png"},"Takane Lui":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b694fa24658b41968b467f176c92faa3/lui-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/db15e16247c84318ae4cc8afdbf8d99b/takane-lui.png"},"Himemori Luna":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/773da20669dd4492bb91e29de166cb85/luna-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2ccfd46e6c4c42408aea0e35ce1a5e98/himemori-luna.png"},"Houshou Marine":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/9e910cb3fd8c4c5fb9de5ab9c1a698c6/marin-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/4afe779c8d45420cb1305a23891e965b/houshou-marine.png"},"Natsuiro Matsuri":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c40601152934484d94e00bd59664ecda/matsuri-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/20a4dcd56e234581a193a3320887b924/natsuiro-matsuri.png"},"Sakura Miko":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/06db26bc27854497abd82e77026b58ff/miko-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3382e6d7746642cc82cd3727bb848bfa/sakura-miko.png"},"Ookami Mio":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/8778d0cbbfa3400c819cd72b36e18e0b/mio-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f1c0784926d14c87bac57bc4450bca76/ookami-mio.png"},"Mococo Abyssgard":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3d55fa6360d043febba6c8744a35b725/mococo-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/501949ae45ed41749d8fb759bae14241/mococo-abyssgard.png"},"Moona Hoshinova":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/1bd39df2a5004650a8076cd7cfc1ffd2/moona-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3254d49847a649078628f2f21071dc1a/moona-hoshinova.png"},"Ayunda Risu":{"art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c936a7145f784379896100c0061584f7/ayunda-risu.png","thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/0299cbbb67ff4303a87c642e290a5ca3/risu-thumb.png"},"Hoshimachi Suisei":{"art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2a756b41125b464f9a1b3d2704f10212/hoshimachi-suisei.png","thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/53f043a616784e88b28a52926dc1e5fc/suisei-thumb.png"},"Ichijou Ririka":{"art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2e680bd535a14ca5aa8f261260e6ed72/ichijou-ririka.png","thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3e0d41f26b1d4665af990c557b9a89ee/ririka-thumb.png"},"Juufuutei Raden":{"art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/411d87defc334122a2f28076c7db581d/juufuutei-raden.png","thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/83b51c64bbbb4f4cac31719d6e429e56/raden-thumb.png"},"Kureiji Ollie":{"art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/fb2df4736ed94868bd4f85fca3ababc0/kureiji-ollie.png","thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/ee27a4f327014ef28c3629e7b57a245b/ollie-thumb.png"},"Momosuzu Nene":{"art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bfb2f6f63c874cb0a6e29bec9fbe01fc/momosuzu-nene.png","thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/156de050b066424cbbe0e1a6884ebd46/nene-thumb.png"},"Nekomata Okayu":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/eac06ac6d39d4c35a97569bc0fcefacc/okayu-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bd6ac716d8d3436b9c6b7437ec44ffc0/nekomata-okayu.png"},"Nerissa Ravencroft":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/0043249dffda433e8e625bab0283f89f/nerissa-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6df911db4d17419ab05205982d34c743/nerissa-ravencroft.png"},"Shirogane Noel":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f7727067c2a54c84b77e2f079b9b3004/noel-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/4de7ace330db4246898859533bf61532/shirogane-noel.png"},"Omaru Polka":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/ec2dd64acb644126a4591f1e6dad2ec1/polka-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/0b661f3dc18c4b81929ade6a5dfde465/omaru-polka.png"},"Oozora Subaru":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/18eb7c0e59a74d5db8356d7f02a2e5e8/subaru-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/769c7e9cab714152862acac0dd667567/oozora-subaru.png"},"Pavolia Reine":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/368bc52be5974aee8c9543504c791fd7/reine-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/73c1a99fde2b494bb03ffc23adc95cc3/pavolia-reine.png"},"Usada Pekora":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f847246c577a4a4d99c946887d042704/pecora-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c6ab58eaac924abb95fe18851acb28ee/usada-pekora.png"},"Robocosan":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/4aee93bd7e65456099c281e815c2c35b/robocosan-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e17b98e070314c53875f0b055be04e10/robocosan.png"},"Shiori Novella":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/d1eae5972a724e24bd43a35f00de3d87/shiori-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/90d35011c29742169e89bb1eb232f001/shiori-novella.png"},"Tokoyami Towa":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c6c1d824d2ac41ed812480841d176fb3/towa-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5eada45cbc3a4a88b2d373a5d0cde96f/tokoyami-towa.png"},"Tsunomaki Watame":{"thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/ee8ef07e5d2a46d3b95bd9441312719e/watame-thumb.png","art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3ec55d4b3f2f4ec8a3f94fb8b709e2e0/tsunomaki-watame.png"},"Vestia Zeta":{"art":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/4f09602c286547ed83fc9b2871d8ee7b/vestia-zeta.png","thumb":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f7471ae33bbf4a8f8518ae7a9194468b/zeta-thumb.png"}});
const holoPreviewVideos={"todorokihajime":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/356edeff2d6f46d59d7efc775ddcd1d9/todoroki-hajime_sd.mp4","juufuuteiraden":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/33d0006a0ec3405f80dd5e6b81afeca7/juufuutei-raden_sd.mp4","ichijouririka":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f0532263e61f494fa6427a31dd2cc8b7/ichijou-ririka_sd.mp4","otonosekanade":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/39b66473d4cf4c899cf2e9bd61b360d8/otonose-kanade_sd.mp4","mococoabyssgard":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/93b0e6e2e290475f883115b28d6a42b1/mococo-abyssgard_sd.mp4","fuwawaabyssgard":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c20a99c36d8a4ff69ba824389313f180/fuwawa-abyssgard_sd.mp4","nerissaravencroft":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/da7c83f5f2434adba65e04a96c7327ce/nerissa-ravencroft_sd.mp4","kosekibijou":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/70841134dbe34a8da0f975ab646724d6/koseki-bijou_sd.mp4","shiorinovella":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2d81d127e756421d91b87d1a1c51b13e/shiori-novella_sd.mp4","hakosbaelz":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e53056659c914644bc0dff050f6af423/hakos-baelz_sd.mp4","ourokronii":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/462a678eb9914a5fbd9bb7ed86c03781/ouro-kronii_sd.mp4","irys":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/7ff6903030c142c099656d3130c591d4/irys_sd.mp4","ninomaeinanis":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3efbd7432be74f1da9cbf2493cfff20f/ninomae-inanis_sd.mp4","takanashikiara":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/d43692991cc342c3be3284d88b2a2a9b/takanashi-kiara_sd.mp4","moricalliope":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/851615e9bad3431cadabbf1a37228db9/mori-calliope_sd.mp4","kobokanaeru":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/8685f8cf9d0e4d6cb1bee75e79c6a31a/kobo-kanaeru_sd.mp4","kaelakovalskia":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/30d361c2624e49d6aa4c1d96995c79df/kaela-kovalskia_sd.mp4","vestiazeta":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/a877cd89683e426d9802a46ffbd8d55e/vestia-zeta_sd.mp4","pavoliareine":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/554b242240ff4ae2961d2238dd5d2206/pavolia-reine_sd.mp4","anyamelfissa":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/091c9dd208b144f0b1efe8a5b35ec202/anya-melfissa_sd.mp4","kureijiollie":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/82111da53f004b56b5002d8cfde590a6/kureiji-ollie_sd.mp4","airaniiofifteen":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/acce9745056c468dab691d68562b2e23/airani-iofifteen_sd.mp4","moonahoshinova":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2a8fde49a442421ea4e79dc7922a9ef2/moona-hoshinova_sd.mp4","ayundarisu":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/0ce2863ba4074a2ea512fbd3f3b0fea6/ayunda-risu_sd.mp4","kazamairoha":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/caafc4db6a714e18a46e9b1f4a85b3ee/kazama-iroha_sd.mp4","hakuikoyori":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/682264c1064c4dcb8a26b0aa80bb3d5a/hakui-koyori_sd.mp4","takanelui":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/a352e175e4c44ac0a1bc5b65bf405e26/takane-lui_sd.mp4","ladarknesss":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/dbb746d2068b4dd1a1973abfe5171206/la-darknesss_sd.mp4","omarupolka":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b6d15185f8454c9480ad2c98a100d7d0/omaru-polka_sd.mp4","shishirobotan":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5f6689a62a50423fa2daa3d3903fe946/shishiro-botan_sd.mp4","momosuzunene":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/1fd389c5479040ecb936ba790b8e9d6e/momosuzu-nene_sd.mp4","yukihanalamy":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5cada8fa255d49ebacfca42ab5c52fb1/yukihana-lamy_sd.mp4","himemoriluna":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/830156669b7c4e1c9c5b120b80824f35/himemori-luna_sd.mp4","tokoyamitowa":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5bcd65cc5aa64cdb97a3015033ef55de/tokoyami-towa_sd.mp4","tsunomakiwatame":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6ff7aa0e62f740bfa36ed2299285cada/tsunomaki-watame_sd.mp4","houshoumarine":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/8c861af45e214a7c82aaefe5408862b1/houshou-marine_sd.mp4","shiroganenoel":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/fae007ce41c4439a82c228f08f37b8e1/shirogane-noel_sd.mp4","shiranuiflare":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5c3cdf3d841746a489376dad2a81d8fa/shiranui-flare_sd.mp4","usadapekora":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/a9aeea54dba3486a8e06e2a9d720b9d9/usada-pekora_sd.mp4","inugamikorone":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/00844f0de5564d75ab2d65a20dfaf473/inugami-korone_sd.mp4","nekomataokayu":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/7e923d69646148af9bf3196b67ed90b4/nekomata-okayu_sd.mp4","ookamimio":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/48c99aadb0e143eab65b14b8ff779e76/ookami-mio_sd.mp4","oozorasubaru":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/1ee623b4a7f8404fa2cdacb176808ff5/oozora-subaru_sd.mp4","yuzukichoco":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/875b1b64c2874311b71e68b836d752a7/yuzuki-choco_sd.mp4","nakiriayame":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/5f49bd210b96410380a5ff3018132e8e/nakiri-ayame_sd.mp4","natsuiromatsuri":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3a9c7793275346ba98373ef0c6949756/natsuiro-matsuri_sd.mp4","shirakamifubuki":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6f91438086d5478b83697f158c8b9b6b/shirakami-fubuki_sd.mp4","akaihaato":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/15a7f3f1a0204cdd911379465e1be040/akai-haato_sd.mp4","akirosenthal":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/23d9c05cf84e43c988854610a5710fde/aki-rosenthal_sd.mp4","hoshimachisuisei":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3bcaf4b606da4b40880fa6c377648ff9/hoshimachi-suisei_sd.mp4","sakuramiko":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bb8c77bae00348168ed7c335ad41bf60/sakuramiko_sd.mp4","azki":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/980906019a2b4d31b478467928726021/azki_sd.mp4","robocosan":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/66bb8d85899f403894f83c36356c6f52/roboco-san_sd.mp4","tokinosora":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/475dfe234bb24463bf53221a2b2a92dd/tokino-sora_sd.mp4","ladarkness":"https://files.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/dbb746d2068b4dd1a1973abfe5171206/la-darknesss_sd.mp4"};
const holoPhoneCovers={"todorokihajime":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/0736fae983a94baeab9c79059c156cec/todoroki-hajime_phone-poatrait.png","juufuuteiraden":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b4582ed168ac489e9354d8e0b7d0d5cc/juufuutei-raden_phone-poatrait.png","ichijouririka":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/f15b221404ce4430b77e6ed08422e355/ichijou-ririka_phone-poatrait.png","otonosekanade":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/d025e661a75b40788dfbcf129cdc1b19/otonose-kanade_phone-poatrait.png","mococoabyssgard":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6dbeae8c7c3f435a9b001a92333266fe/mococo-abyssgard_phone-poatrait.png","fuwawaabyssgard":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b203323d0b0f43f7aee3fae885bcf31b/fuwawa-abyssgard_phone-poatrait.png","nerissaravencroft":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/59ec416ec1b74eb8ae2b2e55f205e7c9/nerissa-ravencroft_phone-poatrait.png","kosekibijou":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e4d0cd7e4f934ae98e0d899832e06d15/koseki-bijou_phone-poatrait.png","shiorinovella":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/3589879f9d5c463084acf11febf7cbd4/shiori-novella_phone-poatrait.png","hakosbaelz":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/a09ec824da29461a8e325829ff3652ec/hakos-baelz_phone-poatrait.png","ourokronii":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/1fd08c78b22f40609306197b882ebfef/ouro-kronii_phone-poatrait.png","irys":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6f58c2cfb8504ab6a125313332ef0168/irys_phone-poatrait.png","ninomaeinanis":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/cbcc409075c1437eb31e8aa353057495/ninomae-inanis_phone-poatrait.png","takanashikiara":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/739508c150134067837a477669916925/takanashi-kiara_phone-poatrait.png","moricalliope":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6b7f455864c14dfdab7748137003334d/mori-calliope_phone-poatrait.png","kobokanaeru":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/64beec68d44e4fdc9c70b49f4ce593f4/kobo-kanaeru_phone-poatrait.png","kaelakovalskia":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/ba495d55858e406dbd3802bace9a3f9b/kaela-kovalskia_phone-poatrait.png","vestiazeta":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/61c2b4306fcb4f6b8ae062f3e198a010/vestia-zeta_phone-poatrait.png","pavoliareine":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/ea2920b3c3c045ebae9a1ea3a3b72c39/pavolia-reine_phone-poatrait.png","anyamelfissa":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b113198d87a648c68a15f3afc7c661e9/anya-melfissa_phone-poatrait.png","kureijiollie":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c43c5007e8ea4943995d7d3fc94b43f4/kureiji-ollie_phone-poatrait.png","airaniiofifteen":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/881c53f82b974d33acba9828cf8caad6/airani-iofifteen_phone-poatrait.png","moonahoshinova":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/a3de76f6fd8743178e5ecd35a246b6e1/moona-hoshinova_phone-poatrait.png","ayundarisu":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6bf39de8109f42fbbc0450bc39da9509/ayunda-risu_phone-poatrait.png","kazamairoha":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/85455658468d42bcb99ed42b86018be3/kazama-iroha_phone-poatrait.png","hakuikoyori":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/9a13d0473ac844ffafc066be5fe72cea/hakui-koyori_phone-poatrait.png","takanelui":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/25837640c7494276b8247cb07c440dde/takane-lui_phone-poatrait.png","ladarknesss":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bae6a5cbb0f44e29ac12f5a842563a6d/la-darknesss_phone-poatrait.png","omarupolka":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2078572c52534ffcb185331615b13594/omaru-polka_phone-poatrait.png","shishirobotan":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e2de9b88120f49ba92ed67b653453d2e/shishiro-botan_phone-poatrait.png","momosuzunene":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/921808e4ef58493baf75964458c8ab19/momosuzu-nene_phone-poatrait.png","yukihanalamy":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/6295a2aa5c654a859d7f696507f0c359/yukihana-lamy_phone-poatrait.png","himemoriluna":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/358d2ed66113445faaf25b99ca82d625/himemori-luna_phone-poatrait.png","tokoyamitowa":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/d60b5e0999c04220974746405aa88af5/tokoyami-towa_phone-poatrait.png","tsunomakiwatame":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/8f0461305adb4b9d9cd77f2a8d9710a6/tsunomaki-watame_phone-poatrait.png","houshoumarine":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/e5f1106230ea4c2f9422b7fe8e8786a8/houshou-marine_phone-poatrait.png","shiroganenoel":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/adec4d25cd8f4021a5cfe14a99bde4bc/shirogane-noel_phone-poatrait.png","shiranuiflare":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/badf094c74494a5b864f31c0026ed5c8/shiranui-flare_phone-poatrait.png","usadapekora":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/a1d667bd22ad4377a3c7e6fa7f17d0d4/usada-pekora_phone-poatrait.png","inugamikorone":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b306a940b8df49eb9758e1d3dc845436/inugami-korone_phone-poatrait.png","nekomataokayu":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/2b4b67aedce1433b88d76ba854ba58ab/nekomata-okayu_phone-poatrait.png","ookamimio":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/8f67eb1fe511453caaaf6e1d0a5a350a/ookami-mio_phone-poatrait.png","oozorasubaru":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bc09b0a550b848bf85c7e2c4f3a84300/oozora-subaru_phone-poatrait.png","yuzukichoco":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/1ffa414907a44a6f9ae5338eb73eb746/yuzuki-choco_phone-poatrait.png","nakiriayame":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/c81d05eb2cf140ec90caa5045650e331/nakiri-ayame_phone-poatrait.png","natsuiromatsuri":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bc4e0285c00c4953aa7d002e9a7c6ad1/natsuiro-matsuri_phone-poatrait.png","shirakamifubuki":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/d515536604424c74aee838b848e80b00/shirakami-fubuki_phone-poatrait.png","akaihaato":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/542b0c414fff43489cdb64ad6ecdbdd3/akai-haato_phone-poatrait.png","akirosenthal":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/7bfa4c199e4842aabdb4203c847a9672/aki-rosenthal_phone-poatrait.png","hoshimachisuisei":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/0b47f7446dc545cda096df7c8ee99de7/hoshimachi-suisei_phone-poatrait.png","sakuramiko":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/1fa122865005479486aa7e4870a699d1/sakuramiko_phone-poatrait.png","azki":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/a340d352b7eb48c1fab11acf289b7/azki_phone-poatrait.png","robocosan":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/847750ed75b04a36880ebfa2c947b091/roboco-san_phone-poatrait.png","tokinosora":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/b68dfd946dba406ab32e226a6ecec467/tokino-sora_phone-poatrait.png","ladarkness":"https://images.microcms-assets.io/assets/f5f18e8e6a3c4c81af28f013b94e7f38/bae6a5cbb0f44e29ac12f5a842563a6d/la-darknesss_phone-poatrait.png"};
const holoProfileColors={"Tokino Sora":["#3D51FF","#FD368A"],"Aki Rosenthal":["#8BE100","#FF4991"],"Anya Melfissa":["#FFB400","#B3906F"],"Nakiri Ayame":["#C51743","#8A6F72"],"AZKi":["#FA598A","#634C59"],"Hakos Baelz":["#E00000","#48D5C8"],"Koseki Bijou":["#5137FF","#FFA7CA"],"Shishiro Botan":["#363F3C","#9FB4AD"],"Mori Calliope":["#AB003C","#FF8EB8"],"Yuzuki Choco":["#E72767","#FF85BC"],"Shiranui Flare":["#FF8B10","#4AB0E9"],"Shirakami Fubuki":["#1EB4F5","#65637F"],"Fuwawa Abyssgard":["#33A1F0","#F79BC2"],"Akai Haato":["#E70D38","#0046B3"],"Todoroki Hajime":["#6D77FF","#DEC2A7"],"Ninomae Ina'nis":["#3C3157","#FF8D35"],"Airani Iofifteen":["#88D414","#FDA2BB"],"Kazama Iroha":["#00C8BE","#D5C293"],"IRyS":["#AB003B","#60CED0"],"Kaela Kovalskia":["#AB0B0F","#54291A"],"Otonose Kanade":["#FFBA35","#FC8275"],"Takanashi Kiara":["#FF5723","#38D2A8"],"Kobo Kanaeru":["#00C0DC","#63668E"],"Inugami Korone":["#FF637C"],"Hakui Koyori":["#F461A8","#52DFCE"],"Ouro Kronii":["#29297C","#DCB33E"],"La+ Darknesss":["#7F3DD4","#493A58"],"Yukihana Lamy":["#1C96FF","#5CCEFF"],"Takane Lui":["#71003D","#41282E"],"Himemori Luna":["#F16BB7","#99C6FF"],"Houshou Marine":["#950025","#453748"],"Natsuiro Matsuri":["#FFA600","#8DD600"],"Sakura Miko":["#FF5B70","#DD3654"],"Ookami Mio":["#BD1616","#575769"],"Mococo Abyssgard":["#F168A1","#80C2F8"],"Moona Hoshinova":["#8454EA","#FAD443"],"Ayunda Risu":["#FF7B98","#9F7060"],"Hoshimachi Suisei":["#269BFF","#2B2D80"],"Ichijou Ririka":["#F2558F","#9D8DFF"],"Juufuutei Raden":["#144F41","#D7845A"],"Kureiji Ollie":["#A10036","#394452"],"Momosuzu Nene":["#FFAE00","#FF852D"],"Nekomata Okayu":["#C843E1","#9A70F3"],"Nerissa Ravencroft":["#152CC5","#3F3D53"],"Shirogane Noel":["#3D4C5F","#4F6E8F"],"Omaru Polka":["#D4003C","#0083EB"],"Oozora Subaru":["#E4C600","#5CD0DC"],"Pavolia Reine":["#003E9D","#5AC6B6"],"Usada Pekora":["#3E8EFF","#97DAEF"],"Robocosan":["#EF3964","#FD91B7"],"Shiori Novella":["#9A43E9","#44445D"],"Tokoyami Towa":["#9E59F7","#FC96DC"],"Tsunomaki Watame":["#E5C401","#FF8F96"],"Vestia Zeta":["#363449","#7E95ED"]};
const cast={
 pjsk:artCharacters.map((name,i)=>({name,id:String(i+1),group:units[Math.min(5,Math.floor(i/4))],bio:jpProfiles[i][0]+' · '+jpProfiles[i][1]+' cm',icon:favoriteVocalistIconBase+(i+1)+'.png'})),
 hololive:Object.entries(holoCharacterAssets).filter(([,id])=>holoArtCards.some(card=>card[1].startsWith(id+'-'))).map(([name,id])=>({name,id,group:({'00':'hololive Japan','03':'hololive Indonesia','04':'hololive English','06':'DEV_IS'})[id.slice(0,2)],bio:'Hololive Dreams · '+id,icon:holoCharacterIcon(id)})).sort((a,b)=>a.id.localeCompare(b.id))
};
const dialog=$('characterProfile'),grid=$('characterGrid'),status=$('characterStatus'),cache=new Map();
let game='pjsk',popular=false,managing=false,selected=null,busy=false,unitFilter='',refreshSelectedTiers=null;
function button(label,fn){
 const b=make('button','button small',label);b.type='button';b.onclick=fn;return b;
}
function portrait(src){
 const img=make('img');img.alt='';img.loading='lazy';img.src=src;return img;
}
function cleanup(){selected=null;refreshSelectedTiers=null;}
dialog.addEventListener('close',cleanup);
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
function holoSized(src,width){return src?.startsWith('https://images.microcms-assets.io/')?src+'?w='+width+'&fm=webp&q=82':src}
function holoThumb(c){return holoSized(officialHoloArtwork[c.name]?.thumb,224)||c.icon}
function profile(c){
 dialog.dispatchEvent(new Event('holoProfileChange'));selected=c;dialog.classList.toggle('holoProfileDialog',game==='hololive');dialog.classList.toggle('pjskProfileDialog',game==='pjsk');
 const box=$('characterBody'),hero=game==='hololive'?make('img'):portrait('https://storage.sekai.best/sekai-en-assets/character/character_select/chr_tl_'+c.id+'.webp'),ratings=make('div','sorter-tier-buttons');
 hero.className='castHero';hero.loading='eager';hero.alt=c.name;hero.dataset.noMediaViewer='';hero.draggable=false;hero.style.touchAction='pan-y';hero.style.userSelect='none';hero.style.webkitUserSelect='none';hero.style.webkitTouchCallout='none';
 if(game==='hololive'){
 const colors=holoProfileColors[c.name]||['#8899bb','#ccddee'],frame=make('div','holoPhoneFrame'),panel=make('div','holoPhonePanel');
 frame.style.setProperty('--holo-primary',colors[0]);frame.style.setProperty('--holo-secondary',colors[1]||colors[0]);
 const videoUrl=holoPreviewVideos[c.name.toLowerCase().replace(/[^a-z0-9]/g,'')];if(videoUrl){
  const slot=make('div','holoPreviewSlot'),video=make('video','holoProfileVideo');
  video.preload='auto';video.playsInline=true;video.controls=false;video.loop=true;video.muted=true;video.defaultMuted=true;video.autoplay=true;
  video.disablePictureInPicture=true;video.setAttribute('disableRemotePlayback','');video.setAttribute('aria-label',c.name+' 3D preview');
  slot.append(video);panel.append(slot);
  let previewClosed=false;
  const ready=()=>{if(previewClosed)return;slot.classList.remove('failed');slot.classList.add('ready')};
  const failed=()=>{if(previewClosed)return;slot.classList.remove('ready');slot.classList.add('failed')};
  video.addEventListener('loadeddata',ready);video.addEventListener('playing',ready);video.addEventListener('error',failed);
  const resumePreview=()=>{if(!previewClosed&&dialog.open&&video.isConnected&&video.paused)video.play().catch(()=>{});};
  video.addEventListener('pause',resumePreview);video.addEventListener('ended',resumePreview);video.addEventListener('canplay',resumePreview);
  const stopPreview=()=>{previewClosed=true;video.pause();video.removeAttribute('src');video.load();dialog.removeEventListener('close',stopPreview);dialog.removeEventListener('holoProfileChange',stopPreview)};
  dialog.addEventListener('close',stopPreview,{once:true});dialog.addEventListener('holoProfileChange',stopPreview,{once:true});
  video.src=videoUrl;
 }
 const heading=make('div','holoProfileHeading'),identity=make('div');identity.append(make('strong','',c.group),make('h2','',c.name));heading.append(identity,ratings);const heroSlot=make('div','holoHeroSlot');heroSlot.append(hero);panel.append(heading,heroSlot);frame.append(panel);const coverUrl=holoPhoneCovers[c.name.toLowerCase().replace(/[^a-z0-9]/g,'')];if(coverUrl){const cover=make('img','holoOfficialCover');frame.classList.add('hasOfficialCover');cover.alt='';cover.setAttribute('aria-hidden','true');cover.onerror=()=>{if(cover.src!==coverUrl){cover.src=coverUrl;return}cover.remove();frame.classList.remove('hasOfficialCover')};cover.onload=()=>cover.classList.add('ready');cover.src=holoSized(coverUrl,720);frame.append(cover)}box.replaceChildren(frame);
 }else{const frame=make('div','pjskProfileCard');frame.append(hero,ratings);hero.alt=c.name;hero.referrerPolicy='no-referrer';hero.onerror=()=>{if(!hero.dataset.jpFallback){hero.dataset.jpFallback='1';hero.src='https://storage.sekai.best/sekai-jp-assets/character/character_select/chr_tl_'+c.id+'.webp';return}hero.onerror=null;hero.removeAttribute('src');hero.alt=c.name+' — artwork unavailable'};box.replaceChildren(frame);const nav=make('div','holoProfileNav'),rows=cast.pjsk,index=rows.indexOf(c);nav.append(button('‹',()=>profile(rows[(index+rows.length-1)%rows.length])),button('CLOSE ×',()=>dialog.close()),button('›',()=>profile(rows[(index+1)%rows.length])));nav.style.setProperty('--holo-primary','#596579');box.append(nav);}
 function tiers(){
  const data=cache.get(game);ratings.replaceChildren();
  if(!data)return;
  if(!data.signedIn){ratings.append(button('Sign in to rate',()=>{dialog.close();openLoginDialog()}));return}
  const select=make('select','castTierSelect');select.setAttribute('aria-label','Character tier');for(const tier of [...sorterTiers,'']){const option=make('option','',tier||'None');option.value=tier;select.append(option)}select.value=data.mine[c.id]||'';select.disabled=busy;select.dataset.tier=select.value;ratings.append(select);select.onchange=async()=>{const tier=select.value;
    if(busy||data.mine[c.id]===tier)return;
    const target=game;
    busy=true;tiers();error.textContent='';
    try{
     Object.assign(data,await api('/api/user/characters?game='+target,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:c.id,tier})}));
     data.time=Date.now();render();
    }catch(e){error.textContent=e.message}
    finally{busy=false;if(selected===c)tiers();else refreshSelectedTiers?.()}
   };
 }
 const error=make('div');error.setAttribute('role','alert');box.append(error);refreshSelectedTiers=tiers;tiers();
 let activeVoiceCard=null,voiceQueue=[],cardVoice=null,displayedCard=null;
 const profileGame=game;
 const releaseVoice=audio=>{audio.onerror=null;audio.pause();audio.removeAttribute('src');audio.load()};
 const stopCardVoice=()=>{const audio=cardVoice;if(!audio)return;cardVoice=null;if(audio.paused||audio.ended){releaseVoice(audio);return}const initial=audio.volume,began=performance.now();const fade=setInterval(()=>{const progress=Math.min(1,(performance.now()-began)/1000);audio.volume=initial*(1-progress);if(progress>=1||audio.ended){clearInterval(fade);releaseVoice(audio)}},25)};
 const playVoice=stem=>{
  if(!stem||profileGame!=='hololive')return;
  stopCardVoice();error.textContent='';
  const audio=new Audio();cardVoice=audio;
  const fallback=()=>{if(cardVoice!==audio||!audio.onerror)return;audio.onerror=null;audio.src='/api/profile-voice/'+stem+'.mp3';audio.play().catch(()=>{if(cardVoice===audio){stopCardVoice();error.textContent='Voice unavailable. Tap to retry.'}})};
  audio.onerror=fallback;
  const stall=setTimeout(()=>{if(audio.readyState<2)fallback()},2400);
  audio.onplaying=()=>clearTimeout(stall);
  audio.src='https://cdn.holodori.dev/assets/resources/'+stem+'.acb/'+stem+'.mp3';
  audio.play().catch(()=>{if(audio.onerror)fallback()});
 };
 // Harmony Garden announcement voice IDs, from the character voice localization table.
 const parkVoiceAssets={"00001":"vo_park_call_00001_area01","00002":"vo_park_call_00002_area01","00004":"vo_park_call_00004_area01","00005":"vo_park_call_00005_area01","00006":"vo_park_call_00006_area01","00007":"vo_park_call_00007_area01","00010":"vo_park_call_00010_area01","00011":"vo_park_call_00011_area01","00012":"vo_park_call_00012_area01","00013":"vo_park_call_00013_area01","00014":"vo_park_call_00014_area01","00015":"vo_park_call_00015_area01","00016":"vo_park_call_00016_area01","00017":"vo_park_call_00017_area01","00018":"vo_park_call_00018_area01","00019":"vo_park_call_00019_area01","00021":"vo_park_call_00021_area01","00022":"vo_park_call_00022_area01","00023":"vo_park_call_00023_area01","00026":"vo_park_call_00026_area01","00027":"vo_park_call_00027_area01","00028":"vo_park_call_00028_area01","00030":"vo_park_call_00030_area01","00031":"vo_park_call_00031_area01","00032":"vo_park_call_00032_area01","00034":"vo_park_call_00034_area01","00035":"vo_park_call_00035_area01","00036":"vo_park_call_00036_area01","00037":"vo_park_call_00037_area01","00039":"vo_park_call_00039_area01","03001":"vo_park_call_03001_area01","03002":"vo_park_call_03002_area01","03003":"vo_park_call_03003_area01","03004":"vo_park_call_03004_area01","03005":"vo_park_call_03005_area01","03006":"vo_park_call_03006_area01","03007":"vo_park_call_03007_area01","03008":"vo_park_call_03008_area01","03009":"vo_park_call_03009_area01","04001":"vo_park_call_04001_area01","04002":"vo_park_call_04002_area01","04003":"vo_park_call_04003_area01","04007":"vo_park_call_04007_area01","04010":"vo_park_call_04010_area01","04012":"vo_park_call_04012_area01","04013":"vo_park_call_04013_area01","04014":"vo_park_call_04014_area01","04015":"vo_park_call_04015_area01","04016":"vo_park_call_80001_area01","04017":"vo_park_call_80001_area01","06002":"vo_park_call_06002_area01","06003":"vo_park_call_06003_area01","06004":"vo_park_call_06004_area01","06005":"vo_park_call_06005_area01"};
 const playParkVoice=()=>{if(profileGame==='hololive')playVoice(parkVoiceAssets[c.id])};
 // Short spoken common-free reactions from the character voice localization table.
 const reactionAssets={"00001":["vo_sys_00001_alone-short-01","vo_sys_00001_alone-short-03","vo_sys_00001_alone-short-04","vo_sys_00001_short-positive-01","vo_sys_00001_short-positive-02","vo_sys_00001_short-positive-03"],"00002":["vo_sys_00002_alone-short-01","vo_sys_00002_alone-short-02","vo_sys_00002_alone-short-03","vo_sys_00002_alone-short-04","vo_sys_00002_short-joy-02","vo_sys_00002_short-joy-03"],"00004":["vo_sys_00004_alone-short-01","vo_sys_00004_alone-short-02","vo_sys_00004_alone-short-03","vo_sys_00004_alone-short-04","vo_sys_00004_short-joy-04"],"00005":["vo_sys_00005_alone-short-01","vo_sys_00005_alone-short-02","vo_sys_00005_alone-short-03","vo_sys_00005_alone-short-04","vo_sys_00005_short-joy-04"],"00006":["vo_sys_00006_alone-short-01","vo_sys_00006_alone-short-02","vo_sys_00006_alone-short-03","vo_sys_00006_alone-short-04"],"00007":["vo_sys_00007_alone-short-01","vo_sys_00007_alone-short-02","vo_sys_00007_alone-short-03","vo_sys_00007_alone-short-04","vo_sys_00007_short-positive-03"],"00010":["vo_sys_00010_alone-short-01","vo_sys_00010_alone-short-02","vo_sys_00010_alone-short-03","vo_sys_00010_alone-short-04"],"00011":["vo_sys_00011_alone-short-01","vo_sys_00011_alone-short-02","vo_sys_00011_alone-short-03","vo_sys_00011_alone-short-04"],"00012":["vo_sys_00012_alone-short-01","vo_sys_00012_alone-short-02","vo_sys_00012_alone-short-03","vo_sys_00012_alone-short-04"],"00013":["vo_sys_00013_alone-short-01","vo_sys_00013_alone-short-02","vo_sys_00013_alone-short-03","vo_sys_00013_alone-short-04","vo_sys_00013_short-positive-01","vo_sys_00013_short-positive-04"],"00014":["vo_sys_00014_alone-short-01","vo_sys_00014_alone-short-02","vo_sys_00014_alone-short-03","vo_sys_00014_alone-short-04","vo_sys_00014_short-positive-04","vo_sys_00014_short-joy-04"],"00015":["vo_sys_00015_alone-short-01","vo_sys_00015_alone-short-02","vo_sys_00015_alone-short-03","vo_sys_00015_alone-short-04","vo_sys_00015_short-high-01","vo_sys_00015_short-positive-04"],"00016":["vo_sys_00016_alone-short-01","vo_sys_00016_alone-short-02","vo_sys_00016_alone-short-03","vo_sys_00016_alone-short-04","vo_sys_00016_short-positive-02","vo_sys_00016_short-positive-03"],"00017":["vo_sys_00017_alone-short-01","vo_sys_00017_alone-short-02","vo_sys_00017_alone-short-03","vo_sys_00017_alone-short-04","vo_sys_00017_short-positive-03","vo_sys_00017_short-positive-06"],"00018":["vo_sys_00018_alone-short-01","vo_sys_00018_alone-short-02","vo_sys_00018_alone-short-04","vo_sys_00018_short-positive-04","vo_sys_00018_short-positive-01"],"00019":["vo_sys_00019_alone-short-01","vo_sys_00019_alone-short-02","vo_sys_00019_alone-short-03","vo_sys_00019_alone-short-04","vo_sys_00019_short-positive-01","vo_sys_00019_short-joy-04"],"00021":["vo_sys_00021_alone-short-01","vo_sys_00021_alone-short-02","vo_sys_00021_alone-short-03","vo_sys_00021_alone-short-04","vo_sys_00021_short-high-03"],"00022":["vo_sys_00022_alone-short-01","vo_sys_00022_alone-short-02","vo_sys_00022_alone-short-03","vo_sys_00022_alone-short-04","vo_sys_00022_short-positive-04","vo_sys_00022_short-positive-01"],"00023":["vo_sys_00023_alone-short-01","vo_sys_00023_alone-short-02","vo_sys_00023_alone-short-03","vo_sys_00023_alone-short-04","vo_sys_00023_short-positive-03","vo_sys_00023_short-joy-03"],"00026":["vo_sys_00026_alone-short-01","vo_sys_00026_alone-short-02","vo_sys_00026_alone-short-03","vo_sys_00026_alone-short-04","vo_sys_00026_short-game-goal"],"00027":["vo_sys_00027_alone-short-01","vo_sys_00027_alone-short-02","vo_sys_00027_alone-short-03","vo_sys_00027_alone-short-04","vo_sys_00027_short-positive-02"],"00028":["vo_sys_00028_alone-short-01","vo_sys_00028_alone-short-02","vo_sys_00028_alone-short-03","vo_sys_00028_alone-short-04","vo_sys_00028_short-positive-01"],"00030":["vo_sys_00030_alone-short-01","vo_sys_00030_alone-short-02","vo_sys_00030_alone-short-03","vo_sys_00030_alone-short-04","vo_sys_00030_short-positive-03","vo_sys_00030_short-positive-01"],"00031":["vo_sys_00031_alone-short-01","vo_sys_00031_alone-short-02","vo_sys_00031_alone-short-03","vo_sys_00031_alone-short-04"],"00032":["vo_sys_00032_alone-short-01","vo_sys_00032_alone-short-02","vo_sys_00032_alone-short-03","vo_sys_00032_alone-short-04","vo_sys_00032_short-positive-02"],"00034":["vo_sys_00034_alone-short-01","vo_sys_00034_alone-short-02","vo_sys_00034_alone-short-03","vo_sys_00034_alone-short-04"],"00035":["vo_sys_00035_alone-short-01","vo_sys_00035_alone-short-02","vo_sys_00035_alone-short-03","vo_sys_00035_alone-short-04","vo_sys_00035_short-positive-06","vo_sys_00035_short-positive-01"],"00036":["vo_sys_00036_alone-short-01","vo_sys_00036_alone-short-02","vo_sys_00036_alone-short-03","vo_sys_00036_alone-short-04"],"00037":["vo_sys_00037_alone-short-01","vo_sys_00037_alone-short-02","vo_sys_00037_alone-short-03","vo_sys_00037_alone-short-04"],"00039":["vo_sys_00039_alone-short-01","vo_sys_00039_alone-short-02","vo_sys_00039_alone-short-03","vo_sys_00039_alone-short-04","vo_sys_00039_short-positive-05"],"03001":["vo_sys_03001_alone-short-01","vo_sys_03001_alone-short-02","vo_sys_03001_alone-short-04","vo_sys_03001_short-positive-03","vo_sys_03001_short-positive-06","vo_sys_03001_short-joy-03"],"03002":["vo_sys_03002_alone-short-01","vo_sys_03002_alone-short-02","vo_sys_03002_alone-short-03","vo_sys_03002_alone-short-04"],"03003":["vo_sys_03003_alone-short-01","vo_sys_03003_alone-short-02","vo_sys_03003_alone-short-03","vo_sys_03003_alone-short-04"],"03004":["vo_sys_03004_alone-short-01","vo_sys_03004_alone-short-02","vo_sys_03004_alone-short-03","vo_sys_03004_alone-short-04","vo_sys_03004_short-joy-02"],"03005":["vo_sys_03005_alone-short-01","vo_sys_03005_alone-short-02","vo_sys_03005_alone-short-03","vo_sys_03005_alone-short-04","vo_sys_03005_short-positive-05"],"03006":["vo_sys_03006_alone-short-01","vo_sys_03006_alone-short-02","vo_sys_03006_alone-short-03","vo_sys_03006_alone-short-04","vo_sys_03006_short-positive-06","vo_sys_03006_short-positive-03"],"03007":["vo_sys_03007_alone-short-01","vo_sys_03007_alone-short-02","vo_sys_03007_alone-short-03","vo_sys_03007_alone-short-04","vo_sys_03007_short-positive-02","vo_sys_03007_short-positive-04"],"03008":["vo_sys_03008_alone-short-01","vo_sys_03008_alone-short-03","vo_sys_03008_alone-short-04"],"03009":["vo_sys_03009_alone-short-01","vo_sys_03009_alone-short-02","vo_sys_03009_alone-short-03","vo_sys_03009_alone-short-04"],"04001":["vo_sys_04001_alone-short-01","vo_sys_04001_alone-short-02","vo_sys_04001_alone-short-03","vo_sys_04001_alone-short-04","vo_sys_04001_short-positive-03"],"04002":["vo_sys_04002_alone-short-01","vo_sys_04002_alone-short-02","vo_sys_04002_alone-short-03","vo_sys_04002_alone-short-04","vo_sys_04002_short-joy-03"],"04003":["vo_sys_04003_alone-short-02","vo_sys_04003_alone-short-03","vo_sys_04003_alone-short-04","vo_sys_04003_short-positive-06","vo_sys_04003_short-positive-04"],"04007":["vo_sys_04007_alone-short-01","vo_sys_04007_alone-short-02","vo_sys_04007_alone-short-03","vo_sys_04007_alone-short-04","vo_sys_04007_short-positive-03","vo_sys_04007_short-positive-02"],"04010":["vo_sys_04010_alone-short-01","vo_sys_04010_alone-short-02","vo_sys_04010_alone-short-03","vo_sys_04010_alone-short-04"],"04012":["vo_sys_04012_alone-short-01","vo_sys_04012_alone-short-02","vo_sys_04012_alone-short-03","vo_sys_04012_alone-short-04","vo_sys_04012_short-positive-06"],"04013":["vo_sys_04013_alone-short-01","vo_sys_04013_alone-short-02","vo_sys_04013_alone-short-03","vo_sys_04013_alone-short-04"],"04014":["vo_sys_04014_alone-short-01","vo_sys_04014_alone-short-02","vo_sys_04014_alone-short-03","vo_sys_04014_alone-short-04","vo_sys_04014_short-positive-03","vo_sys_04014_short-positive-04"],"04015":["vo_sys_04015_alone-short-01","vo_sys_04015_alone-short-02","vo_sys_04015_alone-short-03","vo_sys_04015_alone-short-04","vo_sys_04015_short-positive-02","vo_sys_04015_short-finish"],"04016":["vo_sys_04016_alone-short-01","vo_sys_04016_alone-short-02","vo_sys_04016_alone-short-03","vo_sys_04016_alone-short-04","vo_sys_04016_short-joy-04","vo_sys_04016_short-joy-03"],"04017":["vo_sys_04017_alone-short-01","vo_sys_04017_alone-short-02","vo_sys_04017_alone-short-03","vo_sys_04017_alone-short-04","vo_sys_04017_short-positive-02"],"06002":["vo_sys_06002_alone-short-01","vo_sys_06002_alone-short-02","vo_sys_06002_alone-short-03","vo_sys_06002_alone-short-04","vo_sys_06002_short-joy-02"],"06003":["vo_sys_06003_alone-short-01","vo_sys_06003_alone-short-02","vo_sys_06003_alone-short-03","vo_sys_06003_alone-short-04","vo_sys_06003_short-game-goal"],"06004":["vo_sys_06004_alone-short-01","vo_sys_06004_alone-short-02","vo_sys_06004_alone-short-03","vo_sys_06004_alone-short-05","vo_sys_06004_short-positive-04","vo_sys_06004_short-positive-05"],"06005":["vo_sys_06005_alone-short-01","vo_sys_06005_alone-short-02","vo_sys_06005_alone-short-03","vo_sys_06005_alone-short-04","vo_sys_06005_short-positive-01","vo_sys_06005_short-positive-02"]};
 let lastReaction=null;
 const playProfileReaction=()=>{const pool=reactionAssets[c.id];if(profileGame!=='hololive'||!pool?.length)return;const choices=pool.filter(x=>x!==lastReaction);lastReaction=(choices.length?choices:pool)[Math.floor(Math.random()*(choices.length||pool.length))];playVoice(lastReaction)};
 function playCardVoice(card){
  if(profileGame!=='hololive'||!card||card[1].split('-')[1]!=='5')return;
  const id=card[1],prefix=id.split('-')[0];
  if(activeVoiceCard!==id){activeVoiceCard=id;voiceQueue=[];}
  if(!voiceQueue.length){const blooms=[1,2,3,4,5];for(let i=blooms.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[blooms[i],blooms[j]]=[blooms[j],blooms[i]];}voiceQueue=['get',...blooms,'conversation'];}
  const line=voiceQueue.shift(),stem=line==='get'?'vo_live_dial_card_'+prefix+'_'+id+'_myself':'vo_card_cmn_'+prefix+'_'+id+'_'+(line==='conversation'?'situation':'potential-00'+line);
  playVoice(stem);
 }
 const gallery=make('div','castGallery');box.append(gallery);
 const cards=profileGame==='hololive'?holoArtCards.filter(x=>x[1].startsWith(c.id+'-')):[];let cardIndex=0,down=null,suppressTap=false,holdTimer=null;
 let artVersion=0;
 function displayArt(card){
  const version=++artVersion,art=officialHoloArtwork[c.name]?.art;
  const sources=card?['/api/live-art/hololive?id='+encodeURIComponent(card[1]),artCardUrl(card,false),artCardUrl(card,false).replace('_unsquished.webp','.webp')]:[holoSized(art,720),art,c.icon].filter(Boolean);
  const next=()=>{
   if(version!==artVersion)return;
   const src=sources.shift();
   if(!src){if(card){cardIndex=0;displayedCard=null;stopCardVoice();displayArt(null)}return}
   if(!hero.hasAttribute('src')&&!card){
    hero.onerror=()=>{hero.removeAttribute('src');next()};
    hero.fetchPriority='high';hero.src=src;return;
   }
   const probe=new Image();probe.fetchPriority='high';
   probe.onload=()=>{if(version!==artVersion)return;hero.classList.toggle('holoSelectedCard',!!card);hero.src=src};
   probe.onerror=next;probe.src=src;
  };
  next();
 }
 if(profileGame==='hololive'){
  hero.onload=()=>{
   hero.classList.add('ready');
   hero.onerror=()=>{hero.classList.remove('ready');hero.onerror=null;hero.src=c.icon};
  };
  displayArt(null);
 }
 const cancelHold=()=>{clearTimeout(holdTimer);holdTimer=null};
 const cleanupGestures=()=>{artVersion++;cancelHold();down=null;stopCardVoice();dialog.removeEventListener('close',cleanupGestures);dialog.removeEventListener('holoProfileChange',cleanupGestures)};
 dialog.addEventListener('close',cleanupGestures,{once:true});dialog.addEventListener('holoProfileChange',cleanupGestures,{once:true});
 if(profileGame==='hololive'){
  gallery.hidden=true;const nav=make('div','holoProfileNav'),rows=cast.hololive,index=rows.indexOf(c),prev=button('‹',()=>profile(rows[(index+rows.length-1)%rows.length])),next=button('›',()=>profile(rows[(index+1)%rows.length])),close=button('CLOSE ×',()=>dialog.close());prev.setAttribute('aria-label','Previous character');next.setAttribute('aria-label','Next character');close.setAttribute('aria-label','Close profile');nav.append(prev,close,next);nav.style.setProperty('--holo-primary',(holoProfileColors[c.name]||['#8899bb'])[0]);box.append(nav);
 }
 hero.addEventListener('pointerdown',e=>{if(e.button!==0||e.isPrimary===false)return;cancelHold();down={id:e.pointerId,x:e.clientX,y:e.clientY};suppressTap=false;hero.setPointerCapture?.(e.pointerId);holdTimer=setTimeout(()=>{if(down){suppressTap=true;down=null;window.xxOpenImageLightbox?.(hero.src,c.name)}},550)});
 hero.addEventListener('pointermove',e=>{if(down?.id===e.pointerId&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>12){cancelHold();suppressTap=true}});
 hero.addEventListener('contextmenu',e=>e.preventDefault());
 hero.addEventListener('pointercancel',()=>{cancelHold();down=null;suppressTap=true});
 hero.addEventListener('pointerup',e=>{cancelHold();if(down?.id!==e.pointerId)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;down=null;if(Math.abs(dx)<35||Math.abs(dx)<=Math.abs(dy)||!cards.length)return;suppressTap=true;stopCardVoice();cardIndex=(cardIndex+(dx<0?1:-1)+cards.length+1)%(cards.length+1);displayedCard=cardIndex?cards[cardIndex-1]:null;displayArt(displayedCard);if(displayedCard)playCardVoice(displayedCard)});
 hero.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(!suppressTap){if(displayedCard)playCardVoice(displayedCard);else playProfileReaction()}suppressTap=false},true);

 const show=cards=>{
  if(selected!==c)return;
  
  let i=0;
  function more(){
   gallery.lastElementChild?.matches('.more')&&gallery.lastElementChild.remove();
   for(const card of cards.slice(i,i+6)){
    const b=button('',()=>{hero.src=artCardUrl(card,false);displayedCard=card;playCardVoice(card);if(game==='hololive'){hero.classList.add('holoSelectedCard');gallery.hidden=true;box.classList.remove('holoBrowsingCards');const toggle=box.querySelector('.holoProfileNav button:nth-child(2)');if(toggle)toggle.textContent='Cards'}});
    b.setAttribute('aria-label','View card '+String(card[0]));
    b.append(portrait(game==='pjsk'?artCardThumb(card,false):artCardUrl(card,false)));gallery.append(b);
   }
   i+=6;if(i<cards.length){const b=button('More',more);b.classList.add('more');gallery.append(b)}
  }
  more();
 };
 if(game==='hololive'){}
 else gallery.hidden=true;
 if(!dialog.open)dialog.showModal();
 const preview=box.querySelector('.holoProfileVideo');playParkVoice();if(preview)preview.play().catch(()=>{});
}
function render(){
 const data=cache.get(game),filters=$('characterUnits');filters.replaceChildren();for(const group of ['All',...new Set(cast[game].map(c=>c.group))]){const b=button(group,()=>{unitFilter=group==='All'?'':group;render()});b.setAttribute('aria-pressed',String(group===(unitFilter||'All')));b.title=group;b.setAttribute('aria-label',group);const slug=({'Leo/need':'light_sound','MORE MORE JUMP!':'idol','Vivid BAD SQUAD':'street','Wonderlands×Showtime':'theme_park','Nightcord at 25:00':'school_refusal','VIRTUAL SINGER':'piapro'})[group],holo=({'hololive Japan':'Hololive logo.svg','hololive Indonesia':'Hololive INDONESIA logo.svg','hololive English':'Hololive ENGLISH logo.svg','DEV_IS':'Hololive DEV IS logo.jpg'})[group];if(slug||holo){const img=make('img');img.alt=group;img.src=slug?'https://sekai.best/images/en/logol_outline/logo_'+slug+'.png':'https://upload.wikimedia.org/wikipedia/commons/'+({'hololive Japan':'9/95','hololive Indonesia':'0/05','hololive English':'b/b0','DEV_IS':'d/d2'})[group]+'/'+holo.replaceAll(' ','_');img.style.cssText='width:100%;max-width:92px;height:36px;object-fit:contain;display:block';img.onerror=()=>{if(holo&&!img.dataset.redirect){img.dataset.redirect='1';img.src='https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(holo);return}if(group==='hololive English'&&!img.dataset.pngFallback){img.dataset.pngFallback='1';img.src='https://upload.wikimedia.org/wikipedia/commons/2/24/Hololive_ENGLISH_logo.png';return}b.textContent=group};b.replaceChildren(img);b.style.minWidth='0';}filters.append(b)}const manage=$('characterManage');manage.hidden=popular;manage.textContent=managing?'Done':'Manage';
 grid.dataset.game=game;grid.replaceChildren();
 for(const b of [...$('characterTabs').children,...$('characterViews').children]){const active=[game,popular?'popular':'data'].includes(b.value);b.setAttribute('aria-pressed',String(active));b.classList.toggle('active',active);}
 const rows=popular?(data?.popular||[]).map((v,i)=>({c:cast[game].find(c=>c.id===v.id),v,i})):cast[game].map(c=>({c}));
 const tierOf=c=>{const tier=data?.mine[c.id];return sorterTiers.includes(tier)?tier:''};
 const tierIndex=c=>{const i=sorterTiers.indexOf(tierOf(c));return i<0?sorterTiers.length:i};
 const savedOrder=(data?.order||[]).filter(id=>cast[game].some(c=>c.id===id&&tierOf(c)));
 const rank=c=>{const i=savedOrder.indexOf(c.id);return i<0?Infinity:i};
 if(!popular)rows.sort((a,b)=>tierIndex(a.c)-tierIndex(b.c)||(rank(a.c)-rank(b.c)||0));
 const visible=rows.filter(({c})=>c&&(!unitFilter||c.group===unitFilter));
 const positions=new Map();let rankedCount=0;
 if(!popular)for(const tier of sorterTiers){
  const group=visible.filter(x=>tierOf(x.c)===tier);let used=0;
  for(const {c} of group)if(savedOrder.includes(c.id))positions.set(c.id,rankedCount+(++used));
  rankedCount+=unitFilter?used:group.length;
 }
 const characterKey=id=>'character-'+game+':'+id;
 const rankAssignments=Object.fromEntries(cast[game].filter(c=>tierOf(c)).map(c=>[characterKey(c.id),tierOf(c)]));
 const rankedKeys=savedOrder.map(characterKey);
 const visibleRankedKeys=unitFilter?rankedKeys.filter(key=>visible.some(x=>characterKey(x.c.id)===key)):rankedKeys;
 async function move(c,direction){
  if(!data?.signedIn||busy)return;
  const key=characterKey(c.id),root={ranked:rankedKeys.slice(),tierAssignments:rankAssignments};
  if(!sorterSetRank(root,key,direction))return;
  const ids=new Map(cast[game].map(c=>[characterKey(c.id),c.id])),order=root.ranked.map(key=>ids.get(key)).filter(Boolean),old=data.order,targetGame=game;
  data.order=order;busy=true;render();let error='';
  try{Object.assign(data,await api('/api/user/characters?game='+targetGame,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({order})}));data.time=Date.now()}catch(e){data.order=old;error=e.message}finally{busy=false;render();if(error&&game===targetGame)status.textContent=error}
 }
 let section=null;
 for(const {c,v,i} of visible){
  const tier=v?v.tier:tierOf(c);
  if(managing&&!popular&&section!==tier){
   section=tier;const header=make('div','favorite-tier-heading');header.style.gridColumn='1/-1';header.dataset.tier=tier||'No tier';
   const heading=make('strong','sorter-tier-badge',tier||'No tier');if(tier)heading.dataset.tier=tier;
   header.append(heading,make('span','muted',String(visible.filter(x=>tierOf(x.c)===tier).length)));grid.append(header);
  }
  const b=button('',()=>profile(c));b.className='castCard '+(game==='hololive'?'holoCast':'pjskCast');b.setAttribute('aria-label',c.name);const img=portrait(game==='hololive'?holoThumb(c):c.icon);if(game==='hololive'){img.decoding='async';if(grid.childElementCount<9)img.loading='eager';img.onerror=()=>{img.onerror=null;img.src=c.icon};}b.append(img);
  if(managing&&!popular&&positions.has(c.id)){const position=make('span','sorter-tier-badge',String(positions.get(c.id)));position.style.cssText='position:absolute;top:4px;left:4px;z-index:2;background:var(--panel,#222);color:white;padding:3px 6px;border-radius:6px';b.style.position='relative';b.append(position);}
  if(tier&&(popular||managing)){const badge=make('span','sorter-tier-badge',tier);badge.dataset.tier=tier;b.append(badge);if(v)b.append(make('small','',(i+1)+' · '+v.average.toFixed(1)+' ('+v.count+')'));}
  if(managing&&!popular&&tier){
   const wrap=make('div');wrap.style.cssText='min-width:0;display:grid;gap:4px';wrap.dataset.characterRank=c.id;wrap.dataset.tier=tier;
   const controls=make('div');controls.style.cssText='display:flex;justify-content:center;gap:4px';
   const key=characterKey(c.id),same=visible.filter(x=>tierOf(x.c)===tier);
   for(const [label,delta] of [['↑',-1],['↓',1]]){
    const arrow=button(label,()=>{if(!data?.signedIn){openLoginDialog();return}const at=visibleRankedKeys.indexOf(key),anchor=visibleRankedKeys[at+delta];if(at>=0&&unitFilter){if(anchor&&rankAssignments[anchor]===tier)move(c,{anchor,after:delta>0})}else move(c,delta)});
    arrow.disabled=busy||!favoriteCanMove(visibleRankedKeys,rankAssignments,key,delta);controls.append(arrow)
   }
   const grip=button('☰',()=>{});grip.className='favorite-drag-handle';grip.style.cssText='touch-action:none;min-height:32px';grip.disabled=busy||same.length<2;let target=null,after=false;
   const clearTarget=()=>{if(target)target.classList.remove('favorite-drop-before','favorite-drop-after');target=null};
   grip.onpointerdown=e=>{if(busy||!data?.signedIn||e.button!==0)return;e.preventDefault();grip.setPointerCapture(e.pointerId);clearTarget()};
   grip.onpointermove=e=>{if(!grip.hasPointerCapture(e.pointerId))return;clearTarget();const row=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-character-rank]');if(!row||row.dataset.tier!==tier||row.dataset.characterRank===c.id)return;const rect=row.getBoundingClientRect();after=e.clientY>rect.top+rect.height/2;target=row;row.classList.add(after?'favorite-drop-after':'favorite-drop-before')};
   grip.onpointerup=e=>{grip.onpointermove(e);const anchor=target?.dataset.characterRank;clearTarget();if(anchor)move(c,{anchor:characterKey(anchor),after})};grip.onpointercancel=clearTarget;
   controls.append(grip);wrap.append(b,controls);grid.append(wrap)
  }else grid.append(b);
 }
 status.textContent=!data?'Loading ratings…':popular&&!rows.length?'Two ratings per character are needed for Popular.':!grid.children.length?'No matches':'';
}
async function load(){
 const target=game;render();
 if(Date.now()-(cache.get(target)?.time||0)<60000)return;
 try{
  const result=await api('/api/user/characters?game='+target);
  cache.set(target,{...result,time:Date.now()});
  if(target===game){render();if(selected&&!busy)refreshSelectedTiers?.()}
 }catch(e){if(target===game)status.replaceChildren(e.message+' ',button('Retry',load))}
}
for(const [id,title] of [['pjsk','Project SEKAI'],['hololive','Hololive Dreams'],['data','Browse'],['popular','Popular']]){
 const b=button(title,()=>{if(cast[id]){game=id;unitFilter='';load()}else{popular=id==='popular';managing=false;render()}});
 b.value=id;b.className='rank-tab';$(cast[id]?'characterTabs':'characterViews').append(b);
}
$('characterManage').onclick=()=>{managing=!managing;render()};
window.addEventListener('xx-page',e=>{if(e.detail==='characters')load();else if(dialog.open)dialog.close()});
}
let artCards=[],artCardLoaded=0,artCardLimit=24,artBrowseRequest=0
let holoArtCharacter='';
function addArtCharacterButton(name,id,icon,holo){
 const button=make('button','button small'),img=make('img');
 button.type='button';button.title=name;
 if(holo)button.dataset.holo='1';
 button.setAttribute('aria-label',name);
 button.setAttribute('aria-pressed',String(!holo&&id==='1'));
 button.style.cssText='padding:3px;aspect-ratio:1';
 img.loading='lazy';img.src=icon;img.alt=name;img.style.cssText='width:100%;display:block';
 button.append(img);
 button.onclick=()=>{
  holoArtCharacter=holo?id:'';
  if(!holo)$('artCharacter').value=id;
  for(const item of $('artCharacterIcons').children){
   item.setAttribute('aria-pressed',String(item===button));
   item.style.borderColor=item===button?'var(--accent)':'';
  }
  return loadArtCards();
 };
 $('artCharacterIcons').append(button);
}
for(const [i,name] of artCharacters.entries()){
 const id=String(i+1);
 $('artCharacter').add(new Option(name,id));
 addArtCharacterButton(name,id,favoriteVocalistIconBase+id+'.png',false);
}
for(const [name,id] of Object.entries(holoCharacterAssets))addArtCharacterButton(name,id,holoCharacterIcon(id),true);
function artCardThumb(card,trained){if(String(card[0]).startsWith('card-'))return artCardUrl(card,false);return 'https://asset3.pjsekai.moe/thumbnail/chara/'+card[1]+'_'+(trained?'after_training':'normal')+'.png'}
function artCardUrl(card,trained){if(String(card[0]).startsWith('card-'))return 'https://cdn.holodori.dev/assets/assetbundles/img_card_full_'+card[1]+'/img_card_full_'+card[1]+'_unsquished.webp';return 'https://storage.sekai.best/sekai-jp-assets/character/member/'+card[1]+'/card_'+(trained?'after_training':'normal')+'.png'}
function artCardMirror(card,trained){if(String(card[0]).startsWith('card-'))return null;const name=card[trained?5:4];return name?'https://raw.githubusercontent.com/ranni0225/PJSK-CARD-ART/main/card-art/'+name.slice(1,5)+'/'+encodeURIComponent(name):null}
async function chooseGameCard(card,trained,button){
 const owner=artManagedOwner||personalAccount,request=artBrowseRequest;button.disabled=true;$('artCardStatus').textContent='Loading artwork…'
 try{
  let image=null
  for(const url of [artCardMirror(card,trained),artCardUrl(card,trained),String(card[0]).startsWith('card-')?'/api/live-art/hololive?id='+encodeURIComponent(card[1]):null].filter(Boolean)){
   try{const response=await fetch(url);if(response.ok&&response.headers.get('Content-Type')?.startsWith('image/')){image=await response.blob();break}}catch{}
  }
  if(!$('artCardBrowser').open||!artOwnerValid(owner)||request!==artBrowseRequest)return
  if(!image)throw Error('Full artwork unavailable. Try another card.')
  const source=String(card[0]).startsWith('card-')?{character:100000+Number(card[1].slice(0,5)),id:card[0],trained:false}:{character:Number(card[1].slice(3,6)),id:card[0],trained:!!trained};
  if(artAvatarMode){$('artCardBrowser').close();await api('/api/user/avatar',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(source)});await loadPersonalAccount();}else await openArtEditor(image,null,owner,artCardThumb(card,trained),source)
 }catch(e){$('artCardStatus').textContent=e.message;$('artStatus').textContent=e.message}
 finally{button.disabled=false}
}
function renderArtCards(){
 const search='',version='all'
 const list=artCards.filter(c=>!search||String(c[0])===search||c[2].toLowerCase().includes(search)).flatMap(c=>[[c,false],...(c[3]?[[c,true]]:[])]).filter(c=>version==='all'||(version==='trained')===c[1])
 const grid=$('artCardGrid');grid.replaceChildren()
 for(const [card,trained] of list){
  const cardBox=document.createElement('div');cardBox.className='art-game-card';const viewButton=document.createElement('button');viewButton.type='button';viewButton.className='art-card-preview';viewButton.setAttribute('aria-label','View full card artwork');const button=document.createElement('button');button.type='button';button.className='button small art-card-choose'
  const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.alt=''
  img.src=artCardThumb(card,trained);img.dataset.mediaSrc=artCardMirror(card,trained)||artCardUrl(card,trained)
  img.onerror=()=>{img.onerror=null;img.src=artCardMirror(card,trained)||artCardUrl(card,trained)}
  const caption=document.createElement('span');caption.textContent=card[2]+' · '+(trained?'Trained':'Normal')
  viewButton.append(img);viewButton.onclick=()=>window.xxOpenImageLightbox(img.dataset.mediaSrc,card[2],artCardUrl(card,trained));button.append(caption);button.onclick=()=>chooseGameCard(card,trained,button);cardBox.append(viewButton,button);grid.append(cardBox)
 }
 
 $('artCardStatus').textContent=list.length?list.length+' artworks':'No matching cards.'
}
async function loadArtCards(){
 const char=Number($('artCharacter').value),request=++artBrowseRequest
 artCardLimit=24
 const holo=!!holoArtCharacter;const root=$('artCharacterIcons');for(const b of root.children)b.hidden=false;if(holo){artCards=holoArtCards.filter(c=>!holoArtCharacter||c[1].startsWith(holoArtCharacter+'-'));artCardLoaded=0;renderArtCards();return}
 if(artCardLoaded===char){renderArtCards();return}
 $('artCardGrid').replaceChildren();$('artCardStatus').textContent='Loading cards…'
 try{const cards=await api('/api/live-art/cards?character='+char);if(request!==artBrowseRequest)return;artCards=cards;artCardLoaded=char;renderArtCards()}catch(e){if(request===artBrowseRequest)$('artCardStatus').textContent=e.message}
}
var artAvatarMode=false;$('browseArt').onclick=()=>{artManagedOwner=null;artAvatarMode=false;$('artCardBrowser').showModal();loadArtCards()};$('avatarGameCard').onclick=()=>{artManagedOwner=null;artAvatarMode=true;$('artCardBrowser').showModal();loadArtCards()};new MutationObserver(()=>{$('avatarGameCard').classList.toggle('hidden',$('personalEditPanel').classList.contains('hidden'));}).observe($('personalEditPanel'),{attributes:true,attributeFilter:['class']});
$('closeArtCards').onclick=()=>$('artCardBrowser').close()
$('artCardBrowser').addEventListener('close',()=>{artBrowseRequest++})
$('artCharacter').onchange=loadArtCards

var sorterAliases=new Map(),sorterCanonicalKeys=new Map(),sorterCatalog=new Map(),sorterState=null,sorterBusy=false,sorterAudio=null,sorterAudioVersion=0,sorterHeard=new Set();
var favoritePlayingKey=null,favoritePlayingMode=null,favoriteAudioTimer=null;
function favoritePlaybackState(key,mode){favoritePlayingKey=key;favoritePlayingMode=mode;document.querySelectorAll('[data-favorite-key]').forEach(button=>{var active=button.dataset.favoriteKey===key;button.setAttribute('aria-pressed',String(active));if(active)button.dataset.playing=mode;else delete button.dataset.playing;});}
var xxFadingPreviews=new Set();window.xxFadePreview=function(audio,duration=2000){if(!audio||audio.paused||audio.ended)return;if(audio._xxFadeTimer){if(audio._xxFadeDuration===duration)return;clearInterval(audio._xxFadeTimer);}xxFadingPreviews.add(audio);audio._xxFadeDuration=duration;var volume=audio.volume,start=Date.now();audio._xxFadeTimer=setInterval(()=>{var fraction=Math.min(1,(Date.now()-start)/duration);audio.volume=volume*(1-fraction);if(fraction>=1||audio.ended){clearInterval(audio._xxFadeTimer);audio._xxFadeTimer=null;xxFadingPreviews.delete(audio);audio.pause();audio.volume=1;}},40);};
window.xxCancelPreviewFade=function(audio){xxFadingPreviews.delete(audio);if(audio._xxFadeTimer){clearInterval(audio._xxFadeTimer);audio._xxFadeTimer=null;}audio.volume=1;};
window.xxChorus=function(song){
 const start=Number(String(song.chorusStart??'').replace(',','.')),end=Number(String(song.chorusEnd??'').replace(',','.'));
 return start>=0&&end>start?{start,end}:{start:0,end:30};
};
window.xxPreviewFadeAtEnd=function(audio,maxSeconds=Infinity){audio.addEventListener('timeupdate',()=>{var end=Math.min(Number.isFinite(audio.duration)?audio.duration:Infinity,maxSeconds);if(end-audio.currentTime<=2&&!audio.paused&&!audio.ended)window.xxFadePreview(audio);});};
function sorterStop(immediate=false){sorterAudioVersion++;if(sorterAudio){var audio=sorterAudio;sorterAudio=null;if(immediate===true){window.xxCancelPreviewFade?.(audio);audio.loop=false;audio.pause();}else window.xxFadePreview(audio,1000);}clearTimeout(favoriteAudioTimer);favoriteAudioTimer=null;if(favoritePlayingMode==='preview')favoritePlaybackState(null,null);}
var gamePreviewPool=new Map(),gamePreviewWanted=new Set();
window.xxPreloadGamePreviews=(kind,songs)=>{gamePreviewWanted=new Set(songs.map(song=>sorterKey(song.hololive?'official':kind,song)));for(const [key,entry] of gamePreviewPool)if(!gamePreviewWanted.has(key)){entry.audio.removeAttribute('src');entry.audio.load();gamePreviewPool.delete(key);}for(const song of songs){const key=sorterKey(song.hololive?'official':kind,song);if(!sorterCatalog.has(key))sorterCatalog.set(key,{kind:song.hololive?'official':kind,song});const item=sorterCatalog.get(key);sorterGetTracks(item).then(tracks=>{if(!gamePreviewWanted.has(key)||gamePreviewPool.has(key))return;const track=tracks[sorterTrackIndex(key,tracks)];if(!track)return;const audio=new Audio();audio.preload=track.type==='hololive'?'metadata':'auto';audio.src=track.src;gamePreviewPool.set(key,{audio,src:track.src});audio.load();}).catch(()=>{});}};
const xxPreviewCachePending=new Map();async function xxWarmPreview(src){if(typeof caches==='undefined'||typeof fetch==='undefined'||!src)return;if(xxPreviewCachePending.has(src))return xxPreviewCachePending.get(src);const task=(async()=>{try{const cache=await caches.open('xx-public-preview-v1');if(await cache.match(src))return;const response=await fetch(src,{credentials:'omit'});if(!response.ok||!String(response.headers.get('Content-Type')).startsWith('audio/'))return;const blob=await response.blob();if(blob.size>8*1024*1024)return;await cache.put(src,new Response(blob,{headers:{'Content-Type':blob.type}}));const keys=await cache.keys();for(const key of keys.slice(0,Math.max(0,keys.length-48)))await cache.delete(key);}catch{}})();xxPreviewCachePending.set(src,task);try{await task}finally{xxPreviewCachePending.delete(src)}}async function xxUseCachedPreview(audio,src){try{if(typeof caches==='undefined')return;const hit=await (await caches.open('xx-public-preview-v1')).match(src);if(!hit||!audio.paused||audio.currentSrc&&audio.currentSrc!==src)return;const blob=await hit.blob();if(!audio.paused)return;const url=URL.createObjectURL(blob);audio.src=url;audio.addEventListener('emptied',()=>URL.revokeObjectURL(url),{once:true});}catch{}}function takeGamePreview(key,src){const entry=gamePreviewPool.get(key);if(entry&&entry.src===src){gamePreviewPool.delete(key);return entry.audio;}const audio=new Audio();audio.preload='auto';audio.src=src;return audio;}
window.xxGameVocalInfo=async(kind,song)=>{const key=sorterKey(song.hololive?'official':kind,song);if(!sorterCatalog.has(key))sorterCatalog.set(key,{kind:song.hololive?'official':kind,song});const tracks=await sorterGetTracks(sorterCatalog.get(key));const track=tracks[sorterTrackIndex(key,tracks)];return {index:tracks.indexOf(track),choices:tracks.map((t,i)=>[t.label,t.singers].filter(Boolean).join(' · ')||'Vocal '+(i+1)),count:tracks.length,singers:track?.singers||'',label:tracks.length>1?track?.label||'':''};};
window.xxPlayFullSong=(kind,song)=>{const key=sorterKey(song.hololive?'official':kind,song);if(!sorterCatalog.has(key))sorterCatalog.set(key,{kind:song.hololive?'official':kind,song});favoritePlay(key,true);};
window.xxStopSorterPreview=sorterStop;function stopBackgroundPreviews(){sorterStop(true);window.xxStopSongMedia?.(true);for(const audio of xxFadingPreviews){clearInterval(audio._xxFadeTimer);audio._xxFadeTimer=null;audio.loop=false;audio.pause();audio.volume=1;}xxFadingPreviews.clear();}document.addEventListener('visibilitychange',()=>{if(document.hidden)stopBackgroundPreviews()});window.addEventListener('pagehide',stopBackgroundPreviews);window.xxGamePreview=async(kind,song,step=0)=>{if(song.hololive)kind='official';const key=sorterKey(song.hololive?'official':kind,song);if(!sorterCatalog.has(key))sorterCatalog.set(key,{kind:song.hololive?'official':kind,song});return await sorterPlay(key,step,true)||null;};window.addEventListener('xx-page',e=>{if(e.detail!=='home'&&!(e.detail==='songs'&&sorterAudio?._xxListPreview))sorterStop();});
function sorterKey(kind,s){return kind+':'+String(s.id||s.row)+':'+encodeURIComponent(s.displayTitle||'');}
const xxCatalogRequests=new Map();
async function xxPublicCatalog(source){
 const url='/api/songs?v=6&kind='+source;
 if(xxCatalogRequests.has(url))return xxCatalogRequests.get(url);
 const task=(async()=>{try{return await api(url)}catch(error){if(source==='custom'||typeof caches==='undefined')throw error;const hit=await (await caches.open('xx-public-catalog-v1')).match(url);if(hit)return hit.json();throw error}})();
 xxCatalogRequests.set(url,task);try{const rows=await task;if(source!=='custom'&&Array.isArray(rows)&&typeof caches!=='undefined'){caches.open('xx-public-catalog-v1').then(cache=>cache.put(url,new Response(JSON.stringify(rows),{headers:{'Content-Type':'application/json'}}))).catch(()=>{});}return rows;}finally{xxCatalogRequests.delete(url)}
}
async function sorterLoad(kind){
 const sources=kind==='all'?['official','custom','hololive']:[kind];
 const lists=await Promise.all(sources.map(async source=>{
  const rows=await xxPublicCatalog(source);
  if(!Array.isArray(rows))throw Error('Catalog unavailable');
  const storage=source==='hololive'?'official':source;
  const keys=rows.filter(s=>source==='hololive'?s.hololive:!s.hololive).map(song=>{
   const key=sorterKey(storage,song),old=sorterCatalog.get(key);
   if(old){if(JSON.stringify(old.song)!==JSON.stringify(song)){old.versionTracks=null;old.tracksPromise=null;}old.song=song;}else sorterCatalog.set(key,{kind:storage,song});
   return key;
  });
  favoriteIndexVocalists(keys);return keys;
 }));
 return kind==='all'?sorterIndexAliases(kind,lists.flat()):lists.flat();
}
async function sorterSave(){await api('/api/user/sorter',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(sorterState)});if(personalAccount){personalAccount.favorites=sorterState.ranked.slice();personalAccount.songTiers={...sorterState.tierAssignments};renderPersonalAccount();}}
function sorterIdentity(key){var id=sorterRawIdentity(key);return (typeof sorterAliases!=='undefined'&&sorterAliases.get(id))||id;}
function sorterRawIdentity(key){return String(key||'').split(':').slice(0,2).join(':');}
function sorterIsMedley(song){return ['ez','nm','hr','ex','ms','ap'].filter(d=>Number(song?.[d+'PlayLevel'])>0).length===1&&Object.entries(song||{}).some(([field,value])=>/^(?:displayTitle|title(?:_[a-z]+)?|romanizedTitle|translatedTitle|chineseTitle|hangulTitle)$/i.test(field)&&/medley|メドレー|串烧|串燒|메들리/i.test(String(value||'')));}
var favoriteSources=new Map();
function sorterIndexAliases(kind,keys){
 var groups=new Map(),byTitle=new Map(),parents=new Map();
 sorterAliases.clear();sorterCanonicalKeys.clear();favoriteSources.clear();
 function find(k){while(parents.get(k)!==k){parents.set(k,parents.get(parents.get(k)));k=parents.get(k);}return k;}
 for(const key of keys){
  const song=sorterCatalog.get(key)?.song,id=sorterRawIdentity(key);
  sorterCanonicalKeys.set(id,key);
  if(!favoriteHasChart(song))continue;
  parents.set(key,key);
  const titles=Object.entries(song).filter(([field])=>/^(?:displayTitle|title(?:_[a-z]+)?|romanizedTitle|translatedTitle|chineseTitle|hangulTitle)$/i.test(field)).map(([,value])=>String(value||'').normalize('NFKC').trim().toLowerCase()).filter(v=>v&&v!=='-'&&v!=='n/a');
  for(const title of new Set(titles)){
   const entries=byTitle.get(title)||[];
   for(const prior of entries){
    const other=sorterCatalog.get(prior).song;
    const same=['jacketUrl','audioLink'].some(field=>String(song[field]||'').startsWith('https://')&&song[field]===other[field]);
    const matched=String(song.favoriteMatches||'').split(',').includes(sorterRawIdentity(prior))&&String(other.favoriteMatches||'').split(',').includes(id);
    if(same||matched)parents.set(find(key),find(prior));
   }
   entries.push(key);byTitle.set(title,entries);
  }
 }
 for(var key of parents.keys()){var group=find(key);if(!groups.has(group))groups.set(group,[]);groups.get(group).push(key);}
 for(var group of groups.values()){if(group.length<2)continue;group.sort((a,b)=>{var x=sorterCatalog.get(a).song,y=sorterCatalog.get(b).song;return Number(a.startsWith('custom:'))-Number(b.startsWith('custom:'))||Number(Number(y.msPlayLevel)>0)-Number(Number(x.msPlayLevel)>0)||(Number(x.id)-Number(y.id)||String(x.id).localeCompare(String(y.id)));});var preferred=group[0],id=sorterRawIdentity(preferred);favoriteSources.set(id,new Set(group.map(k=>sorterCatalog.get(k).song.hololive?'hololive':k.split(':')[0])));for(var key of group)sorterAliases.set(sorterRawIdentity(key),id);sorterCanonicalKeys.set(id,preferred);}
 return sorterUnique(keys.map(sorterCanonicalKey));
}
function sorterCanonicalKey(key){return (typeof sorterCanonicalKeys!=='undefined'&&sorterCanonicalKeys.get(sorterIdentity(key)))||key;}
function sorterNormalizeAssignments(assignments){var result={};for(var [id,tier] of Object.entries(assignments||{})){var canonical=sorterIdentity(id);if(sorterTiers.includes(tier)&&(!result[canonical]||id===canonical))result[canonical]=tier;}return result;}
function sorterNormalizeRanks(keys){return sorterUnique((keys||[]).map(sorterCanonicalKey)).filter(k=>!sorterIsMedley(typeof sorterCatalog!=='undefined'?sorterCatalog.get(k)?.song:null));}
function sorterNormalizeState(root){if(!root)return root;root.tierAssignments=sorterNormalizeAssignments(root.tierAssignments);root.ranked=sorterNormalizeRanks(root.ranked);for(var session of Object.values(root.sessions||{})){for(var field of ['keys','pending'])if(Array.isArray(session[field]))session[field]=sorterNormalizeRanks(session[field]);for(var field of ['orders','priorOrders'])for(var tier of Object.keys(session[field]||{}))session[field][tier]=sorterNormalizeRanks(session[field][tier]);}for(var tier of Object.keys(root.manualOrders||{}))root.manualOrders[tier]=sorterNormalizeRanks(root.manualOrders[tier]);return root;}
function sorterUnique(keys){var seen=new Set();return keys.filter(k=>{var id=sorterIdentity(k);if(!id||seen.has(id))return false;seen.add(id);return true;});}
var sorterTiers=['SSS','SS','S','A','B','C','D','E'];
function sorterShuffle(keys){var copy=keys.slice();for(var i=copy.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
function sorterSession(){return sorterState?.sessions?.[sorterState.kind];}
function sorterTier(root,key){return root.tierAssignments[sorterIdentity(key)];}
function sorterNewSession(root,kind,keys,previous){var pending=sorterShuffle(keys.filter(k=>!sorterTiers.includes(sorterTier(root,k))));return {kind,keys,pending,phase:'tiers',comparisons:0,runs:{},merges:{},orders:{},priorOrders:previous?.phase==='done'?previous.orders:null,tier:null};}
function sorterRatedSessionKey(kind){return 'rated:'+kind;}
function sorterRetier(root,key,tier){var id=sorterIdentity(key),old=root.tierAssignments[id];if(old===tier&&tier)return;if(tier)root.tierAssignments[id]=tier;else delete root.tierAssignments[id];root.ranked=(root.ranked||[]).filter(k=>sorterIdentity(k)!==id);for(var t of sorterTiers)if(root.manualOrders?.[t])root.manualOrders[t]=root.manualOrders[t].filter(k=>sorterIdentity(k)!==id);for(var [kind,session] of Object.entries(root.sessions||{})){if(!session.keys.some(k=>sorterIdentity(k)===id))continue;var keys=kind.startsWith('rated:')?session.keys.filter(k=>sorterTiers.includes(sorterTier(root,k))):session.keys;var orders={...session.priorOrders,...session.orders};for(var t of sorterTiers)if(orders[t])orders[t]=orders[t].filter(k=>sorterIdentity(k)!==id);root.sessions[kind]=sorterNewSession(root,kind,keys,{phase:'done',orders});}delete root.undo;}
function sorterSetRank(root,key,direction){if(direction!==-1&&direction!==1&&direction!==0&&!direction?.anchor)return false;var id=sorterIdentity(key),tier=sorterTier(root,key);if(!sorterTiers.includes(tier))return false;var items=sorterUnique(root.ranked||[]),same=items.filter(k=>sorterTier(root,k)===tier),at=same.findIndex(k=>sorterIdentity(k)===id),index=at<0?(direction<0?0:same.length):at+direction;if(direction===0){if(at<0)return false;same.splice(at,1);}else if(direction?.anchor){if(at>=0)same.splice(at,1);var anchor=same.findIndex(k=>sorterIdentity(k)===sorterIdentity(direction.anchor));if(anchor<0){if(sorterTier(root,direction.anchor)!==tier)return false;index=same.length;}else index=anchor+(direction.after?1:0);}else{if(index<0||index>=same.length&&at>=0)return false;if(at>=0)same.splice(at,1);}if(direction!==0)same.splice(index,0,key);(root.manualOrders||(root.manualOrders={}))[tier]=same.slice();root.ranked=sorterUnique([...sorterTiers.flatMap(t=>t===tier?same:items.filter(k=>sorterTier(root,k)===t)),...items.filter(k=>!sorterTiers.includes(sorterTier(root,k)))]);delete root.undo;return true;}
function sorterPrepareSession(root,kind,allKeys,ratedOnly){
 var ratedKeys=allKeys.filter(k=>sorterTiers.includes(sorterTier(root,k))),key=ratedOnly&&ratedKeys.length<allKeys.length?sorterRatedSessionKey(kind):kind,keys=key.startsWith('rated:')?ratedKeys:allKeys,session=root.sessions[key],ids=new Set(keys.map(sorterIdentity));
 root.kind=key;
 if(!session||session.keys.some(k=>!ids.has(sorterIdentity(k)))||session.phase==='done'&&session.keys.length!==keys.length){var previous=session?{phase:'done',orders:{...session.priorOrders,...session.orders}}:null;session=root.sessions[key]=sorterNewSession(root,key,keys,previous);delete root.undo;}
 else{var oldIds=new Set(session.keys.map(sorterIdentity)),newKeys=keys.filter(k=>!oldIds.has(sorterIdentity(k)));if(newKeys.length&&session.phase==='tiers'){session.keys.push(...newKeys);session.pending.push(...sorterShuffle(newKeys.filter(k=>!sorterTiers.includes(sorterTier(root,k)))));}
 else if(newKeys.length&&session.phase==='merge'&&key.startsWith('rated:')){session.keys.push(...newKeys);for(var k of newKeys){var tier=sorterTier(root,k);if(session.orders[tier]){session.runs[tier]=[session.orders[tier]];delete session.orders[tier];}(session.runs[tier]||(session.runs[tier]=[])).push([k]);}}
 }
 return session;
}
function sorterBuildRuns(root,session){var seeds=[root.manualOrders,session.priorOrders,...Object.values(root.sessions).filter(x=>x!==session&&x.phase==='done').map(x=>x.orders)].filter(Boolean);var byId=new Map(session.keys.map(k=>[sorterIdentity(k),k]));for(var tier of sorterTiers){var target=session.keys.filter(k=>sorterTier(root,k)===tier),used=new Set(),runs=[];for(var seed of seeds){var run=(seed[tier]||[]).map(k=>byId.get(sorterIdentity(k))).filter(k=>k&&sorterTier(root,k)===tier&&!used.has(sorterIdentity(k)));if(run.length){run.forEach(k=>used.add(sorterIdentity(k)));runs.push(run);}}for(var key of sorterShuffle(target))if(!used.has(sorterIdentity(key)))runs.push([key]);session.runs[tier]=runs;}session.priorOrders=null;session.phase='merge';}
function sorterEnsureMerge(session,tier){if(session.orders[tier])return false;var runs=session.runs[tier]||[];if(session.merges[tier])return true;if(runs.length<2){session.orders[tier]=runs[0]||[];delete session.runs[tier];return false;}runs.sort((a,b)=>a.length-b.length);session.merges[tier]={left:runs.shift(),right:runs.shift(),i:0,j:0,out:[]};return true;}
function sorterFinish(root,session){session.phase='done';session.tier=null;session.completedAt=Date.now();session.runs={};session.merges={};var selected=new Set(session.keys.map(sorterIdentity)),other=(root.ranked||[]).filter(k=>!selected.has(sorterIdentity(k))),ranked=[];for(var tier of sorterTiers){ranked.push(...(session.orders[tier]||[]));ranked.push(...other.filter(k=>sorterTier(root,k)===tier));}ranked.push(...other.filter(k=>!sorterTiers.includes(sorterTier(root,k))));root.ranked=sorterUnique(ranked);}
function sorterPublishOrders(root,session,completed){var replaced=new Set(completed.flatMap(t=>(session.orders[t]||[]).map(sorterIdentity))),other=(root.ranked||[]).filter(k=>!replaced.has(sorterIdentity(k))),ranked=[];for(var tier of sorterTiers){if(completed.includes(tier))ranked.push(...(session.orders[tier]||[]));ranked.push(...other.filter(k=>sorterTier(root,k)===tier));}ranked.push(...other.filter(k=>!sorterTiers.includes(sorterTier(root,k))));root.ranked=sorterUnique(ranked);}
function sorterAdvance(root,session,rotate=false){session.pending=session.pending.filter(k=>!sorterTiers.includes(sorterTier(root,k)));session.phase=session.pending.length?'tiers':'done';session.tier=null;session.runs={};session.merges={};}
function sorterAssignTier(root,session,tier){if(session.phase!=='tiers'||!sorterTiers.includes(tier)||!session.pending.length)return false;var key=session.pending[0];if(typeof sorterCatalog!=='undefined'&&sorterCatalog.size&&!favoriteTierAllowed(key,tier,root.tierAssignments))return false;session.pending.shift();root.tierAssignments[sorterIdentity(key)]=tier;sorterAdvance(root,session);return true;}
function sorterMergeChoice(root,session,index){if(session.phase!=='merge'||![0,1,2].includes(index))return false;var tier=session.tier,m=session.merges[tier];if(!m)return false;if(index===0||index===2)m.out.push(m.left[m.i++]);if(index===1||index===2)m.out.push(m.right[m.j++]);session.comparisons++;if(m.i===m.left.length||m.j===m.right.length){m.out.push(...m.left.slice(m.i),...m.right.slice(m.j));session.runs[tier].push(m.out);delete session.merges[tier];}sorterAdvance(root,session);return true;}
function sorterSnapshot(session,assignmentKey){return {kind:session.kind,session:JSON.parse(JSON.stringify(session)),ranked:sorterState.ranked.slice(),assignmentKey:assignmentKey||null,oldTier:assignmentKey?sorterState.tierAssignments[assignmentKey]||null:null};}
function sorterRestore(snapshot){sorterState.sessions[snapshot.kind]=snapshot.session;sorterState.ranked=snapshot.ranked;if(snapshot.assignmentKey){if(snapshot.oldTier)sorterState.tierAssignments[snapshot.assignmentKey]=snapshot.oldTier;else delete sorterState.tierAssignments[snapshot.assignmentKey];}}
function sorterVersionType(label){label=String(label||'');if(/archive|アーカイブ/i.test(label))return 'archive';if(/instrumental|インスト|^inst$/i.test(label))return 'instrumental';if(/virtual|バーチャル|^vs$/i.test(label))return 'virtual';if(/sekai|セカイ/i.test(label))return 'sekai';if(/another|アナザー|cover/i.test(label))return 'another';if(/original|オリジナル/i.test(label))return 'original';return '';}
function sorterDefault(){return localStorage.getItem('xx.sorter.defaultVersion')==='virtual'?'virtual':'sekai';}
$('sorterDefaultVersion').value=sorterDefault();
$('sorterDefaultVersion').onchange=function(){localStorage.setItem('xx.sorter.defaultVersion',this.value);schedulePersonalSettingsSync();renderFavoriteOverview();};
function sorterPreferenceKey(key){return 'xx.sorter.version.'+(personalAccount?.handle||'local')+'.'+sorterIdentity(key);}
function sorterTracks(song,detail){
 var ids=(String(detail.musicVocalIds||'').match(/[0-9]+/g)||[]),tracks=[],blocked=/full(?:[ _-]*(?:length|size|ver(?:sion)?|song))?|menu|karaoke|off[ _-]?vocal|フル|メニュー|カラオケ/i;
 var names={sekai:'SEKAI',virtual:'Virtual Singer',another:'Another Vocal',original:'Original',instrumental:'Instrumental',archive:'VBS Archive'};
 var base='/api/songs?kind=official&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&audioPreview=1';
 for(var i=1;i<=ids.length;i++){
  var p='v'+i,q='v'+String(i).padStart(2,'0'),typed=detail[p+'musicVocalType']||detail[q+'musicVocalType']||detail[p+'version']||detail[q+'version'],type=sorterVersionType(typed);
  if(!type||type==='archive'||blocked.test(typed))continue;
  var singers=detail[p+'singers']||detail[q+'singers']||'',extra=detail[p+'label']||detail[q+'label']||singers,direct=detail[p+'url']||detail[q+'url'];
  if(blocked.test(extra))continue;
  if(!/^https:\\/\\//i.test(direct||'')||blocked.test(direct))direct='';
  tracks.push({id:'vocal:'+ids[i-1],type,singers,label:names[type]+(extra?' · '+extra:''),src:base+'&vocalId='+encodeURIComponent(ids[i-1]),fallback:direct});
 }
 // Archive recordings are an explicit exception. Untyped full/album/menu tracks are never offered.
 Object.keys(detail).filter(k=>/^v[0-9]+url$/i.test(k)).forEach(k=>{var p=k.slice(0,-3),src=detail[k],label=[detail[p+'musicVocalType'],detail[p+'version'],detail[p+'label']].filter(Boolean).join(' · ');if(!/^https:\\/\\//i.test(src)||blocked.test(label+' '+src)||sorterVersionType(label)!=='archive')return;tracks.push({id:'archive:'+src,type:'archive',singers:detail[p+'singers']||'',label:label||names.archive,src});});
 if(!tracks.some(t=>t.type!=='archive')){
  // Compatibility with older catalog snapshots: only a clearly labelled game-length vocal, or the game-level preview itself.
  Object.keys(detail).filter(k=>/^v[0-9]+url$/i.test(k)).forEach(k=>{var p=k.slice(0,-3),src=detail[k],label=[detail[p+'musicVocalType'],detail[p+'version'],detail[p+'label']].filter(Boolean).join(' · '),type=sorterVersionType(label);if(!['sekai','virtual','another','original','instrumental'].includes(type)||!/^https:\\/\\//i.test(src)||blocked.test(label+' '+src))return;tracks.push({id:'url:'+src,type,singers:detail[p+'singers']||'',label,src});});
 }
 if(!tracks.some(t=>t.type!=='archive')&&['ms','ex','ap','hr','nm','ez'].some(d=>detail[d+'LevelLinkSbuga']))tracks.unshift({id:'game',type:'game',singers:detail.singers||detail.vocalists||'',label:'Game version',src:base});
 if(!tracks.some(t=>t.type!=='archive')&&(detail.audioPreLink||song.audioPreLink))tracks.unshift({id:'preview',type:'game',label:'Game version',src:detail.audioPreLink||song.audioPreLink});for(const track of tracks)if(track.id==='game'&&!track.fallback)track.fallback=detail.audioPreLink||song.audioPreLink;return tracks.filter((t,i,all)=>all.findIndex(x=>x.id===t.id||x.src===t.src)===i);
}
async function sorterGetTracks(item){if(item.versionTracks)return item.versionTracks;if(!item.tracksPromise)item.tracksPromise=(async()=>{var song=item.song;if(song.hololive){
  const detail=(song.audioLink&&song.chorusStart!=null&&song.chorusEnd!=null)?song:await api('/api/songs?kind=hololive&row='+song.row+'&id='+encodeURIComponent(song.id));
  item.audioDetail=detail;
  const timing=window.xxChorus(detail);
  const base='/api/songs?kind=hololive&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id);return [{id:'hololive',src:base+'&audioFull=1',label:'',type:'hololive',...timing,fallback:detail.audioLink}];
 }if(item.kind==='custom'){var direct=song.audioPreLink||song.audioLink||song.v00url;if(direct)return [{id:'custom',src:'/api/songs?kind=custom&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&audioPreview=1&clip=2',label:'',type:'custom',fallback:direct}];}var detail=await api('/api/songs?kind='+item.kind+'&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+(item.kind==='official'?'&sorterVocals=1':''));item.audioDetail=detail;if(item.kind==='official')return sorterTracks(song,detail);var src=detail.audioPreLink||detail.audioLink||detail.v00url;var base='/api/songs?kind=custom&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&audioPreview=1&clip=2';return [{id:'custom',src:base,label:'',type:'custom',fallback:src}];})();try{const tracks=await item.tracksPromise;if(tracks.length)item.versionTracks=tracks;return tracks;}finally{item.tracksPromise=null;}}
function favoriteAudioUrl(value){try{var u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return '';}}
function favoriteFullSources(item,track){
 var detail=item.audioDetail||{},song=item.song,sources=[];
 var add=src=>{if(src&&!sources.includes(src))sources.push(src);};
 if(item.kind==='custom'){add(favoriteAudioUrl(detail.audioLink));add(favoriteAudioUrl(detail.v00url));var d=['ms','ex','ap','hr','nm','ez'].find(d=>Number(song[d+'PlayLevel'])>0);if(d)add('/api/songs?kind=custom&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id)+'&chart='+d+'&watch=bgm');return sources;}
 if(track?.id?.startsWith('vocal:')||track?.id==='game'){add(track.src.replace('audioPreview=1','audioFull=1'));}
 if(track?.type==='hololive'||track?.type==='archive'||track?.id?.startsWith('url:'))add(track.src);
 return sources;
}
async function favoritePlay(key,full,resume=0){
 key=sorterCanonicalKey(key);if(full){if(musicPlayer.key===key){musicToggle();return;}musicStart([key]);return;}
 if(musicPlayer.key&&sorterIdentity(musicPlayer.key)===sorterIdentity(key)&&(!musicPlayer.paused||musicPlayer.loading))return;var same=favoritePlayingKey===key&&favoritePlayingMode==='preview';sorterStop();if(same)return;var version=sorterAudioVersion,item=sorterCatalog.get(key);if(!item)return;musicPauseForPreview();window.xxStopSongMedia?.();
 try{
  var tracks=await sorterGetTracks(item);if(version!==sorterAudioVersion)return;
  var track=tracks[sorterTrackIndex(key,tracks)],detail=item.audioDetail||item.song;
  const clip=detail.audioPreLink||item.song.audioPreLink;
  const marked=track?.type==='hololive';
  const direct=track?.type==='archive'||track?.id?.startsWith('url:');
  const sources=[...new Set((marked?[track.src,track.fallback]:direct?[clip||track.src]:[track?.src,clip]).filter(Boolean))];
  if(!sources.length)throw Error('Preview unavailable');
  var error;
  for(const src of sources){
   if(version!==sorterAudioVersion)return;
   const audio=new Audio(src);
   sorterAudio=audio;
   try{
    const start=Number(resume||track.start||0),end=Number(track.end||30);
    if(start>0){
     audio.preload='auto';
     if(audio.readyState<1)await favoriteMediaReady(audio,'loadedmetadata');
     if(version!==sorterAudioVersion)return;
     audio.currentTime=start;
     if(audio.seeking)await favoriteMediaReady(audio,'seeked');
     if(version!==sorterAudioVersion)return;
     if(Math.abs(audio.currentTime-start)>.5)throw Error('Preview unavailable');
    }
    window.xxPreviewFadeAtEnd(audio,end);
    await audio.play();
    if(version!==sorterAudioVersion){audio.pause();return;}
    for(const event of ['pause','ended','error'])audio.addEventListener(event,()=>{if(version===sorterAudioVersion&&sorterAudio===audio)sorterStop();},{once:true});
    favoritePlaybackState(key,'preview');
    favoriteAudioTimer=setTimeout(()=>{if(version===sorterAudioVersion)sorterStop(true);},Math.max(0,Math.min(30,end-start))*1000);
    return;
   }catch(e){audio.pause();error=e;if(e.name==='NotAllowedError')break;}
  }
  throw error||Error('Preview unavailable');
 }catch(e){if(version===sorterAudioVersion){sorterStop();setStatus($('favoriteOverviewStatus'),e.message||'Audio unavailable','error');}}
}
function favoriteMediaReady(audio,event){
 return new Promise((resolve,reject)=>{
  const finish=ok=>{
   clearTimeout(timer);
   audio.removeEventListener(event,ready);
   audio.removeEventListener('error',fail);
   if(ok)resolve();else reject(Error('Preview unavailable'));
  };
  const ready=()=>finish(true),fail=()=>finish(false),timer=setTimeout(fail,12000);
  audio.addEventListener(event,ready);
  audio.addEventListener('error',fail);
 });
}
${favoritePlayerScript}
function sorterTrackIndex(key,tracks){var preferred=localStorage.getItem(sorterPreferenceKey(key)),idx=tracks.findIndex(t=>t.id===preferred||t.label===preferred);if(idx<0)idx=tracks.findIndex(t=>t.type===sorterDefault());if(idx<0)idx=tracks.findIndex(t=>t.type==='sekai');if(idx<0)idx=tracks.findIndex(t=>t.type!=='archive');return Math.max(0,idx);}
function sorterUpdateBadge(key,track){var badge=Array.from(document.querySelectorAll('[data-sorter-version]')).find(el=>el.dataset.sorterVersion===key);if(badge)badge.textContent=track?.label||'';}
async function sorterPlay(key,step=0,gameMode=false){if(document.hidden)return;var item=sorterCatalog.get(key);if(!item)return;var resume=step?sorterAudio?.currentTime||0:0,version=sorterAudioVersion,tracks;if(step){try{tracks=await sorterGetTracks(item);}catch{return;}if(version!==sorterAudioVersion||tracks.length<2)return;}if(step&&sorterAudio)resume=sorterAudio.currentTime||resume;sorterStop(gameMode);if(gameMode){for(const audio of [...xxFadingPreviews]){window.xxCancelPreviewFade?.(audio);audio.loop=false;audio.pause();}}version=sorterAudioVersion;try{tracks=tracks||item.versionTracks||await sorterGetTracks(item);if(version!==sorterAudioVersion)return;if(!tracks.length)throw Error('No game preview available');if(typeof musicPauseForPreview==='function')musicPauseForPreview();window.xxStopSongMedia?.();var idx=sorterTrackIndex(key,tracks);idx=(idx+step+tracks.length)%tracks.length;var track=tracks[idx];if(step){localStorage.setItem(sorterPreferenceKey(key),track.id);localStorage.setItem(sorterPreferenceKey(key)+'.cacheLabel',track.label||'');if(!gameMode&&typeof renderFavoriteVocalistFilters==='function')renderFavoriteVocalistFilters();if(!gameMode&&typeof favoriteVocalistSelection!=='undefined'&&favoriteVocalistSelection.size&&!favoriteMatchesVocalists(key)){startSorter(false);return;}}sorterUpdateBadge(key,tracks.length>1?track:null);async function resumePreview(audio){if(!resume)return;if(audio.readyState<1)await new Promise((resolve,reject)=>{audio.addEventListener('loadedmetadata',resolve,{once:true});audio.addEventListener('error',()=>reject(Error('Preview unavailable')),{once:true});});if(version!==sorterAudioVersion)return;audio.currentTime=Number.isFinite(audio.duration)?Math.min(resume,Math.max(0,audio.duration-.05)):resume;}function configureHololivePreview(audio){const seek=()=>{audio.currentTime=track.start;};if(audio.readyState>=1)seek();else audio.addEventListener('loadedmetadata',seek,{once:true});if(gameMode)audio.addEventListener('timeupdate',()=>{if(audio.currentTime>=track.end&&!audio.paused)audio.currentTime=track.start;});else window.xxPreviewFadeAtEnd(audio,track.end);}var audio=takeGamePreview(key,track.src);if((item.kind==='official'||item.kind==='custom')&&track.type!=='hololive'&&!gameMode)window.xxPreviewFadeAtEnd(audio);if(gameMode)audio._xxListPreview=true;
 if(track.type==='hololive'){
  configureHololivePreview(audio);
 }
 sorterAudio=audio;try{if(resume)await resumePreview(audio);if(version!==sorterAudioVersion)return;await audio.play();}catch(e){if(version!==sorterAudioVersion||e.name==='NotAllowedError'||!track.fallback)throw e;audio.pause();audio=new Audio(track.fallback);if(track.type==='hololive')configureHololivePreview(audio);if(gameMode)audio._xxListPreview=true;if((item.kind==='official'||item.kind==='custom')&&track.type!=='hololive'&&!gameMode)window.xxPreviewFadeAtEnd(audio);sorterAudio=audio;await resumePreview(audio);if(version!==sorterAudioVersion)return;await audio.play();}if(version!==sorterAudioVersion){audio.loop=false;audio.pause();return;}sorterHeard.add(key);favoritePlaybackState(key,'preview');for(var event of ['pause','ended','error'])audio.addEventListener(event,()=>{if(version===sorterAudioVersion&&sorterAudio===audio)sorterStop();},{once:true});return audio;}catch(e){if(version===sorterAudioVersion){sorterStop();if(e.name!=='NotAllowedError')setStatus($('personalStatus'),e.message,'error');}}}
function sorterCard(key,index,compare){var item=sorterCatalog.get(key),song=item&&item.song||{},card=make('div','');card.style.minWidth='0';var jacket=make('button','sorter-preview-jacket xx-preview-cover');jacket.type='button';jacket.dataset.favoriteKey=key;jacket.setAttribute('aria-pressed',String(favoritePlayingKey===key&&favoritePlayingMode==='preview'));if(favoritePlayingKey===key&&favoritePlayingMode==='preview')jacket.dataset.playing='preview';jacket.style.cssText='display:block;width:100%;padding:0;border:0;background:transparent;cursor:pointer;aspect-ratio:1';jacket.setAttribute('aria-label','Play preview '+(song.displayTitle||''));{var img=sorterCoverPool.get(key)||make('img');if(!sorterCoverPool.has(key))window.xxSongCover.set(img,song,item?.kind||'official',UNKNOWN_JACKET);sorterCoverPool.delete(key);img.fetchPriority='high';img.alt=window.xxSongTitles.pick(song)||'';img.style.cssText='display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px';jacket.appendChild(img);}var swipeX=null,swipeY=null,pressedAt=0,swiped=false;jacket.style.touchAction='pan-y';jacket.onpointerdown=e=>{if(e.button!==0)return;swipeX=e.clientX;swipeY=e.clientY;pressedAt=Date.now();swiped=false;jacket.setPointerCapture(e.pointerId);};jacket.onpointercancel=()=>{swipeX=null;swiped=true;};jacket.oncontextmenu=e=>e.preventDefault();jacket.onpointerup=e=>{if(swipeX!==null){if(Math.abs(e.clientX-swipeX)>35){swiped=true;sorterPlay(key,e.clientX>swipeX?1:-1);}else if(Math.hypot(e.clientX-swipeX,e.clientY-swipeY)<=12&&Date.now()-pressedAt>=500){swiped=true;sorterStop(true);favoritePlay(key,true);}}swipeX=null;};jacket.onclick=()=>{if(!swiped)sorterPlay(key);swiped=false;};card.appendChild(jacket);var versionLabel=make('div','','');versionLabel.dataset.sorterVersion=key;versionLabel.textContent='';if(item)sorterGetTracks(item).then(tracks=>{if(versionLabel.isConnected)sorterUpdateBadge(key,tracks.length>1?tracks[sorterTrackIndex(key,tracks)]:null);}).catch(()=>{});versionLabel.style.cssText='font-size:10px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-height:14px';card.appendChild(versionLabel);if(compare){var choose=make('button','button small sorter-choose',window.xxSongTitles.pick(song)||'Choose song');choose.title=window.xxSongTitles.pick(song)||'';choose.onclick=()=>sorterChoose(index);card.appendChild(choose);}else{card.append(make('strong','sorter-song-title',window.xxSongTitles.pick(song)||''));}return card;}
const sorterCoverPool=new Map();function sorterWarm(keys){gamePreviewWanted=new Set(keys.filter(Boolean));for(const [key,entry] of gamePreviewPool)if(!gamePreviewWanted.has(key)){entry.audio.removeAttribute('src');entry.audio.load();gamePreviewPool.delete(key);}for(const key of sorterCoverPool.keys())if(!gamePreviewWanted.has(key))sorterCoverPool.delete(key);for(const key of gamePreviewWanted){const item=sorterCatalog.get(key);if(!item)continue;if(!sorterCoverPool.has(key)){const img=new Image();window.xxSongCover.set(img,item.song,item.kind,UNKNOWN_JACKET);sorterCoverPool.set(key,img);}sorterGetTracks(item).then(tracks=>{if(!gamePreviewWanted.has(key)||gamePreviewPool.has(key))return;const track=tracks[sorterTrackIndex(key,tracks)];if(!track)return;const audio=new Audio();audio.preload='auto';audio.src=track.src;gamePreviewPool.set(key,{audio,src:track.src});audio.load();}).catch(()=>{});}}
function sorterRender(){if($('songSorter').classList.contains('hidden'))return;var root=$('sorterPair'),buttons=$('sorterTierButtons');root.replaceChildren();buttons.replaceChildren();var s=sorterSession();if(!s)return;var rated=s.keys.filter(k=>sorterTiers.includes(sorterTier(sorterState,k))).length,assigning=s.phase==='tiers',comparing=s.phase==='merge';root.classList.toggle('sorter-single',assigning);buttons.classList.toggle('hidden',!assigning);$('sorterSkip').classList.toggle('hidden',s.phase==='done');$('sorterUndo').disabled=!sorterState.undo||sorterState.undo.kind!==s.kind;$('sorterRankRated').classList.add('hidden');$('sorterRateMore').classList.add('hidden');
 if(assigning){$('sorterProgress').textContent='Assign tiers · '+rated+'/'+s.keys.length;var key=s.pending[0];if(!key)return;root.append(sorterCard(key,0,false));sorterTiers.forEach(tier=>{var b=make('button','sorter-tier-badge',tier);b.type='button';b.dataset.tier=tier;b.setAttribute('aria-label','Assign '+tier+' tier');b.disabled=!favoriteTierAllowed(key,tier,sorterState.tierAssignments);if(b.disabled)b.title='Tier quota reached';b.onclick=()=>sorterChooseTier(tier);buttons.append(b);});if(!sorterHeard.has(key))sorterPlay(key);sorterWarm(s.pending.slice(1,3));return;}
 if(s.phase==='done'){sorterStop();$('sorterProgress').textContent=rated+' / '+s.keys.length+' rated';root.classList.add('sorter-single');root.append(make('p','','Rating complete. Use Manage to rank songs.'));return;}
 var m=s.merges[s.tier];if(!m)return;var pair=[m.left[m.i],m.right[m.j]];var remaining=sorterTiers.filter(t=>!s.orders[t]).length;$('sorterProgress').textContent='Tier '+s.tier+' · '+s.comparisons+' comparisons · '+remaining+' tiers remaining';pair.forEach((key,index)=>root.append(sorterCard(key,index,true)));var next=pair.find(k=>!sorterHeard.has(k))||pair[0];if(next)sorterPlay(next);}
async function sorterAction(apply,assignmentKey){if(sorterBusy)return;var session=sorterSession();if(!session)return;sorterBusy=true;setFavoriteCategoryDisabled(true);sorterStop();var before=sorterSnapshot(session,assignmentKey),previousUndo=sorterState.undo;try{if(!apply(session))return;if(before.session.phase!==session.phase)sorterHeard.clear();sorterState.undo=before;await sorterSave();}catch(e){sorterRestore(before);sorterState.undo=previousUndo;setStatus($('personalStatus'),e.message,'error');}finally{sorterBusy=false;setFavoriteCategoryDisabled(false);sorterRender();}}
function sorterChooseTier(tier){var key=sorterSession()?.pending?.[0];if(key&&favoriteTierAllowed(key,tier,sorterState.tierAssignments))sorterAction(session=>sorterAssignTier(sorterState,session,tier),sorterIdentity(key));}
function sorterChoose(index){sorterAction(session=>sorterMergeChoice(sorterState,session,index));}
function openSorter(ratedOnly=false){sorterStop();$('songSorter').classList.remove('hidden');renderFavoriteOverview();startSorter(ratedOnly);}
$('songSorterOpen').onclick=()=>openSorter(false);$('favoriteRankRated').onclick=()=>openSorter(true);$('sorterRankRated').onclick=()=>startSorter(true);$('sorterRateMore').onclick=()=>startSorter(false);$('sorterKind').onchange=()=>{syncFavoriteKindSwitch();saveFavoriteCategory();renderPersonalAccount();if(!$('songSorter').classList.contains('hidden'))startSorter(Boolean(sorterState?.kind?.startsWith('rated:')));};
for(var button of $('favoriteKindSwitch').children)button.onclick=function(){var select=$('sorterKind');if(select.disabled||select.value===this.dataset.kind)return;select.value=this.dataset.kind;select.onchange();};
$('sorterClose').onclick=function(){sorterStop();$('songSorter').classList.add('hidden');renderFavoriteOverview();};
async function startSorter(ratedOnly=false){if(sorterBusy||!personalAccount)return;sorterBusy=true;sorterStop();setFavoriteCategoryDisabled(true);try{await favoriteQueue;var kind=$('sorterKind').value;saveFavoriteCategory();sorterHeard.clear();var allCatalogKeys=await sorterLoad('all');var catalogKeys=allCatalogKeys.filter(k=>favoriteCategoryMatches(k,kind));favoriteCatalogKeys=sorterUnique([...favoriteCatalogKeys.filter(k=>!favoriteCategoryMatches(k,kind)),...catalogKeys.filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song))]);favoriteCatalogReady=true;var saved=await api('/api/user/sorter')||(personalAccount.settings&&personalAccount.settings.songSorter);sorterState=saved?.tierVersion===1?saved:{tierVersion:1,kind,ranked:sorterUnique(saved?.ranked||personalAccount.favorites||[]),pending:[],tierAssignments:{},sessions:{}};sorterNormalizeState(sorterState);sorterState.kind=kind;
 var keys=sorterUnique(catalogKeys.filter(k=>favoriteHasChart(sorterCatalog.get(k)?.song)));if(ratedOnly&&!keys.some(k=>sorterTiers.includes(sorterTier(sorterState,k))))ratedOnly=false;var unit=$('favoriteUnit').value;if(unit)keys=keys.filter(k=>favoriteUnitsFor(sorterCatalog.get(k)?.song).includes(unit));keys=keys.filter(favoriteMatchesVocalists);var session=sorterState.sessions[kind]=sorterNewSession(sorterState,kind,keys,null);delete sorterState.undo;
 // Keep persisted titles usable even if a catalog entry was renamed.
 var lookup=new Map(Array.from(sorterCatalog.keys()).map(k=>[sorterIdentity(k),k]));sorterSession().keys.forEach(k=>{if(!sorterCatalog.has(k)&&lookup.has(sorterIdentity(k)))sorterCatalog.set(k,sorterCatalog.get(lookup.get(sorterIdentity(k))));});sorterAdvance(sorterState,sorterSession());await sorterSave();sorterRender();}catch(e){setStatus($('personalStatus'),e.message,'error');}finally{sorterBusy=false;setFavoriteCategoryDisabled(false);}};

$('sorterSkip').onclick=function(){var s=sorterSession();if(!s)return;if(s.phase==='tiers'&&s.pending.length>1){sorterAction(session=>{session.pending.push(session.pending.shift());return true;});return;}if(s.phase==='merge'&&sorterTiers.filter(t=>!s.orders[t]).length>1){sorterAction(session=>{sorterAdvance(sorterState,session,true);return true;});return;}sorterStop();$('songSorter').classList.add('hidden');renderFavoriteOverview();};
$('sorterUndo').onclick=async function(){if(sorterBusy||!sorterState||!sorterState.undo||sorterState.undo.kind!==sorterState.kind)return;sorterBusy=true;setFavoriteCategoryDisabled(true);sorterStop();var undo=sorterState.undo,backup=sorterSnapshot(sorterSession(),undo.assignmentKey);try{sorterRestore(undo);sorterHeard.clear();delete sorterState.undo;await sorterSave();}catch(e){sorterRestore(backup);sorterState.undo=undo;setStatus($('personalStatus'),e.message,'error');}finally{sorterBusy=false;setFavoriteCategoryDisabled(false);sorterRender();}};



$('personalLogin').onclick=()=>location.assign('/auth/discord/login');
function profileEditMode(active){$('resultArtPanel').classList.toggle('hidden',!active);$('personalEditPanel').classList.toggle('hidden',!active);$('personalName').classList.toggle('hidden',active);$('personalEditOpen').textContent=active?'Save':'Edit profile';$('personalEditOpen').closest('.home-profile').classList.toggle('profile-editing',active);if(active){$('personalNameInput').value=personalAccount.displayName;$('personalNameInput').focus();}}$('personalEditOpen').onclick=function(){if(this.closest('.home-profile').classList.contains('profile-editing'))$('personalNameForm').requestSubmit();else profileEditMode(true);};$('personalNameInput').onkeydown=e=>{if(e.key==='Escape')profileEditMode(false);};
$('personalNameForm').onsubmit=function(e){e.preventDefault();patchPersonalAccount({displayName:$('personalNameInput').value}).then(a=>{setPlayer(a.handle,a.displayName,state.playerData);profileEditMode(false);setStatus($('personalStatus'),'Saved.','success');}).catch(e=>setStatus($('personalStatus'),e.message,'error'));};
function syncPersonalTheme(){schedulePersonalSettingsSync();}
$('themeSelect').addEventListener('change',syncPersonalTheme);
$('colorSelect').addEventListener('change',syncPersonalTheme);
async function loadPersonalHome(){var handle=state.handle,root=$('personalHomeDetails');root.textContent='';if(!handle)return;var rank=make('section','panel ranked-home-card championship-season-card'),champ=make('section','panel');rank.appendChild(make('h3','','Ranked Match'));champ.appendChild(make('h3','','Championship'));[[rank,'ranked'],[champ,'championship']].forEach(([card,page])=>{card.style.cursor='pointer';card.tabIndex=0;card.setAttribute('role','link');card.onclick=()=>setPage(page);card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setPage(page);}};});root.append(rank,champ);try{var seasons=await api('/api/ranked/seasons'),season=(seasons.seasons||[])[0];if(handle!==state.handle)return;if(season){rank.classList.add('championship-season-'+championshipSeasonKey(season.label||season.id,season.theme));var page=1,found=null;do{var data=await api('/api/ranked?season='+encodeURIComponent(season.id)+'&page='+page);found=(data.players||[]).find(p=>String(p.handle)===String(handle));if(found||page>=Number(data.pageCount||1))break;page++;}while(true);if(handle===state.handle){if(found){var n=Number(found.rank),suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');rank.append(make('p','home-edition-phase ranked-home-value',n+suffix),(()=>{var p=make('p','ranked-home-index');p.append(make('strong','ranked-index-number',intText(found.index)),document.createTextNode(' !NDEX'));return p;})());}else rank.appendChild(make('p','','No ranked placement'));}}else rank.appendChild(make('p','','No ranked season'));}catch{rank.appendChild(make('p','','Ranked data unavailable'));}try{var data=await scorePageRequest('/api/championship');if(handle!==state.handle)return;var phases=[];(data.editions||[]).forEach(function(e){var p=(e.participants||[]).find(x=>String(x.handle)===String(handle));[['spotlight','Spotlight'],['qualification','Qualifications'],['groupPhase','Group Phase'],['finals','Finals']].forEach(function(pair){var period=(e.periods||{})[pair[0]];if(period&&Date.parse(period.endsAt)>Date.now())phases.push({edition:e,label:pair[1],period:period,participant:p});});});phases.sort((a,b)=>Number(Date.parse(b.period.startsAt)<=Date.now())-Number(Date.parse(a.period.startsAt)<=Date.now())||Date.parse(a.period.startsAt)-Date.parse(b.period.startsAt));var next=phases[0];if(next){champ.classList.add('championship-season-card','championship-season-'+championshipSeasonKey(next.edition.name,next.edition.theme));var title=make('p','home-edition-phase');title.append(make('strong','home-edition-name',next.edition.name),make('span','home-edition-label',next.label));champ.appendChild(title);champ.appendChild(make('p','',Date.parse(next.period.startsAt)<=Date.now()?'In progress':(d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+' '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}))(new Date(next.period.startsAt))));}else champ.appendChild(make('p','','No upcoming phase'));}catch{champ.appendChild(make('p','','Championship data unavailable'));}}
var personalScoreCatalog=[],personalScoreRecords=[],personalScoreChart=null,personalScoreVersion=0,personalScoreLoadVersion=0;
var personalScoreAutoCombo=true,personalImportRankedAvailable=false,personalImportRankedViewer='',personalImportJob=null,personalScoreCatalogKind='';
var personalScoreModes={ez:'EASY',nm:'NORMAL',hr:'HARD',ex:'EXPERT',ms:'MASTER',ap:'APPEND'};
var personalScoresExpanded=false,personalScoresReady=false,personalScoresHandle='',personalScoreOpenCards=new Set(),personalScoresRequest=0;
function personalScoreSyncInputs(n,inputs,changed,autoCombo){
 var keys=['perfect','great','good','bad','miss'],all=[...keys,'combo'],val=k=>inputs[k].value===''?NaN:Number(inputs[k].value),inRange=v=>Number.isSafeInteger(v)&&v>=0&&v<=n,breaks=()=>val('good')+val('bad')+val('miss');
 if(changed==='perfect'&&inRange(val('perfect'))&&['good','bad','miss'].every(k=>inRange(val(k))))inputs.great.value=String(n-val('perfect')-breaks());
 else if(changed&&changed!=='perfect'&&changed!=='combo'&&keys.slice(1).every(k=>Number.isSafeInteger(val(k))))inputs.perfect.value=String(n-keys.slice(1).reduce((sum,k)=>sum+val(k),0));
 var max=n-breaks();
 if(autoCombo&&['good','bad','miss'].every(k=>inRange(val(k)))&&max>=0)inputs.combo.value=String(max);
 var total=keys.reduce((sum,k)=>sum+val(k),0),invalid=new Set(all.filter(k=>!inRange(val(k))));
 if(Number.isFinite(total)&&total!==n){invalid.add('perfect');if(changed&&keys.includes(changed))invalid.add(changed);}if(val('perfect')<0&&keys.includes(changed))invalid.add(changed);
 if(Number.isFinite(max)&&val('combo')>max)invalid.add('combo');
 for(var k of all){inputs[k].max=String(k==='combo'&&Number.isFinite(max)?Math.max(0,max):n);if(invalid.has(k))inputs[k].setAttribute('aria-invalid','true');else inputs[k].removeAttribute('aria-invalid');}
 return {valid:n>0&&!invalid.size&&total===n,max};
}
function personalScoreLinkKey(value){return String(value||'').trim().toLowerCase().replace(/\\/+$|[?#].*$/g,'').replace(/\\/sonolus\\/levels\\//,'/levels/').replace(/^(https?:\\/\\/sonolus\\.sbuga\\.com\\/levels\\/[^/]+-\\d+)-\\d+(-(easy|normal|hard|expert|master|append))$/,'$1$2');}
function personalScoreCatalogIndex(items){
 var ids=new Map(),links=new Map(),titles=new Map();
 for(var item of items){var s=item.song,kind=item.kind;ids.set(kind+':'+s.id,item);for(var d of Object.keys(personalScoreModes)){if(!Number(s[d+'PlayLevel']))continue;for(var key of ['LevelLink','LevelLinkSbuga']){var link=personalScoreLinkKey(s[d+key]);if(link)links.set(link,item);}
 var title=kind+':'+String(s.displayTitle||'').normalize('NFKC').toLowerCase()+':'+personalScoreModes[d];if(!titles.has(title))titles.set(title,item);else if(titles.get(title)!==item)titles.set(title,null);
 }}return {ids,links,titles};
}
function personalScoreIdentity(s,index){
 var chart=String(s.chart||''),d=Object.keys(personalScoreModes).find(k=>personalScoreModes[k]===String(s.difficulty||'').toUpperCase()),item=null,kind='',id='';
 if(chart.startsWith('custom:')){kind='custom';id=chart.slice(7);}
 else if(/^(?:m[0-9]{4,}|\\d+)$/.test(chart)){kind='official';id=chart;}
 else if(chart.includes('::')){
  var parts=chart.split('::'),link=personalScoreLinkKey(parts[0].replace(/\\/+$|[?#].*$/g,'')+'/levels/'+parts.slice(1).join('::'));item=index.links.get(link);
  if(!item&&/^https?:\\/\\/sonolus\\.(?:sekai\\.best|sbuga\\.com)(?:\\/|$)/i.test(parts[0])){
   // Older records lack catalog IDs. Only use an unambiguous title and difficulty on official servers.
   item=index.titles.get('official:'+String(s.title||'').normalize('NFKC').toLowerCase()+':'+String(s.difficulty||'').toUpperCase());
  }
  if(item){kind=item.kind;id=String(item.song.id);}
 }
 if(!item&&kind&&id)item=index.ids.get(kind+':'+id);
 if(item&&d&&!Number(item.song[d+'PlayLevel'])){item=null;kind='';id='';}
 return {kind,id,d,item,key:(kind&&id?kind+':'+id:chart)+':'+String(s.difficulty||'').toUpperCase()};
}
function personalScoreOrder(records,index){
 var ordered=records.slice().sort((a,b)=>Number(b.pp)-Number(a.pp)||Number(b.playedAt)-Number(a.playedAt)),best=[],other=[],seen=new Set();
 for(var score of ordered){var info=personalScoreIdentity(score,index);if(seen.has(info.key))other.push(score);else{seen.add(info.key);best.push(score);}}
 return {best,other};
}
function personalScoreGrade(s){var grade=String(s.grade||'').toLowerCase();if(['allperfect','ap'].includes(grade))return ['AP','ap'];if(['fullcombo','fc'].includes(grade))return ['FC','fc'];if(grade==='pass'||grade==='p')return ['PASS','pass'];if(grade==='clear')return ['CLEAR','clear'];if(['fail','f','x'].includes(grade))return ['FAIL','fail'];var n=Number(s.noteCount);if(n>0&&Number(s.perfect)===n&&Number(s.combo)===n)return ['AP','ap'];if(n>0&&Number(s.combo)===n&&!Number(s.good)&&!Number(s.bad)&&!Number(s.miss))return ['FC','fc'];return n>0?['CLEAR','clear']:['',''];}
function personalScoreRow(s,position,index,readOnly=false){
 var info=personalScoreIdentity(s,index),song=info.item?.song||{},row=make('details','personal-result-card'),head=make('summary','personal-result-summary'),cardKey=String(s.id||info.key),jacket=make(info.kind&&info.id&&info.d?'a':'span','personal-result-jacket'),img=make('img'),copy=make('div','personal-result-copy'),score=make('div','personal-result-score');
 row.open=personalScoreOpenCards.has(cardKey);row.ontoggle=()=>{if(row.open)personalScoreOpenCards.add(cardKey);else personalScoreOpenCards.delete(cardKey);};
 if(position!=null)head.append(make('span','personal-result-rank','#'+position));else head.classList.add('no-rank');
 if(jacket.tagName==='A'){jacket.href='#songs/'+(info.item?.song?.hololive?'hololive':info.kind)+'/'+encodeURIComponent(info.id)+'?difficulty='+info.d;jacket.setAttribute('aria-label','Open '+(window.xxSongTitles.pick(song)||s.title||'song'));jacket.onclick=e=>{e.stopPropagation();if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(location.hash===jacket.getAttribute('href'))return;history.pushState({},'',jacket.getAttribute('href'));window.dispatchEvent(new PopStateEvent('popstate'));};}
 img.alt='';img.loading='lazy';window.xxSongCover.set(img,{...song,id:info.id,jacketUrl:song.jacketUrl||s.jacketUrl},info.kind,UNKNOWN_JACKET);jacket.append(img);var grade=personalScoreGrade(s);if(grade[0]){var marker=make('span','personal-result-status');marker.dataset.grade=grade[1];marker.dataset.diff=info.d||'';marker.setAttribute('role','img');marker.setAttribute('aria-label',grade[0]);jacket.title=grade[0];jacket.append(marker);}
 var level=song[info.d+'PlayLevel']||s.level,diff=make('span','score-jacket-level',level?String(level)+(/^(true|1|yes)$/i.test(song[info.d+'IsPlus']||'')?'+':''):'');diff.dataset.diff=info.d||'';diff.setAttribute('aria-label',String(s.difficulty||'')+' '+diff.textContent);if(level)jacket.append(diff);var colors={ez:'#a5c4f5',nm:'#b8d9a7',hr:'#facd9d',ex:'#e99999',ms:'#b6a7d5',ap:'#d5a7bb'},inks={ez:'#234a76',nm:'#355c2c',hr:'#8b481b',ex:'#742d35',ms:'#4b356e',ap:'#713e58'};row.style.setProperty('--result-diff',colors[info.d]||'var(--line)');row.style.setProperty('--result-ink',inks[info.d]||'var(--ink)');
 copy.append(make('strong','personal-result-title',window.xxSongTitles.pick(song)||s.title||s.chart));score.append(make('strong','qualification-score-pp',Number(s.pp||0).toFixed(1)+'pp'));if(Number(s.rating)>0){var constant=Number(s.rating);if(String(s.difficulty).toUpperCase()==='APPEND')constant*=Math.pow(1+Math.pow((39-constant)/13,2),1/13.06);score.append(make('span','personal-result-constant',String(s.difficulty).toUpperCase()==='APPEND'?Number(s.rating).toFixed(1)+' ('+constant.toFixed(2)+')':constant.toFixed(1)));}if(s.mirror===true)copy.append(make('span','xx-mirror-tag','MIRROR'));head.append(jacket,copy,score);row.append(head);
 var details=make('div','personal-result-body'),fields=make('div','personal-result-judgements'),inputs={},editing=false,autoCombo=false,manual=!readOnly&&s.source==='manual',status=make('p','status'),n=Number(s.noteCount),dataFields=['perfect','great','good','bad','miss','combo'];
 function syncCounts(changed){if(!editing)return;if(changed==='combo')autoCombo=false;var result=personalScoreSyncInputs(n,inputs,changed,autoCombo);status.textContent=result.valid?'':'Check note totals and combo (0–'+Math.max(0,result.max)+').';save.disabled=!result.valid;return result.valid;}
 for(var key of dataFields){let k=key,field=make('label','personal-result-stat');field.append(make('small','',k.toUpperCase()));if(manual){var input=make('input');input.type='number';input.inputMode='numeric';input.min='0';input.max=String(n);input.step='1';input.value=String(s[k]??0);input.readOnly=true;input.setAttribute('aria-label',k);input.onfocus=()=>{if(!editing)edit.click();};input.oninput=()=>syncCounts(k);inputs[k]=input;field.append(input);}else field.append(make('strong','',String(s[k]??0)));fields.append(field);}
 details.append(fields);
 var meta=make('div','personal-result-meta'),metaText=make('span','personal-result-meta-text',(Number(s.playedAt)>0?(d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+' '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}))(new Date(s.playedAt)):'Date unknown')+' · '+(s.gameplaySource||((String(s.comment||'').startsWith('Photo import | '))?String(s.comment).slice(15):({ranked:'Sonolus Ranked Match',sonolus:'Sonolus',scp:'Sonolus',multiplayer:'XX! Multiplayer'}[s.source]||'')))+' · '+(s.importMethod==='photo'||String(s.comment||'').startsWith('Photo import | ')?'Photo':({ranked:'API',sonolus:'API',scp:'SCP',sheets:'Google Sheets',manual:'Manual',multiplayer:'Live'}[s.source]||s.source||'Unknown')));metaText.title=metaText.textContent;meta.append(metaText);
 var isCustom=info.kind==='custom'||s.kind==='custom'||String(s.chart||'').startsWith('custom:');
 details.append(meta);if(s.comment)details.append(make('div','personal-result-comment',s.comment));var photoPanel=null,mediaTabs=null,photoSelected=false;if(!readOnly&&typeof s.photoUrl==='string'){try{var photoAddress=new URL(s.photoUrl);if(photoAddress.protocol==='https:'&&['photos.google.com','photos.app.goo.gl','drive.google.com'].includes(photoAddress.hostname)){var photoLink=make('a','personal-result-replay','View screenshot');photoLink.href=photoAddress.href;photoLink.target='_blank';photoLink.rel='noopener noreferrer';photoPanel=make('section','sb personal-replay-player');if(photoAddress.hostname==='drive.google.com'){var driveId=photoAddress.pathname.match(/[/]file[/]d[/]([A-Za-z0-9_-]+)/)?.[1]||photoAddress.searchParams.get('id');if(driveId&&/^[A-Za-z0-9_-]+$/.test(driveId)){var photoFrame=make('iframe');photoFrame.title='Score screenshot';photoFrame.loading='lazy';photoFrame.style.cssText='width:100%;aspect-ratio:16/9;border:0;border-radius:8px;display:block';photoFrame.src='https://drive.google.com/file/d/'+encodeURIComponent(driveId)+'/preview';photoPanel.append(photoFrame);}}photoPanel.append(photoLink);details.append(photoPanel);photoSelected=true;}}catch(ignore){}}
 if(manual){
  var actions=make('div','personal-result-actions'),edit=make('button','personal-result-action','Edit'),remove=make('button','personal-result-action personal-result-delete','Delete'),save=make('button','button small primary','Save'),cancel=make('button','button small','Cancel'),form=make('form','personal-result-edit hidden'),date=make('input'),comment=make('textarea'),replayInput=make('input');
  edit.type=remove.type=cancel.type='button';save.type='submit';date.type='datetime-local';date.required=true;date.value=new Date(s.playedAt-new Date(s.playedAt).getTimezoneOffset()*60000).toISOString().slice(0,16);comment.value=s.comment||'';comment.maxLength=1000;replayInput.type='url';replayInput.value=s.replayUrl||'';replayInput.placeholder='https://';form.append(make('label','','Date'),date,make('label','','Comment'),comment);if(isCustom)form.append(make('label','','Replay URL'),replayInput);var buttons=make('div','form-actions');buttons.append(save,cancel);form.append(buttons);
  edit.onclick=()=>{editing=true;autoCombo=Number(s.combo)===n-Number(s.good||0)-Number(s.bad||0)-Number(s.miss||0);row.classList.add('editing');Object.values(inputs).forEach(i=>i.readOnly=false);form.classList.remove('hidden');actions.classList.add('hidden');syncCounts('');};
  cancel.onclick=()=>{editing=false;row.classList.remove('editing');Object.entries(inputs).forEach(([k,i])=>{i.value=String(s[k]??0);i.readOnly=true;i.removeAttribute('aria-invalid');i.max=String(n);});date.value=new Date(s.playedAt-new Date(s.playedAt).getTimezoneOffset()*60000).toISOString().slice(0,16);comment.value=s.comment||'';replayInput.value=s.replayUrl||'';form.classList.add('hidden');actions.classList.remove('hidden');status.textContent='';};
  form.onsubmit=async e=>{e.preventDefault();if(!syncCounts(''))return;save.disabled=true;var body={playedAt:new Date(date.value).toISOString(),comment:comment.value};dataFields.forEach(k=>body[k]=Number(inputs[k].value));if(isCustom)body.replayUrl=replayInput.value;try{var updated=await api('/api/user/scores?id='+encodeURIComponent(s.id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});Object.assign(s,updated);personalScoreOpenCards.add(cardKey);renderPersonalScores();}catch(err){save.disabled=false;status.textContent=err.message;}};
  remove.onclick=async()=>{if(!confirm('Delete this manual score?'))return;remove.disabled=true;try{await api('/api/user/scores?id='+encodeURIComponent(s.id),{method:'DELETE'});personalScoreRecords=personalScoreRecords.filter(x=>x.id!==s.id);personalScoreOpenCards.delete(cardKey);renderPersonalScores();}catch(e){status.textContent=e.message;remove.disabled=false;}};
  actions.append(edit,remove);meta.append(actions);details.append(form,status);
 }
 if((s.replayUrl||s.hasUploadedReplay)&&s.id){var replay=make('section','sb personal-replay-player'),heading=make('div','personal-replay-heading'),link=make('a','personal-result-replay','Open replay'),host=make('div');heading.append(make('h3','','Replay'));try{if(s.replayUrl){var replayUrl=new URL(s.replayUrl);if(replayUrl.protocol==='https:'&&replayUrl.hostname==='untitledcharts.com'){link.href=replayUrl.href;link.target='_blank';link.rel='noopener noreferrer';heading.append(link);}}{replay.append(heading,host);details.append(replay);if(photoPanel){mediaTabs=make('div','personal-result-actions');var photoTab=make('button','button small primary','Photo'),replayTab=make('button','button small','Replay');photoTab.type=replayTab.type='button';mediaTabs.append(photoTab,replayTab);details.insertBefore(mediaTabs,photoPanel);replay.hidden=true;replay.style.display='none';photoTab.onclick=()=>selectMedia(true);replayTab.onclick=()=>selectMedia(false);function selectMedia(photo){photoSelected=photo;photoPanel.hidden=!photo;photoPanel.style.display=photo?'':'none';replay.hidden=photo;replay.style.display=photo?'none':'';photoTab.classList.toggle('primary',photo);replayTab.classList.toggle('primary',!photo);syncReplay();}}var disposeReplay=null,syncReplay=()=>{if(row.open&&row.isConnected&&!photoSelected){if(!disposeReplay&&window.xxMountPersonalReplay)disposeReplay=window.xxMountPersonalReplay(host,s.id,s.publicHandle||state.handle,false,{
 noteSpeed:s.noteSpeed,mirror:s.mirror,
 onMirror:()=>{if(!copy.querySelector('.xx-mirror-tag'))copy.append(make('span','xx-mirror-tag','MIRROR'));},
 onMismatch:async()=>{
  const owner=String(s.publicHandle||state.handle||'');
  if(!owner||owner!==String(state.handle))return false;
  const result=await api('/api/user/scores?checkReplay=1&owner='+encodeURIComponent(owner)+'&id='+encodeURIComponent(s.id),{method:'POST'});
  if(!result.removed)return false;
  try{localStorage.removeItem('xx.b39.preview.'+owner);localStorage.removeItem('xx.scores.cache.v1.'+owner)}catch{}
  row.remove();
  if(String(state.handle)===owner){
   personalScoresRequest++;personalScoreRecords=personalScoreRecords.filter(x=>x.id!==s.id);
   personalScoreOpenCards.delete(cardKey);renderPersonalScores();
   window.xxMediaNotice?.('Invalid replay and score removed');
  }
  return true;
 }
});}else if(disposeReplay){disposeReplay();disposeReplay=null;}};row.addEventListener('toggle',syncReplay);if(row.open)queueMicrotask(syncReplay);}}catch{}}
 row.append(details);return row;
}
${progressScript}
window.xxDataProgress=function(root,kind){
 if(!state.handle||!personalAccount){root.textContent='Sign in to track completion.';return}
 if(!favoriteCatalogReady||!personalScoresReady||personalScoresHandle!==String(state.handle)){root.textContent='Loading progress…';return}
 showChartProgress(root,personalScoreRecords,personalScoreCatalogIndex(sorterCatalog.values()),false,kind)
}
function renderPersonalScores(){
 var root=$('personalScoreList'),expand=$('personalScoreExpand'),index=personalScoreCatalogIndex(sorterCatalog.values()),ordered=personalScoreOrder(personalScoreRecords,index),b39=ordered.best.slice(0,39),remaining=ordered.best.slice(39);root.replaceChildren();
 if(favoriteCatalogReady)showChartProgress($('profileProgress'),personalScoreRecords,index,false)
 const progressTarget=document.getElementById('dataCompletion')
 if(progressTarget)window.xxDataProgress(progressTarget,progressTarget.dataset.kind)
 $('personalB39').textContent=String(Math.round(b39.reduce((sum,s,i)=>sum+Number(s.pp)*Math.pow(0.9,i),0)));
 b39.forEach((s,i)=>root.append(personalScoreRow(s,i+1,index)));if(!b39.length)root.append(make('p','','No scores recorded.'));
 var more=remaining.length+ordered.other.length;expand.classList.toggle('hidden',!more);expand.setAttribute('aria-expanded',String(personalScoresExpanded));expand.textContent=personalScoresExpanded?'Collapse to B39':'Show all performances ('+more+')';
 if(personalScoresExpanded){remaining.forEach((s,i)=>root.append(personalScoreRow(s,i+40,index)));if(ordered.other.length){var attempts=make('details','personal-other-attempts');attempts.append(make('summary','personal-result-section-title','Other attempts ('+ordered.other.length+')'));ordered.other.forEach(s=>attempts.append(personalScoreRow(s,null,index)));root.append(attempts);}}
 window.xxRefreshSongPersonalBest?.();window.xxRefreshGalleryProgress?.();
}
$('personalScoreExpand').onclick=()=>{personalScoresExpanded=!personalScoresExpanded;renderPersonalScores();};
window.xxRenderPersonalBest=function(container,song,kind,d){
 if(song.hololive)kind="official";
 var index=personalScoreCatalogIndex(sorterCatalog.values());index.ids.set(kind+':'+song.id,{kind,song});for(var link of [song[d+'LevelLink'],song[d+'LevelLinkSbuga']])if(link)index.links.set(personalScoreLinkKey(link),{kind,song});
 var key=kind+':'+song.id+':'+personalScoreModes[d],records=personalScoreRecords.filter(s=>personalScoreIdentity(s,index).key===key).sort((a,b)=>Number(b.pp)-Number(a.pp)||Number(b.playedAt)-Number(a.playedAt));container.replaceChildren();container.hidden=!personalAccount||personalScoresHandle!==String(personalAccount.handle)||!records.length;if(container.hidden)return;
 container.append(make('h3','','Personal best'),personalScoreRow(records[0],null,index));if(records.length>1){var details=make('details'),summary=make('summary','','Other attempts ('+(records.length-1)+')');details.append(summary);records.slice(1).forEach(s=>details.append(personalScoreRow(s,null,index)));container.append(details);}
};
async function scorePageRequest(path,active=()=>true){
 for(let attempt=0;;attempt++){
  if(!active())throw Error('Score loading cancelled.');
  try{return await api(path,{timeout:30000});}catch(e){
   if(attempt>=3||e.status&&e.status!==408&&e.status!==429&&e.status<500)throw e;
   if(!active())throw e;
   await new Promise(resolve=>setTimeout(resolve,750*Math.pow(2,attempt)));
  }
 }
}
var scoreLoadPending=null,scoreLoadHandle=null,scoreCheckedAt=0,scoreCheckedHandle=null,scoreMutationEpoch=0;
function loadPersonalScores(force){
 var handle=state.handle;if(!handle)return Promise.resolve();
 if(force!==true&&scoreLoadPending&&scoreLoadHandle===handle)return scoreLoadPending;
 if(force!==true&&personalScoresReady&&personalScoresHandle===String(handle)&&scoreCheckedHandle===handle&&Date.now()-scoreCheckedAt<60000)return Promise.resolve();
 var pending=loadPersonalScoresNow();scoreLoadPending=pending;scoreLoadHandle=handle;return pending.finally(()=>{if(scoreLoadPending===pending)scoreLoadPending=null;});
}
async function loadPersonalScoresNow(){
 var epoch=scoreMutationEpoch,handle=state.handle,records=[],cursor=null,version=++personalScoresRequest,active=()=>handle===state.handle&&version===personalScoresRequest;
 if(!handle)return;
 var status=$('personalScoreStatus'),list=$('personalScoreList');status.textContent='';
 if(!personalScoresReady||personalScoresHandle!==String(handle)){$('profileProgress').replaceChildren();$('personalScoresPanel').classList.remove('hidden');$('personalB39').textContent='…';list.style.minHeight='420px';list.replaceChildren(make('p','','Loading scores…'));}
 try{
 var cacheKey='xx.b39.preview.'+handle,fullKey='xx.scores.cache.v1.'+handle,cachedFull=null,revision=null;
 try{cachedFull=JSON.parse(localStorage.getItem(fullKey)||'null')}catch{}
 if(!personalScoresReady||personalScoresHandle!==String(handle)){
  try{var cached=cachedFull?.records||JSON.parse(localStorage.getItem(cacheKey)||'null');if(Array.isArray(cached)){personalScoreRecords=cached;personalScoresHandle=String(handle);personalScoresReady=true;list.style.minHeight='';renderPersonalScores();status.textContent='Checking for updates…';}}catch{}
 }
 try{revision=(await scorePageRequest('/api/user/scores?version=1',active)).version}catch{}
 if(!active())return;
 if(revision&&cachedFull?.version===revision&&Array.isArray(cachedFull.records)){if(epoch===scoreMutationEpoch){scoreCheckedAt=Date.now();scoreCheckedHandle=handle;}personalScoreRecords=cachedFull.records;personalScoresHandle=String(handle);personalScoresReady=true;list.style.minHeight='';renderPersonalScores();status.textContent='';return}
 do{var data=await scorePageRequest('/api/user/scores'+(cursor?'?cursor='+encodeURIComponent(cursor):''),active);if(!active())return;records.push(...(data.scores||[]));cursor=data.cursor;if(cursor)status.textContent=personalScoresReady&&personalScoresHandle===String(handle)?'Refreshing remaining scores…':'Finding best 39 scores…';}while(cursor);
 if(!active())return;personalScoreRecords=records;personalScoresHandle=String(handle);personalScoresReady=true;list.style.minHeight='';$('personalScoresPanel').classList.remove('hidden');renderPersonalScores();status.textContent='';
 try{var best=personalScoreOrder(records,personalScoreCatalogIndex(sorterCatalog.values())).best.slice(0,39);localStorage.setItem(cacheKey,JSON.stringify(best));}catch{}
 try{if(revision&&active()){var finalRevision=(await scorePageRequest('/api/user/scores?version=1',active)).version;if(active()&&finalRevision===revision&&epoch===scoreMutationEpoch){scoreCheckedAt=Date.now();scoreCheckedHandle=handle;localStorage.setItem(fullKey,JSON.stringify({version:revision,records}));}}}catch{}
 }catch(e){if(active()){list.style.minHeight='';status.textContent='';status.append(make('span','',e.message||'Scores temporarily unavailable.'),make('span','',' '));var retry=make('button','button small','Retry');retry.type='button';retry.onclick=()=>loadPersonalScores(true);status.append(retry);}}
}
function scoreLevel(song,d){var n=Number(song[d+'PlayLevel']);return n>0?n+(/^(true|1|yes)$/i.test(song[d+'IsPlus']||'')?0.5:0):0;}
function scoreHighestDifficulty(song,selected){if(selected)return scoreLevel(song,selected)>0?selected:null;return ['ap','ms','ex','hr','nm','ez'].filter(d=>scoreLevel(song,d)>0).sort((a,b)=>scoreLevel(song,b)-scoreLevel(song,a))[0]||null;}
function scorePickerRows(catalog,q,diff){return catalog.map(song=>({song,d:scoreHighestDifficulty(song,diff)})).filter(({song,d})=>d&&Number.isFinite(window.xxSongSearch.score(song.searchIndex||window.xxSongSearch.index(song),q))).sort((a,b)=>scoreLevel(b.song,b.d)-scoreLevel(a.song,a.d)||String(a.song.displayTitle).localeCompare(String(b.song.displayTitle)));}
async function openPersonalScoreForm(s,d){var sel=$('personalScoreSong');sel.value=String(s.id);$('personalScoreTitle').textContent=window.xxSongTitles.pick(s);$('personalScoreDialogStatus').textContent='';$('personalScoreReplay').value='';$('personalReplayField').classList.toggle('hidden',$('personalScoreKind').value!=='custom');$('personalScoreDialog').showModal();['Perfect','Great','Good','Bad','Miss','Combo'].forEach(k=>{var input=$('personalScore'+k);input.value=0;input.removeAttribute('aria-invalid');input.removeAttribute('max');});personalScoreAutoCombo=true;$('personalScoreComment').value='';delete $('personalScoreForm').dataset.gameplaySource;delete $('personalScoreForm').dataset.importMethod;delete $('personalScoreForm').dataset.photoUrl;$('personalScoreForm').xxArchive=null;$('personalScoreDate').value='';$('personalScoreCombo').value='';$('personalScoreNotes').textContent='Loading chart…';await sel.onchange();if(d&&Array.from($('personalScoreDiff').options).some(o=>o.value===d)){$('personalScoreDiff').value=d;$('personalScoreDiff').onchange();}}
window.xxGalleryAddScore=async function(song,kind,d){if(!personalAccount){$('headerLogin').click();return;}if($('personalScoreDialog').open)return;$('personalScoreKind').value=kind;if(personalScoreCatalogKind!==kind)await loadPersonalScorePicker();var s=personalScoreCatalog.find(x=>String(x.id)===String(song.id));if(!s)return;var sel=$('personalScoreSong');if(!Array.from(sel.options).some(o=>o.value===String(s.id))){var option=make('option','',window.xxSongTitles.pick(s));option.value=String(s.id);sel.append(option);}await openPersonalScoreForm(s,d);};
window.xxGalleryProgress=function(songs,kind){
 if(kind==='hololive')kind='official';
 const grades=new Map(),priority={fail:1,pass:2,clear:2,fc:3,ap:4};
 if(!personalAccount||personalScoresHandle!==String(personalAccount.handle)||!personalScoreRecords.length)return grades;
 const index=personalScoreCatalogIndex(songs.map(song=>({kind:song.hololive?'official':kind==='all'?song._catalogKind:kind,song})));
 for(const score of personalScoreRecords){
  const info=personalScoreIdentity(score,index);
  if((kind!=='all'&&info.kind!==kind)||!info.d)continue;
  const id=kind==='all'?(info.item?.song?.hololive?'hololive':info.kind)+':'+String(info.id):String(info.id),result=grades.get(id)||{},grade=personalScoreGrade(score)[1];
  if((priority[grade]||0)>(priority[result[info.d]]||0))result[info.d]=grade;
  grades.set(id,result);
 }
 return grades;
};
function personalScoreSearch(){var q=$('personalScoreSearch').value,sel=$('personalScoreSong'),grid=$('personalScoreGrid'),diff=$('personalScoreFilter').value;sel.replaceChildren();grid.replaceChildren();scorePickerRows(personalScoreCatalog,q,diff).forEach(function(entry){var s=entry.song,d=entry.d;var option=make('option','',window.xxSongTitles.pick(s));option.value=String(s.id);sel.appendChild(option);var b=make('button','score-jacket');b.type='button';b.title=window.xxSongTitles.pick(s)||'';var img=make('img');window.xxSongCover.set(img,s,$('personalScoreKind').value,UNKNOWN_JACKET);img.alt=window.xxSongTitles.pick(s)||'';img.loading='lazy';b.appendChild(img);b.setAttribute('aria-label',(window.xxSongTitles.pick(s)||'Song')+' · '+personalScoreModes[d]+' '+s[d+'PlayLevel']);var level=make('span','score-jacket-level',s[d+'PlayLevel']+(/^(true|1|yes)$/i.test(s[d+'IsPlus']||'')?'+':''));level.dataset.diff=d;level.setAttribute('aria-label',personalScoreModes[d]+' '+level.textContent);b.appendChild(level);b.onclick=()=>openPersonalScoreForm(s,d);grid.appendChild(b);});}
async function loadPersonalScorePicker(){var version=++personalScoreLoadVersion,kind=$('personalScoreKind').value;personalScoreCatalog=[];personalScoreCatalogKind='';renderScoreImportControls();$('personalScoreGrid').replaceChildren(make('p','','Loading songs…'));try{var rows=await api('/api/songs?v=5&kind='+kind);if(version!==personalScoreLoadVersion)return;personalScoreCatalog=rows.filter(s=>kind==='hololive'?s.hololive:!s.hololive);personalScoreCatalogKind=kind;personalScoreCatalog.forEach(s=>s.searchIndex=window.xxSongSearch.index(s));personalScoreSearch();renderScoreImportControls();}catch(e){if(version===personalScoreLoadVersion)setStatus($('personalScoreStatus'),e.message,'error');}}
function renderScoreImportControls(){
 var ranked=$('personalImportRanked'),sonolus=$('personalImportSonolus'),job=personalImportJob,custom=$('personalScoreKind').value==='custom';
 ranked.classList.toggle('hidden',!(personalImportRankedAvailable&&personalImportRankedViewer===personalAccount?.handle)||!!job&&job.source==='sonolus');
 sonolus.classList.toggle('hidden',!!job&&job.source==='ranked');
 ranked.textContent=job?.source==='ranked'?'Cancel import':'Import Sonolus Ranked Match';
 sonolus.textContent=job?.source==='sonolus'?'Cancel import':'Load from Sonolus';
 ranked.disabled=!!job&&(job.cancelled||job.source==='scp');
 sonolus.disabled=!!job&&(job.cancelled||job.source==='scp')||!job&&!personalScoreCatalogKind;
 $('personalScpFile').disabled=!!job;$('personalImportScp').disabled=!!job&&(job.source!=='scp'||job.cancelled);$('personalImportScp').textContent=job?.source==='scp'?'Pause SCP':'Upload SCP';
}
async function refreshRankedImport(){
 var viewer=personalAccount?.handle;personalImportRankedAvailable=false;personalImportRankedViewer=viewer||'';renderScoreImportControls();if(!viewer||!personalAccount?.rankedMatch)return;
 try{var data=await api('/api/user/scores?import=ranked');if(personalAccount?.handle===viewer&&personalImportRankedViewer===viewer){personalImportRankedAvailable=Boolean(data.available);renderScoreImportControls();}}catch{}
}
async function runScoreImport(source){
 if(personalImportJob){if(personalImportJob.source===source){personalImportJob.cancelled=true;$('personalImportStatus').textContent='Stopping…';renderScoreImportControls();}return;}
 var viewer=personalAccount?.handle;if(!viewer)return;
 var job={source,viewer,cancelled:false,added:0,updated:0,unchanged:0,failed:0,unsupported:0,checked:0,total:0};
 personalImportJob=job;$('personalImportStatus').textContent='Importing…';renderScoreImportControls();
 var active=()=>!job.cancelled&&personalAccount?.handle===viewer;
 var progress=()=>{if(personalAccount?.handle===viewer)$('personalImportStatus').textContent='Importing · '+job.checked+'/'+job.total+' · '+(job.added+job.updated)+' saved'+(job.failed?' · '+job.failed+' unavailable':'');};
 try{
  if(source==='ranked'){
   var offset=0;do{var data=await api('/api/user/scores?import=ranked&offset='+offset,{method:'POST'});job.total=data.total;job.checked=data.processed;for(var key of ['added','updated','unchanged'])job[key]+=Number(data[key]||0);offset=data.nextOffset;progress();}while(offset!==null&&active());
  }else{
   var importCatalog=personalScoreCatalogKind==='custom'?personalScoreCatalog:await api('/api/songs?v=5&kind=custom');
   var tasks=importCatalog.flatMap(song=>Object.keys(personalScoreModes).filter(d=>Number(song[d+'PlayLevel'])>0).map(d=>({id:String(song.id),d}))),next=0;
   job.total=tasks.length;progress();
   async function worker(){while(active()&&next<tasks.length){var task=tasks[next++],page=0;try{for(;;){if(!active())return;var path='/api/user/scores?import=sonolus&chart='+encodeURIComponent(task.id)+'&difficulty='+task.d+'&page='+page,data;try{data=await api(path,{method:'POST'});}catch(e){if(!active())return;await new Promise(r=>setTimeout(r,700));data=await api(path,{method:'POST'});}if(data.saved&&['added','updated','unchanged'].includes(data.saved))job[data.saved]++;if(data.unsupported)job.unsupported++;if(data.done)break;if(!Number.isSafeInteger(data.nextPage)||data.nextPage<=page)throw Error('Invalid leaderboard page');page=data.nextPage;} }catch(e){job.failed++;}job.checked++;if(active())progress();await new Promise(r=>setTimeout(r,120));}}
   await Promise.all([worker(),worker()]);
  }
 }catch(e){job.failed++;if(active())$('personalImportStatus').textContent=e.message||'Import unavailable.';}
 finally{
  if(personalAccount?.handle===viewer){await loadPersonalScores(true);$('personalImportStatus').textContent=(job.cancelled?'Stopped':job.failed?'Import incomplete':'Import complete')+' · '+job.added+' added · '+job.updated+' updated'+(job.unchanged?' · '+job.unchanged+' unchanged':'')+(job.failed?' · '+job.failed+' unavailable':'')+(job.unsupported?' · '+job.unsupported+' unsupported':'');}
  if(personalImportJob===job)personalImportJob=null;renderScoreImportControls();
 }
}
$('personalImportPhotos').onclick=()=>$('personalPhotoFiles').click();
async function archiveScorePhotoToDrive(file,token){
 if(!file||!token)throw Error('Google Drive authorization required.');
 var boundary='xxphoto'+crypto.randomUUID().replace(/-/g,'');
 var crlf=String.fromCharCode(13,10);
 var body=new Blob(['--'+boundary+crlf+'Content-Type: application/json; charset=UTF-8'+crlf+crlf+JSON.stringify({name:file.name||'XX-score.png',mimeType:file.type})+crlf+'--'+boundary+crlf+'Content-Type: '+file.type+crlf+crlf,file,crlf+'--'+boundary+'--'+crlf]);
 var response=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'multipart/related; boundary='+boundary},body});
 if(!response.ok)throw Error('Google Drive upload failed ('+response.status+')');
 var result=await response.json();if(!result.id)throw Error('Missing Drive file ID');
 file.xxDriveId=result.id;return result.webViewLink||'https://drive.google.com/file/d/'+encodeURIComponent(result.id)+'/view';
}
async function collectGooglePhotoItems(session,token,owner,popup){
 var base='https://photospicker.googleapis.com/v1/',headers={Authorization:'Bearer '+token};
 var delay=value=>{var seconds=Number.parseFloat(value);return Number.isFinite(seconds)?Math.max(1000,seconds*1000):5000;};
 var deadline=Date.now()+Math.min(900000,delay(session.pollingConfig?.timeoutIn||'900s'));
 var current=session;
 while(!current.mediaItemsSet){
  if(String(personalAccount?.handle)!==owner)throw Error('Account changed.');
  if(Date.now()>=deadline)throw Error('Google Photos selection timed out.');
  await new Promise(resolve=>setTimeout(resolve,delay(current.pollingConfig?.pollInterval||session.pollingConfig?.pollInterval)));
  var response=await fetch(base+'sessions/'+encodeURIComponent(session.id),{headers});
  if(!response.ok)throw Error('Google Photos polling failed ('+response.status+')');
  current=await response.json();
 }
 var items=[],pageToken='';
 do{
  if(String(personalAccount?.handle)!==owner)throw Error('Account changed.');
  var params=new URLSearchParams({sessionId:session.id,pageSize:'100'});if(pageToken)params.set('pageToken',pageToken);
  var response=await fetch(base+'mediaItems?'+params,{headers});
  if(!response.ok)throw Error('Google Photos listing failed ('+response.status+')');
  var page=await response.json();items.push(...(page.mediaItems||[]));pageToken=page.nextPageToken||'';
 }while(pageToken);
 return items.filter(item=>item.type==='PHOTO'&&item.mediaFile?.baseUrl);
}
var googlePhotosButton=make('button','button small','Google Photos');googlePhotosButton.type='button';$('personalImportPhotos').after(googlePhotosButton);
googlePhotosButton.onclick=async()=>{
 if(!personalAccount){$('headerLogin').click();return;}
 var popup=window.open('about:blank','xxGooglePhotos','width=900,height=720');if(!popup){$('personalImportStatus').textContent='Allow popups to open Google Photos.';return;}
 googlePhotosButton.disabled=true;
 var session=null,token=null;
 try{
  var config=await api('/api/user/scores?import=google-photos');if(!config.clientId)throw Error('Google Photos is not configured.');
  if(!window.google?.accounts?.oauth2)await new Promise((resolve,reject)=>{var script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.onload=resolve;script.onerror=reject;document.head.append(script);});
  token=await new Promise((resolve,reject)=>{var client=google.accounts.oauth2.initTokenClient({client_id:config.clientId,scope:config.scope,callback:r=>r.error?reject(Error(r.error)):resolve(r.access_token),error_callback:e=>reject(Error(e.type||'Authorization cancelled'))});client.requestAccessToken({prompt:''});});
  var response=await fetch('https://photospicker.googleapis.com/v1/sessions',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}'});if(!response.ok)throw Error('Google Photos session failed ('+response.status+')');session=await response.json();if(!session.pickerUri||!session.id)throw Error('Invalid picker session');popup.location.href=session.pickerUri;var owner=String(personalAccount.handle);$('personalImportStatus').textContent='Select screenshots in Google Photos.';var items=await collectGooglePhotoItems(session,token,owner,popup);popup.close();$('personalImportStatus').textContent=items.length+' screenshots selected.';var files=new Array(items.length),failed=0,nextPhoto=0;
 async function downloadPhotos(){while(nextPhoto<items.length){let index=nextPhoto++,item=items[index];
  if(String(personalAccount?.handle)!==owner)throw Error('Account changed.');
  try{
   var media=item.mediaFile;var download=await fetch(media.baseUrl+'=d',{headers:{Authorization:'Bearer '+token}});
   if(!download.ok)throw Error('Photo download failed ('+download.status+')');
   var blob=await download.blob();var captured=Date.parse(item.createTime||'');
   let file=new File([blob],media.filename||'XX-score.png',{type:media.mimeType||blob.type,lastModified:Number.isFinite(captured)?captured:Date.now()});
   if(Number.isFinite(captured))file.xxCaptureTime=captured;
   if(String(personalAccount?.handle)!==owner)throw Error('Account changed.');
   file.xxArchive=async()=>{if(String(personalAccount?.handle)!==owner)throw Error('Account changed.');if(!file.xxPhotoUrl)file.xxPhotoUrl=await archiveScorePhotoToDrive(file,token);return file.xxPhotoUrl;};file.xxArchive.rollback=async()=>{if(!file.xxDriveId)return;var response=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(file.xxDriveId),{method:'DELETE',headers:{Authorization:'Bearer '+token}});if(!response.ok&&response.status!==404)throw Error('Drive cleanup failed ('+response.status+')');file.xxDriveId=null;file.xxPhotoUrl='';};
   files[index]=file;
  }catch(error){failed++;}
 }}
 await Promise.all(Array.from({length:Math.min(3,items.length)},()=>downloadPhotos()));files=files.filter(Boolean);
 if(String(personalAccount?.handle)!==owner)throw Error('Account changed.');
 if(files.length)await $('personalPhotoFiles').onchange.call({files,value:''},false);
 $('personalImportStatus').textContent=files.length+' screenshots retrieved'+(failed?' · '+failed+' download failures':'')+'.';
 }catch(error){popup.close();$('personalImportStatus').textContent=String(error.message||error);}finally{popup.close();if(session?.id&&token){try{await fetch('https://photospicker.googleapis.com/v1/sessions/'+encodeURIComponent(session.id),{method:'DELETE',headers:{Authorization:'Bearer '+token}});}catch(ignore){}}googlePhotosButton.disabled=false;}
};
$('personalPhotoClose').onclick=()=>$('personalPhotoReview').close();
window.xxPhotoShareLimit=()=>personalAccount?(['163292','283420'].includes(String(personalAccount.handle))?524288000:33554432):0;
 var sharedPhotoParts=[],sharedPhotoMime='',sharedPhotoOwner='';
 window.xxPhotoShareBegin=mime=>{if(!personalAccount||!String(mime).startsWith('image/'))return false;sharedPhotoParts=[];sharedPhotoMime=mime;sharedPhotoOwner=String(personalAccount.handle);return true;};
 window.xxPhotoShareChunk=chunk=>{if(!sharedPhotoMime||String(personalAccount?.handle)!==sharedPhotoOwner)return false;sharedPhotoParts.push(Uint8Array.from(atob(chunk),c=>c.charCodeAt(0)));return true;};
 window.xxPhotoShareEnd=()=>{if(!sharedPhotoMime||String(personalAccount?.handle)!==sharedPhotoOwner)return false;var file=new File(sharedPhotoParts,'Shared photo.'+sharedPhotoMime.split('/')[1],{type:sharedPhotoMime});sharedPhotoParts=[];sharedPhotoMime='';var input=$('personalPhotoFiles');var dt=new DataTransfer();dt.items.add(file);input.files=dt.files;sharedPhotoQueue=sharedPhotoQueue.then(()=>input.onchange.call({files:[file],value:''},true));return true;};
 var sharedPhotoQueue=Promise.resolve(),photoCoopIdentity='';
 $('personalPhotoFiles').onchange=async function(appendShared){
 var files=Array.from(this.files||[]);this.value='';if(!files.length)return;if(!personalAccount){$('headerLogin').click();return;}
 var dialog=$('personalPhotoReview'),results=$('personalPhotoResults');if(appendShared!==true){results.replaceChildren();photoCoopIdentity='';}if(!dialog.open)dialog.showModal();
 var photoCataloguePromise=null,photoScoresChanged=false,photoOcrWorker=null;
 var photoAiPending=new Map();async function preparePhotoCanvas(file,image){var original=await createImageBitmap(file);var sample=document.createElement('canvas');sample.width=160;sample.height=Math.max(1,Math.round(original.height*160/original.width));var sc=sample.getContext('2d',{willReadFrequently:true});sc.drawImage(original,0,0,sample.width,sample.height);var pixels=sc.getImageData(0,0,sample.width,sample.height).data;var left=sample.width,top=sample.height,right=0,bottom=0;for(let y=0;y<sample.height;y++)for(let x=0;x<sample.width;x++){let p=(y*sample.width+x)*4;if(Math.max(pixels[p],pixels[p+1],pixels[p+2])>28){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}if(sample.height>sample.width*.8){let bands=[],start=-1;for(let y=0;y<=sample.height;y++){let active=0;if(y<sample.height)for(let x=0;x<sample.width;x++){let p=(y*sample.width+x)*4;if(Math.max(pixels[p],pixels[p+1],pixels[p+2])>38)active++;}if(active>sample.width*.55){if(start<0)start=y;}else if(start>=0){bands.push([start,y-1]);start=-1;}}let band=bands.filter(b=>b[1]-b[0]>sample.width*.30).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];if(band){top=band[0];bottom=band[1];left=0;right=sample.width-1;}}if(right<=left||bottom<=top){left=0;top=0;right=sample.width-1;bottom=sample.height-1;}var sx=Math.floor(left*original.width/sample.width),sy=Math.floor(top*original.height/sample.height),sw=Math.min(original.width-sx,Math.ceil((right-left+1)*original.width/sample.width)),sh=Math.min(original.height-sy,Math.ceil((bottom-top+1)*original.height/sample.height));image.width=Math.max(sw,1600);image.height=Math.round(sh*image.width/sw);image.getContext('2d').drawImage(original,sx,sy,sw,sh,0,0,image.width,image.height);original.close();}async function preparePhotoPayload(file,image){var photoPayload=file;if(file.size>1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){var recognitionCanvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(image.width,image.height));recognitionCanvas.width=Math.max(1,Math.round(image.width*scale));recognitionCanvas.height=Math.max(1,Math.round(image.height*scale));recognitionCanvas.getContext('2d').drawImage(image,0,0,recognitionCanvas.width,recognitionCanvas.height);photoPayload=await new Promise(resolve=>recognitionCanvas.toBlob(resolve,'image/jpeg',.88));recognitionCanvas.width=recognitionCanvas.height=1;if(photoPayload&&['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size<photoPayload.size)photoPayload=file;}return photoPayload;}function prefetchPhotoAi(file){if(!file||photoAiPending.has(file))return;photoAiPending.set(file,(async()=>{var payload=file;if(file.size>1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){var canvas=document.createElement('canvas');try{await preparePhotoCanvas(file,canvas);payload=await preparePhotoPayload(file,canvas);}finally{canvas.width=canvas.height=1;}}if(!payload||payload.size>8*1024*1024)return {skip:true};return {value:await api('/api/user/scores?import=photo',{method:'POST',headers:{'Content-Type':payload.type},body:payload})};})().catch(error=>({error})));}
 try{
 for(const [photoIndex,file] of Array.from(files).entries()){prefetchPhotoAi(file);prefetchPhotoAi(files[photoIndex+1]);await (async function(file){
  var section=document.createElement('section'),heading=document.createElement('p'),image=document.createElement('canvas'),output=document.createElement('pre');
  heading.textContent=file.name;image.style.cssText='width:100%;height:auto';output.style.whiteSpace='pre-wrap';output.hidden=true;
  var preview=document.createElement('img');preview.loading='lazy';preview.decoding='async';preview.alt=file.name;preview.style.cssText='width:100%;height:auto';var previewUrl=URL.createObjectURL(file);preview.onload=preview.onerror=()=>URL.revokeObjectURL(previewUrl);preview.src=previewUrl;section.append(heading,preview,output);results.append(section);
 var dateLabel=document.createElement('label'),dateInput=document.createElement('input'),dateStatus=document.createElement('small');dateLabel.className='field';dateLabel.textContent='Capture date';dateInput.type='datetime-local';dateLabel.append(dateInput,dateStatus);section.append(dateLabel);var photoUrlLabel=document.createElement('label'),photoUrlInput=document.createElement('input');photoUrlLabel.className='field';photoUrlLabel.textContent='Google Photos or Drive link (optional)';photoUrlInput.type='url';photoUrlInput.placeholder='https://photos.google.com/…';photoUrlInput.value=file.xxPhotoUrl||'';photoUrlLabel.append(photoUrlInput);if(file.xxArchiveError){var archiveStatus=document.createElement('small');archiveStatus.textContent='Drive upload failed: '+file.xxArchiveError;photoUrlLabel.append(archiveStatus);}section.append(photoUrlLabel);
 try{if(!window.exifr){await new Promise((resolve,reject)=>{var script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/full.umd.js';script.onload=resolve;script.onerror=reject;document.head.appendChild(script);});}
 var metadata=await window.exifr.parse(file,{tiff:true,exif:true,xmp:true});var captured=metadata?.DateTimeOriginal||metadata?.CreateDate;
 if(captured instanceof Date&&Number.isFinite(captured.getTime())){var local=new Date(captured.getTime()-captured.getTimezoneOffset()*60000);dateInput.value=local.toISOString().slice(0,19);dateStatus.textContent='Original photo metadata';}else dateStatus.textContent='No capture date found. Enter the original date if known.';
 }catch(ignore){dateStatus.textContent='Capture metadata unavailable. Enter the original date if known.';}
  
  var filenameDate=file.name.match(/(20[0-9]{2})[-_.]?(0[1-9]|1[0-2])[-_.]?([0-3][0-9])(?:[-_ T.at]+([01][0-9]|2[0-3])[-_.:h]?([0-5][0-9]))?/);
  if(filenameDate&&filenameDate[4]&&filenameDate[5]){var stamp=filenameDate[1]+'-'+filenameDate[2]+'-'+filenameDate[3]+'T'+filenameDate[4]+':'+filenameDate[5];var parsedDate=new Date(stamp);if(Number.isFinite(parsedDate.getTime())&&parsedDate.getFullYear()===Number(filenameDate[1])&&parsedDate.getMonth()+1===Number(filenameDate[2])&&parsedDate.getDate()===Number(filenameDate[3])){dateInput.value=stamp;dateStatus.textContent='Capture date from filename';}}
  if(!dateInput.value&&Number.isFinite(file.xxCaptureTime)){var pickedDate=new Date(file.xxCaptureTime);dateInput.value=new Date(pickedDate.getTime()-pickedDate.getTimezoneOffset()*60000).toISOString().slice(0,19);dateStatus.textContent='Google Photos capture date';}
  if(!dateInput.value&&file.lastModified){var modified=new Date(file.lastModified);if(Number.isFinite(modified.getTime()))dateStatus.textContent='Original capture date unavailable. File modification date: '+modified.toLocaleString('en-GB')+'. Enter the capture date if known.';}
  output.textContent='Recognizing screenshot…';
  try{await preparePhotoCanvas(file,image);var bitmap=await createImageBitmap(image);try{var recognized='',geminiRow=null,geminiPlayers=[],geminiSuggestions=[];try{var photoPayload=photoAiPending.has(file)?file:await preparePhotoPayload(file,image);if(photoAiPending.has(file)||(photoPayload&&photoPayload.size<=8*1024*1024)){var pendingAi=photoAiPending.get(file),ai;if(pendingAi){var prefetched=await pendingAi;photoAiPending.delete(file);if(prefetched.error)throw prefetched.error;if(prefetched.skip)throw Error('Photo payload unavailable');ai=prefetched.value;}else ai=await api('/api/user/scores?import=photo',{method:'POST',headers:{'Content-Type':photoPayload.type},body:photoPayload});geminiSuggestions=Array.isArray(ai.suggestions)?ai.suggestions:[];geminiPlayers=Array.isArray(ai.scores)?ai.scores.filter(p=>p.screen==='coop'||p.screen==='ranked'):[];if(geminiPlayers.length){recognized=geminiPlayers.map(p=>String(p.title||'')).join(String.fromCharCode(10));}else if(ai.scores?.length===1&&ai.matches?.[0]){geminiRow=ai.scores[0];recognized=[ai.matches[0].chart.title,geminiRow.difficulty,...['perfect','great','good','bad','miss','combo'].map(k=>k+' '+geminiRow[k])].join(String.fromCharCode(10));}}}catch(ignore){}if(!recognized&&typeof window.TextDetector==='function'){try{var detected=await new window.TextDetector().detect(bitmap);recognized=detected.map(item=>item.rawValue).join(String.fromCharCode(10));}catch(ignore){}}
 if(!recognized){if(!window.Tesseract){await new Promise((resolve,reject)=>{var script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=()=>reject(Error('OCR library could not load'));document.head.appendChild(script);});}if(!photoOcrWorker)photoOcrWorker=await window.Tesseract.createWorker('eng+jpn');try{var recognition=await photoOcrWorker.recognize(image);recognized=recognition.data.text;}catch(error){await photoOcrWorker.terminate().catch(()=>{});photoOcrWorker=null;throw error;}}
 output.textContent=recognized||'No text detected';
 var fields=document.createElement('div');fields.className='personal-score-input-grid';fields.style.cssText='display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px';
 var inputs={};var labels=['Perfect','Great','Good','Bad','Miss','Combo'];
 for(let label of labels){let wrapper=document.createElement('label'),input=document.createElement('input');wrapper.className='field';wrapper.textContent=label;wrapper.style.cssText='min-width:0;font-size:10px';input.style.cssText='min-width:0;width:100%;padding:5px 2px;font-size:12px';input.type='number';input.min='0';input.step='1';var pattern=new RegExp('(?:^|[^A-Za-z])'+label+'[ :：'+String.fromCharCode(92)+'n'+String.fromCharCode(92)+'r]+([0-9]+)','i');var match=recognized.match(pattern);input.value=match?String(Number(match[1])):'';wrapper.append(input);fields.append(wrapper);inputs[label]=input;}
 if(!inputs.Combo.value){var comboMatch=recognized.match(/(?:COMBO|COMB0|COMB|COM)[^0-9A-Za-z]*([0-9]{2,5})/i);if(comboMatch)inputs.Combo.value=String(Number(comboMatch[1]));}var total=document.createElement('p');var refresh=()=>{var values=labels.slice(0,5).map(k=>inputs[k].value);total.textContent=values.some(v=>v===''||!Number.isSafeInteger(Number(v))||Number(v)<0)?'Incomplete judgements': 'Detected note count: '+values.reduce((n,v)=>n+Number(v),0);};Object.values(inputs).forEach(input=>input.oninput=refresh);refresh();section.append(fields,total);var source=document.createElement('select');for(var name of ['Unknown','Project SEKAI','Challenge Show','Co-op','Ranked Match','Sonolus','Sonolus Ranked Match']){var opt=document.createElement('option');opt.value=name;opt.textContent=name;source.append(opt);}
 var rankedLayout=/\\b(?:WIN|LOSE)\\b/i.test(recognized)&&(/\\bWIN\\b/i.test(recognized)&&/\\bLOSE\\b/i.test(recognized)||/RIVAL/i.test(recognized));var coopLayout=(recognized.match(/\\bPERFECT\\b/gi)||[]).length>=3||(recognized.match(/\\b(?:EASY|NORMAL|HARD|EXPERT|MASTER|APPEND)\\b/gi)||[]).length>=4;
 if(rankedLayout){for(let label of labels){let pattern=new RegExp('([0-9]{1,5})[ \\t]*'+label+'[ \\t]*([0-9]{1,5})','i');let m=recognized.match(pattern);inputs[label].value=m?String(Number(m[1])):'';}let combo=recognized.match(/COMBO[ :]*([0-9]{1,5})/i);if(combo)inputs.Combo.value=String(Number(combo[1]));refresh();}
 if(/challenge[ _-]*(?:point|show|pts)|CHALLENGE/i.test(recognized))source.value='Challenge Show';else if(/Sonolus|#?sekai-best-|Arc Score|Accuracy Score|Snapshot/i.test(recognized))source.value='Sonolus';else if(rankedLayout)source.value='Ranked Match';else if(coopLayout||/Co-op|Disconnected|SUPER FEVER/i.test(recognized))source.value='Co-op';else if(/NEW RECORD|HIGH SCORE|ALL PERFECT|FULL COMBO/i.test(recognized)&&/PERFECT/i.test(recognized)&&/GREAT/i.test(recognized))source.value='Project SEKAI';
 if(!geminiRow&&!geminiPlayers.length&&(source.value==='Ranked Match'||source.value==='Unknown'||source.value==='Challenge Show'||source.value==='Project SEKAI')){try{if(!window.Tesseract){await new Promise((resolve,reject)=>{let script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});}let w=await window.Tesseract.createWorker('eng');try{let read=async(x,y,width,height,digits)=>{let c=document.createElement('canvas');c.width=Math.max(240,Math.round(image.width*width*2));c.height=Math.round(c.width*image.height*height/(image.width*width));c.getContext('2d').drawImage(image,x*image.width,y*image.height,width*image.width,height*image.height,0,0,c.width,c.height);await w.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:digits?'0123456789':''});return (await w.recognize(c)).data.text.trim();};let banner=await read(.14,0,.72,.21,false);let ctx=image.getContext('2d');let orange=ctx.getImageData(Math.round(image.width*.08),Math.round(image.height*.08),1,1).data,blue=ctx.getImageData(Math.round(image.width*.92),Math.round(image.height*.08),1,1).data;let rankedColors=orange[0]>orange[2]+65&&blue[2]>blue[0]+45;if(rankedColors||/WIN/i.test(banner)&&/LOSE/i.test(banner)){source.value='Ranked Match';for(let k of labels)inputs[k].value='';let best=null;for(let layout of [[.33,.32,.10,.11,.09,.20,.71,.10,.10],[.37,.26,.085,.105,.085,.23,.77,.10,.09]]){let [x,y,width,step,h,cx,cy,cw,ch]=layout;let vals=[];for(let i=0;i<5;i++){let t=await read(x,y+i*step-h/2,width,h,true);vals.push(/^[0-9]{1,5}$/.test(t)?Number(t):null);}let combo=await read(cx,cy,cw,ch,true);let score=await read(.25,.035,.20,.15,true);if(vals.every(v=>v!==null)&&/^[0-9]{1,5}$/.test(combo)&&Number(combo)<=vals[0]+vals[1]&&Number(score)===3*vals[0]+2*vals[1]+vals[2]){best=[...vals,Number(combo)];break;}}if(best)labels.forEach((k,i)=>inputs[k].value=String(best[i]));}else if(source.value==='Ranked Match'){for(let k of labels)inputs[k].value='';}else if(source.value==='Project SEKAI'||source.value==='Challenge Show'||source.value==='Unknown'){let challenge=await read(.35,.25,.32,.13,false);if(/CHALLENGE/i.test(challenge))source.value='Challenge Show';let layouts=source.value==='Challenge Show'?[[.47,.74,.055,.05,.045,.15,.74,.18,.20],[.29,.65,.065,.06,.055,.43,.61,.11,.12]]:[[.51,.62,.06,.05,.045,.20,.63,.18,.20],[.29,.65,.065,.06,.055,.43,.61,.11,.12]];let best=null;for(let layout of layouts){let [x,y,width,step,h,cx,cy,cw,ch]=layout;let vals=[];for(let i=0;i<5;i++){let t=await read(x,y+i*step,width,h,true);vals.push(/^[0-9]{1,5}$/.test(t)?Number(t):null);}let combo=await read(cx,cy,cw,ch,true);if(vals.every(v=>v!==null)&&vals[0]>0&&/^[0-9]{1,5}$/.test(combo)&&Number(combo)<=vals[0]+vals[1]&&vals.every((v,i)=>!inputs[labels[i]].value||Number(inputs[labels[i]].value)===v)){best=[...vals,Number(combo)];break;}}if(best){labels.forEach((k,i)=>inputs[k].value=String(best[i]));if(source.value==='Unknown')source.value='Project SEKAI';}}}finally{await w.terminate();}}catch(ignore){}refresh();}
 if(geminiPlayers.length)source.value=geminiPlayers[0].screen==='ranked'?'Ranked Match':'Co-op';var username=document.createElement('select'),coopVerified={checked:false},players=[];username.dataset.photoCoopIdentity='true';username.hidden=source.value!=='Co-op'&&!geminiPlayers.length;section.append(username);var extractPlayer=document.createElement('button');extractPlayer.type='button';extractPlayer.hidden=true;let scanPlayers=async()=>{if(source.value!=='Co-op'&&!(source.value==='Ranked Match'&&geminiPlayers.length))return;if(geminiPlayers.length){players=geminiPlayers.map(p=>({name:String(p.player||''),values:Object.fromEntries(labels.filter(k=>Number.isSafeInteger(p[k.toLowerCase()])&&p[k.toLowerCase()]>=0).map(k=>[k,String(p[k.toLowerCase()])])),difficulty:Object.entries(personalScoreModes).filter(([k,n])=>n===String(p.difficulty||'').toUpperCase())}));username.replaceChildren(new Option('Select your player',''));players.forEach((p,i)=>username.add(new Option('Slot '+(i+1)+(p.name?' · '+p.name:''),String(i))));let saved=photoCoopIdentity?players.findIndex(p=>p.name===photoCoopIdentity):-1;if(saved>=0&&players.filter(p=>p.name===photoCoopIdentity).length===1){username.value=String(saved);username.onchange();}return;}username.replaceChildren(new Option('Recognizing players…',''));username.disabled=true;for(let k of labels)inputs[k].value='';refresh();let worker;try{if(!window.Tesseract){await new Promise((resolve,reject)=>{let script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});}worker=await window.Tesseract.createWorker('eng+jpn');let read=async(x,y,w,h,mode)=>{let c=document.createElement('canvas');c.width=Math.max(400,Math.round(image.width*w*2));c.height=Math.round(c.width*image.height*h/(image.width*w));c.getContext('2d').drawImage(image,x*image.width,y*image.height,w*image.width,h*image.height,0,0,c.width,c.height);await worker.setParameters({tessedit_pageseg_mode:mode});return (await worker.recognize(c)).data.text.trim();};players=[];for(let i=0;i<5;i++){let old=/Results/i.test(recognized)&&!/SUPER FEVER/i.test(recognized);let x=(old?.16:.125)+i*(old?.137:.151);let width=old?.132:.143;let raw=await read(x,old?.16:.43,width,old?.79:.49,'6');let name=await read(x,old?.16:.425,width,.055,'7');let values={};let number=async(y,h)=>{await worker.setParameters({tessedit_char_whitelist:'0123456789'});try{let t=await read(x+width*.57,y,width*.43,h,'7');return /^[0-9]{1,5}$/.test(t)?String(Number(t)):undefined;}finally{await worker.setParameters({tessedit_char_whitelist:''});}};for(let j=0;j<5;j++){let k=labels[j];let v=await number((old?.58:.545)+j*(old?.058:.052),.047);if(v!==undefined)values[k]=v;}let combo=await number(old?.49:.825,.07);if(combo!==undefined)values.Combo=combo;let fc=/FULL[ _-]*COMBO/i.test(raw);if(fc&&values.Perfect!==undefined&&values.Great!==undefined){let sum=Number(values.Perfect)+Number(values.Great);if(values.Combo===undefined||Number(values.Combo)===sum){for(let k of ['Good','Bad','Miss'])if(values[k]===undefined)values[k]='0';values.Combo=String(sum);}}if(values.Combo!==undefined&&values.Perfect!==undefined&&values.Great!==undefined&&Number(values.Combo)>Number(values.Perfect)+Number(values.Great))values={};players.push({name:name||'Player '+(i+1),values,difficulty:Object.entries(personalScoreModes).filter(([key,n])=>new RegExp(n,'i').test(raw))});}username.replaceChildren(new Option('Select your player',''));players.forEach((p,i)=>username.add(new Option('Slot '+(i+1)+(p.name?' · '+p.name:''),String(i))));let saved=photoCoopIdentity?players.findIndex(p=>p.name===photoCoopIdentity):-1;if(saved>=0&&players.filter(p=>p.name===photoCoopIdentity).length===1){username.value=String(saved);username.onchange();}}catch(error){username.replaceChildren(new Option('Player recognition failed',''));}finally{username.disabled=false;if(worker)await worker.terminate();}};username.onchange=()=>{let player=players[Number(username.value)];if(username.value===''||!player){coopVerified.checked=false;for(let k of labels)inputs[k].value='';refresh();filter();return;}photoCoopIdentity=player.name;coopVerified.checked=true;for(let k of labels)inputs[k].value=player.values[k]??'';diffMatches=player.difficulty;coopEvidence.value=players.filter(p=>p.difficulty.length===1&&labels.slice(0,5).every(k=>p.values[k]!==undefined)).map(p=>p.difficulty[0][1]+' '+labels.slice(0,5).reduce((n,k)=>n+Number(p.values[k]),0)).join(String.fromCharCode(10));refresh();filter();};source.onchange=()=>{username.hidden=source.value!=='Co-op';if(!username.hidden)scanPlayers();};
 var kind=document.createElement('select');for(var k of ['official','custom','hololive']){var opt=document.createElement('option');opt.value=k;opt.textContent={official:'Project Sekai',custom:'Custom',hololive:'Hololive'}[k];kind.append(opt);}
 var search=document.createElement('input');search.placeholder='Search song title';var matches=document.createElement('select');var proceed=document.createElement('button');proceed.type='button';proceed.className='button primary';proceed.textContent='Done';var feedback=document.createElement('p');kind.hidden=true;var sourceRow=document.createElement('div');sourceRow.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px';sourceRow.append(source,matches);section.append(kind,search,sourceRow,feedback);
 let available=[];let version=0;let viewer=personalAccount?.handle;
 let load=async()=>{let v=++version;if(!photoCataloguePromise)photoCataloguePromise=(async()=>{let combined=[];for(let category of ['official','custom','hololive']){$('personalScoreKind').value=category;if(personalScoreCatalogKind!==category)await loadPersonalScorePicker();combined.push(...personalScoreCatalog.map(c=>({...c,photoKind:category})));}return combined;})().catch(error=>{photoCataloguePromise=null;throw error;});let combined=await photoCataloguePromise;if(v!==version)return;available=combined;filter();};let photoKey=c=>c.photoKind+':'+String(c.id);matches.onchange=()=>{let c=available.find(x=>photoKey(x)===matches.value);if(c)kind.value=c.photoKind;};
 var coopEvidence=document.createElement('textarea');coopEvidence.placeholder='Other players: difficulty and total notes (one per line, e.g. EXPERT 969)';coopEvidence.hidden=source.value!=='Co-op';if(source.value==='Co-op'){let pairs=[];for(let line of recognized.split(String.fromCharCode(10))){let m=line.trim().match(/^(EASY|NORMAL|HARD|EXPERT|MASTER|APPEND) +([0-9]{3,4})$/i);if(m)pairs.push(m[1].toUpperCase()+' '+m[2]);}coopEvidence.value=Array.from(new Set(pairs)).join(String.fromCharCode(10));}coopEvidence.style.setProperty('display','none','important');source.addEventListener('change',()=>{coopEvidence.hidden=source.value!=='Co-op';filter();});
 let filter=()=>{let selected=matches.value;matches.replaceChildren();let empty=document.createElement('option');empty.value='';empty.textContent='Select song';matches.append(empty);let previous=matches.value;let suggestedIds=(geminiSuggestions[geminiPlayers.length&&username.value!==''?Number(username.value):0]||[]).map(c=>String(c.songId).startsWith('custom:')?String(c.songId):(/^m[0-9]{4,}$/.test(c.songId)?'hololive:':'official:')+String(c.songId));let q=search.hidden?'':search.value.trim().toLowerCase();let raw=recognized.normalize('NFKC').toLowerCase();let counts=labels.slice(0,5).map(k=>inputs[k].value);let n=counts.every(v=>v!=='')?counts.reduce((sum,v)=>sum+Number(v),0):0;search.hidden=n>0;for(let song of available.filter(x=>{let title=String(x.displayTitle||'').normalize('NFKC').toLowerCase();let known=Object.keys(personalScoreModes).map(d=>Number(x[d+'TotalNoteCount'])).filter(v=>v>0);let evidence=source.value==='Co-op'?coopEvidence.value.split(String.fromCharCode(10)).map(line=>line.trim().match(/^(EASY|NORMAL|HARD|EXPERT|MASTER|APPEND) +([0-9]+)$/i)).filter(Boolean):[];let compatible=evidence.every(m=>{let key=Object.keys(personalScoreModes).find(k=>personalScoreModes[k]===m[1].toUpperCase());let value=Number(x[key+'TotalNoteCount']);return !value||value===Number(m[2]);});return compatible&&(!n||!known.length||known.includes(n))&&(q?title.includes(q):title.length>=3&&raw.includes(title)||n>0&&known.includes(n));}).sort((a,b)=>{let x=suggestedIds.indexOf(photoKey(a)),y=suggestedIds.indexOf(photoKey(b));return (x<0?999:x)-(y<0?999:y);}).slice(0,100)){let opt=document.createElement('option');opt.value=photoKey(song);opt.textContent=window.xxSongTitles.pick(song);matches.append(opt);}if(Array.from(matches.options).some(o=>o.value===selected))matches.value=selected;};
 search.oninput=filter;coopEvidence.oninput=filter;kind.onchange=load;Object.values(inputs).forEach(input=>input.addEventListener('input',filter));await load();
 var autoStatus=document.createElement('p');section.append(autoStatus,proceed);
 var normalized=recognized.normalize('NFKC').toLowerCase();
 var titleMatches=available.filter(c=>{var t=String(c.displayTitle||'').normalize('NFKC').toLowerCase();return t.length>=3&&!(source.value==='Sonolus'&&t==='sekai')&&normalized.split(String.fromCharCode(10)).some(line=>line.trim()===t||(' '+line.replace(/[^\\p{L}\\p{N}]+/gu,' ')+' ').includes(' '+t+' '));});
 var diffMatches=Object.entries(personalScoreModes).filter(([key,name])=>normalized.split(String.fromCharCode(10)).some(line=>{var t=line.trim().toUpperCase();return t===name||t.startsWith(name+' ')&&/(?:[0-9]+|LV)/i.test(t.slice(name.length+1).trim());}));
 if(titleMatches.length===1){search.value=titleMatches[0].displayTitle;filter();if(!Array.from(matches.options).some(o=>o.value===photoKey(titleMatches[0]))){let option=document.createElement('option');option.value=photoKey(titleMatches[0]);option.textContent=window.xxSongTitles.pick(titleMatches[0]);matches.append(option);}matches.value=photoKey(titleMatches[0]);}var chartIdMatch=normalized.match(/#?(?:sekai-best|pjsekai)-([0-9]+)-[0-9]+-(easy|normal|hard|expert|master|append)/i);
 if(chartIdMatch){var byId=available.filter(c=>c.photoKind==='official'&&String(c.id)===chartIdMatch[1]);if(byId.length===1){titleMatches=byId;search.value=byId[0].displayTitle;diffMatches=Object.entries(personalScoreModes).filter(([key,name])=>name.toLowerCase()===chartIdMatch[2]);}}
 if(source.value==='Sonolus'&&inputs.Bad.value==='')inputs.Bad.value='0';if(/ALL PERFECT/i.test(recognized)&&inputs.Combo.value&&source.value!=='Ranked Match'&&source.value!=='Co-op'){inputs.Perfect.value=inputs.Combo.value;for(let k of ['Great','Good','Bad','Miss'])inputs[k].value='0';if(source.value==='Unknown')source.value='Project SEKAI';}if((/FULL[ _-]*COMBO/i.test(recognized)||inputs.Combo.value!==''&&inputs.Perfect.value!==''&&inputs.Great.value!==''&&Number(inputs.Combo.value)===Number(inputs.Perfect.value)+Number(inputs.Great.value))&&source.value!=='Co-op'&&source.value!=='Ranked Match'&&inputs.Perfect.value!==''&&inputs.Great.value!==''){for(let k of ['Good','Bad','Miss'])if(inputs[k].value==='')inputs[k].value='0';if(!inputs.Combo.value)inputs.Combo.value=String(Number(inputs.Perfect.value)+Number(inputs.Great.value));}refresh();filter();if(titleMatches.length===1){if(!Array.from(matches.options).some(o=>o.value===photoKey(titleMatches[0])))matches.add(new Option(window.xxSongTitles.pick(titleMatches[0]),photoKey(titleMatches[0])));matches.value=photoKey(titleMatches[0]);}
 if(titleMatches.length===1&&diffMatches.length===1&&dateInput.value&&(photoUrlInput.value.trim()||file.xxArchive)&&source.value!=='Co-op'&&!geminiPlayers.length&&source.value!=='Unknown'&&labels.every(k=>inputs[k].value!==''&&Number.isSafeInteger(Number(inputs[k].value))&&Number(inputs[k].value)>=0)){
  var candidate=titleMatches[0],diff=diffMatches[0],judgements=Object.fromEntries(labels.map(k=>[k.toLowerCase(),Number(inputs[k].value)]));
  kind.value=candidate.photoKind;var noteTotal=labels.slice(0,5).reduce((sum,k)=>sum+judgements[k.toLowerCase()],0);
  var archiveCreated=false,scoreSaved=false;try{var detail=await api('/api/songs?v=5&kind='+kind.value+'&row='+encodeURIComponent(candidate.row||2)+'&id='+encodeURIComponent(candidate.id));if(Number(detail[diff[0]+'TotalNoteCount'])===noteTotal&&noteTotal>0&&judgements.combo<=judgements.perfect+judgements.great&&viewer&&personalAccount?.handle===viewer){if(!photoUrlInput.value.trim()&&file.xxArchive){photoUrlInput.value=await file.xxArchive();archiveCreated=true;}if(personalAccount?.handle!==viewer)throw Error('Account changed.');var body={chart:detail.id,kind:kind.value,difficulty:diff[1],playedAt:new Date(dateInput.value).toISOString(),comment:'',importMethod:'photo',photoUrl:photoUrlInput.value.trim(),gameplaySource:source.value,...judgements};var saved=await api('/api/user/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});scoreSaved=true;personalScoreRecords.push(saved);photoScoresChanged=true;autoStatus.textContent='Imported automatically: '+window.xxSongTitles.pick(candidate)+' '+diff[1];proceed.disabled=true;}}
  catch(error){var cleanup='';if(archiveCreated&&!scoreSaved&&Number(error.status)>=400&&Number(error.status)<500&&Number(error.status)!==408){try{await file.xxArchive.rollback();photoUrlInput.value='';}catch(err){cleanup=' · '+err.message;}}autoStatus.textContent='Automatic import unavailable: '+String(error.message||error)+cleanup;}
 }
 if(source.value==='Co-op'||geminiPlayers.length)await scanPlayers();section.dataset.photoCompleteness=String(labels.filter(k=>inputs[k].value!=='').length+Number(source.value!=='Unknown')+Number(Boolean(matches.value))+Number(Boolean(dateInput.value)));Array.from(results.children).sort((a,b)=>Number(b.dataset.photoCompleteness||0)-Number(a.dataset.photoCompleteness||0)).forEach(el=>results.append(el));proceed.onclick=async()=>{if(!viewer||personalAccount?.handle!==viewer){feedback.textContent='Account changed. Reopen import.';return;}if(source.value==='Unknown'){feedback.textContent='Select the gameplay source.';return;}if((source.value==='Co-op'||geminiPlayers.length)&&!coopVerified.checked){feedback.textContent='Select your player first.';return;}let song=available.find(x=>photoKey(x)===matches.value);if(!song){feedback.textContent='Select a song first.';return;}if(labels.some(k=>inputs[k].value===''||!Number.isSafeInteger(Number(inputs[k].value))||Number(inputs[k].value)<0)){feedback.textContent='Complete all judgement fields.';return;}kind.value=song.photoKind;let values=Object.fromEntries(labels.map(k=>[k,inputs[k].value]));if($('personalScoreKind').value!==kind.value||personalScoreCatalogKind!==kind.value){$('personalScoreKind').value=kind.value;await loadPersonalScorePicker();}await window.xxGalleryAddScore(song,kind.value);if(!$('personalScoreDialog').open)return;var detectedDiff=diffMatches.length===1?diffMatches[0][0]:null;if(detectedDiff&&Array.from($('personalScoreDiff').options).some(o=>o.value===detectedDiff)){$('personalScoreDiff').value=detectedDiff;$('personalScoreDiff').onchange();}for(let k of labels)$('personalScore'+k).value=values[k];personalScoreAutoCombo=false;$('personalScoreDate').value=dateInput.value;$('personalScoreComment').value='';$('personalScoreForm').dataset.gameplaySource=source.value;$('personalScoreForm').dataset.importMethod='photo';$('personalScoreForm').dataset.photoUrl=photoUrlInput.value.trim();$('personalScoreForm').xxArchive=file.xxArchive||null;validatePersonalScoreInput('');$('personalScoreDiff').addEventListener('change',()=>{if(!$('personalScoreDialog').open)return;for(let k of labels)$('personalScore'+k).value=values[k];personalScoreAutoCombo=false;validatePersonalScoreInput('');},{once:true});};}finally{bitmap.close();}}catch(error){output.hidden=false;output.textContent='Recognition failed: '+String(error.message||error);}finally{image.width=image.height=1;}
 })(file);}
 }finally{if(photoOcrWorker)await photoOcrWorker.terminate().catch(()=>{});if(photoScoresChanged)renderPersonalScores();}
};
$('personalImportRanked').onclick=()=>runScoreImport('ranked');
$('personalImportSonolus').onclick=()=>runScoreImport('sonolus');
$('personalImportScp').onclick=()=>{if(personalImportJob?.source==='scp'){personalImportJob.cancelled=true;personalImportJob.xhr?.abort();$('personalImportStatus').textContent='Pausing…';renderScoreImportControls();}else if(!personalImportJob)$('personalScpFile').click()};
$('personalScpFile').onchange=async function(){
 var input=this,file=input.files?.[0];if(!file||personalImportJob){input.value='';return;}
 var viewer=personalAccount?.handle,status=$('personalImportStatus');
 if(!viewer){input.value='';return;}
 if(!/\.scp$/i.test(file.name)||file.size>200*1024*1024){input.value='';status.textContent='Select an SCP file up to 200 MB.';return;}
 var job={source:'scp',viewer,cancelled:false};personalImportJob=job;renderScoreImportControls();status.textContent='Uploading SCP…';
 var result={added:0,updated:0,unchanged:0,rejected:0,reasons:[]},doneCount=0,refreshScores=false,flushScpCheckpoint=null;
 try{
 ${scpBatchScript}
 status.textContent='Checking SCP file…';
 // Hash every byte in bounded chunks to avoid allocating the entire archive on mobile.
 const hashes=[];
 for(let pos=0;pos<file.size;pos+=4*1024*1024){
  if(job.cancelled||personalAccount?.handle!==viewer)throw Error('Import paused. Select the same file to resume.');
  const digest=await crypto.subtle.digest('SHA-256',await file.slice(pos,pos+4*1024*1024).arrayBuffer());
  hashes.push(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''));
 }
 const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(file.size+':'+hashes.join('')))),v=>v.toString(16).padStart(2,'0')).join('');
 const checkpointKey='xx.scp.resume.v1.'+viewer+'.'+fingerprint;
 try{const saved=JSON.parse(localStorage.getItem(checkpointKey)||'null');if(saved&&Number.isSafeInteger(saved.next)&&saved.next>=0&&saved.result){doneCount=saved.next;result=saved.result;}}catch{}
 var lastCheckpoint=0;function checkpoint(force=false){if(!force&&Date.now()-lastCheckpoint<1000)return;try{localStorage.setItem(checkpointKey,JSON.stringify({name:file.name,next:doneCount,result}));lastCheckpoint=Date.now();}catch{}}flushScpCheckpoint=checkpoint;
 const archive=await openScpBatches(file),overall=archive.total;
 const keys=['added','updated','unchanged','rejected'];
 if(doneCount>overall||!keys.every(k=>Number.isSafeInteger(result[k])&&result[k]>=0)||keys.reduce((sum,k)=>sum+result[k],0)!==doneCount||!Array.isArray(result.reasons)){doneCount=0;result={added:0,updated:0,unchanged:0,rejected:0,reasons:[]};}
 var bar=$('scpProgress');bar.hidden=false;bar.max=Math.max(1,overall);bar.value=doneCount;bar.setAttribute('aria-label','SCP upload');
 status.textContent=doneCount?'Resuming from replay '+(doneCount+1)+'…':'Reading SCP…';
 const active=()=>!job.cancelled&&personalAccount?.handle===viewer;
 const transient=message=>Object.assign(Error(message),{retryable:true});
 async function upload(batch){
  if(!active())throw Error('Import paused. Select the same file to resume.');
  const base=batch.start;let committed=0,last={added:0,updated:0,unchanged:0,rejected:0,reasons:[]};
  function commit(event,count){
   if(!active())throw Error('Import paused. Select the same file to resume.');
   if(!Number.isSafeInteger(count)||count<committed||count>batch.count||!keys.every(k=>Number.isSafeInteger(event[k])&&event[k]>=last[k])||keys.reduce((sum,k)=>sum+event[k],0)!==count||!Array.isArray(event.reasons)||event.reasons.length!==event.rejected)throw transient('Invalid SCP progress response.');
   for(const k of keys)result[k]+=event[k]-last[k];
   result.reasons.push(...event.reasons.slice(last.reasons.length));last=event;committed=count;doneCount=base+count;checkpoint();bar.value=doneCount;
  }
  status.textContent='Uploading · '+base+'/'+overall+' replays';
  await new Promise((resolve,reject)=>{
   const xhr=new XMLHttpRequest();job.xhr=xhr;let offset=0,complete=false;
   xhr.open('POST','/api/user/scores?import=scp&progress=1');
   xhr.setRequestHeader('Content-Type','application/octet-stream');xhr.timeout=180000;
   xhr.ontimeout=()=>reject(transient('SCP batch timed out.'));
   xhr.upload.onprogress=e=>{if(active())status.textContent='Uploading · '+Math.floor(100*e.loaded/(e.total||batch.body.size||1))+'% · '+base+'/'+overall+' replays';};
   xhr.upload.onload=()=>{if(active()){bar.setAttribute('aria-label','Processing replays');status.textContent='Processing · '+base+'/'+overall;}};
   function consume(final){
    if(xhr.status===413||xhr.status===429||xhr.status>=500)throw transient('SCP server error (HTTP '+xhr.status+').');
    if(xhr.status>=400)throw Error('Import rejected (HTTP '+xhr.status+').');
    const data=xhr.responseText,end=final?data.length:data.lastIndexOf('\\n')+1;
    if(end<=offset)return;
    for(const line of data.slice(offset,end).split('\\n')){
     if(!line.trim())continue;let event;
     try{event=JSON.parse(line)}catch{throw transient('Missing final response.');}
     if(event.type==='error')throw Object.assign(Error(event.message||'SCP import failed.'),{retryable:event.retryable===true});
     if(event.type==='complete'||(!event.type&&event.added!=null)){commit(event,batch.count);complete=true;}
     if(event.type==='progress'&&active()){
      if(event.confirmed===true)commit(event,event.processed);
      bar.value=Math.max(doneCount,base+Math.min(batch.count,Number(event.processed)||0));
      status.textContent='Importing · '+bar.value+'/'+overall+' · '+(result.added+result.updated)+' saved · '+result.unchanged+' unchanged · '+result.rejected+' rejected';
     }
    }
    offset=end;
   }
   xhr.onprogress=()=>{try{consume(false)}catch(error){reject(error);xhr.abort()}};
   xhr.onload=()=>{try{consume(true);if(!complete&&committed!==batch.count)throw transient('Missing final response.');resolve()}catch(error){reject(error)}};
   xhr.onerror=xhr.onabort=()=>reject(transient('SCP connection interrupted.'));
   xhr.send(batch.body);
  }).finally(()=>{job.xhr=null});
 }
 async function individual(batch,alreadyFailed=false){
  let error;
  for(let attempt=alreadyFailed?1:0;attempt<2;attempt++){
   if(!active())throw Error('Import paused. Select the same file to resume.');
   if(attempt)await new Promise(r=>setTimeout(r,1000));
   try{await upload(batch);return;}
   catch(e){if(!active()||!e.retryable)throw e;if(doneCount>=batch.start+1){return;}error=e;}
  }
  throw Error('Server unavailable while importing replay '+(batch.start+1)+'. Select the same file to resume without skipping it. '+error.message);
 }
 for await(const batch of archive.batches(40,doneCount)){
  try{await upload(batch);checkpoint(true);}
  catch(error){
   if(!active()||!error.retryable)throw error;
   if(doneCount>=batch.start+batch.count)continue;
   if(batch.count===1){await individual(batch,true);continue;}
   status.textContent='Recovering · '+doneCount+'/'+overall+' replays';
   for await(const sub of archive.batches(1,doneCount,batch.start+batch.count))await individual(sub);
  }
 }
 try{localStorage.removeItem(checkpointKey);}catch{}
 if(personalAccount?.handle===viewer){status.textContent='Import complete · '+result.added+' added · '+result.updated+' updated · '+result.unchanged+' unchanged · '+result.rejected+' rejected'+(result.reasons?.length?' · '+result.reasons.join(' | '):'');refreshScores=true;}
 }catch(e){if(flushScpCheckpoint&&doneCount)flushScpCheckpoint(true);if(personalAccount?.handle===viewer)status.textContent=(doneCount?doneCount+' replays processed · ':'')+(e.message||'SCP import failed.')+(result.reasons.length?' · '+result.reasons.join(' | '):'');
 if(doneCount&&personalAccount?.handle===viewer)refreshScores=true;}
 finally{input.value='';if(personalImportJob===job){$('scpProgress').hidden=true;personalImportJob=null;}renderScoreImportControls();if(refreshScores&&personalAccount?.handle===viewer)void loadPersonalScores(true);}
};
$('personalScoreOpen').onclick=function(){$('personalScorePicker').classList.toggle('hidden');var open=!$('personalScorePicker').classList.contains('hidden');this.textContent=open?'−':'+';this.setAttribute('aria-expanded',String(open));this.setAttribute('aria-label',open?'Close score catalog':'Add scores');if(open){if(!personalScoreCatalog.length)loadPersonalScorePicker();if(!personalImportJob)refreshRankedImport();renderScoreImportControls();}};

$('personalScoreKind').onchange=()=>{renderScoreImportControls();loadPersonalScorePicker();};
$('personalScoreFilter').onchange=function(){this.dataset.diff=this.value;personalScoreSearch();};
$('personalScoreSearch').oninput=personalScoreSearch;
$('personalScoreClose').onclick=()=>$('personalScoreDialog').close();
$('personalScoreSong').onchange=async function(){var version=++personalScoreVersion,s=personalScoreCatalog.find(x=>String(x.id)===$('personalScoreSong').value);personalScoreChart=null;var submit=$('personalScoreForm').querySelector('button[type=submit]');submit.disabled=true;$('personalScoreDiff').replaceChildren();if(!s)return;try{var detail=await api('/api/songs?v=5&kind='+$('personalScoreKind').value+'&row='+encodeURIComponent(s.row||2)+'&id='+encodeURIComponent(s.id));if(version!==personalScoreVersion)return;personalScoreChart=detail;Object.keys(personalScoreModes).filter(d=>Number(detail[d+'TotalNoteCount'])>0&&Number(detail[d+'PlayLevel'])>0).forEach(function(d){var opt=make('option','',personalScoreModes[d]+' Lvl.'+detail[d+'PlayLevel']);opt.value=d;$('personalScoreDiff').appendChild(opt);});$('personalScoreDiff').onchange();if(!$('personalScoreDiff').options.length)setStatus($('personalScoreDialogStatus'),'No playable difficulty with note count.','error');}catch(e){if(version===personalScoreVersion)setStatus($('personalScoreDialogStatus'),e.message,'error');}};
function personalScoreInputFields(){return Object.fromEntries(['Perfect','Great','Good','Bad','Miss','Combo'].map(k=>[k.toLowerCase(),$('personalScore'+k)]));}
function validatePersonalScoreInput(changed){var d=$('personalScoreDiff').value,n=Number(personalScoreChart&&personalScoreChart[d+'TotalNoteCount'])||0,submit=$('personalScoreForm').querySelector('button[type=submit]');if(!n){submit.disabled=true;return false;}if(changed==='combo')personalScoreAutoCombo=false;var result=personalScoreSyncInputs(n,personalScoreInputFields(),changed,personalScoreAutoCombo);submit.disabled=!result.valid;setStatus($('personalScoreDialogStatus'),result.valid?'':'Check note totals and combo (0–'+Math.max(0,result.max)+').',result.valid?'':'error');return result.valid;}
$('personalScoreDiff').onchange=function(){var d=$('personalScoreDiff').value,n=Number(personalScoreChart&&personalScoreChart[d+'TotalNoteCount'])||0;$('personalScoreNotes').textContent=n?n+' notes':'';personalScoreAutoCombo=true;validatePersonalScoreInput('great');};
for(var [key,input] of Object.entries(personalScoreInputFields())){let k=key;input.oninput=()=>validatePersonalScoreInput(k);}

$('personalScoreForm').onsubmit=async function(e){e.preventDefault();if(!personalScoreChart||!validatePersonalScoreInput(''))return;var d=$('personalScoreDiff').value;if(!personalScoreModes[d])return;var body={chart:personalScoreChart.id,kind:$('personalScoreKind').value,replayUrl:$('personalScoreReplay').value,difficulty:personalScoreModes[d],comment:$('personalScoreComment').value,gameplaySource:e.currentTarget.dataset.gameplaySource,importMethod:e.currentTarget.dataset.importMethod,photoUrl:e.currentTarget.dataset.photoUrl};['Combo','Perfect','Great','Good','Bad','Miss'].forEach(k=>body[k.toLowerCase()]=Number($('personalScore'+k).value));if($('personalScoreDate').value)body.playedAt=new Date($('personalScoreDate').value).toISOString();var button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;var form=e.currentTarget,archiveCreated=false,scoreSaved=false,owner=personalAccount?.handle;try{if(!body.photoUrl&&form.xxArchive){body.photoUrl=await form.xxArchive();form.dataset.photoUrl=body.photoUrl;archiveCreated=true;}if(personalAccount?.handle!==owner)throw Error('Account changed.');var score=await api('/api/user/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});scoreSaved=true;personalScoreRecords.push(score);renderPersonalScores();setStatus($('personalScoreStatus'),'Score recorded.','success');$('personalScoreDialog').close();}catch(err){var cleanup='';if(archiveCreated&&!scoreSaved&&Number(err.status)>=400&&Number(err.status)<500&&Number(err.status)!==408){try{await form.xxArchive.rollback();delete form.dataset.photoUrl;}catch(error){cleanup=' · '+error.message;}}setStatus($('personalScoreDialogStatus'),err.message+cleanup,'error');}finally{button.disabled=false;}};
function loadPersonalAccount(){return api('/api/user/account').then(async a=>{if(personalAccount?.handle!==a.handle)favoriteVocalistSelection.clear();personalSettingsReady=false;personalAccount=a;setPlayer(a.handle,a.displayName,state.playerData);if(a.settings){var localTheme=localStorage.getItem('xx_theme_user'),localColor=localStorage.getItem('xx_color_user');restorePersonalDeviceSettings(a.settings.device);var saved=a.settings.device||{};applyTheme(localTheme||saved.xx_theme_user||saved.xx_theme||a.settings.theme||state.theme,localColor||saved.xx_color_user||saved.xx_color||a.settings.color||state.color);window.xxRestoreCatalogControls?.();}await restoreFavoriteCategory(a.handle);renderFavoriteVocalistFilters();renderPersonalAccount();$('sorterDefaultVersion').value=sorterDefault();$('sbSonolusSource').value=localStorage.getItem('xx.sonolus.source')==='sekai'?'sekai':'sbuga';personalSettingsSnapshot=JSON.stringify(personalDeviceSettings());personalSettingsReady=true;loadPersonalHome();loadPersonalScores();loadFavoriteOverview();}).catch(e=>console.error(e));}
async function switchAdminPlayer(handle){try{await api('/api/auth/sub',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:handle})});location.reload();}catch(e){setStatus($('userDirectoryStatus'),e.message,'error');alert(e.message);}}
function checkAdminSession(){
return api('/api/auth/session',{cache:'no-store'}).then(data=>{
sessionChecking=false;if(!data.handle){clearPlayer();return false;}
state.admin=!!data.admin;syncDirectoryAdminControls();
if(data.sub){var banner=make('div','xx-sub-banner'),exit=make('button','button small','Return to admin');exit.type='button';exit.onclick=()=>switchAdminPlayer('');banner.append(make('span','','Connected as '+data.name+' · '+data.handle),exit);$('topbar').querySelector('.xx-sub-banner')?.remove();$('topbar').append(banner);$('topbar').classList.add('has-admin-sub');}
state.adminToken=state.admin?'discord-session':'';
setPlayer(data.handle,data.name,null);
loadPersonalAccount();
if(state.admin)loadAdminDashboard();
if(state.page==='settings')loadPlayerProfile();
finishLogin();
return state.admin;
}).catch(err=>{state.admin=false;syncDirectoryAdminControls();state.adminToken='';if(err.status===401||err.status===403){sessionChecking=false;clearPlayer();}else{sessionChecking=true;updateHeader();setTimeout(checkAdminSession,3000);}return false;});
}

${mediaUIScript}
const resetImageGestures=installImageGestures($('imageLightboxImg').parentElement,$('imageLightboxImg'));
function openImageLightbox(src,alt='',fallback=''){
 if(!src)return;
 const image=$('imageLightboxImg');image.onerror=fallback&&fallback!==src?()=>{image.onerror=null;image.src=fallback}:null;image.src=src;image.alt=typeof alt==='string'?alt:'';
 if(!$('imageLightbox').open)$('imageLightbox').showModal();
 resetImageGestures();
}
window.xxOpenImageLightbox=openImageLightbox;
$('imageDownload').onclick=()=>window.xxDownloadMedia(mediaURL($('imageLightboxImg')),$('imageLightboxImg').alt);
$('imageCopyURL').onclick=async()=>window.xxMediaNotice(await window.xxCopyText(mediaURL($('imageLightboxImg')))?'Image URL copied':'Could not copy image URL');
$('imageLightboxClose').addEventListener('click',()=>$('imageLightbox').close());
$('imageLightbox').addEventListener('close',resetImageGestures);

function renderPosts(){
window.xxTrackNews?.(state.posts);
var announcements=$('announcementList');$('updatesPanel').before($('announcementsPanel'));$('updatesPanel').after($('judgmentChangesPanel'));announcements.replaceChildren();var latest=state.posts.filter(p=>p.category==='announcements').sort((a,b)=>(Date.parse(b.time)||Number(b.time)||0)-(Date.parse(a.time)||Number(a.time)||0))[0];if(latest){var card=make('button','home-announcement');card.type='button';card.append(make('strong','',latest.title||'Untitled'),make('small','',dateText(latest.time)));window.xxHighlightNews?.(card,latest);card.onclick=()=>openPost(latest);announcements.append(card)}$('announcementsPanel').hidden=!latest;
var list=$('postList');
var visible=state.posts.filter(p=>state.filter==='all'||p.category===state.filter);
list.textContent='';
$('postTotal').textContent=visible.length+(visible.length===1?' post':' posts');
if(!visible.length){
list.appendChild(make('div','empty-state','There are no posts in this category.'));
return;
}
visible.forEach(post=>{
var card=make('article','post-card');window.xxHighlightNews?.(card,post);
var meta=make('div','post-meta');
meta.appendChild(make('span','category-label',LABELS[post.category]||'Post'));
meta.appendChild(make('span','post-date',post.pinned?'PINNED':dateText(post.time)));
card.appendChild(meta);
if(post.image){
var img=make('img','post-image');
img.src=post.image+(post.image.includes('?')?'&':'?')+'v='+encodeURIComponent(post.time||'');
img.alt='';
img.loading='lazy';
img.onerror=()=>img.remove();
card.appendChild(img);
}
card.appendChild(make('h2','post-title',post.title||'Untitled'));
card.appendChild(make('p','post-description',post.description||''));
var footer=make('div','post-footer');
footer.appendChild(make('span','post-author',post.author||'XX!'));
var open=make('button','post-open','Read more');
open.type='button';
open.addEventListener('click',e=>{e.stopPropagation();openPost(post);});
footer.appendChild(open);
card.appendChild(footer);
if(state.admin){
var actions=make('div','post-actions');
var edit=make('button','button small','Edit');
edit.type='button';
edit.addEventListener('click',e=>{e.stopPropagation();openPostEditor(post);});
var del=make('button','button danger small','Delete');
del.type='button';
del.addEventListener('click',e=>{e.stopPropagation();deletePost(post);});
actions.append(edit,del);
card.appendChild(actions);
}
card.addEventListener('click',e=>{
if(!e.target.closest('button'))openPost(post);
});
list.appendChild(card);
});
}

var cfUsageData=null,cfUsageGroups={},cfUsageGeneration=0;
function renderCfUsageBreakdown(){
var mode=$('cfUsageMode').querySelector('[aria-pressed="true"]').dataset.mode,root=$('cfUsageBreakdown');root.textContent='';
if(!cfUsageData){root.textContent='Press Refresh to load usage.';return;}
var data=mode==='workers'?cfUsageData.workers:cfUsageGroups[mode];
if(!data){root.textContent='Breakdown unavailable.';return;}
if(data.error||data.message){root.textContent=data.error||data.message;return;}
var rows=mode==='workers'?data:(data.calculations||[]).flatMap(function(c){return Array.isArray(c.aggregates)?c.aggregates:Array.isArray(c.results)?c.results:[c];});
if(mode==='endpoints'&&Array.isArray(data.workers)){rows=data.workers.flatMap(function(w){return (w.calculations||[]).flatMap(function(c){return Array.isArray(c.aggregates)?c.aggregates:Array.isArray(c.results)?c.results:[c];}).map(function(row){return Object.assign({},row,{cfWorker:w.worker});});});data.workers.filter(function(w){return w.error;}).forEach(function(w){root.append(make('p','muted',w.worker+': '+w.error));});}
if(!rows.length){if(!root.children.length)root.textContent='No retained data.';return;}
function cfCount(row){return Number(row.requests??row.value??row.count??row.result);}
function cfLabel(v){if(v&&typeof v==='object'){if(v.value!=null)return cfLabel(v.value);return Object.values(v).map(cfLabel).filter(Boolean).join(' / ');}return v==null?'':String(v);}
rows.slice().sort(function(a,b){return cfCount(b)-cfCount(a);}).forEach(function(row){var group=row.group||row.groupBy||row.dimensions||row.groups||{};var name=row.name||cfLabel(group);var count=cfCount(row);if(!name||!Number.isFinite(count))return;var line=make('button','','');line.type='button';line.style.cssText='display:flex;width:100%;text-align:left;justify-content:space-between;gap:8px;padding:8px 0;overflow-wrap:anywhere;background:transparent;border:0;color:inherit;cursor:pointer';var label=make('span','',name);if(mode==='users'&&state.admin){publicDirectory().then(function(users){var user=users.find(function(u){return String(u.handle)===String(name);});var display=String(user?.displayName||'').trim();if(display&&display!==String(name)&&label.isConnected&&state.admin)label.textContent=name+' · '+display;}).catch(function(){});}if(mode==='countries'&&/^[A-Z]{2}$/.test(name)){var flag=document.createElement('img');flag.src='https://osu.ppy.sh/assets/images/flags/'+Array.from(name).map(function(c){return (127397+c.charCodeAt(0)).toString(16);}).join('-')+'.svg';flag.alt=name;flag.title=name;flag.style.cssText='width:28px;height:20px;object-fit:contain;vertical-align:middle';flag.onerror=function(){label.textContent=name;};label.textContent='';label.append(flag);}if(mode==='endpoints'||mode==='workers'){var worker=mode==='workers'?name:(row.cfWorker||data.worker);var colors={'xx':'var(--accent)','xx-cloudflare':'#f48120','axxia163292':'#a8d8a8'};label.style.color=colors[worker]||'inherit';if(mode==='endpoints'&&worker)label.title=worker;}line.append(label,make('strong','',count.toLocaleString('en-US')));line.title=mode==='users'?'Open user profile':'Copy raw JSON';line.addEventListener('click',async function(){if(mode==='users'){const handle=String(name);if(!/^[0-9]{1,24}$/.test(handle))return;const users=await publicDirectory().catch(()=>[]);if(!users.some(u=>String(u.handle)===handle))return;history.pushState({xxProfile:true},'','/profile/'+handle);showPublicPlayer(handle);return;}try{await navigator.clipboard.writeText(JSON.stringify(row));line.title='Copied';}catch{line.title='Copy failed';}});root.append(line);});
if(!root.children.length)root.textContent='Cloudflare returned an unsupported breakdown format.';
}
$('cfUsageMode').addEventListener('click',function(e){var button=e.target.closest('button[data-mode]');if(!button)return;this.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b===button));});renderCfUsageBreakdown();});
var cfStorage=false,cfService='workers',cfServicePending=new Map();
function cfBytes(bytes){var n=Number(bytes),units=['B','KB','MB','GB','TB'],i=0;while(n>=1000&&i<units.length-1){n/=1000;i++;}return n.toLocaleString('en-US',{maximumFractionDigits:2})+' '+units[i];}
function cfR2Tree(bucket,prefix,label,size){
 var node=make('details'),head=make('summary'),body=make('div');node.style.cssText='padding:8px 0;border-bottom:1px solid var(--line)';head.style.cssText='cursor:pointer;overflow-wrap:anywhere';head.append(make('span','',label),make('strong','',size==null?'':' · '+cfBytes(size)));body.style.cssText='padding-left:12px';node.append(head,body);
 var loaded=false,busy=false,cursor=null;
 async function page(){if(busy)return;busy=true;var status=make('p','muted','Loading…');body.append(status);try{
 var data=await api('/api/admin/r2-tree?bucket='+encodeURIComponent(bucket)+'&prefix='+encodeURIComponent(prefix)+(cursor?'&cursor='+encodeURIComponent(cursor):''),{timeout:20000});
 if(data.error)throw Error(data.error);
 for(var folder of data.folders||[])body.append(cfR2Tree(bucket,folder,folder.slice(prefix.length),null));
 for(var file of data.files||[]){var line=make('div');line.style.cssText='display:flex;justify-content:space-between;gap:8px;padding:5px 0;font-size:12px;overflow-wrap:anywhere';line.append(make('span','',file.key.slice(prefix.length)),make('strong','',cfBytes(file.size)));body.append(line);}
 cursor=data.cursor;loaded=true;if(cursor){var more=make('button','button small','Load more');more.onclick=()=>{more.remove();page();};body.append(more);}else if(!body.children.length)body.append(make('p','muted','Empty folder'));
 }catch(e){var retry=make('button','button small','Retry');retry.onclick=()=>{retry.remove();page();};body.append(make('p','muted',e.message||'Unable to list files'),retry);}finally{status.remove();busy=false;}}
 node.addEventListener('toggle',()=>{if(node.open&&!loaded&&!busy)page();});return node;
}
async function loadCfService(force){
 var service=cfService+(cfStorage?'-storage':''),root=$('cfServiceData'),entry=null;
 if(service==='workers')return;
 root.textContent='Loading usage…';
 try{
 {
 if(!cfServicePending.has(service)){var pending=api('/api/admin/cloudflare-usage?mode='+service,{timeout:20000,cache:'no-store'}).then(data=>{var entry={time:Date.now(),data};return entry;}).finally(()=>cfServicePending.delete(service));cfServicePending.set(service,pending);}
 entry=await cfServicePending.get(service);
 }
 if(cfService+(cfStorage?'-storage':'')!==service)return;
 var data=entry.data;root.replaceChildren();if(data.error)throw Error(data.error);
 function metric(label,value,limit){
  var block=make('div');block.style.cssText='margin:12px 0';
  var heading=make('div','muted',label);heading.style.fontSize='12px';
  var storage=service.endsWith('-storage');var number=make('div','',storage?Number(value).toFixed(2)+' GB':Number(value).toLocaleString('en-US'));if(storage&&limit){var quota=make('span','muted',' / '+limit+' GB');quota.style.cssText='font-size:16px;font-weight:600';number.append(quota);}number.style.cssText='font-size:32px;font-weight:900;color:#f48120;line-height:1.2';
  block.append(heading,number);
  if(limit){var bar=make('progress');bar.max=limit;bar.value=Math.min(value,limit);bar.style.cssText='width:100%;height:18px;display:block;appearance:none;border:0;border-radius:9px;accent-color:#f48120';var detail=make('div','muted',storage?(value/limit*100).toFixed(2)+'% used · '+Math.max(0,limit-value).toFixed(2)+' GB remaining':(value/limit*100).toFixed(2)+'% of '+limit.toLocaleString('en-US')+' free-tier quota');if(data.from&&data.reset){var elapsed=Date.now()-Date.parse(data.from),period=Date.parse(data.reset)-Date.parse(data.from);if(elapsed>0&&period>0){var forecast=make('div','',value*period/elapsed<=limit?'Within '+(service==='r2'?'monthly':'daily')+' limit':'Projected to exceed '+(service==='r2'?'monthly':'daily')+' limit');forecast.style.color=value*period/elapsed<=limit?'#168447':'#d97706';block.append(bar,detail,forecast);root.append(block);return;}}detail.style.fontSize='12px';block.append(bar,detail);}
  root.append(block);
 }
 function breakdown(rows){for(var item of rows.sort((a,b)=>b.value-a.value)){var line=make('div');line.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px';var label=make('span','',item.label);label.style.overflowWrap='anywhere';line.append(label,make('strong','',item.value.toLocaleString('en-US')));root.append(line);}}
 if(service.endsWith('-storage')&&Array.isArray(data.rows)){
 var r2=service==='r2-storage',rows=data.rows.map(row=>({label:row.dimensions?.bucketName||row.dimensions?.namespaceId||'Account',value:r2?Number(row.max?.payloadSize||0)+Number(row.max?.metadataSize||0):Number(row.max?.storedBytes||0),objects:row.max?.objectCount}));
 var total=rows.reduce((sum,row)=>sum+row.value,0),gb=total/1000000000;
 metric('Peak storage',gb,r2?10:5);
 for(var item of rows.sort((a,b)=>b.value-a.value)){if(r2&&['community','sonolus-assets'].includes(item.label)){root.append(cfR2Tree(item.label,'',item.label+(item.objects!=null?' · '+Number(item.objects).toLocaleString('en-US')+' objects':''),item.value));continue;}var line=make('div');line.style.cssText='display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px';line.append(make('span','',item.label+(item.objects!=null?' · '+Number(item.objects).toLocaleString('en-US')+' objects':'')),make('strong','',(item.value/1000000000).toFixed(3)+' GB'));root.append(line);}
 }else if(service==='r2'&&Array.isArray(data.rows)){
 var classA=0,classB=0,other=0;var rows=data.rows.map(row=>{var action=row.dimensions?.actionType||'Unknown',value=Number(row.sum?.requests||0);if(['PutObject','CopyObject','ListObjects','ListObjectsV2','ListMultipartUploads','ListParts','CreateMultipartUpload','CompleteMultipartUpload','UploadPart','UploadPartCopy','PutBucket','ListBuckets'].includes(action))classA+=value;else if(['GetObject','HeadObject','HeadBucket','GetBucketLocation'].includes(action))classB+=value;else other+=value;return {label:action+' · '+(row.dimensions?.bucketName||'Account'),value};});
 metric('Class A operations · monthly',classA,1000000);metric('Class B operations · monthly',classB,10000000);if(other)metric('Other operations · monthly',other);breakdown(rows);
 }else if(service==='durable'&&Array.isArray(data.rows)){metric('Requests · daily',data.rows.reduce((sum,row)=>sum+Number(row.sum?.requests||0),0),100000);}
 else if(service==='logs'){var aggregates=(data.calculations||[]).flatMap(c=>c.aggregates||[]);if(aggregates.length)metric('Retained events · today',aggregates.reduce((sum,row)=>sum+Number(row.value||0),0));else root.append(make('p','muted','No retained events returned.'));}
 var meta=make('div','muted');meta.style.cssText='font-size:12px;margin-top:12px';meta.textContent=(data.reset?'Resets '+new Date(data.reset).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})+' · 00:00 UTC · ':'')+(service==='logs'?'Retained events, not ingestion quota':data.source||'Cloudflare analytics');root.append(meta);

 }catch(e){if(cfService+(cfStorage?'-storage':'')===service)root.textContent=e.message||'Analytics unavailable';}
}
$('cfStorageTabs').addEventListener('click',function(e){var button=e.target.closest('[data-storage]');if(!button)return;cfStorage=button.dataset.storage==='true';this.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));loadCfService(false);});
$('cfServiceTabs').addEventListener('click',function(e){var button=e.target.closest('[data-service]');if(!button)return;cfService=button.dataset.service;cfStorage=false;$('cfStorageTabs').hidden=cfService==='workers';$('cfStorageTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.storage==='false')));this.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b===button));b.style.background=b===button?'var(--accent)':'';b.style.color=b===button?'var(--surface)':'';});$('cfWorkersData').hidden=cfService!=='workers';$('cfServiceData').hidden=cfService==='workers';if(cfService!=='workers')loadCfService(false);});
$('cfUsageRefresh').addEventListener('click',async function(){
if(cfService!=='workers'){await loadCfService(true);return;}
var button=$('cfUsageRefresh'),generation=++cfUsageGeneration;button.disabled=true;$('cfUsageSummary').removeAttribute('data-count');$('cfUsageSummary').textContent='Loading...';
try{
var modes=['daily','endpoints','countries','methods','users'];
var combined=await api('/api/admin/cloudflare-usage?mode=all',{timeout:20000,cache:'no-store'});
var results=modes.map(mode=>combined[mode]||{error:'Unavailable'});
if(generation!==cfUsageGeneration)return;
var d=results[0];if(d.error||d.message||!Number.isFinite(d.used))throw new Error(d.error||d.message||'Usage unavailable');
cfUsageData=d;cfUsageGroups={};modes.slice(1).forEach(function(mode,i){cfUsageGroups[mode]=results[i+1];});
$('cfUsageSummary').setAttribute('data-count','');$('cfUsageSummary').textContent=d.used.toLocaleString('en-US');
$('cfUsageProgress').value=Math.min(100,d.percentage);
var detail=$('cfUsageDetails');detail.textContent='';
$('cfUsageRate').textContent=Math.round(d.rate).toLocaleString('en-US')+' requests / hour';$('cfUsageProgress').title=d.percentage.toFixed(2)+'% of '+String(d.limit)+' requests';
var forecast=make('p','',(d.withinDailyLimit?'Within daily limit':'Limit reached at '+new Date(d.estimatedLimitReached).toISOString().slice(11,16)+' UTC'));forecast.style.color=d.withinDailyLimit?'#168447':'#d97706';detail.append(forecast);
if(!d.withinDailyLimit&&Number.isFinite(d.lifespanSeconds)){var mins=Math.floor(d.lifespanSeconds/60);detail.append(make('p','','Remaining lifespan: '+Math.floor(mins/60)+'h '+mins%60+'m'));}
renderCfUsageBreakdown();
}catch(e){$('cfUsageSummary').removeAttribute('data-count');$('cfUsageSummary').textContent=e.message||'Cloudflare usage unavailable.';}finally{button.disabled=false;}
});

$('serverAssetsOpen').addEventListener('click',function(){
 var root=$('serverAssetsList');root.hidden=!root.hidden;if(root.hidden||root.children.length)return;
 for(var asset of [{id:'banner',name:'Server Banner',url:'/sonolus/server/banner'},{id:'icon',name:'Server Icon',url:'/sonolus/rooms/cover/XX'}]){
 (function(asset){var card=make('div','admin-entry'),preview=make('img'),info=make('div'),dimensions=make('div','muted'),size=make('div','muted'),status=make('div','status'),replace=make('button','button small','Replace'),input=make('input');
 preview.style.cssText='display:block;max-width:100%;max-height:180px;object-fit:contain;border-radius:8px';preview.onload=()=>dimensions.textContent=preview.naturalWidth+' × '+preview.naturalHeight+' px';preview.src=asset.url;input.type='file';input.accept='image/*';input.hidden=true;replace.type='button';replace.onclick=()=>input.click();info.append(make('strong','',asset.name),dimensions,size,replace,input,status);card.append(preview,info);root.append(card);
 var endpoint='/api/admin/server-assets/'+asset.id;api(endpoint).then(d=>size.textContent=d.size==null?'File unavailable':cfBytes(d.size)).catch(e=>status.textContent=e.message);
 input.onchange=async()=>{if(!input.files[0])return;replace.disabled=true;try{var bitmap=await createImageBitmap(input.files[0]),canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);bitmap.close();var blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Image conversion failed');var d=await api(endpoint,{method:'PUT',headers:{'Content-Type':'image/png'},body:blob});size.textContent=cfBytes(d.size);preview.src=asset.url+'?v='+Date.now();status.textContent='Updated';}catch(e){status.textContent=e.message||'Update failed';}finally{replace.disabled=false;input.value='';}};
 })(asset);}
});
function setHref(id,url){
var n=document.getElementById(id);
if(n)n.href=url||'#';
}
function showPostsError(message){
var list=$('postList');
list.textContent='';
var box=make('div','empty-state');
box.appendChild(make('strong','','Could not load updates'));
box.appendChild(document.createTextNode(message||'Please try again.'));
var retry=make('button','button small','Retry');
retry.type='button';
retry.addEventListener('click',function(){retry.disabled=true;loadPosts();});
box.appendChild(retry);
list.appendChild(box);
}
function loadPosts(){
if(!state.posts.length){
var list=$('postList');
list.textContent='';
list.appendChild(make('div','empty-state','Loading updates...'));
}
return api('/api/site',{timeout:8000}).then(data=>{
state.posts=Array.isArray(data.posts)?data.posts:[];
state.rooms=Array.isArray(data.rooms)?data.rooms:[];
if(data.settings){
setHref('discordNav',data.settings.discordUrl);
setHref('discordButton',data.settings.discordUrl);
if($('siteTitle'))$('siteTitle').value=data.settings.title||'';
if($('siteTagline'))$('siteTagline').value=data.settings.tagline||'';
if($('siteDescription'))$('siteDescription').value=data.settings.description||'';
if($('siteDiscord'))$('siteDiscord').value=data.settings.discordUrl||'';
}
renderPosts();
return data;
}).catch(err=>{
showPostsError(err&&err.message);
});
}
$('postFilters').addEventListener('click',e=>{
var b=e.target.closest('[data-filter]');
if(!b)return;
state.filter=b.getAttribute('data-filter')||'all';
document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));
renderPosts();
});
function openPost(post){
window.xxReadNews?.(post);
$('dialogCategory').textContent=LABELS[post.category]||'Post';
$('dialogTitle').textContent=post.title||'Untitled';
$('dialogDescription').textContent=post.description||'';
$('dialogMeta').textContent='';
if(post.author)$('dialogMeta').appendChild(make('span','',post.author));
var date=dateText(post.time);
if(date)$('dialogMeta').appendChild(make('span','',date));
var img=$('dialogImage');
if(post.image){
img.src=post.image+(post.image.includes('?')?'&':'?')+'v='+encodeURIComponent(post.time||'');
img.style.display='block';
}else{
img.removeAttribute('src');
img.style.display='none';
}
$('postDialog').showModal();
}
$('dialogImage').addEventListener('click',function(){
if(this.src)openImageLightbox(this.src);
});
$('dialogClose').addEventListener('click',()=>$('postDialog').close());
$('postDialog').addEventListener('click',e=>{if(e.target===$('postDialog'))$('postDialog').close();});

function openPostEditor(post){
if(!state.admin)return;
$('postEditorForm').reset();
$('postEditorId').value=post?post.id:'';
$('postEditorHeading').textContent=post?'Edit post':'Create post';
$('postEditorSave').textContent=post?'Save changes':'Publish post';
$('postEditorCategory').value=post?post.category:'announcements';
$('postEditorTitle').value=post?post.title:'';
$('postEditorDescription').value=post?post.description:'';
$('postEditorPreview').style.display='none';
$('postEditorPreview').removeAttribute('src');
$('postImageRemove').classList.toggle('hidden',!post||!post.image);
setStatus($('postEditorStatus'),'');
$('postEditorDialog').showModal();
}
$('createPostOpen').addEventListener('click',()=>openPostEditor(null));
$('postEditorClose').addEventListener('click',()=>$('postEditorDialog').close());
$('postEditorCancel').addEventListener('click',()=>$('postEditorDialog').close());
$('postEditorImage').addEventListener('change',function(){
var file=this.files&&this.files[0];
var preview=$('postEditorPreview');
if(!file){preview.style.display='none';return;}
if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
setStatus($('postEditorStatus'),'Choose a PNG, JPEG or WebP image.','error');
this.value='';
preview.style.display='none';
return;
}
preview.src=URL.createObjectURL(file);
preview.style.display='block';
});
$('postEditorForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var id=$('postEditorId').value;
var payload={
category:$('postEditorCategory').value,
title:$('postEditorTitle').value.trim(),
description:$('postEditorDescription').value.trim()
};
var b=$('postEditorSave');
b.disabled=true;
setStatus($('postEditorStatus'),id?'Saving changes...':'Publishing...',null,0);
var path=id?'/api/posts/'+encodeURIComponent(id):'/api/posts';
api(path,{
method:id?'PATCH':'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify(payload)
}).then(data=>{
var post=data.post||{};
var postId=post.id||id;
var file=$('postEditorImage').files&&$('postEditorImage').files[0];
if(!file||!postId)return null;
return fetch('/api/posts/'+encodeURIComponent(postId)+'/image',{
method:'PUT',
headers:{Authorization:'Bearer '+state.adminToken,'Content-Type':file.type},
body:file
}).then(r=>r.json().catch(()=>({})).then(result=>{
if(!r.ok)throw new Error(result.message||'Image upload failed.');
}));
}).then(loadPosts).then(()=>{
setStatus($('postEditorStatus'),'Saved.','success');
setTimeout(()=>$('postEditorDialog').close(),300);
}).catch(err=>setStatus($('postEditorStatus'),err.message||'Could not save post.','error')).finally(()=>b.disabled=false);
});
$('postImageRemove').addEventListener('click',function(){
if(!state.admin)return;
var id=$('postEditorId').value;
if(!id)return;
var b=this;
b.disabled=true;
fetch('/api/posts/'+encodeURIComponent(id)+'/image',{
method:'DELETE',
headers:{Authorization:'Bearer '+state.adminToken,Accept:'application/json'}
}).then(r=>{
if(!r.ok)throw new Error('Could not remove image.');
return loadPosts();
}).then(()=>{
$('postEditorPreview').style.display='none';
$('postImageRemove').classList.add('hidden');
setStatus($('postEditorStatus'),'Image removed.','success');
}).catch(err=>setStatus($('postEditorStatus'),err.message,'error')).finally(()=>b.disabled=false);
});
function deletePost(post){
if(!state.admin||!confirm('Delete "'+(post.title||'this post')+'"?'))return;
api('/api/posts/'+encodeURIComponent(post.id),{method:'DELETE'}).then(loadPosts).catch(err=>alert(err.message||'Could not delete post.'));
}

function buildTable(headers,rows){
var wrap=make('div','table-wrap');
var table=make('table','data-table');
var thead=make('thead');
var hr=make('tr');
headers.forEach(h=>hr.appendChild(make('th','',h)));
thead.appendChild(hr);
table.appendChild(thead);
var body=make('tbody');
rows.forEach(r=>body.appendChild(r));
table.appendChild(body);
wrap.appendChild(table);
return wrap;
}
function difficultyClass(difficulty){
var value=String(difficulty||'').toUpperCase();
if(value==='EASY')return 'diff-easy';
if(value==='NORMAL')return 'diff-normal';
if(value==='HARD')return 'diff-hard';
if(value==='EXPERT')return 'diff-expert';
if(value==='MASTER')return 'diff-master';
if(value==='APPEND')return 'diff-append';
return '';
}
function gradeClass(grade){
var g=String(grade||'').toUpperCase().trim();
if(g==='AP'||g==='ALL PERFECT')return 'grade-ap';
if(g==='FC'||g==='FULL COMBO')return 'grade-fc';
if(g==='CLEAR'||g==='PASS'||g==='C'||g==='B'||g==='A'||g==='S')return 'grade-clear';
if(g==='FAIL'||g==='FAILED'||g==='D'||g==='F')return 'grade-fail';
return '';
}
function attachJacket(img,p){
var url=resolveJacketUrl(p)||UNKNOWN_JACKET;
img.style.backgroundImage='url("'+UNKNOWN_JACKET+'")';
img.style.backgroundSize='cover';
img.style.backgroundPosition='center';
img.onload=function(){img.style.backgroundImage='none';};
img.alt='';
img.loading='lazy';
img.referrerPolicy='no-referrer';
var match=String(url).match(/jacket_s_([0-9]+)/i),officialId=match?String(Number(match[1])):String(p.songId||'');
if(match||p.source==='official'&&/^\\d+$/.test(officialId))window.xxSongCover.set(img,{id:officialId,jacketUrl:url},'official',UNKNOWN_JACKET);else{img.onerror=function(){img.onerror=null;img.src=UNKNOWN_JACKET;};img.src=url;}
return true;
}
function addPerformanceDetails(body,p,colSpan){
var tr=make('tr','performance-detail-row');
var td=make('td');
td.colSpan=colSpan||3;
var wrap=make('div','performance-detail');
var img=make('img','performance-detail-jacket');
if(attachJacket(img,p))wrap.appendChild(img);
var main=make('div','performance-detail-main');
var header=make('div','performance-detail-header');
header.appendChild(make('h4','performance-detail-title',p.title||'Unknown song'));
if(p.grade!==null&&p.grade!==undefined&&String(p.grade).trim()!==''){
header.appendChild(make('div','performance-grade '+gradeClass(p.grade),String(p.grade)));
}
main.appendChild(header);
var diffText=String(p.difficulty||'').toUpperCase().trim()||'Unknown';
main.appendChild(make('div','performance-detail-level '+difficultyClass(p.difficulty),diffText));
var dtLabel=longDateTimeText(p.playedAt);
if(dtLabel){
main.appendChild(make('div','performance-detail-meta',dtLabel));
}
wrap.appendChild(main);
td.appendChild(wrap);

var stats=make('div','performance-judgments');
[
['Perfect',p.perfect,false],
['Great',p.great,false],
['Good',p.good,false],
['Miss',p.miss,false],
['Combo',p.combo,true]
].forEach(item=>{
var box=make('div','judgment-stat'+(item[2]?' is-combo':''));
var val=make('strong','',item[1]===null||item[1]===undefined?'—':item[1]);
box.append(make('span','',item[0]),val);
stats.appendChild(box);
});
td.appendChild(stats);
tr.appendChild(td);
body.appendChild(tr);
}
function buildPerformanceTable(perfs,options){
options=options||{};
var showUser=!!options.showUser;
var fallbackHandle=options.fallbackHandle||'';
var headers=showUser?['PP','Constant','User','Song']:['PP','Constant','Song'];
var colSpan=headers.length;
var rows=[];
perfs.forEach((p,i)=>{
var tr=make('tr','performance-row');
tr.tabIndex=0;
tr.setAttribute('role','button');
tr.setAttribute('aria-expanded','false');
var pHandle=resolvePerfPlayerHandle(p,fallbackHandle);
if(showUser&&state.handle&&pHandle===state.handle)tr.classList.add('is-me');
var id=String(p.id||p.rank||i);
tr.appendChild(make('td','pp-stat',numberText(p.pp,1)));
var constCell=make('td');
var isAppend=String(p.difficulty||'').toUpperCase()==='APPEND';var is39s=String(p.constantSource||'').toLowerCase()==='39s';var constantDigits=isAppend&&!is39s?2:1;var constantValue=isAppend&&!is39s?p.rating:(p.baseConstant!==null&&p.baseConstant!==undefined?p.baseConstant:p.rating);constCell.appendChild(make('span','constant-badge '+difficultyClass(p.difficulty),numberText(constantValue,constantDigits)));
tr.appendChild(constCell);
if(showUser){
var uCell=make('td','performance-user-cell');
var uScroll=make('div','cell-scroll');
var pName=resolvePerfPlayerName(p,fallbackHandle);
if(pHandle&&pName!=='Player'&&pName!=='Unknown')state.playerNames[pHandle]=pName;
uScroll.append(rankedPlayerLink(pHandle,pName),make('span','player-handle',pHandle?'#'+pHandle:''));
uCell.appendChild(uScroll);
tr.appendChild(uCell);
}
var song=make('td');
var songWrap=make('div','performance-song');
var img=make('img','performance-jacket');
if(attachJacket(img,p))songWrap.appendChild(img);
var titleScroll=make('div','performance-song-title-scroll');
titleScroll.appendChild(make('span','performance-song-title',p.title||'Unknown song'));
songWrap.appendChild(titleScroll);
song.appendChild(songWrap);
tr.appendChild(song);
rows.push(tr);

var expanded=state.expandedPerformance===id;
if(expanded){
tr.setAttribute('aria-expanded','true');
var initTemp=make('tbody');
addPerformanceDetails(initTemp,p,colSpan);
if(initTemp.firstElementChild)rows.push(initTemp.firstElementChild);
}
tr.addEventListener('click',()=>{
state.expandedPerformance=state.expandedPerformance===id?'':id;
var next=tr.nextElementSibling;
if(next&&next.classList.contains('performance-detail-row'))next.remove();
if(state.expandedPerformance===id){
tr.setAttribute('aria-expanded','true');
var tempBody=make('tbody');
addPerformanceDetails(tempBody,p,colSpan);
if(tempBody.firstElementChild)tr.after(tempBody.firstElementChild);
}else{
tr.setAttribute('aria-expanded','false');
}
});
tr.addEventListener('keydown',e=>{
if(e.key==='Enter'||e.key===' '){e.preventDefault();tr.click();}
});
});
var wrap=make('div','performance-scroll');
var table=make('table','data-table performance-table'+(showUser?' has-user':''));
var thead=make('thead');
var hr=make('tr');
headers.forEach(h=>hr.appendChild(make('th','',h)));
thead.appendChild(hr);
table.appendChild(thead);
var body=make('tbody');
rows.forEach(r=>body.appendChild(r));
table.appendChild(body);
wrap.appendChild(table);
return wrap;
}
function renderPlayerProfile(data){
$('myPlayerPanel').classList.remove('hidden');
var c=$('myPlayerContent');
c.textContent='';
var resolvedName=(data.name&&data.name!=='Admin')?data.name:(state.playerName&&state.playerName!=='Admin'?state.playerName:'Player');
if(data.handle&&resolvedName!=='Player')state.playerNames[String(data.handle)]=resolvedName;
var h=make('h3','player-summary-name',resolvedName+'#'+data.handle);
h.replaceChildren(playerLink(data.handle,h.textContent));c.appendChild(h);
var perfs=Array.isArray(data.performances)?data.performances:[];
var stats=make('div','player-summary-grid');
[['Rank','#'+(data.rank||'—')],['!NDEX',intText(data.index)]].forEach(x=>{
var box=make('div','summary-stat');
box.append(make('span','',x[0]),make('strong','',x[1]));
stats.appendChild(box);
});
c.appendChild(stats);
if(perfs.length){
c.appendChild(buildPerformanceTable(perfs,{showUser:false,fallbackHandle:data.handle}));
}else{
c.appendChild(make('p','muted','No saved ranked performances.'));
}
}
function loadPlayerProfile(){
if(!state.handle){
$('myPlayerPanel').classList.add('hidden');
return Promise.resolve();
}
var season=$('rankSeason').value;
var query='handle='+encodeURIComponent(state.handle)+(season?'&season='+encodeURIComponent(season):'');
return fetch('/api/best-performances?'+query,{headers:{Accept:'application/json'}}).then(r=>r.json().catch(()=>({})).then(data=>{
if(!r.ok){$('myPlayerPanel').classList.add('hidden');return null;}
state.playerData=data;
if(data.name)state.playerNames[String(state.handle)]=data.name;
if(data.name&&data.name!=='Admin')state.playerName=data.name;
updateHeader();
renderPlayerProfile(data);
return data;
})).catch(()=>$('myPlayerPanel').classList.add('hidden'));
}

function loadSeasons(){
return api('/api/ranked/seasons').then(data=>{
state.seasons=Array.isArray(data.seasons)?data.seasons:[];
var select=$('rankSeason');
var previous=select.value;
select.textContent='';
if(!state.seasons.length){
select.appendChild(make('option','','Season'));
select.disabled=true;
return [];
}
select.disabled=false;
state.seasons.forEach(season=>{
var option=make('option','',season.label||season.id);
option.value=season.id;
select.appendChild(option);
});
var selected=state.seasons.some(s=>s.id===previous)?previous:state.seasons[0].id;
select.value=selected;
return state.seasons;
}).catch(err=>{
$('rankSeason').textContent='';
$('rankSeason').appendChild(make('option','','Season'));
$('rankSeason').disabled=true;
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state',err.message||'Could not load ranked seasons.'));
return [];
});
}
$('rankSeason').addEventListener('change',()=>{
state.expandedPerformance='';
loadRanking();
if(state.handle)loadPlayerProfile();
});
function fetchAllPages(endpoint,listKey){
var season=$('rankSeason').value;
var buildUrl=page=>{
var p=new URLSearchParams();
if(season)p.set('season',season);
p.set('page',String(page));
return endpoint+'?'+p.toString();
};
return api(buildUrl(1)).then(first=>{
var items=Array.isArray(first[listKey])?first[listKey].slice():[];
var pageCount=Math.max(1,Number(first.pageCount)||1);
if(pageCount<=1){
var out=Object.assign({},first);
out[listKey]=items;
return out;
}
var rest=[];
for(var page=2;page<=pageCount;page++)rest.push(api(buildUrl(page)));
return Promise.all(rest).then(pages=>{
pages.forEach(pg=>{
if(Array.isArray(pg[listKey]))items.push.apply(items,pg[listKey]);
});
var out=Object.assign({},first);
out[listKey]=items;
return out;
});
});
}
function renderLeaderboard(data){
var players=Array.isArray(data.players)?data.players:[];
players.forEach(p=>{
if(p.handle&&p.name)state.playerNames[String(p.handle)]=p.name;
});
if(state.handle&&state.playerNames[state.handle]&&state.playerName==='Admin'){
state.playerName=state.playerNames[state.handle];
updateHeader();
}
if(!players.length){
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','No ranked players found for this season.'));
return;
}
var rows=players.map((p,idx)=>{
var tr=make('tr');
if(state.handle&&String(p.handle)===state.handle)tr.classList.add('is-me');
var posNum=Number(p.rank);
var posText=Number.isFinite(posNum)?String(Math.round(posNum)):String(idx+1);
tr.appendChild(make('td','rank-number',posText));
var n=make('td');
var nScroll=make('div','cell-scroll');
nScroll.append(rankedPlayerLink(p.handle,p.name||'Unknown'),make('span','player-handle','#'+p.handle));
n.appendChild(nScroll);
tr.append(n,make('td','stat',intText(p.index)),make('td','stat',p.plays),make('td','stat',p.wins),make('td','stat',p.losses));
return tr;
});
$('rankContent').textContent='';
$('rankContent').appendChild(buildTable(['#','Player','!NDEX','Plays','Wins','Losses'],rows));
}
function sortPerformances(list){
var mode=state.perfSort;
return list.map(function(p,i){return {p:p,i:i};}).sort(function(a,b){
var pa=Number(a.p.pp)||0,pb=Number(b.p.pp)||0;
var da=Number(a.p.playedAt)||0,db=Number(b.p.playedAt)||0;
var diff=mode==='date'?(db-da)||(pb-pa):(pb-pa)||(db-da);
return diff||(a.i-b.i);
}).map(function(x){return x.p;});
}
function renderTopPerformances(data){
var perfs=Array.isArray(data.performances)?sortPerformances(data.performances):[];
if(!perfs.length){
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','No performances found for this season.'));
return;
}
$('rankContent').textContent='';
$('rankContent').appendChild(buildPerformanceTable(perfs,{showUser:true}));
}
function loadRanking(){
var isLeaderboard=state.rankTab==='leaderboard';
var endpoint=isLeaderboard?'/api/ranked':'/api/top-performance';
var listKey=isLeaderboard?'players':'performances';
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','Loading ranked data...'));
var season=$('rankSeason').value;
if(!season){
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','No ranked seasons with data.'));
return Promise.resolve();
}
return fetchAllPages(endpoint,listKey).then(data=>{
state.rankData=data;
if(isLeaderboard)renderLeaderboard(data);
else renderTopPerformances(data);
}).catch(err=>{
$('rankContent').textContent='';
var box=make('div','empty-state');
box.appendChild(make('strong','','Could not load ranked data'));
box.appendChild(document.createTextNode(err.message||'Please try again later.'));
$('rankContent').appendChild(box);
});
}
function setRankTab(tab){
state.rankTab=tab;
state.expandedPerformance='';
document.querySelectorAll('[data-rank-tab]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-rank-tab')===tab));
$('ppCalculatorPanel').classList.toggle('hidden',tab!=='calculator');
$('rankContent').classList.toggle('hidden',tab==='calculator');$('rankMainPanel').classList.toggle('hidden',tab==='calculator');
$('rankPanelTitle').textContent=tab==='leaderboard'?'Standings':tab==='performances'?'Top performances':'PP calculator';
$('rankPanelSubtitle').textContent=tab==='leaderboard'?'Season leaderboard.':tab==='performances'?'Top ranked performances for the selected season.':'';
$('rankSort').classList.toggle('hidden',tab!=='performances');$('rankPanelTitle').parentElement.parentElement.classList.toggle('hidden',tab==='calculator');
if(tab!=='calculator')loadRanking();else ppLoadCatalog().catch(()=>{});
}
$('rankTabs').addEventListener('click',e=>{
var b=e.target.closest('[data-rank-tab]');
if(b){var tab=b.getAttribute('data-rank-tab');if(tab!==state.rankTab){pushPageRoute('#ranked/'+tab);setRankTab(tab);}}
});


var ppSongCatalog=null,ppCatalogPromise=null,ppSongVersion=0,ppSelected=null,ppSongLoading=false;
var ppModes={MASTER:'ms',APPEND:'ap',EXPERT:'ex',HARD:'hr',NORMAL:'nm',EASY:'ez'};
function ppSearchText(v){return String(v||'').trim();}
async function ppLoadCatalog(){if(ppSongCatalog)return ppSongCatalog;if(!ppCatalogPromise)ppCatalogPromise=Promise.allSettled(['official','custom'].map(async kind=>({kind,rows:await api('/api/songs?kind='+kind)}))).then(results=>{var rows=[];results.forEach(result=>{if(result.status==='fulfilled'&&Array.isArray(result.value.rows))result.value.rows.forEach(song=>{if(Object.values(ppModes).some(d=>Number(song[d+'PlayLevel'])>0))rows.push({kind:result.value.kind,song,searchIndex:window.xxSongSearch.index(song)});});});if(!rows.length)throw Error('Song catalog unavailable.');ppSongCatalog=rows;return rows;}).finally(()=>{ppCatalogPromise=null;});return ppCatalogPromise;}
function ppHideSearch(){var list=$('ppSongResults');list.classList.add('hidden');$('ppSongSearch').setAttribute('aria-expanded','false');}
async function ppShowSearch(){var q=ppSearchText($('ppSongSearch').value.trim()),list=$('ppSongResults');if(!q){ppHideSearch();return;}list.classList.remove('hidden');$('ppSongSearch').setAttribute('aria-expanded','true');list.replaceChildren(make('p','','Loading songs…'));try{var catalog=await ppLoadCatalog();if(q!==ppSearchText($('ppSongSearch').value.trim())||document.activeElement!==$('ppSongSearch'))return;var matches=catalog.map(item=>({item,score:window.xxSongSearch.score(item.searchIndex||window.xxSongSearch.index(item.song),q)})).filter(x=>Number.isFinite(x.score)).sort((a,b)=>a.score-b.score||String(a.item.song.displayTitle).localeCompare(String(b.item.song.displayTitle))).slice(0,40);list.replaceChildren();if(!matches.length)list.append(make('p','','No matching songs.'));matches.forEach(({item})=>{var song=item.song,button=make('button','pp-song-result'),img=make('img'),label=make('div','');button.type='button';button.setAttribute('role','option');window.xxSongCover.set(img,song,item.kind,UNKNOWN_JACKET);img.alt='';img.loading='lazy';label.append(make('strong','',window.xxSongTitles.pick(song)),make('small','muted',(item.kind==='custom'?'Custom · ':'')+(song.displayCreatorArtist||Object.keys(ppModes).filter(name=>song[ppModes[name]+'PlayLevel']).join(' / '))));button.append(img,label);button.onclick=()=>ppSelectSong(item);list.append(button);});}catch(e){if(q===ppSearchText($('ppSongSearch').value.trim()))list.replaceChildren(make('p','',e.message||'Could not load catalog.'));}}
function ppChartValues(detail,kind,name){var d=ppModes[name],level=Number(detail[d+'PlayLevel']),noteCount=Number(detail[d+'TotalNoteCount']),raw=detail[d+'Ranked'],rating=Number(String(raw||'').replace(',','.'));if(!(rating>0))rating=level+((/^(true|1)$/i.test(detail[d+'IsPlus']||''))?0.5:0);if(!(level>0&&Number.isInteger(noteCount)&&noteCount>0&&rating>0))return null;return {level,noteCount,rating};}
function ppSetDifficultyOptions(names,detail){var select=$('ppDifficulty'),previous=select.value;select.replaceChildren();names.forEach(name=>{var d=ppModes[name],o=make('option','',detail?name+' Lvl.'+detail[d+'PlayLevel']+( /^(true|1)$/i.test(detail[d+'IsPlus']||'')?'+':''):name);o.value=name;select.append(o);});if(names.includes(previous))select.value=previous;}
function ppApplyChart(){if(!ppSelected)return false;var data=ppChartValues(ppSelected.detail,ppSelected.kind,$('ppDifficulty').value);if(!data)return false;$('ppRating').value=String(data.rating);$('ppNoteCount').value=String(data.noteCount);$('ppCombo').value=String(data.noteCount);['ppGreat','ppGood','ppBad','ppMiss'].forEach(id=>$(id).value='0');$('ppPerfect').value=String(data.noteCount);handlePPChange();return true;}
async function ppSelectSong(item){var version=++ppSongVersion,song=item.song;ppSelected=null;ppSongLoading=true;ppCalculationVersion++;clearTimeout(ppValidationTimer);$('ppResultPanel').classList.add('hidden');$('ppSongSearch').value=window.xxSongTitles.pick(song);ppHideSearch();$('ppSongSelected').classList.remove('hidden');$('ppSongClear').classList.remove('hidden');window.xxSongCover.set($('ppSongJacket'),song,item.kind,UNKNOWN_JACKET);$('ppSongTitle').textContent=window.xxSongTitles.pick(song);$('ppSongMetadata').textContent=song.displayCreatorArtist||'';$('ppRating').readOnly=$('ppNoteCount').readOnly=true;$('ppDifficulty').disabled=true;setStatus($('ppSongStatus'),'Loading chart…');try{var detail=await api('/api/songs?kind='+item.kind+'&row='+encodeURIComponent(song.row||2)+'&id='+encodeURIComponent(song.id));if(version!==ppSongVersion)return;var available=Object.keys(ppModes).filter(name=>ppChartValues(detail,item.kind,name));if(!available.length)throw Error('No difficulty has a valid note count and constant.');ppSelected={kind:item.kind,detail};ppSetDifficultyOptions(available,detail);$('ppDifficulty').disabled=false;ppSongLoading=false;setStatus($('ppSongStatus'),'');ppApplyChart();}catch(e){if(version!==ppSongVersion)return;ppSongLoading=false;ppSelected=null;$('ppRating').readOnly=$('ppNoteCount').readOnly=false;$('ppDifficulty').disabled=false;ppSetDifficultyOptions(Object.keys(ppModes));setStatus($('ppSongStatus'),e.message,'error');}}

$('ppSongSearch').addEventListener('input',ppShowSearch);$('ppSongSearch').addEventListener('focus',ppShowSearch);$('ppSongSearch').addEventListener('keydown',e=>{if(e.key==='Escape'){ppHideSearch();return;}if(e.key==='ArrowDown'){var first=$('ppSongResults').querySelector('button');if(first&&!$('ppSongResults').classList.contains('hidden')){e.preventDefault();first.focus();}}if(e.key==='Enter'&&!$('ppSongResults').classList.contains('hidden')){e.preventDefault();$('ppSongResults').querySelector('button')?.click();}});$('ppSongResults').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();var next=e.key==='ArrowDown'?document.activeElement.nextElementSibling:document.activeElement.previousElementSibling;if(next?.tagName==='BUTTON')next.focus();else if(e.key==='ArrowUp')$('ppSongSearch').focus();}if(e.key==='Escape'){$('ppSongSearch').focus();ppHideSearch();}});document.addEventListener('click',e=>{if(!e.target.closest('.pp-song-picker'))ppHideSearch();});
$('ppSongClear').onclick=function(){++ppSongVersion;ppSelected=null;ppSongLoading=false;$('ppSongSearch').value='';$('ppSongSelected').classList.add('hidden');$('ppSongClear').classList.add('hidden');$('ppDifficulty').disabled=false;$('ppRating').readOnly=$('ppNoteCount').readOnly=false;ppSetDifficultyOptions(Object.keys(ppModes));setStatus($('ppSongStatus'),'');ppHideSearch();handlePPChange();$('ppSongSearch').focus();};
function updatePPPerfect(){var nc=Number($('ppNoteCount').value),other=Number($('ppGreat').value)+Number($('ppGood').value)+Number($('ppBad').value)+Number($('ppMiss').value);if(document.activeElement!==$('ppPerfect'))$('ppPerfect').value=Math.max(0,nc-other);}
var ppCalculationVersion=0,ppValidationTimer=null;
function calculatePPFromInputs(showWarning){if(ppSongLoading)return;var requestVersion=++ppCalculationVersion,nc=Number($('ppNoteCount').value),combo=Number($('ppCombo').value);if(!Number.isFinite(nc)||nc<1||!Number.isFinite(combo)||combo<0||nc<combo){$('ppResultPanel').classList.add('hidden');if(showWarning&&Number.isFinite(nc)&&Number.isFinite(combo)&&nc<combo)setStatus($('ppStatus'),'Note count must be at least the combo.','error');return;}var payload={rating:Number($('ppRating').value),noteCount:nc,perfect:Number($('ppPerfect').value),great:Number($('ppGreat').value),good:Number($('ppGood').value),bad:0,miss:Number($('ppBad').value)+Number($('ppMiss').value),combo:combo,difficulty:$('ppDifficulty').value};api('/api/pp/calculate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(result=>{if(requestVersion!==ppCalculationVersion)return;$('ppResultPanel').classList.remove('hidden');$('ppResultValue').textContent=numberText(result.pp,1)+' pp';var totalPerfect=Number($('ppPerfect').value),totalGreat=Number($('ppGreat').value),totalGood=Number($('ppGood').value),missed=Number($('ppBad').value)+Number($('ppMiss').value),rawScore=totalPerfect*3+totalGreat*2+totalGood;$('ppResultGrade').textContent=totalPerfect===nc&&missed===0?'ALL PERFECT':missed===0?'FULL COMBO':'CLEAR';var stats=[['Constant Value',numberText(result.chartRating,2)],['Chart Weight',numberText(result.chartWeight,2)+'pp'],['Ranked Match',intText(rawScore)],['AIM',numberText(result.aim*100,1)+'%'],['ARC',numberText(result.arc*100,1)+'%'],['SKILL',numberText(result.skill*100,1)+'%']];var metrics=make('div','pp-compact-metrics');stats.forEach(([label,value])=>{var cell=make('div','pp-compact-stat');cell.append(make('span','',label),make('strong','',value));metrics.append(cell);});$('ppResultDetails').replaceChildren(metrics);setStatus($('ppStatus'),'Live calculation.','success');}).catch(err=>{if(requestVersion===ppCalculationVersion)setStatus($('ppStatus'),err.message||'Could not calculate PP.','error');});}
function handlePPInput(){clearTimeout(ppValidationTimer);setStatus($('ppStatus'),'');calculatePPFromInputs(false);ppValidationTimer=setTimeout(function(){var nc=Number($('ppNoteCount').value),combo=Number($('ppCombo').value);if(Number.isFinite(nc)&&Number.isFinite(combo)&&nc<combo){calculatePPFromInputs(true);}else calculatePPFromInputs(false);},500);}
function handlePPChange(){clearTimeout(ppValidationTimer);calculatePPFromInputs(true);}
$('ppCalculatorForm').addEventListener('submit',function(e){e.preventDefault();handlePPChange();});
['ppRating','ppNoteCount','ppDifficulty','ppPerfect','ppGreat','ppGood','ppBad','ppMiss','ppCombo'].forEach(function(id){$(id).addEventListener('input',function(){if(id==='ppDifficulty'&&ppSelected){ppApplyChart();return;}if(id==='ppNoteCount'||id==='ppGreat'||id==='ppGood'||id==='ppBad'||id==='ppMiss')updatePPPerfect();handlePPInput();});$(id).addEventListener('change',function(){if(id==='ppDifficulty'&&ppSelected){ppApplyChart();return;}handlePPChange();});});
var championshipPreviewAudios=[];
function fadeChampionshipPreviews(){
championshipPreviewAudios=championshipPreviewAudios.filter(function(audio){
if(audio.paused||audio.ended){audio.pause();return false;}
if(audio._champFadeTimer)return true;
var start=audio.volume,steps=20,current=0,interval=setInterval(function(){current++;audio.volume=Math.max(0,start*(1-current/steps));if(current>=steps){clearInterval(interval);audio._champFadeTimer=null;audio.pause();audio.removeAttribute('src');audio.load();championshipPreviewAudios=championshipPreviewAudios.filter(function(item){return item!==audio;});}},100);audio._champFadeTimer=interval;
return true;
});
}
function resolveChampionshipDifficulty(difficulty,chart){
var name=String(difficulty||'').replace(/^#/,'').trim().toUpperCase();
if(name)return name;
var desc=String((chart&&chart.description)||'');
var match=desc.match(/\\b(EASY|NORMAL|HARD|EXPERT|MASTER|APPEND)\\b/i);
return match?match[1].toUpperCase():'';
}
function championshipLevelText(chart,level){
 var plus=chart?.isPlus===true||(chart?.isPlus!==false&&(/\\d+\\s*\\+/.test(String(chart?.description||'').match(/(?:#LEVEL|Level|Lvl)[^\\n]*/i)?.[0]||'')||Number(level)%1===0.5||String(chart?.rating||'').endsWith('+')));
 return Number.isFinite(Number(level))?String(plus?Math.floor(Number(level)):Number(level))+(plus?'+':''):'?';
}
function formatChampionshipDifficultyLabel(difficulty,rating,chart){
var name=resolveChampionshipDifficulty(difficulty,chart);
if(!name)return '';
var hasRating=rating!==null&&rating!==undefined&&String(rating).trim()!=='';
var level=hasRating?Number(String(rating).replace(/\\+$/,'')):NaN;
return name+(Number.isFinite(level)?' Lvl.'+championshipLevelText(chart,level):'');
}
function openChampionshipSong(chart,phase,slot,type){
var dialog=$('champSongDialog'),jacket=$('champSongDialogJacket'),title=$('champSongDialogTitle'),artist=$('champSongDialogArtist'),author=$('champSongDialogAuthor'),buttons=$('champSongDialogDifficulty');
var choices=[chart].concat(chart.alternateCharts||[]).filter(x=>x&&x.url);
fadeChampionshipPreviews();
dialog.dataset.spotlightVoteKey='';dialog.className='dialog championship-song-dialog championship-type-'+(type||'custom');buttons.textContent='';var oldVotes=$('champSongDialogVotes');if(oldVotes)oldVotes.remove();jacket.src=chart.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';window.xxSongTitles.bind(title,chart);artist.textContent=chart.artists||'';author.textContent=type==='official'?'':chart.author||'';author.hidden=type==='official';
choices.forEach(function(item){var label=formatChampionshipDifficultyLabel(item.difficulty,item.rating,item),button=make('a','champ-song-difficulty-button',label);button.href=item.url;button.target='_blank';button.rel='noopener';button.addEventListener('click',fadeChampionshipPreviews);buttons.appendChild(button);});
var preview=chart.previewUrl||'';if(preview){musicPauseForPreview();var audio=new Audio(preview);audio.preload='auto';audio.volume=1;championshipPreviewAudios.push(audio);audio.play().catch(function(){championshipPreviewAudios=championshipPreviewAudios.filter(function(item){return item!==audio;});});}
dialog.showModal();
}
$('champSongDialog').addEventListener('close',fadeChampionshipPreviews);
$('champSongDialog').addEventListener('click',function(event){if(event.target===this)this.close();});
function champAlternateRows(chart){
 const details=(chart.alternateCharts||[]).filter(x=>x?.url&&x.url!==chart.url)
 return details.length?details:(chart.alternateUrls||[]).filter(url=>url&&url!==chart.url).map(url=>({url}))
}
function champSetAlternates(chart,rows){
 const seen=new Set([chart.url])
 chart.alternateCharts=[]
 for(const row of rows){
  if(!row?.url||seen.has(row.url))continue
  seen.add(row.url)
  chart.alternateCharts.push(row)
 }
 chart.alternateUrls=chart.alternateCharts.map(x=>x.url)
}
function champRetargetChart(chart,nextUrl){if(String(chart.url||'')===String(nextUrl||''))return;['artists','author','difficulty','description','previewUrl','jacketUrl'].forEach(function(key){chart[key]='';});chart.rating=null;delete chart.isPlus;chart.noteCount=null;chart.title='';chart.url=nextUrl;if(!nextUrl)champSetAlternates(chart,[]);}
function scheduleChampionshipChartPreview(input,chart,img,alternateDifficulty){
var requestId=(Number(input.dataset.previewRequest)||0)+1;input.dataset.previewRequest=String(requestId);var url=input.value.trim();if(!url){var card=img.closest('.championship-chart');if(alternateDifficulty){var alternates=Array.isArray(chart.alternateCharts)?chart.alternateCharts:[],entry=alternates.find(function(item){return resolveChampionshipDifficulty(item.difficulty,item)===alternateDifficulty;});if(entry){entry.url='';['title','artists','author','difficulty','rating','isPlus','description','noteCount','jacketUrl','previewUrl'].forEach(function(key){delete entry[key];});}chart.alternateCharts=alternates;}else{var id=chart.id,alternates=chart.alternateCharts;chart.title='';chart.artists='';chart.author='';chart.difficulty='';chart.rating=null;chart.description='';chart.noteCount=null;chart.jacketUrl='';chart.previewUrl='';chart.url='';chart.alternateCharts=alternates;chart.id=id;}img.loading='eager';img.src=UNKNOWN_JACKET;img.removeAttribute('srcset');if(card){var title=card.querySelector('.championship-song-title');if(title)title.textContent='';var meta=card.querySelector('.championship-song-meta');if(meta)meta.textContent='';}return;}
api('/api/admin/championship/chart-preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:url})}).then(function(data){if(input.dataset.previewRequest!==String(requestId)||input.value.trim()!==url)return;var resolved=data&&data.chart;if(!resolved||!resolved.title)return;if(alternateDifficulty){var alternates=Array.isArray(chart.alternateCharts)?chart.alternateCharts:[],entry=alternates.find(function(item){return resolveChampionshipDifficulty(item.difficulty,item)===alternateDifficulty;});if(!entry||entry.url!==url)return;Object.assign(entry,resolved,{id:entry.id||undefined,difficulty:resolved.difficulty||alternateDifficulty,url:url});chart.alternateCharts=alternates;}else{var id=chart.id,alternates=chart.alternateCharts;Object.assign(chart,resolved);chart.id=id;chart.url=url;chart.alternateCharts=alternates;}if(!alternateDifficulty){if(resolved.jacketUrl){img.loading='eager';img.src=resolved.jacketUrl;img.removeAttribute('srcset');}var card=img.closest('.championship-chart');if(card){var title=card.querySelector('.championship-song-title');if(title&&resolved.title)window.xxSongTitles.bind(title,resolved);var meta=card.querySelector('.championship-song-meta');if(meta){meta.textContent='';if(chart.artists)meta.appendChild(make('span','',chart.artists));if(chart.author&&!card.classList.contains('championship-type-official'))meta.appendChild(make('span','',chart.author));}}}}).catch(function(error){console.warn('Could not preview Championship chart URL:',url,error);});
}
${musicImageScript}
async function openChampionshipSheetEditor(main,type,selected=0,selectedChart){
 const variants=[main,...champAlternateRows(main)]
 const linked=(champStore.editions||[]).flatMap(ed=>[...(ed.qualification?.A||[]),...(ed.qualification?.B||[]),...(ed.spotlightSubmissions||[])])
 for(const song of linked)if(song.url===main.url)for(const alt of champAlternateRows(song)){
  if(!variants.some(v=>v.url===alt.url))variants.push(alt)
 }
 if(selectedChart){if(!variants.some(v=>v.url===selectedChart.url))variants.push(selectedChart);selected=variants.findIndex(v=>v.url===selectedChart.url)}
 const chart=variants[selected]

 if(!state.admin||!chart.url)return;
 const dialog=make('dialog','panel championship-type-'+type),head=make('div','form-actions'),title=window.xxSongTitles.bind(make('strong'),chart),close=make('button','button small','×'),status=make('p','status','Loading…');
 dialog.style.cssText='width:min(92vw,440px);border:0;border-radius:18px;padding:18px;background:'+(type==='spotlight'?'#f8e9b0':'#f0d7e6')+';color:'+(type==='spotlight'?'#4b3b0a':'#55233f');head.style.cssText='display:grid;grid-template-columns:36px minmax(0,1fr) 36px;align-items:center;gap:4px;margin:0 0 12px';title.style.cssText='grid-column:2;text-align:center;overflow-wrap:anywhere;color:inherit;font-size:18px';dialog.setAttribute('aria-label',title.textContent);close.setAttribute('aria-label','Close');close.style.cssText='width:36px;height:36px;padding:0;background:#ffffff60;color:inherit;border:0;border-radius:50%;font-size:20px';status.style.color='inherit';head.append(title,close);dialog.append(head,status);document.body.append(dialog);close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();
 try{
 const response=await fetch('/api/admin/custom-editor/row',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:String(chart.url).trim(),sheetOnly:true})}),data=await response.json();if(!response.ok)throw Error(data.message||'Chart is not registered in Sheets');
 for(const v of data.groupCharts||[])if(v.url&&!variants.some(c=>String(c.url).replace(/\\/+$/,'')===String(v.url).replace(/\\/+$/,'')))variants.push(v)
 let formTabs
 if(variants.length>1){
  const tabs=make('div','form-actions')
  variants.forEach((v,i)=>{
   const tab=make('button','button small',formatChampionshipDifficultyLabel(v.difficulty,v.rating,v)||'Chart '+(i+1))
   tab.type='button';tab.disabled=i===selected;tab.classList.toggle('primary',i===selected)
   tab.onclick=()=>{
    if(save.disabled||Object.keys(sheetChanges()).length&&!window.confirm('Discard unsaved changes for this difficulty?'))return
    dialog.close();openChampionshipSheetEditor(main,type,i,v)
   }
   tabs.append(tab)
  })
  formTabs=tabs
 }
 const f=data.fields,form=make('form'),id=make('input'),rank=make('button','button small'),save=make('button','button primary small','Save');let ranked=/^(true|1)$/i.test(String(f.Ranked)),shared={...(data.sharedFields||{})},sharedLocked=new Set(data.sharedLockedFields||[]),sharedVersion=data.sharedVersion;const sharedControls={};
 form.style.cssText='display:grid;gap:12px';id.value=f.id||''
 if(data.missing&&selected){
  const primary=await api('/api/admin/custom-editor/row',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:main.url,sheetOnly:true})})
  if(/^X/i.test(primary.fields?.id||''))id.value=primary.fields.id
 }
 id.required=true;if(data.missing){id.placeholder='X…';id.pattern='[Xx][A-Za-z0-9_\\x2d]{1,31}';id.title='Championship IDs start with X'};id.setAttribute('aria-label','Chart ID');id.style.cssText='background:#ffffff80;color:#333;border:0;border-radius:10px;padding:12px;width:100%';
 rank.type='button';function refresh(){rank.textContent='Ranked '+(ranked?'On':'Off');rank.setAttribute('aria-pressed',String(ranked));rank.style.opacity=ranked?'1':'.65';rank.style.background=ranked?(type==='spotlight'?'#d8aa20':'#9e4777'):'#ffffff80';rank.style.color=ranked?'#fff':'inherit'}rank.onclick=()=>{ranked=!ranked;refresh()};refresh();save.type='submit';save.style.background=type==='spotlight'?'#d8aa20':'#9e4777';save.style.color='#fff';form.append(make('strong','','This difficulty'),make('label','','Chart ID'),id,rank);
 const locked=new Set(data.lockedFields||[]),controls={id};
 dialog.style.maxHeight='85dvh';dialog.style.overflowY='auto';await window.xxSongTitles.ready(chart);title.textContent=window.xxSongTitles.pick({...f,...shared,displayTitle:window.xxSongTitles.lookup(chart)?.displayTitle||f.displayTitle})||chart.title||'Untitled';dialog.setAttribute('aria-label',title.textContent)
 id.disabled=locked.has('id');rank.disabled=locked.has('Ranked');
 const plus=make('button','button small');plus.type='button';let isPlus=/^(true|1)$/i.test(String(f.IsPlus));
 function paintPlus(){plus.textContent='Level + '+(isPlus?'On':'Off');plus.setAttribute('aria-pressed',String(isPlus));plus.style.cssText='background:'+(isPlus?(type==='spotlight'?'#d8aa20':'#9e4777'):'#ffffff80')+';color:'+(isPlus?'white':'inherit')+';border:1px solid currentColor'}
 plus.onclick=()=>{isPlus=!isPlus;paintPlus()};plus.disabled=locked.has('IsPlus');paintPlus();form.append(plus);
 if(data.missing||/^X/i.test(f.id)){
  const manual=make('input'),grid=make('div'),choices=[],fallback=data.description?.judgment||String(f.description||chart.description||'').match(/^\\s*Judg(?:e)?ment\\s*[•:]\\s*([^\\r\\n]+)/im)?.[1]?.trim()
  manual.type='hidden';manual.value=f.Judgement_en||'';controls.Judgement_en=manual
  manual.disabled=locked.has('Judgement_en')||(!data.missing&&!Object.hasOwn(f,'Judgement_en'))
  grid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px'
  const star=make('button','button small','Individual differences *')
  let tier=manual.value.replace(/[*]+$/,'').trim(),marked=manual.value.endsWith('*')
  if(tier==='-'||tier==='None')tier=''
  function paint(button,on){
   button.setAttribute('aria-pressed',String(on))
   button.style.cssText='padding:9px 3px;border:0;border-radius:10px;font-weight:700;white-space:normal;background:'+(on?(type==='spotlight'?'#f0c64e':'#983669'):'#ffffff80')+';color:'+(on&&type!=='spotlight'?'white':'inherit')
  }
  function showTier(){
   for(const [button,value] of choices)paint(button,tier===value)
   star.disabled=manual.disabled||!tier||tier==='Unclear';paint(star,marked)
  }
  for(const value of ['','Lowest-','Last Place','Lower','Appropriate','High','Top','Top+','Unclear']){
   const button=make('button','button small',value||('Auto'+(fallback?' · '+fallback:'')))
   button.type='button';button.disabled=manual.disabled;choices.push([button,value]);grid.append(button)
   button.onclick=()=>{tier=value;if(!tier||tier==='Unclear')marked=false;manual.value=tier+(marked?'*':'');showTier()}
  }
  star.type='button';star.onclick=()=>{marked=!marked;manual.value=tier+(marked?'*':'');showTier()}
  showTier();form.append(make('strong','','Judgement'),manual,grid,star)
 }
 form.append(make('strong','','Song metadata · All difficulties'));
 for(const [heading,fields] of [['Titles',[['title_en','English title'],['title_jp','Japanese title'],['romanizedTitle','Romanized title'],['translatedTitle','Translated title']]],['Information',[['intro','Introduction'],['trivia','Trivia']]],['Lyrics',[['romajiLyrics','Romaji'],['japaneseLyrics','Japanese'],['englishLyrics','English'],['koreanLyrics','Korean'],['romanjaLyrics','Romanized Korean'],['chineseLyrics','Chinese'],['pinyinLyrics','Pinyin']]]]){
  const section=make('details');section.open=heading==='Titles';const summary=make('summary','',heading);summary.style.cssText='font-weight:700;cursor:pointer;padding:10px 0';section.append(summary);
  for(const [key,label] of fields){const wrap=make('label'),input=make(heading==='Titles'?'input':'textarea');wrap.style.cssText='display:grid;gap:6px;margin:8px 0';input.value=shared[key]||'';input.disabled=!data.missing&&sharedLocked.has(key);input.style.cssText='box-sizing:border-box;width:100%;background:#ffffff80;color:inherit;border:0;border-radius:10px;padding:12px;font:inherit';if(heading!=='Titles')input.rows=4;wrap.append(make('span','',label+(sharedLocked.has(key)?' · Formula':'')),input);section.append(wrap);sharedControls[key]=input}
  form.append(section)
 }
 function sheetChanges(){const changes={};for(const [key,input] of Object.entries(controls))if(!input.disabled&&input.value!==String(f[key]||''))changes[key]=key==='id'?input.value.trim():input.value;for(const [key,input] of Object.entries(sharedControls))if(!input.disabled&&input.value!==String(shared[key]||''))changes[key]=input.value;if(!rank.disabled&&(data.missing||ranked!==/^(true|1)$/i.test(String(f.Ranked))))changes.Ranked=ranked;if(!plus.disabled&&(isPlus!==/^(true|1)$/i.test(String(f.IsPlus))))changes.IsPlus=isPlus;return changes}
 const groupKey=value=>String(value||'').replace(/^X[A-Z0-9]+_(\\d+)$/i,'$1');let loadedGroup=groupKey(f.id),groupRequest=0,lastX=/^X/i.test(f.id||'');
 async function loadSharedGroup(){const value=id.value.trim(),key=groupKey(value);if(!value||key===loadedGroup)return;const request=++groupRequest;save.disabled=true;try{const next=await api('/api/admin/custom-editor/group?id='+encodeURIComponent(value));if(request!==groupRequest||id.value.trim()!==value)return;for(const [k,input] of Object.entries(sharedControls)){const edited=input.value!==String(shared[k]||'');if(!edited)input.value=next.fields?.[k]||'';input.disabled=next.exists&&next.lockedFields?.includes(k)}shared={...(next.fields||{})};sharedVersion=next.version;loadedGroup=key;status.textContent=''}catch(error){status.textContent=error.message||'Could not load song metadata.'}finally{if(request===groupRequest)save.disabled=false}}
 id.addEventListener('change',()=>{const nextX=/^X/i.test(id.value.trim());if(nextX&&!lastX){ranked=false;refresh()}lastX=nextX;void loadSharedGroup()});if(data.missing&&id.value)void loadSharedGroup();
 form.append(save);if(formTabs)dialog.append(formTabs);dialog.append(form);status.textContent=data.missing?'Enter an ID starting with X to register this chart privately.':'';
 form.onsubmit=async e=>{e.preventDefault();if(!data.missing&&/^X/i.test(id.value.trim())!==/^X/i.test(f.id||'')&&!confirm('Move only this difficulty to the '+(/^X/i.test(id.value.trim())?'restricted championship':'regular custom')+' sheet? Other difficulties keep their IDs.'))return;save.disabled=true;try{const result=await fetch('/api/admin/custom-editor/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({create:data.missing===true,chart:{jacketUrl:chart.jacketUrl,previewUrl:chart.previewUrl,noteCount:chart.noteCount,title:chart.title,artists:chart.artists,author:chart.author,rating:chart.rating,difficulty:chart.difficulty,description:chart.description},row:data.row,input:f.input,version:data.version,sharedVersion,sheet:sheetChanges(),metadata:{},description:{},convert:false})});const value=await result.json();if(!result.ok)throw Error(value.message||'Save failed');dialog.close();window.xxMediaNotice?.('Sheets metadata saved. Catalog refresh required.')}catch(error){status.textContent=error.message;save.disabled=false}};
 }catch(error){status.textContent=error.message}
}
function renderChampionshipChart(chart,phase,index,ultimate,twoQualificationSets,editing,submission){
if(!editing&&!String(chart.url||'').trim()&&!(ultimate&&phase==='finals'&&index<4))chart={id:chart.id,url:'',title:'',jacketUrl:UNKNOWN_JACKET};
var type=submission?(chart.submissionType==='custom'?'custom':'spotlight'):phase==='qualification'?(ultimate?(index<3?'official':'custom'):(twoQualificationSets?(index===0?'spotlight':index===1?'official':'custom'):(index<2?'spotlight':index===2?'official':'custom'))):(ultimate&&phase==='finals'&&index<4?'official':'custom'),clickable=!editing&&Boolean(chart&&String(chart.url||'').trim());
var row=make('div','championship-chart championship-type-'+type),img=make('img','championship-jacket'),body=make('div','championship-song-details'),source=make('span','championship-chart-source'),title=window.xxSongTitles.bind(make('strong','championship-song-title'),chart),meta=make('div','championship-song-meta'),difficultyLabel=formatChampionshipDifficultyLabel(chart.difficulty,chart.rating,chart);
row.dataset.phase=phase;if(editing)row.classList.add('championship-chart-editing');if(clickable){row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','View song details');row.addEventListener('click',function(){openChampionshipSong(chart,phase,'',type);});row.addEventListener('keydown',function(event){if(event.key==='Enter'||event.key===' '){event.preventDefault();openChampionshipSong(chart,phase,'',type);}});}else{row.classList.add('championship-chart-static');row.removeAttribute('role');}
var ultimateSlot=['winter','spring','summer','fall','loved','ultimate'][index];if(phase==='finals'&&ultimate){row.classList.add('championship-ultimate-slot-'+ultimateSlot);source.textContent=['WINTER','SPRING','SUMMER','FALL','LOVED','ULTIMATE'][index]||'ULTIMATE';}else source.textContent=type==='spotlight'?'SPOTLIGHT':type==='official'?'OFFICIAL CHART':'CUSTOM CHART';img.src=chart.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';img.alt='';img.loading='lazy';
if(chart.artists)meta.appendChild(make('span','',chart.artists));if(chart.author&&type!=='official')meta.appendChild(make('span','',chart.author));body.appendChild(source);if(editing&&submission){source.style.cursor='pointer';source.onclick=function(event){event.stopPropagation();chart.submissionType=type==='spotlight'?'custom':'spotlight';markChampionshipDraftDirty();renderChampionship();};}if(editing){function isChartUrl(value){return /^(https?:\\/\\/|sonolus:\\/\\/)/i.test(String(value||'').trim());}function makeChampionshipUrlSlot(diff,value,onInput){var isUltimateSeasonFinal=ultimate&&phase==='finals'&&index<4,slot=make('div','championship-url-slot'),field=make('input','championship-url-input'),original=String(value||'');function makeIconButton(kind,title,pathData){var button=make('button','championship-url-'+kind);button.type='button';button.title=title;button.setAttribute('aria-label',title+' '+diff+' URL');var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','15');svg.setAttribute('height','15');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','2.2');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');var path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',pathData);svg.appendChild(path);button.appendChild(svg);return button;}var clear=makeIconButton('clear','Clear','M18 6 6 18M6 6l12 12'),reset=makeIconButton('reset','Reset','M3 12a9 9 0 1 0 2.64-6.36L3 8m0-5v5h5'),paste=makeIconButton('paste','Paste','M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 2h6a1 1 0 0 1 1 1v3H8V3a1 1 0 0 1 1-1Z');field.type='text';field.value=original;field.dataset.originalValue=original;field.setAttribute('aria-label',diff+' chart URL or title');function update(value){field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));}clear.addEventListener('click',function(){update('');});reset.addEventListener('click',function(){update(field.dataset.originalValue||'');});paste.addEventListener('click',()=>pasteChartText(field,update));field.addEventListener('input',function(){onInput.call(this);if(typeof markChampionshipDraftDirty==='function')markChampionshipDraftDirty();});slot.appendChild(clear);if(!isUltimateSeasonFinal)slot.appendChild(paste);slot.append(reset,field);return slot;}var baseDifficulty=resolveChampionshipDifficulty(chart.difficulty,chart)||'APPEND',difficultySet=baseDifficulty==='APPEND'?['APPEND','MASTER','EXPERT']:baseDifficulty==='MASTER'?['MASTER','EXPERT','HARD']:[baseDifficulty,'EXPERT','HARD'];if(type==='official'){function updateOfficialAlternates(value){champSetAlternates(chart,baseDifficulty==='APPEND'?[{difficulty:'MASTER',url:value.replace(/append/ig,'master')},{difficulty:'EXPERT',url:value.replace(/append/ig,'expert')}]:baseDifficulty==='MASTER'?[{difficulty:'EXPERT',url:value.replace(/master/ig,'expert')},{difficulty:'HARD',url:value.replace(/master/ig,'hard')}]:[]);}body.appendChild(makeChampionshipUrlSlot(difficultySet[0],chart.url||chart.title||'',function(){var value=this.value.trim();if(isChartUrl(value)){champRetargetChart(chart,value);updateOfficialAlternates(value);scheduleChampionshipChartPreview(this,chart,img,'');}else{champRetargetChart(chart,'');chart.title=value;img.loading='eager';img.src=UNKNOWN_JACKET;img.removeAttribute('srcset');}}));}else if(phase==='qualification'){var existing=champAlternateRows(chart),slots=difficultySet.slice(1).map(diff=>existing.find(x=>resolveChampionshipDifficulty(x.difficulty,x)===diff))
for(const row of existing)if(!slots.includes(row)&&slots.includes(undefined))slots[slots.indexOf(undefined)]=row
var fields=[chart.url||chart.title||'',...slots.map(x=>x?.url||'')],urlGrid=make('div','championship-url-editor-grid');difficultySet.forEach(function(diff,i){urlGrid.appendChild(makeChampionshipUrlSlot(diff,fields[i],function(){var value=this.value.trim();fields[i]=value;if(i===0){if(isChartUrl(value)){champRetargetChart(chart,value);scheduleChampionshipChartPreview(this,chart,img,'');}else{champRetargetChart(chart,'');chart.title=value;img.loading='eager';img.src=UNKNOWN_JACKET;img.removeAttribute('srcset');}}if(i===0&&!value){
 slots.fill(undefined)
 Array.from(urlGrid.querySelectorAll('input')).slice(1).forEach(input=>{input.value=''})
}
if(i>0){
 slots[i-1]=isChartUrl(value)?{id:chart.id+'-alternate-'+i,difficulty:diff,url:value}:undefined
 champSetAlternates(chart,slots)
 if(slots[i-1])scheduleChampionshipChartPreview(this,chart,img,diff)
}
}));});body.appendChild(urlGrid);}else{body.appendChild(makeChampionshipUrlSlot('Chart',chart.url||chart.title||'',function(){var value=this.value.trim();if(isChartUrl(value)){champRetargetChart(chart,value);scheduleChampionshipChartPreview(this,chart,img,'');}else{champRetargetChart(chart,'');chart.title=value;img.loading='eager';img.src=UNKNOWN_JACKET;img.removeAttribute('srcset');}}));}}else{body.appendChild(title);if(meta.childNodes.length)body.appendChild(meta);if(difficultyLabel)body.appendChild(make('div','championship-song-difficulty',difficultyLabel));}var difficultyBand=make('span','championship-difficulty-band'),difficultyKey=String(resolveChampionshipDifficulty(chart.difficulty,chart)||'').toLowerCase(),difficultyColors={easy:'#58a85a',normal:'#4b9bd8',hard:'#e6b83f',expert:'#e45b58',master:'#9b62c9',append:'#c05ca8'};difficultyBand.style.background=difficultyColors[difficultyKey]||'#55585e';difficultyBand.title=difficultyLabel||'Difficulty unknown';if(editing&&state.admin&&type!=='official'){img.style.cursor='pointer';img.title='Edit Sheets metadata';img.tabIndex=0;img.dataset.noMediaViewer='true';img.onclick=e=>{e.stopPropagation();openChampionshipSheetEditor(chart,type)};img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openChampionshipSheetEditor(chart,type)}};}else if((editing||String(state.handle||'')==='163292')&&type!=='official'&&(phase!=='qualification'||type==='spotlight')){img.style.cursor='pointer';img.title='Click to copy image · Hold to download video';img.tabIndex=0;img.dataset.noMediaViewer='true';img.draggable=false;img.style.webkitTouchCallout='none';img.style.userSelect='none';const normalizeAnnouncementChart=item=>({...item,difficulty:resolveChampionshipDifficulty(item.difficulty,item)}),read=()=>({...normalizeAnnouncementChart(chart),alternateCharts:(chart.alternateCharts||[]).map(normalizeAnnouncementChart),spotlight:type==='spotlight'}),copy=musicImageButton(read);let timer,held=false,busy=false,x,y;const cancel=()=>{clearTimeout(timer);timer=null};img.addEventListener('pointerdown',e=>{if(e.button!==0)return;held=false;x=e.clientX;y=e.clientY;cancel();timer=setTimeout(async()=>{held=true;if(busy)return;busy=true;const fill=make('div');fill.style.cssText='position:absolute;z-index:2;pointer-events:none;overflow:hidden;display:flex;align-items:center;justify-content:center;color:white;font-weight:900;font-size:12px;text-shadow:0 1px 3px #000';const tint=difficultyColors[difficultyKey]||'#777777';const progress=p=>{fill.style.left=img.offsetLeft+'px';fill.style.top=img.offsetTop+'px';fill.style.width=img.offsetWidth+'px';fill.style.height=img.offsetHeight+'px';fill.style.background='linear-gradient(to top,'+tint+'cc '+(p*100)+'%,#0005 '+(p*100)+'%)';fill.textContent=p===0?'Preparing…':p>=.99?'Saving…':Math.round(p*100)+'%'};row.append(fill);progress(0);try{await downloadMusicReveal(read(),progress);window.xxMediaNotice?.('Video downloaded')}catch(error){console.error('Announcement export',error);window.xxMediaNotice?.('Video export: '+(error?.message||String(error)))}finally{fill.remove();busy=false}},550)});img.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()});for(const event of ['pointerup','pointercancel','pointerleave'])img.addEventListener(event,cancel);img.addEventListener('contextmenu',e=>{e.preventDefault();e.stopImmediatePropagation()});img.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(!held&&!busy){copy.click();window.xxMediaNotice?.('Preparing announcement image…')}held=false},true);img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!busy)copy.click()}};}row.append(difficultyBand,img,body);return row;
}
function renderChampionshipGrid(charts,phase,startIndex,ultimate,twoQualificationSets,editing){var grid=make('div','championship-song-grid');charts.forEach((chart,index)=>grid.appendChild(renderChampionshipChart(chart,phase,(startIndex||0)+index,ultimate,twoQualificationSets,editing)));return grid;}
function formatChampionshipDate(value){if(!value)return 'Date to be announced';var d=new Date(value);if(!Number.isFinite(d.getTime()))return 'Date to be announced';return (d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+' '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}))(d);}
$('champSongDialogClose').addEventListener('click',function(){$('champSongDialog').close();});
$('champSongDialog').addEventListener('close',fadeChampionshipPreviews);
function championshipSeasonKey(name,theme){var n=String(name||'').toUpperCase(),t=String(theme||'').toUpperCase();return isUltimateChampionship({name:name,theme:theme})?'ultimate':n.indexOf('WINTER')===0?'winter':n.indexOf('SPRING')===0?'spring':n.indexOf('SUMMER')===0?'summer':n.indexOf('FALL')===0||n.indexOf('AUTUMN')===0?'fall':'default';}
function championshipCountdown(period){var start=Date.parse(period&&period.startsAt||'');if(!Number.isFinite(start)||start<=Date.now())return null;var el=make('div','championship-countdown');el.dataset.countdown=String(start);return el;}
function spotlightPhaseTiming(periods,now){
 var start=Date.parse(periods?.spotlight?.startsAt||''),end=Date.parse(periods?.spotlight?.endsAt||''),close=end+3*86400000;
 if(Number.isFinite(close)&&now>=close)return {phase:'closed',heading:'Spotlight Submissions',deadline:0};
 if(Number.isFinite(start)&&now<start)return {phase:'before',heading:'Spotlight Submissions',deadline:start};
 if(Number.isFinite(end)&&now<end)return {phase:'submission',heading:'Submission deadline',deadline:end};
 if(Number.isFinite(end)&&Number.isFinite(close)&&now>=end&&now<close)return {phase:'voting',heading:'Spotlight Submissions',deadline:close};
 return {phase:'unscheduled',heading:'Spotlight Submissions',deadline:0};
}
function championshipVisibleEditions(editions,now,admin){if(admin)return editions;var dated=editions.map(e=>{var periods=e.periods||{},starts=[periods.spotlight?.startsAt,periods.qualification?.startsAt,periods.groupPhase?.startsAt,periods.finals?.startsAt].filter(Boolean).map(Date.parse).filter(Number.isFinite);return {edition:e,start:starts.length?Math.min(...starts):NaN};});var upcoming=dated.filter(x=>x.start>now&&Number.isFinite(Date.parse(x.edition.periods?.spotlight?.startsAt||''))).sort((a,b)=>a.start-b.start)[0];return dated.filter(x=>x.start<=now||x===upcoming).map(x=>x.edition);}
function updateChampionshipCountdowns(){document.querySelectorAll('[data-spotlight-timing]').forEach(function(el){el.xxSpotlightTick?.();});document.querySelectorAll('[data-countdown]').forEach(function(el){var ms=Number(el.dataset.countdown)-Date.now();if(ms<=0){el.textContent='Starting now';return;}var d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000),m=Math.floor(ms%3600000/60000),sec=Math.floor(ms%60000/1000);el.textContent=(d?d+'d ':'')+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');});}
function isCharterGroup(id){return /^(XX!|XX!L)$/i.test(String(id||''));}function championshipGroupLabel(id){return id==='XX!L'?'XX! • Lower Bracket':id==='XX!'?'XX!':'Group '+id;}function championshipAllPeriods(edition){var periods=edition&&edition.periods||{},finals=periods.finals||{};return Object.keys(periods).filter(function(key){return key!=='groups'&&key!=='finals';}).map(function(key){return periods[key];}).concat(Object.entries(periods.groups||{}).filter(function(entry){return !isCharterGroup(entry[0]);}).map(function(entry){return entry[1];}),[finals,finals.middleBracket||{},finals.lowerBracket||{}]);}function championshipCardTiming(edition,ultimate){var periods=edition.periods||{},phase=periods[ultimate?'qualification':'spotlight']||{},start=Date.parse(phase.startsAt||''),now=Date.now(),footer=make('div','championship-card-timing');if(Number.isFinite(start)&&start>now){var countdown=championshipCountdown(phase);if(countdown){footer.appendChild(countdown);return footer;}}var allPeriods=championshipAllPeriods(edition),starts=allPeriods.map(function(p){return Date.parse(p&&p.startsAt||'');}).filter(Number.isFinite),first=starts.length?Math.min.apply(null,starts):NaN,knownEnds=allPeriods.map(function(p){return Date.parse(p&&p.endsAt||'');}).filter(Number.isFinite),last=knownEnds.length?Math.max.apply(null,knownEnds):NaN;if(Number.isFinite(first)&&first<=now){function shortDate(value){return new Date(value).toLocaleDateString('en-GB',{month:'long',day:'numeric'});}footer.textContent='From '+shortDate(first)+' to '+(Number.isFinite(last)?shortDate(last):'TBA');return footer;}return null;}
if(!window.championshipCountdownTimer)window.championshipCountdownTimer=setInterval(updateChampionshipCountdowns,1000);
function championshipPublicSetList(charts,phase,startIndex,twoQualificationSets){var list=make('div','championship-public-list');charts.forEach(function(chart,index){var slot=index+(startIndex||0),type=phase==='qualification'?(twoQualificationSets?(slot===0?'SPOTLIGHT':slot===1?'OFFICIAL CHART':'CUSTOM CHART'):(slot<2?'SPOTLIGHT':slot===2?'OFFICIAL CHART':'CUSTOM CHART')):'CUSTOM CHART';list.appendChild(make('div','championship-public-type',type));});return list;}
function championshipDateLabel(value){if(!value)return 'Set date';var d=new Date(value);if(!Number.isFinite(d.getTime()))return 'Set date';return d.toLocaleDateString('en-GB',{month:'short',day:'numeric'})+' • '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',hour12:false});}
function appendChampionshipDateControl(container,period,key,onChange){period=period||{};var wrap=make('label','championship-date-control'+(period[key]?'':' championship-date-unset')),display=make('span','championship-date-display',championshipDateLabel(period[key])),input=make('input','championship-date-native');input.type='datetime-local';input.value=localDateValue(period[key]);input._championshipPeriod=period;input._championshipKey=key;input.setAttribute('aria-label',key==='startsAt'?'Start date and time':'End date and time');input.addEventListener('change',function(){period[key]=isoDateValue(this.value);display.textContent=championshipDateLabel(period[key]);wrap.classList.toggle('championship-date-unset',!period[key]);if(typeof onChange==='function')onChange(period[key]);if(typeof markChampionshipDraftDirty==='function')markChampionshipDraftDirty();});wrap.append(display,input);container.appendChild(wrap);return input;}
function appendChampionshipInlinePeriod(container,period,includeEnd){period=period||( {});var rows=make('div','championship-inline-period');appendChampionshipDateControl(rows,period,'startsAt');if(includeEnd)appendChampionshipDateControl(rows,period,'endsAt');container.appendChild(rows);}
function championshipPhaseSection(card,title,sets,phase,showDetails,countdownPeriod,ultimate,editing,earlySlots=0){var section=make('section','championship-phase-section'),head=make('div','championship-phase-heading');head.appendChild(make('h3','',title));var countdown=editing?null:championshipCountdown(countdownPeriod);if(countdown){countdown.textContent='';head.appendChild(countdown);}var visibleSets=(sets||[]).filter(set=>set.charts&&set.charts.length),twoQualificationSets=phase==='qualification'&&visibleSets.length>1;if(editing&&(phase==='qualification'||phase==='finals'&&visibleSets.length<=1))appendChampionshipInlinePeriod(head,countdownPeriod,phase==='qualification');section.appendChild(head);visibleSets.forEach(set=>{if(visibleSets.length>1){var setHeading=make('h4','championship-set-heading',set.title);if(editing&&phase==='finals'&&set.period)appendChampionshipDateControl(setHeading,set.period,'startsAt');else if(phase==='finals'&&set.period&&set.period.startsAt)setHeading.appendChild(make('span','championship-set-date',championshipDateLabel(set.period.startsAt)));section.appendChild(setHeading);}var charts=showDetails?set.charts:set.charts.map(function(chart,index){if(phase==='qualification'&&!ultimate&&index<earlySlots)return chart;var slotIndex=(set.startIndex||0)+index,isOfficial=ultimate&&(phase==='qualification'?slotIndex<3:phase==='finals'&&slotIndex<4);return {id:chart.id,url:'',title:'',artists:'',author:'',description:'',difficulty:'',rating:null,jacketUrl:UNKNOWN_JACKET,previewUrl:'',alternateUrls:[],alternateCharts:[]};});section.appendChild(renderChampionshipGrid(charts,phase,set.startIndex||0,Boolean(ultimate),twoQualificationSets,editing));});card.appendChild(section);return section;}
function appendChampionshipInlineSetActions(section,hasSet,onAdd,onRemove){if(!section)return;var actions=make('div','championship-inline-set-actions'),button=make('button','button small championship-inline-set-button',hasSet?'Remove Set':'Add Set');button.type='button';if(hasSet)button.classList.add('danger');button.addEventListener('click',hasSet?onRemove:onAdd);actions.appendChild(button);section.appendChild(actions);}
function championshipYearOf(edition){return (String(edition&&edition.name||'').match(/20\\d{2}/)||[])[0]||'';}
function beginChampionshipCardEdit(edition,phase=''){
 if(!state.admin||champCardEditCode||champResultsEditCode)return;
 checkAdminSession().then(function(ok){if(!ok){openLoginDialog();return;}return loadChampionshipAdmin().then(function(){
  preserveChampionshipResolvedMetadata(champStore.editions,state.championships);champCardEditSnapshot=JSON.stringify(champStore.editions);
  state.championships=champStore.editions;champCardEditCode=edition.code;champCardEditPhase=phase;
  state.champCardExpanded=state.champCardExpanded||{};state.champCardExpanded[edition.code]=true;renderChampionship();
 });}).catch(function(err){setStatus($('championshipAdminStatus'),err.message||'Could not load edition.','error');});
}
function bindChampionshipPhaseHold(heading,edition,phase){
 if(!heading||!state.admin||champCardEditCode)return;
 if(phase){heading.tabIndex=0;heading.setAttribute('role','button');}heading.title='Hold to edit';heading.style.userSelect='none';heading.style.webkitTouchCallout='none';
 let timer=null,x=0,y=0,held=false;
 const cancel=()=>{clearTimeout(timer);timer=null};
 heading.onpointerdown=e=>{if(e.button!==0||e.isPrimary===false||e.target.closest('input,textarea,select,a'))return;x=e.clientX;y=e.clientY;held=false;cancel();timer=setTimeout(()=>{timer=null;held=true;beginChampionshipCardEdit(edition,phase)},450)};
 heading.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>12)cancel()};
 heading.onpointerup=heading.onpointercancel=heading.onpointerleave=cancel;heading.oncontextmenu=e=>e.preventDefault();
 heading.addEventListener('click',e=>{if(held){held=false;e.preventDefault();e.stopPropagation();}},true);heading.onkeydown=e=>{if(e.target===heading&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();beginChampionshipCardEdit(edition,phase)}};
}
function editionArtwork(edition,editable){
 var panel=make('div'),image=make('img'),code=encodeURIComponent(edition.code),url='/api/championship/artwork/'+code;
 panel.style.cssText='display:grid;gap:10px;margin:12px 0 18px';
 image.alt=edition.name+' artwork';image.loading=editable?'eager':'lazy';image.decoding='async';
 image.style.cssText='width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;background:var(--season-accent)';
 panel.append(image);image.onerror=()=>{image.style.display='none';if(!editable)panel.style.display='none';};
 image.onload=()=>{image.style.display='block';if(editable)reset.hidden=false;};
 image.src=url;
 if(!editable)return panel;
 var input=make('input'),replace=make('button','button small','Choose artwork'),reset=make('button','button small','×'),status=make('span','status'),actions=make('div','form-actions');
 
 input.type='file';input.accept='image/*';input.hidden=true;replace.type=reset.type='button';reset.hidden=true;
 replace.onclick=()=>input.click();reset.setAttribute('aria-label','Remove artwork');reset.title='Remove artwork';reset.onclick=()=>change(null);input.onchange=()=>{if(input.files[0])change(input.files[0]);};
 actions.append(replace,reset,input);panel.append(actions,status);status.hidden=true;actions.classList.add('championship-artwork-actions');
 async function change(file){
  replace.disabled=reset.disabled=true;status.textContent='Saving…';
  try{
   var options={method:file?'PUT':'DELETE'};
   if(file){
    var bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.max(1920/bitmap.width,1080/bitmap.height);
    canvas.width=1920;canvas.height=1080;
    var w=bitmap.width*scale,h=bitmap.height*scale;
    canvas.getContext('2d').drawImage(bitmap,(1920-w)/2,(1080-h)/2,w,h);bitmap.close();
    options.body=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!options.body)throw Error('Could not prepare artwork');
    options.headers={'Content-Type':'image/png'};
   }
   await api('/api/admin/championship/artwork/'+code,options);
   if(file)image.src=url+'?v='+Date.now();
   else{image.removeAttribute('src');image.style.display='none';reset.hidden=true;}
   status.textContent=file?'Artwork saved':'Edition color restored';
  }catch(error){status.hidden=false;status.textContent=error.message||'Artwork update failed';}
  finally{input.value='';replace.disabled=reset.disabled=false;}
 }
 return panel;
}
function renderChampionship(){
var root=$('championshipContent');root.textContent='';var now=Date.now(),dated=state.championships.map(function(ed){var periods=championshipAllPeriods(ed),starts=periods.map(p=>Date.parse(p?.startsAt||'')).filter(Number.isFinite),ends=periods.map(p=>Date.parse(p?.endsAt||'')).filter(Number.isFinite);return {edition:ed,start:starts.length?Math.min(...starts):Infinity,end:ends.length?Math.max(...ends):-Infinity};}),active=dated.filter(x=>x.start<=now&&now<=x.end).sort((a,b)=>b.start-a.start),defaultEdition=(active[0]||dated.filter(x=>x.start<=now).sort((a,b)=>b.start-a.start)[0]||dated.filter(x=>Number.isFinite(x.start)).sort((a,b)=>a.start-b.start)[0])?.edition,years=Array.from(new Set(state.championships.map(championshipYearOf).filter(Boolean))).sort((a,b)=>Number(b)-Number(a)),defaultYear=championshipYearOf(defaultEdition)||years[years.length-1]||'';if(!state.championshipYearManual||!years.includes(state.championshipYear))state.championshipYear=defaultYear;var yearSelect=$('championshipYearSelect');if(yearSelect){yearSelect.textContent='';years.forEach(function(year){var option=make('option','',year);option.value=year;yearSelect.appendChild(option);});yearSelect.value=state.championshipYear;yearSelect.onchange=function(){state.championshipYearManual=true;state.championshipYear=this.value;renderChampionship();renderPublicChampResults();};}
if(!state.championships.length){root.appendChild(make('div','empty-state','No active Championship editions have been published yet.'));return;}
sortedChampionshipEditions(state.championships).filter(function(edition){return championshipYearOf(edition)===state.championshipYear;}).forEach(function(edition){
var card=make('section','panel championship-season-card');state.champCardExpanded=state.champCardExpanded||{};var expanded=Object.prototype.hasOwnProperty.call(state.champCardExpanded,edition.code)?state.champCardExpanded[edition.code]:edition===defaultEdition,cardHeader=make('button','championship-card-header'),cardDetails=make('div','championship-card-details'),periods=edition.periods||{},season=championshipSeasonKey(edition.name,edition.theme),q=edition.qualification||{},gs=edition.groupStage||{},fs=edition.finalsCharts||{},participants=edition.participants||[],participant=participants.find(p=>String(p.handle)===String(state.handle)),groups=edition.groups||[],myGroup=participant&&groups.find(g=>String(g.id)===String(participant.groupId)),myGroupPeriod=myGroup?championshipGroupPeriod(edition,myGroup):null,visibility=edition.chartVisibility||{},ultimate=isUltimateChampionship(edition);
card.classList.add('championship-season-'+(ultimate?'ultimate':season));

cardHeader.type='button';cardHeader.setAttribute('aria-expanded',String(expanded));var editingEdition=state.admin&&champCardEditCode===edition.code,editing=editingEdition&&!champCardEditPhase,editionTitle=make(editing?'input':'h2','championship-season-title',editing?'':edition.name),editionTheme=make(editing?'input':'div','championship-meta championship-season-theme',editing?'':edition.theme||'');if(editing){editionTitle.value=edition.name;editionTitle.maxLength=80;editionTitle.setAttribute('aria-label','Edition title');editionTheme.value=edition.theme||'';editionTheme.maxLength=120;editionTheme.setAttribute('aria-label','Edition theme');editionTitle.addEventListener('input',function(){edition.name=this.value;});editionTheme.addEventListener('input',function(){edition.theme=this.value;});}else{editionTitle.textContent=edition.name;editionTheme.textContent=edition.theme||'';}cardHeader.append(editionTitle,editionTheme);if(!editingEdition)bindChampionshipPhaseHold(editionTitle,edition,'');cardDetails.classList.toggle('hidden',!expanded);cardHeader.addEventListener('click',function(event){if(editing&&event.target.matches('input'))return;var open=cardDetails.classList.toggle('hidden')===false;state.champCardExpanded[edition.code]=open;cardHeader.setAttribute('aria-expanded',String(open));});card.append(cardHeader,cardDetails);cardDetails.append(editionArtwork(edition,editing));var timing=championshipCardTiming(edition,ultimate);if(timing){cardHeader.classList.add('has-timing');timing.classList.toggle('hidden',expanded);card.appendChild(timing);cardHeader.addEventListener('click',function(){var isExpanded=cardDetails.classList.contains('hidden')===false;timing.classList.toggle('hidden',isExpanded);cardHeader.classList.toggle('has-timing',!isExpanded);});}
editing=editingEdition&&champCardEditPhase==='spotlight';var spotlightEndAnchor=null;if(!ultimate){var spotlight=make('div','championship-spotlight'),spotlightHeading=make('h3','','Spotlight Submissions');spotlight.appendChild(spotlightHeading);bindChampionshipPhaseHold(spotlightHeading,edition,'spotlight');if(editing)appendChampionshipInlinePeriod(spotlight,periods.spotlight,true);cardDetails.appendChild(spotlight);var submissions=edition.spotlightSubmissions||[];if(editing){edition.spotlightSubmissions=submissions;var addSubmission=make('button','button primary','Add submission');addSubmission.type='button';addSubmission.onclick=()=>{submissions.push({id:crypto.randomUUID(),url:'',title:'',jacketUrl:'',alternateCharts:[]});markChampionshipDraftDirty();renderChampionship();};var editor=make('div','championship-song-grid');submissions.forEach((chart,index)=>{var wrap=make('div');wrap.append(renderChampionshipChart(chart,'qualification',index+3,false,false,true,true));var remove=make('button','button small');remove.type='button';remove.title='Remove submission';remove.setAttribute('aria-label','Remove submission');remove.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>';wrap.style.position='relative';remove.style.cssText='position:absolute;top:5px;left:5px;width:30px;height:30px;padding:0;display:grid;place-items:center;border-radius:8px;z-index:2';remove.onclick=()=>{submissions.splice(index,1);markChampionshipDraftDirty();renderChampionship();};wrap.append(remove);editor.append(wrap);});cardDetails.append(editor);var submissionActions=make('div','championship-inline-set-actions');addSubmission.className='button small championship-inline-set-button';submissionActions.append(addSubmission);cardDetails.append(submissionActions);spotlightEndAnchor=submissionActions;}else{var submissionGrid=make('div');bindChampionshipPhaseHold(submissionGrid,edition,'spotlight');submissionGrid.style.cssText='display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px;align-items:start';var selected=[],voting=false,own=[],tiles=new Map(),finalResults=new Map(),published=false,spotlightPhase='',voteOpen=false,endpoint='/api/championship/spotlight-vote?edition='+encodeURIComponent(edition.code);var voteButton=make('button','button primary','Vote');voteButton.type='button';voteButton.hidden=true;voteButton.style.display='none';var refreshTiles=()=>{tiles.forEach((tile,id)=>{var rank=selected.indexOf(id),active=voting&&rank>=0;tile.rank.hidden=!active;tile.rank.style.display=active?'grid':'none';tile.rank.textContent=active?String(rank+1):'';var result=finalResults.get(id),charterTotal=!state.admin&&published&&result?.winner===false
var showTotal=state.admin?!!result:charterTotal||(published&&result?.winner===true)
tile.total.style.background=charterTotal?'var(--season-accent)':'#e3bc50'
tile.total.style.color=charterTotal?'#fff':'#594300'
var choice=own.find(c=>c.id===id);tile.total.hidden=!showTotal;tile.total.style.display=showTotal?'flex':'none';tile.total.textContent=showTotal?String(Number((finalResults.get(id)?.score||0).toFixed(2))):'';tile.points.hidden=!active&&(voting||!choice);tile.points.style.display=tile.points.hidden?'none':'flex';tile.points.textContent=active?String([[39],[26,13],[20,11,8]][selected.length-1][rank]):!voting&&choice?String(choice.points*choice.weight):'';});};submissions.forEach(chart=>{var button=make('button');button.type='button';button.style.cssText='position:relative;display:block;min-width:0;width:100%;aspect-ratio:1;background:transparent;border:0;padding:0;overflow:hidden;border-radius:8px';var cover=make('img');cover.src=chart.jacketUrl||UNKNOWN_JACKET;cover.style.cssText='display:block;width:100%;height:100%;object-fit:cover';cover.dataset.noMediaViewer='true';var highest=[chart,...(chart.alternateCharts||[])].sort((a,b)=>Number(b.rating||0)-Number(a.rating||0))[0];button.style.containerType='inline-size';var bubble=make('span','score-jacket-level',championshipLevelText(highest,highest.rating??NaN));bubble.dataset.diff=({EASY:'ez',NORMAL:'nm',HARD:'hr',EXPERT:'ex',MASTER:'ms',APPEND:'ap'})[resolveChampionshipDifficulty(highest.difficulty,highest)]||'other';bubble.style.cssText='position:absolute;top:0;left:0;right:auto;z-index:2;font-size:14cqw;width:30cqw;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;min-width:0;min-height:0;padding:2cqw 0;line-height:1.1;white-space:nowrap';var points=make('span'),rank=make('span');points.style.cssText='position:absolute;bottom:0;right:0;border-radius:8px 0 0 0;min-width:30cqw;box-sizing:border-box;padding:2cqw 5cqw;background:#e3bc50;color:#594300;font-weight:800;font-size:14cqw;line-height:1.1;align-items:center;justify-content:center';rank.style.cssText='position:absolute;inset:0;display:grid;place-items:center;background:#0005;color:#e3bc50;font-size:42px;font-weight:900;text-shadow:0 2px 4px #000';points.hidden=true;rank.hidden=true;points.style.display='none';rank.style.display='none';points.style.zIndex='3';var total=make('span');total.style.cssText=points.style.cssText;total.style.fontSize='12cqw';total.style.right='auto';total.style.left='0';total.style.borderRadius='0 8px 0 0';total.style.zIndex='3';total.hidden=true;total.style.display='none';total.title='Total points';tiles.set(chart.id,{points,rank,button,total});button.append(cover,bubble,points,rank,total);button.onclick=()=>{if(!voting){openChampionshipSong(chart,'qualification','',chart.submissionType==='custom'?'custom':'spotlight');$('champSongDialog').dataset.spotlightVoteKey=edition.code+'|'+chart.id;showSpotlightDetails(chart.id);return;}var i=selected.indexOf(chart.id);if(i>=0)selected.splice(i,1);else if(selected.length<3)selected.push(chart.id);refreshTiles();};submissionGrid.append(button);});cardDetails.append(submissionGrid);var voteActions=make('div'),spotlightCountdown=make('div','championship-countdown');voteActions.style.cssText='display:flex;align-items:center;gap:8px;margin-left:auto;justify-content:flex-end;flex-wrap:wrap;white-space:nowrap';spotlight.append(voteActions);voteActions.append(voteButton,spotlightCountdown);
function showSpotlightDetails(id){var dialog=$('champSongDialog');if(!dialog.open||dialog.dataset.spotlightVoteKey!==edition.code+'|'+id)return;var previous=$('champSongDialogVotes');if(previous)previous.remove();var details=$('champSongDialogDifficulty'),result=finalResults.get(id),choice=own.find(c=>c.id===id);var list=make('div');list.id='champSongDialogVotes';list.style.cssText='display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:12px 16px;border-top:1px solid #e3bc5080';function line(label,value,rank,total=false,admin=false,doubled=false){var row=make('div');row.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 12px;border-radius:8px;background:#e3bc5026';var name=make('span','',label);name.style.overflowWrap='anywhere';var amount=make('strong','',String(value));if(doubled){amount.style.color='#23734b';var multiplier=make('span','',' ×2');multiplier.style.cssText='font-size:.78em;font-weight:600';amount.append(multiplier);}if(rank){var tag=make('span','',' #'+rank);tag.style.cssText='font-size:.78em;font-weight:500;opacity:.65';amount.append(tag);}if(admin){row.style.background='#f6dce9';row.style.color='#a34e79';}if(total){row.style.background='#dba900';row.style.color='#fff';name.style.fontWeight='700';}row.append(name,amount);list.append(row);}if(result&&(published||state.admin))line('Total score',Number((result.score||0).toFixed(2))+'pts',0,true);if(choice&&!state.admin){var rank=own.slice().sort((a,b)=>b.points-a.points).findIndex(c=>c.id===id)+1;line('Your vote · #'+rank,choice.points*choice.weight+'pts',0,false,false,choice.weight>1);}if(state.admin&&result?.votes?.length){result.votes.slice().sort((a,b)=>Number(!!b.admin)-Number(!!a.admin)||(a.votedAt??0)-(b.votedAt??0)).forEach(v=>line(v.displayName||'Unknown user',Number((v.weightedPoints??v.points*v.weight).toFixed(2))+'pts',v.rank,false,!!v.admin,!v.admin&&v.weight>1));}if(list.children.length)details.after(list);}
function refreshOpenSpotlightDetails(){var key=$('champSongDialog').dataset.spotlightVoteKey||'',prefix=edition.code+'|';if(key.startsWith(prefix))showSpotlightDetails(key.slice(prefix.length));}
function syncVoteButton(){voteButton.hidden=spotlightPhase==='closed'||published||!voteOpen||!submissions.length||(!state.admin&&spotlightPhase!=='voting');voteButton.style.display=voteButton.hidden?'none':'';voteActions.style.display=voteButton.hidden&&spotlightCountdown.hidden?'none':'flex';}
function loadSpotlightResults(){
 if(!state.admin&&spotlightPhase!=='closed')return
 const admin=!!state.admin,viewer=state.handle
 return fetch('/api/championship/spotlight-results?edition='+encodeURIComponent(edition.code),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
  if(!data||admin!==!!state.admin||viewer!==state.handle)return
  published=!!data.published
  finalResults.clear()
  for(const result of data.results||[]){
   // Only the privacy-filtered API marks public winners and private charter rows.
   if(!admin&&(!published||typeof result.winner!=='boolean'))continue
   finalResults.set(result.id,result)
  }
  if(published&&!voting){
   const order=admin?[...finalResults.keys()]:submissions.map(chart=>chart.id)
   for(const id of order){const tile=tiles.get(id);if(tile)submissionGrid.append(tile.button)}
  }
  syncVoteButton();refreshTiles();refreshOpenSpotlightDetails()
 }).catch(()=>{})
}
function loadSpotlightBallot(){if(!state.handle&&!state.admin)return;fetch(endpoint,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(!data)return;own=data.choices||[];voteOpen=!!data.open;syncVoteButton();refreshTiles();refreshOpenSpotlightDetails();}).catch(()=>{});}
var revealAt=Date.parse(periods.spotlight?.endsAt||'')+3*86400000+15*60000
spotlight.dataset.spotlightTiming='true';spotlight.xxSpotlightTick=function(){
 if(!state.admin&&visibility.spotlightSlots===0&&Date.now()>=revealAt&&!visibility.qualification&&spotlight.isConnected&&Date.now()>=(spotlight.nextRevealCheck||0)){
  spotlight.nextRevealCheck=Date.now()+30000
  loadChampionship()
 }
 var timing=spotlightPhaseTiming(periods,Date.now());if(spotlightHeading.textContent!==timing.heading)spotlightHeading.textContent=timing.heading;spotlightCountdown.hidden=!timing.deadline;spotlightCountdown.style.display=timing.deadline?'':'none';if(timing.deadline)spotlightCountdown.dataset.countdown=String(timing.deadline);else{delete spotlightCountdown.dataset.countdown;spotlightCountdown.textContent='';}if(spotlightPhase===timing.phase)return;spotlightPhase=timing.phase;if(spotlightPhase==='closed'){voting=false;selected=[];voteButton.textContent='Vote';voteOpen=false;}syncVoteButton();refreshTiles();loadSpotlightResults();loadSpotlightBallot();};
spotlight.xxSpotlightTick();
voteButton.onclick=async()=>{if(spotlightPhase==='closed'||!voteOpen)return;if(!voting){voting=true;selected=own.slice().sort((a,b)=>b.points-a.points).map(c=>c.id);voteButton.textContent='Done';refreshTiles();return;}voteButton.disabled=true;try{var r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:selected})});if(!r.ok)throw Error('Vote could not be saved');own=(await r.json()).choices||[];voting=false;voteButton.textContent='Vote';refreshTiles();refreshOpenSpotlightDetails();loadSpotlightResults();}catch(e){alert(e.message);}finally{voteButton.disabled=false;}};}}

editing=editingEdition&&champCardEditPhase==='qualification';var qA=(q.A||[]).slice(),qB=ultimate?[]:(q.B||[]).slice();while(qA.length<6)qA.push({id:'Q-A'+(qA.length+1),url:'',title:'',jacketUrl:''});if(qB.length)while(qB.length<6)qB.push({id:'Q-B'+(qB.length+1),url:'',title:'',jacketUrl:''});var qSets=[{title:'Set A',charts:qA,startIndex:0},{title:'Set B',charts:qB,startIndex:0}];
if(editing){q.A=qA;q.B=qB;}var qualificationStarted=Date.parse(periods.qualification&&periods.qualification.startsAt||''),qualificationSection=championshipPhaseSection(cardDetails,editing?'Qualifications':'Qualification Phase',qSets,'qualification',state.admin||(Number.isFinite(qualificationStarted)&&Date.now()>=qualificationStarted),periods.qualification,ultimate,editing,visibility.spotlightSlots||0);if(!editing&&Date.now()>=Date.parse(periods.qualification&&periods.qualification.startsAt||'')&&Date.now()<Date.parse(periods.qualification&&periods.qualification.endsAt||'')){var playRoom=(state.qualificationRooms||[]).find(function(room){return room.type==='tournament'&&room.group==='Q'&&room.visibility==='public'&&String(room.edition).toUpperCase()===String(edition.name).toUpperCase();});if(playRoom){var playHead=qualificationSection.querySelector('.championship-phase-heading'),playLink=make('a','button primary small','Play'),oldCountdown=playHead.querySelector('.championship-countdown');if(oldCountdown)oldCountdown.remove();playLink.href='https://open.sonolus.com/'+location.host+'/rooms/'+encodeURIComponent(playRoom.name);playHead.appendChild(playLink);}}var standards=make('div','championship-standards');var qEnd=Date.parse(periods.qualification&&periods.qualification.endsAt||'');if(editing||state.admin||(Date.now()>=qualificationStarted&&Date.now()<qEnd)){(ultimate?[['entryStandard','Entry Standard']]:[['qualificationStandard','Qualification Standard'],['entryStandard','Entry Standard']]).forEach(function(pair){var line=make('div','championship-standard-row');if(editing){var field=make('input','');field.type='number';field.min='0';field.step='1';field.value=edition[pair[0]]==null?'':edition[pair[0]];field.setAttribute('aria-label',pair[1]);field.addEventListener('input',function(){edition[pair[0]]=field.value===''?null:Math.max(0,Number(field.value));});line.append(make('span','',pair[1]),field);}else if(edition[pair[0]]!=null||state.admin){line.textContent=pair[1]+' • '+(edition[pair[0]]==null?'Not set':edition[pair[0]]+'pp');}standards.appendChild(line);if(state.admin&&!editing&&line.textContent)qualificationSimulator(line,qSets,ultimate?33:pair[0]==='entryStandard'?28.5:32,edition.code+':'+pair[0]);});qualificationSection.querySelector('.championship-phase-heading').after(standards);}if(editing&&!ultimate)appendChampionshipInlineSetActions(qualificationSection,qB.length>0,function(){q.B=Array.from({length:6},function(_,i){return {id:'Q-B'+(i+1),url:'',title:'',jacketUrl:''};});renderChampionship();},function(){q.B=[];renderChampionship();});
bindChampionshipPhaseHold(qualificationSection,edition,'qualification');editing=editingEdition&&champCardEditPhase==='group';var groupA=(gs.A||[]).slice(),groupB=(gs.B||[]).slice();if(!ultimate){while(groupA.length<6)groupA.push({id:'G-A'+(groupA.length+1),url:'',title:'',jacketUrl:''});if(groupB.length)while(groupB.length<6)groupB.push({id:'G-B'+(groupB.length+1),url:'',title:'',jacketUrl:''});}var groupSets=[{title:'Set A',charts:groupA,startIndex:0},{title:'Set B',charts:groupB,startIndex:0}],groupEnded=Date.parse(myGroupPeriod&&myGroupPeriod.endsAt||'');if(!editing&&myGroup&&groupB.length)groupSets=groupSets.filter(function(set){return set.title==='Set '+(String(myGroup.set||'A').toUpperCase()==='B'?'B':'A');});
if(editing){gs.A=groupA;gs.B=groupB;edition.groups=groups;periods.groups=periods.groups||{};}var groupSection=null;if(!ultimate){groupSection=championshipPhaseSection(cardDetails,editing?'Group Phase':myGroup?championshipGroupLabel(myGroup.id):'Group Phase',groupSets,'group',state.admin||(Boolean(myGroup)&&!isCharterGroup(myGroup.id)&&Number.isFinite(groupEnded)&&Date.now()>=groupEnded),participant&&myGroup?myGroupPeriod:periods.groupPhase||null,ultimate,editing);if(editing)appendChampionshipInlineSetActions(groupSection,groupB.length>0,function(){gs.B=Array.from({length:6},function(_,i){return {id:'G-B'+(i+1),url:'',title:'',jacketUrl:''};});renderChampionship();},function(){gs.B=[];renderChampionship();});if(editing){var groupManager=make('div','championship-group-manager'),groupRows=make('div','championship-group-manager-rows'),groupHeading=groupSection.querySelector('.championship-phase-heading'),add=make('button','button small championship-group-add','+ Add group');function renderInlineGroups(){groupRows.textContent='';groups.slice().sort(function(a,b){var at=Date.parse(championshipGroupPeriod(edition,a).startsAt||''),bt=Date.parse(championshipGroupPeriod(edition,b).startsAt||'');return (Number.isFinite(at)?at:Infinity)-(Number.isFinite(bt)?bt:Infinity)||String(a.id).localeCompare(String(b.id));}).forEach(function(group){var id=String(group.id).toUpperCase(),period=championshipGroupPeriod(edition,group),row=make('div','championship-edit-group-date-row'),name=make('div','championship-group-name-editor'),prefix=make('strong','','Group '),letter=make('input','championship-group-letter'),setSelect=make('select','championship-group-set-select'),remove=make('button','button small danger','Delete');group.period=period;periods.groups[id]=period;letter.type='text';letter.value=id;letter.maxLength=4;letter.setAttribute('aria-label','Group letter');letter.autocomplete='off';letter.addEventListener('input',function(){this.value=this.value.replace(/[^a-z!]/gi,'').toUpperCase().slice(0,4);});letter.addEventListener('change',function(){var next=this.value.toUpperCase(),previous=id;if(!/^(?:[A-Z]|XX!L?)$/.test(next)||groups.some(function(other){return other!==group&&String(other.id).toUpperCase()===next;})){this.value=previous;return;}group.id=next;group.name=championshipGroupLabel(next);delete periods.groups[previous];periods.groups[next]=period;(edition.participants||[]).forEach(function(p){if(String(p.groupId||'').toUpperCase()===previous)p.groupId=next;});renderInlineGroups();});if(groupB.length){['A','B'].forEach(function(value){var option=make('option','', 'Set '+value);option.value=value;setSelect.appendChild(option);});setSelect.value=String(group.set||'A').toUpperCase()==='B'?'B':'A';setSelect.setAttribute('aria-label','Chart set for Group '+id);setSelect.addEventListener('change',function(){group.set=this.value;});}else setSelect.classList.add('hidden');remove.type='button';remove.addEventListener('click',function(){if(!confirm('Delete Group '+id+'?'))return;edition.groups=groups.filter(function(item){return item!==group;});groups.splice(groups.indexOf(group),1);delete periods.groups[id];(edition.participants||[]).forEach(function(p){if(String(p.groupId||'').toUpperCase()===id)p.groupId='';});renderInlineGroups();});name.append(prefix,letter);if(groupB.length)name.appendChild(setSelect);row.append(name,make('div','championship-group-date-actions'));var actions=row.lastChild;var groupDateInput=appendChampionshipDateControl(actions,period,'startsAt');groupDateInput.addEventListener('change',function(){period.endsAt=period.startsAt;periods.groups[id]=period;});actions.appendChild(remove);groupRows.appendChild(row);});}add.type='button';add.addEventListener('click',function(){var used=groups.map(function(g){return String(g.id).toUpperCase();}),id='';for(var n=0;n<26;n++){var candidate=String.fromCharCode(65+n);if(!used.includes(candidate)){id=candidate;break;}}if(!id)return;var startsAt=nextChampionshipGroupStart(edition);if(!startsAt){setStatus($('championshipAdminStatus'),'Set the Qualification end date before adding the first group.','error');return;}var period={startsAt:startsAt,endsAt:startsAt},group={id:id,name:championshipGroupLabel(id),set:'A',period:period};groups.push(group);periods.groups[id]=period;renderInlineGroups();});renderInlineGroups();groupManager.appendChild(groupRows);groupSection.insertBefore(groupManager,groupSection.querySelector('.championship-song-grid')||groupSection.lastChild);if(groupHeading)groupHeading.appendChild(add);}}
if(groupSection)bindChampionshipPhaseHold(groupSection,edition,'group');editing=editingEdition&&champCardEditPhase==='finals';var standard=fs.standard||[],separateMiddle=!ultimate&&fs.separateBrackets===true,upperCharts=ultimate?[]:(fs.upper||[]),middleCharts=ultimate?[]:(separateMiddle?(fs.middle||[]):upperCharts),lowerCharts=ultimate?[]:(fs.lower||[]),finalSets=[],finalA=[],upperPeriod=periods.finals||(periods.finals={startsAt:'',endsAt:''}),middlePeriod={startsAt:'',endsAt:''},lowerPeriod={startsAt:'',endsAt:''};
if(ultimate){
var ultimateYear=championshipYearOf(edition);
finalA=Array.from({length:6},function(_,i){var saved=standard[i]||{};return Object.assign({id:'F'+(i+1),url:'',title:'',jacketUrl:''},saved,{id:'F'+(i+1)});});
fs.standard=finalA;fs.upper=[];fs.middle=[];fs.lower=[];fs.separateBrackets=false;
finalSets.push({title:'Final',charts:finalA,period:upperPeriod});
}else{
middlePeriod=separateMiddle?(upperPeriod.middleBracket||(upperPeriod.middleBracket={startsAt:'',endsAt:''})):upperPeriod;lowerPeriod=upperPeriod.lowerBracket||(upperPeriod.lowerBracket={startsAt:'',endsAt:''});
while(upperCharts.length<4)upperCharts.push({id:'F'+(upperCharts.length+1),url:'',title:'',jacketUrl:''});
if(separateMiddle)while(middleCharts.length<4)middleCharts.push({id:'F'+(middleCharts.length+1),url:'',title:'',jacketUrl:''});
while(lowerCharts.length<6)lowerCharts.push({id:'F'+(lowerCharts.length+1),url:'',title:'',jacketUrl:''});
if(editing){
periods.finals=upperPeriod;if(separateMiddle)upperPeriod.middleBracket=middlePeriod;else delete upperPeriod.middleBracket;upperPeriod.lowerBracket=lowerPeriod;

}
fs.standard=[];fs.upper=upperCharts;fs.middle=separateMiddle?middleCharts:upperCharts;fs.lower=lowerCharts;fs.separateBrackets=separateMiddle;fs.middleEnabled=separateMiddle;
if(separateMiddle){
finalSets.push({title:'Upper Bracket',charts:upperCharts,period:upperPeriod});
finalSets.push({title:'Middle Bracket',charts:middleCharts,period:middlePeriod});
}else{
finalSets.push({title:'Upper Brackets',charts:upperCharts,period:upperPeriod});
}
finalSets.push({title:'Lower Bracket',charts:lowerCharts,period:lowerPeriod});
}
var finalsEndTimes=[upperPeriod.endsAt,separateMiddle?middlePeriod.endsAt:upperPeriod.endsAt,lowerPeriod.endsAt].map(function(value){return Date.parse(value||'');}).filter(Number.isFinite),finalsEnded=finalsEndTimes.length?Math.max.apply(null,finalsEndTimes):NaN;
var finalsSection=championshipPhaseSection(cardDetails,ultimate?'Final':'Finals',finalSets,'finals',ultimate||state.admin||(Number.isFinite(finalsEnded)&&Date.now()>=finalsEnded),upperPeriod,ultimate,editing);if(editing&&!ultimate){var upperGrid=finalsSection.querySelector('.championship-song-grid');var setActions=make('div');appendChampionshipInlineSetActions(setActions,separateMiddle,function(){fs.separateBrackets=true;fs.middleEnabled=true;fs.middle=Array.from({length:4},function(_,i){return {id:'F'+(i+1),url:'',title:'',jacketUrl:''};});markChampionshipDraftDirty();renderChampionship();},function(){fs.separateBrackets=false;fs.middleEnabled=false;fs.middle=fs.upper;markChampionshipDraftDirty();renderChampionship();});if(upperGrid)upperGrid.after(setActions);function syncLowerBracketStart(){var starts=[upperPeriod.startsAt,separateMiddle?middlePeriod.startsAt:''].map(function(value){return Date.parse(value||'');}).filter(Number.isFinite);if(!starts.length)return;lowerPeriod.startsAt=new Date(Math.max.apply(null,starts)+30*60*1000).toISOString();document.querySelectorAll('.championship-date-native').forEach(function(input){if(input._championshipPeriod===lowerPeriod&&input._championshipKey==='startsAt'){input.value=localDateValue(lowerPeriod.startsAt);var label=input.parentElement.querySelector('.championship-date-display');if(label)label.textContent=championshipDateLabel(lowerPeriod.startsAt);input.parentElement.classList.remove('championship-date-unset');}});}document.querySelectorAll('.championship-date-native').forEach(function(input){if(input._championshipKey==='startsAt'&&(input._championshipPeriod===upperPeriod||separateMiddle&&input._championshipPeriod===middlePeriod))input.addEventListener('change',syncLowerBracketStart);});}
bindChampionshipPhaseHold(finalsSection,edition,'finals');editing=editingEdition;if(state.admin){var editActions=make('div','championship-card-edit-actions');if(editing&&!champCardEditPhase){var iconPanel=make('div','admin-entry'),iconPreview=make('img'),iconReplace=make('button','button small','Replace icon'),iconReset=make('button','button small','Use server icon'),iconStatus=make('span','status'),iconInput=make('input');iconPreview.src='/sonolus/rooms/cover/'+encodeURIComponent(edition.code);iconPreview.style.cssText='width:64px;height:64px;object-fit:contain;border-radius:12px;background:var(--season-sheet);border:1px solid var(--season-border)';iconInput.type='file';iconInput.accept='image/*';iconInput.hidden=true;iconReplace.type=iconReset.type='button';iconReplace.onclick=()=>iconInput.click();async function changeEditionIcon(file){try{iconReplace.disabled=iconReset.disabled=true;var options={method:file?'PUT':'DELETE'};if(file){var bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();options.body=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));options.headers={'Content-Type':'image/png'};}await api('/api/admin/championship/icon/'+encodeURIComponent(edition.code),options);iconPreview.src='/sonolus/rooms/cover/'+encodeURIComponent(edition.code)+'?v='+Date.now();iconStatus.textContent=file?'Icon updated':'Server icon restored';}catch(e){iconStatus.textContent=e.message||'Icon update failed';}finally{iconReplace.disabled=iconReset.disabled=false;iconInput.value='';}}iconInput.onchange=()=>{if(iconInput.files[0])changeEditionIcon(iconInput.files[0]);};iconReset.onclick=()=>{if(confirm('Remove custom icon and use the server icon?'))changeEditionIcon(null);};iconPanel.style.cssText='background:var(--season-sheet);border-color:var(--season-border);color:var(--season-ink)';for(const button of [iconReplace,iconReset])button.style.cssText='background:var(--season-accent);color:var(--season-sheet);border-color:var(--season-border)';iconPanel.append(iconPreview,iconReplace,iconReset,iconInput,iconStatus);cardDetails.prepend(iconPanel);}if(editing){var removeEdition=make('button','button small danger championship-edit-delete',''),cancel=make('button','button small championship-edit-cancel','Cancel'),save=make('button','button primary small','Save'),saveStatus=make('span','status','');removeEdition.type=cancel.type=save.type='button';removeEdition.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();if(!confirm('Delete '+edition.name+' and all its data?'))return;var previous=champStore.editions.slice();champStore.editions=champStore.editions.filter(function(item){return item.code!==edition.code;});champCardEditCode='';champCardEditSnapshot=null;champCardEditPhase='';save.disabled=true;removeEdition.disabled=true;setStatus(saveStatus,'Deleting edition...',null,0);saveChampStore('Edition deleted.').then(function(){state.championships=champStore.editions;state.champCardExpanded=state.champCardExpanded||{};delete state.champCardExpanded[edition.code];renderChampionship();renderPublicChampResults();renderChampResults();}).catch(function(error){champStore.editions=previous;state.championships=champStore.editions;champCardEditCode=edition.code;champCardEditSnapshot=JSON.stringify(previous);renderChampionship();setStatus($('championshipAdminStatus'),error.message||'Could not delete edition.','error');});});cancel.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();champStore.editions=JSON.parse(champCardEditSnapshot||'[]');state.championships=champStore.editions;champSavedRevision=champDraftRevision;champCardEditCode='';champCardEditSnapshot=null;champCardEditPhase='';renderChampionship();});save.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();edition.name=edition.name.trim()||'Untitled Edition';save.disabled=true;cancel.disabled=true;setStatus(saveStatus,'Saving Championship data...',null,0);saveChampStore('Edition details saved.').then(function(){champCardEditCode='';champCardEditSnapshot=null;champCardEditPhase='';state.championships=champStore.editions;renderChampionship();renderPublicChampResults();renderChampResults();}).catch(function(error){save.disabled=false;cancel.disabled=false;setStatus(saveStatus,error.message||'Could not save this edition to Championship storage.','error',0);});});removeEdition.setAttribute('aria-label','Delete edition');removeEdition.title='Delete edition';removeEdition.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/></svg>';if(!champCardEditPhase){cardHeader.style.position='relative';editionTitle.style.paddingRight='76px';removeEdition.style.cssText='position:absolute;right:30px;top:50%;transform:translateY(-50%);padding:0;width:28px;height:28px;min-height:0;border:0;background:transparent;color:var(--season-accent);display:grid;place-items:center';cardHeader.after(removeEdition);card.style.position='relative';removeEdition.style.top=(cardHeader.offsetTop+cardHeader.offsetHeight/2)+'px';requestAnimationFrame(()=>{removeEdition.style.top=(cardHeader.offsetTop+cardHeader.offsetHeight/2)+'px'});}var phaseActions=make('div','championship-card-edit-actions');phaseActions.append(saveStatus,cancel,save);
if(champCardEditPhase){var target=champCardEditPhase==='spotlight'?cardDetails:champCardEditPhase==='qualification'?qualificationSection:champCardEditPhase==='group'?groupSection:finalsSection;var addActions=champCardEditPhase==='spotlight'?spotlightEndAnchor:target.querySelector('.championship-inline-set-actions');if(addActions){phaseActions.prepend(...Array.from(addActions.children));addActions.remove();}phaseActions.classList.add('championship-phase-edit-actions');phaseActions.before(saveStatus);target.append(saveStatus,phaseActions);}
else{var artworkActions=cardDetails.querySelector('.championship-artwork-actions');if(artworkActions){artworkActions.append(cancel,save);artworkActions.classList.add('championship-card-edit-actions');iconPanel.after(artworkActions,saveStatus);artworkActions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px;justify-content:flex-end';}else editActions.append(phaseActions);}}if(editing&&!champCardEditPhase)cardDetails.appendChild(editActions);}root.appendChild(card);
});updateChampionshipCountdowns();
}
var resultSnapshot=null, pendingPP=new Set(), failedPP=new Set();
var groupRoundSequence=0,groupViews=new Map();
function rememberResultDetails(element,view,key,initial){
    element.open=view.has(key)?view.get(key):initial;
    element.addEventListener('toggle',function(){
        if(element.isConnected)view.set(key,element.open);
    });
}
function championshipJudgments(score,perfect,hasCombo){
    var stats=make('div','performance-judgments championship-result-performance-judgments');[['Perfect',perfect,false],['Great',Number(score.great||0),false],['Good',Number(score.good||0),false],['Miss',Number(score.miss||0),false],['Combo',hasCombo?Number(score.combo||0):'—',true]].forEach(function(item){var stat=make('div','judgment-stat'+(item[2]?' is-combo':''));stat.append(make('span','',item[0]),make('strong','',item[1]===null?'—':item[1]));stats.appendChild(stat);});
    return stats;
}
function groupRoundTime(value){
    var date=new Date(value);
    if(!Number.isFinite(date.getTime()))return '';
    var iso=date.toISOString();
    return iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(2,4)+' '+iso.slice(11,19)+' UTC';
}
function groupRoundTitle(r){
    var stamp=groupRoundTime(r.endedAtUTC);
    var difficulty=[String(r.difficulty||'').toUpperCase(),r.rating?'Lvl.'+r.rating:''].filter(Boolean).join(' ');
    return [globalThis.xxSongTitles?.chart(r)||r.song||r.label||r.kind,difficulty,stamp].filter(Boolean).join(' · ');
}
function effectiveGroupPlays(rows){
    var originals=new Map(),history=new Map(),sources=new Map(),results=new Map();
    function legacyKey(r){
        return JSON.stringify([r.group,r.mode,r.levelUrl||r.chartId||r.song||'',String(r.label||'').split('•')[0].trim(),r.handle]);
    }
    function key(id,row){return JSON.stringify([row.group,id,row.handle]);}
    var ordered=rows.filter(r=>r.group!=='Q').sort((a,b)=>a.endedAtUTC.localeCompare(b.endedAtUTC));
    ordered.forEach(function(r){
        if(r.kind==='rewind')return;
        originals.set(key(r.id,r),r);
        sources.set(r,[r]);
        results.set(r,r);
    });
    ordered.forEach(function(r){
        if(r.kind!=='rewind'){
            if(!r.kind||r.kind==='tournament')history.set(legacyKey(r),r);
            return;
        }
        var original=r.rewindOf?originals.get(key(r.rewindOf,r)):history.get(legacyKey(r));
        if(!original)return;
        sources.get(original).push(r);
        var applied=r.rewindApplied?r.rewindApplied==='yes':r.grade!=='X'&&(r.points>0||results.get(original).grade==='X');
        if(applied)results.set(original,r);
    });
    var base=new Map(),attempts=new Map();
    results.forEach(function(result,original){
        base.set(result,original);
        attempts.set(result,sources.get(original));
    });
    return {plays:Array.from(results.values()),base:base,attempts:attempts};
}
function syncPlacementPickers(ed,p){
    document.querySelectorAll('.championship-group-picker[data-player]').forEach(function(select){
        if(select.dataset.player!==p.handle||select.dataset.edition!==ed.code)return;
        select.value=select.dataset.placement==='group'?(p.finalsBracket==='lower'?'L':p.groupId||''):(p.finalsBracket==='lower'?'':p.finalsBracket||'');
    });
}
function placementPicker(ed,player,groupStage){
    var select=make('select','championship-group-picker');
    select.dataset.player=player.handle;
    select.dataset.edition=ed.code;
    select.dataset.placement=groupStage?'group':'finals';
    select.setAttribute('aria-label',(groupStage?'Group or lower bracket for ':'Finals bracket for ')+(player.displayName||player.name||player.handle));
    function option(value,text,title){
        var opt=make('option','',text);opt.value=value;opt.title=title;select.appendChild(opt);
    }
    option('','','Unassigned');
    var participant=(ed.participants||[]).find(p=>p.handle===player.handle);
    if(groupStage){
        (ed.groups||[]).forEach(function(g){
            if(g.id!=='L')option(g.id,String(g.id).replace(/^group\\s*/i,'').toUpperCase(),g.name||g.id);
        });
        if(!isUltimateChampionship(ed))option('L','L','Lower Bracket');
        select.value=participant&&participant.finalsBracket==='lower'?'L':participant&&participant.groupId||'';
    }else{
        option('upper','U','Upper Bracket');
        option('middle','M','Middle Bracket');
        select.value=participant&&participant.finalsBracket!=='lower'?participant.finalsBracket:'';
    }
    select.onchange=function(){
        var p=(ed.participants||[]).find(p=>p.handle===player.handle);
        if(!p){
            if(!select.value)return;
            p={handle:player.handle,displayName:player.name||player.handle,groupId:player.group||'',finalsBracket:'',qualificationScores:[],results:[],skill:null};
            (ed.participants||(ed.participants=[])).push(p);
        }
        if(groupStage){
            p.groupId=select.value==='L'?'':select.value;
            if(select.value==='L')p.finalsBracket='lower';
            else if(p.finalsBracket==='lower')p.finalsBracket='';
        }else p.finalsBracket=select.value;
        syncPlacementPickers(ed,p);
        markChampResultsDirty(ed);
    };
    return select;
}
function renderGroupRounds(ed,root,editing){
    var merged=effectiveGroupPlays(ed.rounds||[]),groups=new Map(),playsForEdition=merged.plays;
    playsForEdition.forEach(function(r){
        if(!groups.has(r.group))groups.set(r.group,[]);
        groups.get(r.group).push(r);
    });
    if(!groups.size)return;
    if(!root.classList.contains('championship-phase-section'))root.appendChild(make('h3','championship-results-heading','Group Phase'));
    function compare(a,b){return b.points-a.points||b.perfect-a.perfect||b.combo-a.combo;}
    function paintRanking(target,rows,assign){
        target.textContent='';
        // Legacy Ranked Match points and PP use different units.
        ['pp','rankedMatch'].forEach(function(mode){
            var totals=new Map();
            rows.filter(r=>r.mode===mode).forEach(function(r){
                if(!totals.has(r.handle))totals.set(r.handle,{handle:r.handle,group:r.group,name:r.player||r.handle,points:0,perfect:0,combo:0});
                var t=totals.get(r.handle);
                t.points+=r.points;
                if(r.points>0){t.perfect+=r.perfect;t.combo+=r.combo;}
            });
            Array.from(totals.values()).sort(compare).forEach(function(t,i){
                var row=make('div','championship-skill-row');
                row.append(make('strong','championship-skill-rank','#'+(i+1)),playerLink(t.handle,t.name,'championship-skill-user'),make('strong','championship-skill-value',mode==='pp'?Math.ceil(t.points)+'pp':t.points+' pts'));
                if(assign&&editing&&!isUltimateChampionship(ed))row.appendChild(placementPicker(ed,t,false));
                target.appendChild(row);
            });
        });
    }
    var overall=make('div','championship-skill-ranking');
    paintRanking(overall,playsForEdition,true);
    root.appendChild(overall);
    function reset(parent,rows,label){
        if(!editing)return;
        var button=make('button','button small danger',label);
        button.type='button';
        button.onclick=function(){
            if(!confirm(label+'? Save to apply this change.'))return;
            var removed=new Set(rows.flatMap(r=>merged.attempts.get(r)));
            ed.rounds=ed.rounds.filter(r=>!removed.has(r));
            markChampResultsDirty(ed);
            renderPublicChampResults();
        };
        parent.appendChild(button);
    }
    groups.forEach(function(rows,key){
        var box=make('details','championship-results-user group-results'),rounds=new Map();
        rows.forEach(function(r){
            var id=merged.base.get(r).id;
            if(!rounds.has(id))rounds.set(id,[]);
            rounds.get(id).push(r);
        });
        box.appendChild(make('summary','','Group '+key));
        var viewKey=JSON.stringify([ed.code,key,root.classList.contains('championship-phase-section')]);
        if(!groupViews.has(viewKey))groupViews.set(viewKey,new Map());
        var view=groupViews.get(viewKey);
        rememberResultDetails(box,view,'expanded',false);
        var standings=make('div','championship-skill-ranking');
        paintRanking(standings,rows);box.appendChild(standings);
        var tabs=make('div','group-round-tabs'),entries=[];
        tabs.setAttribute('role','tablist');
        tabs.setAttribute('aria-label','Group '+key+' rounds');
        tabs.setAttribute('aria-orientation','vertical');
        box.appendChild(tabs);
        function activate(index){
            view.set('round',entries[index].roundId);
            entries.forEach(function(entry,i){
                entry.tab.setAttribute('aria-selected',String(index===i));
                entry.tab.tabIndex=index===i?0:-1;
                entry.panel.hidden=index!==i;
            });
        }
        rounds.forEach(function(plays){
            var r=merged.base.get(plays[0]),index=entries.length,tab=make('button','group-round-tab',groupRoundTitle(r));
            var detail=make('div','group-round'),id='group-round-'+(++groupRoundSequence);
            var title=tab.textContent;
            if(title.endsWith(' UTC')&&title.includes(' · ')){
                var split=title.lastIndexOf(' · ')+3;
                var stamp=make('time','',title.slice(split));
                stamp.dateTime=r.endedAtUTC;
                tab.textContent=title.slice(0,split);tab.appendChild(stamp);
            }
            entries.push({tab:tab,panel:detail,roundId:r.id});
            tab.type='button';tab.id=id+'-tab';tab.setAttribute('role','tab');
            tab.setAttribute('aria-controls',id);
            detail.id=id;detail.setAttribute('role','tabpanel');detail.setAttribute('aria-labelledby',tab.id);
            tab.onclick=function(){activate(index);};
            tab.onkeydown=function(event){
                var count=entries.length,keys={ArrowDown:(index+1)%count,ArrowUp:(index+count-1)%count,Home:0,End:count-1};
                var next=keys[event.key];
                if(typeof next!=='number')return;
                event.preventDefault();activate(next);entries[next].tab.focus();
            };
            tabs.appendChild(tab);
            var color=({easy:'#58a85a',normal:'#4b9bd8',hard:'#e6b83f',expert:'#e45b58',master:'#9b62c9',append:'#c05ca8'})[String(resolveChampionshipDifficulty(r.difficulty,r)||'').trim().toLowerCase()];
            var jacket=r.jacketUrl||championshipJacketForUrl(r.levelUrl)||UNKNOWN_JACKET;
            plays.sort(compare).forEach(function(play,rank){
                var pp=play.mode==='pp',card=make('details','championship-result-performance group-play');
                var head=make('summary','championship-result-performance-summary'),img=make('img','championship-result-performance-jacket');
                var info=make('div','championship-result-performance-info'),line=make('div','championship-result-performance-details');
                var grades={allPerfect:'ALL PERFECT',fullCombo:'FULL COMBO',pass:'PASS',fail:'FAIL',X:'X'};
                var badge=make('span','championship-result-full-combo',grades[play.grade]||play.grade);
                function scoreText(){return pp?play.points.toFixed(1)+'pp':play.points+' pts';}
                var points=make('strong','championship-result-performance-pp',scoreText());
                head.style.setProperty('--result-difficulty-color',color||'#888');rememberResultDetails(card,view,JSON.stringify([r.id,play.handle,editing]),false);
                img.alt='';img.loading='lazy';img.onerror=function(){img.onerror=null;img.src=UNKNOWN_JACKET;};img.src=jacket;
                info.append(playerLink(play.handle,play.player||play.handle,'championship-result-performance-title'),make('span','muted','#'+play.handle),badge);
                head.append(img,info,points);card.append(head,line);
                if(editing){
                    var grid=make('div','round-fields');
                    ['perfect','great','good','miss','combo','points'].forEach(function(field){
                        var label=make('label','qualification-score-field',field.toUpperCase()),input=make('input');
                        input.type='number';input.min='0';input.step=field==='points'&&pp?'any':'1';input.value=String(play[field]);
                        input.onchange=function(){
                            if(!input.checkValidity()||!input.value){input.value=String(play[field]);return;}
                            play[field]=Number(input.value);points.textContent=scoreText();
                            paintRanking(standings,rows);
                            paintRanking(overall,playsForEdition,true);
                            markChampResultsDirty(ed);
                        };
                        label.appendChild(input);grid.appendChild(label);
                    });
                    var grade=make('select');
                    ['allPerfect','fullCombo','pass','fail','X'].forEach(function(value){grade.appendChild(make('option','',value));});
                    grade.value=play.grade;grade.onchange=function(){play.grade=grade.value;badge.textContent=grades[play.grade];markChampResultsDirty(ed);};
                    line.append(grid,grade);reset(line,[play],'Reset player');
                }else{
                    line.appendChild(championshipJudgments(play,play.perfect,true));
                }
                if(play!==merged.base.get(play)){
                    var rewind=make('div','group-rewind','Rewind • '+groupRoundTime(play.endedAtUTC));
                    detail.append(card,rewind);
                }else detail.appendChild(card);
            });
            var resetActions=make('div','group-reset-actions');reset(resetActions,plays,'Reset round');reset(resetActions,rows,'Reset group');detail.appendChild(resetActions);box.appendChild(detail);
        });
        activate(Math.max(0,entries.findIndex(entry=>entry.roundId===view.get('round'))));
        root.appendChild(box);
    });
}
var resultDirectoryHandles=null;
function refreshResultUserButtons(){
 resultDirectoryHandles=new Set(adminUsers.map(u=>String(u.handle)));
 document.querySelectorAll('[data-result-user]').forEach(button=>{
  button.hidden=!state.admin||resultDirectoryHandles.has(button.dataset.resultUser);
 });
}
function appendResultUserButton(summary,p){
 var handle=String(p.handle||'').trim(),name=String(p.displayName||handle).trim()||handle;
 if(!state.admin||!/^[0-9]{1,24}$/.test(handle))return;
 var button=make('button','button small','Add to Users');
 button.type='button';button.dataset.resultUser=handle;
 button.hidden=!resultDirectoryHandles||resultDirectoryHandles.has(handle);
 button.style.cssText='margin-left:auto;padding:4px 8px;font-size:11px;vertical-align:middle;flex-shrink:0';
 button.setAttribute('aria-label','Add '+name+' · '+handle+' to Users');
 button.onclick=async function(event){
  event.preventDefault();event.stopPropagation();
  if(!state.admin||button.disabled||!resultDirectoryHandles||resultDirectoryHandles.has(handle))return;
  if(!confirm('Add '+name+' · '+handle+' to Users?'))return;
  button.disabled=true;
  try{
   var data=await api('/api/admin/users',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:handle,displayName:name})});
   if(!state.admin)return;
   if(!adminUsers.some(u=>String(u.handle)===handle))adminUsers.push(data.user);
   publicDirectoryPromise=null;publicDirectoryAt=0;
   renderUserDirectory();syncUserSelects();
  }catch(error){alert(error.message||'Could not add user.');}
  finally{button.disabled=false;}
 };
 summary.appendChild(button);
}
function qualificationSkill(participant){if(!state.admin&&!(participant.qualificationScores||[]).length)return Number(participant.skill)||0;var performances=(participant.qualificationScores||[]).map(function(x){return Number(x.pp);}).filter(function(x){return Number.isFinite(x)&&x>=0;}).sort(function(x,y){return y-x;}).slice(0,6);return performances.reduce(function(total,value,index){return total+Math.pow(0.6,index)*value;},0);}\nfunction qualificationStatusBadge(ed,p){var visible=state.admin||String(p.handle)===String(state.handle),value=qualificationSkill(p),has=p.skill!=null||p.qualificationScores?.length,status=visible?(has&&ed.qualificationStandard!=null&&value>=ed.qualificationStandard?'Q':has&&ed.entryStandard!=null&&value>=ed.entryStandard?'q':''):(p.qualificationStatus||'');var wrap=make('span','qualification-status-wrap');if(!status)return wrap;var next=ed.entryStandard!=null?ed.entryStandard:ed.qualificationStandard,label=status==='Q'?'Qualification standard met':status==='q'?'Qualified through entry standard':next!=null?'Next standard: '+(ed.entryStandard!=null?'Entry':'Qualification')+' · '+Math.round(next)+' SK!LL · '+Math.max(0,Math.ceil(next-value))+' remaining':'No standard configured';var badge=make('button','championship-skill-status',status||'—');badge.type='button';badge.dataset.status=status;badge.title=label;badge.setAttribute('aria-label',label);badge.setAttribute('aria-expanded','false');var tip=make('span','qualification-status-tip',label);badge.onclick=function(e){e.preventDefault();e.stopPropagation();var open=wrap.classList.toggle('open');badge.setAttribute('aria-expanded',String(open));};wrap.append(badge,tip);return wrap;}
function renderPublicChampResults(){var root=$('championshipResultsContent');if(!root)return;var editions=state.admin?(champStoreLoaded?champStore.editions:state.championships):state.championships;if(!editions.length&&!champStoreLoaded){if(!root.children.length)root.appendChild(make('div','empty-state','Loading results...'));return;}root.textContent='';editions.filter(function(ed){return championshipYearOf(ed)===state.championshipYear;}).forEach(function(ed){var period=ed.periods&&ed.periods.qualification||{},end=Date.parse(period.endsAt||''),start=Date.parse(period.startsAt||''),over=Number.isFinite(end)&&Date.now()>=end,started=Number.isFinite(start)&&Date.now()>=start,users=ed.participants||[],charts=[...(ed.qualification&&ed.qualification.A||[]),...(ed.qualification&&ed.qualification.B||[])],card=make('section','panel championship-season-card championship-results-card');card.classList.add('championship-season-'+championshipSeasonKey(ed.name,ed.theme));card.appendChild(make('h2','championship-season-title',ed.name));var editActions=null;if(state.admin){editActions=make('div','championship-card-edit-actions');if(champResultsEditCode===ed.code){var dirtyStatus=make('span','status',champResultsDirtyCode===ed.code?'Unsaved changes':'');dirtyStatus.setAttribute('data-champ-results-dirty',ed.code);var cancelResults=make('button','button small championship-results-edit-cancel','Cancel'),saveResults=make('button','button primary small','Save');cancelResults.type=saveResults.type='button';cancelResults.addEventListener('click',function(){if(resultSnapshot){Object.assign(ed,JSON.parse(resultSnapshot.edition));champDraftRevision=resultSnapshot.revision;}resultSnapshot=null;champResultsEditCode='';champResultsDirtyCode='';renderChampionship();renderPublicChampResults();});saveResults.addEventListener('click',function(){saveResults.disabled=true;cancelResults.disabled=true;Promise.all(Array.from(pendingPP)).then(function(){if(failedPP.size||pendingPP.size)throw new Error('Check pending PP calculations before saving.');return saveChampStore('Results saved.');}).then(function(){resultSnapshot=null;champResultsEditCode='';champResultsDirtyCode='';renderChampionship();renderPublicChampResults();}).catch(function(err){dirtyStatus.textContent=err.message||'Save failed';saveResults.disabled=false;cancelResults.disabled=false;});});editActions.append(dirtyStatus,cancelResults,saveResults);}else{var editButton=make('button','button small championship-results-edit-button','Edit');editButton.type='button';editButton.addEventListener('click',function(){if(champResultsEditCode)return;resultSnapshot={edition:JSON.stringify(ed),revision:champDraftRevision,corrections:new Set()};failedPP.clear();champResultsEditCode=ed.code;champResultsDirtyCode='';renderPublicChampResults();});editActions.appendChild(editButton);}}if(state.admin||over){var stats=make('div','championship-qualification-stats'),ultimate=isUltimateChampionship(ed),counts=ed.qualificationCounts,eligible=users.filter(function(p){return p.skill!=null||(p.qualificationScores||[]).length;});function stat(label,value){stats.appendChild(make('div','',label+' • '+value));}function threshold(label,value){if(value!=null)stat(label,value+'pp');}if(ultimate){threshold('Entry Standard',ed.entryStandard);if(ed.entryStandard!=null)stat('Entries',counts?counts.entries:eligible.filter(p=>qualificationSkill(p)>=ed.entryStandard&&p.groupId!=='Wildcard').length);var wildcards=users.filter(p=>String(p.groupId).toLowerCase()==='wildcard').length;stats.appendChild(make('div','',wildcards+' Qualified through seasonal titles'));}else{threshold('Qualification Standard',ed.qualificationStandard);threshold('Entry Standard',ed.entryStandard);if(ed.qualificationStandard!=null){var n=Math.min(99,counts?counts.qualified:eligible.filter(p=>qualificationSkill(p)>=ed.qualificationStandard).length),quota=[[3,1,3,0],[3,1,3,1],[3,1,3,2],[4,1,5,0],[4,1,4,1],[4,1,4,2],[5,1,6,0],[4,2,4,0],[4,2,3,1],[4,2,3,2],[4,2,3,3],[5,2,5,0],[5,2,4,1],[5,2,4,2],[5,2,4,3],[6,2,6,0],[5,3,3,0],[5,3,2,1],[5,3,2,2],[5,3,1,3],[5,3,1,4],[6,3,2,0],[6,3,2,1],[6,3,1,2],[6,3,1,3],[6,3,0,4],[7,3,2,0],[6,3,5,0],[6,3,5,1],[6,3,4,2],[6,3,4,3],[6,3,3,4],[6,3,3,5],[7,3,5,0],[7,3,5,1],[7,3,4,2],[7,3,4,3],[7,3,3,4],[7,3,3,5],[6,4,5,0],[6,4,5,1],[6,4,4,2],[6,4,4,3],[6,4,3,4],[6,4,3,5],[6,4,2,6],[6,4,2,7],[7,4,5,0],[7,4,5,1],[7,4,4,2],[7,4,4,3],[7,4,3,4],[7,4,3,5],[7,4,2,6],[7,5,1,0],[7,5,1,1],[7,5,1,2],[7,5,0,3],[7,5,0,4],[7,4,6,5],[7,4,6,6],[7,4,5,7],[7,4,5,8],[8,5,1,0],[8,5,1,1],[8,5,0,2],[8,5,0,3],[8,4,7,4],[8,4,7,5],[8,4,6,6],[8,4,6,7],[8,4,5,8],[9,5,1,0],[9,5,0,1],[9,5,0,2],[9,4,8,3],[9,4,8,4],[9,4,7,5],[9,4,7,6],[9,4,6,7],[9,4,6,8],[10,5,0,0],[10,5,0,1],[10,4,9,2],[10,4,9,3],[10,4,8,4],[10,4,8,5],[10,4,7,6],[10,4,7,7],[10,4,6,8],[11,5,0,0]][n-9];stat('Entries',n);stat('Groups',quota?quota[0]:'Not determined');if(quota)stats.appendChild(make('div','',quota[0]*quota[1]+' Qualified through group placement (Top '+quota[1]+'), '+quota[2]+' Qualified through ranking, '+quota[3]+' Direct Qualifier'+(quota[3]===1?'':'s')+'.'));if(ed.entryStandard!=null)stat('Lower Bracket Entries',Math.min(39,counts?counts.lower:eligible.filter(p=>qualificationSkill(p)>=ed.entryStandard&&qualificationSkill(p)<ed.qualificationStandard).length));}}card.appendChild(stats);}renderGroupRounds(ed,card,state.admin&&champResultsEditCode===ed.code);if(!users.length&&(state.admin||over)){if(state.admin){var emptyResults=make('div','championship-results-users');emptyResults.appendChild(make('h3','championship-results-heading','Qualification results'));if(champResultsEditCode===ed.code)renderChampResults(ed,emptyResults);else emptyResults.appendChild(make('div','empty-state','No results recorded yet.'));card.appendChild(emptyResults);}if(editActions)card.appendChild(editActions);root.appendChild(card);return;}if(!started&&!state.admin){card.appendChild(make('div','empty-state','Qualification results will appear when the round starts.'));if(editActions)card.appendChild(editActions);root.appendChild(card);return;}if(state.admin||over){var sorted=state.admin?users.slice().sort((a,b)=>qualificationSkill(b)-qualificationSkill(a)):users,ranking=make('div','championship-skill-ranking');ranking.appendChild(make('h3','championship-results-heading','SK!LL'));sorted.forEach(function(p,i){var row=make('div','championship-skill-row'),groupCell=make('span','championship-skill-group');if(state.admin&&champResultsEditCode===ed.code){groupCell.appendChild(placementPicker(ed,p,true));}else{var assignedGroup=(ed.groups||[]).find(function(g){return String(g.id)===String(p.groupId||'');});groupCell.textContent=String(p.groupId||'').replace(/^group\\s*/i,'').toUpperCase();}var participantName=rankedPlayerLink(p.handle,p.displayName||p.handle);participantName.classList.add('championship-skill-user');var skillValue=make('strong','championship-skill-value',state.admin||String(p.handle)===String(state.handle)?(p.skill!=null||p.qualificationScores?.length?String(Math.round(qualificationSkill(p))):'—'):'');var statusCell=qualificationStatusBadge(ed,p);row.append(make('strong','championship-skill-rank','#'+(i+1)),participantName,statusCell,skillValue);if((state.admin&&champResultsEditCode===ed.code)||((state.admin||over)&&p.groupId))row.appendChild(groupCell);ranking.appendChild(row);});card.appendChild(ranking);}if(!over&&!state.admin){var own=users.find(p=>String(p.handle)===String(state.handle));if(own){card.appendChild(make('h3','championship-results-heading','Qualifications'));var ownSkill=qualificationSkill(own),nextStandard=ed.entryStandard!=null&&ownSkill<ed.entryStandard?['Entry Standard',ed.entryStandard]:ed.qualificationStandard!=null&&ownSkill<ed.qualificationStandard?['Qualification Standard',ed.qualificationStandard]:null;if(nextStandard)card.appendChild(make('div','qualification-next-standard',nextStandard[0]+' • '+Math.round(nextStandard[1])+'pp'));if(own.skill!=null||own.qualificationScores?.length)card.appendChild(make('strong','qualification-user-skill','SK!LL · '+Math.round(ownSkill)));card.appendChild(renderQualificationPerformanceCard(own,charts));}else card.appendChild(make('div','empty-state','Your first valid score adds you automatically. Play in the Qualifications room, send a replay to XX! or post a replay on the UntitledCharts leaderboard. Leaderboard scores can take a few minutes to appear.'));}var groupEnd=Math.max(0,...(ed.groups||[]).map(g=>Date.parse(championshipGroupPeriod(ed,g).endsAt||'')).filter(Number.isFinite)),groupOver=groupEnd>0&&Date.now()>=groupEnd+30*60*1000,finalEnds=[ed.periods&&ed.periods.finals&&ed.periods.finals.endsAt,ed.periods&&ed.periods.finals&&ed.periods.finals.middleBracket&&ed.periods.finals.middleBracket.endsAt,ed.periods&&ed.periods.finals&&ed.periods.finals.lowerBracket&&ed.periods.finals.lowerBracket.endsAt].map(function(value){return Date.parse(value||'');}).filter(Number.isFinite),finalEnd=finalEnds.length?Math.max.apply(null,finalEnds):NaN,finalOver=Number.isFinite(finalEnd)&&Date.now()>=finalEnd;[['group','Group Stage',groupOver],['finals',isUltimateChampionship(ed)?'Final': 'Finals',finalOver]].forEach(function(phase){if(phase[0]==='group'&&(isUltimateChampionship(ed)))return;if(!phase[2]&&!state.admin)return;var records=[];users.forEach(function(p){(p.results||[]).filter(r=>r.phase===phase[0]).forEach(function(r){records.push({participant:p,result:r});});});if(!records.length)return;var section=make('section','championship-round-results');section.appendChild(make('h3','championship-results-heading',phase[1]+' Results'));records.forEach(function(entry){var row=make('div','championship-round-result');row.append(make('strong','',entry.result.label||'Untitled song'),playerLink(entry.participant.handle,entry.participant.displayName||entry.participant.handle),make('span','',' · '+entry.result.value+(entry.result.note?' · '+entry.result.note:'')));section.appendChild(row);});card.appendChild(section);});if(state.admin){var all=make('div','championship-results-users');all.appendChild(make('h3','championship-results-heading','Qualification results'));if(champResultsEditCode===ed.code)renderChampResults(ed,all);else users.forEach(function(p){var details=make('details','championship-results-user');rememberResultDetails(details,groupViews,JSON.stringify(['qualification',ed.code,p.handle]),false);var summary=make('summary','qualification-result-user-summary');var identity=make('span','qualification-result-user-identity');identity.append(playerLink(p.handle,p.displayName||p.handle),' · '+p.handle+((state.admin||over)&&p.groupId?' · Group '+p.groupId:''));summary.append(identity);appendResultUserButton(summary,p);details.appendChild(summary);details.appendChild(renderQualificationPerformanceCard(p,charts));all.appendChild(details);});card.appendChild(all);}if(editActions)card.appendChild(editActions);root.appendChild(card);});if(!(state.championships||[]).length)root.appendChild(make('div','empty-state','No active Championship editions have been published yet.'));}function renderQualificationPerformanceCard(p,charts){var box=make('div','championship-performance-list'),visibleCharts=(charts||[]).filter(function(song){var title=String(song&&song.title||'').trim();return title&&title.toLowerCase()!=='untitled song';}),shown=0,diffColors={easy:'#58a85a',normal:'#4b9bd8',hard:'#e6b83f',expert:'#e45b58',master:'#9b62c9',append:'#c05ca8'};visibleCharts.forEach(function(song){var score=(p.qualificationScores||[]).find(x=>x.chartId===song.id);if(!score)return;var fields=['great','good','miss','combo'],hasResult=fields.some(function(key){return score[key]!==null&&score[key]!==undefined&&score[key]!=='';});if(!hasResult)return;var difficulty=String(resolveChampionshipDifficulty(score.difficulty||song.difficulty,song)||'').trim().toLowerCase(),color=diffColors[difficulty]||'#888',noteCount=Number(score.noteCount||song.noteCount),hasCombo=score.combo!==null&&score.combo!==undefined&&score.combo!=='',perfect=noteCount>0?Math.max(0,noteCount-Number(score.great||0)-Number(score.good||0)-Number(score.miss||0)):null,isFullCombo=hasCombo&&noteCount>0&&Number(score.combo)>=noteCount,card=make('details','championship-result-performance'),summary=make('summary','championship-result-performance-summary'),img=make('img','championship-result-performance-jacket'),info=make('div','championship-result-performance-info'),footer=make('div','championship-result-performance-details');summary.style.setProperty('--result-difficulty-color',color);img.alt='';img.loading='lazy';img.src=song.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';info.append(window.xxSongTitles.bind(make('strong','championship-result-performance-title'),song));if(isFullCombo)info.append(make('span','championship-result-full-combo','FULL COMBO'));var ppValue=make('strong','championship-result-performance-pp',(Number(score.pp)||0).toFixed(1)+'pp');summary.append(img,info,ppValue);var stats=championshipJudgments(score,perfect,hasCombo);footer.appendChild(stats);card.append(summary,footer);box.appendChild(card);shown++;});if(!shown)box.appendChild(make('div','empty-state','No results recorded yet.'));return box;}var championshipLoadVersion=0;
function openChampionshipTab(){
    if(champEditSessionOpen())return;
    if(state.admin&&!$('championshipResultsTab').classList.contains('hidden')){
        championshipLoadVersion++;
        return loadChampionshipAdmin().catch(function(){});
    }
    return loadChampionship();
}
function loadChampionship(){
var requestVersion=++championshipLoadVersion;
if(!state.championships.length)$('championshipContent').textContent='Loading data...';
return Promise.all([scorePageRequest('/api/championship',()=>requestVersion===championshipLoadVersion),api('/api/site').catch(()=>({rooms:[]}))]).then(([data,site])=>{if(requestVersion!==championshipLoadVersion||champEditSessionOpen())return;state.qualificationRooms=site.rooms||[];state.championships=Array.isArray(data.editions)?championshipVisibleEditions(data.editions,Date.now(),String(state.handle||'')==='163292'):[];renderChampionship();renderPublicChampResults();if(state.admin)renderChampResults();}).catch(err=>{if(requestVersion!==championshipLoadVersion)return;if(!state.championships.length){var root=$('championshipContent');root.textContent=err.message||'Could not load Championship.';var retry=make('button','button small','Retry');retry.onclick=loadChampionship;root.append(retry);}});
}
var adminUsers=[],champStore={editions:[]},editingUserHandle='',champCardEditCode='',champCardEditSnapshot=null,champCardEditPhase='';state.champUrlEditMode=false;
function selectedEdition(){return (champStore.editions||[]).find(e=>e.code===$('champEditionSelect').value)||null;}function isUltimateChampionship(ed){return !!ed&&(/\\bULTIMATE\\b/i.test(String(ed.name||''))&&/20\\d{2}/.test(String(ed.name||''))||String(ed.theme||'').trim().toUpperCase()==='ULTIMATE');}
function blankPeriod(){return {startsAt:'',endsAt:''};}
function seasonDefaultPeriods(name){var raw=String(name||'').trim(),um=raw.match(/ULTIMATE.*?(20\\d{2})|^(20\\d{2}).*ULTIMATE/i);if(um){var uy=Number(um[1]||um[2]);function up(month,day,time){return new Date(Date.UTC(uy,month-1,day)).toISOString().replace(/\\.\\d{3}Z$/,'Z').replace(/T00:00:00Z$/,'T'+time+'Z');}return {spotlight:blankPeriod(),qualification:period(up(11,6,'01:00'),up(11,16,'23:59'))};}var m=raw.match(/^(WINTER|SPRING|SUMMER|FALL|AUTUMN)\\s+(20\\d{2})$/i);if(!m)return {spotlight:blankPeriod(),qualification:blankPeriod()};var y=Number(m[2]),season=m[1].toUpperCase(),first=({WINTER:12,SPRING:3,SUMMER:6,FALL:9,AUTUMN:9})[season],fy=first===12?y-1:y;function dt(month,day,time,year){var d=new Date(Date.UTC(year===undefined?(first===12&&month<=2?y:fy):year,month-1,day));return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')+'T'+time+'Z';}function period(a,b){return {startsAt:new Date(a).toISOString(),endsAt:new Date(b).toISOString()};}if(season==='FALL')return {spotlight:period(dt(8,26,'12:00',y),dt(9,20,'23:59',y)),qualification:period(dt(9,26,'01:00',y),dt(10,26,'23:59',y))};return {spotlight:period(dt(first,1,'12:00'),dt(first,26,'23:59')),qualification:period(dt(first===12?1:first+1,1,'01:00'),dt(first===12?2:first+2,6,'23:59'))};}function blankEdition(code,name){var defaults=seasonDefaultPeriods(name);return {code:code,name:name,theme:'',active:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),periods:{spotlight:defaults.spotlight,qualification:defaults.qualification,groupPhase:blankPeriod(),groups:{},finals:blankPeriod()},qualification:{enabled:false,A:[],B:[]},groupStage:{enabled:false,A:[],B:[]},finalsCharts:{separateBrackets:false,standard:[],upper:[],middle:[],lower:[]},groups:[],participants:[]};}
function localDateValue(v){if(!v)return '';var d=new Date(v);if(isNaN(d.getTime()))return '';return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')+'T'+String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');}
function isoDateValue(v){return v?new Date(v+'Z').toISOString():'';}function championshipGroupPeriod(ed,g){var own=g&&g.period||{},stored=ed&&ed.periods&&ed.periods.groups&&ed.periods.groups[g&&g.id]||{};return {startsAt:own.startsAt||stored.startsAt||'',endsAt:own.endsAt||stored.endsAt||''};}function nextChampionshipGroupStart(ed){var groups=ed&&Array.isArray(ed.groups)?ed.groups.filter(function(g){return !isCharterGroup(g.id);}):[],last=groups.length?groups[groups.length-1]:null;if(last){var previous=championshipGroupPeriod(ed,last),prior=previous.startsAt||previous.endsAt;if(prior&&Number.isFinite(Date.parse(prior)))return new Date(prior).toISOString();}var qualificationEnd=Date.parse(ed&&ed.periods&&ed.periods.qualification&&ed.periods.qualification.endsAt||'');if(!Number.isFinite(qualificationEnd))return '';var first=new Date(qualificationEnd);first.setUTCDate(first.getUTCDate()+5);first.setUTCHours(18,0,0,0);return first.toISOString();}function markChampResultsDirty(ed){champResultsDirtyCode=ed&&ed.code||'';var note=document.querySelector('[data-champ-results-dirty="'+champResultsDirtyCode+'"]');if(note)note.textContent='Unsaved changes';markChampionshipDraftDirty();}function markChampionshipDraftDirty(){champDraftRevision++;setStatus($('championshipAdminStatus'),'Unsaved changes. Use Save to apply them.',null,0);setStatus($('championshipAdminSaveStatus'),'Unsaved changes.',null);}function hasUnsavedChampionshipChanges(){return champDraftRevision>champSavedRevision;}
function championshipEditionStart(ed){var dates=championshipAllPeriods(ed).map(function(period){return Date.parse(period&&period.startsAt||'');}).filter(Number.isFinite);return dates.length?Math.min.apply(null,dates):Infinity;}function sortedChampionshipEditions(editions){return (editions||[]).slice().sort(function(a,b){return championshipEditionStart(a)-championshipEditionStart(b)||String(a.name||'').localeCompare(String(b.name||''));});}function syncEditionSelect(){var sel=$('champEditionSelect'),old=sel.value;sel.textContent='';var none=make('option','','Select edition');none.value='';sel.appendChild(none);sortedChampionshipEditions(champStore.editions).forEach(ed=>{var o=make('option','',ed.name);o.value=ed.code;sel.appendChild(o);});if(old&&champStore.editions.some(ed=>ed.code===old))sel.value=old;else{var latest=sortedChampionshipEditions(champStore.editions).slice().reverse()[0];sel.value=latest?latest.code:'';}syncParticipantEditionSelect();fillEditionFields();syncUserSelects();syncChampResultsEdition();renderChampResults();}
function syncParticipantEditionSelect(){var sel=$('champParticipantEdition');if(!sel)return;var old=sel.value,main=selectedEdition(),target=(champStore.editions||[]).find(e=>e.code===old)||main;sel.textContent='';sortedChampionshipEditions(champStore.editions).forEach(ed=>{var o=make('option','',ed.name);o.value=ed.code;sel.appendChild(o);});sel.value=target?target.code:'';}function fillEditionFields(){var ed=selectedEdition(),isUltimate=!!ed&&(isUltimateChampionship(ed));var finalsEditorHeading=$('champChartFinals').closest('.admin-editor-block').querySelector('h4');if(finalsEditorHeading)finalsEditorHeading.textContent=isUltimate?'Final':'Finals';$('champEditionWorkspace').classList.toggle('hidden',!ed);var ids=['champEditionName','champEditionTheme','champSpotStart','champSpotEnd','champQualStart','champQualEnd','champGroupPhaseStart','champFinalDate','champGroupId','champGroupDate','champParticipantUser','champParticipantGroup','champParticipantEdition','champParticipantBracket'];ids.forEach(id=>{var el=$(id);if(el)el.disabled=!ed;});['champEditionDelete','champGroupAdd'].forEach(id=>$(id).disabled=!ed);if(!ed){ids.forEach(id=>{var el=$(id);if(el)el.value='';});$('champChartQualification').textContent='';$('champChartGroupStage').textContent='';$('champChartFinals').textContent='';$('champGroupList').textContent='';$('champParticipantList').textContent='';$('champResultsList').textContent='';syncUserSelects();return;}$('champEditionName').value=ed.name;$('champEditionTheme').value=ed.theme||'';$('champSpotStart').value=localDateValue(ed.periods&&ed.periods.spotlight&&ed.periods.spotlight.startsAt);$('champSpotEnd').value=localDateValue(ed.periods&&ed.periods.spotlight&&ed.periods.spotlight.endsAt);$('champQualStart').value=localDateValue(ed.periods&&ed.periods.qualification&&ed.periods.qualification.startsAt);$('champQualEnd').value=localDateValue(ed.periods&&ed.periods.qualification&&ed.periods.qualification.endsAt);$('champGroupPhaseStart').value=localDateValue(ed.periods&&ed.periods.groupPhase&&ed.periods.groupPhase.startsAt);$('champFinalDate').value=localDateValue(ed.periods&&ed.periods.finals&&ed.periods.finals.startsAt);['champSpotStart','champSpotEnd','champGroupPhaseStart'].forEach(function(id){var field=$(id).closest('.field');if(field)field.classList.toggle('hidden',isUltimate);});var groupEditor=$('champGroupId').closest('.admin-editor-block'),groupCharts=$('champChartGroupStage').closest('.admin-editor-block');if(groupEditor)groupEditor.classList.toggle('hidden',isUltimate);if(groupCharts)groupCharts.classList.toggle('hidden',isUltimate);renderChampCharts();renderChampGroups();renderChampParticipants();renderChampResults();}
function syncUserSelects(){syncParticipantEditionSelect();var target=participantEdition(),user=$('champParticipantUser'),old=user.value;user.textContent='';adminUsers.forEach(u=>{var o=make('option','',(u.displayName||u.handle)+' · '+u.handle);o.value=u.handle;user.appendChild(o);});if(old)user.value=old;var group=$('champParticipantGroup'),gOld=group.value;group.textContent='';var none=make('option','','Unassigned');none.value='';group.appendChild(none);(target&&target.groups||[]).forEach(g=>{var o=make('option','',g.name||('Group '+g.id));o.value=g.id;group.appendChild(o);});var bracket=$('champParticipantBracket'),selected=target&&(target.participants||[]).find(p=>p.handle===user.value);group.value=selected?selected.groupId||'':'';if(bracket){var ultimateBracketEdit=!!(target&&isUltimateChampionship(target)),bracketField=bracket.closest('.field');if(bracketField)bracketField.classList.toggle('hidden',ultimateBracketEdit);bracket.value=ultimateBracketEdit?'':selected?selected.finalsBracket||'':'';}}
function championshipJacketForUrl(url){if(!url)return '';for(var edition of state.championships||[]){var pools=[...(edition.qualification&&edition.qualification.A||[]),...(edition.qualification&&edition.qualification.B||[]),...(edition.groupStage&&edition.groupStage.A||[]),...(edition.groupStage&&edition.groupStage.B||[]),...(edition.finalsCharts&&edition.finalsCharts.standard||[]),...(edition.finalsCharts&&edition.finalsCharts.upper||[]),...(edition.finalsCharts&&edition.finalsCharts.middle||[]),...(edition.finalsCharts&&edition.finalsCharts.lower||[])];var match=pools.find(chart=>chart&&chart.url===url);if(match&&match.jacketUrl)return match.jacketUrl;}return '';}
function chartArray(ed,phase,set){if(phase==='qualification'||phase==='groupStage'){ed[phase]=ed[phase]||{enabled:false,A:[],B:[]};ed[phase].A=ed[phase].A||[];ed[phase].B=ed[phase].B||[];return ed[phase][set];}ed.finalsCharts=ed.finalsCharts||{separateBrackets:false,standard:[],upper:[],middle:[],lower:[]};ed.finalsCharts.standard=ed.finalsCharts.standard||[];ed.finalsCharts.upper=ed.finalsCharts.upper||[];ed.finalsCharts.middle=ed.finalsCharts.middle||[];ed.finalsCharts.lower=ed.finalsCharts.lower||[];if(isUltimateChampionship(ed))return ed.finalsCharts.standard;return set==='B'?ed.finalsCharts.upper:set==='C'?ed.finalsCharts.lower:ed.finalsCharts.middle;}
function hasChartSetB(ed,phase){return phase==='finalsStandard'?Boolean(ed.finalsCharts&&ed.finalsCharts.separateBrackets):(ed[phase]&&ed[phase].B||[]).length>0;}
function renderChampCharts(){var ed=selectedEdition();if(!ed)return;var migrated=false;['qualification','groupStage'].forEach(function(key){var sets=ed[key]||{};['A','B'].forEach(function(set){(sets[set]||[]).forEach(function(chart){if(chart&&!String(chart.url||'').trim()&&String(chart.title||'').trim()){chart.url=chart.title;chart.title='';migrated=true;}});});});var finals=ed.finalsCharts||{};['standard','upper','middle','lower'].forEach(function(set){(finals[set]||[]).forEach(function(chart){if(chart&&!String(chart.url||'').trim()&&String(chart.title||'').trim()){chart.url=chart.title;chart.title='';migrated=true;}});});if(migrated)markChampionshipDraftDirty();var ultimate=isUltimateChampionship(ed),phases=[{key:'qualification',root:$('champChartQualification')},{key:'groupStage',root:$('champChartGroupStage')},{key:'finalsStandard',root:$('champChartFinals')}];phases.forEach(function(item){var root=item.root,block=root.closest('.admin-editor-block');if(block)block.classList.toggle('hidden',ultimate&&item.key==='groupStage');root.textContent='';var setB=!ultimate&&hasChartSetB(ed,item.key),sets=item.key==='finalsStandard'?(ultimate?['A']:['B'].concat(setB?['A']:[]).concat(['C'])):['A'].concat(setB?['B']:[]);sets.forEach(function(set){var count=item.key==='finalsStandard'?(ultimate?6:set==='C'?6:4):6;if(item.key==='finalsStandard'&&!ultimate)root.appendChild(make('div','championship-edit-heading',set==='B'?'Upper Bracket':set==='A'?'Middle Bracket':'Lower Bracket'));else if(setB)root.appendChild(make('div','championship-edit-heading','Set '+set));var arr=chartArray(ed,item.key,set);for(var i=0;i<count;i++){var chart=arr[i]||(arr[i]={id:item.key==='finalsStandard'?'F'+(i+1):'chart-'+set+'-'+(i+1),url:'',title:'',jacketUrl:''}),slot=make('div','championship-edit-slot'),img=make('img'),fields=make('div','championship-edit-fields'),prefix=item.key==='qualification'?'Q':item.key==='groupStage'?'G':ultimate?'F':set==='B'?'U':set==='A'?'M':'L',slotName=prefix+(i+1),slotLabel=item.key==='qualification'?(ultimate?slotName+' · '+(i<3?'OFFICIAL':'CUSTOM'):slotName+' · '+(setB?(i===0?'SPOTLIGHT':i===1?'OFFICIAL':'CUSTOM'):(i<2?'SPOTLIGHT':i===2?'OFFICIAL':'CUSTOM'))):item.key==='finalsStandard'&&ultimate?slotName+' · '+(['WINTER '+(championshipYearOf(ed)||''),'SPRING '+(championshipYearOf(ed)||''),'SUMMER '+(championshipYearOf(ed)||''),'FALL '+(championshipYearOf(ed)||''),'LOVED','ULTIMATE'][i]||'ULTIMATE'):slotName,urlField=make('div','field'),urlLabel=make('label','',slotLabel),urlInput=make('input');slot.dataset.phase=item.key;slot.classList.add('loading');img.alt=slotName+' jacket';img.decoding='async';img.loading='eager';var fallback='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138',jacket=chart.jacketUrl||championshipJacketForUrl(chart.url)||fallback;img.onload=function(target){return function(){target.classList.remove('loading');target.classList.add('loaded');};}(slot);img.onerror=function(target){return function(){if(this.dataset.fallbackApplied!=='1'&&this.src!==fallback){this.dataset.fallbackApplied='1';this.src=fallback;}else{target.classList.remove('loading');target.classList.add('loaded');}};}(slot);img.src=jacket;urlInput.type='text';urlInput.placeholder='Sonolus URL or chart title';urlInput.value=chart.url||chart.title||'';urlInput.dataset.previousUrl=urlInput.value;urlInput.addEventListener('input',function(index,chartSet,phase){return function(){var a=chartArray(selectedEdition(),phase,chartSet),entry=a[index]||(a[index]={id:'F'+(index+1),url:'',title:'',jacketUrl:''});entry.url=this.value.trim();entry.title='';markChampionshipDraftDirty();};}(i,set,item.key));urlInput.addEventListener('change',function(index,chartSet,phase,targetImage,targetSlot){return function(){var input=this,a=chartArray(selectedEdition(),phase,chartSet),entry=a[index]||{id:'chart-'+chartSet+'-'+(index+1),url:'',title:'',jacketUrl:''},nextUrl=input.value.trim();if(nextUrl!==input.dataset.previousUrl){entry.title='';entry.artists='';entry.author='';entry.difficulty='';entry.rating=null;entry.description='';entry.noteCount=null;entry.previewUrl='';entry.jacketUrl='';}entry.url=nextUrl;entry.title='';input.dataset.previousUrl=nextUrl;if(!nextUrl){champSetAlternates(entry,[]);targetSlot.querySelectorAll('input[data-alt-index]').forEach(x=>{x.value=''})}a[index]=entry;targetSlot.classList.add('loading');targetSlot.classList.remove('loaded');targetImage.dataset.fallbackApplied='0';targetImage.src=championshipJacketForUrl(entry.url)||fallback;markChampionshipDraftDirty();if(!nextUrl)return;var requestId=String((Number(input.dataset.previewRequest)||0)+1);input.dataset.previewRequest=requestId;api('/api/admin/championship/chart-preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:nextUrl})}).then(function(data){if(input.dataset.previewRequest!==requestId||input.value.trim()!==nextUrl)return;var current=chartArray(selectedEdition(),phase,chartSet)[index];if(!current||current.url!==nextUrl)return;if(data&&data.chart){var id=current.id,alts=champAlternateRows(current);Object.assign(current,data.chart);current.id=id;champSetAlternates(current,alts);}targetImage.dataset.fallbackApplied='0';targetImage.src=current.jacketUrl||fallback;targetSlot.classList.add('loading');targetSlot.classList.remove('loaded');markChampionshipDraftDirty();}).catch(function(error){if(input.dataset.previewRequest!==requestId||input.value.trim()!==nextUrl)return;targetImage.src=fallback;targetSlot.classList.add('loaded');markChampionshipDraftDirty();console.warn('Could not preview Championship chart:',error);});};}(i,set,item.key,img,slot));urlField.append(urlLabel,urlInput);fields.appendChild(urlField);fields.appendChild(musicImageButton(((phase,group,index)=>()=>chartArray(ed,phase,group)[index])(item.key,set,i)));if(item.key==='qualification'){var clearSong=make('button','button small danger','Remove song');clearSong.type='button';clearSong.addEventListener('click',function(index,chartSet){return function(){
var current=selectedEdition();if(!current)return;
var editionCode=current.code,charts=chartArray(current,'qualification',chartSet),old=charts[index]?JSON.parse(JSON.stringify(charts[index])):{};
charts[index]={id:old.id||'chart-'+chartSet+'-'+(index+1),url:'',title:'',jacketUrl:'',artists:'',author:'',difficulty:'',rating:null,description:'',noteCount:null,previewUrl:'',alternateUrls:[],alternateCharts:[]};
renderChampCharts();
var hadUnsavedBefore=hasUnsavedChampionshipChanges();
markChampionshipDraftDirty();
var removalRevision=champDraftRevision;
setStatus($('championshipAdminSaveStatus'),'Removing qualification song...','info');
var removal=champSaveQueue.catch(function(){}).then(function(){return api('/api/admin/championship/qualification-chart',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({editionCode:editionCode,set:chartSet,index:index})});});
champSaveQueue=removal.then(function(){},function(){});
removal.then(function(saved){
var savedEdition=saved&&Array.isArray(saved.editions)?saved.editions.find(function(ed){return ed.code===editionCode;}):null;
var savedChart=savedEdition&&savedEdition.qualification&&savedEdition.qualification[chartSet]&&savedEdition.qualification[chartSet][index];
if(!saved||!saved.updatedAt||!savedChart||savedChart.url||savedChart.title)throw new Error('The saved qualification slot could not be verified.');
var localEdition=(champStore.editions||[]).find(function(ed){return ed.code===editionCode;});
if(localEdition&&champDraftRevision===removalRevision)localEdition.qualification[chartSet][index]=savedChart;
state.championships=champStore.editions;
if(!hadUnsavedBefore&&champDraftRevision===removalRevision){
champStore.updatedAt=saved.updatedAt;
champSavedRevision=Math.max(champSavedRevision,removalRevision);
setStatus($('championshipAdminSaveStatus'),'Qualification song removed and saved.','success');
setStatus($('championshipEditorSaveStatus'),'Qualification song removed and saved.','success');
}else{
setStatus($('championshipAdminSaveStatus'),'Qualification song removed and saved. Other edits are still unsaved.','success');
setStatus($('championshipEditorSaveStatus'),'Qualification song removed and saved. Other edits are still unsaved.','success');
}
}).catch(function(error){
var localEdition=(champStore.editions||[]).find(function(ed){return ed.code===editionCode;});
var localCharts=localEdition&&localEdition.qualification&&localEdition.qualification[chartSet];
var localChart=localCharts&&localCharts[index];
if(champDraftRevision===removalRevision&&localCharts&&localChart&&!localChart.url&&!localChart.title){
localCharts[index]=old;
if(!hadUnsavedBefore)champSavedRevision=Math.max(champSavedRevision,removalRevision);
if(selectedEdition()&&selectedEdition().code===editionCode)renderChampCharts();
}
setStatus($('championshipAdminSaveStatus'),error.message||'Could not remove the qualification song.','error');
setStatus($('championshipEditorSaveStatus'),error.message||'Could not remove the qualification song.','error',0);
});
};}(i,set));fields.appendChild(clearSong);}if(item.key==='finalsStandard'&&ultimate&&i<4){var clearPick=make('button','button small danger','Clear pick');clearPick.type='button';clearPick.addEventListener('click',function(index){return function(){var a=chartArray(selectedEdition(),'finalsStandard','A');a[index]={id:'F'+(index+1),url:'',title:'',jacketUrl:''};renderChampCharts();markChampionshipDraftDirty();};}(i));fields.appendChild(clearPick);}if(item.key==='qualification'){var alt=champAlternateRows(chart).map(x=>x.url);for(var n=0;n<2;n++){var altField=make('div','field'),altLabel=make('label','',slotName+'.'+(n+2)),altInput=make('input');altInput.type='url';altInput.placeholder='Sonolus URL';altInput.dataset.altIndex=String(n);altInput.value=alt[n]||'';altInput.addEventListener('change',function(index,chartSet,altIndex){return function(){var a=chartArray(selectedEdition(),'qualification',chartSet),entry=a[index]||{id:'chart-'+chartSet+'-'+(index+1),url:'',title:'',jacketUrl:''},urls=Array.from(this.closest('.field').parentNode.querySelectorAll('input[data-alt-index]')).map(x=>x.value.trim());var previous=champAlternateRows(entry);champSetAlternates(entry,urls.map((url,i)=>previous.find(v=>v.url===url)||{id:entry.id+'-alternate-'+i,url}));a[index]=entry;markChampionshipDraftDirty();};}(i,set,n));altField.append(altLabel,altInput);fields.appendChild(altField);}}slot.append(img,fields);root.appendChild(slot);}});if(item.key==='finalsStandard'&&!ultimate){var controls=make('div','form-actions championship-chart-set-actions'),add=make('button','button small','Add Set'),remove=make('button','button small danger','Remove Set');add.type=remove.type='button';add.classList.toggle('hidden',setB);remove.classList.toggle('hidden',!setB);add.addEventListener('click',function(){ed.finalsCharts.separateBrackets=true;ed.finalsCharts.middleEnabled=true;ed.finalsCharts.middle=Array.from({length:4},function(_,i){return {id:'F'+(i+1),url:'',title:'',jacketUrl:''};});renderChampCharts();markChampionshipDraftDirty();});remove.addEventListener('click',function(){ed.finalsCharts.separateBrackets=false;ed.finalsCharts.middleEnabled=false;ed.finalsCharts.middle=[];renderChampCharts();markChampionshipDraftDirty();});controls.append(add,remove);root.appendChild(controls);}else if(item.key!=='finalsStandard'){var controls=make('div','form-actions championship-chart-set-actions'),add=make('button','button small','Add Set'),remove=make('button','button small danger','Remove Set');add.type=remove.type='button';add.classList.toggle('hidden',setB);remove.classList.toggle('hidden',!setB);add.addEventListener('click',function(){var target=chartArray(ed,item.key,'B');for(var i=0;i<count;i++)if(!target[i])target[i]={id:'chart-B-'+(i+1),url:'',title:'',jacketUrl:''};ed[item.key].enabled=true;renderChampCharts();markChampionshipDraftDirty();});remove.addEventListener('click',function(){ed[item.key].B=[];ed[item.key].enabled=false;renderChampCharts();markChampionshipDraftDirty();});controls.append(add,remove);root.appendChild(controls);}});}
function renderChampGroups(){var ed=selectedEdition(),root=$('champGroupList');root.textContent='';if(!ed)return;(ed.groups||[]).slice().sort(function(a,b){var at=Date.parse(championshipGroupPeriod(ed,a).startsAt||''),bt=Date.parse(championshipGroupPeriod(ed,b).startsAt||'');return (Number.isFinite(at)?at:Infinity)-(Number.isFinite(bt)?bt:Infinity)||String(a.id).localeCompare(String(b.id));}).forEach(function(g){var row=make('div','admin-entry'),info=make('div','admin-entry-info'),actions=make('div','admin-entry-actions'),fields=make('div','champ-group-edit-fields'),idField=make('div','field'),idLabel=make('label','','Group '+g.id),idInput=make('input'),dateField=make('div','field'),dateLabel=make('label','','Date'),dateInput=make('input');idInput.type='text';idInput.maxLength=4;idInput.value=g.id;idInput.addEventListener('change',function(){var next=this.value.trim().toUpperCase();if(!/^(?:[A-Z]|XX!L?)$/.test(next)||ed.groups.some(other=>other!==g&&other.id===next)){this.value=g.id;setStatus($('championshipAdminStatus'),'Group letter must be unique A–Z.','error');return;}var old=g.id;g.id=next;g.name=championshipGroupLabel(next);ed.participants.forEach(p=>{if(p.groupId===old)p.groupId=next;});ed.periods.groups=ed.periods.groups||{};ed.periods.groups[next]=ed.periods.groups[old]||g.period;delete ed.periods.groups[old];g.period=ed.periods.groups[next];renderChampGroups();syncUserSelects();renderChampParticipants();renderChampResults();markChampionshipDraftDirty();});dateInput.type='datetime-local';var groupPeriod=championshipGroupPeriod(ed,g);g.period=groupPeriod;ed.periods.groups=ed.periods.groups||{};ed.periods.groups[g.id]=groupPeriod;dateInput.value=localDateValue(groupPeriod.startsAt);dateInput.addEventListener('change',function(){var value=isoDateValue(this.value);g.period={startsAt:value,endsAt:value};ed.periods.groups=ed.periods.groups||{};ed.periods.groups[g.id]=g.period;markChampionshipDraftDirty();});idField.append(idLabel,idInput);dateField.append(dateLabel,dateInput);fields.append(idField,dateField);info.appendChild(fields);var del=make('button','button small danger','Remove');del.type='button';del.addEventListener('click',function(){if(!confirm('Remove Group '+g.id+'?'))return;ed.groups.splice(ed.groups.indexOf(g),1);delete ed.periods.groups[g.id];ed.participants.forEach(p=>{if(p.groupId===g.id)p.groupId='';});syncUserSelects();renderChampGroups();renderChampParticipants();renderChampResults();markChampionshipDraftDirty();});actions.append(del);row.append(info,actions);root.appendChild(row);});if(!ed.groups.length)root.appendChild(make('div','muted','No groups created yet.'));}
function syncChampResultsEdition(){var sel=$('champResultsEdition');if(!sel)return;var old=sel.value;sel.textContent='';sortedChampionshipEditions(champStore.editions).forEach(function(ed){var option=make('option','',ed.name);option.value=ed.code;sel.appendChild(option);});var target=(champStore.editions||[]).find(e=>e.code===old)||selectedEdition()||sortedChampionshipEditions(champStore.editions)[0];if(target)sel.value=target.code;}
function participantEdition(){var code=$('champParticipantEdition')&&$('champParticipantEdition').value;return (champStore.editions||[]).find(e=>e.code===code)||selectedEdition();}function resultsEdition(codeOverride){var code=codeOverride||($('champResultsEdition')&&$('champResultsEdition').value);return (champStore.editions||[]).find(e=>e.code===code)||selectedEdition();}var champResultsEditCode='';
function renderChampParticipants(){var ed=participantEdition(),root=$('champParticipantList');root.textContent='';if(!ed)return;var ultimateEdition=isUltimateChampionship(ed);(ed.participants||[]).forEach(function(p,i){if(ultimateEdition&&p.finalsBracket){p.finalsBracket='';markChampionshipDraftDirty();}var row=make('div','admin-entry'),info=make('div','admin-entry-info'),actions=make('div','admin-entry-actions'),groupSelect=make('select','participant-inline-edit'),bracketSelect=make('select','participant-inline-edit'),groupNone=make('option','','Unassigned'),bracketNone=make('option','','Not qualified');groupNone.value='';bracketNone.value='';groupSelect.appendChild(groupNone);(ed.groups||[]).forEach(function(g){var o=make('option','',g.name||('Group '+g.id));o.value=g.id;groupSelect.appendChild(o);});bracketSelect.append(bracketNone);[['upper','Upper Bracket'],['middle','Middle Bracket'],['lower','Lower Bracket']].forEach(function(x){var o=make('option','',x[1]);o.value=x[0];bracketSelect.appendChild(o);});bracketSelect.classList.toggle('hidden',ultimateEdition);groupSelect.value=p.groupId||'';bracketSelect.value=ultimateEdition?'':p.finalsBracket||'';info.append(playerLink(p.handle,p.displayName||p.handle,''),make('span','',p.handle));groupSelect.addEventListener('change',function(){p.groupId=this.value;renderChampParticipants();renderChampResults();markChampionshipDraftDirty();});bracketSelect.addEventListener('change',function(){p.finalsBracket=this.value;renderChampParticipants();renderChampResults();markChampionshipDraftDirty();});info.append(groupSelect,bracketSelect);var del=make('button','button small danger','Remove');del.type='button';del.addEventListener('click',function(){ed.participants.splice(i,1);renderChampParticipants();renderChampResults();markChampionshipDraftDirty();});actions.append(del);row.append(info,actions);root.appendChild(row);});if(!ed.participants.length)root.appendChild(make('div','muted','No entries'))}
const simDescriptions=new Map()
function unchSimulatorConstant(description,name,base){
 const text=String(description||'').normalize('NFKC')
 const rating=text.match(/^\\s*Rating\\s*[•:=]\\s*(\\d+(?:[.,]\\d+)?)(\\s*\\+)?/im)
 const judgment=text.match(/^\\s*Judg(?:e)?ment\\s*[•:=]\\s*([^\\r\\n]+)/im)
 const tier=judgment?.[1].replace(/\\*/g,'').trim().toLowerCase()
 const master=name==='MASTER'||name==='APPEND'
 const offsets={'top+':1.5,top:.8,high:master?.4:.5,unclear:master?.2:.4,appropriate:master?0:.2,lower:master?-.4:-.1,'last place':master?-.8:-.4,'lowest-':master?-1.5:-1}
 const level=rating?Number(rating[1].replace(',','.'))+(rating[2]?0.5:0):base
 return level>0&&Object.hasOwn(offsets,tier)?Math.round((level+offsets[tier])*10)/10:null
}
function qualificationSimulator(line,sets,target,cacheId){
 const cacheKey='xx:qualification-simulator:v1:'+String(state.handle||'local')+':'+cacheId;let saved={};try{saved=JSON.parse(localStorage.getItem(cacheKey)||'{}')||{}}catch{}
 const panel=make('div','qs-panel'),toggle=make('button','qs-toggle','+')
 toggle.type='button';toggle.setAttribute('aria-label',line.textContent+' simulator')
 toggle.setAttribute('aria-expanded','false');panel.hidden=true;line.append(toggle);line.after(panel)
 let ready=false
 toggle.onclick=async()=>{
  panel.hidden=!panel.hidden;toggle.textContent=panel.hidden?'+':'−';toggle.setAttribute('aria-expanded',String(!panel.hidden))
  if(panel.hidden||ready)return
  ready=true;panel.textContent='Loading…'
  let catalog=[]
  try{catalog=await ppLoadCatalog()}catch{}
  const list=make('div'),total=make('strong','qs-total'),rows=[]
  panel.replaceChildren(list,total)
  function field(box,label,value,max,step=1){
   const wrap=make('label','',label),input=make('input')
   input.type='number';input.inputMode=step===1?'numeric':'decimal';input.min='0';input.step=step;input.max=max;input.value=value
   input.onfocus=()=>input.select()
   wrap.append(input);box.append(wrap);return input
  }
  const normalize=x=>String(x||'').trim().toLowerCase().replace(/\\/$/,'')
  const effective=v=>v.rating*(v.name==='APPEND'?Math.pow(1+((39-v.rating)/13)**2,1/13.06):1)
  for(const set of sets)for(const chart of set.charts){
   if(!chart.url&&!chart.title)continue
   const links=[chart,...(chart.alternateCharts||[]).filter(v=>v?.url&&v.url!==chart.url&&Number(v.noteCount)>0)]
   const kind=/untitledcharts/i.test(chart.url)?'custom':'official'
   const matches=catalog.filter(i=>i.kind===kind&&normalize(i.song.displayTitle)===normalize(chart.title))
   const item=catalog.find(i=>i.kind===kind&&Object.values(ppModes).some(d=>i.song[d+'LevelLink']&&links.some(v=>normalize(v.url)===normalize(i.song[d+'LevelLink']))))||(matches.length===1?matches[0]:null)
   const song=item?.song||{},variants=[]
   for(const [name,d] of Object.entries(ppModes)){
    const level=Number(song[d+'PlayLevel'])
    if(!level)continue
    const raw=Number(String(song[d+'Ranked']||song[d+'Constant']||'').replace(',','.'))
    variants.push({name,rating:raw||level+(/^(true|1)$/i.test(song[d+'IsPlus'])?.5:0),nc:Number(song[d+'TotalNoteCount'])||0,estimate:!raw})
   }
   for(const v of links){
    const name=String(v.difficulty||'Unknown').toUpperCase(),nc=Number(v.noteCount)||0
    const found=variants.find(x=>x.name===name&&(!nc||!x.nc||x.nc===nc))
    if(found){found.nc||=nc;continue}
    const base=Number(v.rating||0)+(v.isPlus&&Number.isInteger(Number(v.rating))?.5:0)
    const detected=kind==='custom'?unchSimulatorConstant(v.description,name,base):null
    variants.push({name,nc,rating:detected??base,estimate:!detected,url:v.url})
   }

   if(variants.length>1&&variants.some(v=>v.nc&&v.rating))for(let i=variants.length-1;i>=0;i--)if(!variants[i].nc||!variants[i].rating)variants.splice(i,1)
   const box=make('div','qs-chart'),head=make('div','qs-head'),pick=make('button','qs-diff'),choices=make('div','qs-options'),fields=make('div','qs-fields'),output=make('strong','qs-pp')
   const colors={APPEND:'#aa427e',MASTER:'#7748ae',EXPERT:'#b73f51',HARD:'#946206',NORMAL:'#246ea4',EASY:'#31784b'}
   pick.type='button';choices.hidden=true
   if(variants.length>1)pick.setAttribute('aria-expanded','false')
   pick.onclick=()=>{if(variants.length===1){rating.focus();rating.select();return}choices.hidden=!choices.hidden;pick.setAttribute('aria-expanded',String(!choices.hidden))}
   head.append(window.xxSongTitles.bind(make('strong'),chart),pick)
   box.append(head,choices,fields);list.append(box)
   const rating=field(fields,'Const.',0,60,'any'),notes=field(fields,'Notes',0,100000)
   rating.type='text';rating.inputMode='decimal';rating.setAttribute('aria-label',chart.title+' constant')
   if(variants.length===1)pick.setAttribute('aria-label','Edit '+chart.title+' constant')
   const scores=['Great','Good','Miss','Combo'].map(n=>field(fields,n,0,100000))
   const pp=make('span','','PP');pp.append(output);fields.append(pp)
   const row={pp:null,version:0};rows.push(row)
   const chartKey=String(set.title||'')+':'+String(chart.url||chart.id||chart.title);const cached=state.admin?saved[chartKey]:null;
   const distance=v=>v.rating?Math.abs(effective(v)-target):Infinity
   if(!variants.length)continue;
   let active=variants.find(v=>cached&&v.name===cached.name)||variants.reduce((a,b)=>distance(b)<distance(a)?b:a)
   const current=()=>active
   function paint(button,v){
    button.style.background=colors[v.name]||'#555'
    button.textContent=v.name+' '+(v.estimate?'≈':'')+(v.rating||'?')
   }
   for(const v of variants){
    const button=make('button','qs-diff');button.type='button';paint(button,v)
    button.onclick=()=>{active=v;pick.click();load()}
    choices.append(button)
   }
   let timer
   function calculate(){
    if(state.admin){saved[chartKey]={name:active.name,rating:active.rating,nc:active.nc,scores:scores.map(x=>x.value)};try{localStorage.setItem(cacheKey,JSON.stringify(saved))}catch{}}
    const version=++row.version;clearTimeout(timer);row.pp=null;sum()
    const v=current(),[great,good,miss,combo]=scores.map(x=>+x.value),perfect=v.nc-great-good-miss
    if(!v.nc||!v.rating||[rating,notes,...scores].some(x=>!x.value||!x.validity.valid)||perfect<0||combo>v.nc-good-miss){output.textContent='—';return}
    output.textContent='…'
    timer=setTimeout(async()=>{
     try{
      const data=await api('/api/pp/calculate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rating:v.rating,noteCount:v.nc,difficulty:v.name,perfect,great,good,bad:0,miss,combo})})
      if(version!==row.version)return
      row.pp=data.pp;output.textContent=String(Math.round(data.pp));sum()
     }catch{if(version===row.version)output.textContent='—'}
    },250)
   }
   function load(){
    const v=current();rating.value=v.rating;notes.value=v.nc
    paint(pick,v);scores.forEach((el,i)=>el.value=i===3?v.nc:0)
    scores[3].value=Math.min(+scores[3].value,Math.max(0,v.nc-scores[1].value-scores[2].value))
    calculate()
   }

   rating.oninput=()=>{const val=rating.value.trim().replace(',','.');active.rating=/^[0-9]+(?:[.][0-9]*)?$/.test(val)&&Number(val)<=60?Number(val):0;active.estimate=false;paint(pick,active);paint(choices.children[variants.indexOf(active)],active);calculate()}
   notes.oninput=()=>{if(+scores[3].value===active.nc)scores[3].value=notes.value;active.nc=+notes.value;calculate()}
   scores.forEach(el=>el.oninput=calculate)
   if(cached){active.rating=Number(cached.rating)||active.rating;active.nc=Number(cached.nc)||active.nc;active.estimate=false;rating.value=active.rating;notes.value=active.nc;paint(pick,active);scores.forEach((el,i)=>el.value=cached.scores?.[i]??(i===3?active.nc:0));calculate()}else load()
   for(const v of variants)if(v.estimate&&v.url?.startsWith('https://untitledcharts.com/')){
    if(!simDescriptions.has(v.url))simDescriptions.set(v.url,api('/api/songs?external='+encodeURIComponent(v.url)).catch(()=>{simDescriptions.delete(v.url);return null}))
    simDescriptions.get(v.url).then(data=>{
     if(!v.estimate||!data||!box.isConnected)return
     const constant=unchSimulatorConstant(data.description,v.name,v.rating||Number(data.rating))
     if(!constant)return
     v.rating=constant;v.estimate=false;paint(choices.children[variants.indexOf(v)],v)
     if(active===v){rating.value=constant;paint(pick,v);calculate()}
    })
   }
  }
  function sum(){
   const pp=rows.map(r=>r.pp)
   total.textContent='SK!LL · '+(pp.some(x=>x===null)?'—':Math.round(pp.sort((a,b)=>b-a).slice(0,6).reduce((a,x,i)=>a+x*.6**i,0)))
  }
 }
}
function qualificationChartEntries(ed){var published=(state.championships||[]).find(x=>x.code===ed.code)||ed,storedQ=ed.qualification||{},publicQ=published.qualification||{},all=[];[storedQ.A||[],storedQ.B||[]].forEach(function(list,setIndex){var pub=setIndex===0?publicQ.A||[]:publicQ.B||[];list.forEach(function(chart,index){var metadata=pub[index]||{},url=chart&&chart.url||metadata.url||'',title=String(metadata.title||(chart&&chart.title)||'').trim();if(!url||!title||title.toLowerCase()==='untitled song')return;all.push({id:String(chart&&chart.id||url||metadata.id||'chart-'+(all.length+1)),title:title,jacketUrl:metadata.jacketUrl||(chart&&chart.jacketUrl)||'',url:url,rating:metadata.rating,noteCount:metadata.noteCount,difficulty:metadata.difficulty,alternateCharts:Array.isArray(metadata.alternateCharts)?metadata.alternateCharts:[]});});});return all;}
function ensureParticipant(ed,user){ed.participants=ed.participants||[];return ed.participants.find(x=>x.handle===user.handle)||null;}
function bindQualificationEditor(root,heading,list,handle){
 heading.type='button';
 function expand(open){
  heading.setAttribute('aria-expanded',String(open));
  list.hidden=!open;
 }
 expand(resultSnapshot?.openPlayer===handle);
 heading.onclick=function(){
  var opening=list.hidden,top=heading.getBoundingClientRect().top;
  if(opening){
   var previous=root.querySelector('.qualification-toggle[aria-expanded=true]');
   if(previous)previous.click();
  }
  expand(opening);
  if(resultSnapshot)resultSnapshot.openPlayer=opening?handle:null;
  if(opening&&heading.getBoundingClientRect().top<top-1)heading.scrollIntoView({block:'center'});
 };
}
function renderChampResults(edOverride,rootOverride){var ed=edOverride||resultsEdition(),root=rootOverride||$('champResultsList');if(!root)return;root.textContent='';if(!ed)return;var songs=qualificationChartEntries(ed),editing=state.admin&&champResultsEditCode===ed.code,users=(ed.participants||[]).map(function(p){var user=adminUsers.find(u=>u.handle===p.handle);return user?{handle:p.handle,displayName:user.displayName||p.displayName||p.handle}:p;});var participantBox=null;if(editing){participantBox=make('section','admin-entry championship-results-participant-editor');var participantSelect=make('select','championship-results-user-select'),addParticipant=make('button','button small','Add participant');participantSelect.appendChild(make('option','','Select user from User list'));adminUsers.forEach(function(u){if(!(ed.participants||[]).some(function(p){return p.handle===u.handle;})){var option=make('option','',(u.displayName||u.handle)+' · '+u.handle);option.value=u.handle;participantSelect.appendChild(option);}});addParticipant.type='button';addParticipant.addEventListener('click',function(){var u=adminUsers.find(function(x){return x.handle===participantSelect.value;});if(!u)return;ed.participants=ed.participants||[];ed.participants.push({handle:u.handle,displayName:u.displayName||u.handle,groupId:'',finalsBracket:'',qualificationScores:[],groupStageScores:[],finalsScores:[],results:[]});if(resultSnapshot)resultSnapshot.openPlayer=u.handle;markChampResultsDirty(ed);renderPublicChampResults();});participantBox.append(participantSelect,addParticipant);}if(!users.length){if(!editing)root.appendChild(make('div','empty-state','No entries'));else if(participantBox)root.appendChild(participantBox);return;}users.forEach(function(user){var p=ensureParticipant(ed,user);if(!p)return;p.qualificationScores=Array.isArray(p.qualificationScores)?p.qualificationScores:[];var section=make('section','admin-entry qualification-user-results'),userHead=make(editing?'button':'div',editing?'qualification-user-heading qualification-toggle':'qualification-user-heading'),head=editing?make('span','qualification-user-name',user.displayName||user.handle):playerLink(user.handle,user.displayName||user.handle,'qualification-user-name'),skill=make('strong','qualification-user-skill','SK!LL · '+Math.round(qualificationSkill(p)));var liveStatus=qualificationStatusBadge(ed,p);function refreshSkillStatus(){var updated=qualificationStatusBadge(ed,p);liveStatus.replaceWith(updated);liveStatus=updated;}userHead.append(head,skill,liveStatus);if(editing){var removeUser=make('button','button small danger championship-results-inline-remove','Remove');removeUser.type='button';removeUser.addEventListener('click',function(){ed.participants=ed.participants.filter(function(x){return x!==p;});markChampResultsDirty(ed);renderPublicChampResults();});}section.appendChild(userHead);var list=make('div','qualification-score-list');if(editing){bindQualificationEditor(root,userHead,list,user.handle);}songs.forEach(function(original){var song=Object.assign({},original),revision=0,session=resultSnapshot,saved=p.qualificationScores.find(x=>x.chartId===song.id)||{pp:0,great:0,good:0,miss:0,combo:0},row=make('div','qualification-score-row'),songCell=make('div','qualification-result-song'),img=make('img'),songInfo=make('div','qualification-result-song-info'),name=window.xxSongTitles.bind(make('strong'),song),fields=make('div','qualification-score-fields'),diffSelect=make('select','qualification-difficulty-picker');img.className='championship-qualification-jacket';img.alt='';img.loading='lazy';img.src=song.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';songInfo.append(name);var variants=[{url:song.url,rating:song.rating,noteCount:song.noteCount,difficulty:song.difficulty,jacketUrl:song.jacketUrl}].concat(song.alternateCharts||[]).filter(function(v){return v&&v.url;});var diffColors={easy:'#58a85a',normal:'#4b9bd8',hard:'#e6b83f',expert:'#e45b58',master:'#9b62c9',append:'#c05ca8'};function paintDifficultyPicker(){var v=variants[Number(diffSelect.value)]||variants[0],key=String(v&&v.difficulty||'master').toLowerCase();diffSelect.style.background=diffColors[key]||'#777';diffSelect.style.color='#fff';}variants.forEach(function(v,index){var difficulty=String(v.difficulty||'MASTER').toUpperCase(),opt=make('option','',difficulty+' '+String(v.rating||'?'));opt.value=String(index);opt.style.background=diffColors[difficulty.toLowerCase()]||'#777';opt.style.color='#fff';diffSelect.appendChild(opt);});diffSelect.value=String(Math.max(0,variants.findIndex(v=>saved.difficulty&&String(v.difficulty).toLowerCase()===String(saved.difficulty).toLowerCase())));var comboInput=null;Object.assign(song,variants[Number(diffSelect.value)]||{},{id:original.id});paintDifficultyPicker();function applyVariant(selected){if(!selected)return;song.rating=selected.rating;song.noteCount=selected.noteCount;song.difficulty=selected.difficulty;song.url=selected.url;paintDifficultyPicker();if(comboInput)comboInput.placeholder=String(Number(selected.noteCount)||'');if(selected.jacketUrl)img.src=selected.jacketUrl;var existing=p.qualificationScores.find(x=>x.chartId===song.id);if(existing){existing.difficulty=selected.difficulty;existing.noteCount=selected.noteCount;}}if(variants.length>1){diffSelect.addEventListener('change',function(){applyVariant(variants[Number(this.value)]||variants[0]);if(comboInput&&comboInput.value!=='')comboInput.dispatchEvent(new Event('change'));markChampResultsDirty(ed);});songInfo.append(diffSelect);}else if(variants.length===1){var only=variants[0],singleDiff=make('span','qualification-difficulty-label',String(only.difficulty||'MASTER').toUpperCase()+' '+String(only.rating||'?'));singleDiff.style.background=diffColors[String(only.difficulty||'master').toLowerCase()]||'#777';singleDiff.style.color='#fff';singleDiff.style.alignSelf='flex-start';singleDiff.style.whiteSpace='nowrap';singleDiff.style.marginTop='0';singleDiff.style.marginBottom='0';songInfo.append(singleDiff);}songCell.append(img,songInfo);['great','good','miss','combo'].forEach(function(key){var field=make('label','qualification-score-field',key.toUpperCase()),input=make('input');input.type='number';input.min='0';input.step='1';input.inputMode='numeric';input.value=Number(saved[key]||0)>0?String(Number(saved[key]||0)):'';input.placeholder=key==='combo'?String(Number(song.noteCount)||''):'0';if(key==='combo')comboInput=input;input.addEventListener('change',function(){var entry=p.qualificationScores.find(x=>x.chartId===song.id);if(!entry){entry={chartId:song.id,pp:0,great:null,good:null,miss:null,combo:null};p.qualificationScores.push(entry);}entry[key]=this.value.trim()===''?null:Math.max(0,Math.floor(Number(this.value)||0));saved=entry;this.value=entry[key]?String(entry[key]):'';entry.difficulty=song.difficulty;entry.noteCount=Number(song.noteCount)||null;markChampResultsDirty(ed);var version=++revision;failedPP.delete(entry);var rating=Number(song.rating),noteCount=Number(song.noteCount);if(entry.combo===null||entry.combo===undefined){entry.pp=0;failedPP.add(entry);pp.textContent='Enter combo';p.skill=qualificationSkill(p);skill.textContent='SK!LL · '+Math.round(p.skill);refreshSkillStatus();markChampResultsDirty(ed);}else if(noteCount>0&&Number.isFinite(rating)){var great=Number(entry.great||0),good=Number(entry.good||0),miss=Number(entry.miss||0),perfect=Math.max(0,noteCount-great-good-miss);var calculation=api('/api/pp/calculate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rating:rating,noteCount:noteCount,perfect:perfect,great:great,good:good,bad:0,miss:miss,combo:Number(entry.combo),difficulty:String(song.difficulty||'MASTER')})}).then(function(result){if(session!==resultSnapshot||revision!==version||!p.qualificationScores.includes(entry))return;if(editing&&session)session.corrections.add(correctionKey);entry.pp=Math.round((Number(result.pp)||0)*10)/10;pp.textContent=entry.pp.toFixed(1)+'pp';p.skill=qualificationSkill(p);skill.textContent='SK!LL · '+Math.round(p.skill);refreshSkillStatus();markChampResultsDirty(ed);}).catch(function(){if(session===resultSnapshot&&revision===version){failedPP.add(entry);pp.textContent='PP error';}}).finally(function(){pendingPP.delete(calculation);});pendingPP.add(calculation);}else{failedPP.add(entry);pp.textContent='Missing chart data';}});field.appendChild(input);fields.appendChild(field);});var pp=make('strong','qualification-score-pp',(Number(saved.pp||0)).toFixed(1)+'pp');var resultActions=make('div');resultActions.appendChild(pp);if(editing){
var correctionKey=JSON.stringify([ed.code,p.handle,original.id])
var reset=make('button','button small danger','Reset');reset.type='button';reset.onclick=function(){
if(!window.confirm('Reset this qualification result for '+user.displayName+'?'))return
session.corrections.add(correctionKey)
revision++;failedPP.delete(saved);p.qualificationScores=p.qualificationScores.filter(s=>s.chartId!==song.id);p.skill=qualificationSkill(p);skill.textContent='SK!LL · '+Math.round(p.skill);refreshSkillStatus();fields.querySelectorAll('input').forEach(input=>input.value='');pp.textContent='0.0pp';markChampResultsDirty(ed);};resultActions.appendChild(reset);}row.append(songCell,fields,resultActions);list.appendChild(row);});if(!songs.length)list.appendChild(make('div','muted','No qualification songs found for this edition.'));if(editing)list.appendChild(removeUser);section.appendChild(list);root.appendChild(section);});if(!users.length)root.appendChild(make('div','muted','No entries'));if(participantBox)root.appendChild(participantBox);}var champSaveQueue=Promise.resolve(),champAdminLoadVersion=0,champStoreLoaded=false,champResultsDirtyCode='',champDraftRevision=0,champSavedRevision=0;function champFreshSnapshot(snapshot){try{var parsed=JSON.parse(snapshot);if(champStore&&champStore.updatedAt)parsed.updatedAt=champStore.updatedAt;return JSON.stringify(parsed);}catch(e){return snapshot;}}async function refreshChampionshipSaveMetadata(snapshot,code){
 const draft=JSON.parse(champFreshSnapshot(snapshot)),targets=draft.editions.filter(ed=>ed.active&&(!code||ed.code===code)&&!(Date.parse(ed.periods?.finals?.endsAt||'')<=Date.now()));
 const byUrl=new Map();
 function collect(obj){if(!obj||typeof obj!=='object')return;if(Array.isArray(obj)){obj.forEach(collect);return;}if(obj.url&&obj.id){const url=String(obj.url).trim();if(url){if(!byUrl.has(url))byUrl.set(url,[]);byUrl.get(url).push(obj);}if(Array.isArray(obj.alternateCharts))champSetAlternates(obj,obj.alternateCharts);else if(obj.alternateUrls?.length)obj.alternateCharts=obj.alternateUrls.filter(Boolean).slice(0,2).map((url,i)=>({id:obj.id+'-alternate-'+i,url}));}Object.values(obj).forEach(collect);}
 targets.forEach(collect);const urls=[...byUrl.keys()];
 for(let i=0;i<urls.length;i+=12){const data=await api('/api/admin/championship/chart-metadata',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({urls:urls.slice(i,i+12)})});for(const resolved of data.charts||[])if(resolved.title){for(const chart of byUrl.get(resolved.url)||[])for(const key of ['title','artists','author','difficulty','rating','isPlus','description','noteCount','jacketUrl','previewUrl'])if(resolved[key]!==undefined&&resolved[key]!==null&&resolved[key]!=='')chart[key]=resolved[key];}}
 draft.metadataRefreshed=true;return JSON.stringify(draft);
}
function saveChampStore(msg){if(!state.admin)return Promise.reject(new Error('Administrator access required.'));champAdminLoadVersion++;var saveRevision=champDraftRevision,snapshot,editedCode=champCardEditCode||champResultsEditCode||$('champEditionSelect').value;try{snapshot=JSON.stringify({...champStore,resultsOnly:!!champResultsEditCode,qualificationCorrections:resultSnapshot?Array.from(resultSnapshot.corrections):[]});if(!snapshot)throw new Error('Could not prepare Championship data for saving.');}catch(error){return Promise.reject(error);}setStatus($('championshipAdminSaveStatus'),'Saving Championship data...'+(msg?' · '+msg:''),null);setStatus($('championshipEditorSaveStatus'),'Saving Championship data...'+(msg?' · '+msg:''),null,0);var operation=champSaveQueue.catch(function(){}).then(async function(){var refreshed=await refreshChampionshipSaveMetadata(snapshot,editedCode);return api('/api/admin/championship',{method:'PUT',headers:{'Content-Type':'application/json'},body:refreshed}).then(function(saved){if(!saved||!Array.isArray(saved.editions)||!saved.updatedAt)throw new Error('The Championship storage did not confirm the save.');if(saved.warning)window.xxMediaNotice?.(saved.warning);var confirmed={version:saved.version||1,updatedAt:saved.updatedAt,editions:saved.editions};champSavedRevision=Math.max(champSavedRevision,saveRevision);champStoreLoaded=true;if(champDraftRevision===saveRevision){champStore=confirmed;}else{champStore.updatedAt=saved.updatedAt;}state.championships=champStore.editions;if(champDraftRevision===saveRevision&&champCardEditCode)renderChampionship();if(hasUnsavedChampionshipChanges()){setStatus($('championshipAdminSaveStatus'),'Earlier changes saved. Newer edits are still unsaved.',null);setStatus($('championshipEditorSaveStatus'),'Earlier changes saved. Newer edits are still unsaved.',null,0);}else{setStatus($('championshipAdminSaveStatus'),msg?'Saved to Championship storage · '+msg:'Saved to Championship storage.','success');setStatus($('championshipEditorSaveStatus'),msg?'Saved to Championship storage · '+msg:'Saved to Championship storage.','success');}return champStore;});});champSaveQueue=operation.catch(function(err){setStatus($('championshipAdminSaveStatus'),err.message||'Could not save Championship to Championship storage.','error');setStatus($('championshipEditorSaveStatus'),err.message||'Could not save Championship to Championship storage.','error',0);throw err;});return champSaveQueue;}function applyChampPanelDate(id){var ed=selectedEdition();if(!ed)return;ed.periods=ed.periods||{};var ultimate=isUltimateChampionship(ed),input=$(id),value=input?isoDateValue(input.value):'';function slot(name){return ed.periods[name]&&typeof ed.periods[name]==='object'?ed.periods[name]:(ed.periods[name]={startsAt:'',endsAt:''});}if(id==='champSpotStart'){if(!ultimate)slot('spotlight').startsAt=value;}else if(id==='champSpotEnd'){if(!ultimate)slot('spotlight').endsAt=value;}else if(id==='champQualStart'){slot('qualification').startsAt=value;}else if(id==='champQualEnd'){slot('qualification').endsAt=value;}else if(id==='champGroupPhaseStart'){if(!ultimate)slot('groupPhase').startsAt=value;}else if(id==='champFinalDate'){var finals=slot('finals'),oldStart=Date.parse(finals.startsAt||''),oldEnd=Date.parse(finals.endsAt||''),span=Number.isFinite(oldStart)&&Number.isFinite(oldEnd)&&oldEnd>oldStart?oldEnd-oldStart:30*60000;finals.startsAt=value;finals.endsAt=value?new Date(Date.parse(value)+span).toISOString():'';if(!ultimate){var starts=[finals.startsAt,ed.finalsCharts&&ed.finalsCharts.separateBrackets===true&&finals.middleBracket&&finals.middleBracket.startsAt].map(function(v){return Date.parse(v||'');}).filter(Number.isFinite);if(starts.length){var lower=finals.lowerBracket||(finals.lowerBracket={startsAt:'',endsAt:''}),minLower=Math.max.apply(null,starts)+30*60000,lowerStart=Date.parse(lower.startsAt||'');if(!Number.isFinite(lowerStart)||lowerStart<minLower){var lowerEnd=Date.parse(lower.endsAt||''),duration=Number.isFinite(lowerStart)&&Number.isFinite(lowerEnd)&&lowerEnd>lowerStart?lowerEnd-lowerStart:30*60000;lower.startsAt=new Date(minLower).toISOString();lower.endsAt=new Date(minLower+duration).toISOString();}}}}}function saveChampionshipAll(){if(!state.admin)return Promise.reject(new Error('Administrator access required.'));var ed=selectedEdition();if(ed){var ultimate=isUltimateChampionship(ed);ed.periods=ed.periods||{};if(ultimate){ed.periods.spotlight={startsAt:'',endsAt:''};ed.periods.groupPhase={startsAt:'',endsAt:''};if(ed.periods.finals&&typeof ed.periods.finals==='object'){delete ed.periods.finals.middleBracket;delete ed.periods.finals.lowerBracket;}}if(ultimate){ed.periods.groups={};ed.groups=[];ed.groupStage={enabled:false,A:[],B:[]};ed.qualification=ed.qualification||{enabled:false,A:[],B:[]};ed.qualification.A=(ed.qualification.A||[]).slice(0,6);ed.qualification.B=[];ed.qualification.enabled=false;}}return saveChampStore('Championship saved.').then(function(data){if(!hasUnsavedChampionshipChanges()){syncEditionSelect();state.champUrlEditMode=false;document.body.classList.remove('championship-url-editing');renderChampionship();renderPublicChampResults();renderChampResults();setStatus($('championshipAdminSaveStatus'),'Saved.','success');}else{state.championships=champStore.editions;setStatus($('championshipAdminSaveStatus'),'Saved previous changes. Newer edits are still unsaved.',null);}return data;}).catch(err=>{setStatus($('championshipAdminSaveStatus'),err.message||'Could not save Championship.','error');throw err;});}
function preserveChampionshipResolvedMetadata(targetEditions,publicEditions){var cached=new Map();function collect(value){if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(collect);return;}if(value.id&&value.url)cached.set(String(value.id)+'|'+String(value.url),value);Object.keys(value).forEach(function(key){collect(value[key]);});}function apply(value){if(!value||typeof value!=='object')return;if(Array.isArray(value)){value.forEach(apply);return;}if(value.id&&value.url){var source=cached.get(String(value.id)+'|'+String(value.url));if(source)['title','artists','author','difficulty','rating','isPlus','description','noteCount','jacketUrl','previewUrl'].forEach(function(key){if((value[key]===undefined||value[key]===null||value[key]==='')&&source[key]!==undefined)value[key]=source[key];});}Object.keys(value).forEach(function(key){apply(value[key]);});}collect(publicEditions||[]);apply(targetEditions||[]);return targetEditions;}
function champEditSessionOpen(){return hasUnsavedChampionshipChanges()||!!champCardEditCode||!!champResultsEditCode;}var champAdminInFlight=null;function loadChampionshipAdmin(){if(!state.admin||!state.adminToken)return Promise.reject(new Error('Administrator login required.'));if(champEditSessionOpen()){setStatus($('championshipAdminStatus'),'Unsaved edits kept. Save them before reloading data data.','error');return Promise.resolve(champStore);}if(champAdminInFlight)return champAdminInFlight;var requestVersion=++champAdminLoadVersion;champAdminInFlight=champSaveQueue.catch(function(){}).then(function(){if(champEditSessionOpen())return champStore;return scorePageRequest('/api/admin/championship',()=>requestVersion===champAdminLoadVersion&&!champEditSessionOpen());}).then(function(data){if(requestVersion!==champAdminLoadVersion||champEditSessionOpen())return champStore;if(!data||!Array.isArray(data.editions))throw new Error('The Championship store returned an invalid editions list.');champStore=data;champSavedRevision=champDraftRevision;champStoreLoaded=true;syncEditionSelect();syncChampResultsEdition();state.championships=champStore.editions;renderChampionship();renderPublicChampResults();setStatus($('championshipAdminStatus'),'Editions loaded from Championship storage.','success');return data;}).catch(err=>{setStatus($('championshipAdminStatus'),err.message||'Could not load editions from Championship storage.','error');throw err;}).finally(function(){champAdminInFlight=null;});return champAdminInFlight;}$('championshipAddEditionOpen').addEventListener('click',function(){var button=this;checkAdminSession().then(function(ok){if(!ok){openLoginDialog();setStatus($('headerLoginStatus'),'Administrator login required to add an edition.','error',0);return;}return loadChampionshipAdmin().then(function(){createChampionshipEdition();}).catch(function(err){if(!state.admin){openLoginDialog();setStatus($('headerLoginStatus'),'Administrator session expired. Log in again.','error',0);}else setStatus($('championshipAdminStatus'),err.message||'Could not load editions.','error',0);});}).catch(function(err){openLoginDialog();setStatus($('headerLoginStatus'),err.message||'Administrator login required.','error',0);});});
$('champEditionWorkspace').addEventListener('click',function(e){var heading=e.target.closest('.admin-editor-block.collapsible > h4');if(!heading||!this.contains(heading))return;e.preventDefault();e.stopPropagation();heading.parentElement.classList.toggle('editing');});
$('champEditionSelect').addEventListener('change',function(){syncParticipantEditionSelect();fillEditionFields();syncUserSelects();renderChampParticipants();renderChampResults();document.querySelectorAll('#champEditionWorkspace .admin-editor-block.editing').forEach(x=>x.classList.remove('editing'));});$('champParticipantEdition').addEventListener('change',function(){syncUserSelects();renderChampParticipants();renderChampResults();});function setChampTab(tab){document.querySelectorAll('[data-champ-tab]').forEach(x=>x.classList.toggle('active',x.dataset.champTab===tab));$('championshipOverviewTab').classList.toggle('hidden',tab!=='overview');$('championshipResultsTab').classList.toggle('hidden',tab!=='results');openChampionshipTab();}document.querySelectorAll('[data-champ-tab]').forEach(function(button){button.addEventListener('click',function(){if(this.classList.contains('active'))return;var tab=this.dataset.champTab;pushPageRoute('#championship/'+tab);setChampTab(tab);});});$('champParticipantUser').addEventListener('change',function(){var ed=participantEdition(),p=ed&&(ed.participants||[]).find(x=>x.handle===this.value);$('champParticipantGroup').value=p?p.groupId||'':'';$('champParticipantBracket').value=p?p.finalsBracket||'':'';});
$('champEditionName').addEventListener('change',function(){var ed=selectedEdition();if(ed&&this.value.trim()){ed.name=this.value.trim();markChampionshipDraftDirty();}fillEditionFields();});$('champEditionTheme').addEventListener('change',function(){var ed=selectedEdition();if(ed){ed.theme=this.value.trim();markChampionshipDraftDirty();}fillEditionFields();});['champSpotStart','champSpotEnd','champQualStart','champQualEnd','champGroupPhaseStart','champFinalDate'].forEach(function(id){$(id).addEventListener('change',function(){applyChampPanelDate(id);markChampionshipDraftDirty();});});$('championshipSaveAll').addEventListener('click',function(){saveChampionshipAll();});

$('champGroupAdd').addEventListener('click',function(){var ed=selectedEdition(),id=$('champGroupId').value.trim().toUpperCase();if(!ed||!/^(?:[A-Z]|XX!L?)$/.test(id)){setStatus($('championshipAdminStatus'),'Enter a group letter.','error');return;}ed.groups=ed.groups||[];if(ed.groups.some(g=>g.id===id)){setStatus($('championshipAdminStatus'),'Group letter already exists.','error');return;}var startsAt=nextChampionshipGroupStart(ed);if(!startsAt){setStatus($('championshipAdminStatus'),'Set the Qualification end date before adding the first group.','error');return;}if(!startsAt){setStatus($('championshipAdminStatus'),'Could not determine the group date.','error');return;}var period={startsAt:startsAt,endsAt:startsAt};ed.groups.push({id:id,name:'Group '+id,set:'A',period:period});ed.periods.groups=ed.periods.groups||{};ed.periods.groups[id]=period;$('champGroupId').value='';$('champGroupDate').value='';syncUserSelects();renderChampGroups();markChampionshipDraftDirty();});
$('champParticipantAdd').addEventListener('click',function(){var ed=participantEdition(),u=adminUsers.find(x=>x.handle===$('champParticipantUser').value);if(!ed||!u){setStatus($('championshipAdminStatus'),'Select edition and user.','error');return;}var p=ed.participants.find(x=>x.handle===u.handle),n={handle:u.handle,displayName:u.displayName||u.handle,groupId:$('champParticipantGroup').value,finalsBracket:$('champParticipantBracket').value,skill:null,results:p&&p.results||[],qualificationScores:p&&p.qualificationScores||[]};ed.participants=ed.participants||[];if(p)Object.assign(p,n);else ed.participants.push(n);renderChampParticipants();renderChampResults();markChampionshipDraftDirty();});


$('userManagementOpen').addEventListener('click',function(){$('userManagementDialog').showModal();});document.querySelectorAll('[data-close-dialog]').forEach(function(btn){btn.addEventListener('click',function(){$(this.getAttribute('data-close-dialog')).close();});});function loadUserDirectory(){if(!state.admin)return Promise.resolve();return api('/api/admin/users').then(d=>{adminUsers=Array.isArray(d.users)?d.users:[];renderUserDirectory();syncUserSelects();renderChampParticipants();renderChampResults();setStatus($('userDirectoryStatus'),'User list loaded.','success');}).catch(e=>setStatus($('userDirectoryStatus'),e.message||'Could not load user list.','error'));}
function renderUserDirectory(){refreshResultUserButtons();var root=$('userDirectoryList');root.textContent='';$('userDirectoryTotal').textContent=adminUsers.length+' users · '+adminUsers.filter(u=>u.rankedMatch!==false).length+' Ranked Match registered';adminUsers.forEach((u,i)=>{var row=make('div','registered-user-row'),info=make('div','registered-user-details'),actions=make('div','registered-user-actions');info.append(playerLink(u.handle,(u.displayName||u.handle)+' · '+u.handle,''),make('span','',(u.discordId?'Discord UID '+u.discordId:'No Discord UID')+' · '+(u.rankedMatch!==false?'Ranked Match registered':'Not in Ranked Match')));var edit=make('button','button small','Edit'),del=make('button','button small danger','Delete');edit.type=del.type='button';edit.addEventListener('click',function(){editingUserHandle=u.handle;$('userEntryForm').classList.remove('hidden');$('userEntryOpen').classList.add('hidden');$('userEntryForm').scrollIntoView({behavior:'smooth',block:'center'});$('userEntryHandle').focus({preventScroll:true});$('userEntryHandle').value=u.handle;$('userEntryName').value=u.displayName||'';$('userEntryDiscord').value=u.discordId||'';$('userEntryRankedMatch').checked=u.rankedMatch!==false;$('userEntrySave').textContent='Save user';$('userEntryCancel').classList.remove('hidden');});del.addEventListener('click',function(){if(!confirm('Delete '+(u.displayName||u.handle)+'?'))return;adminUsers.splice(i,1);saveUserDirectory('User deleted.');});var sub=make('button','button small','Connect');sub.type='button';sub.onclick=()=>switchAdminPlayer(u.handle);actions.append(sub,edit,del);row.append(info,actions);root.appendChild(row);});if(!adminUsers.length)root.appendChild(make('div','empty-state','No users yet. Add one above.'));}
function resetUserEntry(){editingUserHandle='';$('userEntryForm').reset();$('userEntryRankedMatch').checked=true;$('userEntrySave').textContent='Add user';$('userEntryCancel').classList.add('hidden');$('userEntryForm').classList.add('hidden');$('userEntryOpen').classList.remove('hidden');}
function saveUserDirectory(msg){return api('/api/admin/users',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({users:adminUsers})}).then(d=>{adminUsers=Array.isArray(d.users)?d.users:adminUsers;renderUserDirectory();syncUserSelects();setStatus($('userDirectoryStatus'),msg||'User list saved. Ranked Match registrations synchronized.','success');}).catch(e=>setStatus($('userDirectoryStatus'),e.message||'Could not save users.','error'));}
$('userEntryForm').addEventListener('submit',function(e){e.preventDefault();var h=$('userEntryHandle').value.trim(),d=$('userEntryDiscord').value.trim();if(!/^[0-9]{1,24}$/.test(h)){setStatus($('userDirectoryStatus'),'Sonolus handle must be digits only.','error');return;}if(d&&!/^[0-9]{1,32}$/.test(d)){setStatus($('userDirectoryStatus'),'Discord UID must be digits only.','error');return;}if(adminUsers.some(u=>u.handle!==editingUserHandle&&(u.handle===h||(d&&u.discordId===d)))){setStatus($('userDirectoryStatus'),'Handle or Discord UID already exists.','error');return;}var n={handle:h,displayName:$('userEntryName').value.trim(),discordId:d,rankedMatch:$('userEntryRankedMatch').checked};if(editingUserHandle){var i=adminUsers.findIndex(u=>u.handle===editingUserHandle);if(i>=0)adminUsers[i]=n;}else adminUsers.push(n);saveUserDirectory(editingUserHandle?'User updated.':'User added.').then(resetUserEntry);});
$('userEntryOpen').addEventListener('click',function(){editingUserHandle='';$('userEntryForm').reset();$('userEntryRankedMatch').checked=true;$('userEntrySave').textContent='Add user';$('userEntryForm').classList.remove('hidden');this.classList.add('hidden');$('userEntryHandle').focus();});$('userEntryCancel').addEventListener('click',resetUserEntry);$('registeredUsersRefresh').addEventListener('click',loadUserDirectory);$('championshipAdminLoad').addEventListener('click',loadChampionshipAdmin);
$('rankSort').addEventListener('change',function(){
state.perfSort=this.value==='date'?'date':'pp';
state.expandedPerformance='';
if(state.rankTab==='performances'&&state.rankData)renderTopPerformances(state.rankData);
});

function formatRegisteredPlayerLabel(user){
var h=String(user.handle||'').trim();
var knownName=user.name||user.playerName||state.playerNames[h]||'';
return knownName?knownName+'#'+h:h;
}
function resolveMissingPlayerNames(users){
var missing=(users||[]).map(u=>String(u.handle||'').trim()).filter(h=>h&&!state.playerNames[h]);
if(!missing.length)return Promise.resolve();
return Promise.all(missing.map(h=>
fetch('/api/best-performances?handle='+encodeURIComponent(h),{headers:{Accept:'application/json'}})
.then(r=>r.ok?r.json().catch(()=>null):null)
.then(data=>{
if(data&&data.name){
state.playerNames[h]=data.name;
if(h===state.handle&&state.playerName==='Admin'){
state.playerName=data.name;
updateHeader();
}
}
})
.catch(()=>{})
)).then(()=>{
if(state.registeredUsers.length)renderRegisteredUsers(state.registeredUsers);
});
}
function renderRegisteredUsers(users){
state.registeredUsers=Array.isArray(users)?users:[];
state.registeredUsers.forEach(u=>{if(u.handle&&(u.name||u.playerName))state.playerNames[String(u.handle)]=u.name||u.playerName;});
$('registeredUsersTotal').textContent=state.registeredUsers.length+' registered players';
var list=$('registeredUsersList');list.textContent='';
if(!state.registeredUsers.length){list.appendChild(make('div','empty-state','No registered players.'));return;}
state.registeredUsers.forEach(user=>{
var row=make('div','registered-user-row'),details=make('div','registered-user-details');
details.append(playerLink(user.handle,formatRegisteredPlayerLabel(user),''),make('span','',user.discordId||'No Discord ID linked'));
row.appendChild(details);list.appendChild(row);
});
}
function loadRegisteredUsers(){
if(!state.admin)return Promise.resolve();
return api('/api/admin/registered-users').then(data=>{
renderRegisteredUsers(data.users);
resolveMissingPlayerNames(data.users);
setStatus($('registeredUsersStatus'),'Registered players loaded.','success');
}).catch(err=>setStatus($('registeredUsersStatus'),err.message||'Could not load registered players.','error'));
}
function saveRegisteredUsers(users){
if(!state.admin)return Promise.reject(new Error('Administrator access required.'));
setStatus($('registeredUsersStatus'),'Saving registered players...',null,0);
$('registeredUserSave').disabled=true;
return api('/api/admin/registered-users',{
method:'PUT',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({users})
}).then(data=>{
renderRegisteredUsers(data.users||users);
resolveMissingPlayerNames(data.users||users);
setStatus($('registeredUsersStatus'),'Registered players saved.','success');
return data;
}).catch(err=>{
setStatus($('registeredUsersStatus'),err.message||'Could not save registered players.','error');
throw err;
}).finally(()=>$('registeredUserSave').disabled=false);
}
function resetRegisteredUserForm(){
state.editingRegisteredHandle='';
$('registeredUserForm').reset();
$('registeredUserSave').textContent='Add registered player';
$('registeredUserCancel').classList.add('hidden');
}
$('registeredUserForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var handle=$('registeredUserHandle').value.trim();
var discordId=$('registeredUserDiscord').value.trim();
if(!isNumericHandle(handle)){
setStatus($('registeredUsersStatus'),'Enter a numeric Sonolus handle.','error');
return;
}
if(discordId&&!isNumericHandle(discordId)){
setStatus($('registeredUsersStatus'),'Discord ID must contain digits only.','error');
return;
}
var duplicate=state.registeredUsers.some(u=>
String(u.handle)!==state.editingRegisteredHandle&&
(String(u.handle)===handle||(discordId&&String(u.discordId||'')===discordId))
);
if(duplicate){
setStatus($('registeredUsersStatus'),'That handle or Discord ID is already registered.','error');
return;
}
var next=state.registeredUsers.filter(u=>String(u.handle)!==state.editingRegisteredHandle);
next.push({handle,discordId});
saveRegisteredUsers(next).then(resetRegisteredUserForm).catch(()=>{});
});
$('registeredUserCancel').addEventListener('click',()=>{
resetRegisteredUserForm();
setStatus($('registeredUsersStatus'),'');
});
$('registeredUsersRefresh').addEventListener('click',loadRegisteredUsers);

function renderAdminStats(siteData,rankData,performanceData){
var stats=[
['Rooms',Array.isArray(siteData.rooms)?siteData.rooms.length:0],
['Posts',Array.isArray(siteData.posts)?siteData.posts.length:0],
['Ranked match users',rankData.total||0],
['Performances',performanceData.total||0]
];
$('adminStats').textContent='';
stats.forEach(x=>{
var box=make('div','admin-stat');
box.append(make('span','',x[0]),make('strong','',x[1]));
$('adminStats').appendChild(box);
});
}
function renderAdminRooms(rooms){
$('adminRoomsTotal').textContent=rooms.length+' rooms';
$('adminRooms').textContent='';
if(!rooms.length){
$('adminRooms').appendChild(make('div','empty-state','No active rooms.'));
return;
}
rooms.forEach(room=>{
var details=[];
if(room.subtitle)details.push(room.subtitle);
if(room.master)details.push('Lead: '+room.master);
if(room.players!==undefined)details.push('Players: '+room.players);
if(room.status)details.push('Status: '+room.status);
if(room.round!=null)details.push('Round: '+room.round);
var card=make('div','admin-room');
card.append(make('strong','',room.title||room.name||room.id||'Room'),make('span','',details.join(' · ')||room.name||'Room entry'));
if(room.visibility==='private'){
    var invite='https://open.sonolus.com/'+location.host+'/rooms/'+encodeURIComponent(room.name);
    var copy=make('button','button small','');copy.setAttribute('aria-label','Copy invite');copy.title='Copy invite';copy.style.cssText='position:absolute;bottom:6px;right:6px;padding:4px';copy.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
    copy.type='button';
    copy.onclick=async function(){
        try{await navigator.clipboard.writeText(invite);copy.title='Copied';copy.setAttribute('aria-label','Copied');}
        catch(error){window.prompt('Invite link',invite);}
    };
    card.appendChild(copy);
}
$('adminRooms').appendChild(card);
});
}
function loadAdminDashboard(){
if(!state.admin||!state.adminToken)return Promise.resolve();
setStatus($('adminStatus'),'Loading dashboard...',null,0);
if(state.page==='settings')loadChampionshipAdmin();
loadUserDirectory();
api('/api/admin/rooms').then(data=>renderAdminRooms(data.rooms)).catch(err=>setStatus($('adminRoomsTotal'),err.message,'error'));
return Promise.all([
api('/api/site'),
api('/api/ranked?page=1'),
api('/api/top-performance?page=1')
]).then(results=>{
var site=results[0];
(results[1].players||[]).forEach(p=>{if(p.handle&&p.name)state.playerNames[String(p.handle)]=p.name;});
if(state.handle&&state.playerNames[state.handle]&&state.playerName==='Admin'){
state.playerName=state.playerNames[state.handle];
updateHeader();
}
if(state.registeredUsers.length)renderRegisteredUsers(state.registeredUsers);
renderAdminStats(site,results[1],results[2]);

if(site.settings){
$('siteTitle').value=site.settings.title||'';
$('siteTagline').value=site.settings.tagline||'';
$('siteDescription').value=site.settings.description||'';
$('siteDiscord').value=site.settings.discordUrl||'';
}
setStatus($('adminStatus'),'Dashboard updated.','success');
}).catch(err=>setStatus($('adminStatus'),err.message||'Could not load dashboard.','error'));
}



$('siteSettingsForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var b=$('siteSettingsSave');
b.disabled=true;
setStatus($('siteSettingsStatus'),'Saving...',null,0);
var payload={
title:$('siteTitle').value,
tagline:$('siteTagline').value,
description:$('siteDescription').value,
discordUrl:$('siteDiscord').value
};
api('/api/site',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify(payload)
}).then(data=>{
var s=data.settings||payload;
setHref('discordNav',s.discordUrl);
setHref('discordButton',s.discordUrl);
setStatus($('siteSettingsStatus'),'Saved.','success');
}).catch(err=>setStatus($('siteSettingsStatus'),err.message||'Could not save settings.','error')).finally(()=>b.disabled=false);
});

try{
localStorage.removeItem('xx_admin_token');
if(state.playerName==='Admin')state.playerName='';
var savedTheme=localStorage.getItem('xx_theme_user')||localStorage.getItem('xx_theme')||'system',savedColor=localStorage.getItem('xx_color_user')||localStorage.getItem('xx_color');if(!savedColor&&['SEASONAL','WINTER','SPRING','FALL','SUMMER','ULTIMATE'].includes(savedTheme)){savedColor=savedTheme==='SEASONAL'?'seasonal':savedTheme;savedTheme='system';}state.theme=savedTheme;state.color=savedColor||'default';
}catch(e){}
function safeRun(label,fn){
try{
var r=fn();
if(r&&typeof r.catch==='function')r.catch(function(e){console.error(label,e);});
}catch(e){console.error(label,e);}
}
safeRun('theme',function(){applyTheme(state.theme,state.color);});
safeRun('init-ui',function(){
$('playerHandle').value=state.handle;
$('headerHandle').value=state.handle;
updateAdminPasswordVisibility('playerHandle','adminPasswordField');
updateAdminPasswordVisibility('headerHandle','headerPasswordField');
updateHeader();
});
safeRun('init-page',function(){
var initialPage=String(location.hash||(startSelect.value==='last'?localStorage.getItem('xx.lastPage'):startSelect.value)||'home').replace('#','').split('/')[0];
if(initialPage==='data')initialPage='community';
if(initialPage==='music')initialPage='favorites';
if(['home','news','scores','favorites','characters','championship','songs','community','metadata','users','ranked','studio','settings'].indexOf(initialPage)===-1)initialPage='home';
setPage(initialPage,true);
});
function profilePath(){var parts=location.pathname.split('/');return parts[1]==='profile'&&/^[0-9]{1,24}$/.test(parts[2])?parts[2]:null;}
$('closePlayer').onclick=()=>$('publicPlayer').close();
$('publicPlayer').addEventListener('close',()=>{
 if(!profilePath()||$('publicPlayer').open)return;
 if(history.state?.xxProfile)history.back();else history.replaceState({},'','/#home');
});
var publicScoreCache=new Map(),publicScorePending=new Map(),publicScoreEpoch=0;
function invalidatePublicScores(){publicScoreEpoch++;publicScoreCache.clear();publicScorePending.clear();}
function loadPublicScoreRecords(url){
 const key=JSON.stringify([state.handle||'',state.adminToken||'',!!state.admin,url]),epoch=publicScoreEpoch,entry=publicScoreCache.get(key);
 if(entry&&Date.now()-entry.time<300000)return Promise.resolve(JSON.parse(JSON.stringify(entry.records)));
 if(!publicScorePending.has(key)){
 const pending=(async()=>{let cursor=null;const records=[];do{if(epoch!==publicScoreEpoch)throw Error('Score loading cancelled.');const page=await scorePageRequest(url+'/scores'+(cursor?'?cursor='+encodeURIComponent(cursor):''),()=>epoch===publicScoreEpoch);records.push(...page.scores);cursor=page.cursor;}while(cursor);if(epoch===publicScoreEpoch){if(publicScoreCache.size>=12)publicScoreCache.delete(publicScoreCache.keys().next().value);publicScoreCache.set(key,{time:Date.now(),records});}return records;})().finally(()=>{if(publicScorePending.get(key)===pending)publicScorePending.delete(key);});
 publicScorePending.set(key,pending);
 }
 return publicScorePending.get(key).then(records=>JSON.parse(JSON.stringify(records)));
}
async function showPublicPlayer(handle){
 const dialog=$('publicPlayer'),root=$('playerView'),view=make('div','','Loading profile…'),url='/api/profile/'+handle;
 root.replaceChildren(view);if(!dialog.open)dialog.showModal();
 try{
  const data=await api(url);
  if(!view.isConnected||!dialog.open)return;
  rememberProfile(handle,data.displayName||data.name||handle);
  const profile=make('section','panel home-profile'),main=make('div','form-actions profile-main'),name=make('div','profile-name-wrap');
  if(data.avatar){const wrap=make('div','profile-avatar-wrap'),img=make('img');img.src=data.avatar;img.alt='';img.dataset.xxUserHandle=String(handle);img.style.cssText='width:72px;height:72px;object-fit:cover;border-radius:50%';wrap.append(img);main.append(wrap);}
  name.append(make('h2','',data.displayName),make('p','','#'+handle));main.append(name);const gear=userEditGear(handle);gear.style.marginLeft='auto';main.append(gear);profile.append(main);view.replaceChildren(profile);
  if(data.ranked){const rank=make('section','panel');rank.append(make('h3','','Ranked Match'),make('p','','#'+data.ranked.rank+' · '+intText(data.ranked.index)+' !NDEX'));view.append(rank);}
  const best=make('section','panel');view.append(best);best.textContent='Loading B39…';
  const scoreRequest=loadPublicScoreRecords(url);
  scoreRequest.catch(()=>{});
  await sorterLoad('all');
  if(!view.isConnected||!dialog.open)return;
  if(data.favorites||data.songTiers){
   const ranked=sorterNormalizeRanks(data.favorites||[]),assignments=sorterNormalizeAssignments(data.songTiers||{}),songs=make('section','panel'),list=make('div','public-favorite-grid');
   list.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px';
   const keys=sorterUnique([...ranked,...Array.from(sorterCatalog.keys())].map(sorterCanonicalKey)).filter(k=>['SSS','SS'].includes(assignments[sorterIdentity(k)])).sort((a,b)=>sorterTiers.indexOf(assignments[sorterIdentity(a)])-sorterTiers.indexOf(assignments[sorterIdentity(b)]));
   for(const key of keys){const item=sorterCatalog.get(key);if(!item)continue;const pos=ranked.findIndex(k=>sorterIdentity(k)===sorterIdentity(key));list.append(favoriteCard({key,position:pos<0?null:pos+1},item,assignments[sorterIdentity(key)],false,ranked,assignments));}
   if(list.children.length){songs.append(make('h2','','Favorite Songs'),list);best.before(songs);}
  }
  const records=await scoreRequest;if(!view.isConnected||!dialog.open)return;
  const index=personalScoreCatalogIndex(sorterCatalog.values()),rows=personalScoreOrder(records,index).best.slice(0,39);
  const stats=make('section','');best.before(stats);showChartProgress(stats,records,index,true);
  const total=rows.reduce((sum,r,i)=>sum+Number(r.pp)*Math.pow(0.9,i),0);
  if(!rows.length){best.remove();return;}
  const header=make('div','personal-score-header'),copy=make('div'),value=make('p','',String(Math.round(total)));value.style.cssText='font-size:28px;font-weight:900;margin:0';copy.append(value,make('small','','B39'));header.append(copy);best.replaceChildren(header);
  const list=make('div','public-b39-list');for(const [i,row] of rows.entries())list.append(personalScoreRow(row,i+1,index,true));best.append(list);
 }catch(e){if(!view.children.length)view.textContent='';else view.querySelector('section')?.replaceChildren();view.append(make('p','',e.message||'Profile unavailable.'));}
}
if(profilePath())showPublicPlayer(profilePath());
function openSharedReplay(){
 const parts=xxInitialReplayPath.split('/');if(parts[1]!=='replay'||!parts[2]||!parts[3]||document.getElementById('sharedReplayDialog'))return;
 const handle=parts[2],id=parts[3],dialog=make('dialog','dialog'),inner=make('div','dialog-inner'),top=make('div','dialog-top'),close=make('button','button small','×'),author=make('section','panel');let card=make('section','personal-result-card');
 dialog.id='sharedReplayDialog';dialog.style.cssText='width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:auto';inner.style.cssText='max-width:900px;margin:auto';top.append(make('strong','','Replay'),close);author.textContent='Loading player…';card.textContent='Loading score…';inner.append(top,author,card);dialog.append(inner);document.body.append(dialog);close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{if(card.tagName==='DETAILS'){card.open=false;card.dispatchEvent(new Event('toggle'));}dialog.remove();history.replaceState({},'','/#home')});dialog.showModal();
 fetch('/api/profile/'+encodeURIComponent(handle)+'/scores?id='+encodeURIComponent(id)+'&replay=info').then(r=>{if(!r.ok)throw Error('Replay unavailable');return r.json()}).then(({score:s,user:u})=>{
 if(!dialog.open)return;const user=make('a','form-actions');user.href='/profile/'+handle;user.style.cssText='display:flex;align-items:center;gap:12px;color:inherit;text-decoration:none';if(u.avatar){const avatar=make('img');avatar.src=u.avatar;avatar.style.cssText='width:48px;height:48px;border-radius:50%;object-fit:cover';user.append(avatar)}user.append(make('strong','',u.displayName),make('span','','#'+handle));author.replaceChildren(user);
 const row=personalScoreRow({...s,id,publicHandle:handle,hasUploadedReplay:true},null,personalScoreCatalogIndex(sorterCatalog.values()),true);row.open=true;card.replaceWith(row);card=row;
 }).catch(e=>{card.textContent=e.message;author.textContent='Player #'+handle});

}
if(document.readyState==='complete')openSharedReplay();else window.addEventListener('load',openSharedReplay,{once:true});
safeRun('init-posts',loadPosts);
safeRun('init-auth',function(){
var result=new URLSearchParams(location.search).get('auth');
if(result){history.replaceState({},'',location.pathname+location.hash);if(result!=='success'){openLoginDialog();if(result==='unregistered')$('discordJoinPrompt').classList.remove('hidden');else setStatus($('headerLoginStatus'),result==='configuration'?'Discord server configuration missing.':'Discord sign-in failed.','error');}}
return checkAdminSession();
});
})();
</script>
<style>
dialog.xx-choice-dialog{box-sizing:border-box;width:min(420px,calc(100% - 32px));max-height:80dvh;padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink);font:inherit;box-shadow:0 12px 40px #0005}
dialog.xx-choice-dialog::backdrop{background:#0007}
.xx-choice-dialog .xx-choice-list{display:grid;gap:6px;max-height:65dvh;overflow:auto}
.xx-choice-dialog .xx-choice-option{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:42px;padding:10px 14px;border:0;border-radius:10px;background:var(--surface2);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.xx-choice-dialog .xx-choice-option[aria-pressed=true]{background:var(--accent);color:var(--surface)}
.xx-choice-dialog .xx-choice-option:disabled{opacity:.45;cursor:default}
.xx-choice-dialog .xx-choice-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-weight:700}
.xx-choice-dialog .xx-choice-close{border:0;border-radius:8px;background:var(--surface2);color:var(--ink);font:inherit;padding:5px 12px;cursor:pointer}
</style>
<script>
(function(){
let active=null,dialog=null;
function openChoice(select){
 if(select.disabled||select.multiple||select.size>1||active)return;
 active=select;
 dialog=document.createElement('dialog');dialog.className='xx-choice-dialog';dialog.setAttribute('aria-label',select.getAttribute('aria-label')||'Select an option');
 const heading=document.createElement('div');heading.className='xx-choice-heading';
 const title=document.createElement('span');const labelCopy=select.labels?.[0]?.cloneNode(true);labelCopy?.querySelectorAll('select,input,button').forEach(node=>node.remove());title.textContent=select.getAttribute('aria-label')||labelCopy?.textContent?.trim()||'Select an option';
 const close=document.createElement('button');close.type='button';close.className='xx-choice-close';close.textContent='×';close.setAttribute('aria-label','Close');close.onclick=()=>dialog.close();heading.append(title,close);
 const list=document.createElement('div');list.className='xx-choice-list';
 const seen=new Set();Array.from(select.options).forEach((option,index)=>{if(seen.has(option.value))return;seen.add(option.value);
 const button=document.createElement('button');button.type='button';button.className='xx-choice-option';button.disabled=option.disabled||Boolean(option.closest('optgroup')?.disabled);button.setAttribute('aria-pressed',String(option.selected));
 const label=document.createElement('span');label.textContent=option.label;button.append(label);

 button.onclick=()=>{const changed=select.selectedIndex!==index;select.selectedIndex=index;dialog.close();if(changed){select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}};list.append(button);
 });
 dialog.append(heading,list);document.body.append(dialog);
 dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
 dialog.addEventListener('close',()=>{dialog.remove();dialog=null;active=null;if(select.isConnected)select.focus({preventScroll:true});},{once:true});
 dialog.showModal();(list.querySelector('[aria-pressed=true]:not(:disabled)')||close).focus({preventScroll:true});
}
function target(event){const select=event.target.closest?.('select');return select&&!select.disabled&&!select.multiple&&select.size<=1?select:null;}
document.addEventListener('pointerdown',event=>{const select=target(event);if(!select||event.button!==0)return;event.preventDefault();},true);
document.addEventListener('click',event=>{const select=target(event);if(!select)return;event.preventDefault();openChoice(select);},true);
document.addEventListener('keydown',event=>{const select=target(event);if(!select||!['Enter',' ','ArrowDown','ArrowUp','F4'].includes(event.key))return;event.preventDefault();openChoice(select);},true);
})();
</script>
</body>
</html>`
}

const SITE_IMAGE_KEYS = ['server/XX!.png']

export type SiteRouteDeps = {
    base: string
    readEmbed?: (path:string) => Promise<{title:string;description:string;image:string;path:string}|undefined>
    readConfig: () => Promise<SiteConfig>
    getImage: (keys: string[]) => Promise<R2ObjectBody | null>
}

export async function handleSiteRoute(
    path: string,
    method: string,
    deps: SiteRouteDeps,
): Promise<Response | null> {
    if (method !== 'GET') return null

    // Browsers and crawlers also request the conventional favicon URL.
    if (path === '/favicon.ico') {
        const object = await deps.getImage(SITE_IMAGE_KEYS)
        if (!object) return new Response(null,{status:204,headers:{'Cache-Control':'public, max-age=300'}})
        return new Response(object.body,{
            headers:{
                'Content-Type':object.httpMetadata?.contentType??'image/png',
                'Cache-Control':'public, max-age=3600',
            },
        })
    }

    if (path === '/site/icon.png' || path === '/site/social-card.png') {
        const object = await deps.getImage(SITE_IMAGE_KEYS)
        if (!object) return new Response(null,{status:404})
        return new Response(object.body,{
            headers:{
                'Content-Type':object.httpMetadata?.contentType??'image/png',
                'Cache-Control':'public, max-age=3600',
            },
        })
    }

    if (path === '/' || /^\/replay\/[0-9]{1,24}\/[a-f0-9-]{36}$/i.test(path) || /^\/profile\/[0-9]{1,24}$/.test(path) || /^\/songs\/(official|custom|hololive)\/[\w.-]+$/.test(path)) {
        const [config,image,embed] = await Promise.all([
            deps.readConfig(),
            deps.getImage(SITE_IMAGE_KEYS),
            deps.readEmbed?.(path).catch(()=>undefined),
        ])
        return new Response(
            renderSitePage({
                base:deps.base,
                config,
                hasSocialCard:Boolean(image),
                hasIcon:Boolean(image),
                embed,
            }),
            {
                headers:{
                    'Content-Type':'text/html; charset=UTF-8',
                    'Cache-Control':'no-cache',
                },
            },
        )
    }

    return null
}

