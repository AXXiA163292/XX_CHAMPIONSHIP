import type { Env } from './types.ts'
import { CHAMPIONSHIP_SHEETS, ensureChampionshipSheets, readChampionshipSheetTab, replaceChampionshipSheetTabs } from './google-sheets.ts'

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

export const USER_DIRECTORY_KEY = 'users/directory.json'

const cleanText = (value: unknown, max: number): string =>
    String(value ?? '').trim().slice(0, max)

export function normalizeDirectoryUser(value: unknown): DirectoryUser | null {
    if (!value || typeof value !== 'object') return null

    const raw = value as Record<string, unknown>
    const handle = cleanText(raw.handle, 24)
    const discordId = cleanText(raw.discordId, 32)

    if (!/^[0-9]{1,24}$/.test(handle)) return null
    if (discordId && !/^[0-9]{1,32}$/.test(discordId)) return null

    const createdAt = cleanText(raw.createdAt, 40) || new Date().toISOString()

    return {
        handle,
        displayName: cleanText(raw.displayName, 48),
        discordId,
        rankedMatch: raw.rankedMatch !== false,
        createdAt,
        updatedAt: cleanText(raw.updatedAt, 40) || createdAt,
    }
}

export function normalizeUserDirectory(value: unknown): UserDirectoryStore {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}
    const usersRaw = Array.isArray(raw.users) ? raw.users : []
    const users: DirectoryUser[] = []
    const handles = new Set<string>()
    const discordIds = new Set<string>()

    for (const entry of usersRaw) {
        const user = normalizeDirectoryUser(entry)
        if (!user || handles.has(user.handle)) continue
        if (user.discordId && discordIds.has(user.discordId)) continue

        handles.add(user.handle)
        if (user.discordId) discordIds.add(user.discordId)
        users.push(user)
    }

    return {
        version: 1,
        updatedAt: cleanText(raw.updatedAt, 40) || new Date(0).toISOString(),
        users: users.slice(0, 5000),
    }
}

const hasGoogleSheets = (env: Env): boolean =>
    Boolean(env.GOOGLE_SHEETS_SPREADSHEET_ID && env.GOOGLE_SERVICE_ACCOUNT_EMAIL && env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY)

const userSheetRows = (store: UserDirectoryStore): (string | number | boolean)[][] => [
    [...CHAMPIONSHIP_SHEETS.Users],
    ...store.users.map(user => [
        user.handle,
        user.displayName,
        user.discordId,
        user.rankedMatch,
        user.createdAt,
        user.updatedAt,
    ]),
]

export async function readUserDirectory(env: Env): Promise<UserDirectoryStore> {
    if (hasGoogleSheets(env)) {
        await ensureChampionshipSheets(env)
        const rows = await readChampionshipSheetTab(env, 'Users')
        if (rows.length > 1) {
            const headers = rows[0]!.map(value => value.trim().toLowerCase())
            const column = (name: string) => headers.indexOf(name.toLowerCase())
            const users = rows.slice(1).map(row => ({
                handle: row[column('Handle')] || '',
                displayName: row[column('Display Name')] || '',
                discordId: row[column('Discord ID')] || '',
                rankedMatch: !['false', '0', 'no', 'off'].includes((row[column('Ranked Match')] || 'true').trim().toLowerCase()),
                createdAt: row[column('Created At')] || '',
                updatedAt: row[column('Updated At')] || '',
            }))
            return normalizeUserDirectory({ updatedAt: new Date().toISOString(), users })
        }

        const bucket = env.COMMUNITY_BUCKET
        const legacy = bucket ? await bucket.get(USER_DIRECTORY_KEY) : null
        if (legacy) {
            const migrated = normalizeUserDirectory(await legacy.json<unknown>())
            await replaceChampionshipSheetTabs(env, { Users: userSheetRows(migrated) })
            const verified = await readChampionshipSheetTab(env, 'Users')
            if (verified.length - 1 !== migrated.users.length) throw new Error('User directory migration verification failed.')
            await bucket!.delete(USER_DIRECTORY_KEY)
            return migrated
        }
        return normalizeUserDirectory(null)
    }

    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) return normalizeUserDirectory(null)
    const object = await bucket.get(USER_DIRECTORY_KEY)
    if (!object) return normalizeUserDirectory(null)
    try {
        return normalizeUserDirectory(await object.json<unknown>())
    } catch (error) {
        console.error('[Users] Could not read user directory:', error)
        return normalizeUserDirectory(null)
    }
}

export async function writeUserDirectory(
    env: Env,
    value: unknown,
): Promise<UserDirectoryStore> {
    const store = normalizeUserDirectory(value)
    store.updatedAt = new Date().toISOString()
    if (hasGoogleSheets(env)) {
        await readUserDirectory(env)
        await replaceChampionshipSheetTabs(env, { Users: userSheetRows(store) })
        const verified = await readChampionshipSheetTab(env, 'Users')
        if (verified.length - 1 !== store.users.length) throw new Error('User directory save verification failed.')
        const check = await readUserDirectory(env)
        if (JSON.stringify(check.users) !== JSON.stringify(store.users)) throw new Error('User directory content verification failed.')
        return store
    }

    const bucket = env.COMMUNITY_BUCKET
    if (!bucket) throw new Error('COMMUNITY_BUCKET is not configured.')
    await bucket.put(USER_DIRECTORY_KEY, JSON.stringify(store), {
        httpMetadata: { contentType: 'application/json' },
    })
    return store
}

export async function readDirectoryUsers(env: Env): Promise<DirectoryUser[]> {
    return (await readUserDirectory(env)).users
}

export function isDirectoryRankedUser(user: DirectoryUser): boolean {
    return user.rankedMatch
}
