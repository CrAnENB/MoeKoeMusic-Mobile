import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import { Spinner, Text, View, XStack, YStack } from 'tamagui';

import { showToast } from '@/components/ui/toast';
import { usePalette } from '@/hooks/use-palette';

/**
 * 允许在应用内打开的域名前缀。
 * 这个容器会被自定义链接 moekoe://web?url= 唤起，若不设白名单，
 * 任何人都能构造一条链接在你的 App 里打开钓鱼页面。
 */
const TRUSTED_HOST_SUFFIXES = ['.kugou.com', '.kgimg.com', '.qq.com', '.kugou.com.cn', '.qcloud.com'];

function readHost(target: string): string {
  const matched = /^https:\/\/([^/?#]+)/i.exec(target);
  if (!matched) {
    return '';
  }

  return matched[1].toLowerCase().split(':')[0];
}

function isTrustedUrl(target: string): boolean {
  const host = readHost(target);
  if (!host) {
    return false;
  }

  return TRUSTED_HOST_SUFFIXES.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
  );
}

/** 应用内网页容器 */
export default function WebScreen() {
  const palette = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ url?: string; title?: string }>();
  const rawUrl =
    typeof params.url === 'string' && /^https?:\/\//.test(params.url) ? params.url : '';
  const url = isTrustedUrl(rawUrl) ? rawUrl : '';
  const [pageTitle, setPageTitle] = useState(
    typeof params.title === 'string' ? params.title : ''
  );
  const [loading, setLoading] = useState(true);
  const [currentUrl, setCurrentUrl] = useState(url);

  return (
    <YStack flex={1} backgroundColor={palette.background} paddingTop={insets.top + 10}>
      <XStack alignItems="center" gap={12} paddingHorizontal={16} paddingBottom={10}>
        <XStack
          width={38}
          height={38}
          borderRadius={19}
          alignItems="center"
          justifyContent="center"
          backgroundColor={palette.card}
          borderWidth={StyleSheet.hairlineWidth}
          borderColor={palette.border}
          transition="quickest"
          pressStyle={{ opacity: 0.7, scale: 0.96 }}
          onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color={palette.text} />
        </XStack>
        <Text
          flex={1}
          color={palette.text}
          fontSize={17}
          fontWeight="700"
          numberOfLines={1}
          letterSpacing={0.2}>
          {pageTitle || '网页'}
        </Text>
        {loading ? <Spinner size="small" color={palette.accent} /> : null}
        {rawUrl ? (
          <XStack
            accessibilityLabel="用系统浏览器打开"
            width={38}
            height={38}
            borderRadius={19}
            alignItems="center"
            justifyContent="center"
            transition="quickest"
            pressStyle={{ opacity: 0.65, scale: 0.96 }}
            onPress={() => void Linking.openURL(currentUrl || rawUrl)}>
            <Ionicons name="open-outline" size={20} color={palette.text} />
          </XStack>
        ) : null}
      </XStack>

      {url ? (
        <WebView
          source={{ uri: url }}
          style={{ flex: 1, backgroundColor: palette.background }}
          domStorageEnabled
          setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={(request) => {
            // 只放行白名单域名：入口已校验，但页面内部还能点链接跳走，
            // 不拦这一层，白名单等于只挡了第一跳。
            if (request.url.startsWith('about:')) {
              return true;
            }

            if (isTrustedUrl(request.url)) {
              return true;
            }

            showToast('已拦截站外跳转');
            return false;
          }}
          onLoadEnd={() => setLoading(false)}
          onNavigationStateChange={(navState) => {
            setCurrentUrl(navState.url);
            // 没传标题时跟随网页自身标题
            if (!params.title && navState.title) {
              setPageTitle(navState.title);
            }
          }}
        />
      ) : (
        <View flex={1} alignItems="center" justifyContent="center" gap={10} paddingHorizontal={24}>
          <Ionicons name="shield-checkmark-outline" size={40} color={palette.textTertiary} />
          <Text color={palette.textTertiary} fontSize={13.5} textAlign="center">
            {rawUrl ? '该链接不在允许范围内，已阻止在应用内打开' : '链接无效或已失效'}
          </Text>
          {rawUrl ? (
            <XStack
              marginTop={6}
              paddingHorizontal={16}
              paddingVertical={9}
              borderRadius={20}
              backgroundColor={palette.card}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              pressStyle={{ opacity: 0.7 }}
              onPress={() => void Linking.openURL(rawUrl)}>
              <Text color={palette.text} fontSize={13.5} fontWeight="600">
                用系统浏览器打开
              </Text>
            </XStack>
          ) : null}
        </View>
      )}
    </YStack>
  );
}
