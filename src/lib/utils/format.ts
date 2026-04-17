/**
 * 格式化工具函数
 */

/**
 * 缩短地址显示
 * 0x1234...5678
 */
export function shortenAddress(address: string, chars: number = 4): string {
  if (!address) return '';
  if (address.length <= chars * 2 + 2) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * 缩短私钥显示
 */
export function shortenPrivateKey(key: string, chars: number = 6): string {
  if (!key) return '';
  const cleanKey = key.startsWith('0x') ? key : `0x${key}`;
  return `${cleanKey.slice(0, chars + 2)}...${cleanKey.slice(-chars)}`;
}

/**
 * 格式化余额数字
 */
export function formatBalance(balance: string | number, decimals: number = 6): string {
  const num = typeof balance === 'string' ? parseFloat(balance) : balance;
  if (isNaN(num)) return '0';
  if (num === 0) return '0';
  if (num < 0.000001) return '< 0.000001';
  return num.toFixed(decimals).replace(/\.?0+$/, '');
}

/**
 * 格式化 Gas 价格 (Gwei)
 */
export function formatGwei(gwei: string | number): string {
  const num = typeof gwei === 'string' ? parseFloat(gwei) : gwei;
  if (isNaN(num)) return '0';
  return num.toFixed(2);
}

/**
 * 格式化时间戳
 */
export function formatTimestamp(ts: number | string): string {
  const date = new Date(typeof ts === 'string' ? ts : ts);
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * 生成唯一 ID
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * 复制文本到剪贴板
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 降级方案
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

/**
 * 将钱包数据导出为 CSV
 */
export function walletsToCSV(wallets: { address: string; privateKey: string; mnemonic?: string }[]): string {
  const header = '序号,地址,私钥,助记词\n';
  const rows = wallets.map((w, i) => 
    `${i + 1},"${w.address}","${w.privateKey}","${w.mnemonic || ''}"`
  ).join('\n');
  return header + rows;
}

/**
 * 下载文本文件
 */
export function downloadFile(content: string, filename: string, type: string = 'text/csv') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
