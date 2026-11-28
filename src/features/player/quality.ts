import * as SecureStore from 'expo-secure-store';

/** 酷狗音质代码：128 标准 / 320 高品 / flac 无损。 */
export type AudioQuality = '128' | '320' | 'flac';

const STORAGE_KEY = 'moekoe.player.quality';

export const QUALITY_OPTIONS: { value: AudioQuality; label: string }[] = [
  { value: '128', label: '标准' },
  { value: '320', label: '高品' },
  { value: 'flac', label: '无损' },
];

let currentQuality: AudioQuality = '128';
let hydratePromise: Promise<void> | null = null;

function isQuality(value: string | null): value is AudioQuality {
  return value === '128' || value === '320' || value === 'flac';
}

export function getQuality(): AudioQuality {
  return currentQuality;
}

export function getQualityLabel(value: AudioQuality = currentQuality): string {
  return QUALITY_OPTIONS.find((item) => item.value === value)?.label ?? '标准';
}

export async function hydrateQuality(): Promise<void> {
  if (!hydratePromise) {
    hydratePromise = (async () => {
      try {
        const stored = await SecureStore.getItemAsync(STORAGE_KEY);
        if (isQuality(stored)) {
          currentQuality = stored;
        }
      } catch {
        // 读不到就按标准音质继续，不影响播放
      }
    })();
  }

  await hydratePromise;
}

/** 在 标准 → 高品 → 无损 之间循环，返回切换后的档位。 */
export async function cycleQuality(): Promise<AudioQuality> {
  const index = QUALITY_OPTIONS.findIndex((item) => item.value === currentQuality);
  const next = QUALITY_OPTIONS[(index + 1) % QUALITY_OPTIONS.length].value;
  currentQuality = next;

  try {
    await SecureStore.setItemAsync(STORAGE_KEY, next);
  } catch {
    // 存不进只影响下次启动的默认值
  }

  return next;
}
