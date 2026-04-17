'use client';
/**
 * 仪表盘首页
 * 展示概览数据和快速操作入口
 */
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useChain } from '@/contexts/ChainContext';
import { WalletGroup } from '@/lib/chains/types';
import { formatGwei } from '@/lib/utils/format';

export default function DashboardPage() {
  const { currentChain, gasPrice, maxFeePerGas, rpcStatus } = useChain();
  const [walletGroups, setWalletGroups] = useState<WalletGroup[]>([]);
  const [totalWallets, setTotalWallets] = useState(0);

  useEffect(() => {
    fetch('/api/wallets')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setWalletGroups(data.data);
          const total = data.data.reduce((sum: number, g: WalletGroup) => sum + g.wallets.length, 0);
          setTotalWallets(total);
        }
      })
      .catch(() => {});
  }, []);

  // 当前链的钱包数
  const chainWallets = walletGroups
    .filter(g => g.chain === currentChain.id)
    .reduce((sum, g) => sum + g.wallets.length, 0);

  return (
    <div>
      {/* 页面标题 */}
      <div className="page-header">
        <div>
          <h1 className="page-title">仪表盘</h1>
          <p className="page-subtitle">
            当前链: {currentChain.icon} {currentChain.name}
          </p>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="stats-grid" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="stat-card">
          <div className="stat-card-icon gold">👛</div>
          <div className="stat-card-label">总钱包数</div>
          <div className="stat-card-value">{totalWallets}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon blue">{currentChain.icon}</div>
          <div className="stat-card-label">{currentChain.name} 钱包</div>
          <div className="stat-card-value">{chainWallets}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon green">⛽</div>
          <div className="stat-card-label">Gas 价格</div>
          <div className="stat-card-value">
            {maxFeePerGas ? formatGwei(maxFeePerGas) : formatGwei(gasPrice)}
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-tertiary)', marginLeft: '4px' }}>
              Gwei
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className={`stat-card-icon ${rpcStatus === 'connected' ? 'green' : 'red'}`}>🔗</div>
          <div className="stat-card-label">RPC 状态</div>
          <div className="stat-card-value" style={{
            color: rpcStatus === 'connected' ? 'var(--color-success)' : 'var(--color-error)',
            fontSize: 'var(--text-lg)',
          }}>
            {rpcStatus === 'connected' ? '已连接' : rpcStatus === 'checking' ? '检查中' : '断开'}
          </div>
        </div>
      </div>

      {/* 快速操作 */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <h3 className="card-title">⚡ 快速操作</h3>
        </div>
        <div className="card-body">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 'var(--space-4)',
          }}>
            <Link href="/wallets" style={{ textDecoration: 'none' }}>
              <div style={{
                padding: 'var(--space-5)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
              }}
              className="quick-action-card"
              >
                <span style={{ fontSize: '28px' }}>👛</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-md)' }}>批量生成钱包</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                    EVM / BTC 钱包批量创建
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/transfer" style={{ textDecoration: 'none' }}>
              <div style={{
                padding: 'var(--space-5)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
              }}
              className="quick-action-card"
              >
                <span style={{ fontSize: '28px' }}>💸</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-md)' }}>批量转账</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                    主账户分发到子钱包
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/collect" style={{ textDecoration: 'none' }}>
              <div style={{
                padding: 'var(--space-5)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
              }}
              className="quick-action-card"
              >
                <span style={{ fontSize: '28px' }}>📥</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-md)' }}>代币归集</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                    子钱包余额归集到主账户
                  </div>
                </div>
              </div>
            </Link>

            <Link href="/mint" style={{ textDecoration: 'none' }}>
              <div style={{
                padding: 'var(--space-5)',
                border: '2px solid var(--color-primary)',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                background: 'var(--color-primary-light)',
              }}
              className="quick-action-card"
              >
                <span style={{ fontSize: '28px' }}>⛏️</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', color: 'var(--color-accent)' }}>铭文铸造</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                    一键批量铸造铭文
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* 钱包组列表 */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">📋 钱包组概览</h3>
          <Link href="/wallets" className="btn btn-sm btn-secondary">查看全部</Link>
        </div>
        <div className="card-body">
          {walletGroups.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👛</div>
              <div className="empty-state-title">还没有钱包</div>
              <div className="empty-state-text">
                前往钱包管理页面批量生成或导入钱包
              </div>
              <Link href="/wallets" className="btn btn-primary">
                去生成钱包
              </Link>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>名称</th>
                    <th>链</th>
                    <th>钱包数量</th>
                    <th>创建时间</th>
                  </tr>
                </thead>
                <tbody>
                  {walletGroups.slice(0, 5).map(group => (
                    <tr key={group.id}>
                      <td style={{ fontWeight: 500 }}>{group.name}</td>
                      <td>
                        <span className="badge badge-info">{group.chain}</span>
                      </td>
                      <td>{group.wallets.length}</td>
                      <td className="mono">{new Date(group.createdAt).toLocaleString('zh-CN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .quick-action-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
          border-color: var(--color-primary) !important;
        }
      `}</style>
    </div>
  );
}
