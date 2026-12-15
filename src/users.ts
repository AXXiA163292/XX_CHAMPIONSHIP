import type { Env } from './types.ts'
import { USER_SHEET_HEADERS, ensureChampionshipSheets, readChampionshipSheetTab, replaceChampionshipSheetTabs } from './google-sheets.ts'
import { DEFAULT_REGISTERED_USERS } from './ranking.ts'

export type DirectoryUser = {
    handle: string
    displayName: string
    discordId: string
    rankedMatch: boolean
    createdAt: string
    updatedAt: string
}

export type UserDirectoryStore = {
    version: 1
    updatedAt: string
    users: DirectoryUser[]
}

const cleanText = (value: unknown,max: number): string => String(value ?? '').trim().slice(0,max)

export function normalizeDirectoryUser(value: unknown): DirectoryUser | null {
    if (!value || typeof value !== 'object') return null
    const raw=value as Record<string,unknown>
    const handle=cleanText(raw.handle,24)
    const discordId=cleanText(raw.discordId,32)
    if(!/^[0-9]{1,24}$/.test(handle)) return null
    if(discordId && !/^[0-9]{1,32}$/.test(discordId)) return null
    const createdAt=cleanText(raw.createdAt,40) || new Date().toISOString()
    return {handle,displayName:cleanText(raw.displayName,48),discordId,rankedMatch:raw.rankedMatch!==false,createdAt,updatedAt:cleanText(raw.updatedAt,40)||createdAt}
}

export function normalizeUserDirectory(value: unknown): UserDirectoryStore {
    const raw=value && typeof value==='object'?value as Record<string,unknown>:{}
    const usersRaw=Array.isArray(raw.users)?raw.users:[]
    const users:DirectoryUser[]=[]
    const handles=new Set<string>()
    const discordIds=new Set<string>()
    for(const entry of usersRaw){
        const user=normalizeDirectoryUser(entry)
        if(!user||handles.has(user.handle)) continue
        if(user.discordId&&discordIds.has(user.discordId)) continue
        handles.add(user.handle)
        if(user.discordId) discordIds.add(user.discordId)
        users.push(user)
    }
    return {version:1,updatedAt:cleanText(raw.updatedAt,40)||new Date(0).toISOString(),users:users.slice(0,5000)}
}

const hasGoogleSheets=(env:Env):boolean=>{
    if(!env.GOOGLE_SERVICE_ACCOUNT_EMAIL||!(env.GOOGLE_SERVICE_ACCOUNT_KEY||env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY)) throw new Error('Google Sheets is the user directory source of truth. Configure the Google service-account credentials in the Worker.')
    return true
}

function parseUsers(rows:string[][]):UserDirectoryStore|null{
    const headerIndex=rows.findIndex(row=>row.some(cell=>cell.trim().toLowerCase()==='handle'))
    if(headerIndex<0) return null
    const headers=rows[headerIndex]!.map(value=>value.trim().toLowerCase())
    const column=(name:string)=>headers.indexOf(name.toLowerCase())
    const users=rows.slice(headerIndex+1).map(row=>({
        handle:row[column('Handle')]||'',
        displayName:row[column('Display Name')]||'',
        discordId:row[column('Discord ID')]||'',
        rankedMatch:!['false','0','no','off'].includes((row[column('Ranked Match')]||'true').trim().toLowerCase()),
        createdAt:row[column('Created At')]||'',
        updatedAt:row[column('Updated At')]||'',
    }))
    return normalizeUserDirectory({updatedAt:new Date().toISOString(),users})
}

function userSheetRows(store:UserDirectoryStore):(string|number|boolean)[][]{
    return [['XX! USER DIRECTORY'],[],[...USER_SHEET_HEADERS],...store.users.map(user=>[user.handle,user.displayName,user.discordId,user.rankedMatch,user.createdAt,user.updatedAt])]
}

async function loadUserDirectory(env:Env):Promise<UserDirectoryStore>{
    hasGoogleSheets(env)
    await ensureChampionshipSheets(env)
    const rows=await readChampionshipSheetTab(env,'User')
    const existing=parseUsers(rows)
    if(existing){
        if(rows.some(row=>row[0]==='SYSTEM'||row[0]==='USERS'))await replaceChampionshipSheetTabs(env,{User:userSheetRows(existing)})
        return existing
    }
    const initial=normalizeUserDirectory({users:DEFAULT_REGISTERED_USERS.map(user=>({...user,displayName:'',rankedMatch:true,createdAt:new Date(0).toISOString(),updatedAt:new Date(0).toISOString()}))})
    await replaceChampionshipSheetTabs(env,{User:userSheetRows(initial)})
    const verified=parseUsers(await readChampionshipSheetTab(env,'User'))
    if(!verified||verified.users.length!==initial.users.length) throw new Error('User directory initialization verification failed.')
    return verified
}

let directoryCache:{value:UserDirectoryStore;expiresAt:number}|null=null
let directoryPending:Promise<UserDirectoryStore>|null=null

export async function readUserDirectory(env:Env):Promise<UserDirectoryStore>{
    if(directoryCache&&Date.now()<directoryCache.expiresAt) return normalizeUserDirectory(directoryCache.value)
    if(directoryPending) return normalizeUserDirectory(await directoryPending)
    directoryPending=loadUserDirectory(env)
    try{
        const value=await directoryPending
        directoryCache={value,expiresAt:Date.now()+60_000}
        return normalizeUserDirectory(value)
    }finally{directoryPending=null}
}

export async function writeUserDirectory(env:Env,value:unknown):Promise<UserDirectoryStore>{
    hasGoogleSheets(env)
    const store=normalizeUserDirectory(value)
    store.updatedAt=new Date().toISOString()
    await replaceChampionshipSheetTabs(env,{User:userSheetRows(store)})
    const verified=parseUsers(await readChampionshipSheetTab(env,'User'))
    if(!verified||JSON.stringify(verified.users)!==JSON.stringify(store.users)) throw new Error('User directory save verification failed.')
    directoryCache={value:verified,expiresAt:Date.now()+60_000}
    return verified
}

export async function readDirectoryUsers(env:Env):Promise<DirectoryUser[]>{return (await readUserDirectory(env)).users}
export function isDirectoryRankedUser(user:DirectoryUser):boolean{return user.rankedMatch}
