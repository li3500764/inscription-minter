/**
 * 链相关的类型定义
 */

// 链类型
export type ChainType = 'evm' | 'btc';

// 链配置
export interface ChainConfig {
  id: string;                    // 唯一标识，如 'ethereum', 'bsc'
  name: string;                  // 展示名称
  type: ChainType;               // 链类型
  chainId?: number;              // EVM 链 ID
  rpcUrl: string;                // 默认 RPC 地址
  explorerUrl: string;           // 区块浏览器地址
  explorerTxPath: string;        // 交易查看路径，如 '/tx/'
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  // BTC 专用
  network?: 'mainnet' | 'testnet';
  addressType?: 'taproot' | 'segwit' | 'legacy';
  // 图标 (emoji 占位)
  icon: string;
  // 是否测试网
  isTestnet?: boolean;
}

// 钱包信息
export interface WalletInfo {
  id: string;                    // 唯一 ID
  chain: string;                 // 所属链 ID
  address: string;               // 钱包地址
  privateKey: string;            // 私钥（明文）
  mnemonic?: string;             // 助记词（如果有）
  derivationPath?: string;       // 派生路径
  balance?: string;              // 余额
  balanceFormatted?: string;     // 格式化余额
  createdAt: string;             // 创建时间
  label?: string;                // 用户标签
  index?: number;                // 序号
}

// 钱包组（用于批量生成的一组钱包）
export interface WalletGroup {
  id: string;
  name: string;
  chain: string;
  wallets: WalletInfo[];
  createdAt: string;
  mnemonic?: string;             // HD 钱包共用的助记词
}

// 转账请求
export interface TransferRequest {
  fromWallet: WalletInfo;        // 发送方钱包
  toAddress: string;             // 接收地址
  amount: string;                // 转账金额 (原生单位)
  gasMultiplier: number;         // Gas 倍率
}

// 转账结果
export interface TransferResult {
  fromAddress: string;
  toAddress: string;
  amount: string;
  txHash?: string;
  status: 'pending' | 'success' | 'failed';
  error?: string;
  gasUsed?: string;
}

// 归集请求
export interface CollectRequest {
  wallets: WalletInfo[];         // 要归集的钱包列表
  toAddress: string;             // 归集目标地址
  gasMultiplier: number;
}

// Gas 信息
export interface GasInfo {
  gasPrice?: bigint;             // Legacy gas price
  maxFeePerGas?: bigint;         // EIP-1559
  maxPriorityFeePerGas?: bigint; // EIP-1559
  baseFee?: bigint;              // 基础费用
  lastUpdated: number;           // 上次更新时间戳
}

// 铭文策略接口
export interface InscriptionProtocol {
  id: string;
  name: string;                  // 策略名称
  chain: string;                 // 适用链
  description: string;           // 描述
  // 策略参数的表单字段定义
  fields: ProtocolField[];
  // 构建交易
  buildTransaction: (params: MintParams) => Promise<TransactionRequest>;
  // 估算 gas
  estimateGas: (params: MintParams) => Promise<string>;
  // 验证参数
  validateParams: (params: Record<string, string>) => ValidationResult;
}

// 策略表单字段定义
export interface ProtocolField {
  name: string;                  // 字段名
  label: string;                 // 显示标签
  type: 'text' | 'number' | 'textarea' | 'select';
  placeholder?: string;
  defaultValue?: string;
  required?: boolean;
  options?: { label: string; value: string }[];  // select 类型的选项
  hint?: string;                 // 提示文字
}

// Mint 参数
export interface MintParams {
  wallet: WalletInfo;
  chain: ChainConfig;
  rpcUrl: string;
  mintCount: number;             // 每个钱包 mint 次数
  customData: Record<string, string>;  // 策略特定参数
  gasMultiplier: number;         // Gas 阈值倍率
}

// 交易请求
export interface TransactionRequest {
  to: string;
  value: string;                 // 十六进制
  data: string;                  // calldata
  gasLimit?: string;
}

// 验证结果
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

// Mint 任务
export interface MintTask {
  id: string;
  protocol: string;              // 策略 ID
  chain: string;                 // 链 ID
  wallets: WalletInfo[];         // 参与的钱包
  mintCount: number;             // 每个钱包 mint 次数
  gasMultiplier: number;
  customData: Record<string, string>;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  progress: MintProgress;
  startedAt?: string;
  completedAt?: string;
}

// Mint 进度
export interface MintProgress {
  total: number;                 // 总任务数
  completed: number;             // 已完成
  failed: number;                // 失败
  pending: number;               // 待处理
  results: MintResult[];         // 单条结果
}

// 单次 Mint 结果
export interface MintResult {
  walletAddress: string;
  index: number;                 // 第几次 mint
  txHash?: string;
  status: 'pending' | 'mining' | 'success' | 'failed';
  error?: string;
  gasUsed?: string;
  timestamp: number;
}

// 应用设置
export interface AppSettings {
  customRpcs: Record<string, string>;   // 自定义 RPC URL
  defaultGasMultiplier: number;          // 默认 Gas 倍率
  theme: 'light' | 'dark';
}
