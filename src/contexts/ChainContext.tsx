'use client';
/**
 * 全局链上下文
 * 管理当前选中的链和 RPC 状态
 */
import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { CHAIN_CONFIGS } from '@/lib/chains/config';
import { ChainConfig } from '@/lib/chains/types';

interface ChainContextType {
  // 当前选中的链
  currentChain: ChainConfig;
  setCurrentChain: (chain: ChainConfig) => void;
  // 所有支持的链
  chains: ChainConfig[];
  // RPC 连接状态
  rpcStatus: 'connected' | 'disconnected' | 'checking';
  // Gas 信息
  gasPrice: string;
  maxFeePerGas: string | null;
  // 刷新 Gas
  refreshGas: () => void;
  // 自定义 RPC
  customRpcs: Record<string, string>;
  setCustomRpc: (chainId: string, rpcUrl: string) => void;
}

const ChainContext = createContext<ChainContextType | undefined>(undefined);

export function ChainProvider({ children }: { children: ReactNode }) {
  const [currentChain, setCurrentChain] = useState<ChainConfig>(CHAIN_CONFIGS[0]);
  const [rpcStatus, setRpcStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');
  const [gasPrice, setGasPrice] = useState('0');
  const [maxFeePerGas, setMaxFeePerGas] = useState<string | null>(null);
  const [customRpcs, setCustomRpcs] = useState<Record<string, string>>({});

  // 查询 gas 价格
  const refreshGas = useCallback(async () => {
    try {
      setRpcStatus('checking');
      const res = await fetch(`/api/gas?chainId=${currentChain.id}`);
      const data = await res.json();
      if (data.success) {
        setGasPrice(data.data.gasPrice || '0');
        setMaxFeePerGas(data.data.maxFeePerGas || null);
        setRpcStatus('connected');
      } else {
        setRpcStatus('disconnected');
      }
    } catch {
      setRpcStatus('disconnected');
    }
  }, [currentChain.id]);

  // 切换链时刷新 gas
  useEffect(() => {
    refreshGas();
    // 每 15 秒刷新一次
    const interval = setInterval(refreshGas, 15000);
    return () => clearInterval(interval);
  }, [refreshGas]);

  const setCustomRpc = useCallback((chainId: string, rpcUrl: string) => {
    setCustomRpcs(prev => ({ ...prev, [chainId]: rpcUrl }));
  }, []);

  return (
    <ChainContext.Provider
      value={{
        currentChain,
        setCurrentChain,
        chains: CHAIN_CONFIGS,
        rpcStatus,
        gasPrice,
        maxFeePerGas,
        refreshGas,
        customRpcs,
        setCustomRpc,
      }}
    >
      {children}
    </ChainContext.Provider>
  );
}

export function useChain() {
  const context = useContext(ChainContext);
  if (!context) {
    throw new Error('useChain 必须在 ChainProvider 内使用');
  }
  return context;
}
