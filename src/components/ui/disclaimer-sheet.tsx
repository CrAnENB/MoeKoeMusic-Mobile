import { Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';

import { usePalette } from '@/hooks/use-palette';

export const DISCLAIMER_LINES: readonly string[] = [
  '0. 本程序是酷狗第三方客户端，并非酷狗官方，需要更完善的功能请下载官方客户端体验.',
  '1. 本项目仅供学习使用，请尊重版权，请勿利用此项目从事商业行为及非法用途！',
  '2. 使用本项目的过程中可能会产生版权数据。对于这些版权数据，本项目不拥有它们的所有权。为了避免侵权，使用者务必在 24 小时内清除使用本项目的过程中所产生的版权数据。',
  '3.由于使用本项目产生的包括由于本协议或由于使用或无法使用本项目而引起的任何性质的任何直接、间接、特殊、偶然或结果性损害（包括但不限于因商誉损失、停工、计算机故障或故障引起的损害赔偿，或任何及所有其他商业损害或损失）由使用者负责。',
  '4. 禁止在违反当地法律法规的情况下使用本项目。对于使用者在明知或不知当地法律法规不允许的情况下使用本项目所造成的任何违法违规行为由使用者承担，本项目不承担由此造成的任何直接、间接、特殊、偶然或结果性责任。',
  '5. 音乐平台不易，请尊重版权，支持正版。',
  '6. 本项目仅用于对技术可行性的探索及研究，不接受任何商业（包括但不限于广告等）合作及捐赠。',
  '7. 如果官方音乐平台觉得本项目不妥，可联系本项目更改或移除。',
];

/** 首次启动弹窗顶部的一句话说明。 */
export const NOTICE_HEADLINE = '手机版客户端由「纸鹤」移植，基于开源项目 MoeKoe Music。';

type DisclaimerSheetProps = {
  visible: boolean;
  title?: string;
  /** 标题下方、条款上方的一行加粗说明，可为空。 */
  headline?: string;
  confirmLabel?: string;
  /** false 时点遮罩和返回键都关不掉，只能点按钮。 */
  dismissible?: boolean;
  /** 底部灰色小字，例如版权行。 */
  footer?: string;
  onClose: () => void;
};

/**
 * 免责声明弹窗：正文放在 ScrollView 里可以上下滑动，按钮固定在底部不用滑到底也能点。
 * 设置页的「关于」和首次启动须知共用这一个组件。
 */
export function DisclaimerSheet({
  visible,
  title = '免责声明',
  headline,
  confirmLabel = '关闭',
  dismissible = true,
  footer,
  onClose,
}: DisclaimerSheetProps) {
  const palette = usePalette();

  function requestClose() {
    if (dismissible) {
      onClose();
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={requestClose}>
      <Pressable style={styles.overlay} onPress={requestClose}>
        <Pressable style={styles.container} onPress={(event) => event.stopPropagation()}>
          <YStack
            maxHeight="84%"
            backgroundColor={palette.card}
            borderRadius={22}
            borderWidth={StyleSheet.hairlineWidth}
            borderColor={palette.border}
            overflow="hidden">
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}>
              <Text color={palette.text} fontSize={21} fontWeight="800" textAlign="center">
                {title}
              </Text>
              {headline ? (
                <Text color={palette.accent} fontSize={14} fontWeight="700" lineHeight={21}>
                  {headline}
                </Text>
              ) : null}
              <YStack gap={12}>
                {DISCLAIMER_LINES.map((content) => (
                  <Text key={content} color={palette.textSecondary} fontSize={13} lineHeight={20}>
                    {content}
                  </Text>
                ))}
              </YStack>
            </ScrollView>
            <XStack paddingHorizontal={20} paddingTop={8} paddingBottom={16} gap={12}>
              <XStack
                flex={1}
                height={44}
                borderRadius={14}
                alignItems="center"
                justifyContent="center"
                backgroundColor={palette.accent}
                transition="quickest"
                pressStyle={{ opacity: 0.78 }}
                onPress={onClose}>
                <Text color={palette.onAccent} fontSize={14.5} fontWeight="700">
                  {confirmLabel}
                </Text>
              </XStack>
            </XStack>
            {footer ? (
              <Text
                color={palette.textTertiary}
                fontSize={11}
                textAlign="center"
                paddingBottom={10}>
                {footer}
              </Text>
            ) : null}
          </YStack>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
  },
  container: {
    width: '100%',
    maxWidth: 560,
  },
  content: {
    gap: 18,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
});
