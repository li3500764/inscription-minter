/**
 * 通用 EVM Calldata 铭文策略
 * 适用于大多数 EVM 铭文协议（ETHS, IERC-20, BSC-20, xxx-20 等）
 * 
 * 铭文原理：将 JSON 数据编码为 hex，作为交易的 calldata 发送
 * 常见格式：data:,{"p":"xxx-20","op":"mint","tick":"xxxx","amt":"1000"}
 */
import { BaseProtocol } from './base';
import { MintParams, TransactionRequest, ValidationResult, ProtocolField } from '@/lib/chains/types';

export class EvmCalldataProtocol extends BaseProtocol {
  id = 'evm-calldata';
  name = '通用 EVM Calldata 铭文';
  chain = 'evm'; // 适用于所有 EVM 链
  description = '适用于大多数 EVM 铭文协议（ETHS、IERC-20、BSC-20 等）。将铭文数据作为交易的 calldata 发送。';

  fields: ProtocolField[] = [
    {
      name: 'targetAddress',
      label: '目标地址',
      type: 'text',
      placeholder: '0x... (留空则发送给自己)',
      required: false,
      hint: '铭文发送的目标地址，大部分铭文协议是发给自己，留空即可',
    },
    {
      name: 'inscriptionMode',
      label: '铭文数据模式',
      type: 'select',
      options: [
        { label: '文本模式 (自动编码)', value: 'text' },
        { label: 'Hex 模式 (直接发送)', value: 'hex' },
      ],
      defaultValue: 'text',
      required: true,
      hint: '文本模式会自动将内容转为 hex；Hex 模式直接使用你提供的 hex 数据',
    },
    {
      name: 'inscriptionData',
      label: '铭文数据',
      type: 'textarea',
      placeholder: 'data:,{"p":"bsc-20","op":"mint","tick":"bnbs","amt":"1000"}',
      required: true,
      hint: '文本模式填写原始铭文内容；Hex 模式填写 0x 开头的 hex 数据',
    },
    {
      name: 'value',
      label: '发送金额 (原生代币)',
      type: 'text',
      placeholder: '0',
      defaultValue: '0',
      required: false,
      hint: '每笔交易附带的原生代币数量（通常为 0）',
    },
  ];

  async buildTransaction(params: MintParams): Promise<TransactionRequest> {
    const { wallet, customData } = params;
    const targetAddress = customData.targetAddress || wallet.address;
    const mode = customData.inscriptionMode || 'text';
    const rawData = customData.inscriptionData || '';
    const value = customData.value || '0';

    // 根据模式处理数据
    let data: string;
    if (mode === 'hex') {
      // Hex 模式，直接使用提供的数据
      data = rawData.startsWith('0x') ? rawData : '0x' + rawData;
    } else {
      // 文本模式，转换为 hex
      data = this.textToHex(rawData);
    }

    // 将金额转换为 wei（十六进制）
    let valueHex = '0x0';
    if (value && parseFloat(value) > 0) {
      // 使用简单的转换，避免依赖 ethers
      const valueWei = BigInt(Math.floor(parseFloat(value) * 1e18));
      valueHex = '0x' + valueWei.toString(16);
    }

    return {
      to: targetAddress,
      value: valueHex,
      data: data,
    };
  }

  async estimateGas(params: MintParams): Promise<string> {
    // EVM 铭文通常比较简单，Gas 消耗主要取决于 calldata 大小
    // 基础 gas: 21000
    // calldata 中的零字节: 4 gas each
    // calldata 中的非零字节: 16 gas each
    const rawData = params.customData.inscriptionData || '';
    const mode = params.customData.inscriptionMode || 'text';
    
    let hexData: string;
    if (mode === 'hex') {
      hexData = rawData.startsWith('0x') ? rawData.slice(2) : rawData;
    } else {
      hexData = Buffer.from(rawData, 'utf-8').toString('hex');
    }
    
    // 计算 calldata gas
    let calldataGas = 0;
    for (let i = 0; i < hexData.length; i += 2) {
      const byte = parseInt(hexData.substring(i, i + 2), 16);
      calldataGas += byte === 0 ? 4 : 16;
    }
    
    const totalGas = 21000 + calldataGas;
    return totalGas.toString();
  }

  validateParams(params: Record<string, string>): ValidationResult {
    const errors: string[] = [];

    // 验证目标地址（如果填了的话）
    if (params.targetAddress && !this.isValidEvmAddress(params.targetAddress)) {
      errors.push('目标地址格式不正确，需要 0x 开头的 42 位地址');
    }

    // 验证铭文数据
    if (!params.inscriptionData || params.inscriptionData.trim() === '') {
      errors.push('铭文数据不能为空');
    }

    // 如果是 hex 模式，验证 hex 格式
    if (params.inscriptionMode === 'hex' && params.inscriptionData) {
      if (!this.isValidHex(params.inscriptionData)) {
        errors.push('Hex 模式下数据必须为有效的十六进制字符串');
      }
    }

    // 验证金额
    if (params.value && isNaN(parseFloat(params.value))) {
      errors.push('发送金额必须为有效数字');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
