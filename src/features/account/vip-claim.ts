import { mobileApi } from '@/lib/kugou-api';

let claimPromise: Promise<boolean> | null = null;

/**
 * 登录后自动领取每日免费会员。
 * 走的是「看广告 30 秒」那组接口：先上报播放时长，再领当天权益，
 * 最后查一次会员信息，让 session 里带上 vip_token。
 * 播放接口一旦带了这个令牌，VIP 歌就能拿到完整音频，而不是 30 秒试听。
 */
export async function claimDailyVip(): Promise<boolean> {
  if (!claimPromise) {
    claimPromise = (async () => {
      try {
        await mobileApi.youth_vip({});
        await mobileApi.youth_day_vip({ receive_day: 1 });
        await mobileApi.user_vip_detail({});
        return true;
      } catch {
        return false;
      }
    })();
  }

  return claimPromise;
}

/** 换账号或退出登录时清掉，避免沿用上一个账号的领取结果。 */
export function resetVipClaim(): void {
  claimPromise = null;
}
