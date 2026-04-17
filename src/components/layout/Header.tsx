'use client';
/**
 * 头部栏组件
 * 显示链选择器、RPC 状态、Gas 价格
 */
import React, { useState, useRef, useEffect } from 'react';
import { useChain } from '@/contexts/ChainContext';
import { formatGwei } from '@/lib/utils/format';

export default function Header() {
  const { currentChain, setCurrentChain, chains, rpcStatus, gasPrice, maxFeePerGas, refreshGas } = useChain();
  const [chainDropdownOpen, setChainDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭下拉框
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setChainDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="app-header">
      <div className="header-right">
        {/* Gas 价格显示 */}
        <div
          className="header-chain-selector"
          style={{ cursor: 'default', background: 'var(--color-primary-light)' }}
          title="点击刷新 Gas"
          onClick={refreshGas}
        >
          <span>⛽</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
            {maxFeePerGas ? formatGwei(maxFeePerGas) : formatGwei(gasPrice)} Gwei
          </span>
        </div>

        {/* 链选择器 */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            className="header-chain-selector"
            onClick={() => setChainDropdownOpen(!chainDropdownOpen)}
            id="chain-selector"
          >
            <span>{currentChain.icon}</span>
            <span>{currentChain.name}</span>
            <span style={{ fontSize: '10px', opacity: 0.5 }}>▼</span>
          </button>

          {chainDropdownOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              right: 0,
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-lg)',
              minWidth: '220px',
              maxHeight: '400px',
              overflowY: 'auto',
              zIndex: 200,
              animation: 'slideUp 0.15s ease-out',
            }}>
              {/* EVM 链 */}
              <div style={{
                padding: '8px 12px',
                fontSize: 'var(--text-xs)',
                color: 'var(--color-text-tertiary)',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}>
                EVM 链
              </div>
              {chains.filter(c => c.type === 'evm').map(chain => (
                <button
                  key={chain.id}
                  onClick={() => {
                    setCurrentChain(chain);
                    setChainDropdownOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    width: '100%',
                    padding: '10px 12px',
                    border: 'none',
                    background: currentChain.id === chain.id ? 'var(--color-primary-light)' : 'transparent',
                    cursor: 'pointer',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--color-text-primary)',
                    textAlign: 'left',
                    transition: 'background 0.15s',
                    fontFamily: 'var(--font-sans)',
                  }}
                  onMouseEnter={(e) => {
                    if (currentChain.id !== chain.id) {
                      (e.target as HTMLElement).style.background = 'var(--color-bg-tertiary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (currentChain.id !== chain.id) {
                      (e.target as HTMLElement).style.background = 'transparent';
                    }
                  }}
                >
                  <span>{chain.icon}</span>
                  <span>{chain.name}</span>
                  {chain.chainId && (
                    <span style={{
                      marginLeft: 'auto',
                      fontSize: 'var(--text-xs)',
                      color: 'var(--color-text-tertiary)',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      #{chain.chainId}
                    </span>
                  )}
                </button>
              ))}

              {/* BTC */}
              <div style={{
                padding: '8px 12px',
                fontSize: 'var(--text-xs)',
                color: 'var(--color-text-tertiary)',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                borderTop: '1px solid var(--color-border)',
                marginTop: '4px',
              }}>
                Bitcoin
              </div>
              {chains.filter(c => c.type === 'btc').map(chain => (
                <button
                  key={chain.id}
                  onClick={() => {
                    setCurrentChain(chain);
                    setChainDropdownOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    width: '100%',
                    padding: '10px 12px',
                    border: 'none',
                    background: currentChain.id === chain.id ? 'var(--color-primary-light)' : 'transparent',
                    cursor: 'pointer',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--color-text-primary)',
                    textAlign: 'left',
                    fontFamily: 'var(--font-sans)',
                  }}
                  onMouseEnter={(e) => {
                    if (currentChain.id !== chain.id) {
                      (e.target as HTMLElement).style.background = 'var(--color-bg-tertiary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (currentChain.id !== chain.id) {
                      (e.target as HTMLElement).style.background = 'transparent';
                    }
                  }}
                >
                  <span>{chain.icon}</span>
                  <span>{chain.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* RPC 状态指示灯 */}
        <div className="header-rpc-status">
          <div className={`rpc-dot ${rpcStatus === 'disconnected' ? 'disconnected' : ''}`} />
          <span>
            {rpcStatus === 'connected' && 'RPC 已连接'}
            {rpcStatus === 'disconnected' && 'RPC 断开'}
            {rpcStatus === 'checking' && '检查中...'}
          </span>
        </div>
      </div>
    </header>
  );
}
