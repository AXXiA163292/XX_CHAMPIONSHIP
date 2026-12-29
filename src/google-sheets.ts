import type { Env } from './types.ts'

export const CHAMPIONSHIP_SPREADSHEET_ID = '1mBDbWoTsZlg-tgdnX7DBCSX1bx6EdEFIaKW6Gb4SkC8'

export const USER_SHEET_HEADERS = ['Handle', 'Display Name', 'Discord ID', 'Ranked Match', 'Created At', 'Updated At'] as const


let cachedToken = ''
let cachedTokenExpiresAt = 0

const encoder = new TextEncoder()
const base64url = (bytes: Uint8Array): string => {
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return btoa(binary).replaceAll('=', '').replaceAll('+', '-').replaceAll('/', '_')
}
const encodeJson = (value: unknown): string => base64url(encoder.encode(JSON.stringify(value)))

function privateKeyBytes(pem: string): Uint8Array {
    const body = pem.replace('-----BEGIN PRIVATE KEY-----', '').replace('-----END PRIVATE KEY-----', '').replaceAll('\n', '').replaceAll('\r', '').replaceAll(' ', '')
    const binary = atob(body)
    return Uint8Array.from(binary, char => char.charCodeAt(0))
}

async function accessToken(env: Env): Promise<string> {
    if (cachedToken && Date.now() < cachedTokenExpiresAt - 60_000) return cachedToken
    const email = String(env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim()
    const privateKey = String(env.GOOGLE_SERVICE_ACCOUNT_KEY || env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '').replace(/\\n/g, '\n')
    if (!email || !privateKey) throw new Error('Google Sheets service-account credentials are missing.')

    const now = Math.floor(Date.now() / 1000)
    const unsigned = encodeJson({ alg: 'RS256', typ: 'JWT' }) + '.' + encodeJson({
        iss: email,
        scope: 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.metadata.readonly',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
    })
    const key = await crypto.subtle.importKey(
        'pkcs8',
        privateKeyBytes(privateKey),
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['sign'],
    )
    const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(unsigned)))
    const assertion = unsigned + '.' + base64url(signature)
    const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            assertion,
        }),
    })
    if (!response.ok) throw new Error('Google OAuth failed: ' + response.status + ' ' + (await response.text()).slice(0, 300))
    const result = await response.json() as { access_token?: string; expires_in?: number }
    if (!result.access_token) throw new Error('Google OAuth returned no access token.')
    cachedToken = result.access_token
    cachedTokenExpiresAt = Date.now() + Math.max(60, Number(result.expires_in) || 3600) * 1000
    return cachedToken
}

export async function googleSheetsRequest<T>(
    env: Env,
    path: string,
    init: RequestInit = {},
    spreadsheetId = CHAMPIONSHIP_SPREADSHEET_ID,
): Promise<T> {
    if (!spreadsheetId) throw new Error('GOOGLE_SHEETS_SPREADSHEET_ID is missing.')
    const read=!init.method||init.method.toUpperCase()==='GET'
    let response:Response
    for(let attempt=0;;attempt++){
        try{
            response=await fetch('https://sheets.googleapis.com/v4/spreadsheets/' + spreadsheetId + path, {
                ...init,
                headers:{Authorization:'Bearer '+await accessToken(env),'Content-Type':'application/json',...(init.headers||{})},
            })
        }catch(error){if(!read||attempt>=2)throw error;await new Promise(resolve=>setTimeout(resolve,500*2**attempt));continue}
        if(response.status===429){
            await response.body?.cancel().catch(()=>{})
            throw new Error('Google Sheets is busy. Wait one minute and try again.')
        }
        if(!read||attempt>=2||response.status<500)break
        await response.body?.cancel().catch(()=>{})
        await new Promise(resolve=>setTimeout(resolve,500*2**attempt))
    }
    if (!response.ok) throw new Error('Google Sheets API ' + response.status + ': ' + (await response.text()).slice(0, 500))
    if (response.status === 204) return undefined as T
    return await response.json() as T
}

async function listSheetProperties(env: Env): Promise<{title:string;sheetId:number;gridProperties?:{rowCount:number;columnCount:number}}[]> {
    const result = await googleSheetsRequest<{sheets?:{properties:{title:string;sheetId:number;gridProperties?:{rowCount:number;columnCount:number}}}[]}>(env,'?fields=sheets.properties')
    return (result.sheets || []).map(sheet => sheet.properties)
}

async function ensureNamedSheets(env: Env, definitions: Record<string,string[]>) {
    const existing = await listSheetProperties(env)
    const existingNames = new Set(existing.map(sheet => sheet.title))
    const missing = Object.entries(definitions).filter(([title]) => !existingNames.has(title))
    if (!missing.length) return existing
    if (missing.length) {
        await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests:missing.map(([title])=>({addSheet:{properties:{title,gridProperties:{frozenRowCount:1}}}}))})})
    }
    const refreshed = await listSheetProperties(env)
    const ids = new Map(refreshed.map(sheet=>[sheet.title,sheet.sheetId]))
    const requests: unknown[] = []
    for (const [title,headers] of missing) {
        const sheetId = ids.get(title)
        if (sheetId === undefined) continue
        requests.push(
            {updateCells:{range:{sheetId,startRowIndex:0,startColumnIndex:0},rows:[{values:headers.map(value=>({userEnteredValue:{stringValue:value}}))}],fields:'userEnteredValue'}},
            {repeatCell:{range:{sheetId,startRowIndex:0,endRowIndex:1},cell:{userEnteredFormat:{backgroundColor:{red:0.12,green:0.18,blue:0.28},textFormat:{foregroundColor:{red:1,green:1,blue:1},bold:true,fontFamily:'Montserrat',fontSize:10},verticalAlignment:'MIDDLE',wrapStrategy:'WRAP'}},fields:'userEnteredFormat'}},
            {updateSheetProperties:{properties:{sheetId,gridProperties:{frozenRowCount:1}},fields:'gridProperties.frozenRowCount'}},
            {setBasicFilter:{filter:{range:{sheetId,startRowIndex:0,startColumnIndex:0,endColumnIndex:headers.length}}}},
            {repeatCell:{range:{sheetId,startRowIndex:1,startColumnIndex:0},cell:{userEnteredFormat:{textFormat:{fontFamily:'Red Hat Display',fontSize:10},verticalAlignment:'MIDDLE',wrapStrategy:'WRAP'}},fields:'userEnteredFormat.textFormat.fontFamily,userEnteredFormat.textFormat.fontSize,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy'}},
        )
        headers.forEach((header,index)=>requests.push({updateDimensionProperties:{range:{sheetId,dimension:'COLUMNS',startIndex:index,endIndex:index+1},properties:{pixelSize:/JSON|Description|URL|Note/i.test(header)?260:/Title|Name|Handle/i.test(header)?180:125},fields:'pixelSize'}}))
    }
    if (requests.length) await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests})})
    return refreshed
}

let sheetsReadyAt = 0
// Only cache the completed readiness check, never another request's pending I/O.
export async function ensureChampionshipSheets(env: Env): Promise<void> {
    if (Date.now() - sheetsReadyAt < 10 * 60 * 1000) return
    const sheets=await listSheetProperties(env)
    if(!sheets.some(s=>s.title==='Index')){
        const old=sheets.find(s=>s.title==='User')
        try {
            if(old)await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{updateSheetProperties:{properties:{sheetId:old.sheetId,title:'Index'},fields:'title'}}]})})
            else await ensureNamedSheets(env,{Index:['XX! INDEX']})
        } catch(error) {
            // Another request may have initialized the sheet in the meantime.
            if(!(await listSheetProperties(env)).some(s=>s.title==='Index'))throw error
        }
    }
    sheetsReadyAt=Date.now()
}

export async function ensureEditionSheets(env: Env, editions: {code:string;name:string}[]): Promise<void> {
    const definitions: Record<string,string[]> = {}
    for (const edition of editions) definitions[edition.code] = ['XX! CHAMPIONSHIP',edition.name,edition.code]
    if (Object.keys(definitions).length) await ensureNamedSheets(env,definitions)
}

export async function readChampionshipSheetTab(env: Env, tab: string): Promise<string[][]> {
    const result = await googleSheetsRequest<{values?:(string|number|boolean)[][]}>(env,'/values/'+encodeURIComponent("'"+tab.replace(/'/g,"''")+"'")+'?valueRenderOption=UNFORMATTED_VALUE')
    return (result.values || []).map(row=>row.map(value=>String(value ?? '')))
}

export async function readChampionshipSheetRanges(env:Env,ranges:{tab:string;range:string}[]):Promise<string[][][]>{
    if(!ranges.length)return []
    const params=ranges.map(item=>'ranges='+encodeURIComponent("'"+item.tab.replace(/'/g,"''")+"'!"+item.range)).join('&')
    const result=await googleSheetsRequest<{valueRanges?:{values?:(string|number|boolean)[][]}[]}>(env,'/values:batchGet?'+params+'&valueRenderOption=UNFORMATTED_VALUE')
    return ranges.map((_,index)=>(result.valueRanges?.[index]?.values||[]).map(row=>row.map(value=>String(value??''))))
}

export async function readChampionshipSheetTabs(env: Env, tabs: string[]): Promise<Record<string,string[][]>> {
    if (!tabs.length) return {}
    const ranges=tabs.map(tab=>'ranges='+encodeURIComponent("'"+tab.replace(/'/g,"''")+"'")).join('&')
    const result=await googleSheetsRequest<{valueRanges?:{values?:(string|number|boolean)[][]}[]}>(env,'/values:batchGet?'+ranges+'&valueRenderOption=UNFORMATTED_VALUE')
    const output:Record<string,string[][]>={}
    tabs.forEach((tab,index)=>{output[tab]=(result.valueRanges?.[index]?.values || []).map(row=>row.map(value=>String(value ?? '')))})
    return output
}

export async function replaceChampionshipSheetTabs(env:Env,tabs:Record<string,(string|number|boolean)[][]>):Promise<void>{
    const names=Object.keys(tabs)
    if(!names.length)return
    const definitions:Record<string,string[]>={}
    for(const [name,rows] of Object.entries(tabs))definitions[name]=(rows[0]||[]).map(String)
    const properties=await ensureNamedSheets(env,definitions)
    const requests:unknown[]=[]
    for(const [name,rows] of Object.entries(tabs)){
        const sheet=properties.find(item=>item.title===name)
        if(!sheet)throw new Error('Missing sheet: '+name)
        const grid=sheet.gridProperties
        const height=Math.max(grid?.rowCount||1000,rows.length)
        const width=Math.max(grid?.columnCount||26,...rows.map(row=>row.length))
        if(height!==grid?.rowCount||width!==grid?.columnCount)requests.push({updateSheetProperties:{properties:{sheetId:sheet.sheetId,gridProperties:{rowCount:height,columnCount:width}},fields:'gridProperties.rowCount,gridProperties.columnCount'}})
        requests.push({updateCells:{range:{sheetId:sheet.sheetId,startRowIndex:0,endRowIndex:height,startColumnIndex:0,endColumnIndex:width},rows:rows.map(row=>({values:row.map(value=>({userEnteredValue:typeof value==='boolean'?{boolValue:value}:typeof value==='number'?{numberValue:value}:{stringValue:value}}))})),fields:'userEnteredValue'}})
    }
    await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests})})

}

export async function listChampionshipSheetNames(env: Env): Promise<string[]> {
    return (await listSheetProperties(env)).map(sheet=>sheet.title)
}

export async function deleteChampionshipSheetTabs(env: Env,names: string[]): Promise<void> {
    if(!names.length)return
    const sheets=await listSheetProperties(env)
    const byName=new Map(sheets.map(sheet=>[sheet.title,sheet.sheetId]))
    const requests=names.filter(name=>name!=='Index').flatMap(name=>{const sheetId=byName.get(name);return sheetId===undefined?[]:[{deleteSheet:{sheetId}}]})
    if(requests.length) await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests})})
}

/** A hidden tab is not private. Verify file-level visibility before storing embargoed charts. */
export async function championshipChartStorageRestricted(env:Env):Promise<boolean>{
    const url='https://www.googleapis.com/drive/v3/files/'+CHAMPIONSHIP_SPREADSHEET_ID+'?fields=permissions(type,role,view),trashed&includePermissionsForView=published'
    const response=await fetch(url,{headers:{Authorization:'Bearer '+await accessToken(env)},signal:AbortSignal.timeout(15000)})
    if(!response.ok)return false
    const result=await response.json<{trashed?:boolean;permissions?:{type?:string;role?:string;view?:string}[]}>()
    return !result.trashed&&!!result.permissions?.length&&result.permissions.every(p=>p.type==='user'&&p.view!=='published')
}
