/**
 * EVM 钱包生成逻辑
 * 使用 ethers.js v6 生成 EVM 兼容链的钱包
 */
import { ethers } from 'ethers';
import { WalletInfo } from '@/lib/chains/types';

/**
 * 批量生成 EVM 钱包（随机生成模式）
 * 每个钱包独立的私钥，无助记词关联
 */
export function generateRandomEvmWallets(
  count: number,
  chainId: string
): WalletInfo[] {
  const wallets: WalletInfo[] = [];
  
  for (let i = 0; i < count; i++) {
    const wallet = ethers.Wallet.createRandom();
    wallets.push({
      id: `${chainId}-${Date.now()}-${i}`,
      chain: chainId,
      address: wallet.address,
      privateKey: wallet.privateKey,
      mnemonic: wallet.mnemonic?.phrase,
      derivationPath: undefined,
      createdAt: new Date().toISOString(),
      index: i,
    });
  }
  
  return wallets;
}

/**
 * 批量生成 EVM 钱包（HD 钱包模式）
 * 从同一个助记词派生多个钱包
 * 派生路径: m/44'/60'/0'/0/i
 */
export function generateHdEvmWallets(
  count: number,
  chainId: string,
  existingMnemonic?: string
): { wallets: WalletInfo[]; mnemonic: string } {
  // 如果没有传入助记词，生成一个新的
  const mnemonic = existingMnemonic || ethers.Mnemonic.entropyToPhrase(ethers.randomBytes(16));
  const hdNode = ethers.HDNodeWallet.fromPhrase(mnemonic);
  const wallets: WalletInfo[] = [];

  for (let i = 0; i < count; i++) {
    const path = `m/44'/60'/0'/0/${i}`;
    const derived = hdNode.derivePath(path.replace("m/", ""));
    
    wallets.push({
      id: `${chainId}-hd-${Date.now()}-${i}`,
      chain: chainId,
      address: derived.address,
      privateKey: derived.privateKey,
      mnemonic: mnemonic,
      derivationPath: path,
      createdAt: new Date().toISOString(),
      index: i,
    });
  }

  return { wallets, mnemonic };
}

/**
 * 从私钥导入 EVM 钱包
 */
export function importEvmWallet(
  privateKey: string,
  chainId: string,
  index: number = 0
): WalletInfo {
  // 确保私钥格式正确
  if (!privateKey.startsWith('0x')) {
    privateKey = '0x' + privateKey;
  }
  
  const wallet = new ethers.Wallet(privateKey);
  
  return {
    id: `${chainId}-import-${Date.now()}-${index}`,
    chain: chainId,
    address: wallet.address,
    privateKey: wallet.privateKey,
    createdAt: new Date().toISOString(),
    index,
  };
}

/**
 * 批量导入 EVM 钱包（从私钥列表）
 */
export function importEvmWallets(
  privateKeys: string[],
  chainId: string
): WalletInfo[] {
  return privateKeys
    .filter(key => key.trim().length > 0)
    .map((key, index) => importEvmWallet(key.trim(), chainId, index));
}

/**
 * 批量查询 EVM 钱包余额
 */
export async function getEvmBalances(
  addresses: string[],
  rpcUrl: string
): Promise<Record<string, string>> {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const balances: Record<string, string> = {};
  
  // 批量查询，但限制并发
  const batchSize = 10;
  for (let i = 0; i < addresses.length; i += batchSize) {
    const batch = addresses.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(addr => provider.getBalance(addr).catch(() => BigInt(0)))
    );
    
    batch.forEach((addr, idx) => {
      balances[addr] = ethers.formatEther(results[idx]);
    });
  }
  
  return balances;
}

/**
 * 获取实时 Gas 价格
 */
export async function getEvmGasPrice(rpcUrl: string): Promise<{
  gasPrice: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
}> {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const feeData = await provider.getFeeData();
  
  return {
    gasPrice: feeData.gasPrice ? ethers.formatUnits(feeData.gasPrice, 'gwei') : '0',
    maxFeePerGas: feeData.maxFeePerGas ? ethers.formatUnits(feeData.maxFeePerGas, 'gwei') : undefined,
    maxPriorityFeePerGas: feeData.maxPriorityFeePerGas
      ? ethers.formatUnits(feeData.maxPriorityFeePerGas, 'gwei')
      : undefined,
  };
}
