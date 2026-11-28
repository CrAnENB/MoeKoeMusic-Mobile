import * as SecureStore from 'expo-secure-store';

const STORAGE_KEYS = {
  guid: 'moekoe.kugou.guid',
  dfid: 'moekoe.kugou.dfid',
  mac: 'moekoe.kugou.mac',
  session: 'moekoe.kugou.session',
} as const;

/**
 * 凭证只留在本机：不随 iCloud 备份迁移到别的设备，
 * 设备首次解锁后仍可读，不影响后台播放。
 */
const SECURE_OPTIONS = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
} as const;

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, JSON.stringify(value), SECURE_OPTIONS);
  } catch {
    // Ignore storage write failures and keep runtime state usable.
  }
}

export async function readStoredGuid(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(STORAGE_KEYS.guid);
  } catch {
    return null;
  }
}

export async function writeStoredGuid(value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(STORAGE_KEYS.guid, value, SECURE_OPTIONS);
  } catch {
    // Ignore storage write failures and keep runtime state usable.
  }
}

export async function readStoredDfid(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(STORAGE_KEYS.dfid);
  } catch {
    return null;
  }
}

export async function writeStoredDfid(value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(STORAGE_KEYS.dfid, value, SECURE_OPTIONS);
  } catch {
    // Ignore storage write failures and keep runtime state usable.
  }
}

export async function readStoredMac(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(STORAGE_KEYS.mac);
  } catch {
    return null;
  }
}

export async function writeStoredMac(value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(STORAGE_KEYS.mac, value, SECURE_OPTIONS);
  } catch {
    // Ignore storage write failures and keep runtime state usable.
  }
}

export async function readStoredSession(): Promise<Record<string, string>> {
  return (await readJson<Record<string, string>>(STORAGE_KEYS.session)) ?? {};
}

export async function writeStoredSession(session: Record<string, string>): Promise<void> {
  await writeJson(STORAGE_KEYS.session, session);
}

export async function clearStoredApiState(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(STORAGE_KEYS.guid).catch(() => undefined),
    SecureStore.deleteItemAsync(STORAGE_KEYS.dfid).catch(() => undefined),
    SecureStore.deleteItemAsync(STORAGE_KEYS.mac).catch(() => undefined),
    SecureStore.deleteItemAsync(STORAGE_KEYS.session).catch(() => undefined),
  ]);
}
