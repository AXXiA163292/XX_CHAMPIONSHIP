import type { Env } from './types.ts'

export const CHAMPIONSHIP_SPREADSHEET_ID = '1mBDbWoTsZlg-tgdnX7DBCSX1bx6EdEFIaKW6Gb4SkC8'

export const LEGACY_CHAMPIONSHIP_SHEETS = {
    Editions: ['Code', 'Name', 'Theme', 'Active', 'Created At', 'Updated At', 'Periods JSON', 'Qualification Settings JSON', 'Group Stage Settings JSON', 'Finals Settings JSON', 'Chart Visibility JSON'],
    Charts: ['Edition', 'Phase', 'Set', 'Bracket', 'Slot', 'ID', 'Title', 'URL', 'Jacket URL', 'Jacket Preview', 'Artists', 'Author', 'Difficulty', 'Rating', 'Description', 'Note Count', 'Preview URL', 'Alternate URLs JSON', 'Alternate Charts JSON'],
    Groups: ['Edition', 'Group ID', 'Name', 'Set', 'Starts At', 'Ends At'],
    Participants: ['Edition', 'Handle', 'Display Name', 'Group ID', 'Skill', 'Finals Bracket'],
    Results: ['Edition', 'Handle', 'Result ID', 'Phase', 'Label', 'Value', 'Note', 'Updated At'],
    'Qualification Scores': ['Edition', 'Handle', 'Chart ID', 'Difficulty', 'Note Count', 'PP', 'Great', 'Good', 'Miss', 'Combo'],
    Users: ['Handle', 'Display Name', 'Discord ID', 'Ranked Match', 'Created At', 'Updated At'],
    System: ['Key', 'Value'],
} as const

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
        scope: 'https://www.googleapis.com/auth/spreadsheets',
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
): Promise<T> {
    const spreadsheetId = CHAMPIONSHIP_SPREADSHEET_ID
    if (!spreadsheetId) throw new Error('GOOGLE_SHEETS_SPREADSHEET_ID is missing.')
    const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets/' + spreadsheetId + path, {
        ...init,
        headers: {
            Authorization: 'Bearer ' + await accessToken(env),
            'Content-Type': 'application/json',
            ...(init.headers || {}),
        },
    })
    if (!response.ok) throw new Error('Google Sheets API ' + response.status + ': ' + (await response.text()).slice(0, 500))
    if (response.status === 204) return undefined as T
    return await response.json() as T
}

async function listSheetProperties(env: Env): Promise<{title:string;sheetId:number}[]> {
    const result = await googleSheetsRequest<{sheets?:{properties:{title:string;sheetId:number}}[]}>(env,'?fields=sheets.properties')
    return (result.sheets || []).map(sheet => sheet.properties)
}

async function ensureNamedSheets(env: Env, definitions: Record<string,string[]>): Promise<void> {
    const existing = await listSheetProperties(env)
    const existingNames = new Set(existing.map(sheet => sheet.title))
    const missing = Object.entries(definitions).filter(([title]) => !existingNames.has(title))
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
            {repeatCell:{range:{sheetId,startRowIndex:0,endRowIndex:1},cell:{userEnteredFormat:{backgroundColor:{red:0.12,green:0.18,blue:0.28},textFormat:{foregroundColor:{red:1,green:1,blue:1},bold:true,fontFamily:'Arial',fontSize:10},verticalAlignment:'MIDDLE',wrapStrategy:'WRAP'}},fields:'userEnteredFormat'}},
            {updateSheetProperties:{properties:{sheetId,gridProperties:{frozenRowCount:1}},fields:'gridProperties.frozenRowCount'}},
            {setBasicFilter:{filter:{range:{sheetId,startRowIndex:0,startColumnIndex:0,endColumnIndex:headers.length}}}},
            {repeatCell:{range:{sheetId,startRowIndex:1,startColumnIndex:0},cell:{userEnteredFormat:{textFormat:{fontFamily:'Arial',fontSize:10},verticalAlignment:'MIDDLE',wrapStrategy:'WRAP'}},fields:'userEnteredFormat.textFormat,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy'}},
        )
        headers.forEach((header,index)=>requests.push({updateDimensionProperties:{range:{sheetId,dimension:'COLUMNS',startIndex:index,endIndex:index+1},properties:{pixelSize:/JSON|Description|URL|Note/i.test(header)?260:/Title|Name|Handle/i.test(header)?180:125},fields:'pixelSize'}}))
    }
    if (requests.length) await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests})})
}

let sheetsReadyAt = 0
let sheetsReadyPending: Promise<void> | null = null

export async function ensureChampionshipSheets(env: Env): Promise<void> {
    if (Date.now() - sheetsReadyAt < 10 * 60 * 1000) return
    if (!sheetsReadyPending) {
        sheetsReadyPending = ensureNamedSheets(env,{User:['XX! USER DIRECTORY']})
            .then(()=>{sheetsReadyAt=Date.now()})
            .catch(error=>{sheetsReadyAt=0;throw error})
            .finally(()=>{sheetsReadyPending=null})
    }
    await sheetsReadyPending
}

export async function ensureEditionSheets(env: Env, editions: {code:string;name:string}[]): Promise<void> {
    const definitions: Record<string,string[]> = {}
    for (const edition of editions) definitions[edition.code] = ['XX! CHAMPIONSHIP',edition.name,edition.code]
    if (Object.keys(definitions).length) await ensureNamedSheets(env,definitions)
}

export async function readChampionshipSheetTab(env: Env, tab: string): Promise<string[][]> {
    const result = await googleSheetsRequest<{values?:(string|number|boolean)[][]}>(env,'/values/'+encodeURIComponent("'"+tab.replace(/'/g,"''")+"'!A:ZZ")+'?valueRenderOption=UNFORMATTED_VALUE')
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
    const ranges=tabs.map(tab=>'ranges='+encodeURIComponent("'"+tab.replace(/'/g,"''")+"'!A:ZZ")).join('&')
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
    await ensureNamedSheets(env,definitions)
    const data=Object.entries(tabs).map(([tab,values])=>({range:"'"+tab.replace(/'/g,"''")+"'!A1",majorDimension:'ROWS',values}))
    await googleSheetsRequest(env,'/values:batchClear',{method:'POST',body:JSON.stringify({ranges:data.map(item=>item.range.replace('!A1','!A:ZZ'))})})
    await googleSheetsRequest(env,'/values:batchUpdate?valueInputOption=USER_ENTERED',{method:'POST',body:JSON.stringify({valueInputOption:'USER_ENTERED',data})})
    const properties=await listSheetProperties(env)
    const ids=new Map(properties.map(sheet=>[sheet.title,sheet.sheetId]))
    const requests:unknown[]=[]
    const palettes:Record<string,{red:number;green:number;blue:number}>={
        WINTER:{red:60/255,green:120/255,blue:216/255},
        SPRING:{red:106/255,green:168/255,blue:79/255},
        SUMMER:{red:230/255,green:145/255,blue:56/255},
        FALL:{red:170/255,green:38/255,blue:11/255},
        ULTIMATE:{red:103/255,green:78/255,blue:167/255},
    }
    for(const [name,rows] of Object.entries(tabs)){
        const sheetId=ids.get(name)
        if(sheetId===undefined)continue
        const title=String(rows[0]?.[0]||'')
        const theme=Object.keys(palettes).find(key=>title.toUpperCase().includes(key))||'WINTER'
        const accent=palettes[theme]!
        const sectionRows=new Set<number>()
        const headerRows=new Set<number>()
        rows.forEach((row,index)=>{
            const first=String(row[0]||'').trim().toUpperCase()
            if(['OVERVIEW','PERIODS','QUALIFICATIONS','GROUP PHASE','FINALS','GROUPS','PARTICIPANTS','RESULTS','QUALIFICATION SCORES'].includes(first))sectionRows.add(index)
            if(['SLOT','GROUP ID','HANDLE'].includes(first)||row.some(cell=>['Handle','Phase','Group ID','Result ID','Chart ID'].includes(String(cell))))headerRows.add(index)
        })
        requests.push({updateDimensionProperties:{range:{sheetId,dimension:'ROWS',startIndex:0,endIndex:Math.max(rows.length,2)},properties:{hiddenByUser:false},fields:'hiddenByUser'}})
        requests.push(
            {repeatCell:{range:{sheetId,startRowIndex:0,endRowIndex:1},cell:{userEnteredFormat:{backgroundColor:accent,textFormat:{foregroundColor:{red:1,green:1,blue:1},bold:true,fontFamily:'Arial',fontSize:16},verticalAlignment:'MIDDLE'}},fields:'userEnteredFormat'}},
            {updateDimensionProperties:{range:{sheetId,dimension:'ROWS',startIndex:0,endIndex:1},properties:{pixelSize:60},fields:'pixelSize'}},
            {updateSheetProperties:{properties:{sheetId,gridProperties:{frozenRowCount:1}},fields:'gridProperties.frozenRowCount'}},
        )
        for(const index of sectionRows)requests.push(
            {repeatCell:{range:{sheetId,startRowIndex:index,endRowIndex:index+1},cell:{userEnteredFormat:{backgroundColor:{red:accent.red*0.88+0.12,green:accent.green*0.88+0.12,blue:accent.blue*0.88+0.12},textFormat:{foregroundColor:{red:0.12,green:0.16,blue:0.22},bold:true,fontFamily:'Arial',fontSize:11},verticalAlignment:'MIDDLE'}},fields:'userEnteredFormat'}},
            {updateDimensionProperties:{range:{sheetId,dimension:'ROWS',startIndex:index,endIndex:index+1},properties:{pixelSize:45},fields:'pixelSize'}},
        )
        for(const index of headerRows)requests.push(
            {repeatCell:{range:{sheetId,startRowIndex:index,endRowIndex:index+1},cell:{userEnteredFormat:{backgroundColor:accent,textFormat:{foregroundColor:{red:1,green:1,blue:1},bold:true,fontFamily:'Arial',fontSize:10},verticalAlignment:'MIDDLE',wrapStrategy:'WRAP'}},fields:'userEnteredFormat'}},
            {updateDimensionProperties:{range:{sheetId,dimension:'ROWS',startIndex:index,endIndex:index+1},properties:{pixelSize:45},fields:'pixelSize'}},
        )
        requests.push(
            {repeatCell:{range:{sheetId,startRowIndex:1,endRowIndex:Math.max(rows.length,2)},cell:{userEnteredFormat:{textFormat:{fontFamily:'Arial',fontSize:10},verticalAlignment:'MIDDLE',wrapStrategy:'WRAP'}},fields:'userEnteredFormat.textFormat,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy'}},
            {updateDimensionProperties:{range:{sheetId,dimension:'ROWS',startIndex:1,endIndex:Math.max(rows.length,2)},properties:{pixelSize:30},fields:'pixelSize'}},
        )
        for(const index of sectionRows)requests.push({updateDimensionProperties:{range:{sheetId,dimension:'ROWS',startIndex:index,endIndex:index+1},properties:{pixelSize:45},fields:'pixelSize'}})
        for(const index of headerRows)requests.push({updateDimensionProperties:{range:{sheetId,dimension:'ROWS',startIndex:index,endIndex:index+1},properties:{pixelSize:45},fields:'pixelSize'}})
        const maxColumns=Math.max(1,...rows.map(row=>row.length))
        for(let index=0;index<maxColumns;index++)requests.push({updateDimensionProperties:{range:{sheetId,dimension:'COLUMNS',startIndex:index,endIndex:index+1},properties:{pixelSize:index===0?150:index===1?170:145},fields:'pixelSize'}})
        if(name==='User'){
            const userHeader=rows.findIndex(row=>String(row[0]||'').toLowerCase()==='handle')
            if(userHeader>=0)requests.push({setBasicFilter:{filter:{range:{sheetId,startRowIndex:userHeader,startColumnIndex:0,endColumnIndex:maxColumns}}}})
        }else{
            const participantHeader=rows.findIndex(row=>String(row[0]||'').toLowerCase()==='handle')
            if(participantHeader>=0)requests.push({setBasicFilter:{filter:{range:{sheetId,startRowIndex:participantHeader,startColumnIndex:0,endColumnIndex:maxColumns}}}})
        }
    }
    if(requests.length)await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests})})
}

export async function setChampionshipSystemValue(env: Env,key: string,value: string): Promise<void> {
    const rows=await readChampionshipSheetTab(env,'User')
    const marker=rows.findIndex(row=>row[0]==='SYSTEM')
    const end=rows.findIndex((row,index)=>index>marker && row[0]==='USERS')
    const systemRows=marker>=0?rows.slice(marker+2,end>marker?end:undefined):[]
    const values=new Map<string,string>()
    for(const row of systemRows) if(row[0]) values.set(row[0],row[1] || '')
    values.set(key,value)
    const userStart=end>=0?end+2:0
    const userRows=userStart?rows.slice(userStart):[]
    const output=[['XX! USER DIRECTORY'],[],['SYSTEM'],['Key','Value'],...Array.from(values,([k,v])=>[k,v]),[],['USERS'],USER_SHEET_HEADERS as unknown as string[],...userRows.slice(userRows[0]?.[0]==='Handle'?1:0)]
    await replaceChampionshipSheetTabs(env,{User:output})
}

export async function listChampionshipSheetNames(env: Env): Promise<string[]> {
    return (await listSheetProperties(env)).map(sheet=>sheet.title)
}

export async function deleteChampionshipSheetTabs(env: Env,names: string[]): Promise<void> {
    const sheets=await listSheetProperties(env)
    const byName=new Map(sheets.map(sheet=>[sheet.title,sheet.sheetId]))
    const requests=names.filter(name=>name!=='User').flatMap(name=>{const sheetId=byName.get(name);return sheetId===undefined?[]:[{deleteSheet:{sheetId}}]})
    if(requests.length) await googleSheetsRequest(env,':batchUpdate',{method:'POST',body:JSON.stringify({requests})})
}
