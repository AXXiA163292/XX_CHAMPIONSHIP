import {patternRoute,customPatterns} from './custom-patterns.ts'
import {strategies} from './strategy-store.ts'
import {auditReplays,removeMismatch} from './replay-audit.ts'
import {replaySettings} from './replay-check.ts'
import {approvedGameArt,fullArtRect,renderApprovedGameArt,type GameArtSelection} from './profile-game-art.ts'
import {directReplay} from './sonolus-replay.ts'
import {leaderboardLevels,scanLeaderboard,type ScanState} from './qualification-leaderboard.ts'
import {hasIndividualTierMarker,individualTierSuggestionAllowed} from './tier-suggestions.ts'
import {characterRatings} from './character-ratings.ts'
import {livePickPool} from './ultimate-pool.ts'
import {recognizeCataloguePhoto} from './photo-recognition.ts'
import type {PhotoChart} from './photo-score-matching.ts'
let photoCatalogueCache:{key:string,rows:PhotoChart[]}|undefined
import {mediaDownload} from './media-download.ts'
import {liveArtCards} from './live-art-cards.ts'
import {broadcastCard,broadcastCardImage,broadcastCharacterIcon,catalogueCard,twoStarCards,validCharacter,type BroadcastCard} from './live-card-selection.ts'
import {importSheetsScores} from './sheets-score-import.ts'
import {adminScoreImportPage} from './admin-score-import-page.ts'
import {collectLiveReplay,serveLiveReplay} from './live-replay-snapshot.ts'
import {collectRoundReplay,collectQualificationHighlightPage} from './live-replays.ts'
import {livePage} from './live-page.ts'
import {matchesOfficialReplay,qualificationHighlightRecords,applyLiveTestPools,normalizeLiveTestPools,defaultLiveTestPools,type LiveTestPools,championshipLiveRound,championshipLiveEvents,editionLiveId,recordingLiveId,editionLivePlan,livePresentation,editionPhaseResults,officialRoundPlays,delayedReplayStart} from './live-championship.ts'
import {broadcastHeatmap,broadcastStandings,broadcastMusic,broadcastResults,initialBroadcast,type BroadcastState,type BroadcastCommand} from './live-state.ts'
import {chartRating,ratingIndex,catalogScore,resolveCatalogScore} from './chart-ratings.ts'
import { readRatingComparison, listRatingComparisonUsers, communityRatingPage } from './rating-comparison.ts'
import { recoverFavoriteRanks } from './favorite-ranking.ts'
import { importScpScores } from './scp-run.ts'
import { personalScoreJudgements } from './personal-score.ts'
import { spotlightLeaderboardMember, bestRankedImports, saveImportedScore, scanUnchScore, testLeaderboardPlayers, type ReplayCapture, importDifficulties, normalizedLink, retainPersonalBest } from './score-import.ts'
import { replayLevelProbe, officialTierLocked, chartFetch, snapshot, songRoute, currentSongRoute, storeCatalog, previewJobs, storePreview, replayRoute, replayEndpoint, uploadedReplayRoute } from './songs.ts'
import {
    SERVER_TITLE,
    STAFF_CHAT_HANDLES,
    TOURNAMENT_HOST_HANDLE,
} from './config.ts'
import {
    JUDGMENT_SCALE_VERSION,
    getCustomLevelPage,
    getCustomLevels,
    getPlaylists,
    refreshDailyAssets,
    storeRankedMetadataRows,
    recentRankedEntries,
    getCurrentEdition,
    getLiveEdition,
    type SheetChart,
    type RankedTier,
} from './sheets.ts'
import { b64encode, randomId, signToken, verifySonolusSignature, verifyToken } from './crypto.ts'
import { parseSettings, roomForms } from './forms.ts'
import type { AuthSession, ChatMessage, Env, JoinSession, RoomCover, UserProfile } from './types.ts'
import type { PostCategory, PostComment, StoredPost } from './lobby.ts'
import {
    DEFAULT_SITE_CONFIG,
    normalizeSiteConfig,
    handleSiteRoute,
} from './frontend.ts'

export { Room } from './room.ts'
export { Lobby } from './lobby.ts'
export { Chat } from './chat.ts'
export { Ranking } from './rankma-index.ts'
export { Championship } from './championship.ts'
export { CustomEditor } from './custom-editor.ts'
import { handleForDiscordId, seasonById } from './ranking.ts'
import { qualificationView, visibleSpotlightScores, spotlightSlots, readChampionshipStore, writeChampionshipStore, normalizeChampionshipStore, readActiveChampionshipEditionNames, removeChampionshipQualificationChart } from './championship.ts'
import { readUserDirectory, writeUserDirectory, normalizeUserDirectory } from './users.ts'
import {spotlightCharts,spotlightSongs} from './spotlight-songs.ts'
import { CHAMPIONSHIP_SPREADSHEET_ID, googleSheetsRequest, readChampionshipSheetRanges } from './google-sheets.ts'
import { calculatePP } from './pp.ts'
type WorkerEnv = Env & {
    GEMINI_API_KEY?: string
    GOOGLE_PHOTOS_CLIENT_ID?: string
    SAMPLECUT_KEY?: string
    CLOUDFLARE_MONITOR?:Fetcher
    MONITOR_ACCESS_KEY?:string
    LIVE_ICE_SERVERS?:string
    DISCORD_CLIENT_ID?: string
    DISCORD_CLIENT_SECRET?: string
    DISCORD_GUILD_ID?: string
    WATCH_ASSETS?: Fetcher
    COMMUNITY_BUCKET?: R2Bucket
    SONOLUS_ASSETS_BUCKET?: R2Bucket
}

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
        },
    })

const message = (status: number, text: string) =>
    json({ message: text }, status)

const addressOf = (req: Request, env: WorkerEnv) =>
    (env.PUBLIC_ADDRESS ?? new URL(req.url).origin).replace(/\/+$/, '')

const isDevSkipSignature = (env: WorkerEnv): boolean =>
    String(env.DEV_SKIP_SIGNATURE ?? '').trim().toLowerCase() === 'true'

const isStaffChatHandle = (handle?: string | null): boolean =>
    Boolean(
        handle &&
        (STAFF_CHAT_HANDLES as readonly string[]).includes(String(handle).trim()),
    )

function formatAuthorTag(author: string | undefined, handle: string | undefined): string {
    const cleanHandle = String(handle ?? '').trim()
    const cleanAuthor = String(author ?? '').trim() || cleanHandle
    if (!cleanHandle) return cleanAuthor
    return `${cleanAuthor}#${cleanHandle}`
}

function communityBucket(env: WorkerEnv): R2Bucket | null {
    return env.COMMUNITY_BUCKET ?? null
}

const publicReleases=new WeakMap<Env,{expires:number,codes:Set<string>,editions:Awaited<ReturnType<typeof readChampionshipStore>>['editions']}>()
const spotlightRows=new WeakMap<Env,{expires:number,rows:string[][]}>()
async function releasedSongs(env:Env,admin=false){
    await releasedScoreCharts(env,true)
    const snapshot=publicReleases.get(env)
    if(!snapshot||snapshot.expires<=Date.now())return new Map<string,Record<string,string>>()
    const charts=spotlightCharts(snapshot.editions,ed=>spotlightSlots(ed.periods.spotlight.endsAt,Date.now(),ed.code.startsWith('U'),!!ed.qualification.B.length),admin)
    let cached=spotlightRows.get(env)
    if(!cached||cached.expires<=Date.now()){
        const [rows]=await readChampionshipSheetRanges(env,[{tab:'custom_XX!',range:'A:DS'}])
        cached={rows,expires:Date.now()+30000}
        spotlightRows.set(env,cached)
    }
    return spotlightSongs(cached.rows,charts,admin)
}
async function visibleSongResponse(req:Request,env:WorkerEnv,url:URL){
    const custom=url.searchParams.get('kind')==='custom'
    const id=url.searchParams.get('id')
    const released=await releasedScoreCharts(env,custom&&(!id||/^[WPSFU][0-9]{2}/i.test(id)))
    const songs=custom?await releasedSongs(env,await isWebsiteAdmin(req,env)).catch(()=>undefined):undefined
    const patterns=custom&&url.searchParams.get('patterns')==='1'?await customPatterns(env).catch(()=>undefined):undefined
    const response=await currentSongRoute(url,env.SONOLUS_ASSETS_BUCKET,id=>released.has(id.slice(0,3).toUpperCase()),songs,patterns)
    if(!songs)return response
    const headers=new Headers(response.headers)
    headers.set('Cache-Control','private, no-store')
    headers.set('Vary','Cookie')
    return new Response(response.body,{status:response.status,headers})
}

async function releasedScoreCharts(env:Env,custom:boolean):Promise<Set<string>> {
            const released = new Set<string>()
            if(custom) {
                const cached=publicReleases.get(env)
                if(cached&&cached.expires>Date.now())return cached.codes
                try {
                    const store=await readChampionshipStore(env)
                    for(const ed of store.editions){
                        const match=ed.name.match(/\b(WINTER|SPRING|SUMMER|FALL|ULTIMATE)\s+(20\d{2})\b/i)
                        if(!match)continue
                        const prefix=({WINTER:'W',SPRING:'P',SUMMER:'S',FALL:'F',ULTIMATE:'U'} as Record<string,string>)[match[1].toUpperCase()]
                        const finals=ed.periods.finals
                        const end=Math.max(...[finals.endsAt,finals.middleBracket?.endsAt,finals.lowerBracket?.endsAt].map(v=>Date.parse(v||'')).filter(Number.isFinite))
                        if(Number.isFinite(end)&&Date.now()>=end+30*60_000)released.add(prefix+match[2].slice(-2))
                    }
                    publicReleases.set(env,{expires:Date.now()+30000,codes:released,editions:store.editions})
                } catch { /* Fail closed for championship charts. */ }
            }
            return released
}

async function readRegisteredUsers(env: WorkerEnv) {
    const directory = await readUserDirectory(env)
    return directory.users.filter(user => user.rankedMatch && user.discordId && user.handle!==user.discordId).map(user => ({ handle: user.handle, discordId: user.discordId }))
}

function assetsBucket(env: WorkerEnv): R2Bucket | null {
    return env.SONOLUS_ASSETS_BUCKET ?? null
}

function bucketsForRead(env: WorkerEnv): R2Bucket[] {
    return [env.SONOLUS_ASSETS_BUCKET, env.COMMUNITY_BUCKET].filter(
        (b): b is R2Bucket => Boolean(b),
    )
}

async function getBucketObject(
    bucket: R2Bucket | null,
    keys: string[],
): Promise<R2ObjectBody | null> {
    if (!bucket) return null
    for (const key of keys) {
        const obj = await bucket.get(key).catch(() => null)
        if (obj) return obj
    }
    return null
}

async function getCachedJsonFromAssets<T>(
    env: WorkerEnv,
    keys: string[],
): Promise<T | null> {
    const obj = await getBucketObject(assetsBucket(env), keys)
    if (!obj) return null
    try {
        return await obj.json() as T
    } catch {
        return null
    }
}

async function verifySigned(
    req: Request,
    env: WorkerEnv,
    raw: Uint8Array,
    expectType: string,
) {
    let body: any

    try {
        body = JSON.parse(new TextDecoder().decode(raw))
    } catch {
        return null
    }

    if (body?.type !== expectType) return null

    if (
        typeof body.address !== 'string' ||
        body.address.replace(/\/+$/, '') !== addressOf(req, env)
    ) return null

    const now = Date.now()
    if (
        typeof body.time !== 'number' ||
        !Number.isFinite(body.time) ||
        body.time + 60_000 < now ||
        body.time - 60_000 > now
    ) {
        return null
    }

    const p = body.userProfile
    if (typeof p?.id !== 'string' || typeof p?.handle !== 'string') {
        return null
    }

    if (!isDevSkipSignature(env)) {
        const sig = req.headers.get('Sonolus-Signature')
        if (!sig || !(await verifySonolusSignature(raw, sig))) {
            return null
        }
    }

    return body
}

const profileOf = (p: any): UserProfile => ({
    id: String(p.id),
    handle: String(p.handle),
    name: String(p.name ?? ''),
    avatarType: String(p.avatarType ?? ''),
    avatarForegroundType: String(p.avatarForegroundType ?? ''),
    avatarForegroundColor: String(p.avatarForegroundColor ?? ''),
    avatarBackgroundType: String(p.avatarBackgroundType ?? ''),
    avatarBackgroundColor: String(p.avatarBackgroundColor ?? ''),
    bannerType: String(p.bannerType ?? ''),
    aboutMe: String(p.aboutMe ?? ''),
    favorites: Array.isArray(p.favorites) ? p.favorites.map(String) : [],
})

async function cacheUserProfile(env: WorkerEnv, raw: any): Promise<void> {
    const bucket = assetsBucket(env)
    if (!bucket || typeof raw?.id !== 'string') return

    const profile = profileOf(raw)

    await bucket.put(
        `users/${encodeURIComponent(profile.id)}.json`,
        JSON.stringify(profile),
        {
            httpMetadata: {
                contentType: 'application/json',
            },
        },
    ).catch((error) => {
        console.warn('[Users] Could not cache profile:', error)
    })
}

async function cachedUserProfile(
    env: WorkerEnv,
    id: string,
): Promise<UserProfile | null> {
    const object = await getBucketObject(assetsBucket(env), [
        `users/${encodeURIComponent(id)}.json`,
    ])

    if (!object) return null

    try {
        const profile = JSON.parse(await object.text()) as UserProfile

        if (
            profile.id !== id ||
            typeof profile.handle !== 'string' ||
            typeof profile.name !== 'string'
        ) {
            return null
        }

        return profile
    } catch {
        return null
    }
}

async function readSiteConfig(env: WorkerEnv) {
    const object = await getBucketObject(communityBucket(env), [
        'site/config.json',
    ])

    if (!object) return DEFAULT_SITE_CONFIG

    try {
        return normalizeSiteConfig(JSON.parse(await object.text()))
    } catch {
        return DEFAULT_SITE_CONFIG
    }
}

type WebsiteAdminSession = {
    kind: 'website-admin'
    handle: string
    exp: number
}

async function websiteAdminSession(
    req: Request,
    env: WorkerEnv,
): Promise<WebsiteAdminSession | null> {
    const user=await (new URL(req.url).pathname==='/api/auth/sub' ? discordWebsiteSession(req,env) : effectiveWebsiteUser(req,env))
    if(!user||user.handle!==TOURNAMENT_HOST_HANDLE)return null
    if(!['GET','HEAD'].includes(req.method)&&req.headers.get('Origin')!==new URL(req.url).origin)return null
    return {kind:'website-admin',handle:user.handle,exp:Date.now()+60000}
}

async function isWebsiteAdmin(req: Request, env: WorkerEnv): Promise<boolean> {
    return Boolean(await websiteAdminSession(req, env))
}

function extractSessionToken(req: Request, url?: URL): string | null {
    return (
        req.headers.get('Sonolus-Session') ??
        url?.searchParams.get('session') ??
        null
    )
}

async function sessionOf(
    req: Request,
    env: WorkerEnv,
    url?: URL,
): Promise<AuthSession | null> {
    const token = extractSessionToken(req, url)
    return token ? verifyToken<AuthSession>(env.SESSION_SECRET, token) : null
}

const roomStub = (env: WorkerEnv, name: string) =>
    env.ROOM.get(env.ROOM.idFromName(name))

const lobby = (env: WorkerEnv) =>
    env.LOBBY.get(env.LOBBY.idFromName('main'))

const chatStub = (env: WorkerEnv) =>
    env.CHAT.get(env.CHAT.idFromName('staff'))

const rankingStub = (env: WorkerEnv) => env.RANKING.get(env.RANKING.idFromName('main'))

const POST_LABELS: Record<PostCategory, {
    section: string
    create: string
    titlePlaceholder: string
    bodyPlaceholder: string
}> = {
    announcements: {
        section: 'Announcements',
        create: 'Create Announcement',
        titlePlaceholder: 'Announcement title',
        bodyPlaceholder: 'Write your announcement...',
    },
    posts: {
        section: 'Posts',
        create: 'Create Post',
        titlePlaceholder: 'Post title',
        bodyPlaceholder: 'Write your post...',
    },
    results: {
        section: 'Results',
        create: 'Publish Results',
        titlePlaceholder: 'Result title',
        bodyPlaceholder: 'Write the results...',
    },
}

const hubCategory = (name: string): PostCategory | null => {
    if (name === 'xx-announcements') return 'announcements'
    if (name === 'xx-posts') return 'posts'
    if (name === 'xx-results') return 'results'
    return null
}

function parseCategoryString(raw: string | null | undefined): PostCategory | null {
    if (!raw) return null
    const clean = raw.trim().toLowerCase()
    if (clean === 'announcements' || clean === 'announcement') return 'announcements'
    if (clean === 'results' || clean === 'result') return 'results'
    if (clean === 'posts' || clean === 'post') return 'posts'
    return null
}

function parseEncodedParams(raw: string | null | undefined): URLSearchParams | null {
    if (!raw) return null
    try {
        return new URLSearchParams(String(raw))
    } catch {
        return null
    }
}

function resolveCategory(
    url: URL,
    _req?: Request,
    body?: any,
    values?: URLSearchParams,
): PostCategory | null {
    const bodySearchParams = parseEncodedParams(body?.searchValues)
    const bodyValueParams = parseEncodedParams(body?.values)
    const urlSearchParams = parseEncodedParams(url.searchParams.get('searchValues'))

    const candidates: (string | null | undefined)[] = [
        values?.get('type'),
        values?.get('infoType'),
        values?.get('postType'),
        values?.get('section'),
        values?.get('category'),
        bodyValueParams?.get('type'),
        bodyValueParams?.get('infoType'),
        bodyValueParams?.get('postType'),
        bodyValueParams?.get('section'),
        bodyValueParams?.get('category'),
        body?.type,
        body?.infoType,
        body?.postType,
        body?.section,
        body?.category,
        url.searchParams.get('type'),
        url.searchParams.get('infoType'),
        url.searchParams.get('postType'),
        url.searchParams.get('section'),
        url.searchParams.get('category'),
        urlSearchParams?.get('category'),
        urlSearchParams?.get('infoType'),
        urlSearchParams?.get('type'),
        urlSearchParams?.get('section'),
        bodySearchParams?.get('category'),
        bodySearchParams?.get('infoType'),
        bodySearchParams?.get('type'),
        bodySearchParams?.get('section'),
    ]

    const parsed = candidates.map(parseCategoryString).filter((x): x is PostCategory => x !== null)
    return parsed.find(x => x !== 'posts') ?? parsed[0] ?? null
}

function resolveKeywords(url: URL): string {
    const urlSearchParams = parseEncodedParams(url.searchParams.get('searchValues'))
    const direct =
        url.searchParams.get('keywords') ??
        url.searchParams.get('query') ??
        urlSearchParams?.get('keywords') ??
        urlSearchParams?.get('query') ??
        ''
    return direct.trim().toLowerCase()
}

function sortPostsPinnedFirst(posts: StoredPost[]): StoredPost[] {
    return [...posts].sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
        if (pinDiff !== 0) return pinDiff
        return Number(b.item?.time ?? 0) - Number(a.item?.time ?? 0)
    })
}

function buildPostItemWithBadges(post: StoredPost) {
    const likesCount = (post.likes ?? []).length
    const commentsCount = (post.comments ?? []).length
    const tags: { title: string; icon?: string }[] = []

    if (post.pinned) {
        tags.push({ title: 'Pinned', icon: 'pin' })
    }
    tags.push({ title: String(likesCount), icon: 'heart' })
    if (commentsCount > 0) {
        tags.push({ title: String(commentsCount), icon: 'comment' })
    }

    return {
        ...post.item,
        tags,
    }
}

const chatActionForm = {
    name: 'Chat',
    type: 'chatComment',
    title: 'Chat',
    icon: 'comment',
    requireConfirmation: false,
    options: [
        {
            name: 'Chat',
            query: 'text',
            required: false,
            type: 'text',
            def: '',
            placeholder: 'Write a message...',
            limit: 500,
            shortcuts: [],
        },
    ],
}

const postCommentForm = {
    name: 'Comment',
    type: 'postComment',
    title: 'Comment',
    icon: 'comment',
    requireConfirmation: false,
    options: [
        {
            name: 'Comment',
            query: 'text',
            required: false,
            type: 'text',
            def: '',
            placeholder: 'Write a comment...',
            limit: 500,
            shortcuts: [],
        },
    ],
}

function makeDeleteCommentForm() {
    return {
        name: 'Delete',
        type: 'deleteComment',
        title: 'Delete',
        icon: 'delete',
        requireConfirmation: true,
        options: [],
    }
}

function canDeleteComment(session: AuthSession | null, authorHandle: string): boolean {
    if (!session) return false
    return session.user.handle === authorHandle || session.user.handle === TOURNAMENT_HOST_HANDLE
}

function buildChatPostItem(messages: ChatMessage[], pinnedId: string | null) {
    const latest = messages[messages.length - 1] ?? null
    const pinnedMsg = pinnedId ? messages.find((m) => m.id === pinnedId) ?? null : null
    const count = messages.length
    const countLabel = `${count} ${count === 1 ? 'comment' : 'comments'}`

    const subtitle = pinnedMsg
        ? `${formatAuthorTag(pinnedMsg.author, pinnedMsg.handle)}: ${pinnedMsg.text} · ${countLabel}`
        : latest
            ? `${formatAuthorTag(latest.author, latest.handle)}: ${latest.text} · ${countLabel}`
            : countLabel

    return {
        name: 'chat',
        version: 1 as const,
        title: 'Chat',
        subtitle,
        time: latest?.time ?? 0,
        author: SERVER_TITLE,
        tags: [{ title: String(count), icon: 'comment' }],
    }
}

function formatChatCommunityComments(
    messages: ChatMessage[],
    session: AuthSession | null,
    page = 0,
) {
    const ordered = [...messages].reverse()
    const pageSize = 10
    const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize))
    const slice = ordered.slice(page * pageSize, page * pageSize + pageSize)

    return {
        pageCount,
        comments: slice.map((m) => ({
            name: m.id,
            author: formatAuthorTag(m.author, m.handle),
            time: m.time,
            content: m.text,
            message: m.text,
            actions: canDeleteComment(session, m.handle) ? [makeDeleteCommentForm()] : [],
        })),
    }
}

function extractCommentText(values: URLSearchParams): string {
    const direct =
        values.get('text') ??
        values.get('Chat') ??
        values.get('Comment') ??
        values.get('comment') ??
        values.get('content') ??
        values.get('message') ??
        ''
    if (direct.trim()) return direct.trim()

    for (const [key, val] of values.entries()) {
        if (key !== 'type' && val.trim()) return val.trim()
    }
    return ''
}

const VALID_POST_CATEGORIES = new Set([
    'announcements',
    'announcement',
    'posts',
    'post',
    'results',
    'result',
    'chat',
    'staff-chat',
])

function rawPostCategory(url: URL): string | null {
    const searchParams = parseEncodedParams(url.searchParams.get('searchValues'))

    const candidates = [
        url.searchParams.get('type'),
        url.searchParams.get('infoType'),
        url.searchParams.get('postType'),
        url.searchParams.get('section'),
        url.searchParams.get('category'),
        searchParams?.get('category'),
        searchParams?.get('infoType'),
        searchParams?.get('type'),
        searchParams?.get('section'),
    ]

    const valid = candidates.map(x => String(x ?? '').trim().toLowerCase()).filter(x => VALID_POST_CATEGORIES.has(x))
    return valid.find(x => x !== 'post' && x !== 'posts') ?? valid[0] ?? null
}

const isChatCategory = (url: URL) => {
    const raw = rawPostCategory(url)
    return raw === 'chat' || raw === 'staff-chat'
}

const isChatItemName = (name: string) =>
    name === 'chat' || name === 'staff-chat'

function getImageDimensions(
    bytes: Uint8Array,
    contentType: string,
): { width: number; height: number } | null {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

    if (contentType === 'image/png' && bytes.length >= 24) {
        return {
            width: view.getUint32(16, false),
            height: view.getUint32(20, false),
        }
    }

    if (contentType === 'image/jpeg') {
        let offset = 2
        while (offset + 9 < bytes.length) {
            if (bytes[offset] !== 0xff) {
                offset++
                continue
            }
            const marker = bytes[offset + 1]!
            if (marker === 0xd8 || marker === 0xd9) {
                offset += 2
                continue
            }
            const segLen = view.getUint16(offset + 2, false)
            if (segLen < 2 || offset + 2 + segLen > bytes.length) break
            if (
                (marker >= 0xc0 && marker <= 0xc3) ||
                (marker >= 0xc5 && marker <= 0xc7) ||
                (marker >= 0xc9 && marker <= 0xcb) ||
                (marker >= 0xcd && marker <= 0xcf)
            ) {
                return {
                    height: view.getUint16(offset + 5, false),
                    width: view.getUint16(offset + 7, false),
                }
            }
            offset += 2 + segLen
        }
    }

    if (contentType === 'image/webp' && bytes.length >= 30) {
        const chunk = String.fromCharCode(...bytes.slice(12, 16))
        if (chunk === 'VP8X' && bytes.length >= 30) {
            const w = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16))
            const h = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16))
            return { width: w, height: h }
        }
        if (chunk === 'VP8 ' && bytes.length >= 30) {
            const w = view.getUint16(26, true) & 0x3fff
            const h = view.getUint16(28, true) & 0x3fff
            return { width: w, height: h }
        }
        if (chunk === 'VP8L' && bytes.length >= 25) {
            const b0 = bytes[21]!
            const b1 = bytes[22]!
            const b2 = bytes[23]!
            const b3 = bytes[24]!
            const w = 1 + (((b1 & 0x3f) << 8) | b0)
            const h = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6))
            return { width: w, height: h }
        }
    }

    return null
}

const RANKED_TIERS_UPPER = new Set([
    'BEGINNER',
    'BRONZE',
    'SILVER',
    'GOLD',
    'PLATINUM',
    'DIAMOND',
    'MASTER',
])

const EDITION_COVER_PREFIX: Record<string, string> = {
    WINTER: 'W',
    SPRING: 'P',
    SUMMER: 'S',
    FALL: 'F',
    ULTIMATE: 'U',
}

function editionCoverCode(edition?: string): string | null {
    const match = String(edition ?? '')
        .trim()
        .toUpperCase()
        .match(/^(WINTER|SPRING|SUMMER|FALL|ULTIMATE)\s+(\d{4})$/)

    if (!match) return null

    const prefix = EDITION_COVER_PREFIX[match[1]!]
    return prefix ? `${prefix}${match[2]!.slice(-2)}` : null
}

async function resolveRoomCover(
    env: WorkerEnv,
    summary: {
        type?: string
        tier?: string
        hostHandle?: string
        edition?: string
        level?: { address: string; name: string } | null
        coverUrl?: string | null
    },
): Promise<RoomCover | undefined> {
    const type = summary.type

    if (type === 'casualRoom') {
        if (summary.coverUrl) {
            return { url: summary.coverUrl }
        }
        if (summary.level?.address && summary.level?.name) {
            const base = summary.level.address.replace(/\/+$/, '')
            const endpoint = `${base}/sonolus/levels/${encodeURIComponent(summary.level.name)}`
            try {
                const res = await fetch(endpoint, {
                    headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
                    signal: AbortSignal.timeout(5000),
                })
                if (res.ok) {
                    const data: any = await res.json()
                    const item = data?.item ?? data
                    const coverObj = item?.cover
                    if (coverObj && typeof coverObj.url === 'string' && coverObj.url) {
                        const fullUrl = coverObj.url.startsWith('/')
                            ? `${base}${coverObj.url}`
                            : coverObj.url
                        return {
                            url: fullUrl,
                            ...(typeof coverObj.hash === 'string' && coverObj.hash
                                ? { hash: coverObj.hash }
                                : {}),
                        }
                    }
                }
            } catch {
                // fallback to undefined if song jacket unavailable
            }
        }
        return undefined
    }

    if (type === 'rankedRoom') {
        const tierUpper = String(summary.tier ?? 'master').toUpperCase()
        const safeTier = RANKED_TIERS_UPPER.has(tierUpper) ? tierUpper : 'MASTER'
        return {
            url: `/sonolus/rooms/cover/ranked/${safeTier}`,
        }
    }

    if (type === 'tournament') {
        const editionCode = editionCoverCode(summary.edition)

        return {
            url: editionCode
                ? `/sonolus/rooms/cover/${editionCode}`
                : '/sonolus/rooms/cover/xx',
        }
    }

    void env
    return undefined
}

async function roomItems(env: WorkerEnv, _session: AuthSession | null, includePrivate = false) {
    const rooms = await lobby(env).list()

    const items = await Promise.all(
        rooms.map(async (room) => {
            const current = await roomStub(env, room.name).summary()

            if (!current) {
                await lobby(env).remove(room.name)
                return null
            }

            if (current.visibility === 'private' && !includePrivate) return null
            if (includePrivate) return {name:current.name,title:current.title,subtitle:current.subtitle,master:current.master,visibility:current.visibility,status:current.status,players:current.players,round:current.round}

            const cover = await resolveRoomCover(env, current)

            return {
                name: current.name,
                title: current.title,
                subtitle: current.subtitle,
                master: current.master,
                edition: current.edition,
                group: current.group,
                visibility: current.visibility,
                type: current.type,
                ...(cover ? { cover } : {}),
                tags: [],
            }
        }),
    )

    return items.filter((item) => item !== null)
}

const canManagePosts = (session: AuthSession | null) =>
    session?.user.handle === TOURNAMENT_HOST_HANDLE

function postForm(category: PostCategory) {
    const label = POST_LABELS[category]

        return {
        name: category,
        type: category,
        title: label.create,
        icon: 'plus',
        requireConfirmation: false,
        options: [
            {
                name: 'Title',
                query: 'title',
                required: false,
                type: 'text',
                def: '',
                placeholder: label.titlePlaceholder,
                limit: 100,
                shortcuts: [],
            },
            {
                name: 'Description',
                query: 'description',
                required: false,
                type: 'textArea',
                def: '',
                placeholder: label.bodyPlaceholder,
                limit: 2000,
                shortcuts: [],
            },
            {
                name: 'Thumbnail',
                query: 'thumbnail',
                description: 'Optional image.',
                required: false,
                type: 'file',
                def: '',
                validation: {
                    type: 'postThumbnail',
                    maxSize: 5242880,
                    maxWidth: 2048,
                    maxHeight: 2048,
                },
            },
        ],
    }
}

async function createCategoryPost(env: WorkerEnv, session: AuthSession, category: PostCategory, values: URLSearchParams, fromItem: boolean): Promise<Response> {
    const title = (values.get('title') ?? '').trim()
    const description = (values.get('description') ?? '').trim()
    const thumbnailHash = (values.get('thumbnail') ?? '').trim().toLowerCase()
    if (!title || !description) return message(400, 'A title and content are required.')
    if (title.length > 100 || description.length > 2000) return message(400, 'Post title or description exceeds maximum length.')
    if (thumbnailHash && !/^[a-f0-9]{40}$/.test(thumbnailHash)) return message(400, 'Invalid thumbnail hash.')
    const name = randomId(12)
    const key = thumbnailHash ? randomId(24) : ''
    await lobby(env).createPost({ category, item: { name, version: 1, title, time: Date.now(), author: formatAuthorTag(session.user.name, session.user.handle), tags: [] }, description, uploadKey: key, thumbnailHash, likes: [], comments: [], pinned: false })
    return json({ key, hashes: thumbnailHash ? [thumbnailHash] : [], ...(fromItem ? { shouldUpdateItem: true } : { shouldUpdateInfo: true }), shouldNavigateToItem: name })
}

function makeEditPostForm(post: StoredPost) {
    return {
        name: 'Edit',
        type: 'editPost',
        title: 'Edit',
        icon: 'edit',
        requireConfirmation: false,
        options: [
            {
                name: 'Title',
                query: 'title',
                required: false,
                type: 'text',
                def: String(post.item?.title ?? ''),
                placeholder: 'Post title',
                limit: 100,
                shortcuts: [],
            },
            {
                name: 'Description',
                query: 'description',
                required: false,
                type: 'textArea',
                def: String(post.description ?? ''),
                placeholder: 'Post description',
                limit: 2000,
                shortcuts: [],
            },
            {
                name: 'Thumbnail',
                query: 'thumbnail',
                description: 'Optional replacement image.',
                required: false,
                type: 'file',
                def: '',
                validation: {
                    type: 'postThumbnail',
                    maxSize: 5242880,
                    maxWidth: 2048,
                    maxHeight: 2048,
                },
            },
        ],
    }
}

function makeLikePostForm(liked: boolean) {
    return {
        name: liked ? 'Unlike' : 'Like',
        type: 'likePost',
        title: liked ? 'Unlike' : 'Like',
        icon: 'heart',
        requireConfirmation: false,
        options: [],
    }
}

function makePinPostForm(pinned: boolean) {
    return {
        name: pinned ? 'Unpin' : 'Pin',
        type: 'pinPost',
        title: pinned ? 'Unpin' : 'Pin',
        icon: 'pin',
        requireConfirmation: false,
        options: [],
    }
}

const deletePostForm = {
    name: 'Delete',
    type: 'deletePost',
    title: 'Delete',
    icon: 'delete',
    requireConfirmation: true,
    options: [],
}

function postActionsFor(post: StoredPost, session: AuthSession | null) {
    const liked = Boolean(session && (post.likes ?? []).includes(session.user.handle))
    const pinned = Boolean(post.pinned)
    const actions: any[] = [
        makeLikePostForm(liked),
    ]
    if (canManagePosts(session)) {
        actions.push(makeEditPostForm(post), makePinPostForm(pinned), deletePostForm)
    }
    return actions
}

function formatPostComments(
    post: StoredPost,
    session: AuthSession | null,
    page = 0,
) {
    const comments: PostComment[] = post.comments ?? []
    const ordered = [...comments].reverse()
    const pageSize = 10
    const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize))
    const slice = ordered.slice(page * pageSize, page * pageSize + pageSize)

    return {
        pageCount,
        comments: slice.map((c) => ({
            name: c.id,
            author: formatAuthorTag(c.author, c.handle),
            time: c.time,
            content: c.text,
            message: c.text,
            actions: canDeleteComment(session, c.handle) ? [makeDeleteCommentForm()] : [],
        })),
    }
}

function playlistSlug(name: string): string {
    return name
        .replace(/[^A-Za-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
}

const samePlaylist = (a: string, b: string) =>
    a.toLowerCase() === b.toLowerCase()

type RemoteLevelItem = Record<string, any>
type RemoteLevelDetails = Record<string, any> & {
    item: RemoteLevelItem
}

async function remoteLevelDetails(
    chart: SheetChart,
): Promise<RemoteLevelDetails | null> {
    const base = chart.address.replace(/\/+$/, '')
    const endpoint = `${base}/sonolus/levels/${encodeURIComponent(chart.name)}`

    try {
        const response = await fetch(endpoint, {
            headers: {
                Accept: 'application/json',
                'Cache-Control': 'no-cache',
            },
            cache: 'no-store',
            signal: AbortSignal.timeout(12000),
        })

        if (!response.ok) return null

        const data: any = await response.json()
        const item = data.item ?? data

        if (
            !item ||
            typeof item.name !== 'string' ||
            typeof item.title === 'undefined' ||
            typeof item.engine === 'undefined' ||
            typeof item.data === 'undefined'
        ) {
            return null
        }

        return {
            ...data,
            item: {
                ...item,
                source: chart.address,
            },
        }
    } catch (error) {
        console.error('Could not fetch source level', chart.id, endpoint, error)
        return null
    }
}

const liveChartMetadataCache=new Map<string,{data:any;expiresAt:number}>()
type ChampionshipMetadataBudget={remaining:number;catalog?:()=>Promise<ReturnType<typeof ratingIndex>|undefined>;fresh?:boolean}
function championshipMetadataBudget(env:WorkerEnv,url:URL,fresh=false):ChampionshipMetadataBudget{let catalog:Promise<ReturnType<typeof ratingIndex>|undefined>|undefined;return {remaining:12,fresh,catalog:()=>catalog??=(env.SONOLUS_ASSETS_BUCKET?personalRatingLookup(env,url).then(x=>x.lookup).catch(()=>undefined):Promise.resolve(undefined))}}
async function resolveChampionshipChartMetadata(chart: any, budget:ChampionshipMetadataBudget={remaining:12}): Promise<any> {
    const rawUrl = String(chart?.url ?? '').trim()
    if (!rawUrl) return chart
    try {
        const parsed = new URL(rawUrl.replace(/^sonolus:\/\//i, 'https://'))
        const host = parsed.hostname.toLowerCase()
        const allowed = host === 'sonolus.sbuga.com' || host === 'untitledcharts.com' || host.endsWith('.untitledcharts.com')
        if (!allowed) return chart
        const match = parsed.pathname.match(/\/levels\/([^/]+)\/?$/)
        if (!match) return chart
        const levelName = decodeURIComponent(match[1]!)
        const endpoint = parsed.origin + '/sonolus/levels/' + encodeURIComponent(levelName)
        let data:any
        const cached=liveChartMetadataCache.get(endpoint)
        if(!budget.fresh&&cached&&cached.expiresAt>Date.now())data=cached.data
        else{
            if(budget.remaining<=0)return chart
            budget.remaining--
            const response=await fetch(endpoint,{headers:{Accept:'application/json','Cache-Control':'no-cache'},signal:AbortSignal.timeout(8000)})
            if(!response.ok)return chart
            data=await response.json()
            if(data?.item?.title||data?.title){if(liveChartMetadataCache.size>=128)liveChartMetadataCache.delete(liveChartMetadataCache.keys().next().value!);liveChartMetadataCache.set(endpoint,{data,expiresAt:Date.now()+120000})}
        }
        const item = data?.item ?? data
        if (!item || !item.title) return chart
        const readText = (value: any): string => {
            if (typeof value === 'string' || typeof value === 'number') return String(value).trim()
            if (Array.isArray(value)) return value.map(readText).filter(Boolean).join(', ')
            if (value && typeof value === 'object') {
                for (const key of ['en', 'name', 'title', 'handle', 'username', 'value']) {
                    const text = readText(value[key])
                    if (text) return text
                }
            }
            return ''
        }
        const itemTitle = readText(item.title)
        const savedTitle = String(chart.title ?? '').trim()
        const chartTitle = /^(?:https?:|sonolus:)/i.test(savedTitle) ? '' : savedTitle
        if (!itemTitle && !chartTitle) return chart
        const cover = item.cover?.url || item.thumbnail?.url || item.engine?.thumbnail?.url || ''
        const jacketUrl = typeof cover === 'string'
            ? (cover.startsWith('/') ? parsed.origin + cover : cover)
            : ''
        const tags = Array.isArray(item.tags) ? item.tags : []
        const difficultyTag = tags.map((tag: any) => readText(typeof tag === 'string' ? tag : tag?.title ?? tag?.name ?? tag?.value))
            .find((tag: string) => /^#?(easy|normal|hard|expert|master|append)$/i.test(tag.trim()))
        const difficulty = readText(item.difficulty) || String(difficultyTag ?? '').replace(/^#/, '')
        const author = readText(item.author ?? item.creator ?? item.uploader ?? item.user)
        const artists = readText(item.artists ?? item.artist)
        const description = readText(data?.description ?? item.description ?? '')
        const ratingCandidates = [
            item.rating,
            item.level?.rating,
            item.level?.value,
            item.level?.level,
            item.difficulty?.rating,
            item.difficulty?.value,
            item.difficulty?.level,
            item.level,
        ]
        const ratingValue = ratingCandidates.find((value: any) => {
            if (value === null || value === undefined || value === '') return false
            const numeric = Number(String(typeof value === 'object' ? value.value ?? value.level ?? value.rating : value).replace(/\+$/,''))
            return Number.isFinite(numeric) && numeric > 0
        })
        const parsedRating = ratingValue === undefined
            ? NaN
            : Number(String(typeof ratingValue === 'object' ? ratingValue.value ?? ratingValue.level ?? ratingValue.rating : ratingValue).replace(/\+$/,''))
        const descriptionRating = description.match(/(?:^|\n)\s*(?:#LEVEL\s*:\s*(?:#SEPARATOR_COLON\s*:\s*)?|Level\s*(?:•|:|：|=)\s*|Lvl\.?\s*)(\d+(?:\.\d+)?)(\s*\+)?/i)
        const rating = Number.isFinite(parsedRating) ? parsedRating : descriptionRating ? Number(descriptionRating[1]) : null
        const plusTag=tags.map((tag:any)=>readText(typeof tag==='string'?tag:tag?.title??tag?.name??tag?.value)).some((tag:string)=>/^#?(?:level\s*[:=]?\s*)?\d+\+$/i.test(tag))
        const plusValue=item.isPlus??item.level?.isPlus??item.difficulty?.isPlus
        let isPlus=plusValue!==undefined?/^(true|1|yes)$/i.test(String(plusValue)):Boolean(descriptionRating?.[2]||plusTag||String(typeof ratingValue==='object'?ratingValue?.value??ratingValue?.level??ratingValue?.rating:ratingValue).endsWith('+')||Number.isFinite(parsedRating)&&parsedRating%1===0.5)
        // Some Sonolus providers omit the plus flag even when our catalog
        // contains it. Use the canonical chart link and matching play level.
        if(plusValue===undefined&&!isPlus&&budget.catalog){
            const lookup=await budget.catalog()
            const match=lookup?.(rawUrl,difficulty||chart.difficulty||'')
            if(match&&Number(match.song[match.d+'PlayLevel'])===Math.floor(Number(rating)))isPlus=/^(true|1|yes)$/i.test(String(match.song[match.d+'IsPlus']))
        }
        const resolvedChart = {
            ...chart,
            isPlus,
            title: itemTitle || chartTitle,
            artists: artists || chart.artists || '',
            author: author || chart.author || '',
            difficulty: difficulty || chart.difficulty || '',
            rating: rating ?? chart.rating ?? null,
            description,
            noteCount: (() => { const raw = data?.description ?? item.description ?? ''; const description = readText(raw); const match = description.match(/(?:^|\n)\s*(?:#COMBO\s*:\s*#SEPARATOR_COLON\s*:\s*|#COMBO\s*:\s*|Combo\s*(?:•|:|：|=)\s*)([\d,]+)/i); const n = match ? Number(match[1].replace(/,/g,'')) : null; return n !== null && Number.isSafeInteger(n) && n > 0 ? n : Number.isSafeInteger(Number(chart.noteCount)) && Number(chart.noteCount) > 0 ? Number(chart.noteCount) : null; })(),
            jacketUrl: jacketUrl || chart.jacketUrl || '',
            fullAudioUrl: (() => { const audio = item.bgm?.url || item.track?.url || ''; return typeof audio === 'string' ? (audio.startsWith('/') ? parsed.origin + audio : audio) : ''; })(),
            previewUrl: (() => { const preview = item.preview?.url || item.track_pre?.url || item.trackPre?.url || chart.previewUrl || item.bgm?.url || ''; return typeof preview === 'string' ? (preview.startsWith('/') ? parsed.origin + preview : preview) : ''; })(),
        }
        if (Array.isArray(chart.alternateCharts) && chart.alternateCharts.length) {
            resolvedChart.alternateCharts = await Promise.all(chart.alternateCharts.map(async (alternate: any, index: number) => {
                if (!alternate?.url) return alternate
                const resolvedAlternate = await resolveChampionshipChartMetadata({
                    id: alternate.id || chart.id + '-alternate-' + index,
                    url: alternate.url,
                },budget)
                return {
                    ...alternate,
                    ...resolvedAlternate,
                    difficulty: resolvedAlternate.difficulty || alternate.difficulty || '',
                    rating: resolvedAlternate.rating ?? alternate.rating ?? null,
                    url: alternate.url,
                }
            }))
        } else if (Array.isArray(chart.alternateUrls) && chart.alternateUrls.length) {
            resolvedChart.alternateCharts = await Promise.all(chart.alternateUrls.filter((url: string) => Boolean(String(url).trim())).slice(0, 2).map((url: string, index: number) => resolveChampionshipChartMetadata({ id: chart.id + '-alternate-' + index, url },budget)))
        }
        return resolvedChart
    } catch (error) {
        console.warn('Could not resolve Championship chart metadata:', rawUrl, error)
        return chart
    }
}

// Refresh saved chart metadata without changing slot IDs, URLs or recorded results.
async function refreshEditionChartMetadata(edition: ReturnType<typeof normalizeChampionshipStore>['editions'][number],budget:{remaining:number}) {
    const refresh = async (charts: typeof edition.qualification.A) => {
        const result: typeof charts = []
        // Sequential resolution reuses the existing short-lived endpoint cache for duplicate charts.
        for (const chart of charts) result.push(chart.url ? await resolveChampionshipChartMetadata(chart,budget) : chart)
        return result
    }
    edition.spotlightSubmissions = await refresh(edition.spotlightSubmissions || [])
    edition.qualification.A = await refresh(edition.qualification.A)
    edition.qualification.B = await refresh(edition.qualification.B)
    edition.groupStage.A = await refresh(edition.groupStage.A)
    edition.groupStage.B = await refresh(edition.groupStage.B)
    for (const key of ['standard','upper','middle','lower'] as const) {
        edition.finalsCharts[key] = await refresh(edition.finalsCharts[key])
    }
}

async function remoteLevelItem(
    chart: SheetChart,
): Promise<RemoteLevelItem | null> {
    const details = await remoteLevelDetails(chart)
    return details?.item ?? null
}

async function loadLevelItems(charts: SheetChart[], concurrency = 12) {
    const results: ({ chart: SheetChart; item: RemoteLevelItem } | null)[] =
        new Array(charts.length).fill(null)
    let cursor = 0

    const worker = async () => {
        while (cursor < charts.length) {
            const idx = cursor++
            const chart = charts[idx]!
            const item = await remoteLevelItem(chart)
            results[idx] = item ? { chart, item } : null
        }
    }

    const workers = Array.from(
        { length: Math.min(concurrency, charts.length) },
        () => worker(),
    )
    await Promise.all(workers)

    return results.filter(
        (entry): entry is { chart: SheetChart; item: RemoteLevelItem } =>
            entry !== null,
    )
}

async function getCachedLevelItemsForCharts(
    env: WorkerEnv,
    charts: SheetChart[],
): Promise<RemoteLevelItem[] | null> {
    const cachedList = await getCachedJsonFromAssets<any>(env, [
        'server/level-list/index-v2.json',
    ])
    const rawItems: any[] = Array.isArray(cachedList)
        ? cachedList
        : Array.isArray(cachedList?.items)
            ? cachedList.items
            : []

    if (!rawItems.length) return null

    const byKey = new Map<string, RemoteLevelItem>()
    for (const raw of rawItems) {
        const item = raw?.item ?? raw
        if (!item || typeof item.name !== 'string') continue
        byKey.set(item.name, item)
        if (typeof item.id === 'string' && item.id) {
            byKey.set(item.id, item)
        }
    }

    const matched: RemoteLevelItem[] = []
    for (const chart of charts) {
        const hit = byKey.get(chart.name) ?? byKey.get(chart.id)
        if (!hit) return null
        matched.push(hit)
    }
    return matched
}

const UNCH_HOST = 'untitledcharts.com'

const isUnch = (chart: SheetChart) => {
    try {
        const host = new URL(chart.address).hostname
        return host === UNCH_HOST || host.endsWith(`.${UNCH_HOST}`)
    } catch {
        return false
    }
}

async function findChart(name: string, env: WorkerEnv): Promise<SheetChart | null> {
    const [customCharts, playlists] = await Promise.all([
        getCustomLevels(env),
        getPlaylists(env),
    ])

    return [
        ...customCharts,
        ...playlists.flatMap((playlist) => playlist.charts),
    ].find((entry) => entry.name === name || entry.id === name) ?? null
}

async function proxyToUnch(
    req: Request,
    url: URL,
    chart: SheetChart,
    rest: string,
): Promise<Response> {
    const target = `${chart.address.replace(/\/+$/, '')}/sonolus/levels/${encodeURIComponent(chart.name)}/${rest}${url.search}`

    const headers = new Headers()
    headers.set('Accept', req.headers.get('Accept') ?? 'application/json')

    const contentType = req.headers.get('Content-Type')
    if (contentType) headers.set('Content-Type', contentType)

    const upload = req.headers.get('Sonolus-Upload-Key')
    if (upload) headers.set('Sonolus-Upload-Key', upload)

    try {
        const response = await fetch(target, {
            method: req.method,
            headers,
            body: req.method === 'GET' || req.method === 'HEAD'
                ? undefined
                : await req.arrayBuffer(),
            signal: AbortSignal.timeout(15000),
        })

        const type = response.headers.get('Content-Type') ?? 'application/json'

        if (type.includes('json')) {
            const text = (await response.text()).replace(
                /"url":"\/(?!\/)/g,
                `"url":"${chart.address.replace(/\/+$/, '')}/`,
            )

            return new Response(text, {
                status: response.status,
                headers: {
                    'Content-Type': type,
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'no-store',
                },
            })
        }

        return new Response(response.body, {
            status: response.status,
            headers: {
                'Content-Type': type,
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store',
            },
        })
    } catch (error) {
        console.error('Could not proxy community request:', target, error)
        return message(502, 'Could not reach the level server.')
    }
}

const DISCORD_SESSION_SECONDS = 30 * 24 * 60 * 60
 type DiscordWebsiteSession = {kind:'discord-website';handle:string;discordId:string;provider?:'sonolus';exp:number}
const discordCookie = (req:Request,name:string) => (req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||''
const discordSetCookie = (name:string,value:string,age:number) => name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age
async function discordWebsiteSession(req:Request,env:WorkerEnv){
    const session=await verifyToken<DiscordWebsiteSession>(env.SESSION_SECRET,discordCookie(req,'xx_discord_session'))
    if(!session||session.kind!=='discord-website')return null
    const directory=await readUserDirectory(env)
    const user=directory.users.find(u=>u.handle===session.handle&&(session.provider==='sonolus' ? true : session.discordId ? u.discordId===session.discordId : false))
    return user||null
}
async function effectiveWebsiteUser(req:Request,env:WorkerEnv){
    const actor=await discordWebsiteSession(req,env)
    if(!actor||actor.handle!==TOURNAMENT_HOST_HANDLE)return actor
    const sub=await verifyToken<{kind:string;handle:string;actor:string;exp:number}>(env.SESSION_SECRET,discordCookie(req,'xx_admin_sub'))
    if(!sub||sub.kind!=='admin-sub'||sub.actor!==actor.handle)return actor
    return (await readUserDirectory(env)).users.find(u=>u.handle===sub.handle)||null
}
type PersonalAccount = {liveCard?:BroadcastCard;resultArtCharacter?:number;resultArtCard?:number;resultArtSelection?:GameArtSelection;resultArt?:number;resultArtCrop?:{x:number;y:number;size:number};customAvatar?:boolean;displayName?:string;discordAvatar?:string;settings?:Record<string,unknown>;favorites?:string[];songTiers?:Record<string,string>}
function profileAvatar(account:PersonalAccount,handle:string){
    return account.customAvatar?'/api/profile/'+handle+'/avatar':account.discordAvatar||broadcastCharacterIcon(account.liveCard)||null
}
async function readPersonalAccount(env:WorkerEnv,handle:string):Promise<PersonalAccount>{
    const object=await env.COMMUNITY_BUCKET?.get('personal/'+handle+'/profile.json')
    return object?await object.json<PersonalAccount>():{}
}
// Keep only completed catalog lookups. Catalog ETags invalidate cached constants immediately.
let personalRatingCache:{key:string;lookup:ReturnType<typeof ratingIndex>;customAvailable:boolean}|undefined
async function personalCatalogVersion(env:WorkerEnv){
    const bucket=env.SONOLUS_ASSETS_BUCKET!
    const versions=await Promise.all(['songs/official-v1.bin','songs/custom-v1.bin'].map(key=>bucket.head(key)))
    return versions.every(Boolean)?JSON.stringify([JUDGMENT_SCALE_VERSION,...versions.map(object=>object!.etag)]):''
}
async function personalCatalogs(env:WorkerEnv,url:URL):Promise<[Record<string,unknown>[],Record<string,unknown>[]]>{
    const bucket=env.SONOLUS_ASSETS_BUCKET!
    const catalogs=await Promise.all([false,true].map(async custom=>{
        const query=new URL('/api/songs',url.origin);query.searchParams.set('kind',custom?'custom':'official')
        if(!custom){const latest=await snapshot(bucket,0,false);if(latest)return latest.json<Record<string,unknown>[]>()}
        const released=await releasedScoreCharts(env,custom)
        const response=await songRoute(query,bucket,chart=>released.has(chart.slice(0,3).toUpperCase()),custom?await releasedSongs(env).catch(()=>undefined):undefined)
        if(!response.ok)throw Error('Score catalog temporarily unavailable ('+response.status+')')
        return response.json<Record<string,unknown>[]>()
    }))
    return [catalogs[0],catalogs[1]]
}

async function personalRatingLookup(env:WorkerEnv,url:URL,knownKey?:string){
    const key=knownKey??await personalCatalogVersion(env)
    if(key&&personalRatingCache?.key===key)return personalRatingCache
    const catalogs=await personalCatalogs(env,url)
    const value={key,lookup:ratingIndex(catalogs[0],catalogs[1]),customAvailable:catalogs[1].length>0}
    if(key)personalRatingCache=value
    return value
}

async function scorePage(env:WorkerEnv,url:URL,bucket:R2Bucket,prefix:string,publicView:boolean){
        // Scores may include large replay JSON. Keep page I/O and peak parse memory bounded.
        const page=await bucket.list({prefix,limit:12,cursor:url.searchParams.get('cursor')||undefined})
        const catalogKey=page.objects.length?await personalCatalogVersion(env):''
        // Cache compact, fully validated pages across isolates and deployments.
        // Stable cache slot per first score; fingerprint covers every score ETag and catalog version.
        const first=page.objects[0]
        const cacheKey=catalogKey&&first&&page.objects.every(entry=>entry.etag)
            ?first.key.replace('/scores/','/score-pages-v1/'):''
        const fingerprint=cacheKey?JSON.stringify(['replay-options-v2',catalogKey,page.objects.map(entry=>[entry.key,entry.etag])]):''
        if(cacheKey){
            try{
                const cached=await bucket.get(cacheKey)
                const record=await cached?.json<{fingerprint:string;valid:Record<string,unknown>[]}>()
                if(record?.fingerprint===fingerprint&&Array.isArray(record.valid))return {page,valid:record.valid}
            }catch{}
        }
        const scores:(Record<string,unknown>|null)[]=[]
        // Read compact sidecars concurrently, but parse large replay-bearing originals one at a time.
        const sidecars=await Promise.all(page.objects.map(async entry=>{
            if(!entry.etag)return null
            try{
                const cached=await bucket.get(entry.key.replace('/scores/','/score-metadata/'))
                const record=await cached?.json<{etag:string;score:Record<string,unknown>}>()
                return record?.etag===entry.etag&&record?.score&&(!record.score.hasUploadedReplay||record.score.replaySettingsVersion===1)&&typeof record.score==='object'?record.score:null
            }catch{return null}
        }))
        for(let i=0;i<page.objects.length;i++){
            const entry=page.objects[i],cached=sidecars[i]
            if(cached){scores.push(cached);continue}
            const obj=await bucket.get(entry.key)
            if(!obj)continue
            const score=await obj.json<Record<string,unknown>>()
            score.hasUploadedReplay=Boolean(score.uploadedReplay||score.hasUploadedReplay)
            if(score.uploadedReplay)Object.assign(score,replaySettings(score),{replaySettingsVersion:1})
            delete score.uploadedReplay
            if(obj.etag)await bucket.put(entry.key.replace('/scores/','/score-metadata/'),JSON.stringify({etag:obj.etag,score})).catch(()=>{})
            scores.push(score)
        }
        if(scores.some(Boolean)){
            try{
                const {lookup}=await personalRatingLookup(env,url,catalogKey)
                for(const score of scores){
                    if(!score)continue
                    const item=resolveCatalogScore(lookup,score),song=item?.song,d=item?.d
                    if(!item||!song||!d){score.invalidChart=true;continue}
                    score.chart=item.chart
                    score.title=song.displayTitle||item.chart
                    score.jacketUrl=song.jacketUrl||''
                    const rating=item.rating
                    if(!Number.isFinite(rating)||rating<=0||rating>60)continue
                    const result=calculatePP({rating,noteCount:Number(score.noteCount),perfect:Number(score.perfect),great:Number(score.great),good:Number(score.good),bad:Number(score.bad||0),miss:Number(score.miss),combo:Number(score.combo),difficulty:String(score.difficulty),speed:Number(score.speed??1)})
                    score.rating=rating;score.pp=result.pp;score.level=Number(song[d+'PlayLevel'])
                }
            }catch(error){console.warn('Personal ranked constant sync',error);throw error}
        }
        const valid=scores.filter((s):s is Record<string,unknown>=>Boolean(s&&!s.invalidChart&&Number(s.speed??1)===1))
        if(cacheKey)await bucket.put(cacheKey,JSON.stringify({fingerprint,valid})).catch(()=>{})
        return {page,valid}
}

async function scoreReplayResource(env:WorkerEnv,url:URL,score:Record<string,unknown>){
    if(score.uploadedReplay){
        if(['replayData','replayConfiguration'].includes(url.searchParams.get('replay')||''))return uploadedReplayRoute(url,score,{},'')
        const custom=String(score.chart).startsWith('custom:'),id=String(score.chart).replace(/^custom:/,''),d=Object.keys(importDifficulties).find(k=>importDifficulties[k]===score.difficulty)
        if(!d)return message(400,'Invalid chart difficulty.')
        const query=new URL('/api/songs',url.origin);query.searchParams.set('kind',custom?'custom':'official');query.searchParams.set('id',id);query.searchParams.set('row','2')
        const released=await releasedScoreCharts(env,custom)
        const response=await songRoute(query,env.SONOLUS_ASSETS_BUCKET,chart=>released.has(chart.slice(0,3).toUpperCase()),custom?await releasedSongs(env).catch(()=>undefined):undefined)
        if(!response.ok)return message(404,'Chart unavailable.')
        const song=await response.json<Record<string,string>>()
        if(String(song.id)!==id||Number(song[d+'TotalNoteCount'])!==Number(score.noteCount)||custom&&normalizedLink(song[d+'LevelLink'])!==normalizedLink(score.chartUrl))return message(404,'Chart has changed.')
        return uploadedReplayRoute(url,score,song,d)
    }
    return replayRoute(url,score.replayUrl)
}
function scorePlayback(env:WorkerEnv,origin:string){
    return (score:Record<string,unknown>,field:string)=>{
        const url=new URL('/api/user/scores',origin)
        url.searchParams.set('replay',field)
        return scoreReplayResource(env,url,score)
    }
}

async function publicProfile(env:WorkerEnv,url:URL,handle:string,scores:boolean){
    const bucket=env.COMMUNITY_BUCKET
    if(!bucket)return message(503,'Profile storage unavailable.')
    if(url.pathname.endsWith('/live-card')){
        const account=await readPersonalAccount(env,handle)
        const base='/api/profile/'+handle
        return Response.json({avatar:profileAvatar(account,handle),card:broadcastCardImage(account.liveCard),art:account.resultArt?base+'/result-art?v='+account.resultArt:null,...(account.resultArtCrop?{artCrop:account.resultArtCrop}:{})},{headers:{'Cache-Control':'private, max-age=900'}})
    }
    if(url.pathname.endsWith('/result-art')){
        const object=await bucket.get('personal/'+handle+'/result-art.png')
        return object?new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'image/png','Cache-Control':'private, max-age=300','X-Content-Type-Options':'nosniff'}}):message(404,'No result artwork.')
    }
    if(url.pathname.endsWith('/avatar')){
        const account=await readPersonalAccount(env,handle)
        const object=account.customAvatar?await bucket.get('personal/'+handle+'/avatar.png'):null
        return object?new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}):message(404,'No custom avatar.')
    }
    if(scores&&url.searchParams.get('replay')==='info'){
        const id=url.searchParams.get('id')||''
        if(!/^[a-f0-9-]{36}$/i.test(id))return message(400,'Invalid score ID.')
        const object=await bucket.get('personal/'+handle+'/scores/'+id+'.json')
        if(!object)return message(404,'Score not found.')
        const score=await object.json<Record<string,unknown>>()
        if(!score.replayUrl&&!score.uploadedReplay)return message(404,'Replay unavailable.')
        const account=await readPersonalAccount(env,handle)
        Object.assign(score,replaySettings(score))
        const fields=['mirror','noteSpeed','id','chart','title','difficulty','level','pp','rating','grade','noteCount','perfect','great','good','bad','miss','combo','playedAt','jacketUrl']
        return json({score:Object.fromEntries(fields.map(k=>[k,score[k]])),user:{handle,displayName:account.displayName||handle,avatar:profileAvatar(account,handle)}})
    }
    if(scores&&url.searchParams.has('replay')){
            const id=url.searchParams.get('id')||''
            if(!/^[a-f0-9-]{36}$/i.test(id))return message(400,'Invalid score ID.')
            const object=await bucket.get('personal/'+handle+'/scores/'+id+'.json')
            if(!object)return message(404,'Score not found.')
            const score=await object.json<Record<string,unknown>>()
            return scoreReplayResource(env,url,score)
    }
    if(scores){
        const {page,valid}=await scorePage(env,url,bucket,'personal/'+handle+'/scores/',true)
        const best=new Map<string,Record<string,unknown>>()
        for(const {chart,difficulty,title,pp,rating,level,noteCount,perfect,great,good,bad,miss,combo,id,playedAt,source,grade,mirror,noteSpeed,replayUrl,hasUploadedReplay} of valid){
            const key=JSON.stringify([chart,difficulty])
            if(Number(pp)>Number(best.get(key)?.pp??-1))best.set(key,{chart,difficulty,title,pp,rating,level,noteCount,perfect,great,good,bad,miss,combo,id,playedAt,source,grade,mirror,noteSpeed,replayUrl,hasUploadedReplay,publicHandle:handle})
        }
        return json({scores:[...best.values()],cursor:page.truncated?page.cursor:null})
    }
    const account=await readPersonalAccount(env,handle)
    const target=(await readUserDirectory(env)).users.find(u=>u.handle===handle)
    const ranked=target?.rankedMatch===false?null:await rankingStub(env).bestPerformances(handle).catch(()=>null)
    if(!target&&!ranked&&!account.displayName)return message(404,'Profile unavailable.')
    let favorites:string[]|null=null
    let songTiers:Record<string,string>|null=null
    if(account.settings?.shareSongRatings===true||account.settings?.publicFavorites===true){
        const sorter=await bucket.get('personal/'+handle+'/sorter.json')
        const stored=sorter?await sorter.json<{tierAssignments?:Record<string,string>}>():null
        favorites=(stored?recoverFavoriteRanks(stored):account.favorites||[]).map(k=>k.split(':').slice(0,2).join(':')).filter(k=>/^(official|custom):[^:]+$/.test(k))
        songTiers=Object.fromEntries(Object.entries(stored?.tierAssignments||account.songTiers||{}).filter(([key,tier])=>/^(official|custom):[^:]+$/.test(key)&&['SS','SSS'].includes(tier)))
    }
    return json({handle,displayName:account.displayName||target?.displayName||ranked?.name||handle,
        ranked:ranked?{rank:ranked.rank,index:ranked.index}:null,shareScores:true,favorites,songTiers,avatar:profileAvatar(account,handle)})
}

async function personalAccountRoute(req:Request,env:WorkerEnv,path:string,url:URL):Promise<Response|null>{
    if(path!=='/api/admin/user-result-art'&&path!=='/api/user/account'&&path!=='/api/user/avatar'&&path!=='/api/user/result-art'&&path!=='/api/user/scores'&&path!=='/api/user/sorter'&&path!=='/api/user/rating-comparison')return null
    const adminArt=path==='/api/admin/user-result-art'
    if(adminArt&&(!await isWebsiteAdmin(req,env)||req.headers.get('Origin')!==url.origin))return message(403,'Administrator only.')
    const user=adminArt?(await readUserDirectory(env)).users.find(u=>u.handle===url.searchParams.get('handle')):await effectiveWebsiteUser(req,env)
    if(!user)return message(adminArt?404:401,adminArt?'User unavailable.':'Not authenticated.')
    if(!env.COMMUNITY_BUCKET)return message(503,'Personal storage unavailable.')
    if(path==='/api/user/rating-comparison'){
        if(req.method!=='GET')return message(405,'Method not allowed.')
        const handle=url.searchParams.get('handle')
        const users=(await readUserDirectory(env)).users
        const sharing=(await readPersonalAccount(env,user.handle)).settings?.shareSongRatings===true
        if(url.searchParams.get('community')==='1'){
            const offset=Number(url.searchParams.get('offset')||0)
            if(!Number.isSafeInteger(offset)||offset<0)return message(400,'Invalid page.')
            return json(await communityRatingPage(env.COMMUNITY_BUCKET,users,offset))
        }
        if(!sharing&&user.handle!==TOURNAMENT_HOST_HANDLE){
            if(handle===null)return json({users:[],nextOffset:null})
            return message(403,'Share your song ratings to compare with other users.')
        }
        if(handle===null){
            const offset=Number(url.searchParams.get('offset')||0)
            if(!Number.isSafeInteger(offset)||offset<0)return message(400,'Invalid page.')
            return json(await listRatingComparisonUsers(env.COMMUNITY_BUCKET,user,users,offset))
        }
        if(!/^[0-9]{1,24}$/.test(handle)||handle===user.handle)return message(400,'Choose another user.')
        const target=users.find(u=>u.handle===handle)
        const comparison=target?await readRatingComparison(env.COMMUNITY_BUCKET,user,target):null
        if(!comparison)return message(404,'User or shared ratings unavailable.')
        return json(comparison)
    }
    if(path==='/api/user/sorter'){
        const bucket=env.COMMUNITY_BUCKET,key='personal/'+user.handle+'/sorter.json'
        if(req.method==='GET'){
            const object=await bucket.get(key)
            const state=object?await object.json<any>():null
            if(state?.tierVersion===1)state.ranked=recoverFavoriteRanks(state)
            return json(state)
        }
        if(req.method!=='PUT'||req.headers.get('Origin')!==url.origin)return message(403,'Invalid request.')
        if(Number(req.headers.get('Content-Length')||0)>2097152)return message(413,'Sorter data too large.')
        const raw=await req.text()
        if(raw.length>2097152)return message(413,'Sorter data too large.')
        let state:any
        try{state=JSON.parse(raw)}catch{return message(400,'Invalid sorter data.')}
        if(!state||!Array.isArray(state.ranked)||!Array.isArray(state.pending)||state.ranked.length+state.pending.length>20000||![...state.ranked,...state.pending].every(k=>typeof k==='string'&&k.length<=512))return message(400,'Invalid sorter data.')
        if(state.tierVersion===1){const tiers=state.tierAssignments;if(!tiers||typeof tiers!=='object'||Array.isArray(tiers)||Object.keys(tiers).length>20000||!Object.entries(tiers).every(([key,value])=>key.length<=512&&typeof value==='string'&&['SSS','SS','S','A','B','C','D','E'].includes(value))||!state.sessions||typeof state.sessions!=='object'||Array.isArray(state.sessions))return message(400,'Invalid song tiers.') }
        await bucket.put(key,JSON.stringify(state))
        return json({ok:true})
    }
    if(path==='/api/user/scores'){
        const bucket=env.COMMUNITY_BUCKET,prefix='personal/'+user.handle+'/scores/'
        if(req.method==='POST'&&url.searchParams.get('checkReplay')==='1'){
            if(req.headers.get('Origin')!==url.origin||url.searchParams.get('owner')!==String(user.handle))return message(403,'Invalid replay owner.')
            const id=url.searchParams.get('id')||''
            if(!/^[a-f0-9-]{36}$/i.test(id))return message(400,'Invalid score ID.')
            const key=prefix+id+'.json',original=await bucket.get(key)
            if(!original)return message(404,'Score not found.')
            const score=await original.json<Record<string,unknown>>()
            if(!score.uploadedReplay&&!score.replayUrl)return json({removed:false})
            if(!await removeMismatch(bucket,key,original.etag,score,scorePlayback(env,url.origin)))return json({removed:false})
            return json({removed:true,id})
        }
        const importSource=url.searchParams.get('import')
        if(importSource==='google-photos'&&req.method==='GET'){
            return json({clientId:env.GOOGLE_PHOTOS_CLIENT_ID||null,scope:'https://www.googleapis.com/auth/photospicker.mediaitems.readonly https://www.googleapis.com/auth/drive.file'})
        }
        if(importSource){
            const registered=user.rankedMatch&&Boolean(user.discordId)&&user.handle!==user.discordId
            if(importSource==='ranked'&&req.method==='GET'){
                return json({available:registered&&await rankingStub(env).hasPersonalImportScores(user.handle)})
            }
            if(req.method!=='POST'||req.headers.get('Origin')!==url.origin)return message(403,'Invalid import request.')
            if(!env.SONOLUS_ASSETS_BUCKET)return message(503,'Song catalog unavailable.')
            const getCatalog=async(custom:boolean,id?:string)=>{
                const query=new URL('/api/songs',url.origin);query.searchParams.set('kind',custom?'custom':'official')
                if(id){query.searchParams.set('row','2');query.searchParams.set('id',id)}
                if(!custom&&!id){
                    const latest=await snapshot(env.SONOLUS_ASSETS_BUCKET,0,false)
                    if(latest)return new Response(latest.body)
                }
                const released=await releasedScoreCharts(env,custom)
                return songRoute(query,env.SONOLUS_ASSETS_BUCKET,chart=>released.has(chart.slice(0,3).toUpperCase()),custom?await releasedSongs(env).catch(()=>undefined):undefined)
            }
            if(importSource==='photo'){
                const mime=(req.headers.get('Content-Type')||'').split(';')[0]
                if(!['image/jpeg','image/png','image/webp'].includes(mime)||!req.body)return message(400,'Unsupported screenshot.')
                if(Number(req.headers.get('Content-Length')||0)>8*1024*1024)return message(413,'Screenshot too large.')
                const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0
                try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8*1024*1024)return message(413,'Screenshot too large.');chunks.push(value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
                const bytes=new Uint8Array(size);let offset=0
                for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
                if(!size)return message(400,'Empty screenshot.')
                if(!env.GEMINI_API_KEY)return json({scores:[],matches:[],recognitionUnavailable:true})
                try{
                    const [official,custom]=await Promise.all([getCatalog(false),getCatalog(true)])
                    if(!official.ok||!custom.ok)return message(503,'Song catalog unavailable.')
                    const cacheKey=JSON.stringify([official.headers.get('etag'),custom.headers.get('etag')]);
                    const cacheable=!!official.headers.get('etag')&&!!custom.headers.get('etag');
                    let catalogue:PhotoChart[]=cacheable&&photoCatalogueCache?.key===cacheKey?photoCatalogueCache.rows:[];
                    if(!catalogue.length){
                    for(const [response,isCustom] of [[official,false],[custom,true]] as const){
                        const rows=await response.json<Record<string,unknown>[]>()
                        for(const song of rows){
                            const id=String(song.id||''),title=String(song.displayTitle||song.title||'')
                            if(!id||!title)continue
                            const aliases=Array.from(new Set(Object.entries(song).filter(([key,value])=>/^(?:title|name|songTitle|musicTitle|displayTitle)(?:_?(?:jp|ja|en|cn|zh|kr|ko|tw|romaji))?$/i.test(key)&&typeof value==='string'&&value.trim()).map(([,value])=>String(value).trim()).filter(value=>value!==title)))
                            for(const [mode,difficulty] of Object.entries(importDifficulties)){
                                const notes=Number(song[mode+'TotalNoteCount'])
                                if(!Number.isSafeInteger(notes)||notes<=0||!Number(song[mode+'PlayLevel']))continue
                                const songId=isCustom?'custom:'+id:id
                                catalogue.push({id:songId+':'+difficulty,songId,title,aliases,difficulty,notes})
                            }
                        }
                    }
                    if(cacheable&&catalogue.length)photoCatalogueCache={key:cacheKey,rows:catalogue};
                    }else{await Promise.all([official.body?.cancel(),custom.body?.cancel()]);}
                    const recognition=await recognizeCataloguePhoto(env.GEMINI_API_KEY,bytes,mime,catalogue)
                    return json(recognition)
                }catch(error){console.warn('Photo recognition failed',error instanceof Error?error.name:'unknown');return json({scores:[],matches:[],recognitionUnavailable:true})}
            }
            if(importSource==='scp'){
                try{
                    const unlimited=String(user.handle)==='163292'
                    const length=Number(req.headers.get('Content-Length')||0)
                    if(!unlimited&&length>32*1024*1024)return message(413,'SCP too large.')
                    if(!req.body)return message(400,'Missing SCP.')
                    let bytes:Uint8Array
                    if(unlimited)bytes=new Uint8Array(await req.arrayBuffer())
                    else{
                        const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0
                        try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>32*1024*1024)return message(413,'SCP too large.');chunks.push(value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
                        bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
                        chunks.length=0
                    }
                    const [official,custom]=await Promise.all([getCatalog(false),getCatalog(true)])
                    if(!official.ok||!custom.ok)return message(503,'Song catalog unavailable.')
                    const [a,b]=await Promise.all([official.json<Record<string,unknown>[]>(),custom.json<Record<string,unknown>[]>()])
                    if(url.searchParams.get('progress')!=='1')return json(await importScpScores(bytes,unlimited,a,b,bucket,user.handle))
                    const {readable,writable}=new TransformStream<Uint8Array,Uint8Array>(),writer=writable.getWriter(),encoder=new TextEncoder()
                    const send=(event:Record<string,unknown>)=>writer.write(encoder.encode(JSON.stringify(event)+'\n'))
                    void (async()=>{
                        try{
                            const result=await importScpScores(bytes,unlimited,a,b,bucket,user.handle,value=>send({type:'progress',...value}))
                            await send({type:'complete',...result})
                        }catch(error){console.warn('SCP import',error);await send({type:'error',retryable:!!(error as {retryable?:boolean})?.retryable,message:'SCP import failed: '+(error instanceof Error?error.message:'Unknown error')}).catch(()=>{})}
                        finally{await writer.close().catch(()=>{})}
                    })()
                    return new Response(readable,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store'}})
                }catch(error){console.warn('SCP import',error);return message(400,'SCP import failed: '+(error instanceof Error?error.message:'Unknown error'))}
            }
            if(importSource==='ranked'){
                if(!registered)return message(403,'Ranked Match registration required.')
                const offset=Number(url.searchParams.get('offset')||0)
                if(!Number.isSafeInteger(offset)||offset<0)return message(400,'Invalid import offset.')
                try{
                    const [rows,official,custom]=await Promise.all([rankingStub(env).personalImportRows(user.handle),getCatalog(false),getCatalog(true)])
                    if(!official.ok||!custom.ok)return message(503,'Song catalog unavailable.')
                    const scores=bestRankedImports(rows,await official.json<Record<string,unknown>[]>(),await custom.json<Record<string,unknown>[]>())
                    const batch=scores.slice(offset,offset+20),counts={added:0,updated:0,unchanged:0}
                    for(let i=0;i<batch.length;i+=5){const results=await Promise.all(batch.slice(i,i+5).map(score=>saveImportedScore(bucket,user.handle,score)));for(const result of results)counts[result]++}
                    const next=offset+batch.length
                    return json({...counts,total:scores.length,processed:next,nextOffset:next<scores.length?next:null})
                }catch(error){console.warn('Ranked score import',error);return message(503,'Ranked score import temporarily unavailable.')}
            }
            if(importSource==='sonolus'){
                const id=url.searchParams.get('chart')||'',d=url.searchParams.get('difficulty')||'',page=Number(url.searchParams.get('page')||0)
                if(!/^[\w.-]{1,128}$/.test(id)||!Object.hasOwn(importDifficulties,d)||!Number.isSafeInteger(page)||page<0||page>1000000)return message(400,'Invalid chart or leaderboard page.')
                try{
                    const response=await getCatalog(true,id)
                    if(!response.ok)return message(response.status,'Custom chart unavailable.')
                    const song=await response.json<Record<string,unknown>>()
                    if(String(song.id)!==id||!Number(song[d+'PlayLevel'])||!['true','false'].includes(String(song[d+'RankedEligible'])))return message(404,'Custom chart unavailable.')
                    const {lookup}=await personalRatingLookup(env,url)
                    if(!catalogScore(lookup('custom:'+id,importDifficulties[d]),{chart:'custom:'+id,chartUrl:song[d+'LevelLink'],noteCount:song[d+'TotalNoteCount']}))return message(404,'Custom chart unavailable.')
                    const result=await scanUnchScore(song,d,user.handle,page)
                    const saved=result.score?await saveImportedScore(bucket,user.handle,result.score):null
                    return json({done:result.done,nextPage:result.nextPage,unsupported:result.unsupported,saved})
                }catch(error){console.warn('Sonolus score import',id,d,error);return message(503,'Leaderboard or replay temporarily unavailable.')}
            }
            return message(400,'Unknown import source.')
        }
        if(req.method==='GET'&&url.searchParams.has('replay')){
            const id=url.searchParams.get('id')||''
            if(!/^[a-f0-9-]{36}$/i.test(id))return message(400,'Invalid score ID.')
            const object=await bucket.get(prefix+id+'.json')
            if(!object)return message(404,'Score not found.')
            const score=await object.json<Record<string,unknown>>()
            if(score.uploadedReplay){
                if(['replayData','replayConfiguration'].includes(url.searchParams.get('replay')||''))return uploadedReplayRoute(url,score,{},'')
                const custom=String(score.chart).startsWith('custom:'),id=String(score.chart).replace(/^custom:/,''),d=Object.keys(importDifficulties).find(k=>importDifficulties[k]===score.difficulty)
                if(!d)return message(400,'Invalid chart difficulty.')
                const query=new URL('/api/songs',url.origin);query.searchParams.set('kind',custom?'custom':'official');query.searchParams.set('id',id);query.searchParams.set('row','2')
                const released=await releasedScoreCharts(env,custom)
                const response=await songRoute(query,env.SONOLUS_ASSETS_BUCKET,chart=>released.has(chart.slice(0,3).toUpperCase()),custom?await releasedSongs(env).catch(()=>undefined):undefined)
                if(!response.ok)return message(404,'Chart unavailable.')
                const song=await response.json<Record<string,string>>()
                if(String(song.id)!==id||Number(song[d+'TotalNoteCount'])!==Number(score.noteCount)||custom&&normalizedLink(song[d+'LevelLink'])!==normalizedLink(score.chartUrl))return message(404,'Chart has changed.')
                return uploadedReplayRoute(url,score,song,d)
            }
            return replayRoute(url,score.replayUrl)
        }
        if(req.method==='DELETE'||req.method==='PATCH'){
            if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
            const id=url.searchParams.get('id')||''
            if(!/^[a-f0-9-]{36}$/i.test(id))return message(400,'Invalid score ID.')
            const key=prefix+id+'.json',object=await bucket.get(key)
            if(!object)return message(404,'Score not found.')
            const score=await object.json<Record<string,unknown>>()
            if(score.source!=='manual')return message(403,'Only manual scores can be changed.')
            if(req.method==='DELETE'){await bucket.delete(key);return json({ok:true})}
            const {lookup}=await personalRatingLookup(env,url)
            const resolved=resolveCatalogScore(lookup,score)
            if(!resolved)return message(404,'Chart unavailable.')
            score.chart=resolved.chart
            const raw=await req.text()
            if(raw.length>8192)return message(413,'Score too large.')
            let body:any
            try{body=JSON.parse(raw)}catch{return message(400,'Invalid score.')}
            if(!body||typeof body!=='object')return message(400,'Invalid score.')
            if(['combo','perfect','great','good','bad','miss'].some(k=>body[k]!==undefined)){
                const updated=personalScoreJudgements(score,body)
                if(!updated)return message(400,'Judgements must sum to the note count and combo cannot exceed the remaining notes.')
                Object.assign(score,updated)
            }
            if(body.replayUrl!==undefined){
                if(score.kind!=='custom'&&!String(score.chart||'').startsWith('custom:'))return message(400,'Replay URL is available for custom charts only.')
                if(!body.replayUrl)score.replayUrl=''
                else{if(!replayEndpoint(body.replayUrl))return message(400,'Enter an UntitledCharts replay URL.');score.replayUrl=new URL(String(body.replayUrl)).href}
            }
            if(typeof body.comment==='string')score.comment=body.comment.slice(0,1000)
            if(body.playedAt!==undefined){const date=Date.parse(body.playedAt);if(!Number.isFinite(date)||date>Date.now()+60000)return message(400,'Invalid date.');score.playedAt=date}
            await bucket.put(key,JSON.stringify(score))
            const retained=await retainPersonalBest(bucket,user.handle,score,key)
            return json(retained||score)
        }
        if(req.method==='POST'){
            if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
            const raw=await req.text()
            if(raw.length>8192)return message(413,'Score too large.')
            let b:any
            try{b=JSON.parse(raw)}catch{return message(400,'Invalid score.')}
            const chart=String(b.chart||'').trim(),difficulty=String(b.difficulty||'').toUpperCase(),combo=Number(b.combo),great=Number(b.great||0),good=Number(b.good||0),bad=Number(b.bad||0),miss=Number(b.miss||0)
            const modes:Record<string,string>={EASY:'ez',NORMAL:'nm',HARD:'hr',EXPERT:'ex',MASTER:'ms',APPEND:'ap'}
            const mode=modes[difficulty]
            const custom=b.kind==='custom'
            if(!mode||!(custom?/^[\w.-]{1,128}$/:/^(?:\d+|m\d{4,})$/).test(chart)||!env.SONOLUS_ASSETS_BUCKET)return message(400,'Select a chart.')
            let replayUrl=''
            if(custom&&b.replayUrl){if(!replayEndpoint(b.replayUrl))return message(400,'Enter an UntitledCharts replay URL.');replayUrl=new URL(String(b.replayUrl)).href}
            const catalogUrl=new URL('/api/songs',url.origin)
            catalogUrl.searchParams.set('kind',custom?'custom':'official')
            catalogUrl.searchParams.set('row','2')
            catalogUrl.searchParams.set('id',chart)
            const released=await releasedScoreCharts(env,custom)
            const response=await songRoute(catalogUrl,env.SONOLUS_ASSETS_BUCKET,id=>released.has(id.slice(0,3).toUpperCase()),custom?await releasedSongs(env).catch(()=>undefined):undefined)
            if(!response.ok)return message(404,'Chart unavailable.')
            const song=await response.json<Record<string,string>>()
            const rating=chartRating(song,mode),noteCount=Number(song[mode+'TotalNoteCount'])
            const canonical=custom?'custom:'+chart:chart
            const {lookup}=await personalRatingLookup(env,url)
            if(String(song.id)!==chart||!catalogScore(lookup(canonical,difficulty),{chart:canonical,noteCount,chartUrl:custom?song[mode+'LevelLink']:undefined}))return message(400,'Chart is outside the song catalog.')
            if(!song[mode+'PlayLevel'])return message(400,'Difficulty unavailable.')
            const playedAt=Date.parse(b.playedAt||new Date().toISOString())
            if(!chart||chart.length>512||!['EASY','NORMAL','HARD','EXPERT','MASTER','APPEND'].includes(difficulty)||!Number.isFinite(rating)||rating<=0||rating>60||![noteCount,combo,great,good,bad,miss].every(n=>Number.isSafeInteger(n)&&n>=0)||noteCount<1||noteCount>100000||combo>noteCount||great+good+bad+miss>noteCount||!Number.isFinite(playedAt)||playedAt>Date.now()+60000)return message(400,'Invalid score values.')
            const result=personalScoreJudgements({rating,noteCount,difficulty},{combo,great,good,bad,miss,perfect:b.perfect})
            if(!result)return message(400,'Judgements must sum to the note count and combo cannot exceed the remaining notes.')
            let photoUrl:string|undefined
            if(b.importMethod==='photo'&&b.photoUrl!==undefined&&b.photoUrl!==''){
                try{const link=new URL(String(b.photoUrl));if(link.protocol!=='https:'||!['photos.google.com','photos.app.goo.gl','drive.google.com'].includes(link.hostname)||link.username||link.password||link.href.length>2048)throw Error();photoUrl=link.href}catch{return message(400,'Invalid Google photo or Drive link.')}
            }
            const id=crypto.randomUUID(),score={id,chart:custom?'custom:'+chart:chart,kind:custom?'custom':'official',chartUrl:custom?normalizedLink(song[mode+'LevelLink']):undefined,replayUrl,title:song.displayTitle||chart,jacketUrl:song.jacketUrl||'',level:Number(song[mode+'PlayLevel']),difficulty,rating,noteCount,combo,great,good,bad,miss,perfect:result.perfect,pp:result.pp,playedAt,comment:String(b.comment||'').slice(0,1000),source:'manual',importMethod:b.importMethod==='photo'?'photo':'manual',photoUrl,gameplaySource:['Project SEKAI','Challenge Show','Co-op','Ranked Match','Sonolus','Sonolus Ranked Match'].includes(String(b.gameplaySource))?String(b.gameplaySource):undefined}
            await bucket.put(prefix+id+'.json',JSON.stringify(score))
            const retained=await retainPersonalBest(bucket,user.handle,score,prefix+id+'.json')
            return json(retained||score,201)
        }
        if(req.method!=='GET')return message(405,'Method not allowed.')
        if(url.searchParams.get('version')==='1'){
            const entries:string[]=[]
            let cursor:string|undefined
            do{
                const page=await bucket.list({prefix,limit:1000,cursor})
                for(const object of page.objects)entries.push(JSON.stringify([object.key,object.etag]))
                cursor=page.truncated?page.cursor:undefined
            }while(cursor)
            const catalogKey=await personalCatalogVersion(env)
            const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(['replay-options-v2',catalogKey,entries.sort()])))
            return json({version:catalogKey?Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join(''):null})
        }
        const {page,valid}=await scorePage(env,url,bucket,prefix,false)
        if(!['163292','283420'].includes(user.handle)){
            const retained:Record<string,unknown>[]=[]
            const groups=new Map<string,Record<string,unknown>>()
            for(const score of valid){
                const k=JSON.stringify([score.chart,score.difficulty]),old=groups.get(k)
                if(!old||Number(score.pp)>Number(old.pp)||Number(score.pp)===Number(old.pp)&&Number(score.playedAt)>Number(old.playedAt))groups.set(k,score)
            }
            // Reads must never delete a personal best using stale, persisted PP.
            retained.push(...groups.values())
            return json({scores:retained,cursor:page.truncated?page.cursor:null})
        }
        return json({scores:valid,cursor:page.truncated?page.cursor:null})
    }
    const account=await readPersonalAccount(env,user.handle)
    if(path==='/api/user/result-art'||adminArt){
        if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
        const key='personal/'+user.handle+'/result-art.png'
        if(req.method==='DELETE'){
            await env.COMMUNITY_BUCKET.delete(key)
            delete account.resultArt
            delete account.resultArtCrop
            delete account.resultArtCharacter
            delete account.resultArtCard
            delete account.resultArtSelection
            if(!adminArt)delete account.liveCard
        }else if(req.method==='PUT'&&(!adminArt||req.headers.get('Content-Type')?.startsWith('application/json'))){
            if(!req.headers.get('Content-Type')?.startsWith('application/json'))return message(403,'Choose a game card. Image uploads are disabled.')
            if(Number(req.headers.get('Content-Length')||0)>4096)return message(413,'Selection too large.')
            let data:any;try{const raw=await req.text();if(raw.length>4096)return message(413,'Selection too large.');data=JSON.parse(raw)}catch{return message(400,'Invalid card selection.')}
            const existing=data?.selection?.existing===true
            const selected=existing?null:approvedGameArt(data?.selection)
            const character=existing?account.resultArtCharacter:selected?.character
            if(existing&&!account.resultArt||!validCharacter(character))return message(400,'Choose a released game card for Display Art first.')
            const card=broadcastCard(data?.card,character)
            if(!card)return message(400,'Choose a Project SEKAI 2★ or Hololive 3★ card of the Display Art character.')
            if(!existing){
                if(!selected)return message(400,'Choose a released game card.')
                const image=await renderApprovedGameArt(selected,fullArtRect,1280,720)
                if(!image)return message(502,'Game artwork unavailable. Try another card.')
                await env.COMMUNITY_BUCKET.put(key,image,{httpMetadata:{contentType:'image/svg+xml'}})
                account.resultArtSelection={character:selected.character,id:selected.id,trained:selected.trained,rect:fullArtRect}
                account.resultArtCharacter=selected.character
                if(typeof selected.id==='number')account.resultArtCard=selected.id;else delete account.resultArtCard
                account.resultArt=Date.now()
            }
            delete account.resultArtCrop
            account.liveCard=card
        }else if(req.method==='PUT'){
            const limit=4500000
            if(!req.body||Number(req.headers.get('Content-Length')||0)>limit)return message(413,'Artwork too large.')
            let crop:{x:number;y:number;size:number}|undefined
            const cropHeader=req.headers.get('X-Result-Art-Crop')
            if(cropHeader){
                try{crop=JSON.parse(cropHeader)}catch{return message(400,'Invalid standing crop.')}
                if(!crop||![crop.x,crop.y,crop.size].every(Number.isFinite)||crop.size<.1||crop.size>1||crop.x<0||crop.y<0||crop.x+crop.size*9/16>1.000001||crop.y+crop.size>1.000001)return message(400,'Invalid standing crop.')
                crop={x:crop.x,y:crop.y,size:crop.size}
            }
            const characterHeader=req.headers.get('X-Result-Art-Character'),cardHeader=req.headers.get('X-Result-Art-Card')
            const character=characterHeader===null?undefined:Number(characterHeader),cardId=cardHeader===null?undefined:Number(cardHeader)
            if(character!==undefined&&!validCharacter(character)||cardId!==undefined&&(character===undefined||!catalogueCard(character,cardId)))return message(400,'Invalid artwork character or card.')
            const reader=req.body.getReader(),bytes=new Uint8Array(limit)
            let size=0
            try{
                while(true){
                    const {value,done}=await reader.read()
                    if(done)break
                    if(size+value.length>limit)return message(413,'Artwork too large.')
                    bytes.set(value,size);size+=value.length
                }
            }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
            const view=new DataView(bytes.buffer)
            if(size<33||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||view.getUint32(12)!==0x49484452||!((view.getUint32(16)===960&&view.getUint32(20)===540)||(view.getUint32(16)===1280&&view.getUint32(20)===720)))return message(400,'Expected a 16:9 PNG (1280 × 720 or 960 × 540).')
            await env.COMMUNITY_BUCKET.put(key,bytes.subarray(0,size),{httpMetadata:{contentType:'image/png'}})
            account.resultArt=Date.now()
            delete account.resultArtSelection
            if(character!==undefined)account.resultArtCharacter=character;else delete account.resultArtCharacter
            if(cardId!==undefined)account.resultArtCard=cardId;else delete account.resultArtCard
            if(crop)account.resultArtCrop=crop;else delete account.resultArtCrop
        }else return message(405,'Method not allowed.')
        await env.COMMUNITY_BUCKET.put('personal/'+user.handle+'/profile.json',JSON.stringify(account))
        return json({resultArt:account.resultArt||null,resultArtCrop:account.resultArtCrop||null,resultArtCharacter:account.resultArtCharacter||null,resultArtCard:account.resultArtCard||null,resultArtSelection:account.resultArtSelection||null,liveCard:account.liveCard||null})
    }
    if(path==='/api/user/avatar'){
        const key='personal/'+user.handle+'/avatar.png'
        if(req.method==='GET'){
            const object=await env.COMMUNITY_BUCKET.get(key)
            return object?new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}):message(404,'No custom avatar.')
        }
        if(req.method==='DELETE'){
            if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
            account.customAvatar=false
            await env.COMMUNITY_BUCKET.put('personal/'+user.handle+'/profile.json',JSON.stringify(account))
            await env.COMMUNITY_BUCKET.delete(key)
            return json({ok:true})
        }
        if(req.method!=='PUT'||req.headers.get('Origin')!==url.origin)return message(403,'Invalid request.')
        if(!req.headers.get('Content-Type')?.startsWith('application/json'))return message(403,'Choose a game card. Image uploads are disabled.')
        if(Number(req.headers.get('Content-Length')||0)>4096)return message(413,'Selection too large.')
        let data:any;try{const raw=await req.text();if(raw.length>4096)return message(413,'Selection too large.');data=JSON.parse(raw)}catch{return message(400,'Invalid card selection.')}
        if(!approvedGameArt(data))return message(400,'Choose a released game card.')
        const image=await renderApprovedGameArt(data,fullArtRect,256,256)
        if(!image)return message(502,'Game artwork unavailable. Try another card.')
        await env.COMMUNITY_BUCKET.put(key,image,{httpMetadata:{contentType:'image/svg+xml'}})
        account.customAvatar=true
        await env.COMMUNITY_BUCKET.put('personal/'+user.handle+'/profile.json',JSON.stringify(account))
        return json({ok:true})
    }
    if(req.method==='GET'){
        const sorter=await env.COMMUNITY_BUCKET.get('personal/'+user.handle+'/sorter.json')
        if(sorter){const state=await sorter.json<{ranked?:string[];tierAssignments?:Record<string,string>}>();if(Array.isArray(state.ranked))account.favorites=recoverFavoriteRanks(state);if(state.tierAssignments&&typeof state.tierAssignments==='object'&&!Array.isArray(state.tierAssignments))account.songTiers=state.tierAssignments}
        return json({...account,avatar:profileAvatar(account,user.handle),handle:user.handle,displayName:account.displayName||user.displayName,rankedMatch:user.rankedMatch,discordLinked:Boolean(user.discordId)})
    }
    if(req.method!=='PATCH')return message(405,'Method not allowed.')
    if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
    if(Number(req.headers.get('Content-Length')||0)>65536)return message(413,'Account data too large.')
    const raw=await req.text()
    if(raw.length>65536)return message(413,'Account data too large.')
    let body:any
    try{body=JSON.parse(raw)}catch{return message(400,'Invalid account data.')}
    if(!body||typeof body!=='object'||Array.isArray(body))return message(400,'Invalid account data.')
    if(typeof body.displayName==='string'){
        const name=body.displayName.trim().slice(0,48)
        if(!name)return message(400,'Display name required.')
        account.displayName=name
    }
    if(body.settings&&typeof body.settings==='object'&&!Array.isArray(body.settings))account.settings={...account.settings,...body.settings}
    if(Array.isArray(body.favorites)){
        account.favorites=[...new Set<string>(body.favorites.filter((x:unknown)=>typeof x==='string'&&x.length<=512))].slice(0,20000)
        const key='personal/'+user.handle+'/sorter.json',object=await env.COMMUNITY_BUCKET.get(key)
        if(object){const state=await object.json<Record<string,unknown>>();state.ranked=account.favorites;state.current=null;state.lo=0;state.hi=0;delete state.undo;await env.COMMUNITY_BUCKET.put(key,JSON.stringify(state))}
    }
    await env.COMMUNITY_BUCKET.put('personal/'+user.handle+'/profile.json',JSON.stringify(account),{httpMetadata:{contentType:'application/json'}})
    return json({...account,avatar:profileAvatar(account,user.handle),handle:user.handle,displayName:account.displayName||user.displayName,rankedMatch:user.rankedMatch,discordLinked:Boolean(user.discordId)})
}
async function discordAuthRoute(req:Request,env:WorkerEnv,path:string,url:URL):Promise<Response|null>{
    const redirect=(location:string,cookies:string[]=[])=>{
        const headers=new Headers({Location:location,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'})
        for(const cookie of cookies)headers.append('Set-Cookie',cookie)
        return new Response(null,{status:303,headers})
    }
    const callback='https://xx.axxia163292.workers.dev/auth/discord/callback'
    if(path==='/api/auth/sonolus/start'&&req.method==='POST'){
        if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
        const nonce=crypto.randomUUID()+crypto.randomUUID(),exp=Date.now()+300000
        const ticket=await signToken(env.SESSION_SECRET,{kind:'sonolus-login',nonce,exp})
        return new Response(JSON.stringify({link:'sonolus://external-login/'+url.host+'/auth/sonolus/confirm?ticket='+encodeURIComponent(ticket)}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':discordSetCookie('xx_sonolus_pending',ticket,300)}})
    }
    if(path==='/auth/sonolus/confirm'&&req.method==='POST'){
        const ticket=await verifyToken<{kind:string;nonce:string;exp:number}>(env.SESSION_SECRET,url.searchParams.get('ticket')||'')
        if(!ticket||ticket.kind!=='sonolus-login'||!env.COMMUNITY_BUCKET)return message(401,'Login expired.')
        const raw=new Uint8Array(await req.arrayBuffer()),sig=req.headers.get('Sonolus-Signature')
        if(!sig||!await verifySonolusSignature(raw,sig))return message(401,'Invalid signature.')
        let body:any;try{body=JSON.parse(new TextDecoder().decode(raw))}catch{return message(401,'Invalid request.')}
        if(body.type!=='authenticateExternal'||body.url!==url.href||typeof body.time!=='number'||!Number.isFinite(body.time)||Math.abs(Date.now()-body.time)>60000||typeof body.userProfile?.handle!=='string')return message(401,'Invalid authentication.')
        const user=await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('user-directory')).directoryRegister('sonolus',body.userProfile.handle,typeof body.userProfile.name==='string'?body.userProfile.name:'').catch(()=>null)
        if(!user)return message(409,'Could not register this Sonolus identity.')
        await env.COMMUNITY_BUCKET.put('auth/sonolus/'+ticket.nonce,JSON.stringify({handle:user.handle,exp:ticket.exp}),{onlyIf:{etagDoesNotMatch:'*'}})
        return json({message:'Signed in. Return to XX! to continue.'})
    }
    if(path==='/api/auth/sonolus/poll'&&req.method==='POST'){
        if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
        const ticket=await verifyToken<{kind:string;nonce:string;exp:number}>(env.SESSION_SECRET,discordCookie(req,'xx_sonolus_pending'))
        if(!ticket||ticket.kind!=='sonolus-login'||!env.COMMUNITY_BUCKET)return message(401,'Login expired.')
        const key='auth/sonolus/'+ticket.nonce,obj=await env.COMMUNITY_BUCKET.get(key)
        if(!obj)return json({ok:false})
        const result=await obj.json<{handle:string;exp:number}>()
        if(result.exp<Date.now()||!(await readUserDirectory(env)).users.some(u=>u.handle===result.handle))return message(401,'Login expired or unregistered.')
        await env.COMMUNITY_BUCKET.delete(key)
        const token=await signToken(env.SESSION_SECRET,{kind:'discord-website',provider:'sonolus',handle:result.handle,discordId:'',exp:Date.now()+DISCORD_SESSION_SECONDS*1000} satisfies DiscordWebsiteSession)
        const headers=new Headers({'Content-Type':'application/json','Cache-Control':'no-store'})
        headers.append('Set-Cookie',discordSetCookie('xx_sonolus_pending','',0))
        headers.append('Set-Cookie',discordSetCookie('xx_discord_session',token,DISCORD_SESSION_SECONDS))
        return new Response(JSON.stringify({ok:true}),{headers})
    }
    if(path==='/auth/discord/login'&&req.method==='GET'){
        if(!env.DISCORD_CLIENT_ID||!env.DISCORD_CLIENT_SECRET)return message(503,'Discord authentication unavailable: missing Worker configuration.')
        const state=crypto.randomUUID()+crypto.randomUUID()
        const signed=await signToken(env.SESSION_SECRET,{kind:'discord-state',state,exp:Date.now()+600000})
        const params=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,response_type:'code',redirect_uri:callback,scope:'identify',state})
        return redirect('https://discord.com/oauth2/authorize?'+params,[discordSetCookie('xx_discord_state',signed,600)])
    }
    if(path==='/auth/discord/callback'&&req.method==='GET'){
        const clear=discordSetCookie('xx_discord_state','',0)
        const fail=(reason:string)=>redirect('/?auth='+reason,[clear,discordSetCookie('xx_discord_session','',0)])
        const state=await verifyToken<{kind:string;state:string;exp:number}>(env.SESSION_SECRET,discordCookie(req,'xx_discord_state'))
        const code=url.searchParams.get('code')
        if(!state||state.kind!=='discord-state'||state.state!==url.searchParams.get('state')||!code)return fail('failed')
        if(!env.DISCORD_CLIENT_ID||!env.DISCORD_CLIENT_SECRET)return fail('failed')
        const exchange=await fetch('https://discord.com/api/v10/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,client_secret:env.DISCORD_CLIENT_SECRET,grant_type:'authorization_code',code,redirect_uri:callback})})
        if(!exchange.ok)return fail('failed')
        const tokens=await exchange.json() as {access_token?:string}
        if(!tokens.access_token)return fail('failed')
        const identity=await fetch('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+tokens.access_token}})
        if(!identity.ok)return fail('failed')
        const profile=await identity.json() as {id?:string;avatar?:string;username?:string}
        if(!profile.id)return fail('failed')
        const existing=(await readUserDirectory(env)).users.find(u=>u.discordId===profile.id)
        if(!existing){
            const pending=await signToken(env.SESSION_SECRET,{kind:'discord-registration',id:profile.id,name:profile.username||'',exp:Date.now()+600000})
            return redirect('/auth/discord/register',[clear,discordSetCookie('xx_discord_registration',pending,600)])
        }
        const user=existing
        if(env.COMMUNITY_BUCKET&&profile.avatar&&/^[a-zA-Z0-9_]+$/.test(profile.avatar)){
            const account=await readPersonalAccount(env,user.handle)
            account.discordAvatar='https://cdn.discordapp.com/avatars/'+profile.id+'/'+profile.avatar+'.png?size=256'
            await env.COMMUNITY_BUCKET.put('personal/'+user.handle+'/profile.json',JSON.stringify(account))
        }
        const token=await signToken(env.SESSION_SECRET,{kind:'discord-website',handle:user.handle,discordId:user.discordId,exp:Date.now()+DISCORD_SESSION_SECONDS*1000} satisfies DiscordWebsiteSession)
        return redirect('/?auth=success',[clear,discordSetCookie('xx_discord_session',token,DISCORD_SESSION_SECONDS)])
    }
    if(path==='/auth/discord/register'&&['GET','POST'].includes(req.method)){
        const pending=await verifyToken<{kind:string;id:string;name:string;exp:number}>(env.SESSION_SECRET,discordCookie(req,'xx_discord_registration'))
        if(!pending||pending.kind!=='discord-registration')return redirect('/?auth=failed',[])
        if(req.method==='GET')return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>XX! Registration</title><style>body{font:16px system-ui;max-width:420px;margin:12vh auto;padding:24px}input,button{font:inherit;padding:12px;margin:8px 0;border-radius:8px}input{width:90%}</style><h1>Sonolus handle</h1><p>Enter your Sonolus handle to participate in Ranked Match and tournaments. You can skip if you do not have one.</p><form method="post"><input name="handle" inputmode="numeric" pattern="[0-9]{1,24}" placeholder="Sonolus handle"><button type="submit">Continue</button> <button type="submit" name="skip" value="1" formnovalidate>Skip</button></form>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
        if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
        const form=await req.formData()
        const handle=form.get('skip')?'':String(form.get('handle')||'').trim()
        if(handle&&(!/^[0-9]{1,24}$/.test(handle)||handle===pending.id))return message(400,'Invalid Sonolus handle.')
        const user=await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('user-directory')).directoryRegister('discord',pending.id,pending.name,handle).catch(()=>null)
        if(!user)return message(409,'Handle unavailable. Go back and try again.')
        if(env.COMMUNITY_BUCKET){
            const account=await readPersonalAccount(env,user.handle)
            if(account.settings?.shareSongRatings===undefined){
                account.settings={...account.settings,shareSongRatings:true}
                await env.COMMUNITY_BUCKET.put('personal/'+user.handle+'/profile.json',JSON.stringify(account))
            }
        }
        const token=await signToken(env.SESSION_SECRET,{kind:'discord-website',handle:user.handle,discordId:user.discordId,exp:Date.now()+DISCORD_SESSION_SECONDS*1000} satisfies DiscordWebsiteSession)
        return redirect('/?auth=success',[discordSetCookie('xx_discord_registration','',0),discordSetCookie('xx_discord_session',token,DISCORD_SESSION_SECONDS)])
    }
    if(path==='/api/auth/sub'&&req.method==='POST'){
        if(!await websiteAdminSession(req,env))return message(403,'Admin required.')
        const body=await req.json().catch(()=>null) as {handle?:string}|null
        const handle=body?.handle||''
        if(handle&&!(await readUserDirectory(env)).users.some(u=>u.handle===handle))return message(404,'User not found.')
        const token=handle?await signToken(env.SESSION_SECRET,{kind:'admin-sub',actor:TOURNAMENT_HOST_HANDLE,handle,exp:Date.now()+3600000}):''
        return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':discordSetCookie('xx_admin_sub',token,handle?3600:0)}})
    }
    if(path==='/api/auth/session'&&req.method==='GET'){
        const user=await discordWebsiteSession(req,env)
        if(!user)return message(401,'Not authenticated.')
        const effective=await effectiveWebsiteUser(req,env)
        if(!effective)return message(401,'Impersonated account unavailable.')
        return json({handle:effective.handle,name:effective.displayName,admin:effective.handle===TOURNAMENT_HOST_HANDLE,sub:effective.handle!==user.handle})
    }
    if(path==='/api/auth/logout'&&req.method==='POST'){
        if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
        const headers=new Headers({'Content-Type':'application/json','Cache-Control':'no-store'});headers.append('Set-Cookie',discordSetCookie('xx_discord_session','',0));headers.append('Set-Cookie',discordSetCookie('xx_admin_sub','',0));return new Response(JSON.stringify({ok:true}),{headers})
    }
    return null
}

async function handleRequest(req: Request, env: WorkerEnv): Promise<Response> {
        const url = new URL(req.url)
        const path = url.pathname.replace(/\/+$/, '') || '/'
        if(req.method==='GET'&&(path==='/integrations/untitledcharts'||path==='/api/admin/custom-editor/callback'&&!url.searchParams.has('state')&&!url.searchParams.has('code')&&!url.searchParams.has('error'))){
            return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>XX! • Untitled Charts integration</title><style>:root{color-scheme:light dark}body{font:16px system-ui;margin:0;padding:24px;min-height:90vh;display:grid;place-items:center}main{max-width:540px;padding:24px;border:1px solid #8886;border-radius:20px}h1{font-size:30px}a{color:inherit}</style><main><h1>XX! × Untitled Charts</h1><p>XX! Championship uses Untitled Charts OAuth to let authorized administrators manage their own custom charts: edit chart metadata, upload assets and create new charts. The integration stores connected credentials server-side and never exposes them in the browser.</p><p>This is the OAuth redirect endpoint. A valid authorization is returned here after you connect from the admin chart editor. Visiting it directly does not grant access.</p><p><a href="/#songs/custom">Open XX! Championship</a></p></main></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
        }
        if(path.startsWith('/api/admin/custom-editor/')){
            if(!await websiteAdminSession(req,env))return message(403,'Administrator only.')
            const operation=path.slice('/api/admin/custom-editor/'.length)
            if(!['status','connect','callback','list','row','group','save','jobs','new-id','draft','stage','submit-job','cancel-job','retry-sheet'].includes(operation))return message(404,'Unknown editor operation.')
            if(!env.CUSTOM_EDITOR)return message(503,'Custom editor binding missing.')
            const response=await env.CUSTOM_EDITOR.get(env.CUSTOM_EDITOR.idFromName('admin-custom-editor')).fetch(req)
            if(response.ok&&operation==='save')spotlightRows.delete(env)
            return response
        }
        if(path==='/api/admin/r2-tree'&&req.method==='GET'){
            if(!await websiteAdminSession(req,env))return message(403,'Administrator only.')
            const name=url.searchParams.get('bucket'),prefix=url.searchParams.get('prefix')||'',cursor=url.searchParams.get('cursor')||undefined
            const bucket=name==='community'?env.COMMUNITY_BUCKET:name==='sonolus-assets'?env.SONOLUS_ASSETS_BUCKET:null
            if(!bucket)return message(400,'Unknown bucket.')
            if(prefix.length>1024)return message(400,'Invalid prefix.')
            const page=await bucket.list({prefix,delimiter:'/',limit:200,cursor})
            return json({folders:page.delimitedPrefixes,files:page.objects.map(o=>({key:o.key,size:o.size})),cursor:page.truncated?page.cursor:null})
        }
        if(path==='/api/admin/cloudflare-usage'&&req.method==='GET'){
            if(!await websiteAdminSession(req,env))return message(403,'Administrator only.')
            if(!env.MONITOR_ACCESS_KEY)return message(503,'Monitor access key is not configured.')
            const mode=url.searchParams.get('mode')||'daily'
            if(['r2','durable','logs','r2-storage','durable-storage'].includes(mode)){
                if(!env.CLOUDFLARE_MONITOR)return message(503,'Monitor binding missing.')
                try{
                    const response=await env.CLOUDFLARE_MONITOR.fetch('https://monitor.internal/api/service/'+mode,{headers:{Authorization:'Bearer '+env.MONITOR_ACCESS_KEY}})
                    return json(await response.json(),response.status)
                }catch{return message(502,'Service analytics unavailable.')}
            }
            if(mode==='all'){
                if(!env.CLOUDFLARE_MONITOR)return message(503,'CLOUDFLARE_MONITOR service binding missing.')
                const monitor=env.CLOUDFLARE_MONITOR
                const modes=['daily','endpoints','countries','methods','users']
                const results=await Promise.all(modes.map(async name=>{
                    try{
                        const endpoint=name==='daily'?'/api/daily-usage':'/api/breakdown/'+name
                        const response=await monitor.fetch('https://monitor.internal'+endpoint,{headers:{Authorization:'Bearer '+env.MONITOR_ACCESS_KEY}})
                        const payload=await response.json() as {message?:string;error?:string}|null
                        return response.ok?payload:{error:payload?.message||payload?.error||'Monitor HTTP '+response.status}
                    }catch{return {error:'Monitor unavailable'}}
                }))
                return json(Object.fromEntries(modes.map((name,i)=>[name,results[i]])))
            }
            if(!['daily','endpoints','countries','methods','users'].includes(mode))return message(400,'Invalid breakdown.')
            const endpoint=mode==='daily'?'/api/daily-usage':'/api/breakdown/'+mode
            try{
                if(!env.CLOUDFLARE_MONITOR)return message(503,'CLOUDFLARE_MONITOR service binding missing.')
                const response=await env.CLOUDFLARE_MONITOR.fetch('https://monitor.internal'+endpoint,{headers:{Authorization:'Bearer '+env.MONITOR_ACCESS_KEY}})
                const payload=await response.json().catch(()=>null)
                if(!payload)return message(502,'Monitor returned invalid JSON (HTTP '+response.status+').')
                return json(payload,response.status)
            }catch(error){console.error('Cloudflare monitor binding failed',error);return message(502,'Cloudflare monitor service binding request failed.')}
        }
        if(path==='/api/studio/youtube'){
            const actor=await effectiveWebsiteUser(req,env)
            if(actor?.handle!=='163292')return message(403,'YouTube import is restricted to 163292.')
            if(req.method==='GET')return json({enabled:Boolean(env.SAMPLECUT_KEY?.trim())})
            if(req.method!=='POST')return message(405,'Method not allowed.')
            if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
            if(!env.SAMPLECUT_KEY)return message(503,'Samplecut key is not configured.')
            if(!req.headers.get('Content-Type')?.startsWith('application/json'))return message(415,'JSON required.')
            const input=await req.text()
            if(input.length>4096)return message(413,'Request too large.')
            let video:URL
            try{const body=JSON.parse(input);if(typeof body.url!=='string'||body.url.length>2048)throw Error();video=new URL(body.url)}catch{return message(400,'Invalid YouTube URL.')}
            if(video.protocol!=='https:'||video.username||video.password||video.port||!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(video.hostname))return message(400,'YouTube URL required.')
            const id=video.hostname==='youtu.be'?video.pathname.split('/')[1]:video.pathname==='/watch'?video.searchParams.get('v'):/^\/(shorts|live|embed)\//.test(video.pathname)?video.pathname.split('/')[2]:null
            if(!id||! /^[A-Za-z0-9_-]{11}$/.test(id))return message(400,'Invalid YouTube video ID.')
            try{
                const upstream=await fetch('https://api.samplecut.app/v1/downloads',{method:'POST',redirect:'manual',headers:{Authorization:'Bearer '+env.SAMPLECUT_KEY.trim(),'Content-Type':'application/json','X-Client-Name':'XX Studio'},body:JSON.stringify({url:'https://www.youtube.com/watch?v='+id,format:'mp3',response:'file'}),signal:AbortSignal.timeout(210000)})
                if(upstream.status>=300&&upstream.status<400)return message(502,'Samplecut returned an unexpected redirect.');
                if(!upstream.ok){const data=await upstream.json().catch(()=>null) as {error?:{message?:string;code?:string;retryable?:boolean}}|null;return json({message:data?.error?.message||'Audio extraction failed.',code:data?.error?.code,retryable:data?.error?.retryable,retryAfter:upstream.headers.get('Retry-After')},upstream.status)}
                if(!upstream.headers.get('Content-Type')?.toLowerCase().startsWith('audio/mpeg')||!upstream.body)return message(502,'Samplecut did not return MP3 audio.')
                const headers=new Headers({'Content-Type':'audio/mpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'})
                for(const name of ['Content-Disposition','X-Samplecut-Title','X-Imports-Remaining']){const value=upstream.headers.get(name);if(value)headers.set(name,value)}
                return new Response(upstream.body,{headers})
             }catch(error){const detail=error instanceof Error?error.name+': '+error.message:'Unknown network error';console.error('Studio Samplecut connection failed',detail);return message(502,'Samplecut connection failed: '+detail.replace(/sc_[A-Za-z0-9_-]+/g,'[redacted]').slice(0,240))}
        }
        const profileVoice=path.match(/^\/api\/profile-voice\/(vo_(?:sys|park_call|live_dial_card|card_cmn)_[a-zA-Z0-9_-]{1,110})\.mp3$/)
        if(profileVoice&&req.method==='GET'){
            const stem=profileVoice[1],key=new Request(url.origin+path),cache=caches.default
            const hit=await cache.match(key)
            if(hit)return hit
            const voice=await fetch('https://cdn.holodori.dev/assets/resources/'+stem+'.acb/'+stem+'.mp3',{signal:AbortSignal.timeout(8000)}).catch(()=>null)
            if(!voice?.ok||!voice.body||! /^(audio\/|application\/octet-stream)/i.test(voice.headers.get('Content-Type')||''))return message(404,'Voice unavailable.')
            const response=new Response(voice.body,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=604800','X-Content-Type-Options':'nosniff'}})
            await cache.put(key,response.clone()).catch(()=>{})
            return response
        }
        if(path==='/api/media/download'&&['GET','HEAD'].includes(req.method))return mediaDownload(url,req.method)
        if(path==='/admin/score-import'&&req.method==='GET'){
            if(!await websiteAdminSession(req,env))return message(403,'Administrator only.')
            return new Response(adminScoreImportPage(),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'}})
        }
        if(path==='/api/admin/score-import/sheets'&&req.method==='POST'){
            if(!await websiteAdminSession(req,env))return message(403,'Administrator only.')
            if(!env.COMMUNITY_BUCKET||!env.SONOLUS_ASSETS_BUCKET)return message(503,'Score storage unavailable.')
            if(Number(req.headers.get('Content-Length')||0)>262144)return message(413,'Import batch too large.')
            const raw=await req.text()
            if(raw.length>262144)return message(413,'Import batch too large.')
            let body:any;try{body=JSON.parse(raw)}catch{return message(400,'Invalid import batch.')}
            const handle=String(body?.handle||'')
            if(!Array.isArray(body?.rows)||!body.rows.length||body.rows.length>50||!/^\d{1,24}$/.test(handle))return message(400,'Invalid import batch.')
            if(!(await readUserDirectory(env)).users.some(u=>u.handle===handle))return message(404,'User not found.')
            const bucket=env.COMMUNITY_BUCKET
            const {readable,writable}=new TransformStream<Uint8Array,Uint8Array>(),writer=writable.getWriter(),encoder=new TextEncoder()
            const send=(event:Record<string,unknown>)=>writer.write(encoder.encode(JSON.stringify(event)+'\n'))
            void (async()=>{
                try{
                    const {lookup}=await personalRatingLookup(env,url)
                    const result=await importSheetsScores(bucket,handle,body.rows,lookup,value=>send({type:'progress',...value}))
                    await send({type:'complete',...result})
                }catch(error){console.warn('Sheets score import',error);await send({type:'error',message:'Sheets import failed.'}).catch(()=>{})}
                finally{await writer.close().catch(()=>{})}
            })()
            return new Response(readable,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store'}})
        }
        const profile=path.match(/^\/api\/profile\/([0-9]{1,24})(\/(?:scores|avatar|live-card|result-art))?$/)
        if(path==='/api/profiles'&&req.method==='GET'){
            const {users}=await readUserDirectory(env)
            const profiles=[]
            for(let i=0;i<users.length;i+=16){
                profiles.push(...await Promise.all(users.slice(i,i+16).map(async u=>{
                    const account=await readPersonalAccount(env,u.handle).catch(()=>null)
                    return {handle:u.handle,displayName:u.displayName||account?.displayName||u.handle,avatar:profileAvatar(account||{},u.handle)}
                })))
            }
            return json({users:profiles})
        }
        if(profile&&req.method==='GET')return publicProfile(env,url,profile[1],Boolean(profile[2]))
        if(path==='/api/user/characters')return characterRatings(req,env.COMMUNITY_BUCKET,(await effectiveWebsiteUser(req,env))?.handle)
        if(path==='/api/patterns'||path.startsWith('/api/pattern-images/'))return patternRoute(req,env,req.method==='POST'&&await isWebsiteAdmin(req,env),query=>visibleSongResponse(new Request(query.href),env,query))
        if(path==='/api/strategies')return strategies(req,env.COMMUNITY_BUCKET,await effectiveWebsiteUser(req,env),query=>visibleSongResponse(new Request(query.href),env,query))
        const personalAccount=await personalAccountRoute(req,env,path,url)
        if(personalAccount)return personalAccount
        const discordAuth=await discordAuthRoute(req,env,path,url)
        if(discordAuth)return discordAuth

        if (path.startsWith('/watch-runtime/') && ['GET','HEAD'].includes(req.method)) {
            if(!env.WATCH_ASSETS)return new Response('Watch runtime unavailable',{status:503})
            const asset=new URL(req.url)
            asset.pathname=path
            const response=await env.WATCH_ASSETS.fetch(new Request(asset,req))
            if(!response.ok)return response
            const headers=new Headers(response.headers)
            if(asset.pathname.endsWith('.wasm'))headers.set('Content-Type','application/wasm')
            if(asset.pathname.endsWith('.js'))headers.set('Content-Type','text/javascript; charset=utf-8')
            headers.set('X-Content-Type-Options','nosniff')
            // Runtime filenames are stable across releases; allow revalidation rather than immutable caching.
            if(/\.(js|wasm)$/.test(asset.pathname))headers.set('Cache-Control',url.searchParams.has('v')?'public, max-age=31536000, immutable':'public, max-age=86400, stale-while-revalidate=604800')
            return new Response(response.body,{status:response.status,headers})
        }
        if(path==='/api/ranked/additions'&&req.method==='GET'){
            const cache=caches.default,key=new Request(url.origin+path)
            const cached=await cache.match(key)
            if(cached)return cached
            const response=Response.json(await recentRankedEntries(env),{headers:{'Cache-Control':'public, max-age=300'}})
            await cache.put(key,response.clone()).catch(()=>{})
            return response
        }
        if(path==='/api/live-art/hololive'&&req.method==='GET'){
            const id=url.searchParams.get('id')||''
            if(!/^\d{5}-(?:[45]-(?:cmmn|uniq)|3-nrml)-\d{4}-\d{2}$/.test(id)||!validCharacter(100000+Number(id.slice(0,5))))return message(400,'Invalid card ID.')
            const key=new Request(url.origin+path+'?id='+id),cache=caches.default
            const cached=await cache.match(key)
            if(cached)return cached
            const base='https://cdn.holodori.dev/assets/assetbundles/img_card_full_'+id+'/img_card_full_'+id
            for(const suffix of ['_unsquished.webp','.webp']){
                const upstream=await fetch(base+suffix).catch(()=>null)
                if(!upstream?.ok||!upstream.headers.get('Content-Type')?.startsWith('image/'))continue
                const response=new Response(upstream.body,{headers:{'Content-Type':upstream.headers.get('Content-Type')!,'Cache-Control':'public, max-age=86400'}})
                await cache.put(key,response.clone()).catch(()=>{})
                return response
            }
            return message(404,'Card artwork unavailable.')
        }
        if(path==='/api/live-art/cards'&&req.method==='GET'){
            const character=Number(url.searchParams.get('character'))
            if(!validCharacter(character))return message(400,'Choose a character.')
            return Response.json((url.searchParams.get('rarity')==='2'?twoStarCards(character):(liveArtCards[character]||[]).filter(card=>card[6]<=Date.now()&&card[3])),{headers:{'Cache-Control':'public, max-age=3600'}})
        }
        if (path === '/api/leaderboard/replay' && req.method === 'GET') {
            const id=url.searchParams.get('id')||''
            if(!/^[\w.-]{1,250}$/.test(id))return message(400,'Invalid replay ID.')
            return replayRoute(url,'https://untitledcharts.com/replays/'+encodeURIComponent(id))
        }
        if(path==='/api/tier-suggestions'){
            const bucket=env.COMMUNITY_BUCKET
            if(!bucket)return message(503,'Storage unavailable.')
            const kind=url.searchParams.get('kind')||'',id=url.searchParams.get('id')||'',d=url.searchParams.get('d')||''
            const prefix='tier-suggestions/v1/'
            if(req.method==='GET'){
                const rows=[];let cursor:string|undefined
                do{const page=await bucket.list({prefix,cursor,limit:1000,include:['customMetadata']});for(const object of page.objects){const parts=object.key.slice(prefix.length).split('/');if(parts.length===4)rows.push({kind:parts[0],id:decodeURIComponent(parts[1]),d:parts[2],handle:decodeURIComponent(parts[3]),tier:object.customMetadata?.tier,username:object.customMetadata?.username})}cursor=page.truncated?page.cursor:undefined}while(cursor)
                return Response.json(rows,{headers:{'Cache-Control':'no-store'}})
            }
            if(req.method==='DELETE'){
                const user=await effectiveWebsiteUser(req,env)
                if(!user||user.handle!==TOURNAMENT_HOST_HANDLE||!await isWebsiteAdmin(req,env))return message(403,'Admin only.')
                const handle=url.searchParams.get('handle')||''
                if(!['official','custom','hololive'].includes(kind)||!id||id.length>200||!['ez','nm','hr','ex','ms','ap'].includes(d)||!handle||handle.length>200)return message(400,'Invalid suggestion.')
                await bucket.delete(prefix+kind+'/'+encodeURIComponent(id)+'/'+d+'/'+encodeURIComponent(handle))
                return Response.json({ok:true})
            }
            if(req.method!=='POST')return message(405,'Method not allowed.')
            const user=await effectiveWebsiteUser(req,env)
            if(!user)return message(401,'Sign in first.')
            if(!['official','custom','hololive'].includes(kind)||!id||id.length>200||!['ez','nm','hr','ex','ms','ap'].includes(d))return message(400,'Invalid chart.')
            const body=await req.json() as {tier?:string,row?:number,toggleIndividual?:boolean,individual?:boolean}
            const tiers=['lowest-','last place','lower','appropriate','high','top','top+','unclear']
            if(!body.tier||(!tiers.includes(body.tier)&&body.tier!=='none'))return message(400,'Invalid tier.')
            const query=new URL('/api/songs',url.origin);query.searchParams.set('kind',kind);query.searchParams.set('id',id);query.searchParams.set('row',String(body.row||2))
            const response=await visibleSongResponse(req,env,query)
            if(!response.ok)return message(404,'Chart unavailable.')
            const song=await response.json() as Record<string,unknown>
            const judgment=String(song[d+'Judgment_en']||song[d+'Judgment']||'')
            const admin=user.handle===TOURNAMENT_HOST_HANDLE&&await isWebsiteAdmin(req,env)
            if(user.handle===TOURNAMENT_HOST_HANDLE&&!admin)return message(403,'Admin authorization required.')
            const judgmentKey=judgment.replaceAll('*','').trim().toLowerCase()
            const unrated=!judgmentKey||judgmentKey==='-'||judgmentKey==='none'
            if(!Number(song[d+'PlayLevel']))return message(400,'Invalid difficulty.')
            if(kind==='official'&&!song.hololive&&officialTierLocked(judgment))return message(403,'Community judgments are read-only.')
            if((!admin&&kind!=='custom'&&!unrated&&!judgment.includes('**'))||(!admin&&(judgmentKey==='unclear'||body.tier==='unclear')))return message(403,'Read-only judgment.')
            if(!admin&&body.tier==='none')return message(403,'Admin only.')
            if(!admin&&!individualTierSuggestionAllowed(hasIndividualTierMarker(judgment,song[d+'JudgmentOverride']?'':song[d+'Elements_en']),kind==='hololive'||song.hololive==='true',d,judgmentKey,body.tier))return message(400,'Choose a tier at least two positions away for individual-difference charts.')
            if(admin){
                const sourceId=kind==='custom'?String(song[d+'SourceId']||id):id
                const championshipCustom=kind==='custom'&&/^X/i.test(sourceId)
                const sheetId=championshipCustom?CHAMPIONSHIP_SPREADSHEET_ID:'1Fpp_sJbGjuKxUAcWhZOM1YqHJJrUHTWE56lO4dthhak'
                const tab=championshipCustom?'custom_XX!':kind==='hololive'?'judgment_hololive':kind==='official'?'judgment_XX!':'custom'
                const values=await googleSheetsRequest<{values?:string[][]}>(env,'/values/'+encodeURIComponent("'"+tab+"'"),{},sheetId)
                const rows=values.values||[]
                const headerIndex=rows.findIndex(row=>row.some(v=>String(v).trim().toLowerCase()==='id'))
                if(headerIndex<0)return message(409,'Sheet headers unavailable.')
                const headers=rows[headerIndex]!.map(v=>String(v).trim().toLowerCase())
                const idCol=headers.indexOf('id')
                const field=kind==='hololive'?d+'judgment':kind==='official'?d+'judgment_xx!':'judgement_en'
                const col=headers.indexOf(field)
                const matches=rows.map((row,i)=>({row,i})).filter(x=>x.i>headerIndex&&String(x.row[idCol]||'').trim()===sourceId)
                const inputCol=headers.indexOf('input')
                const customMatches=kind==='custom'&&inputCol>=0&&song[d+'LevelLink']?matches.filter(x=>normalizedLink(x.row[inputCol])===normalizedLink(song[d+'LevelLink'])):[]
                const match=kind==='custom'?(customMatches.length===1?customMatches[0]:undefined):(matches.filter(x=>String(x.row[col]||'').trim()&&!/^(?:-|N\/A|#N\/A)$/i.test(String(x.row[col]).trim())).pop()||matches[matches.length-1])
                if(col<0)return message(409,'Judgment column missing: '+field+' in '+tab+'.')
                if(!match&&kind==='custom')return message(409,'Could not locate custom chart row.')
                let column='';for(let n=col+1;n;n=Math.floor((n-1)/26))column=String.fromCharCode(65+(n-1)%26)+column
                const range="'"+tab+"'!"+column+(match?match.i+1:rows.length+1)
                const individual=/\*+$/.exec(judgment)?.[0].length===1||judgment.endsWith('***')
                const label=body.tier==='none'?'':({'lowest-':'Lowest-','last place':'Last Place','lower':'Lower','appropriate':'Appropriate','high':'High','top':'Top','top+':'Top+','unclear':'Unclear'} as Record<string,string>)[body.tier]+((typeof body.individual==='boolean'?body.individual:body.toggleIndividual?!individual:body.tier!==judgmentKey&&individual)?'*':'')
                if(!match&&!label)return message(409,'No judgment to clear.')
                if(!match){const newRow=Array.from({length:Math.max(idCol,col)+1},()=> '');newRow[idCol]=id;newRow[col]=label;await googleSheetsRequest(env,'/values/'+encodeURIComponent("'"+tab+"'")+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({values:[newRow]})},sheetId)}else await googleSheetsRequest(env,'/values/'+encodeURIComponent(range)+'?valueInputOption=RAW',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({values:[[label]]})},sheetId)
                if(championshipCustom)spotlightRows.delete(env)
                await env.SONOLUS_ASSETS_BUCKET!.put('songs/judgment-overrides/'+kind+'/'+encodeURIComponent(id)+'/'+d,label||'None',{customMetadata:{tier:label||'None'}})
                const chartPrefix=prefix+kind+'/'+encodeURIComponent(id)+'/'+d+'/'
                let suggestionCursor:string|undefined
                do{
                    const page=await bucket.list({prefix:chartPrefix,cursor:suggestionCursor,limit:1000})
                    if(page.objects.length)await bucket.delete(page.objects.map(object=>object.key))
                    suggestionCursor=page.truncated?page.cursor:undefined
                }while(suggestionCursor)
                return Response.json({ok:true,updated:true,tier:label})
            }
            const key=prefix+kind+'/'+encodeURIComponent(id)+'/'+d+'/'+encodeURIComponent(user.handle)
            if(judgment.replaceAll('**','').replaceAll('*','').trim().toLowerCase()===body.tier)await bucket.delete(key)
            else await bucket.put(key,'',{customMetadata:{tier:body.tier,username:String(user.displayName||user.handle).slice(0,200)}})
            return Response.json({ok:true})
        }
        if (path === '/api/songs' && req.method === 'GET') {
            return visibleSongResponse(req,env,url)
        }

        if (path === '/api/diagnostics' && req.method === 'GET') {
            const suppliedKey = url.search.match(/[?&]key=([^&]*)/)?.[1]
            let decodedKey = ''
            try { decodedKey = suppliedKey === undefined ? '' : decodeURIComponent(suppliedKey) } catch { decodedKey = '' }
            const expectedKey = String(env.DIAGNOSTICS_KEY || '')
            if (!expectedKey || decodedKey !== expectedKey) return message(403, 'Invalid diagnostics key.')
            const checks: Record<string, unknown> = {
                worker: 'running',
                route: path,
                timestamp: new Date().toISOString(),
                requestId: req.headers.get('cf-ray') || crypto.randomUUID(),
                configuration: {
                    sheetsEmailConfigured: Boolean(env.GOOGLE_SERVICE_ACCOUNT_EMAIL),
                    sheetsKeyConfigured: Boolean(env.GOOGLE_SERVICE_ACCOUNT_KEY || env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY),
                    communityBucketConfigured: Boolean(env.COMMUNITY_BUCKET),
                    assetsBucketConfigured: Boolean(env.SONOLUS_ASSETS_BUCKET),
                    championshipBindingConfigured: Boolean(env.CHAMPIONSHIP),
                    roomBindingConfigured: Boolean(env.ROOM),
                    lobbyBindingConfigured: Boolean(env.LOBBY),
                },
            }
            try {
                const sheet = await googleSheetsRequest<{ properties?: { title?: string }; sheets?: { properties?: { title?: string } }[] }>(env, '?fields=properties.title,sheets.properties.title')
                checks.googleSheets = {
                    ok: true,
                    spreadsheetTitle: sheet.properties?.title || null,
                    tabs: (sheet.sheets || []).map(item => item.properties?.title).filter(Boolean),
                }
            } catch (error) {
                const detail = error instanceof Error ? error.message : String(error)
                console.error('[Diagnostics] Google Sheets check failed', { requestId: checks.requestId, error: detail })
                checks.googleSheets = { ok: false, error: detail }
            }
            return json(checks)
        }

        if (req.method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Sonolus-Session',
                    'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, DELETE, OPTIONS',
                },
            })
        }

        const serverAssetMatch=path.match(/^\/api\/admin\/server-assets\/(banner|icon)$/)
        if(serverAssetMatch && ['GET','PUT'].includes(req.method)){
            if(!await websiteAdminSession(req,env))return message(403,'Administrator only.')
            const bucket=assetsBucket(env)
            if(!bucket)return message(503,'Assets unavailable.')
            const key=serverAssetMatch[1]==='banner'?'server/banner.png':'server/XX!.png'
            if(req.method==='GET'){
                const obj=await bucket.head(key)
                return json({size:obj?.size??null})
            }
            const bytes=await req.arrayBuffer()
            const sig=new Uint8Array(bytes,0,Math.min(8,bytes.byteLength))
            if(bytes.byteLength>10485760||sig.length!==8||![137,80,78,71,13,10,26,10].every((v,i)=>sig[i]===v))return message(400,'PNG required, maximum 10 MB.')
            await bucket.put(key,bytes,{httpMetadata:{contentType:'image/png'}})
            return json({ok:true,size:bytes.byteLength})
        }
        const artworkPath = path.match(/^\/api\/(admin\/)?championship\/artwork\/([WPSFU]\d{2})$/i)
        if (artworkPath) {
            const bucket = assetsBucket(env)
            if (!bucket) return message(503, 'Assets unavailable.')
            const key = 'championship/artwork/' + artworkPath[2]!.toUpperCase() + '.png'
            if (!artworkPath[1]) {
                if (req.method !== 'GET' && req.method !== 'HEAD') return message(405, 'Read only.')
                const image = await bucket.get(key)
                if (!image) return new Response(null, {status:204, headers:{'Cache-Control':'no-cache'}})
                const headers = {'Content-Type':'image/png', 'Cache-Control':'public, no-cache', 'ETag':image.httpEtag, 'X-Content-Type-Options':'nosniff'}
                if (req.headers.get('If-None-Match') === image.httpEtag) return new Response(null, {status:304, headers})
                return new Response(req.method === 'HEAD' ? null : image.body, {headers})
            }
            if (!await websiteAdminSession(req,env)) return message(403,'Administrator only.')
            if (req.method === 'DELETE') {
                await bucket.delete(key)
                return json({ok:true})
            }
            if (req.method !== 'PUT') return message(405,'Use PUT or DELETE.')
            const limit = 10 * 1024 * 1024
            if (Number(req.headers.get('Content-Length')) > limit) return message(413,'Maximum 10 MB.')
            const bytes = await req.arrayBuffer()
            const png = new DataView(bytes)
            if (bytes.byteLength < 45 || bytes.byteLength > limit || png.getUint32(0) !== 0x89504e47 ||
                png.getUint32(4) !== 0x0d0a1a0a || png.getUint32(8) !== 13 || png.getUint32(12) !== 0x49484452 ||
                png.getUint32(16) !== 1920 || png.getUint32(20) !== 1080) return message(400,'Use a 1920 × 1080 PNG.')
            await bucket.put(key,bytes,{httpMetadata:{contentType:'image/png'}})
            return json({ok:true})
        }
        const editionIconMatch = path.match(/^\/api\/admin\/championship\/icon\/([WPSFU][0-9]{2})$/i)
        if(editionIconMatch && (req.method==='PUT'||req.method==='DELETE')){
            if(!await websiteAdminSession(req,env))return message(403,'Administrator only.')
            const bucket=assetsBucket(env)
            if(!bucket)return message(503,'Assets unavailable.')
            const key='server/'+editionIconMatch[1]!.toUpperCase()+'.png'
            if(req.method==='DELETE'){await bucket.delete(key);return json({ok:true})}
            const bytes=await req.arrayBuffer()
            const signature=new Uint8Array(bytes,0,Math.min(8,bytes.byteLength))
            if(bytes.byteLength>5242880||signature.length!==8||![137,80,78,71,13,10,26,10].every((v,i)=>signature[i]===v))return message(400,'PNG image required, maximum 5 MB.')
            await bucket.put(key,bytes,{httpMetadata:{contentType:'image/png'}})
            return json({ok:true})
        }
        if(['/favicon.ico','/site/icon.png','/site/social-card.png'].includes(path)&&['GET','HEAD'].includes(req.method)){
            const icon=await getBucketObject(assetsBucket(env),['server/XX!.png'])
            if(icon)return new Response(req.method==='HEAD'?null:icon.body,{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=300','ETag':icon.httpEtag}})
        }
        const tournamentCoverMatch = path.match(
            /^\/sonolus\/rooms\/cover\/([WPSFU]\d{2}|XX)$/i,
        )

        if (tournamentCoverMatch && req.method === 'GET') {
            const editionCode = tournamentCoverMatch[1]!.toUpperCase()

            const keys = editionCode === 'XX'
                ? ['server/XX!.png']
                : [
                    `server/${editionCode}.png`,
                    'server/XX!.png',
                ]

            const obj = await getBucketObject(assetsBucket(env), keys)

            if (!obj) return new Response(null, { status: 404 })
            return new Response(obj.body, {
                headers: {
                    'Content-Type': obj.httpMetadata?.contentType ?? 'image/png',
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'public, max-age=3600',
                },
            })
        }

        const rankedCoverMatch = path.match(/^\/sonolus\/rooms\/cover\/ranked\/([A-Z]+)$/)
        if (rankedCoverMatch && req.method === 'GET') {
            const tierUpper = rankedCoverMatch[1]!
            if (!RANKED_TIERS_UPPER.has(tierUpper)) {
                return new Response(null, { status: 404 })
            }
            const obj = await getBucketObject(assetsBucket(env), [
                `ranked-match/${tierUpper}/${tierUpper}.png`,
            ])
            if (!obj) return new Response(null, { status: 404 })
            return new Response(obj.body, {
                headers: {
                    'Content-Type': obj.httpMetadata?.contentType ?? 'image/png',
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'public, max-age=3600',
                },
            })
        }

        if (path === '/api/admin/registered-users' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            return json({
                users: await readRegisteredUsers(env),
            })
        }

        if (path === '/api/admin/registered-users' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            return message(410, 'Manage users from the user directory. Only users with a Discord ID are included in Rankma.')
        }

        if(path==='/live'&&req.method==='GET'){
            const studio=url.searchParams.get('watch')!=='1'&&(await isWebsiteAdmin(req,env))
            return new Response(livePage(studio),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
        }

        if (path === '/api/live/events' && req.method === 'GET') {
            const user=await effectiveWebsiteUser(req,env)
            const actor=user?.handle??(await sessionOf(req,env))?.user.handle
            const store=await readChampionshipStore(env)
            const events=store.editions.flatMap(ed=>championshipLiveEvents(ed,TOURNAMENT_HOST_HANDLE,actor))
            return json({events,editions:actor===TOURNAMENT_HOST_HANDLE?store.editions.map(ed=>({code:ed.code,name:ed.name,active:ed.active})):[],serverTime:Date.now()})
        }

        if (path === '/api/live/state') {
            const id=url.searchParams.get('id')||''
            if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))return message(400,'Invalid broadcast ID.')
            const websiteUser=await effectiveWebsiteUser(req,env)
            if(!['GET','HEAD'].includes(req.method)&&websiteUser&&req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
            const actor=websiteUser?.handle??(await sessionOf(req,env))?.user.handle
            const stub=env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('live:'+id))
            if(req.method==='DELETE'){
                if(actor!==TOURNAMENT_HOST_HANDLE||!await isWebsiteAdmin(req,env)||req.headers.get('Origin')!==url.origin)return message(403,'Host only.')
                return await stub.liveTerminate(actor)?json({terminated:true}):message(404,'Broadcast unavailable.')
            }
            if(req.method==='GET'&&url.searchParams.has('status')){
                if(actor!==TOURNAMENT_HOST_HANDLE||!await isWebsiteAdmin(req,env))return message(403,'Host only.')
                return await stub.liveStatus(actor)?json({active:true}):message(404,'Broadcast unavailable.')
            }
            if(url.searchParams.has('signal')){
                if(req.method!=='GET'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket'||req.headers.get('Origin')!==url.origin)return message(403,'Invalid connection.')
                const state=await stub.liveRead(actor) as unknown as BroadcastState|null
                const studio=url.searchParams.get('signal')==='studio'
                if(!state||(studio && (!actor||actor!==state.session.host||!await isWebsiteAdmin(req,env))))return message(403,'Broadcast unavailable.')
                const guest=url.searchParams.get('guest')||''
                if(!actor&&!/^[a-f0-9-]{36}$/.test(guest))return message(400,'Missing viewer ID.')
                const resume=url.searchParams.get('resume')||''
                if(resume&&!/^[a-f0-9-]{36}$/.test(resume))return message(400,'Invalid reconnect token.')
                return stub.fetch('https://live.internal/',{headers:{
                    Upgrade:'websocket',resume,role:studio?'studio':'viewer',identity:actor?'user:'+actor:'guest:'+guest,
                    ice:env.LIVE_ICE_SERVERS||'[{"urls":"stun:stun.cloudflare.com:3478"}]'
                }})
            }
            if(url.searchParams.has('media'))return message(410,'Live capture and media relay have been removed.')
            if(req.method==='GET'&&url.searchParams.has('qualification-assets')){
                const state=await stub.liveRead(actor) as unknown as BroadcastState|null
                if(!state||state.session.scene!=='countdown'||(actor!==state.session.host&&!state.qualificationCountdown))return message(403,'Qualification preparation unavailable.')
                let edition=(await readChampionshipStore(env)).editions.find(e=>e.code===state.session.edition)
                if(!edition)return message(404,'Edition unavailable.')
                if(state.session.test&&state.testPools)edition=applyLiveTestPools(edition,state.testPools)
                const highlights=qualificationHighlightRecords(edition)
                const chartId=url.searchParams.get('qualification-assets')
                if(chartId){
                    if(actor!==state.session.host&&!state.qualificationCountdown?.segments.some(s=>s.kind==='highlight'&&s.id===chartId))return message(404,'Qualification chart not scheduled.')
                    const entry=highlights.find(h=>h.chart.id===chartId)
                    if(!entry)return message(404,'Qualification chart unavailable.')
                    const chart=await resolveChampionshipChartMetadata(entry.chart)
                    if(url.searchParams.get('asset')==='records'||url.searchParams.has('replay')){
                        const registered=edition.participants.map(p=>p.handle)
                        const page=Number(url.searchParams.get('page')||0)
                        if(!Number.isSafeInteger(page)||page<0||page>=60||page%10)return message(400,'Invalid qualification leaderboard page.')
                        const ranked=state.session.test?undefined:entry.records.map(r=>r.handle)
                        const cacheKey='https://qualification-cache.internal/v4/'+encodeURIComponent(state.session.edition)+'/'+encodeURIComponent(url.searchParams.get('id')||'')+'/'+encodeURIComponent(chartId)+'/'+page
                        const cache=caches.default
                        const cached=await cache.match(cacheKey)
                        const verified=await (async()=>{
                            if(cached)return await cached.json() as Awaited<ReturnType<typeof collectQualificationHighlightPage>>
                            const names:Record<string,string>=state.session.test?await testLeaderboardPlayers(chart.url,12):Object.fromEntries(edition.participants.map(p=>[p.handle,p.displayName||'']))
                            const roster=state.session.test?Object.keys(names):registered
                            const {records,nextPage}=await collectQualificationHighlightPage(chart,roster,ranked,page)
                            const rows=state.session.test?records:records.filter(replay=>entry.records.some(row=>row.handle===replay.handle&&matchesOfficialReplay(row,{...replay.score})))
                            const result={records:rows.map(r=>({...r,displayName:names[r.handle]})),nextPage}
                            await cache.put(cacheKey,new Response(JSON.stringify(result),{headers:{'Cache-Control':'public, max-age=900','Content-Type':'application/json'}})).catch(()=>{})
                            return result
                        })()
                        if(url.searchParams.has('replay')){
                            const replay=verified.records.find(r=>r.handle===url.searchParams.get('handle'))
                            if(!replay?.score.replayUrl)return message(404,'Qualification replay unavailable.')
                            return serveLiveReplay(env.COMMUNITY_BUCKET,undefined,url,undefined,replay.score.replayUrl)
                        }
                        return json({nextPage:verified.nextPage,targetCount:Math.min(4,ranked?.length??4),records:verified.records.map(r=>({handle:r.handle,displayName:(r as {displayName?:string}).displayName,page,rank:ranked?.indexOf(r.handle),combo:r.score.combo,grade:r.score.miss===0&&r.score.good===0?(r.score.great===0?'AP':'FC'):'P'}))})
                    }
                    const field=url.searchParams.get('asset')
                    const raw=field==='full'?chart.fullAudioUrl:field==='preview'?chart.previewUrl:undefined
                    if(!raw)return message(404,'Qualification audio unavailable.')
                    const response=await chartFetch(new URL(raw))
                    if(!response?.body)return message(404,'Qualification audio unavailable.')
                    return new Response(response.body,{headers:{'Content-Type':response.headers.get('Content-Type')||'audio/mpeg','Cache-Control':'private, max-age=300'}})
                }
                return json({charts:highlights.map(h=>({id:h.chart.id,title:h.chart.title,handles:h.records.map(r=>r.handle)}))})
            }
            if(req.method==='GET'&&url.searchParams.has('music')){
                const state=await stub.liveRead(actor) as unknown as BroadcastState|null
                const preloading=state&&actor===state.session.host&&['countdown','groups','delay-wait'].includes(state.session.scene)
                if(!state||!state.roundChart||(!preloading&&!['song-pick','new-music','gameplay','results','standings','intermission'].includes(state.session.scene)))return message(404,'Music unavailable.')
                if(url.searchParams.get('round')!==state.session.stage+':'+state.session.round)return message(404,'Round changed.')
                const field=url.searchParams.get('music')
                const fullChart=field==='full'?await resolveChampionshipChartMetadata(state.roundChart):null
                const candidate=field==='candidate'&&state.session.scene==='song-pick'?state.roundChart.pickPool?.[Number(url.searchParams.get('candidate'))]?.jacketUrl:undefined
                const raw=field==='candidate'?candidate:field==='jacket'?state.roundChart.jacketUrl:field==='preview'?state.roundChart.previewUrl:field==='full'?fullChart?.fullAudioUrl:undefined
                if(!raw)return message(404,'Music unavailable.')
                try{const response=await chartFetch(new URL(raw));if(!response?.body)return message(404,'Music unavailable.');return new Response(response.body,{headers:{'Content-Type':response.headers.get('Content-Type')||'application/octet-stream','Cache-Control':'private, max-age=300'}})}catch{return message(404,'Music unavailable.')}
            }
            if(req.method==='GET'&&url.searchParams.has('replay')){
                const state=await stub.liveRead(actor) as unknown as BroadcastState|null
                const handle=url.searchParams.get('handle')||''
                if(!state||!(actor===state.session.host?['countdown','groups','delay-wait','song-pick','gameplay','new-music']:['new-music','gameplay',...(state.announcementComplete?['delay-wait']:[])]).includes(state.session.scene)||state.session.mode!=='replay')return message(404,'Replay unavailable.')
                if(url.searchParams.get('round')!==state.session.stage+':'+state.session.round)return message(404,'Round changed.')
                const allowed=state.session.sources.filter(source=>source.kind==='replay'&&!state.session.replayExcluded?.includes(source.handle)).slice(0,50)
                if(url.searchParams.get('replay')==='manifest'&&url.searchParams.has('handles')){
                    const handles=[...new Set((url.searchParams.get('handles')||'').split(','))].slice(0,12)
                    const entries=await Promise.all(handles.map(async h=>{
                        const replay=state.replays?.[h]
                        if(!allowed.some(source=>source.handle===h&&source.id==='replay:'+h)||!replay?.score.replayUrl)return [h,null]
                        const item=new URL(url);item.searchParams.delete('handles');item.searchParams.set('handle',h)
                        try{const response=await serveLiveReplay(env.COMMUNITY_BUCKET,replay.snapshotKey,item,replay.files,replay.score.replayUrl);return [h,response.ok?await response.json():null]}catch{return [h,null]}
                    }))
                    return Response.json(Object.fromEntries(entries),{headers:{'Cache-Control':'private, no-store'}})
                }
                if(!allowed.some(source=>source.handle===handle&&source.id==='replay:'+handle))return message(404,'Replay unavailable.')
                const replay=state.replays?.[handle]
                if(!replay?.score.replayUrl)return message(404,'Replay unavailable.')
                return serveLiveReplay(env.COMMUNITY_BUCKET,replay.snapshotKey,url,replay.files,replay.score.replayUrl)
            }
            if(req.method==='GET'){
                const state=await stub.liveRead(actor) as unknown as BroadcastState|null
                if(!state)return message(404,'Broadcast unavailable.')
                if(actor===state.session.host){
                    if(url.searchParams.get('artwork')==='1'||url.searchParams.has('artworkJacket')||url.searchParams.has('artworkPreview')){
                        let edition=(await readChampionshipStore(env)).editions.find(e=>e.code===state.session.edition)
                        if(!edition)return message(404,'Edition unavailable.')
                        if(state.session.test&&state.testPools)edition=applyLiveTestPools(edition,state.testPools)
                        const plan=state.plan?.length?state.plan:editionLivePlan(edition,actor,state.session.test,state.testMode??'edition',state.testHandles??state.session.handles)
                        const entries=plan.flatMap(phase=>Array.from({length:phase.roundCount},(_,i)=>({phase,i})))
                        if(url.searchParams.has('artworkJacket')||url.searchParams.has('artworkPreview')){
                            const entry=entries[Number(url.searchParams.get('artworkJacket')??url.searchParams.get('artworkPreview'))];if(!entry)return message(404,'Artwork unavailable.')
                            try{const round=championshipLiveRound(edition,entry.phase.stage,entry.phase.group,entry.i,actor,state.session.test,state.testHandles??state.session.handles);const chart=round.chart.url?await resolveChampionshipChartMetadata(round.chart):round.chart;const asset=url.searchParams.has('artworkPreview')?(chart.previewUrl||round.chart.previewUrl):(chart.jacketUrl||round.chart.jacketUrl);if(!asset)return message(404,'Artwork unavailable.');const response=await chartFetch(new URL(asset));if(!response?.body)return message(404,'Artwork unavailable.');return new Response(response.body,{headers:{'Content-Type':response.headers.get('Content-Type')||(url.searchParams.has('artworkPreview')?'audio/mpeg':'image/png'),'Cache-Control':'private, max-age=300'}})}catch{return message(404,'Artwork unavailable.')}
                        }
                        const artworkBudget={remaining:12},artworkCache=new Map<string,Promise<any>>()
                        const artwork=await Promise.all(entries.map(async ({phase,i},index)=>{
                            try{
                                const round=championshipLiveRound(edition,phase.stage,phase.group,i,actor,state.session.test,state.testHandles??state.session.handles)
                                if(round.chart.url&&!artworkCache.has(round.chart.url))artworkCache.set(round.chart.url,resolveChampionshipChartMetadata(round.chart,artworkBudget))
                                const chart=round.chart.url?{...round.chart,...await artworkCache.get(round.chart.url),id:round.chart.id}:round.chart
                                const multipleGroups=new Set(plan.filter(p=>p.stage==='group').map(p=>p.group)).size>1
                                const multipleFinals=new Set(plan.filter(p=>p.stage!=='group').map(p=>p.stage)).size>1
                                const prefix=phase.stage==='group'?'G'+(multipleGroups?String(phase.group??'').replace(/^Group\s+/i,'').toUpperCase():''):'F'+(multipleFinals?({upper:'U',middle:'M',lower:'L',ultimate:'X'} as Record<string,string>)[phase.stage]||'':'')
                                if(phase.stage==='ultimate')return {label:round.session.roundLabel,chart:{...chart,ultimateSlot:Number((round.session.roundLabel??round.session.round).slice(1))},index}
                                return {label:prefix+(i+1),chart,index}
                            }catch{return null}
                        }))
                        return json({artwork:artwork.filter(Boolean)})
                    }
                    const timing=!state.session.test&&!state.session.recordingOnly&&state.roundChart?await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main')).liveReadRoundTiming(state.session.edition,state.session.stage==='group'?state.session.group??'':state.session.stage,state.roundChart.id).catch(()=>undefined):undefined
                    const originalStartAt=timing?.startedAt
                    const schedule={originalStartAt,originalEndAt:timing?.endedAt,replayStartAt:originalStartAt?originalStartAt+900000:state.replayStartAt}
                    // Studio only needs clock and schedule updates between revisions.
                    if(url.searchParams.get('after')===String(state.revision))return json({state:{revision:state.revision,...schedule},serverTime:Date.now()})
                    return json({state:{...state,...schedule,session:{...state.session,viewerEligible:state.session.test||state.session.handles.includes(actor)},standings:broadcastStandings(state),music:broadcastMusic(state),results:broadcastResults(state),heatmap:state.session.scene==='heatmap'?broadcastHeatmap(state):undefined},serverTime:Date.now()})
                }
                // The viewer already holds this revision. Preserve clock timing without rebuilding results.
                if(url.searchParams.get('after')===String(state.revision))return json({state:{revision:state.revision,replayStartAt:state.replayStartAt},serverTime:Date.now()})
                const {roundChart,replays,priorPoints,officialResults,testPools,testHandles,...visible}=state
                return json({state:{...visible,standings:broadcastStandings(state),music:broadcastMusic(state),results:broadcastResults(state),session:{...visible.session,replayRequests:[],viewerEligible:!!actor&&state.session.handles.includes(actor)}},serverTime:Date.now()})
            }
            if(!actor)return message(401,'Sign in required.')
            if(req.method==='POST'){
                if(actor!==TOURNAMENT_HOST_HANDLE)return message(403,'Host only.')
                try{
                    const b=await req.json<{edition:string;test?:boolean;testMode?:string;testHandles?:string[];testChart?:string;testPools?:LiveTestPools;kind?:string;group?:string}>()
                    if(typeof b.edition!=='string'||(b.testHandles!==undefined&&(!Array.isArray(b.testHandles)||b.testHandles.length>50||b.testHandles.some(h=>typeof h!=='string'||!/^\d{1,20}$/.test(h)))))return message(400,'Choose an edition and valid test handles.')
                    const editions=(await readChampionshipStore(env)).editions
                    let edition=editions.find(e=>e.code===b.edition||e.name.toUpperCase()===b.edition.trim().toUpperCase())
                    if(!edition)return message(404,'Edition unavailable. Select an existing edition.')
                    const test=b.test===true,recordingGroup=!test&&b.kind==='recording'?b.group:undefined
                    if(test?!id.startsWith('test-'):id!==(recordingGroup?recordingLiveId(edition.code,recordingGroup):editionLiveId(edition.code)))return message(400,'Invalid broadcast ID.')
                    const handles=test?[...new Set([actor,...(b.testHandles??[])])]:[]
                    const pools=test?normalizeLiveTestPools(b.testPools??(b.testChart?{group:[b.testChart],finals:[]}:defaultLiveTestPools)):undefined
                    if(pools){
                        edition=applyLiveTestPools(edition,pools)
                    }
                    if(test&&b.testChart?.trim()){
                        const link=new URL(b.testChart.trim().replace(/^sonolus:\/\//i,'https://'))
                        if(link.protocol!=='https:'||link.hostname!=='untitledcharts.com'||link.username||link.password||link.port||!/^\/(?:sonolus\/)?levels\/[\w.-]+\/?$/.test(link.pathname)||link.search||link.hash)return message(400,'Enter a public UntitledCharts level URL for the test.')
                        const chart=await resolveChampionshipChartMetadata({id:'G1',url:link.href,title:'Test chart',jacketUrl:''})
                        edition.groupStage={enabled:false,A:[chart],B:[]}
                    }
                    const plan=editionLivePlan(edition,actor,test,b.testMode??'edition',handles,recordingGroup)
                    const first=plan[0]!,r=championshipLiveRound(edition,first.stage,first.group,0,actor,test,handles)
                    const session={...r.session,public:!test&&!recordingGroup,recordingOnly:!!recordingGroup}
                    const roundChart=r.chart.url?await resolveChampionshipChartMetadata(r.chart):r.chart
                    if(r.session.stage==='ultimate')Object.assign(roundChart,{pickPool:livePickPool(editions,edition,r.session.roundLabel??r.session.round)})
                    if(test){
                        if(b.testMode==='finals-replay'||b.testMode==='edition-replay')session.mode='replay'
                        session.testViewers=handles
                        if(pools&&session.mode==='replay'){
                            const players=await testLeaderboardPlayers(roundChart.url,50)
                            session.handles=Object.keys(players);session.displayNames=players
                        }
                    }
                    const state=await stub.liveInitialize({...initialBroadcast(session,3600000,Date.now()),testPools:pools,testMode:b.testMode,testHandles:handles,durationKnown:false,plan,phaseIndex:0,presentation:livePresentation(edition,plan,test,recordingGroup),roundChart,roundEndsAt:r.endsAt,roundCount:r.roundCount,priorPoints:Object.fromEntries(session.handles.map(h=>[h,0]))},actor)
                    return json({state,serverTime:Date.now()},201)
                }catch(error){console.warn('Live initialization',error);return message(400,error instanceof Error?error.message:'Unable to initialize broadcast.')}
            }
            if(req.method==='PUT'){
                if(actor!==TOURNAMENT_HOST_HANDLE)return message(403,'Host only.')
                try{
                    const b=await req.json<{handle:string;page?:number;batch?:{handle:string;page?:number}[]}>()
                    if(Array.isArray(b.batch)){
                        const initial=await stub.liveRead(actor) as unknown as BroadcastState|null
                        if(!initial||!initial.roundChart?.url||initial.roundEndsAt===undefined||initial.session.mode!=='replay'||!['countdown','groups','delay-wait','song-pick','new-music','gameplay'].includes(initial.session.scene))return message(400,'Replay collection unavailable.')
                        const chart=initial.roundChart
                        const items=b.batch.filter(x=>initial.session.handles.includes(x.handle)&&!initial.session.replayExcluded?.includes(x.handle)).slice(0,3)
                        const results=await Promise.all(items.map(async item=>{
                            try{
                                let capture:ReplayCapture|undefined
                                const progress=await collectRoundReplay(initial.session,chart,item.handle,item.page??0,record=>{capture=record})
                                return {handle:item.handle,progress,snapshot:progress.replay?collectLiveReplay(progress.replay,capture):undefined,error:undefined as string|undefined}
                            }catch{return {handle:item.handle,error:'Replay collection failed. Refresh and retry.'}}
                        }))
                        for(const result of results){
                            if(!result.snapshot)continue
                            try{
                                const latest=await stub.liveRead(actor) as unknown as BroadcastState|null
                                if(!latest||latest.session.stage!==initial.session.stage||latest.session.group!==initial.session.group||latest.session.round!==initial.session.round||latest.roundChart?.url!==chart.url)throw Error('Round changed')
                                await stub.livePersistReplay(actor,latest.revision,result.snapshot)
                            }catch{result.error='Replay collection failed. Refresh and retry.'}
                        }
                        return json({results:results.map(({snapshot,...result})=>result),state:await stub.liveRead(actor),serverTime:Date.now()})
                    }
                    const state=await stub.liveRead(actor) as unknown as BroadcastState|null
                    if(!state||!state.roundChart||state.roundEndsAt===undefined||state.session.mode!=='replay'||!state.session.handles.includes(b.handle)||!['countdown','groups','delay-wait','song-pick','new-music','gameplay'].includes(state.session.scene))return message(400,'Replay collection unavailable.')
                    const chart=state.roundChart
                    if(!chart.url)return message(400,'No chart configured.')
                    let capture:ReplayCapture|undefined
                    const progress=await collectRoundReplay(state.session,chart,b.handle,b.page??0,record=>{capture=record})
                    if(progress.replay){
                        const snapshot=collectLiveReplay(progress.replay,capture)
                        // The director may change a scene while a leaderboard request is in flight.
                        // Retry only against the same chart/round, never attach to a later round.
                        let next
                        try{next=await stub.livePersistReplay(actor,state.revision,snapshot)}
                        catch(error){
                            const latest=await stub.liveRead(actor) as unknown as BroadcastState|null
                            if(!latest||latest.session.stage!==state.session.stage||latest.session.group!==state.session.group||latest.session.round!==state.session.round||latest.roundChart?.url!==chart.url||latest.revision===state.revision)throw error
                            next=await stub.livePersistReplay(actor,latest.revision,snapshot)
                        }
                        return json({progress,state:next,serverTime:Date.now()})
                    }
                    return json({progress,state,serverTime:Date.now()})
                }catch(error){console.warn('Live replay collection',error);const reason=error instanceof Error?error.message:''
                    const known=['Leaderboard unavailable.','Replay unavailable.','Replay owner could not be verified.','Replay belongs to another chart.','Replay data unavailable.','Replay result is incomplete or unsupported.','Replay resources unavailable.','Replay configuration unavailable.','Leaderboard replay changed before collection','Replay is too large.']
                    return message(409,known.includes(reason)?reason:'Replay collection failed. Refresh and retry.')}
            }
            if(req.method==='PATCH'){
                try{
                    const b=await req.json<{revision:number;command:BroadcastCommand}>()
                    if(!Number.isSafeInteger(b.revision)||!b.command)return message(400,'Invalid command.')
                    if(!['ultimate-pick','studio','playback','duration','advance','next-round','next-phase','qualification-countdown','qualification-seek','bed-fade','skip-intro','standings-seek','section-ready'].includes(b.command.type))return message(400,'Replay studio command required.')
                    if(actor!==TOURNAMENT_HOST_HANDLE)return message(403,'Host only.')
                    if(b.command.type==='ultimate-pick'){
                        const current=await stub.liveRead(actor) as unknown as BroadcastState|null
                        if(!current||current.session.stage!=='ultimate')return message(400,'Ultimate picker unavailable.')
                        const chart=current.roundChart
                        if(!chart?.url)return message(409,'No chart configured for this round.')
                        b.command.chart=chart
                    }
                    if(b.command.type==='next-round'||b.command.type==='next-phase'){
                        const current=await stub.liveRead(actor) as unknown as BroadcastState|null
                        if(!current)return message(404,'Broadcast unavailable.')
                        const s=current.session
                        const editions=(await readChampionshipStore(env)).editions
                        let edition=editions.find(e=>e.code===s.edition)
                        if(!edition)return message(404,'Edition unavailable.')
                        if(s.test&&current.testPools)edition=applyLiveTestPools(edition,current.testPools)
                        const phase=b.command.type==='next-phase'?current.plan?.[(current.phaseIndex??0)+1]:undefined
                        if(b.command.type==='next-phase'&&!phase)return message(409,'No remaining broadcast phase.')
                        const next=championshipLiveRound(edition,phase?.stage??s.stage,phase?.group??s.group??'',phase?0:Number(s.round.slice(1)),actor,s.test,current.testHandles??s.handles)
                        const roundChart=next.chart.url?await resolveChampionshipChartMetadata(next.chart):next.chart
                        if(next.session.stage==='ultimate')Object.assign(roundChart,{pickPool:livePickPool(editions,edition,next.session.roundLabel??next.session.round)})
                        if(s.test){
                            next.session.testViewers=current.testHandles??[actor]
                            if(!phase)next.session.mode='replay'
                            else if(current.testMode==='finals-replay'||current.testMode==='edition-replay')next.session.mode='replay'
                            if(current.testPools&&next.session.mode==='replay'){
                                const players=await testLeaderboardPlayers(roundChart.url,50)
                                next.session.handles=Object.keys(players);next.session.displayNames=players
                            }
                        }
                        const timing=!s.test&&!s.recordingOnly?await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main')).liveReadRoundTiming(next.session.edition,next.session.stage==='group'?next.session.group??'':next.session.stage,roundChart.id).catch(()=>undefined):undefined
                        b.command.next={...initialBroadcast({...next.session,public:s.public,recordingOnly:s.recordingOnly},3600000,Date.now()),durationKnown:false,replayStartAt:timing?timing.startedAt+900000:undefined,roundChart,roundEndsAt:next.endsAt,roundCount:next.roundCount}
                    }
                    if(b.command.type==='duration'){
                        delete b.command.replayStartAt
                        const current=await stub.liveRead(actor) as unknown as BroadcastState|null
                        if(current&&!current.session.test&&!current.session.recordingOnly&&current.roundChart?.url){
                            const timing=await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main')).liveReadRoundTiming(current.session.edition,current.session.stage==='group'?current.session.group??'':current.session.stage,current.roundChart.id).catch(()=>undefined)
                            if(timing)b.command.replayStartAt=timing.startedAt+900000
                            else{
                                const edition=(await readChampionshipStore(env)).editions.find(e=>e.code===current.session.edition)
                                const rows=edition?officialRoundPlays(edition,current.session,current.roundChart):[]
                                if(rows.length)b.command.replayStartAt=delayedReplayStart(rows,b.command.durationMs)
                            }
                        }
                    }
                    if(b.command.type==='studio'||b.command.type==='advance'){
                        // Never accept result data supplied by a client.
                        delete b.command.officialResults
                        if(b.command.type==='advance')delete b.command.allowIncomplete
                        if(b.command.type==='studio'&&b.command.action.type==='scene')delete b.command.action.allowIncomplete
                        if(b.command.type==='studio')delete b.command.phaseResults
                        const current=await stub.liveRead(actor) as unknown as BroadcastState|null
                        if(!current)return message(404,'Broadcast unavailable.')
                        if(!current.session.test&&current.roundChart?.url&&(b.command.type==='advance'||b.command.action.type==='scene')){
                            const edition=(await readChampionshipStore(env).catch(()=>undefined))?.editions.find(e=>e.code===current.session.edition)
                            const rows=edition?officialRoundPlays(edition,current.session,current.roundChart):[]
                            const scene=b.command.type==='studio'&&b.command.action.type==='scene'?b.command.action.scene:undefined
                            const groupReveal=current.session.mode==='replay'&&(b.command.type==='advance'?['new-music','delay-wait'].includes(current.session.scene):scene==='gameplay')
                            const timing=await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main')).liveReadRoundTiming(current.session.edition,current.session.stage==='group'?current.session.group??'':current.session.stage,current.roundChart.id).catch(()=>undefined)
                            const earliest=timing?timing.startedAt+900000:current.replayStartAt||delayedReplayStart(rows,current.timeline.durationMs)
                            const allowIncomplete=!current.session.recordingOnly&&!!earliest&&Date.now()+3000>=earliest
                            if(groupReveal&&!current.session.recordingOnly&&!allowIncomplete)return message(409,'Delayed replay has not reached its scheduled time.')
                            if(allowIncomplete&&groupReveal){if(b.command.type==='studio'&&b.command.action.type==='scene')b.command.action.allowIncomplete=true;else if(b.command.type==='advance')b.command.allowIncomplete=true}
                            if(scene==='phase-results'&&edition&&b.command.type==='studio')b.command.phaseResults=editionPhaseResults(edition,current.session,current.session.recordingOnly)
                            if(rows.length)b.command.officialResults=rows.map(r=>({handle:r.handle,pp:r.grade==='X'?0:r.points,perfect:r.perfect,great:r.great,good:r.good,bad:0,miss:r.miss,combo:r.combo,grade:r.grade}))
                        }
                    }
                    const state=await stub.liveChange(actor,b.revision,b.command) as unknown as BroadcastState
                    if(actor===state.session.host)return json({state:{...state,session:{...state.session,viewerEligible:state.session.test||state.session.handles.includes(actor)},standings:broadcastStandings(state),music:broadcastMusic(state),results:broadcastResults(state)},serverTime:Date.now()})
                    const {roundChart,replays,priorPoints,officialResults,...visible}=state
                    return json({state:{...visible,standings:broadcastStandings(state),music:broadcastMusic(state),results:broadcastResults(state),session:{...visible.session,replayRequests:[],viewerEligible:!!actor&&state.session.handles.includes(actor)}},serverTime:Date.now()})
                }catch(error){return message(409,error instanceof Error?error.message:'Command rejected. Refresh broadcast state.')}
            }
            return message(405,'Method not allowed.')
        }

        if(path==='/api/championship/spotlight-vote'){
            const user=await effectiveWebsiteUser(req,env)
            if(!user)return message(401,'Sign in to vote.')
            if(!user.handle||user.handle===user.discordId)return message(403,'Spotlight voting requires a Sonolus account.')
            const admin=user.handle===TOURNAMENT_HOST_HANDLE
            const code=url.searchParams.get('edition')||''
            const edition=(await readChampionshipStore(env)).editions.find(e=>e.code===code&&e.active)
            if(!edition)return message(404,'Edition not found.')
            const writer=env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('spotlight-voting'))
            const end=Date.parse(edition.periods.spotlight.endsAt)
            const open=Date.now()<end+3*86400000&&(admin||(Number.isFinite(end)&&Date.now()>=end))
            const voter='sonolus:'+user.handle
            const legacyVoter=user.discordId||''
            const headers={'Cache-Control':'private, no-store'}
            if(req.method==='GET')return Response.json({open,choices:await writer.spotlightBallot(code,voter,undefined,admin,legacyVoter)}, {headers})
            if(req.method!=='POST'||req.headers.get('Origin')!==url.origin)return message(403,'Invalid voting request.')
            if(!open)return message(403,'Voting has not opened.')
            let body:any;try{body=await req.json()}catch{return message(400,'Invalid ballot.')}
            const ids=body?.ids
            if(!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'))return message(400,'Choose up to three distinct submissions.')
            const charts=ids.map(id=>(edition.spotlightSubmissions||[]).find(c=>c.id===id))
            if(charts.some(c=>!c))return message(400,'Unknown submission.')
            try{
                const choices:{id:string;points:number;weight:number}[]=[]
                for(let i=0;i<ids.length;i++){
                    const chart=charts[i]!
                    let weight=1
                    if(!admin){
                        for(const link of new Set([chart.url,...(chart.alternateUrls||[]),...(chart.alternateCharts||[]).map(c=>c.url)])){
                            if(link&&await spotlightLeaderboardMember(link,user.handle)){weight=2;break}
                        }
                    }
                    choices.push({id:chart.id,points:([[],[39],[26,13],[20,11,8]][ids.length])[i],weight})
                }
                return Response.json({open,choices:await writer.spotlightBallot(code,voter,choices,admin,legacyVoter)},{headers})
            }catch{return message(503,'Leaderboard verification unavailable. Try again later.')}
        }

        if(path==='/api/championship/spotlight-results'&&req.method==='GET'){
            const viewer=await effectiveWebsiteUser(req,env)
            const admin=viewer?.handle===TOURNAMENT_HOST_HANDLE
            const code=url.searchParams.get('edition')||''
            const edition=(await readChampionshipStore(env)).editions.find(e=>e.code===code)
            if(!edition)return message(404,'Edition not found.')
            const published=Date.now()>=Date.parse(edition.periods.spotlight.endsAt)+3*86400000
            if(!admin&&!published)return message(403,'Results not published.')
            const writer=env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('spotlight-voting'))
            const totals=await writer.spotlightTotals(code)
            if(!admin){
                const handle=viewer?.handle&&viewer.handle!==viewer.discordId?viewer.handle:''
                const results=visibleSpotlightScores(edition.spotlightSubmissions||[],totals,handle)
                return Response.json({results,published},{headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}})
            }
            const voters=admin?(await readUserDirectory(env)).users:[]
            const results=(edition.spotlightSubmissions||[]).map(chart=>({id:chart.id,title:chart.title,score:totals.find(row=>row.id===chart.id)?.score||0,points:(totals.find(row=>row.id===chart.id)?.votes||[]).reduce((sum,v)=>sum+v.points*v.weight,0),votes:admin?(totals.find(row=>row.id===chart.id)?.votes||[]).map(v=>({...v,displayName:voters.find(u=>v.voter.startsWith('sonolus:')?u.handle===v.voter.slice(8):u.discordId===v.voter||u.handle===v.voter)?.displayName||'Unknown user'})):[]})).sort((a,b)=>b.score-a.score)
            return Response.json({results,published},{headers:{'Cache-Control':'private, no-store'}})
        }

        if (path === '/api/championship/revision' && req.method === 'GET') {
            const writer = env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main'))
            return json({revision:await writer.resultsRevision()})
        }

        if (path === '/api/championship' && req.method === 'GET') {
            const store = await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main')).publicSheetSnapshot()
            const directory = await readUserDirectory(env)
            const names = new Map(directory.users.map(user => [user.handle, user.displayName]))
            const isSpoilerAdmin = await isWebsiteAdmin(req, env)
            const currentSession = await sessionOf(req, env, url)
            const currentHandle = (await effectiveWebsiteUser(req,env))?.handle ?? currentSession?.user?.handle ?? ''
            const now = Date.now()
            const metadataBudget=championshipMetadataBudget(env,url)
            const editions = await Promise.all(store.editions.filter(edition => edition.active).map(async edition => {
                const periods = edition.periods || {} as any
                const testGroup = (id: string) => /^(XX!|XX!L)$/i.test(id)
                const groups = (edition.groups || []).filter(group => !testGroup(group.id))
                const ownGroup = edition.participants.find(p => p.handle === currentHandle)?.groupId
                const visibleGroups = edition.groups.filter(g => isSpoilerAdmin || !testGroup(g.id) || g.id === ownGroup)
                const groupEnds = groups.map(group => {
                    const period = group.period || periods.groups?.[group.id]
                    const end = Date.parse(period?.endsAt || '')
                    return Number.isFinite(end) ? end : NaN
                }).filter(Number.isFinite)
                const groupPhaseEnd = groups.length === 0
                    ? Infinity
                    : groupEnds.length === groups.length
                        ? Math.max(...groupEnds) + 30 * 60 * 1000
                        : Infinity
                const groupPhaseEnded = now >= groupPhaseEnd
                const qualificationStart = Date.parse(periods.qualification?.startsAt || '')
                const qualificationEnd = Date.parse(periods.qualification?.endsAt || '')
                const qualificationStarted = Number.isFinite(qualificationStart) && now >= qualificationStart
                const qualificationEnded = Number.isFinite(qualificationEnd) && now >= qualificationEnd
                const finalsEndTimes = [periods.finals?.endsAt, periods.finals?.middleBracket?.endsAt, periods.finals?.lowerBracket?.endsAt]
                    .map(value => Date.parse(value || ''))
                    .filter(Number.isFinite)
                const finalsMoment = finalsEndTimes.length ? Math.max(...finalsEndTimes) : NaN
                const finalsEnded = Number.isFinite(finalsMoment) && now >= finalsMoment
                const ultimateEdition = (/\bULTIMATE\b/i.test(String(edition.name || '')) && /20\d{2}/.test(String(edition.name || ''))) || String(edition.theme || '').trim().toUpperCase() === 'ULTIMATE'
                const spotlightStart = Date.parse(periods.spotlight?.startsAt || '')
                const earlySlots=spotlightSlots(periods.spotlight?.endsAt||'',now,ultimateEdition,!!edition.qualification?.B?.length)
                const themeVisible = isSpoilerAdmin || (Number.isFinite(spotlightStart) && now >= spotlightStart)
                const view = qualificationView(edition,currentHandle,isSpoilerAdmin,qualificationEnded)
                const publicEdition: any = {
                    ...edition,
                    theme: themeVisible ? edition.theme : '',
                    rounds: isSpoilerAdmin ? edition.rounds : edition.rounds
                        .filter(row => row.group !== 'Q' && (!testGroup(row.group) || ownGroup === row.group))
                        .filter(row => groups.some(group=>group.id===row.group) ? groupPhaseEnded : finalsEnded),
                    groups: visibleGroups,
                    periods: {...periods, groups: Object.fromEntries(Object.entries(periods.groups || {}).filter(([id]) => isSpoilerAdmin || !testGroup(id) || id === ownGroup))},
                    chartVisibility: {
                        qualification: isSpoilerAdmin || qualificationStarted,
                        spotlightSlots: earlySlots,
                        groupStage: isSpoilerAdmin || groupPhaseEnded,
                        finals: isSpoilerAdmin || finalsEnded,
                    },
                    qualificationCounts: view.counts,
                    participants: view.participants.map(participant => ({
                        ...participant,
                        groupId: !isSpoilerAdmin && testGroup(participant.groupId) && participant.handle !== currentHandle ? '' : participant.groupId,
                        displayName: names.get(participant.handle) || participant.displayName || participant.handle,
                        results: isSpoilerAdmin ? participant.results : participant.results.filter(result => {
                            if (result.phase === 'qualification') return qualificationEnded
                            if (result.phase === 'group') return groupPhaseEnded
                            if (result.phase === 'finals') return finalsEnded
                            return false
                        }),
                    })),
                }
                const hideSet = (set: any[],visible=0) => (set || []).map((chart, index) => index<visible?chart:({
                    id: 'hidden-chart-' + (index + 1),
                    url: '',
                    title: '',
                    jacketUrl: '',
                }))
                if (!isSpoilerAdmin) {
                    if (!qualificationStarted) {
                        publicEdition.qualification = {
                            ...edition.qualification,
                            A: hideSet(edition.qualification?.A,earlySlots),
                            B: hideSet(edition.qualification?.B,earlySlots),
                        }
                    }
                    if (!groupPhaseEnded) {
                        publicEdition.groupStage = {
                            ...edition.groupStage,
                            A: hideSet(edition.groupStage?.A),
                            B: hideSet(edition.groupStage?.B),
                        }
                    }
                    if (!finalsEnded) {
                        publicEdition.finalsCharts = {
                            ...edition.finalsCharts,
                            standard: hideSet(edition.finalsCharts?.standard),
                            upper: hideSet(edition.finalsCharts?.upper),
                            middle: hideSet(edition.finalsCharts?.middle),
                            lower: hideSet(edition.finalsCharts?.lower),
                        }
                    }
                }
                const resolveSet = async (set: any[]) => Promise.all((set || []).map(chart =>
                    chart.url && (!chart.title||chart.isPlus===undefined||chart.alternateCharts?.some((alt:any)=>alt.url&&alt.isPlus===undefined)) ? resolveChampionshipChartMetadata(chart,metadataBudget) : chart,
                ))
                publicEdition.spotlightSubmissions = themeVisible ? await resolveSet(edition.spotlightSubmissions||[]) : []
                if (publicEdition.qualification) {
                    publicEdition.qualification = {
                        ...publicEdition.qualification,
                        A: await resolveSet(publicEdition.qualification.A),
                        B: await resolveSet(publicEdition.qualification.B),
                    }
                }
                if (publicEdition.groupStage) {
                    publicEdition.groupStage = {
                        ...publicEdition.groupStage,
                        A: await resolveSet(publicEdition.groupStage.A),
                        B: await resolveSet(publicEdition.groupStage.B),
                    }
                }
                if (publicEdition.finalsCharts) {
                    publicEdition.finalsCharts = {
                        ...publicEdition.finalsCharts,
                        standard: await resolveSet(publicEdition.finalsCharts.standard),
                        upper: await resolveSet(publicEdition.finalsCharts.upper),
                        middle: await resolveSet(publicEdition.finalsCharts.middle),
                        lower: await resolveSet(publicEdition.finalsCharts.lower),
                    }
                }
                return publicEdition
            }))
            return new Response(JSON.stringify({updatedAt:store.updatedAt,editions}),{headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','Vary':'Cookie'}})
        }

        if (path === '/api/admin/championship/chart-metadata' && req.method === 'POST') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const body=await req.json().catch(()=>null) as {urls?:unknown[]}|null
            if(!Array.isArray(body?.urls)||body.urls.length>12||body.urls.some(url=>typeof url!=='string'||url.length>1000))return message(400,'Invalid chart metadata batch.')
            const budget=championshipMetadataBudget(env,url,true),charts=[]
            for(const chartUrl of new Set(body.urls as string[])) charts.push(await resolveChampionshipChartMetadata({url:chartUrl},budget))
            return json({charts})
        }

        if (path === '/api/admin/championship/chart-preview' && req.method === 'POST') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid chart URL.') }
            const url = String(body?.url ?? '').trim()
            if (!url || url.length > 1000) return message(400, 'A valid chart URL is required.')
            const chart = await resolveChampionshipChartMetadata({ id: 'chart-preview', url: url },championshipMetadataBudget(env,new URL(req.url)))
            const resolved = Boolean(chart?.title && chart?.jacketUrl)
            return json({ chart, resolved })
        }

        if (path === '/api/admin/championship' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            return json(await readChampionshipStore(env))
        }

        if (path === '/api/admin/championship/qualification-chart' && req.method === 'DELETE') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')

            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid qualification chart removal request.') }

            const editionCode = String(body?.editionCode ?? '').trim().toUpperCase()
            const set = body?.set === 'A' || body?.set === 'B' ? body.set : null
            const index = body?.index

            if (!/^[A-Z][A-Z0-9]{1,7}$/.test(editionCode) || !set || !Number.isInteger(index) || index < 0 || index >= 6) {
                return message(400, 'A valid edition, chart set and qualification slot are required.')
            }

            try {
                const store = await removeChampionshipQualificationChart(env, editionCode, set, index)
                return json({ ok: true, ...store })
            } catch (error) {
                return message(503, error instanceof Error ? error.message : 'Could not remove the qualification chart.')
            }
        }

        if (path === '/api/admin/championship' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid Championship data.') }
            if (!Array.isArray(body?.editions)) return message(400, 'An editions array is required.')
            const store = normalizeChampionshipStore(body)
            if (store.editions.length !== body.editions.length) return message(400, 'Some editions have invalid or duplicate codes.')
            const baseUpdatedAt = typeof body.updatedAt === 'string' ? body.updatedAt : ''
            try {
                const budget={remaining:12}
                for (const edition of store.editions) {
                    if (body.metadataRefreshed===true||budget.remaining<=0||!edition.active) continue
                    const end = Date.parse(edition.periods.finals.endsAt || '')
                    if (Number.isFinite(end) && end <= Date.now()) continue
                    await refreshEditionChartMetadata(edition,budget)
                }
                const saved=await writeChampionshipStore(env, store, baseUpdatedAt, Array.isArray(body.qualificationCorrections) ? body.qualificationCorrections : [])
                let warning=''
                const songs=saved.editions.filter(ed=>ed.active).flatMap(ed=>[
                    ...ed.qualification.A,...ed.qualification.B,...(ed.spotlightSubmissions??[])
                ]).filter(song=>song.alternateCharts?.length&&song.url.startsWith('https://untitledcharts.com/'))
                if(songs.length&&env.CUSTOM_EDITOR&&!body.resultsOnly){
                    try{
                        await env.CUSTOM_EDITOR.get(env.CUSTOM_EDITOR.idFromName('admin-custom-editor')).syncAlternates(songs)
                        spotlightRows.delete(env)
                    }catch(error){
                        console.error('Alternate chart registration failed',error)
                        warning='Championship saved. Some alternate difficulties could not be synced. Save the edition again to retry.'
                    }
                }
                return json({ok:true,...saved,warning})
            }
            catch (error) {
                const text = error instanceof Error ? error.message : 'Could not save Championship data.'
                return message(text.includes('CONFLICT') ? 409 : 503, text)
            }
        }

        if (path === '/api/admin/sheets/status' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            try {
                const championship = await readChampionshipStore(env)
                const directory = await readUserDirectory(env)
                const chartCount = championship.editions.reduce((sum, edition) =>
                    sum + edition.qualification.A.length + edition.qualification.B.length +
                    edition.groupStage.A.length + edition.groupStage.B.length +
                    edition.finalsCharts.standard.length + edition.finalsCharts.upper.length +
                    edition.finalsCharts.middle.length + edition.finalsCharts.lower.length, 0)
                const participantCount = championship.editions.reduce((sum, edition) => sum + edition.participants.length, 0)
                const resultCount = championship.editions.reduce((sum, edition) =>
                    sum + edition.participants.reduce((count, participant) => count + participant.results.length, 0), 0)
                const qualificationScoreCount = championship.editions.reduce((sum, edition) =>
                    sum + edition.participants.reduce((count, participant) => count + participant.qualificationScores.length, 0), 0)
                return json({
                    storage: 'google-sheets',
                    spreadsheetId: CHAMPIONSHIP_SPREADSHEET_ID,
                    spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/' + CHAMPIONSHIP_SPREADSHEET_ID + '/edit',
                    editions: championship.editions.length,
                    charts: chartCount,
                    participants: participantCount,
                    results: resultCount,
                    qualificationScores: qualificationScoreCount,
                    users: directory.users.length,
                })
            } catch (error) {
                return message(503, error instanceof Error ? error.message : 'Google Sheets storage check failed.')
            }
        }

        if(path==='/api/admin/user-edit'&&req.method==='PUT'){
            if(!await isWebsiteAdmin(req,env)||req.headers.get('Origin')!==url.origin)return message(403,'Administrator only.')
            const oldHandle=url.searchParams.get('handle')||''
            let body:any;try{body=await req.json()}catch{return message(400,'Invalid user data.')}
            if(!/^[0-9]{1,24}$/.test(oldHandle)||!/^[0-9]{1,24}$/.test(String(body?.handle||''))||body?.discordId&&!/^[0-9]{1,32}$/.test(String(body.discordId)))return message(400,'Invalid handle or Discord UID.')
            if(oldHandle===TOURNAMENT_HOST_HANDLE&&String(body.handle)!==oldHandle||oldHandle!==TOURNAMENT_HOST_HANDLE&&String(body.handle)===TOURNAMENT_HOST_HANDLE)return message(403,'The host handle cannot be changed.')
            try{const user=await env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('user-directory')).directoryEdit(oldHandle,body);return json({user})}catch(error){return message(409,error instanceof Error?error.message:'Unable to edit user.')}
        }
        if(path==='/api/admin/user-live-card'){
            if(!await isWebsiteAdmin(req,env))return message(403,'Administrator only.')
            const handle=url.searchParams.get('handle')||''
            if(!/^[0-9]{1,24}$/.test(handle)||!(await readUserDirectory(env)).users.some(u=>u.handle===handle))return message(404,'User unavailable.')
            if(!env.COMMUNITY_BUCKET)return message(503,'Profile storage unavailable.')
            const account=await readPersonalAccount(env,handle)
            const details=()=>({hasArt:!!account.resultArt,artCharacter:account.resultArtCharacter||null,artCard:account.resultArtCard||null,card:broadcastCard(account.liveCard)})
            if(req.method==='GET')return json(details())
            if(req.method!=='PUT')return message(405,'Method not allowed.')
            if(req.headers.get('Origin')!==url.origin)return message(403,'Invalid origin.')
            let body:any
            try{body=await req.json()}catch{return message(400,'Invalid card selection.')}
            if(!body||!Object.hasOwn(body,'card'))return message(400,'Choose a card or remove it.')
            if(body.card===null){delete account.liveCard}
            else{
                const selection=broadcastCard(body.card)
                if(!selection)return message(400,'Choose a released Project SEKAI 2★ or Hololive 3★ card.')
                account.liveCard=selection
            }
            await env.COMMUNITY_BUCKET.put('personal/'+handle+'/profile.json',JSON.stringify(account),{httpMetadata:{contentType:'application/json'}})
            return json(details())
        }

        if (path === '/api/admin/users' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            const stored = await readUserDirectory(env)
            return json({ users: stored.users })
        }

        if (path === '/api/admin/users' && req.method === 'POST') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid user data.') }
            const handle = String(body?.handle ?? '').trim()
            if (!/^[0-9]{1,24}$/.test(handle)) return message(400, 'Invalid Sonolus handle.')
            const name = typeof body.displayName === 'string' ? body.displayName.trim() : ''
            try {
                const directory = env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('user-directory'))
                const user = await directory.directoryRegister('sonolus', handle, name)
                return json({ user })
            } catch (error) { return message(409, error instanceof Error ? error.message : 'Could not add user.') }
        }

        if (path === '/api/admin/users' && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid user directory data.') }
            if (!Array.isArray(body?.users)) return message(400, 'A users array is required.')
            const directory = normalizeUserDirectory({ users: body.users })
            if (directory.users.length !== body.users.length) return message(400, 'Some users have invalid or duplicate handles or Discord IDs.')
            try {
                const saved = await writeUserDirectory(env, directory)
                const registered = saved.users.filter(user => user.rankedMatch && user.discordId && user.handle!==user.discordId).map(user => ({ handle: user.handle, discordId: user.discordId }))
                return json({ ok: true, users: saved.users, registeredUsers: registered })
            } catch (error) { return message(503, error instanceof Error ? error.message : 'Could not save user directory.') }
        }

        if (path === '/api/pp/calculate' && req.method === 'POST') {
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid PP input.') }
            const keys = ['rating', 'noteCount', 'great', 'good', 'bad', 'miss', 'combo']
            if (keys.some(key => !Number.isFinite(Number(body?.[key])))) return message(400, 'All numeric fields are required.')
            const result = calculatePP({ rating: Number(body.rating), noteCount: Number(body.noteCount), ...(body.perfect !== undefined && body.perfect !== '' ? { perfect: Number(body.perfect) } : {}), great: Number(body.great), good: Number(body.good), bad: Number(body.bad), miss: Number(body.miss), combo: Number(body.combo), difficulty: String(body.difficulty ?? 'MASTER') })
            if (!result.pp && (Number(body.noteCount) <= 0 || Number(body.combo) > Number(body.noteCount))) return message(400, 'Check note count and max combo.')
            return json(result)
        }

        if (path === '/api/admin/login' && req.method === 'POST') return message(410,'Sign in with Discord.')

        if (path === '/api/admin/session' && req.method === 'GET') {
            const session = await websiteAdminSession(req, env)

            if (!session) return message(401, 'Not authenticated.')

            return json({ ok: true, handle: session.handle })
        }

        if (path === '/api/admin/logout' && req.method === 'POST') {
            return json({ ok: true })
        }

        if (path === '/api/admin/rooms' && req.method === 'GET') {
            if (!(await isWebsiteAdmin(req, env))) return message(403, 'Administrator only.')
            return json({rooms:await roomItems(env,null,true)})
        }

        if (path === '/api/site' && req.method === 'GET') {
            const settings = await readSiteConfig(env)

            const [rooms, allPosts] = await Promise.all([
                roomItems(env, null).catch(() => []),
                lobby(env).listPosts().catch(() => []),
            ])

            const posts = sortPostsPinnedFirst(allPosts)
                .slice(0, 100)
                .map((post) => ({
                    id: post.item.name,
                    title: post.item.title,
                    author: post.item.author,
                    time: post.item.time,
                    category: post.category,
                    description: post.description,
                    pinned: post.pinned,
                    image: post.webImage?.url ?? null,
                }))

            return json({
                settings,
                rooms,
                posts,
            })
        }

        if (path === '/api/site' && req.method === 'POST') {
            const expectedKey = env.RANKING_ADMIN_KEY
            const receivedKey = req.headers.get('Authorization') ?? ''
            const authenticated = await isWebsiteAdmin(req, env)

            if (!authenticated && (
                !expectedKey ||
                receivedKey !== `Bearer ${expectedKey}`
            )) {
                return message(403, 'Invalid or missing admin key.')
            }

            let body: unknown

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid site settings.')
            }

            const settings = normalizeSiteConfig(body)
            const bucket = communityBucket(env)

            if (!bucket) {
                return message(503, 'The community storage bucket is unavailable.')
            }

            await bucket.put(
                'site/config.json',
                JSON.stringify(settings),
                {
                    httpMetadata: {
                        contentType: 'application/json',
                    },
                },
            )

            return json({
                ok: true,
                settings,
            })
        }

        if (path === '/api/posts' && req.method === 'GET') {
            const posts = sortPostsPinnedFirst(await lobby(env).listPosts())

            return json({
                posts: posts.map((post) => ({
                    id: post.item.name,
                    title: post.item.title,
                    author: post.item.author,
                    time: post.item.time,
                    category: post.category,
                    description: post.description,
                    pinned: post.pinned,
                    image: post.webImage?.url ?? null,
                })),
            })
        }

        if (path === '/api/posts' && req.method === 'POST') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            let body: any

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post data.')
            }

            const category = parseCategoryString(body?.category)
            const title = String(body?.title ?? '').trim()
            const description = String(body?.description ?? '').trim()

            if (!category) return message(400, 'Invalid category.')
            if (!title || !description) {
                return message(400, 'A title and description are required.')
            }
            if (title.length > 100 || description.length > 2000) {
                return message(400, 'Post content is too long.')
            }

            const name = randomId(12)

            const post = await lobby(env).createPost({
                category,
                item: {
                    name,
                    version: 1,
                    title,
                    time: Date.now(),
                    author: 'XX! Championship',
                    tags: [],
                },
                description,
                uploadKey: '',
                thumbnailHash: '',
                likes: [],
                comments: [],
                pinned: false,
            })

            return json({
                ok: true,
                post: {
                    id: post.item.name,
                    title: post.item.title,
                    category: post.category,
                    description: post.description,
                    time: post.item.time,
                    image: post.webImage?.url ?? null,
                },
            })
        }

        const websitePostPath = path.match(/^\/api\/posts\/([\w-]+)$/)

        if (websitePostPath && req.method === 'PATCH') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const name = websitePostPath[1]!
            const post = await lobby(env).getPost(name)

            if (!post) return message(404, 'Post not found.')

            let body: any

            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post data.')
            }

            const title = String(body?.title ?? post.item.title).trim()
            const description = String(body?.description ?? post.description).trim()
            const category = body?.category === undefined
                ? post.category
                : parseCategoryString(body.category)

            if (!category) return message(400, 'Invalid category.')
            if (!title || !description) {
                return message(400, 'A title and description are required.')
            }
            if (title.length > 100 || description.length > 2000) {
                return message(400, 'Post content is too long.')
            }

            const updated = await lobby(env).createPost({
                ...post,
                category,
                item: {
                    ...post.item,
                    title,
                },
                description,
            })

            return json({
                ok: true,
                post: {
                    id: updated.item.name,
                    title: updated.item.title,
                    category: updated.category,
                    description: updated.description,
                    time: updated.item.time,
                    image: updated.webImage?.url ?? null,
                },
            })
        }

        if (websitePostPath && req.method === 'DELETE') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const removed = await lobby(env).removePost(websitePostPath[1]!)

            if (!removed) return message(404, 'Post not found.')

            return json({ ok: true })
        }

        const websitePostImagePath = path.match(/^\/api\/posts\/([\w-]+)\/image$/)

        if (websitePostImagePath && req.method === 'GET') {
            const post = await lobby(env).getPost(websitePostImagePath[1]!)

            if (!post?.webImage?.key) return new Response(null, { status: 404 })

            const bucket = communityBucket(env)

            if (!bucket) return message(503, 'Community storage is unavailable.')

            const object = await bucket.get(post.webImage.key)

            if (!object) return new Response(null, { status: 404 })

            return new Response(object.body, {
                headers: {
                    'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
                    'Cache-Control': 'public, max-age=3600',
                    'X-Content-Type-Options': 'nosniff',
                },
            })
        }

        if (websitePostImagePath && req.method === 'PUT') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const contentType = (req.headers.get('Content-Type') ?? '')
                .split(';')[0]!
                .trim()
                .toLowerCase()

            if (!['image/png', 'image/jpeg', 'image/webp'].includes(contentType)) {
                return message(400, 'Only PNG, JPEG and WebP images are supported.')
            }

            const bytes = await req.arrayBuffer()

            try {
                const image = await lobby(env).setPostWebImage(
                    websitePostImagePath[1]!,
                    bytes,
                    contentType,
                )

                if (!image) return message(404, 'Post not found.')

                return json({ ok: true, image: image.url })
            } catch (error) {
                return message(
                    400,
                    error instanceof Error ? error.message : 'Image upload failed.',
                )
            }
        }

        if (websitePostImagePath && req.method === 'DELETE') {
            if (!(await isWebsiteAdmin(req, env))) {
                return message(403, 'Administrator only.')
            }

            const deleted = await lobby(env).deletePostWebImage(websitePostImagePath[1]!)

            if (!deleted) return message(404, 'Image not found.')

            return json({ ok: true })
        }

        if (path === '/api/best-performances' && req.method === 'GET') {
    const season = url.searchParams.get('season') || undefined

    if (season && !seasonById(season)) {
        return message(400, 'Invalid season; example: 2027-WINTER.')
    }

    const requestedHandle = url.searchParams.get('handle')?.trim() || ''
    const discordId = url.searchParams.get('discordId')?.trim() || ''

    if (requestedHandle && !/^\d+$/.test(requestedHandle)) {
        return message(400, 'Invalid handle.')
    }

    const handle = requestedHandle ||
        (discordId ? handleForDiscordId(discordId, await readRegisteredUsers(env)) : null)

    if (!handle) {
        return message(
            404,
            'No handle is linked to this discord account. Register on https://discord.com/channels/1434551827017371720/1569643287567015967/1576194473782681630',
        )
    }

    try {
        const result = await rankingStub(env).bestPerformances(handle, season)

        if (!result) {
            return message(404, 'No ranked performances found for this user.')
        }

        return json(result)
    } catch (error) {
        console.error('[Ranking] Best performances read failed:', error)
        return message(503, 'Best performances temporarily unavailable.')
    }
        }

        if (path === '/api/ranked/seasons' && req.method === 'GET') {
    return json({ seasons: await rankingStub(env).availableSeasons() });
        }

        if ((path === '/api/ranked' || path === '/api/top-performance') && req.method === 'GET') {
            const season = url.searchParams.get('season') || undefined
            if (season && !seasonById(season)) return message(400, 'Invalid season; example: 2027-WINTER.')
            const page = Math.max(1, Math.min(10000, Math.trunc(Number(url.searchParams.get('page'))) || 1))
            const handle = url.searchParams.get('handle')?.trim() || undefined
            if (handle && !/^\d+$/.test(handle)) return message(400, 'Invalid handle.')
            const generationValue = url.searchParams.get('generation')
            const generation = generationValue === null ? undefined : Number(generationValue)
            if (generation !== undefined && (!Number.isSafeInteger(generation) || generation < 0)) return message(400, 'Invalid generation.')
            try {
                return json(path === '/api/ranked'
                    ? await rankingStub(env).leaderboard(season, page, generation)
                    : await rankingStub(env).topPerformances(season, page, handle, generation))
            } catch (error) {
                console.error('[Ranking] Read failed:', error)
                return message(503, 'Ranking temporarily unavailable.')
            }
        }
        
        // Browser entry point: use /ranked/refresh#YOUR_KEY or open it and enter the key.
        if ((path === '/ranked/refresh' || path === '/api/ranked/reset') && req.method === 'GET') {
            return new Response(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>XX! Ranked reset</title><body style="background:#111;color:#eee;font:16px system-ui;padding:24px">
<h1>XX! Ranked reset</h1><p id="status">Preparing reset...</p><script>
(async () => {
    const status = document.getElementById('status');
    try {
        const fragment = location.hash.slice(1);
        history.replaceState(null, '', location.pathname);
        const key = fragment ? decodeURIComponent(fragment) : prompt('Enter RANKING_ADMIN_KEY');
        if (!key) { status.textContent = 'Cancelled.'; return; }
        if (!fragment && !confirm('Reset the current season? Existing scores will be archived.')) {
            status.textContent = 'Cancelled.'; return;
        }
        const response = await fetch('/api/ranked/reset', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirm: 'RESET' })
        });
        const data = await response.json();
        status.textContent = response.ok
            ? 'Reset complete: ' + data.season.label + ' | Archive generation ' + data.previousGeneration + ' | New generation ' + data.generation
            : 'Error ' + response.status + ': ' + (data.message || 'Reset failed.');
    } catch (error) { status.textContent = 'Reset failed: ' + error.message; }
})();
</script></body></html>`, {
                headers: { 'Content-Type': 'text/html;charset=UTF-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'" },
            })
        }
        if ((path === '/ranked/refresh' || path === '/api/ranked/reset') && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            const authorized = session?.user.handle === TOURNAMENT_HOST_HANDLE || Boolean(env.RANKING_ADMIN_KEY && req.headers.get('Authorization') === 'Bearer ' + env.RANKING_ADMIN_KEY)
            if (!authorized) return message(403, 'Administrator only.')
            let body: any
            try { body = await req.json() } catch { return message(400, 'Invalid JSON.') }
            if (body?.confirm !== 'RESET') return message(400, 'Set confirm to RESET.')
            return json(await rankingStub(env).resetCurrentSeason())
        }
        
                if (path === '/refresh' || path === '/admin/refresh') {
            if (
                !env.RANKING_ADMIN_KEY ||
                req.headers.get('Authorization') !== `Bearer ${env.RANKING_ADMIN_KEY}`
            ) {
                return message(403, 'Administrator only.')
            }

            const part = url.searchParams.get('part')

            if (part === 'catalog' && req.method === 'POST') {
                const response=await storeCatalog(req,env.SONOLUS_ASSETS_BUCKET)
                if(response.ok)await rankingStub(env).refreshRatings()
                return response
            }
            if(part==='chart-preview'){
                if(req.method==='GET')return previewJobs(env.SONOLUS_ASSETS_BUCKET)
                if(req.method==='POST')return storePreview(req,env.SONOLUS_ASSETS_BUCKET)
                return new Response(null,{status:405})
            }
            if (part === 'prepare') {
                if (req.method === 'POST') {
                    try {
                        const rows = await storeRankedMetadataRows(env, await req.json())
                        return json({ok:true,part,rows})
                    } catch (error) {
                        console.error('[Refresh] Metadata upload failed:',error)
                        return message(400,'Invalid or unavailable ranked metadata.')
                    }
                }
                const summary = await refreshDailyAssets(env, {
                    type: 'prepare',
                })

                return json({
                    ok: summary.errors.length === 0,
                    part,
                    ...summary,
                })
            }

            if (part === 'custom') {
                const summary = await refreshDailyAssets(env, {
                    type: 'custom',
                    spotlight:new Set([...((await releasedSongs(env)).values())].flatMap(song=>Object.entries(song).filter(([k])=>k.endsWith('LevelLink')).map(([,v])=>v.replace(/\/+$/,'')))),
                })

                return json({
                    ok: summary.errors.length === 0,
                    part,
                    ...summary,
                })
            }

            if (part === 'official') {
                const tier = url.searchParams.get('tier') as RankedTier | null

                const validTiers: RankedTier[] = [
                    'master',
                    'diamond',
                    'platinum',
                    'gold',
                    'silver',
                    'bronze',
                    'beginner',
                ]

                if (!tier || !validTiers.includes(tier)) {
                    return message(400, 'Invalid or missing ranked tier.')
                }

                const summary = await refreshDailyAssets(env, {
                    type: 'official',
                    tier,
                })

                return json({
                    ok: summary.errors.length === 0,
                    part,
                    ...summary,
                })
            }

            if (part === 'lobby') {
                try {
                    await lobby(env).syncAllToR2()
                    return json({ ok: true, part })
                } catch (error) {
                    console.error('[Refresh] Lobby sync failed:', error)
                    return message(500, 'Lobby synchronization failed.')
                }
            }

            return message(
                400,
                'Specify part=prepare, part=custom, part=official&tier=..., or part=lobby.',
            )
        }

        const ws = path.match(/^\/ws\/([\w-]+)$/)

        if (ws) {
            const token =
                req.headers.get('Sonolus-Room-Session') ??
                (isDevSkipSignature(env)
                    ? url.searchParams.get('session')
                    : null)

            const join = token
                ? await verifyToken<JoinSession>(env.SESSION_SECRET, token)
                : null

            if (!join || join.room !== ws[1]) {
                return new Response('Unauthorized', { status: 401 })
            }

            const headers = new Headers(req.headers)
            headers.set('x-join', encodeURIComponent(JSON.stringify(join)))

            return roomStub(env, ws[1]!).fetch(
                new Request(req, { headers }),
            )
        }

        if (path === '/sonolus') {
            return new Response('AXX! Sonolus multiplayer server')
        }

        const siteResponse = await handleSiteRoute(path, req.method, {
            readEmbed: async path => {
                const fallback=url.origin+'/site/icon.png'
                const replay=path.match(/^[/]replay[/]([0-9]{1,24})[/]([a-f0-9-]{36})$/i)
                if(replay){
                    const object=await env.COMMUNITY_BUCKET?.get('personal/'+replay[1]+'/scores/'+replay[2]+'.json')
                    if(!object)return
                    const score=await object.json<Record<string,unknown>>()
                    if(!score.replayUrl&&!score.uploadedReplay)return
                    const n=Number(score.noteCount),combo=Number(score.combo),grade=({allperfect:'ALL PERFECT',ap:'ALL PERFECT',fullcombo:'FULL COMBO',fc:'FULL COMBO',pass:'PASS',p:'PASS',fail:'FAIL',f:'FAIL',clear:'CLEAR'} as Record<string,string>)[String(score.grade||'').toLowerCase()]||(n>0&&Number(score.perfect)===n&&combo===n?'ALL PERFECT':n>0&&combo===n&&!Number(score.good)&&!Number(score.bad)&&!Number(score.miss)?'FULL COMBO':'CLEAR')
                    const title=String(score.title||'Replay')+' '+String(score.difficulty||'').toUpperCase()+' Lvl.'+String(score.level||'')+(grade?' • '+grade:'')
                    let image=fallback
                    if(score.jacketUrl){try{const jacket=new URL(String(score.jacketUrl),url.origin);if(jacket.protocol==='https:')image=jacket.href}catch{}}
                    const date=score.playedAt?new Date(Number(score.playedAt)||String(score.playedAt)):null
                    const counts=(keys:string[])=>keys.filter(k=>score[k]!=null).map(k=>k.toUpperCase()+' '+score[k]).join(' · ')
                    const description=[date&&!Number.isNaN(date.getTime())?date.toISOString().slice(0,10):'',counts(['perfect','great','good']),counts(['bad','miss','combo'])].filter(Boolean).join('\n')
                    return {path,title,description,image}
                }
                const profile=path.match(/^\/profile\/([0-9]{1,24})$/)
                if(profile){
                    const handle=profile[1]!,account=await readPersonalAccount(env,handle)
                    return {path,title:account.displayName||handle,description:handle,image:account.customAvatar?url.origin+'/api/profile/'+handle+'/avatar':account.discordAvatar||fallback}
                }
                const match=path.match(/^\/songs\/(official|custom|hololive)\/([\w.-]+)$/)
                if(!match)return
                const custom=match[1]==='custom',catalogUrl=new URL('/api/songs',url.origin)
                catalogUrl.searchParams.set('kind',match[1]!)
                catalogUrl.searchParams.set('row','2')
                catalogUrl.searchParams.set('id',match[2]!)
                const id=match[2]!
                const released=await releasedScoreCharts(env,custom)
                const response=await songRoute(catalogUrl,env.SONOLUS_ASSETS_BUCKET,id=>released.has(id.slice(0,3).toUpperCase()),custom?await releasedSongs(env).catch(()=>undefined):undefined)
                let song:Record<string,string>|undefined=response.ok?await response.json<Record<string,string>>():undefined
                if(String(song?.id)!==id){
                    const indexUrl=new URL(catalogUrl)
                    indexUrl.searchParams.delete('id')
                    indexUrl.searchParams.delete('row')
                    const index=await songRoute(indexUrl,env.SONOLUS_ASSETS_BUCKET,id=>released.has(id.slice(0,3).toUpperCase()),custom?await releasedSongs(env).catch(()=>undefined):undefined)
                    if(index.ok){
                        const entries=await index.json<Record<string,string>[]>()
                        song=entries.find(entry=>String(entry.id)===id)
                    }
                }
                if(!song||String(song.id)!==id){console.warn('[song embed] Missing metadata',path,response.status);return}
                const charters=[...new Set(Object.entries(song).filter(([k,v])=>k.endsWith('Charters')&&v).map(([,v])=>String(v)))].join(' · ')
                const coverUrl=new URL(catalogUrl)
                coverUrl.searchParams.set('row',String(song.row||2))
                coverUrl.searchParams.set('cover','1')
                let image=custom?fallback:coverUrl.href
                if(custom&&song.jacketUrl){try{const jacket=new URL(song.jacketUrl,url.origin);if(jacket.protocol==='https:')image=jacket.href}catch{/* Invalid jacket must not discard text metadata. */}}
                return {path,title:song.displayTitle||song.title||song.title_jp||id,description:custom?charters||song.displayCreatorArtist||'':song.displayCreatorArtist||song.displayComposer||'',image}
            },
            base: addressOf(req, env),
            readConfig: () => readSiteConfig(env),
            getImage: (keys) => getBucketObject(assetsBucket(env), keys),
        })

        if (siteResponse) return siteResponse

        if(/^\/sonolus\/(?:levels\/result\/(?:info|submit|upload)|replays\/(?:info|list|create|upload))$/.test(path)){
            if(!env.COMMUNITY_BUCKET||!env.SONOLUS_ASSETS_BUCKET)return message(503,'Replay storage unavailable.')
            const session=await sessionOf(req,env,url)
            return directReplay(req,env.COMMUNITY_BUCKET,env.SESSION_SECRET,session?.user?.handle||'',async()=>{
                const [official,custom]=await personalCatalogs(env,url)
                const qualification=[...(await releasedSongs(env,true)).values(),...custom]
                return [official,custom,qualification]
            },
                attempt=>env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main')).submitQualificationReplay({...attempt,displayName:session?.user?.name}))
        }
        if (path === '/sonolus/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const canChat = Boolean(session && isStaffChatHandle(session.user.handle))
            const siteConfig = await readSiteConfig(env)

            const chatUnread = canChat && session
                ? await chatStub(env).hasUnread(session.user.handle).catch(() => false)
                : false

            const bannerObject = await getBucketObject(assetsBucket(env), [
                'server/banner.png',
            ])
            let banner: { hash: string; url: string } | undefined

            if (bannerObject) {
                const bytes = await bannerObject.arrayBuffer()
                const digest = await crypto.subtle.digest('SHA-1', bytes)
                const hash = Array.from(
                    new Uint8Array(digest),
                    (byte) => byte.toString(16).padStart(2, '0'),
                ).join('')

                banner = {
                    hash,
                    url: '/sonolus/server/banner',
                }
            }

            return json({
                title: siteConfig.title,
                description: siteConfig.description,
                ...(banner ? { banner } : {}),
                buttons: [
                    { type: 'authentication' },
                    { type: 'room' },
                    {
                        type: 'post',
                        title: 'Announcements',
                        icon: 'announcement',
                        itemName: 'xx-announcements',
                    },
                    {
                        type: 'post',
                        title: 'Posts',
                        icon: 'post',
                        itemName: 'xx-posts',
                    },
                    {
                        type: 'post',
                        title: 'Results',
                        icon: 'medal',
                        itemName: 'xx-results',
                    },
                    ...(canChat
                        ? [
                            {
                                type: 'post',
                                title: 'Chat',
                                icon: 'comment',
                                itemName: 'chat',
                                infoType: 'chat',
                                ...(chatUnread ? { badgeCount: 1 } : {}),
                            },
                        ]
                        : []),
                    { type: 'level' },
                    { type: 'playlist' },
                    ...(session?.user?.handle
                        ? [{type:'replay',title:'Replays'}] : []),
                    { type: 'configuration' },
                ],
                configuration: {
                    options: [],
                },
            })
        }

        if (path === '/sonolus/authenticate' && req.method === 'POST') {
            const body = await verifySigned(
                req,
                env,
                new Uint8Array(await req.arrayBuffer()),
                'authenticateServer',
            )

            if (!body) return new Response(null, { status: 401 })

            const expiration = Date.now() + 24 * 60 * 60_000
            const user = profileOf(body.userProfile)

            await cacheUserProfile(env, body.userProfile)

            const session = await signToken(env.SESSION_SECRET, {
                user,
                exp: expiration,
            } satisfies AuthSession)

            return json({ session, expiration })
        }

        if (path === '/sonolus/server/banner' && req.method === 'GET') {
            const object = await getBucketObject(assetsBucket(env), [
                'server/banner.png',
            ])
            if (!object) return new Response(null, { status: 404 })

            return new Response(object.body, {
                headers: {
                    'Content-Type': object.httpMetadata?.contentType ?? 'image/png',
                    'Cache-Control': 'public, max-age=31536000, immutable',
                },
            })
        }

        if (path === '/sonolus/posts/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)

            if (isChatCategory(url)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ title: 'Chat', creates: [], searches: [], sections: [] })
                }

                await chatStub(env).markRead(session.user.handle)

                const [messages, pinnedId] = await Promise.all([
                    chatStub(env).listMessages().catch(() => []),
                    chatStub(env).getPinnedId().catch(() => null),
                ])

                return json({
                    title: 'Chat',
                    creates: [],
                    searches: [],
                    sections: [
                        {
                            title: 'Chat',
                            itemType: 'post',
                            items: [buildChatPostItem(messages, pinnedId)],
                        },
                    ],
                })
            }

            const explicit = resolveCategory(url, req)
            const kinds: PostCategory[] = explicit
                ? [explicit]
                : ['announcements', 'posts', 'results']

            const sections = await Promise.all(
                kinds.map(async (kind) => {
                    const posts = sortPostsPinnedFirst(
                        (await lobby(env).listPosts(kind).catch(() => [])).filter(
                            (p) => p.category === kind,
                        ),
                    )
                    return {
                        title: POST_LABELS[kind].section,
                        itemType: 'post',
                        items: posts.slice(0, 20).map(buildPostItemWithBadges),
                        ...(posts.length > 20 ? { searchValues: 'type=' + kind } : {}),
                    }
                }),
            )

            return json({
                title: explicit ? POST_LABELS[explicit].section : 'Posts',
                creates: canManagePosts(session) && explicit
                    ? [postForm(explicit)]
                    : [],
                searches: [],
                sections,
            })
        }

        if (path === '/sonolus/posts/list' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const page = Math.max(0, Number(url.searchParams.get('page') ?? '0') || 0)
            const pageSize = 10

            if (isChatCategory(url)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ title: 'Chat', pageCount: 1, items: [], searches: [] })
                }

                const [messages, pinnedId] = await Promise.all([
                    chatStub(env).listMessages().catch(() => []),
                    chatStub(env).getPinnedId().catch(() => null),
                ])

                return json({
                    title: 'Chat',
                    pageCount: 1,
                    items: page === 0 ? [buildChatPostItem(messages, pinnedId)] : [],
                    searches: [],
                })
            }

            const kind = resolveCategory(url, req)
            if (!kind) return json({ title: 'Browse', pageCount: 1, items: [], searches: [] })
            const keywords = resolveKeywords(url)

            const allCategoryPosts = sortPostsPinnedFirst(
                (await lobby(env).listPosts(kind).catch(() => [])).filter(
                    (p) => p.category === kind,
                ),
            )

            const posts = keywords
                ? allCategoryPosts.filter((p) => {
                    const hay = [
                        String(p.item?.title ?? ''),
                        String(p.item?.author ?? ''),
                        String(p.description ?? ''),
                    ].join(' ').toLowerCase()
                    return keywords
                        .split(/\s+/)
                        .filter(Boolean)
                        .every((term) => hay.includes(term))
                })
                : allCategoryPosts

            const pageCount = Math.max(1, Math.ceil(posts.length / pageSize))
            const slice = posts.slice(page * pageSize, page * pageSize + pageSize)

            return json({
                title: POST_LABELS[kind].section,
                pageCount,
                items: slice.map(buildPostItemWithBadges),
                searches: [],
            })
        }

        if (path === '/sonolus/posts/create' && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            if (!canManagePosts(session)) {
                return message(403, 'Only handle 163292 can publish posts.')
            }

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post data.')
            }

            const values = new URLSearchParams(String(body.values ?? ''))
            const category = resolveCategory(url, req, body, values)
            if (!category) {
                return message(400, 'Invalid or missing post category.')
            }

            return createCategoryPost(env, session, category, values, false)
        }

        const postCommunityInfo = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/info$/)

        if (postCommunityInfo && req.method === 'GET') {
            const itemName = postCommunityInfo[1]!
            const session = await sessionOf(req, env, url)

            if (isChatItemName(itemName)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ creates: [], actions: [], topComments: [] })
                }

                await chatStub(env).markRead(session.user.handle)

                const messages = await chatStub(env).listMessages().catch(() => [])
                return json({
                    creates: [],
                    actions: [chatActionForm],
                    topComments: formatChatCommunityComments(messages, session, 0).comments.slice(0, 3),
                })
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) {
                return json({ creates: [], actions: [], topComments: [] })
            }

            return json({
                creates: [],
                actions: [postCommentForm],
                topComments: formatPostComments(post, session, 0).comments.slice(0, 3),
            })
        }

        const postCommunitySubmit = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/submit$/)

        if (postCommunitySubmit && req.method === 'POST') {
            const itemName = postCommunitySubmit[1]!
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid community action.')
            }

            const values = new URLSearchParams(String(body.values ?? ''))
            const actionType = values.get('type')

            if (isChatItemName(itemName)) {
                if (!isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                const text = extractCommentText(values)
                if (!text) {
                    return message(400, 'Message cannot be empty.')
                }

                await chatStub(env).addMessage({
                    handle: session.user.handle,
                    author: session.user.name || session.user.handle,
                    text: text.slice(0, 500),
                })

                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            if (actionType === 'likePost') {
                await lobby(env).togglePostLike(itemName, session.user.handle)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            if (actionType === 'pinPost') {
                if (!canManagePosts(session)) {
                    return message(403, 'Only handle 163292 can pin posts.')
                }
                await lobby(env).togglePostPin(itemName)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            const text = extractCommentText(values)
            if (!text) {
                return message(400, 'Comment cannot be empty.')
            }

            await lobby(env).addPostComment(itemName, {
                handle: session.user.handle,
                author: session.user.name || session.user.handle,
                text: text.slice(0, 500),
            })

            return json({
                key: '',
                hashes: [],
                shouldUpdateCommunity: true,
                shouldUpdateComments: true,
            })
        }

        const postCommentsList = path.match(/^\/sonolus\/posts\/([\w-]+)\/community\/comments\/list$/)

        if (postCommentsList && req.method === 'GET') {
            const itemName = postCommentsList[1]!
            const session = await sessionOf(req, env, url)
            const page = Math.max(0, Number(url.searchParams.get('page') ?? '0') || 0)

            if (isChatItemName(itemName)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return json({ pageCount: 1, comments: [] })
                }

                const messages = await chatStub(env).listMessages().catch(() => [])
                return json(formatChatCommunityComments(messages, session, page))
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) {
                return json({ pageCount: 1, comments: [] })
            }

            return json(formatPostComments(post, session, page))
        }

        const postCommentSubmit = path.match(
            /^\/sonolus\/posts\/([\w-]+)\/community\/comments\/([^/]+)\/submit$/,
        )

        if (postCommentSubmit && req.method === 'POST') {
            const itemName = postCommentSubmit[1]!
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            const commentName = decodeURIComponent(postCommentSubmit[2]!)

            if (isChatItemName(itemName)) {
                if (!isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                const messages = await chatStub(env).listMessages().catch(() => [])
                const target = messages.find((m) => m.id === commentName)
                if (!target || !canDeleteComment(session, target.handle)) {
                    return message(403, 'You cannot delete this comment.')
                }

                await chatStub(env).deleteMessage(commentName)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateCommunity: true,
                    shouldUpdateComments: true,
                })
            }

            const post = await lobby(env).getPost(itemName).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            const target = (post.comments ?? []).find((c) => c.id === commentName)
            if (!target || !canDeleteComment(session, target.handle)) {
                return message(403, 'You cannot delete this comment.')
            }

            await lobby(env).deletePostComment(itemName, commentName)
            return json({
                key: '',
                hashes: [],
                shouldUpdateCommunity: true,
                shouldUpdateComments: true,
            })
        }

        const postSubmitPath = path.match(/^\/sonolus\/posts\/([\w-]+)\/submit$/)

        if (postSubmitPath && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            const postName = postSubmitPath[1]!

            let body: any
            try {
                body = await req.json()
            } catch {
                return message(400, 'Invalid post action.')
            }

            const values = new URLSearchParams(String(body.values ?? ''))
            const actionType = values.get('type')
            const hub = hubCategory(postName)
            if (hub) {
                if (!canManagePosts(session)) return message(403, 'Administrator only.')
                if (actionType !== hub) return message(400, 'Unknown category action.')
                return createCategoryPost(env, session, hub, values, true)
            }

            if (isChatItemName(postName)) {
                if (!isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                const text = extractCommentText(values)
                if (!text) {
                    return message(400, 'Message cannot be empty.')
                }

                await chatStub(env).addMessage({
                    handle: session.user.handle,
                    author: session.user.name || session.user.handle,
                    text: text.slice(0, 500),
                })

                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateItem: true,
                })
            }

            const post = await lobby(env).getPost(postName).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            if (actionType === 'likePost') {
                await lobby(env).togglePostLike(postName, session.user.handle)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateItem: true,
                })
            }

            if (actionType === 'editPost') {
                if (!canManagePosts(session)) {
                    return message(403, 'Only handle 163292 can edit posts.')
                }

                const nextTitle = (values.get('title') ?? String(post.item?.title ?? '')).trim()
                const nextDescription = (values.get('description') ?? String(post.description ?? '')).trim()
                const nextThumbHash = (values.get('thumbnail') ?? '').trim().toLowerCase()
                if (nextThumbHash && !/^[a-f0-9]{40}$/.test(nextThumbHash)) return message(400, 'Invalid thumbnail hash.')

                if (!nextTitle || !nextDescription) {
                    return message(400, 'A title and content are required.')
                }

                if (nextTitle.length > 100 || nextDescription.length > 2000) {
                    return message(400, 'Post title or description exceeds maximum length.')
                }

                const needsUpload = Boolean(nextThumbHash && nextThumbHash !== post.item.thumbnail?.hash)
                const uploadKey = needsUpload ? randomId(24) : post.uploadKey

                await lobby(env).createPost({
                    ...post,
                    item: {
                        ...post.item,
                        title: nextTitle,
                    },
                    description: nextDescription,
                    uploadKey,
                    ...(needsUpload ? { thumbnailHash: nextThumbHash } : {}),
                })

                return json({
                    key: needsUpload ? uploadKey : '',
                    hashes: needsUpload ? [nextThumbHash] : [],
                    shouldUpdateItem: true,
                })
            }

            if (actionType === 'pinPost') {
                if (!canManagePosts(session)) {
                    return message(403, 'Only handle 163292 can pin posts.')
                }
                await lobby(env).togglePostPin(postName)
                return json({
                    key: '',
                    hashes: [],
                    shouldUpdateItem: true,
                })
            }

            if (!canManagePosts(session)) {
                return message(403, 'Only handle 163292 can delete posts.')
            }

            if (actionType !== 'deletePost') {
                return message(400, 'Unknown post action.')
            }

            await Promise.all([
                ...bucketsForRead(env).map(async b => {
                    for (const prefix of new Set([`${post.category}/${postName}/thumbnail`, `posts/${postName}/thumbnail`])) {
                        await b.delete(prefix).catch(() => {})
                        let cursor: string | undefined
                        do {
                            const listed = await b.list({ prefix: prefix + '/', cursor })
                            if (listed.objects.length) await b.delete(listed.objects.map(o => o.key))
                            cursor = listed.truncated ? listed.cursor : undefined
                        } while (cursor)
                    }
                }).map(p => p.catch(console.warn)),
                lobby(env).removePost(postName),
            ])

            return json({
                key: '',
                hashes: [],
                shouldRemoveItem: true,
            })
        }

        const postItemUpload = path.match(/^\/sonolus\/posts\/([\w-]+)\/upload$/)
        if ((path === '/sonolus/posts/upload' || postItemUpload) && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            if (!canManagePosts(session)) {
                return message(403, 'Only handle 163292 can upload post images.')
            }

            const key = req.headers.get('Sonolus-Upload-Key')
            if (!key) return message(400, 'Missing upload key.')

            const post = await lobby(env).findPostByUploadKey(key)
            if (!post || !post.thumbnailHash || (postItemUpload && postItemUpload[1] !== post.item.name && hubCategory(postItemUpload[1]!) !== post.category)) {
                return message(403, 'Invalid upload key.')
            }

            let form: FormData
            try {
                form = await req.formData()
            } catch {
                return message(400, 'Invalid image upload.')
            }

            const file = form
                .getAll('files')
                .find((value): value is File => value instanceof File)

            if (!file) return message(400, 'No image was uploaded.')
            if (file.size > 5 * 1024 * 1024) return message(400, 'Image is too large.')

            const bytes = await file.arrayBuffer()
            const image = new Uint8Array(bytes)

            const isPng =
                image.length >= 8 &&
                image[0] === 0x89 &&
                image[1] === 0x50 &&
                image[2] === 0x4e &&
                image[3] === 0x47 &&
                image[4] === 0x0d &&
                image[5] === 0x0a &&
                image[6] === 0x1a &&
                image[7] === 0x0a

            const isJpeg =
                image.length >= 3 &&
                image[0] === 0xff &&
                image[1] === 0xd8 &&
                image[2] === 0xff

            const isWebp =
                image.length >= 12 &&
                String.fromCharCode(...image.slice(0, 4)) === 'RIFF' &&
                String.fromCharCode(...image.slice(8, 12)) === 'WEBP'

            const contentType = isPng
                ? 'image/png'
                : isJpeg
                    ? 'image/jpeg'
                    : isWebp
                        ? 'image/webp'
                        : null

            if (!contentType) {
                return message(400, 'Unsupported image format. Use PNG, JPEG, or WebP.')
            }

            const dims = getImageDimensions(image, contentType)
            if (!dims || dims.width < 1 || dims.height < 1 || dims.width > 2048 || dims.height > 2048) {
                return message(400, 'Image dimensions must be between 1×1 and 2048×2048 px.')
            }

            const digest = await crypto.subtle.digest('SHA-1', bytes)
            const hash = Array.from(
                new Uint8Array(digest),
                (byte) => byte.toString(16).padStart(2, '0'),
            ).join('')

            if (hash.toLowerCase() !== post.thumbnailHash.toLowerCase()) {
                return message(400, 'Image hash does not match.')
            }

            const targetBucket = communityBucket(env)
            if (!targetBucket) return message(503, 'Community storage is unavailable.')
            const objectKey = `${post.category}/${post.item.name}/thumbnail/${hash}`
            await targetBucket.put(objectKey, bytes, { httpMetadata: { contentType } })
            const updated = await lobby(env).setPostThumbnail(post.item.name, hash, `/sonolus/posts/${post.item.name}/thumbnail/${hash}`, key)
            if (!updated) return message(409, 'Upload was superseded by another edit.')
            if (postItemUpload) return json({ shouldUpdateItem: true, ...(hubCategory(postItemUpload[1]!) ? { shouldNavigateToItem: post.item.name } : {}) })
            return json({ shouldUpdateInfo: true, shouldNavigateToItem: post.item.name })
        }

        const thumbnailPath = path.match(/^\/sonolus\/posts\/([\w-]+)\/thumbnail(?:\/([a-f0-9]{40}))?$/i)

        if (thumbnailPath && req.method === 'GET') {
            const name = thumbnailPath[1]!
            const post = await lobby(env).getPost(name).catch(() => null)
            if (!post) return new Response(null, { status: 404 })
            const cat = post.category
            const requestedHash = thumbnailPath[2]?.toLowerCase()
            const currentHash = post.item.thumbnail?.hash
            const version = requestedHash ?? currentHash
            const legacy = !requestedHash || requestedHash === currentHash
            const object = await getBucketObject(communityBucket(env), [
                ...(version ? [`${cat}/${name}/thumbnail/${version}`] : []),
                ...(legacy ? [`${cat}/${name}/thumbnail`, `posts/${name}/thumbnail`, `announcements/${name}/thumbnail`, `results/${name}/thumbnail`] : []),
            ])

            if (!object) return new Response(null, { status: 404 })

            return new Response(object.body, {
                headers: {
                    'Content-Type': object.httpMetadata?.contentType ?? 'image/png',
                    'Cache-Control': requestedHash ? 'public, max-age=31536000, immutable' : 'no-cache',
                },
            })
        }

        const postPath = path.match(/^\/sonolus\/posts\/([\w-]+)$/)

        if (postPath && req.method === 'GET') {
            const session = await sessionOf(req, env, url)

            const hub = hubCategory(postPath[1]!)
            if (hub) {
                const posts = sortPostsPinnedFirst(await lobby(env).listPosts(hub))
                return json({
                    item: { name: postPath[1], version: 1, title: POST_LABELS[hub].section, time: posts[0]?.item.time ?? Date.now(), author: SERVER_TITLE, tags: [] },
                    description: '', actions: canManagePosts(session) ? [postForm(hub)] : [], hasCommunity: false, leaderboards: [],
                    sections: [{ title: POST_LABELS[hub].section, itemType: 'post', items: posts.slice(0, 20).map(buildPostItemWithBadges), ...(posts.length > 20 ? { searchValues: 'type=' + hub } : {}) }],
                })
            }
            if (isChatItemName(postPath[1]!)) {
                if (!session || !isStaffChatHandle(session.user.handle)) {
                    return message(403, 'Chat is restricted.')
                }

                await chatStub(env).markRead(session.user.handle)

                const [messages, pinnedId] = await Promise.all([
                    chatStub(env).listMessages().catch(() => []),
                    chatStub(env).getPinnedId().catch(() => null),
                ])

                return json({
                    item: buildChatPostItem(messages, pinnedId),
                    description: '',
                    actions: [],
                    hasCommunity: true,
                    leaderboards: [],
                    sections: [],
                })
            }

            const postId = postPath[1]!
            const post = await lobby(env).getPost(postId).catch(() => null)
            if (!post) return new Response(null, { status: 404 })

            return json({
                item: buildPostItemWithBadges(post),
                description: post.description,
                actions: postActionsFor(post, session),
                hasCommunity: true,
                leaderboards: [],
                sections: [],
            })
        }

        if (path === '/sonolus/levels/info' && req.method === 'GET') {
            try {
                const { charts, pageCount } = await getCustomLevelPage(0, env)
                const cached = await getCachedLevelItemsForCharts(env, charts)
                const items = cached ?? (await loadLevelItems(charts)).map((entry) => entry.item)

                console.log(
                    `[Levels] Info page 0: ${items.length}/${charts.length} levels loaded (${cached ? 'R2 cache' : 'live'}). ${pageCount} pages total.`,
                )

                return json({
                    creates: [],
                    searches: [],
                    sections: [
                        {
                            title: 'Custom Levels',
                            itemType: 'level',
                            items,
                        },
                    ],
                })
            } catch (error) {
                console.error('Could not read custom levels sheet:', error)
                return message(502, 'Could not read the custom levels sheet.')
            }
        }

        if (path === '/sonolus/levels/list' && req.method === 'GET') {
            try {
                const requestedPage = Number(url.searchParams.get('page') ?? '0')
                const page = Number.isInteger(requestedPage) && requestedPage >= 0
                    ? requestedPage
                    : 0

                const { charts, pageCount } = await getCustomLevelPage(page, env)

                if (page >= pageCount) {
                    return json({
                        pageCount,
                        items: [],
                        searches: [],
                    })
                }

                const cached = await getCachedLevelItemsForCharts(env, charts)
                const items = cached ?? (await loadLevelItems(charts)).map((entry) => entry.item)

                return json({
                    pageCount,
                    items,
                    searches: [],
                })
            } catch (error) {
                console.error('Could not read custom levels sheet:', error)
                return message(502, 'Could not read the custom levels sheet.')
            }
        }

        const levelSub = path.match(
            /^\/sonolus\/levels\/([^/]+)\/((?:community|leaderboards|submit|upload)(?:\/.*)?)$/,
        )

        if (levelSub) {
            const chart = await findChart(decodeURIComponent(levelSub[1]!), env).catch(() => null)
            if (!chart || !isUnch(chart)) return new Response(null, { status: 404 })
            return proxyToUnch(req, url, chart, levelSub[2]!)
        }

        const levelPath = path.match(/^\/sonolus\/levels\/([^/]+)$/)

        if (levelPath && req.method === 'GET') {
            const requestedName = decodeURIComponent(levelPath[1]!)

            try {
                const [customCharts, playlists] = await Promise.all([
                    getCustomLevels(env),
                    getPlaylists(env),
                ])

                const allCharts = [
                    ...customCharts,
                    ...playlists.flatMap((playlist) => playlist.charts),
                ]

                const chart = allCharts.find(
                    (entry) =>
                        entry.name === requestedName ||
                        entry.id === requestedName,
                )

                if (!chart) return new Response(null, { status: 404 })

                const details = await remoteLevelDetails(chart)
                if (!details) return new Response(null, { status: 502 })

                return json({
                    ...details,
                    item: details.item,
                    description: details.description ?? details.item.description ?? '',
                    actions: isUnch(chart) && Array.isArray(details.actions) ? details.actions : [],
                    hasCommunity: isUnch(chart) ? details.hasCommunity ?? false : false,
                    leaderboards: isUnch(chart) && Array.isArray(details.leaderboards)
                        ? details.leaderboards
                        : [],
                    sections: Array.isArray(details.sections) ? details.sections : [],
                })
            } catch (error) {
                console.error('Could not load level details:', error)
                return message(502, 'Could not load level details.')
            }
        }

        const makePlaylistItems = async () => {
            const [playlists, cachedPlaylistsRaw] = await Promise.all([
                getPlaylists(env),
                getCachedJsonFromAssets<any>(env, ['server/playlists/index-v2.json']),
            ])

            const cachedList: any[] = Array.isArray(cachedPlaylistsRaw)
                ? cachedPlaylistsRaw
                : Array.isArray(cachedPlaylistsRaw?.items)
                    ? cachedPlaylistsRaw.items
                    : []

            const cachedBySlug = new Map<string, any>()
            for (const entry of cachedList) {
                const item = entry?.item ?? entry
                if (item && typeof item.name === 'string') {
                    cachedBySlug.set(item.name.toLowerCase(), item)
                }
            }

            return Promise.all(
                playlists.map(async (playlist) => {
                    const slug = playlistSlug(playlist.name)
                    const cachedItem = cachedBySlug.get(slug.toLowerCase())
                    if (cachedItem && Array.isArray(cachedItem.levels)) {
                        return {
                            ...cachedItem,
                            name: slug,
                            title: playlist.name,
                            subtitle: `${cachedItem.levels.length} levels`,
                        }
                    }

                    const loaded = await loadLevelItems(playlist.charts)

                    return {
                        name: slug,
                        version: 1 as const,
                        title: playlist.name,
                        subtitle: `${loaded.length} levels`,
                        author: 'XX!',
                        tags: [],
                        levels: loaded.map((entry) => entry.item),
                    }
                }),
            )
        }

        if (path === '/sonolus/playlists/info' && req.method === 'GET') {
            try {
                const items = await makePlaylistItems()

                return json({
                    creates: [],
                    searches: [],
                    sections: [
                        {
                            title: 'Playlists',
                            itemType: 'playlist',
                            items,
                        },
                    ],
                })
            } catch (error) {
                console.error('Could not read playlists sheet:', error)
                return message(502, 'Could not read the playlists sheet.')
            }
        }

        if (path === '/sonolus/playlists/list' && req.method === 'GET') {
            try {
                const items = await makePlaylistItems()

                return json({
                    pageCount: 1,
                    items,
                    searches: [],
                })
            } catch (error) {
                console.error('Could not read playlists sheet:', error)
                return message(502, 'Could not read the playlists sheet.')
            }
        }

        const playlistPath = path.match(/^\/sonolus\/playlists\/([\w-]+)$/)

        if (playlistPath && req.method === 'GET') {
            const requestedName = decodeURIComponent(playlistPath[1]!)

            try {
                const playlists = await getPlaylists(env)
                const playlist = playlists.find(
                    (entry) => samePlaylist(playlistSlug(entry.name), requestedName),
                )

                if (!playlist) return new Response(null, { status: 404 })

                const allItems = await makePlaylistItems()
                const item = allItems.find((entry) => samePlaylist(entry.name, playlistSlug(playlist.name)))

                return json({
                    item,
                    description: '',
                    actions: [],
                    hasCommunity: false,
                    leaderboards: [],
                    sections: [],
                })
            } catch (error) {
                console.error('Could not load playlist details:', error)
                return message(502, 'Could not load playlist details.')
            }
        }

        const userPath = path.match(/^\/sonolus\/users\/([^/]+)$/)

        if (userPath && req.method === 'GET') {
            let userId: string

            try {
                userId = decodeURIComponent(userPath[1]!)
            } catch {
                return message(400, 'Invalid user ID.')
            }

            const profile = await cachedUserProfile(env, userId)

            if (!profile) {
                return new Response(null, { status: 404 })
            }

            return json({
                item: {
                    name: profile.id,
                    title: profile.name || profile.handle,
                    handle: profile.handle,
                    tags: [],
                },
                description: profile.aboutMe ?? '',
                actions: [],
                hasCommunity: false,
                leaderboards: [],
                sections: [],
            })
        }

        if (path === '/sonolus/rooms/info' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)
            const isHost = session?.user.handle === TOURNAMENT_HOST_HANDLE

            const availableEditions = isHost
                ? await readActiveChampionshipEditionNames(env)
                : []

            let title: string | undefined

            if (session) {
                const now = new Date()
                const finalRanking = now.getUTCDate() >= 27 && [1,4,7,10].includes(now.getUTCMonth())
                const position = await rankingStub(env)
                    .playerPosition(session.user.handle, finalRanking)
                    .catch((error) => {
                        console.error('[ROOMS] Could not load player ranking:', error)
                        return { rank: null, index: 0 }
                    })

                if (position.rank !== null || position.index > 0) {
                    const username = (
                        session.user.name.trim() || session.user.handle
                    ).replace(/[\r\n]+/g, ' ')

                    title = [
                        `Hi ${username}!`,
                        `${finalRanking ? 'Final Ranking' : 'Ranking'} ${position.rank ?? 'N/A'} • !NDEX ${position.index}`,
                    ].join('\n')
                }
            }

            return json({
                ...(title ? { title } : {}),
                creates: session
                    ? roomForms(isHost, availableEditions, getLiveEdition())
                    : [],
                searches: [],
                sections: [
                    {
                        title: 'Rooms',
                        itemType: 'room',
                        items: await roomItems(env, session),
                    },
                ],
            })
        }

        if (path === '/sonolus/rooms/list' && req.method === 'GET') {
            const session = await sessionOf(req, env, url)

            return json({
                pageCount: 1,
                items: await roomItems(env, session),
                searches: [],
            })
        }

        if (path === '/sonolus/rooms/create' && req.method === 'POST') {
            const session = await sessionOf(req, env, url)
            if (!session) return new Response(null, { status: 401 })

            const name = randomId(8)
            const key = randomId(24)

            const reservation = {
                key,
                hostId: session.user.id,
                hostName: session.user.name,
                hostHandle: session.user.handle,
            }

            await env.LOBBY
                .get(env.LOBBY.idFromName('main'))
                .reserveHostRoom(session.user.id, name, reservation)

            return json({ name, key })
        }

        const roomPath = path.match(/^\/sonolus\/rooms\/([\w-]+)$/)

        if (roomPath && req.method === 'GET') {
            const current = await roomStub(env, roomPath[1]!).summary()
            if (!current) return new Response(null, { status: 404 })

            const cover = await resolveRoomCover(env, current)

            return json({
                item: {
                    name: current.name,
                    title: current.title,
                    subtitle: current.subtitle,
                    master: current.master,
                    ...(cover ? { cover } : {}),
                    tags: [],
                },
                actions: [],
                hasCommunity: false,
                leaderboards: [],
                sections: [],
            })
        }

        if (roomPath && req.method === 'POST') {
            const name = roomPath[1]!
            const raw = new Uint8Array(await req.arrayBuffer())

            const body = await verifySigned(
                req,
                env,
                raw,
                'authenticateMultiplayer',
            )

            if (!body || body.room !== name) {
                return new Response(null, { status: 400 })
            }

            const user = profileOf(body.userProfile)
            await cacheUserProfile(env, body.userProfile)
            const stub = roomStub(env, name)
            const key = req.headers.get('Sonolus-Room-Key')
            const authSession = await sessionOf(req, env, url)
            console.log('[ROOM CONFIG AUTH]', {
                signedHandle: user.handle,
                sessionHandle: authSession?.user.handle ?? null,
                sessionIdMatches: authSession?.user.id === user.id,
                type: url.searchParams.get('type'),
                hasRoomKey: !!key,
            })

            if (key) {
                const params = new URLSearchParams(url.searchParams)
                const rawSettings = parseSettings(params, undefined, user.name || user.handle)
                if (!rawSettings) {
                    return new Response(null, { status: 400 })
                }

                const existingSummary = await stub.summary().catch(() => null)
                const isAlreadyOpened = Boolean(existingSummary)
                const settings = rawSettings.type === 'rankedRoom' && isAlreadyOpened
                    ? {
                        ...rawSettings,
                        title: existingSummary?.title || rawSettings.title,
                    }
                    : rawSettings

                if (!(await stub.configure(key, settings, user))) {
                    return new Response(null, { status: 400 })
                }
            } else {
                if (!(await stub.isOpen())) {
                    return new Response(null, { status: 404 })
                }

                const denied = await stub.canJoin(user)
                if (denied) return message(403, denied)
            }

            const session = await signToken(env.SESSION_SECRET, {
                room: name,
                user,
                roomUser: {
                    authentication: b64encode(raw),
                    signature: req.headers.get('Sonolus-Signature') ?? '',
                },
                exp: Date.now() + 2 * 60_000,
            } satisfies JoinSession)

            const wsUrl =
                addressOf(req, env).replace(/^http/, 'ws') + `/ws/${name}`

            return json({
                url: wsUrl,
                type: 'round',
                session,
            })
        }

        return new Response('Not found', { status: 404 })
}

export async function syncQualificationBoards(env:WorkerEnv){
    const bucket=env.COMMUNITY_BUCKET
    if(!bucket)throw Error('Missing leaderboard sync storage')
    const writer=env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('main'))
    const {editions}=await writer.publicSheetSnapshot()
    const now=Date.now()
    for(const edition of editions){
        const {startsAt,endsAt}=edition.periods.qualification
        // Allow a final pass for uploads stamped by the CDN before closing.
        if(!edition.active||!(Date.parse(startsAt)<=now&&now<Date.parse(endsAt)+3600000))continue
        const names=leaderboardLevels(edition)
        if(!names.length)continue
        const key='qualification-sync/'+edition.code+'.json'
        const object=await bucket.get(key)
        const previous=await object?.json<{version:string;state:ScanState}>()
        const version=JSON.stringify([startsAt,endsAt,names])
        const custom=async()=>{
            const [catalog,[rows]]=await Promise.all([
                snapshot(env.SONOLUS_ASSETS_BUCKET,0,true),
                readChampionshipSheetRanges(env,[{tab:'custom_XX!',range:'A:DS'}])
            ])
            if(!catalog)throw Error('Missing custom song catalog')
            const songs=spotlightSongs(rows,spotlightCharts([edition],()=>6),true)
            return [...songs.values(),...await catalog.json<Record<string,unknown>[]>()]
        }
        const result=await scanLeaderboard(edition,custom,previous?.version===version?previous.state:undefined)
        if(result.attempts.length)await writer.submitQualificationReplays(result.attempts)
        if(previous?.version!==version||JSON.stringify(previous.state)!==JSON.stringify(result.state))await bucket.put(key,JSON.stringify({version,state:result.state}))
        console.info('Qualification leaderboard sync',{edition:edition.code,records:result.records,accepted:result.attempts.length,errors:result.errors})
    }
}

export default {
    async scheduled(_event:ScheduledController,env:WorkerEnv){
        const playback=scorePlayback(env,'https://xx.axxia163292.workers.dev')
        const audit=env.COMMUNITY_BUCKET?auditReplays(env.COMMUNITY_BUCKET,async(score,field)=>{
            const direct=String(score.chartUrl||'')
            if(!direct)return playback(score,field)
            const response=await replayLevelProbe(direct)
            return response||playback(score,field)
        },playback).catch(error=>console.warn('Background replay check deferred',error)):undefined
        await Promise.all([syncQualificationBoards(env),audit])
    },
    async fetch(req: Request, env: WorkerEnv): Promise<Response> {
        const requestId = req.headers.get('cf-ray') || crypto.randomUUID()
        const path = new URL(req.url).pathname
        try {
            // Attribute requests using signed credentials only; no directory or storage reads.
            let handle = 'Anonymous'
            try {
                const website = await verifyToken<DiscordWebsiteSession>(env.SESSION_SECRET, discordCookie(req,'xx_discord_session'))
                if (website?.kind === 'discord-website' && typeof website.handle === 'string') handle = website.handle
                else {
                    const session = await sessionOf(req, env, new URL(req.url))
                    if (typeof session?.user?.handle === 'string') handle = session.user.handle
                }
            } catch { /* Invalid credentials remain anonymous. */ }
            console.log({xxRequestHandle:handle})
            return await handleRequest(req, env)
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error)
            console.error('[Worker] Unhandled request error', {
                requestId,
                method: req.method,
                path,
                errorName: error instanceof Error ? error.name : 'UnknownError',
                error: detail,
                stack: error instanceof Error ? error.stack : undefined,
            })
            return json({ message: 'Internal Server Error', requestId }, 500)
        }
    },
} satisfies ExportedHandler<WorkerEnv>