export function getRosterPath(userDataPath: string): string
export function getBackupPath(userDataPath: string): string
export function getTempPath(userDataPath: string): string
export function saveRosterFile(userDataPath: string, data: unknown): { success: boolean; error?: string }
export function loadRosterFile(userDataPath: string): { success: boolean; data: any; recoveredFromBackup?: boolean; error?: string }
export function getDataStatus(userDataPath: string): any
export function validateRosterPayload(data: unknown): { valid: boolean; error?: string }
export function isSenderOriginValid(senderFrame: { url?: string } | null | undefined, expectedDistDir?: string): boolean
