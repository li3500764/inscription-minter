/**
 * 本地 JSON 文件存储工具
 * 用于存储钱包数据、设置等
 */
import fs from 'fs';
import path from 'path';

// 数据目录
const DATA_DIR = path.join(process.cwd(), 'data');

/**
 * 确保数据目录存在
 */
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * 读取 JSON 文件
 */
export function readJsonFile<T>(filename: string, defaultValue: T): T {
  ensureDataDir();
  const filepath = path.join(DATA_DIR, filename);
  try {
    if (!fs.existsSync(filepath)) {
      return defaultValue;
    }
    const content = fs.readFileSync(filepath, 'utf-8');
    return JSON.parse(content) as T;
  } catch {
    console.error(`读取文件失败: ${filename}`);
    return defaultValue;
  }
}

/**
 * 写入 JSON 文件
 */
export function writeJsonFile<T>(filename: string, data: T): void {
  ensureDataDir();
  const filepath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * 更新 JSON 文件（读取 -> 修改 -> 写入）
 */
export function updateJsonFile<T>(
  filename: string,
  defaultValue: T,
  updater: (current: T) => T
): T {
  const current = readJsonFile(filename, defaultValue);
  const updated = updater(current);
  writeJsonFile(filename, updated);
  return updated;
}

// ========== 常用文件操作 ==========

import { WalletGroup, AppSettings } from '@/lib/chains/types';

const WALLETS_FILE = 'wallets.json';
const SETTINGS_FILE = 'settings.json';

// 默认设置
const DEFAULT_SETTINGS: AppSettings = {
  customRpcs: {},
  defaultGasMultiplier: 1.1,
  theme: 'light',
};

/**
 * 获取所有钱包组
 */
export function getWalletGroups(): WalletGroup[] {
  return readJsonFile<WalletGroup[]>(WALLETS_FILE, []);
}

/**
 * 保存所有钱包组
 */
export function saveWalletGroups(groups: WalletGroup[]): void {
  writeJsonFile(WALLETS_FILE, groups);
}

/**
 * 添加一个钱包组
 */
export function addWalletGroup(group: WalletGroup): WalletGroup[] {
  return updateJsonFile<WalletGroup[]>(WALLETS_FILE, [], (groups) => {
    groups.push(group);
    return groups;
  });
}

/**
 * 删除一个钱包组
 */
export function deleteWalletGroup(groupId: string): WalletGroup[] {
  return updateJsonFile<WalletGroup[]>(WALLETS_FILE, [], (groups) => {
    return groups.filter(g => g.id !== groupId);
  });
}

/**
 * 获取应用设置
 */
export function getSettings(): AppSettings {
  return readJsonFile<AppSettings>(SETTINGS_FILE, DEFAULT_SETTINGS);
}

/**
 * 保存应用设置
 */
export function saveSettings(settings: AppSettings): void {
  writeJsonFile(SETTINGS_FILE, settings);
}
