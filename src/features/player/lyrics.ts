import { mobileApi } from '@/lib/kugou-api';

import type { LyricLine, PlayerTrack } from './types';

type UnknownRecord = Record<string, unknown>;

function toRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' ? (value as UnknownRecord) : {};
}

function toRecords(value: unknown): UnknownRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is UnknownRecord => Boolean(item) && typeof item === 'object');
}

const KRC_LINE = /^\[(\d+),\d+\](.*)$/;
const KRC_WORD = /<\d+,\d+,\d+>/g;
const LRC_TIMESTAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
const LRC_OFFSET = /^\[offset:\s*(-?\d+)\s*\]/i;

/** 按时间排序，并去掉时间和文字都相同的重复行。 */
function normalizeLines(lines: LyricLine[]): LyricLine[] {
  return lines
    .sort((a, b) => a.timeMs - b.timeMs)
    .filter((line, index, list) => index === 0 || line.timeMs !== list[index - 1].timeMs || line.text !== list[index - 1].text);
}

export function parseKrc(content: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const rawLine of content.split(/\r?\n/)) {
    const match = rawLine.match(KRC_LINE);
    if (!match) {
      continue;
    }

    const timeMs = Number(match[1]);
    const text = match[2].replace(KRC_WORD, '').trim();
    if (Number.isFinite(timeMs) && text) {
      lines.push({ timeMs, text });
    }
  }

  return normalizeLines(lines);
}

/** 标准 LRC（[mm:ss.xx]歌词）解析，一行带多个时间戳时拆成多行；KRC 解不出来时用它兜底。 */
export function parseLrc(content: string): LyricLine[] {
  const lines: LyricLine[] = [];
  let offsetMs = 0;

  for (const rawLine of content.split(/\r?\n/)) {
    const offsetMatch = rawLine.match(LRC_OFFSET);
    if (offsetMatch) {
      offsetMs = Number(offsetMatch[1]) || 0;
      continue;
    }

    const stamps = Array.from(rawLine.matchAll(LRC_TIMESTAMP));
    if (!stamps.length) {
      continue;
    }

    const text = rawLine.replace(/\[[^\]]*\]/g, '').trim();
    if (!text) {
      continue;
    }

    for (const stamp of stamps) {
      const fraction = (stamp[3] ?? '0').padEnd(3, '0').slice(0, 3);
      const timeMs = (Number(stamp[1]) * 60 + Number(stamp[2])) * 1000 + Number(fraction) + offsetMs;
      if (Number.isFinite(timeMs)) {
        lines.push({ timeMs: Math.max(0, timeMs), text });
      }
    }
  }

  return normalizeLines(lines);
}

type LyricFormat = 'krc' | 'lrc';

async function downloadLyric(id: string, accesskey: string, fmt: LyricFormat): Promise<string> {
  const lyricResponse = await mobileApi.lyric({
    id,
    accesskey,
    fmt,
    decode: true,
  });
  const content = toRecord(lyricResponse.body).decodeContent;
  if (lyricResponse.status !== 200 || typeof content !== 'string') {
    throw new Error('歌词获取失败');
  }

  return content;
}

/**
 * 与桌面端一致：按 hash 搜索首个候选，再下载解码。
 * 先拿 KRC（逐字歌词）；解不出任何一行时退回普通 LRC，两种都失败才报错。
 */
export async function loadLyricLines(track: PlayerTrack): Promise<LyricLine[]> {
  const searchResponse = await mobileApi.search_lyric({ hash: track.hash });
  if (searchResponse.status !== 200) {
    throw new Error('歌词搜索失败');
  }

  const candidate = toRecords(toRecord(searchResponse.body).candidates)[0];
  if (!candidate?.id || !candidate.accesskey) {
    return [];
  }

  const id = String(candidate.id);
  const accesskey = String(candidate.accesskey);
  const attempts: ReadonlyArray<readonly [LyricFormat, (content: string) => LyricLine[]]> = [
    ['krc', parseKrc],
    ['lrc', parseLrc],
  ];

  let lastError: unknown = null;
  for (const [fmt, parse] of attempts) {
    try {
      const lines = parse(await downloadLyric(id, accesskey, fmt));
      if (lines.length) {
        return lines;
      }
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError) {
    throw lastError;
  }

  return [];
}

export function findActiveLyricIndex(lines: LyricLine[], positionMs: number): number {
  if (!lines.length) {
    return -1;
  }

  let low = 0;
  let high = lines.length - 1;
  let result = -1;

  while (low <= high) {
    const middle = (low + high) >> 1;
    if (lines[middle].timeMs <= positionMs) {
      result = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return result;
}
