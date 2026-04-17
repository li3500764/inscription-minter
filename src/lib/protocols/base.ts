/**
 * 铭文策略基础接口
 * 所有铭文策略都需要实现这个接口
 */
import { InscriptionProtocol, ProtocolField } from '@/lib/chains/types';

/**
 * 策略基类 - 提供通用工具方法
 */
export abstract class BaseProtocol implements InscriptionProtocol {
  abstract id: string;
  abstract name: string;
  abstract chain: string;
  abstract description: string;
  abstract fields: ProtocolField[];

  abstract buildTransaction(params: import('@/lib/chains/types').MintParams): Promise<import('@/lib/chains/types').TransactionRequest>;
  abstract estimateGas(params: import('@/lib/chains/types').MintParams): Promise<string>;
  abstract validateParams(params: Record<string, string>): import('@/lib/chains/types').ValidationResult;

  /**
   * 将文本转为 hex 编码
   */
  protected textToHex(text: string): string {
    return '0x' + Buffer.from(text, 'utf-8').toString('hex');
  }

  /**
   * 验证是否为有效的十六进制字符串
   */
  protected isValidHex(hex: string): boolean {
    const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
    return /^[0-9a-fA-F]*$/.test(cleanHex);
  }

  /**
   * 验证是否为有效的以太坊地址
   */
  protected isValidEvmAddress(address: string): boolean {
    return /^0x[0-9a-fA-F]{40}$/.test(address);
  }
}
