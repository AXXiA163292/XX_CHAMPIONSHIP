import type { Env } from './types.ts'
import { readChampionshipSheetTab } from './google-sheets.ts'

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
    if(!env.GOOGLE_SERVICE_ACCOUNT_EMAIL||!(env.GOOGLE_SERVICE_ACCOUNT_KEY||env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY)) throw new Error('Google Sheets credentials are required for the one-time user directory migration.')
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

// Read the legacy sheet once, without modifying it.
export async function loadLegacyUserDirectory(env:Env):Promise<UserDirectoryStore>{
    hasGoogleSheets(env)
    const rows=await readChampionshipSheetTab(env,'Index')
    const existing=parseUsers(rows)
    if(!existing) throw new Error('Cannot migrate user directory: Index header missing.')
    const header=rows.findIndex(row=>row.some(cell=>cell.trim().toLowerCase()==='handle'))
    const column=rows[header]!.findIndex(cell=>cell.trim().toLowerCase()==='handle')
    const count=rows.slice(header+1).filter(row=>String(row[column]||'').trim()).length
    if(existing.users.length!==count) throw new Error('Cannot migrate user directory: invalid or duplicate users.')
    return existing
}

function directoryStub(env:Env){
    return env.CHAMPIONSHIP.get(env.CHAMPIONSHIP.idFromName('user-directory'))
}

export async function readUserDirectory(env:Env):Promise<UserDirectoryStore>{
    return directoryStub(env).directoryRead()
}

export async function writeUserDirectory(env:Env,value:unknown):Promise<UserDirectoryStore>{
    return directoryStub(env).directoryWrite(normalizeUserDirectory(value))
}

export async function readDirectoryUsers(env:Env):Promise<DirectoryUser[]>{return (await readUserDirectory(env)).users}
export function isDirectoryRankedUser(user:DirectoryUser):boolean{return user.rankedMatch}
