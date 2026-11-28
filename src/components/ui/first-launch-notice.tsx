import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';

import { DISCLAIMER_LINES, DisclaimerSheet, NOTICE_HEADLINE } from './disclaimer-sheet';

const STORAGE_KEY = 'moekoe.notice.accepted';

async function readNoticeAccepted(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(STORAGE_KEY)) === '1';
  } catch {
    return false;
  }
}

async function writeNoticeAccepted(): Promise<void> {
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, '1');
  } catch {
    // 写不进去只影响“下次不再弹”，不影响使用。
  }
}

type NoticeState = 'checking' | 'visible' | 'done';

/**
 * 首次启动须知：第一次打开必弹，点「我已知晓并同意」后记在本机，以后不再弹。
 * 弹窗关不掉（点外面、按返回都不行），必须点按钮才进主界面。
 */
export function FirstLaunchNotice() {
  const [state, setState] = useState<NoticeState>('checking');

  useEffect(() => {
    let alive = true;
    void readNoticeAccepted().then((accepted) => {
      if (alive) {
        setState(accepted ? 'done' : 'visible');
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  function accept() {
    void writeNoticeAccepted();
    setState('done');
  }

  return (
    <DisclaimerSheet
      visible={state === 'visible'}
      title="使用须知"
      headline={NOTICE_HEADLINE}
      confirmLabel="我已知晓并同意"
      dismissible={false}
      footer={`共 ${DISCLAIMER_LINES.length} 条 · 上下滑动查看全部`}
      onClose={accept}
    />
  );
}
