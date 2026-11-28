/**
 * 把安卓的明文流量从「任意域名」收窄到酷狗自家域名。
 *
 * 背景：酷狗的播放地址、封面、头像上传等老接口只支持 http，
 * 所以不能一刀切禁掉明文；但原来 usesCleartextTraffic=true 是全局放行，
 * 等于任何域名都能走明文，中间人可以把请求改指向任意服务器。
 *
 * 这里生成 network_security_config.xml，只允许 kugou.com / kgimg.com / qq.com
 * 三个根域（含子域）走 http，其余一律强制 https。
 */
const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const NETWORK_SECURITY_CONFIG = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="true">kugou.com</domain>
    <domain includeSubdomains="true">kgimg.com</domain>
    <domain includeSubdomains="true">qq.com</domain>
  </domain-config>
</network-security-config>
`;

function withCleartextWhitelist(config) {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const application = manifest.application && manifest.application[0];

    if (application) {
      application.$['android:networkSecurityConfig'] = '@xml/network_security_config';
      application.$['android:usesCleartextTraffic'] = 'false';
      // 登录令牌存在本机，禁止系统备份把应用数据导出到别的设备
      application.$['android:allowBackup'] = 'false';
    }

    return cfg;
  });

  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const resXmlDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
        'xml'
      );

      fs.mkdirSync(resXmlDir, { recursive: true });
      fs.writeFileSync(
        path.join(resXmlDir, 'network_security_config.xml'),
        NETWORK_SECURITY_CONFIG,
        'utf8'
      );

      // expo-build-properties 会把 usesCleartextTraffic 写回 true，
      // 这里在生成目录上做最后一次兜底改写，让清单与网络配置保持一致。
      const manifestPath = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'AndroidManifest.xml'
      );

      if (fs.existsSync(manifestPath)) {
        let manifestXml = fs.readFileSync(manifestPath, 'utf8');
        manifestXml = manifestXml.replace(
          /android:usesCleartextTraffic="true"/g,
          'android:usesCleartextTraffic="false"'
        );
        fs.writeFileSync(manifestPath, manifestXml, 'utf8');
      }

      return cfg;
    },
  ]);
}

module.exports = withCleartextWhitelist;
