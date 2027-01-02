import { rankedJudgmentConstant } from './sheets.ts'
import { ratingIndex, revalue } from './chart-ratings.ts'
import { snapshot } from './songs.ts'
import { JUDGMENT_SCALE_VERSION } from './sheets.ts'
import { DurableObject } from 'cloudflare:workers'
import type { Env } from './types.ts'
import {
    RANKING_SETTINGS,
    isRankedTier,
    seasonAt,
    seasonById,
    matchAwards,
    topScores,
    weightedPP,
    type RankMatch,
    type RankReceipt,
} from './ranking.ts'

export class Ranking extends DurableObject<Env> {
    constructor(ctx: DurableObjectState, env: Env) {
        super(ctx, env)
        const sql = ctx.storage.sql

        sql.exec(`CREATE TABLE IF NOT EXISTS seasons (season TEXT PRIMARY KEY,generation INTEGER NOT NULL,reset_at INTEGER NOT NULL)`)
        sql.exec(`CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY,receipt TEXT NOT NULL)`)
        sql.exec(`CREATE TABLE IF NOT EXISTS players (season TEXT NOT NULL,generation INTEGER NOT NULL,handle TEXT NOT NULL,name TEXT NOT NULL,plays INTEGER NOT NULL,wins INTEGER NOT NULL,losses INTEGER NOT NULL,scores TEXT NOT NULL,weighted REAL NOT NULL,idx INTEGER NOT NULL,PRIMARY KEY(season,generation,handle))`)
        sql.exec(`CREATE INDEX IF NOT EXISTS player_rank ON players(season,generation,idx DESC,weighted DESC)`)

        sql.exec(`CREATE TABLE IF NOT EXISTS performances (
            id TEXT PRIMARY KEY,
            season TEXT NOT NULL,
            generation INTEGER NOT NULL,
            handle TEXT NOT NULL,
            name TEXT NOT NULL,
            title TEXT NOT NULL,
            chart_key TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            rating REAL NOT NULL,
            base_constant REAL NOT NULL,
            source TEXT NOT NULL,
            pp REAL NOT NULL,
            grade TEXT NOT NULL,
            tier TEXT NOT NULL,
            played_at INTEGER NOT NULL,
            won INTEGER NOT NULL,
            perfect INTEGER,
            great INTEGER,
            good INTEGER,
            miss INTEGER,
            combo INTEGER,
            total_count INTEGER,
            ranked_points INTEGER,
            chart_weight REAL,
            arc REAL,
            aim REAL,
            skill REAL,
            jacket_url TEXT,
            play_level REAL,
            note_count INTEGER,
            judgment TEXT
        )`)

        sql.exec('CREATE TABLE IF NOT EXISTS rating_sync (season TEXT PRIMARY KEY, version TEXT NOT NULL)')
        const columns = [
            ['perfect','INTEGER'],['great','INTEGER'],['good','INTEGER'],
            ['miss','INTEGER'],['combo','INTEGER'],['total_count','INTEGER'],
            ['ranked_points','INTEGER'],['chart_weight','REAL'],['arc','REAL'],
            ['aim','REAL'],['skill','REAL'],['jacket_url','TEXT'],
            ['play_level','REAL'],['note_count','INTEGER'],['judgment','TEXT'],
        ] as const

        for (const [column,type] of columns) {
            try {
                sql.exec(`ALTER TABLE performances ADD COLUMN ${column} ${type}`)
            } catch (error) {
                if (!String(error).toLowerCase().includes('duplicate column name')) throw error
            }
        }

        sql.exec(`CREATE INDEX IF NOT EXISTS performance_rank ON performances(season,generation,pp DESC,played_at,id)`)
        sql.exec(`CREATE INDEX IF NOT EXISTS performance_player ON performances(season,generation,handle,pp DESC)`)
        sql.exec(`CREATE INDEX IF NOT EXISTS performance_import ON performances(handle,chart_key,difficulty,pp DESC)`)
    }

    private generation(season: string) {
        const row = this.ctx.storage.sql.exec(
            'SELECT generation,reset_at FROM seasons WHERE season=?',
            season,
        ).toArray()[0]
        return {
            generation: Number(row?.generation ?? 0),
            resetAt: Number(row?.reset_at ?? 0),
        }
    }

    private ratings?:ReturnType<typeof ratingIndex>
    private checkedAt=0
    private loading?:Promise<void>

    async refreshRatings(){
        if(this.loading)await this.loading
        this.checkedAt=0
        await this.ensureRatings()
    }

    private async ensureRatings(){
        if(this.loading)return this.loading
        if(this.ratings&&Date.now()-this.checkedAt<60000)return
        this.loading=this.loadRatings().finally(()=>{this.loading=undefined})
        return this.loading
    }

    private version=''
    private async loadRatings(){
        const bucket=this.env.SONOLUS_ASSETS_BUCKET
        if(!bucket)return
        const season=seasonAt().id
        const heads=await Promise.all(['official','custom'].map(k=>bucket.head('songs/'+k+'-v1.bin')))
        if(heads.some(h=>!h))return
        const version=[season,JUDGMENT_SCALE_VERSION,...heads.map(h=>h?.etag)].join('|')
        if(this.version===version){this.checkedAt=Date.now();return}
        const catalogs=await Promise.all([false,true].map(async (custom,i)=>{
            const index=await snapshot(bucket,0,custom,heads[i]!.etag)
            if(!index)throw Error('Catalog changed during rating sync')
            return index.json<Record<string,unknown>[]>()
        }))
        const lookup=ratingIndex(catalogs[0],catalogs[1])
        if(seasonAt().id!==season)return
        const sql=this.ctx.storage.sql,generation=this.generation(season).generation
        const previous=sql.exec('SELECT version FROM rating_sync WHERE season=?',season).toArray()[0]
        if(previous?.version!==version)this.ctx.storage.transactionSync(()=>{
            const handles=new Set<string>()
            const rows=sql.exec('SELECT id,handle,chart_key,difficulty,perfect,great,good,miss,combo,total_count,base_constant,rating,pp,chart_weight,arc,aim,skill,play_level,judgment,source FROM performances WHERE season=? AND generation=?',season,generation).toArray()
            for(const row of rows){
                const next=revalue(row,lookup)
                if(!next||Object.entries(next).every(([key,v])=>row[key]===v))continue
                sql.exec('UPDATE performances SET base_constant=?,rating=?,pp=?,chart_weight=?,arc=?,aim=?,skill=?,play_level=?,judgment=?,source=? WHERE id=?',
                    next.base_constant,next.rating,next.pp,next.chart_weight,next.arc,next.aim,next.skill,next.play_level,next.judgment,next.source,row.id)
                handles.add(String(row.handle))
            }
            for(const handle of handles){
                const best=sql.exec('SELECT pp,won FROM performances WHERE season=? AND generation=? AND handle=? ORDER BY pp DESC LIMIT ?',season,generation,handle,RANKING_SETTINGS.topCount).toArray()
                const scores=best.flatMap(r=>Array(Number(r.won)?RANKING_SETTINGS.winnerCopies:1).fill(Number(r.pp))).slice(0,RANKING_SETTINGS.topCount)
                const weighted=weightedPP(scores)
                sql.exec('UPDATE players SET scores=?,weighted=?,idx=? WHERE season=? AND generation=? AND handle=?',JSON.stringify(scores),weighted,Math.trunc(weighted),season,generation,handle)
            }
            sql.exec('INSERT OR REPLACE INTO rating_sync VALUES (?,?)',season,version)
        })
        this.ratings=lookup
        this.version=version
        this.checkedAt=Date.now()
    }

    async liveChartRating(key:string,difficulty:string):Promise<{constant:number,playLevel:number,judgment:string|null}|null>{
        await this.ensureRatings()
        const item=this.ratings?.(key,difficulty)
        if(!item)return null
        const playLevel=Number(item.song[item.d+'PlayLevel']), judgment=String(item.song[item.d+'Judgment_en']||item.song[item.d+'Judgment']||'')||null
        const constant=item.kind==='official'&&item.song.hololive!=='true'&&item.d==='ex'&&judgment ? rankedJudgmentConstant(playLevel,judgment,'ex',false)??item.rating : item.rating
        return {constant,playLevel,judgment}
    }

    async playerPosition(handle: string, final = false): Promise<{rank:number|null;index:number}> {
        await this.ensureRatings()
        const normalizedHandle = String(handle).trim()
        if (!normalizedHandle) return {rank:null,index:0}

        const season = final ? seasonAt(seasonAt().startsAt-1) : seasonAt()
        const generation = this.generation(season.id).generation
        const sql = this.ctx.storage.sql
        const player = sql.exec(
            'SELECT handle,idx,weighted,wins FROM players WHERE season=? AND generation=? AND handle=?',
            season.id,generation,normalizedHandle,
        ).toArray()[0]

        if (!player) return {rank:null,index:0}

        const ahead = Number(sql.exec(
            `SELECT COUNT(*) AS n FROM players
            WHERE season=? AND generation=?
            AND (
                idx>?
                OR (idx=? AND weighted>?)
                OR (idx=? AND weighted=? AND wins>?)
                OR (idx=? AND weighted=? AND wins=? AND handle<?)
            )`,
            season.id,generation,
            Number(player.idx),Number(player.idx),Number(player.weighted),
            Number(player.idx),Number(player.weighted),Number(player.wins),
            Number(player.idx),Number(player.weighted),Number(player.wins),
            normalizedHandle,
        ).toArray()[0]?.n ?? 0)

        return {rank:ahead+1,index:Number(player.idx)}
    }

    async recordMatch(match: RankMatch): Promise<RankReceipt> {
        let stage = 'validate'
        try {
            if (
                !match.id ||
                !Number.isFinite(match.endedAt) ||
                !Number.isFinite(match.startedAt) ||
                match.endedAt < match.startedAt ||
                !isRankedTier(match.tier)
            ) throw new Error('Invalid ranked match')

            stage = 'resolve_season'
            const season = seasonAt(match.endedAt)

            if(season.id===seasonAt().id){
                await this.ensureRatings()
                const item=this.ratings?.(match.chart.key,match.chart.difficulty)
                if(item)match={...match,chart:{...match.chart,constant:item.rating,constantSource:'judgment',
                    rating:Number(item.song[item.d+'PlayLevel']),judgment:String(item.song[item.d+'Judgment_en']||item.song[item.d+'Judgment']||'')||null}}
            }
            stage = 'sqlite_transaction'
            return this.ctx.storage.transactionSync(() => {
                const sql = this.ctx.storage.sql
                stage = 'read_existing_receipt'
                const previous = sql.exec(
                    'SELECT receipt FROM receipts WHERE id=?',
                    match.id,
                ).toArray()[0]

                if (previous) {
                    stage = 'parse_existing_receipt'
                    return JSON.parse(String(previous.receipt)) as RankReceipt
                }

                stage = 'read_generation'
                const {generation,resetAt} = this.generation(season.id)
                const receipt: RankReceipt = {
                    id:match.id,
                    season,
                    playedAt:match.endedAt,
                    generation,
                    players:{},
                }

                if (match.startedAt >= resetAt) {
                    stage = 'calculate_awards'
                    const awards = matchAwards(match)
                    for (const {player,perf,outcome,copies} of awards) {
                        stage = 'read_player'
                        const old = sql.exec(
                            'SELECT * FROM players WHERE season=? AND generation=? AND handle=?',
                            season.id,generation,player.handle,
                        ).toArray()[0]

                        stage = 'parse_player_scores'
                        const oldScores = old ? JSON.parse(String(old.scores)) as number[] : []
                        const scores = perf ? topScores(oldScores,perf.pp,copies) : oldScores
                        const weighted = weightedPP(scores)
                        const index = Math.trunc(weighted)
                        const plays = Number(old?.plays ?? 0)+1
                        const wins = Number(old?.wins ?? 0)+(outcome==='win'?1:0)
                        const losses = Number(old?.losses ?? 0)+(outcome==='loss'?1:0)

                        stage = 'write_player'
                        sql.exec(
                            `INSERT OR REPLACE INTO players
                            (season,generation,handle,name,plays,wins,losses,scores,weighted,idx)
                            VALUES (?,?,?,?,?,?,?,?,?,?)`,
                            season.id,generation,player.handle,player.name,
                            plays,wins,losses,JSON.stringify(scores),weighted,index,
                        )

                        if (perf) {
                            stage = 'write_performance'
                            sql.exec(
                                `INSERT INTO performances (
                                    id,season,generation,handle,name,title,chart_key,difficulty,
                                    rating,base_constant,source,pp,grade,tier,played_at,won,
                                    perfect,great,good,miss,combo,total_count,ranked_points,
                                    chart_weight,arc,aim,skill,jacket_url,play_level,note_count,judgment
                                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
                                match.id+':'+player.handle,
                                season.id,generation,player.handle,player.name,
                                match.chart.title,match.chart.key,match.chart.difficulty,
                                perf.rating,perf.baseConstant,
                                match.chart.constantSource??'rating',perf.pp,perf.grade,
                                match.tier,match.endedAt,outcome==='win'?1:0,
                                perf.perfect,perf.great,perf.good,perf.miss,perf.combo,
                                perf.totalCount,perf.points,perf.chartWeight,perf.arc,
                                perf.aim,perf.skill,match.chart.coverUrl??null,
                                match.chart.rating,match.chart.noteCount,
                                match.chart.judgment??null,
                            )
                        }

                        stage = 'build_receipt'
                        receipt.players[player.id] = {
                            handle:player.handle,
                            index,
                            delta:index-Number(old?.idx??0),
                            pp:perf?.pp??0,
                            plays,wins,losses,outcome,
                            completed:Boolean(perf),
                            copies,
                        }
                    }
                }

                stage = 'write_receipt'
                sql.exec(
                    'INSERT INTO receipts (id,receipt) VALUES (?,?)',
                    match.id,JSON.stringify(receipt),
                )
                return receipt
            })
        } catch (error) {
            const detail = error instanceof Error
                ? { name: error.name, message: error.message, stack: error.stack }
                : { name: typeof error, message: String(error), stack: null }
            console.error('[Ranking] recordMatch failed:', {
                ...detail,
                stage,
                matchId: match?.id ?? null,
                tier: match?.tier ?? null,
                chartKey: match?.chart?.key ?? null,
                participantCount: Array.isArray(match?.participants) ? match.participants.length : 0,
            })
            throw error
        }
    }

    async hasPersonalImportScores(handle:string) {
        return this.ctx.storage.sql.exec(`SELECT 1 FROM performances p LEFT JOIN seasons s ON s.season=p.season
            WHERE p.handle=? AND p.generation=COALESCE(s.generation,0) AND p.perfect IS NOT NULL AND p.great IS NOT NULL AND p.good IS NOT NULL AND p.miss IS NOT NULL AND p.combo IS NOT NULL AND p.total_count IS NOT NULL LIMIT 1`,handle).toArray().length>0
    }

    async personalImportRows(handle:string) {
        // Compare every attempt at today's rating, including scores from older seasons.
        return this.ctx.storage.sql.exec(`SELECT p.chart_key,p.difficulty,p.title,p.jacket_url,p.played_at,
            p.perfect,p.great,p.good,p.miss,p.combo,p.total_count,p.grade
            FROM performances p LEFT JOIN seasons s ON s.season=p.season
            WHERE p.handle=? AND p.generation=COALESCE(s.generation,0) AND p.perfect IS NOT NULL AND p.great IS NOT NULL AND p.good IS NOT NULL AND p.miss IS NOT NULL AND p.combo IS NOT NULL AND p.total_count IS NOT NULL
            ORDER BY p.id`,handle).toArray()
    }

    async availableSeasons() {
        const sql = this.ctx.storage.sql
        const rows = sql.exec(
            `SELECT season FROM players
             UNION
             SELECT season FROM performances`,
        ).toArray()

        const seasons = []

        for (const row of rows) {
            const id = String(row.season)
            const season = seasonById(id)
            if (!season) continue

            const generation = this.generation(id).generation
            const players = Number(sql.exec(
                'SELECT COUNT(*) AS n FROM players WHERE season=? AND generation=?',
                id,generation,
            ).toArray()[0]?.n??0)

            const performances = Number(sql.exec(
                'SELECT COUNT(*) AS n FROM performances WHERE season=? AND generation=?',
                id,generation,
            ).toArray()[0]?.n??0)

            if (players===0 && performances===0) continue
            seasons.push({id:season.id,label:season.label,startsAt:season.startsAt,endsAt:season.endsAt,players,performances})
        }

        return seasons.sort((a,b)=>b.startsAt-a.startsAt)
    }

    async leaderboard(seasonId?:string,page=1,generationOverride?:number) {
        const season = seasonId?seasonById(seasonId):seasonAt()
        if (!season) throw new Error('Invalid season')
        await this.ensureRatings()

        const generation = generationOverride??this.generation(season.id).generation
        page = Math.max(1,Math.min(10000,Math.trunc(page)||1))
        const offset = (page-1)*RANKING_SETTINGS.pageSize
        const sql = this.ctx.storage.sql

        const total = Number(sql.exec(
            'SELECT COUNT(*) AS n FROM players WHERE season=? AND generation=?',
            season.id,generation,
        ).toArray()[0]?.n??0)

        const rows = sql.exec(
            `SELECT handle,name,idx,plays,wins,losses FROM players
             WHERE season=? AND generation=?
             ORDER BY idx DESC,weighted DESC,wins DESC,handle ASC
             LIMIT ? OFFSET ?`,
            season.id,generation,RANKING_SETTINGS.pageSize,offset,
        ).toArray()

        return {
            season,generation,page,
            pageCount:Math.max(1,Math.ceil(total/RANKING_SETTINGS.pageSize)),
            total,
            players:rows.map((r,i)=>({
                rank:offset+i+1,
                handle:String(r.handle),
                name:String(r.name),
                index:Number(r.idx),
                plays:Number(r.plays),
                wins:Number(r.wins),
                losses:Number(r.losses),
            })),
        }
    }

    async topPerformances(seasonId?:string,page=1,handle?:string,generationOverride?:number) {
        const season = seasonId?seasonById(seasonId):seasonAt()
        if (!season) throw new Error('Invalid season')
        await this.ensureRatings()

        const generation = generationOverride??this.generation(season.id).generation
        page = Math.max(1,Math.min(10000,Math.trunc(page)||1))
        const offset = (page-1)*RANKING_SETTINGS.pageSize
        const where = handle?'season=? AND generation=? AND handle=?':'season=? AND generation=?'
        const args:(string|number)[] = [season.id,generation,...(handle?[handle]:[])]
        const sql = this.ctx.storage.sql

        const total = Number(sql.exec(
            'SELECT COUNT(*) AS n FROM performances WHERE '+where,
            ...args,
        ).toArray()[0]?.n??0)

        const rows = sql.exec(
            `SELECT
                id,handle,name,title,difficulty,rating,base_constant,pp,grade,
                tier,played_at,won,source,jacket_url,perfect,great,good,miss,
                combo,total_count,ranked_points,chart_weight,arc,aim,skill,
                play_level,note_count,judgment
             FROM performances
             WHERE ${where}
             ORDER BY pp DESC,played_at ASC,id ASC
             LIMIT ? OFFSET ?`,
            ...args,RANKING_SETTINGS.pageSize,offset,
        ).toArray()

        return {
            season,generation,page,
            pageCount:Math.max(1,Math.ceil(total/RANKING_SETTINGS.pageSize)),
            total,
            performances:rows.map((r,i)=>({
                id:String(r.id),
                rank:offset+i+1,
                handle:String(r.handle),
                name:String(r.name),
                title:String(r.title),
                difficulty:String(r.difficulty),
                rating:Number(r.rating),
                baseConstant:Number(r.base_constant),
                constantSource:String(r.source),
                pp:Number(r.pp),
                grade:String(r.grade),
                tier:String(r.tier),
                playedAt:Number(r.played_at),
                won:Boolean(r.won),
                appendApplied:String(r.difficulty).toUpperCase()==='APPEND'&&String(r.source)!=='39s',
                jacketUrl:r.jacket_url?String(r.jacket_url):null,
                statsAvailable:r.perfect!==null&&r.perfect!==undefined,
                perfect:r.perfect==null?null:Number(r.perfect),
                great:r.great==null?null:Number(r.great),
                good:r.good==null?null:Number(r.good),
                miss:r.miss==null?null:Number(r.miss),
                combo:r.combo==null?null:Number(r.combo),
                totalCount:r.total_count==null?null:Number(r.total_count),
                rankedPoints:r.ranked_points==null?null:Number(r.ranked_points),
                chartWeight:r.chart_weight==null?null:Number(r.chart_weight),
                arc:r.arc==null?null:Number(r.arc),
                aim:r.aim==null?null:Number(r.aim),
                skill:r.skill==null?null:Number(r.skill),
                playLevel:r.play_level==null?null:Number(r.play_level),
                noteCount:r.note_count==null?null:Number(r.note_count),
                judgment:r.judgment==null?null:String(r.judgment),
            })),
        }
    }

    async bestPerformances(handle:string,seasonId?:string) {
        const season = seasonId?seasonById(seasonId):seasonAt()
        if (!season) throw new Error('Invalid season')
        await this.ensureRatings()

        const generation = this.generation(season.id).generation
        const sql = this.ctx.storage.sql
        const player = sql.exec(
            `SELECT handle,name,weighted,idx,wins,scores FROM players
             WHERE season=? AND generation=? AND handle=?`,
            season.id,generation,handle,
        ).toArray()[0]

        if (!player) return null

        const ahead = Number(sql.exec(
            `SELECT COUNT(*) AS n FROM players
             WHERE season=? AND generation=?
             AND (
                idx>?
                OR (idx=? AND weighted>?)
                OR (idx=? AND weighted=? AND wins>?)
                OR (idx=? AND weighted=? AND wins=? AND handle<?)
             )`,
            season.id,generation,
            Number(player.idx),Number(player.idx),Number(player.weighted),
            Number(player.idx),Number(player.weighted),Number(player.wins),
            Number(player.idx),Number(player.weighted),Number(player.wins),
            handle,
        ).toArray()[0]?.n??0)

        const rows = sql.exec(
            `SELECT
                id,chart_key,won,title,difficulty,rating,base_constant,pp,grade,source,played_at,
                perfect,great,good,miss,combo,total_count,ranked_points,
                chart_weight,arc,aim,skill,jacket_url,play_level,note_count,judgment
             FROM performances
             WHERE season=? AND generation=? AND handle=?
             ORDER BY pp DESC,played_at ASC,id ASC`,
            season.id,generation,handle,
        ).toArray()

        // Historical B39 is a live projection. Never rewrite a closed leaderboard.
        const lookup=this.ratings
        if(lookup&&season.id!==seasonAt().id){
            for(const row of rows)Object.assign(row,revalue(row,lookup))
            rows.sort((a,b)=>Number(b.pp)-Number(a.pp)||Number(a.played_at)-Number(b.played_at)||String(a.id).localeCompare(String(b.id)))
        }
        const best=rows.flatMap(row=>Number(row.won)?Array.from({length:RANKING_SETTINGS.winnerCopies},()=>row):[row]).slice(0,RANKING_SETTINGS.topCount)
        const totalPP=weightedPP(best.map(row=>Number(row.pp)))
        const performances = []
        for(const row of best){
            const value=Number(row.pp)
            performances.push({
                id:String(row.id),
                rank:performances.length+1,
                pp:value,
                title:String(row.title),
                difficulty:String(row.difficulty),
                rating:Number(row.rating),
                baseConstant:Number(row.base_constant),
                constantSource:String(row.source),
                playLevel:row.play_level==null?null:Number(row.play_level),
                noteCount:row.note_count==null?null:Number(row.note_count),
                judgment:row.judgment==null?null:String(row.judgment),
                appendApplied:String(row.difficulty).toUpperCase()==='APPEND'&&String(row.source)!=='39s',
                grade:String(row.grade),
                playedAt:Number(row.played_at),
                statsAvailable:row.perfect!==null&&row.perfect!==undefined,
                perfect:row.perfect==null?null:Number(row.perfect),
                great:row.great==null?null:Number(row.great),
                good:row.good==null?null:Number(row.good),
                miss:row.miss==null?null:Number(row.miss),
                combo:row.combo==null?null:Number(row.combo),
                totalCount:row.total_count==null?null:Number(row.total_count),
                rankedPoints:row.ranked_points==null?null:Number(row.ranked_points),
                chartWeight:row.chart_weight==null?null:Number(row.chart_weight),
                arc:row.arc==null?null:Number(row.arc),
                aim:row.aim==null?null:Number(row.aim),
                skill:row.skill==null?null:Number(row.skill),
                jacketUrl:row.jacket_url?String(row.jacket_url):null,
            })
        }

        return {
            season,generation,
            handle:String(player.handle),
            name:String(player.name),
            rank:ahead+1,
            index:Math.trunc(totalPP),
            totalPP,
            performances,
        }
    }

    async resetCurrentSeason() {
        const season = seasonAt()
        return this.ctx.storage.transactionSync(()=>{
            const previous = this.generation(season.id).generation
            const generation = previous+1
            this.ctx.storage.sql.exec(
                'INSERT OR REPLACE INTO seasons (season,generation,reset_at) VALUES (?,?,?)',
                season.id,generation,Date.now(),
            )
            return {season,previousGeneration:previous,generation}
        })
    }
}