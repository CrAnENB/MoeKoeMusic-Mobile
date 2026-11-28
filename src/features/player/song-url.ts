import { normalizeDurationMs } from '@/lib/format';
import { getApiSession, mobileApi } from '@/lib/kugou-api';

import { getQuality } from './quality';
import type { PlayerTrack } from './types';

type UnknownRecord = Record<string, unknown>;

function toRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' ? (value as UnknownRecord) : {};
}

/** 只接受网络地址：服务端若返回 file:// 之类，直接丢弃，避免播放器去读本地文件。 */
function isPlayableUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function collectUrls(value: unknown): string[] {
  if (typeof value === 'string' && value.trim()) {
    const single = value.trim();
    return isPlayableUrl(single) ? [single] : [];
  }

  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
      .filter(isPlayableUrl);
  }

  return [];
}

export class PlaybackUnavailableError extends Error {}

export type ResolvedSongSource = {
  uri: string;
  durationMs: number;
};

/**
 * 解析歌曲真实播放地址；无版权/需付费时抛 PlaybackUnavailableError。
 * 注意：这里不能传 free_part —— 传了只会拿到试听片段甚至空地址，
 * 游客态下大部分歌都会「播不了」。
 */
export async function resolveSongSource(track: PlayerTrack): Promise<ResolvedSongSource> {
  if (track.source === 'cloud') {
    return resolveCloudSource(track);
  }

  const quality = getQuality();
  const session = getApiSession();
  // 有会员令牌时请求完整音频；没有会员时带上试听参数，
  // 否则 VIP 歌会直接返回空地址，表现为「点了没声音、直接跳下一首」。
  const hasVipToken = Boolean(session.vip_token);
  const response = await mobileApi.song_url({
    hash: track.hash,
    album_id: track.albumId ?? 0,
    album_audio_id: track.albumAudioId ?? 0,
    quality,
    ...(hasVipToken ? {} : { free_part: 1 }),
  });

  const body = toRecord(response.body);
  const status = Number(body.status ?? 0);
  let urls = [
    ...collectUrls(body.url),
    ...collectUrls(body.backupUrl),
    ...collectUrls(body.backup_url),
  ];

  if (!urls.length) {
    // 旧版 /v5/url 拿不到地址时，退到网关私有接口再试一次
    urls = await resolveFallbackUrls(track, quality);
  }

  if (!urls.length) {
    if (status === 3) {
      throw new PlaybackUnavailableError('这首歌暂无版权，无法播放');
    }

    throw new PlaybackUnavailableError('这首歌需要 VIP，暂时无法播放');
  }

  return {
    uri: urls[0],
    durationMs: normalizeDurationMs(body.timeLength) || track.durationMs || 0,
  };
}

/** 备用音源：网关 /v6/priv_url，返回结构与老接口不同，从 data.url 取。 */
async function resolveFallbackUrls(track: PlayerTrack, quality: string): Promise<string[]> {
  try {
    const response = await mobileApi.song_url_new({
      hash: track.hash,
      album_audio_id: track.albumAudioId ?? 0,
      quality,
    });

    const body = toRecord(response.body);
    const data = toRecord(body.data);

    return [
      ...collectUrls(data.url),
      ...collectUrls(data.backup_url),
      ...collectUrls(data.backupUrl),
      ...collectUrls(body.url),
      ...collectUrls(body.backup_url),
    ];
  } catch {
    return [];
  }
}

/** 云盘歌曲的播放地址走 mcloud 专用接口。 */
async function resolveCloudSource(track: PlayerTrack): Promise<ResolvedSongSource> {
  const response = await mobileApi.user_cloud_url({
    hash: track.hash,
    album_audio_id: track.albumAudioId ?? 0,
    name: track.title,
  });

  const body = toRecord(response.body);
  const data = toRecord(body.data);
  const urls = collectUrls(data.url);

  if (Number(body.status ?? 0) !== 1 || !urls.length) {
    throw new PlaybackUnavailableError('云盘歌曲暂时无法播放');
  }

  return {
    uri: urls[0],
    durationMs: track.durationMs ?? 0,
  };
}
