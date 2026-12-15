import type { Env } from './types.ts'

export const CHAMPIONSHIP_SPREADSHEET_ID = '1mBDbWoTsZlg-tgdnX7DBCSX1bx6EdEFIaKW6Gb4SkC8'

export const CHAMPIONSHIP_SHEETS = {
    Editions: ['Code', 'Name', 'Theme', 'Active', 'Created At', 'Updated At', 'Periods JSON', 'Qualification Settings JSON', 'Group Stage Settings JSON', 'Finals Settings JSON', 'Chart Visibility JSON'],
    Charts: ['Edition', 'Phase', 'Set', 'Bracket', 'Slot', 'ID', 'Title', 'URL', 'Jacket URL', 'Jacket Preview', 'Artists', 'Author', 'Difficulty', 'Rating', 'Description', 'Note Count', 'Preview URL', 'Alternate URLs JSON', 'Alternate Charts JSON'],
    Groups: ['Edition', 'Group ID', 'Name', 'Set', 'Starts At', 'Ends At'],
    Participants: ['Edition', 'Handle', 'Display Name', 'Group ID', 'Skill', 'Finals Bracket'],
    Results: ['Edition', 'Handle', 'Result ID', 'Phase', 'Label', 'Value', 'Note', 'Updated At'],
    'Qualification Scores': ['Edition', 'Handle', 'Chart ID', 'Difficulty', 'Note Count', 'PP', 'Great', 'Good', 'Miss', 'Combo'],
    Users: ['Handle', 'Display Name', 'Discord ID', 'Ranked Match', 'Created At', 'Updated At'],
    System: ['Key', 'Value'],
} as const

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

async function ensureChampionshipSheetsUncached(env: Env): Promise<void> {
    const spreadsheetId = CHAMPIONSHIP_SPREADSHEET_ID
    if (!spreadsheetId) throw new Error('GOOGLE_SHEETS_SPREADSHEET_ID is missing.')
    const current = await googleSheetsRequest<{ sheets?: { properties: { title: string; sheetId: number } }[] }>(env, '?fields=sheets.properties')
    const existing = new Set((current.sheets || []).map(sheet => sheet.properties.title))
    const names = Object.keys(CHAMPIONSHIP_SHEETS)
    const missing = names.filter(name => !existing.has(name))
    const requests: unknown[] = missing.map(title => ({
        addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } },
    }))
    if (requests.length) {
        await googleSheetsRequest(env, ':batchUpdate', {
            method: 'POST',
            body: JSON.stringify({ requests }),
        })
    }

    const refreshed = await googleSheetsRequest<{ sheets?: { properties: { title: string; sheetId: number } }[] }>(env, '?fields=sheets.properties')
    const ids = new Map((refreshed.sheets || []).map(sheet => [sheet.properties.title, sheet.properties.sheetId]))
    const formatRequests: unknown[] = []
    for (const [title, headers] of Object.entries(CHAMPIONSHIP_SHEETS)) {
        if (!missing.includes(title as keyof typeof CHAMPIONSHIP_SHEETS)) continue
        const sheetId = ids.get(title)
        if (sheetId === undefined) continue
        formatRequests.push(
            { updateCells: { range: { sheetId, startRowIndex: 0, startColumnIndex: 0 }, rows: [{ values: headers.map(value => ({ userEnteredValue: { stringValue: value } })) }], fields: 'userEnteredValue' } },
            { repeatCell: { range: { sheetId, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { backgroundColor: { red: 0.12, green: 0.18, blue: 0.28 }, textFormat: { foregroundColor: { red: 1, green: 1, blue: 1 }, bold: true, fontFamily: 'Arial', fontSize: 10 }, verticalAlignment: 'MIDDLE', wrapStrategy: 'WRAP' } }, fields: 'userEnteredFormat' } },
            { updateSheetProperties: { properties: { sheetId, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
            { setBasicFilter: { filter: { range: { sheetId, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: headers.length } } } },
            { repeatCell: { range: { sheetId, startRowIndex: 1, startColumnIndex: 0 }, cell: { userEnteredFormat: { textFormat: { fontFamily: 'Arial', fontSize: 10 }, verticalAlignment: 'MIDDLE', wrapStrategy: 'WRAP' } }, fields: 'userEnteredFormat.textFormat,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy' } },
        )
    }
        const widths: Record<string, number[]> = {
            Editions: [100,180,120,80,170,170,320,220,220,220,220],
            Charts: [100,110,70,100,60,130,220,260,260,130,160,140,110,90,300,100,220,220,260],
            Groups: [100,110,180,70,180,180],
            Participants: [100,100,180,120,90,120],
            Results: [100,100,130,120,180,220,260,180],
            'Qualification Scores': [100,100,220,110,110,100,100,100,100,100],
            Users: [100,180,180,120,180,180],
            System: [240,180],
        }
        for (const [title, sizes] of Object.entries(widths)) {
            if (!missing.includes(title as keyof typeof CHAMPIONSHIP_SHEETS)) continue
            const sheetId = ids.get(title)
            if (sheetId === undefined) continue
            sizes.forEach((pixelSize, index) => formatRequests.push({
                updateDimensionProperties: {
                    range: { sheetId, dimension: 'COLUMNS', startIndex: index, endIndex: index + 1 },
                    properties: { pixelSize },
                    fields: 'pixelSize',
                },
            }))
            if (title === 'Charts') formatRequests.push({ updateDimensionProperties: { range: { sheetId, dimension: 'ROWS', startIndex: 1, endIndex: 1000 }, properties: { pixelSize: 96 }, fields: 'pixelSize' } })
        }
    if (formatRequests.length) {
        await googleSheetsRequest(env, ':batchUpdate', {
            method: 'POST',
            body: JSON.stringify({ requests: formatRequests }),
        })
    }
}

let sheetsReadyAt = 0
let sheetsReadyPending: Promise<void> | null = null

export async function ensureChampionshipSheets(env: Env): Promise<void> {
    if (Date.now() - sheetsReadyAt < 10 * 60 * 1000) return
    if (!sheetsReadyPending) {
        sheetsReadyPending = ensureChampionshipSheetsUncached(env)
            .then(() => { sheetsReadyAt = Date.now() })
            .catch(error => {
                sheetsReadyAt = 0
                throw error
            })
            .finally(() => { sheetsReadyPending = null })
    }
    await sheetsReadyPending
}

export async function readChampionshipSheetTab(env: Env, tab: keyof typeof CHAMPIONSHIP_SHEETS): Promise<string[][]> {
    const result = await googleSheetsRequest<{ values?: (string | number | boolean)[][] }>(
        env,
        '/values/' + encodeURIComponent("'" + tab.replace(/'/g, "''") + "'!A:Z") + '?valueRenderOption=UNFORMATTED_VALUE',
    )
    return (result.values || []).map(row => row.map(value => String(value ?? '')))
}

export async function readChampionshipSheetTabs(
    env: Env,
    tabs: (keyof typeof CHAMPIONSHIP_SHEETS)[],
): Promise<Partial<Record<keyof typeof CHAMPIONSHIP_SHEETS, string[][]>>> {
    if (!tabs.length) return {}
    const ranges = tabs.map(tab => 'ranges=' + encodeURIComponent("'" + tab.replace(/'/g, "''") + "'!A:Z")).join('&')
    const result = await googleSheetsRequest<{ valueRanges?: { values?: (string | number | boolean)[][] }[] }>(
        env,
        '/values:batchGet?' + ranges + '&valueRenderOption=UNFORMATTED_VALUE',
    )
    const output: Partial<Record<keyof typeof CHAMPIONSHIP_SHEETS, string[][]>> = {}
    tabs.forEach((tab, index) => {
        output[tab] = (result.valueRanges?.[index]?.values || []).map(row => row.map(value => String(value ?? '')))
    })
    return output
}

export async function replaceChampionshipSheetTabs(
    env: Env,
    tabs: Partial<Record<keyof typeof CHAMPIONSHIP_SHEETS, (string | number | boolean)[][]>>,
): Promise<void> {
    await ensureChampionshipSheets(env)
    const data = Object.entries(tabs).map(([tab, values]) => ({
        range: "'" + tab.replace(/'/g, "''") + "'!A1",
        majorDimension: 'ROWS',
        values: values || [],
    }))
    if (!data.length) return
    await googleSheetsRequest(env, '/values:batchClear', {
        method: 'POST',
        body: JSON.stringify({ ranges: data.map(item => item.range.replace('!A1', '!A:Z')) }),
    })
    await googleSheetsRequest(env, '/values:batchUpdate?valueInputOption=USER_ENTERED', {
        method: 'POST',
        body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data }),
    })
}

export async function setChampionshipSystemValue(env: Env, key: string, value: string): Promise<void> {
    const rows = await readChampionshipSheetTab(env, 'System')
    const values = new Map<string, string>()
    for (const row of rows.slice(1)) if (row[0]) values.set(row[0], row[1] || '')
    values.set(key, value)
    await replaceChampionshipSheetTabs(env, {
        System: [['Key', 'Value'], ...Array.from(values, ([name, entry]) => [name, entry])],
    })
}
