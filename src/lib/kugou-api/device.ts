import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { calculateMid, generateWebGLHash, getGuid } from './runtime';
import { getSessionSnapshot, persistSession, setSessionValues } from './session';
import { readStoredGuid, readStoredMac, writeStoredGuid, writeStoredMac } from './storage';

type DeviceSessionValues = {
  KUGOU_API_GUID: string;
  KUGOU_API_MID: string;
  KUGOU_API_WEBGL: string;
  KUGOU_API_DEV: string;
  KUGOU_API_MAC: string;
};

let cachedSessionValues: DeviceSessionValues | null = null;

function pickGuid(source: Record<string, string>, storedGuid: string | null): string {
  return source.KUGOU_API_GUID || storedGuid || getGuid();
}

/** 设备型号代号：酷狗风控用它识别客户端，缺失会被判定为异常设备。 */
function pickDeviceCode(source: Record<string, string>): string {
  const fromSession = source.KUGOU_API_DEV;
  if (fromSession) {
    return fromSession;
  }

  return (
    Device.modelId ||
    Device.modelName ||
    Device.designName ||
    Device.osBuildId ||
    `${Device.osName || 'mobile'}-unknown`
  );
}

/** 网卡地址标识：只要求 12 位十六进制格式稳定，无需真实 MAC。 */
function generateMac(): string {
  const hex = '0123456789abcdef';
  let value = '';
  for (let index = 0; index < 12; index += 1) {
    value += hex[Math.floor(Math.random() * 16)];
  }

  return value;
}

function pickMac(source: Record<string, string>, storedMac: string | null): string {
  return source.KUGOU_API_MAC || storedMac || generateMac();
}

function buildDeviceSessionValues(
  source: Record<string, string>,
  storedGuid: string | null,
  storedMac: string | null
): DeviceSessionValues {
  const guid = pickGuid(source, storedGuid);
  const mid = source.KUGOU_API_MID || calculateMid(guid);
  const webgl = source.KUGOU_API_WEBGL || generateWebGLHash();
  const dev = pickDeviceCode(source);
  const mac = pickMac(source, storedMac);

  return {
    KUGOU_API_GUID: guid,
    KUGOU_API_MID: mid,
    KUGOU_API_WEBGL: webgl,
    KUGOU_API_DEV: dev,
    KUGOU_API_MAC: mac,
  };
}

export async function ensureDeviceSessionValues(): Promise<DeviceSessionValues> {
  if (cachedSessionValues) {
    return cachedSessionValues;
  }

  const session = getSessionSnapshot();
  const storedGuid = await readStoredGuid();
  const storedMac = await readStoredMac();
  const values = buildDeviceSessionValues(session, storedGuid, storedMac);

  if (values.KUGOU_API_GUID !== storedGuid) {
    await writeStoredGuid(values.KUGOU_API_GUID);
  }

  if (values.KUGOU_API_MAC !== storedMac) {
    await writeStoredMac(values.KUGOU_API_MAC);
  }

  if (setSessionValues(values)) {
    await persistSession();
  }

  cachedSessionValues = values;
  return values;
}

export async function getRegisterDeviceParams(): Promise<Record<string, string | number | boolean>> {
  const values = await ensureDeviceSessionValues();

  return {
    availableRamSize: Device.totalMemory ?? 4_983_533_568,
    availableRomSize: 48_114_719,
    availableSDSize: 48_114_717,
    basebandVer: '',
    batteryLevel: 100,
    batteryStatus: 3,
    brand: Device.brand ?? Device.manufacturer ?? (Platform.OS === 'ios' ? 'Apple' : 'unknown'),
    buildSerial: Device.osBuildId ?? 'unknown',
    device: Device.designName ?? Device.modelId ?? Device.modelName ?? 'unknown',
    imei: values.KUGOU_API_GUID,
    imsi: '',
    manufacturer: Device.manufacturer ?? Device.brand ?? (Platform.OS === 'ios' ? 'Apple' : 'unknown'),
    uuid: values.KUGOU_API_GUID,
    accelerometer: false,
    accelerometerValue: '',
    gravity: false,
    gravityValue: '',
    gyroscope: false,
    gyroscopeValue: '',
    light: false,
    lightValue: '',
    magnetic: false,
    magneticValue: '',
    orientation: false,
    orientationValue: '',
    pressure: false,
    pressureValue: '',
    step_counter: false,
    step_counterValue: '',
    temperature: false,
    temperatureValue: '',
  };
}

export function resetDeviceSessionValues(): void {
  cachedSessionValues = null;
}
