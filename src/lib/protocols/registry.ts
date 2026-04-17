/**
 * 策略注册表
 * 管理所有可用的铭文策略，供下拉框使用
 */
import { InscriptionProtocol } from '@/lib/chains/types';
import { EvmCalldataProtocol } from './evm-calldata';

// 所有已注册的策略
const protocols: InscriptionProtocol[] = [
  new EvmCalldataProtocol(),
];

/**
 * 获取所有已注册的铭文策略
 */
export function getAllProtocols(): InscriptionProtocol[] {
  return protocols;
}

/**
 * 根据 ID 获取策略
 */
export function getProtocolById(id: string): InscriptionProtocol | undefined {
  return protocols.find(p => p.id === id);
}

/**
 * 根据链类型获取可用的策略列表
 */
export function getProtocolsByChain(chainType: string): InscriptionProtocol[] {
  return protocols.filter(p => p.chain === chainType || p.chain === 'evm');
}

/**
 * 获取策略的序列化信息（用于前端展示，不含方法）
 */
export function getProtocolInfo(protocol: InscriptionProtocol) {
  return {
    id: protocol.id,
    name: protocol.name,
    chain: protocol.chain,
    description: protocol.description,
    fields: protocol.fields,
  };
}

/**
 * 获取所有策略的序列化信息
 */
export function getAllProtocolInfos() {
  return protocols.map(getProtocolInfo);
}
