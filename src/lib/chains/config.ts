/**
 * 链配置文件
 * 包含所有支持的 EVM 链和 BTC 链的默认配置
 */
import { ChainConfig } from './types';

// 所有支持的链配置
export const CHAIN_CONFIGS: ChainConfig[] = [
  // ========== EVM 链 ==========
  {
    id: 'ethereum',
    name: 'Ethereum',
    type: 'evm',
    chainId: 1,
    rpcUrl: 'https://eth.llamarpc.com',
    explorerUrl: 'https://etherscan.io',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '⟠',
  },
  {
    id: 'bsc',
    name: 'BNB Smart Chain',
    type: 'evm',
    chainId: 56,
    rpcUrl: 'https://bsc-dataseed.binance.org',
    explorerUrl: 'https://bscscan.com',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
    icon: '🔶',
  },
  {
    id: 'polygon',
    name: 'Polygon',
    type: 'evm',
    chainId: 137,
    rpcUrl: 'https://polygon-rpc.com',
    explorerUrl: 'https://polygonscan.com',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    icon: '🟣',
  },
  {
    id: 'arbitrum',
    name: 'Arbitrum One',
    type: 'evm',
    chainId: 42161,
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    explorerUrl: 'https://arbiscan.io',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '🔵',
  },
  {
    id: 'optimism',
    name: 'Optimism',
    type: 'evm',
    chainId: 10,
    rpcUrl: 'https://mainnet.optimism.io',
    explorerUrl: 'https://optimistic.etherscan.io',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '🔴',
  },
  {
    id: 'base',
    name: 'Base',
    type: 'evm',
    chainId: 8453,
    rpcUrl: 'https://mainnet.base.org',
    explorerUrl: 'https://basescan.org',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '🔵',
  },
  {
    id: 'avalanche',
    name: 'Avalanche C-Chain',
    type: 'evm',
    chainId: 43114,
    rpcUrl: 'https://api.avax.network/ext/bc/C/rpc',
    explorerUrl: 'https://snowtrace.io',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
    icon: '🔺',
  },
  {
    id: 'zksync',
    name: 'zkSync Era',
    type: 'evm',
    chainId: 324,
    rpcUrl: 'https://mainnet.era.zksync.io',
    explorerUrl: 'https://explorer.zksync.io',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '💠',
  },
  {
    id: 'linea',
    name: 'Linea',
    type: 'evm',
    chainId: 59144,
    rpcUrl: 'https://rpc.linea.build',
    explorerUrl: 'https://lineascan.build',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '🌀',
  },
  {
    id: 'scroll',
    name: 'Scroll',
    type: 'evm',
    chainId: 534352,
    rpcUrl: 'https://rpc.scroll.io',
    explorerUrl: 'https://scrollscan.com',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    icon: '📜',
  },

  // ========== BTC 链 ==========
  {
    id: 'bitcoin',
    name: 'Bitcoin',
    type: 'btc',
    rpcUrl: 'https://mempool.space/api',
    explorerUrl: 'https://mempool.space',
    explorerTxPath: '/tx/',
    nativeCurrency: { name: 'Bitcoin', symbol: 'BTC', decimals: 8 },
    network: 'mainnet',
    addressType: 'taproot',
    icon: '₿',
  },
];

/**
 * 根据 ID 获取链配置
 */
export function getChainById(id: string): ChainConfig | undefined {
  return CHAIN_CONFIGS.find(c => c.id === id);
}

/**
 * 获取所有 EVM 链
 */
export function getEvmChains(): ChainConfig[] {
  return CHAIN_CONFIGS.filter(c => c.type === 'evm');
}

/**
 * 获取所有 BTC 链
 */
export function getBtcChains(): ChainConfig[] {
  return CHAIN_CONFIGS.filter(c => c.type === 'btc');
}

/**
 * 获取链的实际 RPC URL（优先使用自定义 RPC）
 */
export function getChainRpc(chainId: string, customRpcs?: Record<string, string>): string {
  const chain = getChainById(chainId);
  if (!chain) throw new Error(`未找到链配置: ${chainId}`);
  return customRpcs?.[chainId] || chain.rpcUrl;
}
