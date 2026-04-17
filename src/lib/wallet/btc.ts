/**
 * BTC 钱包生成逻辑
 * 使用 bitcoinjs-lib 生成 Taproot (P2TR) 地址
 * 派生路径: m/86'/0'/0'/0/i（BIP-86 Taproot 标准）
 */
import * as bitcoin from 'bitcoinjs-lib';
import BIP32Factory from 'bip32';
import * as bip39 from 'bip39';
import * as ecc from 'tiny-secp256k1';
import { WalletInfo } from '@/lib/chains/types';

// 初始化 bip32
const bip32 = BIP32Factory(ecc);

// 初始化 bitcoinjs-lib ECC 库
bitcoin.initEccLib(ecc);

/**
 * 将公钥转换为 x-only 格式（去掉第一个字节的前缀）
 * Taproot 需要 32 字节的 x-only 公钥
 */
function toXOnly(pubKey: Buffer): Buffer {
  return pubKey.length === 33 ? pubKey.subarray(1) : pubKey;
}

/**
 * 生成 BTC Taproot (P2TR) 钱包
 * HD 派生模式，派生路径: m/86'/0'/0'/0/i
 */
export function generateBtcWallets(
  count: number,
  existingMnemonic?: string,
  network: 'mainnet' | 'testnet' = 'mainnet'
): { wallets: WalletInfo[]; mnemonic: string } {
  // 确定网络
  const btcNetwork = network === 'mainnet' ? bitcoin.networks.bitcoin : bitcoin.networks.testnet;
  
  // 生成或使用已有助记词
  const mnemonic = existingMnemonic || bip39.generateMnemonic(128);
  
  // 从助记词生成种子
  const seed = bip39.mnemonicToSeedSync(mnemonic);
  
  // 创建 HD 根密钥
  const root = bip32.fromSeed(seed, btcNetwork);
  
  const wallets: WalletInfo[] = [];
  
  for (let i = 0; i < count; i++) {
    // BIP-86 Taproot 派生路径
    const coinType = network === 'mainnet' ? "0'" : "1'";
    const path = `m/86'/${coinType}/0'/0/${i}`;
    const child = root.derivePath(path);
    
    // 获取 x-only 公钥
    const xOnlyPubkey = toXOnly(Buffer.from(child.publicKey));
    
    // 生成 P2TR (Taproot) 地址
    const { address } = bitcoin.payments.p2tr({
      internalPubkey: xOnlyPubkey,
      network: btcNetwork,
    });
    
    if (!address) {
      throw new Error(`无法生成 BTC Taproot 地址 (index: ${i})`);
    }
    
    // 私钥 WIF 格式
    const privateKeyWif = child.toWIF();
    // 私钥 hex 格式
    const privateKeyHex = child.privateKey ? Buffer.from(child.privateKey).toString('hex') : '';
    
    wallets.push({
      id: `bitcoin-hd-${Date.now()}-${i}`,
      chain: 'bitcoin',
      address: address,
      privateKey: privateKeyHex,
      mnemonic: mnemonic,
      derivationPath: path,
      createdAt: new Date().toISOString(),
      index: i,
      label: `BTC #${i + 1} (${privateKeyWif.substring(0, 8)}...)`,
    });
  }
  
  return { wallets, mnemonic };
}

/**
 * 从私钥（WIF 格式）导入 BTC 钱包
 */
export function importBtcWalletFromWif(
  wif: string,
  index: number = 0,
  network: 'mainnet' | 'testnet' = 'mainnet'
): WalletInfo {
  const btcNetwork = network === 'mainnet' ? bitcoin.networks.bitcoin : bitcoin.networks.testnet;
  
  const keyPair = bip32.fromBase58(wif, btcNetwork);
  const xOnlyPubkey = toXOnly(Buffer.from(keyPair.publicKey));
  
  const { address } = bitcoin.payments.p2tr({
    internalPubkey: xOnlyPubkey,
    network: btcNetwork,
  });
  
  if (!address) {
    throw new Error('无法从 WIF 生成 BTC 地址');
  }
  
  const privateKeyHex = keyPair.privateKey ? Buffer.from(keyPair.privateKey).toString('hex') : '';
  
  return {
    id: `bitcoin-import-${Date.now()}-${index}`,
    chain: 'bitcoin',
    address,
    privateKey: privateKeyHex,
    createdAt: new Date().toISOString(),
    index,
  };
}

/**
 * 从私钥（hex 格式）导入 BTC 钱包
 */
export function importBtcWalletFromHex(
  privateKeyHex: string,
  index: number = 0,
  network: 'mainnet' | 'testnet' = 'mainnet'
): WalletInfo {
  const btcNetwork = network === 'mainnet' ? bitcoin.networks.bitcoin : bitcoin.networks.testnet;
  
  // 清理私钥前缀
  const cleanKey = privateKeyHex.startsWith('0x') ? privateKeyHex.slice(2) : privateKeyHex;
  const privateKeyBuffer = Buffer.from(cleanKey, 'hex');
  
  const keyPair = bip32.fromPrivateKey(privateKeyBuffer, Buffer.alloc(32), btcNetwork);
  const xOnlyPubkey = toXOnly(Buffer.from(keyPair.publicKey));
  
  const { address } = bitcoin.payments.p2tr({
    internalPubkey: xOnlyPubkey,
    network: btcNetwork,
  });

  if (!address) {
    throw new Error('无法从 hex 私钥生成 BTC 地址');
  }

  return {
    id: `bitcoin-import-${Date.now()}-${index}`,
    chain: 'bitcoin',
    address,
    privateKey: cleanKey,
    createdAt: new Date().toISOString(),
    index,
  };
}
