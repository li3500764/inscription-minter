'use client';
/**
 * 钱包管理页面
 * 批量生成、导入、查看钱包
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useChain } from '@/contexts/ChainContext';
import { useToast } from '@/contexts/ToastContext';
import { WalletGroup, WalletInfo } from '@/lib/chains/types';
import { shortenAddress, copyToClipboard, walletsToCSV, downloadFile } from '@/lib/utils/format';

export default function WalletsPage() {
  const { currentChain } = useChain();
  const { showToast } = useToast();
  const [walletGroups, setWalletGroups] = useState<WalletGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  // 生成表单状态
  const [genCount, setGenCount] = useState('10');
  const [genMode, setGenMode] = useState<'random' | 'hd'>('hd');
  const [genName, setGenName] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importKeys, setImportKeys] = useState('');

  // 余额查询状态
  const [balances, setBalances] = useState<Record<string, string>>({});
  const [loadingBalances, setLoadingBalances] = useState(false);

  // 展开的钱包组
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);

  // 加载钱包列表
  const loadWallets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/wallets');
      const data = await res.json();
      if (data.success) {
        setWalletGroups(data.data);
      }
    } catch {
      showToast('加载钱包失败', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadWallets();
  }, [loadWallets]);

  // 批量生成钱包
  const handleGenerate = async () => {
    const count = parseInt(genCount);
    if (isNaN(count) || count < 1 || count > 500) {
      showToast('数量需在 1-500 之间', 'warning');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          chainId: currentChain.id,
          count,
          mode: genMode,
          name: genName || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`成功生成 ${count} 个 ${currentChain.name} 钱包`, 'success');
        loadWallets();
        setGenName('');
      } else {
        showToast(data.error || '生成失败', 'error');
      }
    } catch {
      showToast('生成钱包失败', 'error');
    } finally {
      setGenerating(false);
    }
  };

  // 导入钱包
  const handleImport = async () => {
    const keys = importKeys.split('\n').filter(k => k.trim());
    if (keys.length === 0) {
      showToast('请输入私钥', 'warning');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/wallets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'import',
          chainId: currentChain.id,
          privateKeys: keys,
          name: genName || `导入钱包 ${new Date().toLocaleString('zh-CN')}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`成功导入 ${keys.length} 个钱包`, 'success');
        loadWallets();
        setImportKeys('');
        setShowImport(false);
      } else {
        showToast(data.error || '导入失败', 'error');
      }
    } catch {
      showToast('导入钱包失败', 'error');
    } finally {
      setGenerating(false);
    }
  };

  // 删除钱包组
  const handleDeleteGroup = async (groupId: string) => {
    if (!confirm('确认删除此钱包组？此操作不可恢复！')) return;
    try {
      const res = await fetch(`/api/wallets?id=${groupId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('钱包组已删除', 'success');
        loadWallets();
      }
    } catch {
      showToast('删除失败', 'error');
    }
  };

  // 查询余额
  const handleQueryBalances = async (group: WalletGroup) => {
    setLoadingBalances(true);
    try {
      const addresses = group.wallets.map(w => w.address);
      const res = await fetch('/api/wallets/balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chainId: group.chain, addresses }),
      });
      const data = await res.json();
      if (data.success) {
        setBalances(prev => ({ ...prev, ...data.data }));
        showToast('余额查询完成', 'success');
      }
    } catch {
      showToast('查询余额失败', 'error');
    } finally {
      setLoadingBalances(false);
    }
  };

  // 导出钱包
  const handleExportCSV = (group: WalletGroup) => {
    const csv = walletsToCSV(group.wallets);
    downloadFile(csv, `${group.name.replace(/\s/g, '_')}.csv`);
    showToast('CSV 导出成功', 'success');
  };

  // 复制所有地址
  const handleCopyAddresses = async (wallets: WalletInfo[]) => {
    const text = wallets.map(w => w.address).join('\n');
    const ok = await copyToClipboard(text);
    showToast(ok ? '已复制所有地址' : '复制失败', ok ? 'success' : 'error');
  };

  // 复制所有私钥
  const handleCopyPrivateKeys = async (wallets: WalletInfo[]) => {
    const text = wallets.map(w => w.privateKey).join('\n');
    const ok = await copyToClipboard(text);
    showToast(ok ? '已复制所有私钥' : '复制失败', ok ? 'success' : 'error');
  };

  // 筛选当前链的钱包组
  const filteredGroups = walletGroups.filter(g => g.chain === currentChain.id);
  const allGroups = walletGroups;

  return (
    <div>
      {/* 页面标题 */}
      <div className="page-header">
        <div>
          <h1 className="page-title">👛 钱包管理</h1>
          <p className="page-subtitle">
            {currentChain.icon} {currentChain.name} · 共 {filteredGroups.reduce((s, g) => s + g.wallets.length, 0)} 个钱包
          </p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary"
            onClick={() => setShowImport(!showImport)}
          >
            📋 导入私钥
          </button>
        </div>
      </div>

      {/* 生成钱包表单 */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h3 className="card-title">🔑 批量生成钱包</h3>
        </div>
        <div className="card-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">链</label>
              <div style={{
                padding: 'var(--space-2) var(--space-3)',
                background: 'var(--color-bg-tertiary)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
              }}>
                {currentChain.icon} {currentChain.name}
              </div>
              <span className="form-hint">在顶部切换链</span>
            </div>
            <div className="form-group">
              <label className="form-label">生成数量</label>
              <input
                type="number"
                className="form-input"
                value={genCount}
                onChange={e => setGenCount(e.target.value)}
                min="1"
                max="500"
                placeholder="10"
              />
              <span className="form-hint">范围 1-500</span>
            </div>
            <div className="form-group">
              <label className="form-label">生成模式</label>
              <select
                className="form-select"
                value={genMode}
                onChange={e => setGenMode(e.target.value as 'random' | 'hd')}
              >
                <option value="hd">HD 钱包（同一助记词派生）</option>
                <option value="random">随机钱包（每个独立）</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">组名称（可选）</label>
              <input
                type="text"
                className="form-input"
                value={genName}
                onChange={e => setGenName(e.target.value)}
                placeholder={`${currentChain.name} 钱包组`}
              />
            </div>
          </div>
          <div style={{ marginTop: 'var(--space-4)' }}>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <><span className="spinner spinner-sm" /> 生成中...</>
              ) : (
                <>🔑 批量生成 {genCount} 个钱包</>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 导入私钥面板 */}
      {showImport && (
        <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
          <div className="card-header">
            <h3 className="card-title">📋 导入私钥</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowImport(false)}>✕</button>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">私钥列表（每行一个）</label>
              <textarea
                className="form-textarea mono"
                value={importKeys}
                onChange={e => setImportKeys(e.target.value)}
                placeholder="0xabc123...&#10;0xdef456...&#10;每行一个私钥"
                rows={6}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={handleImport}
              disabled={generating}
              style={{ marginTop: 'var(--space-3)' }}
            >
              {generating ? '导入中...' : '导入钱包'}
            </button>
          </div>
        </div>
      )}

      {/* 钱包组列表 */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-10)' }}>
          <div className="spinner spinner-lg" />
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon">👛</div>
              <div className="empty-state-title">
                {currentChain.name} 还没有钱包
              </div>
              <div className="empty-state-text">
                使用上方的表单批量生成或导入钱包
              </div>
            </div>
          </div>
        </div>
      ) : (
        filteredGroups.map(group => (
          <div key={group.id} className="card" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="card-header" style={{ cursor: 'pointer' }}
              onClick={() => setExpandedGroup(expandedGroup === group.id ? null : group.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <h3 className="card-title" style={{ fontSize: 'var(--text-md)' }}>
                  {expandedGroup === group.id ? '▼' : '▶'} {group.name}
                </h3>
                <span className="badge badge-info">{group.wallets.length} 个钱包</span>
                {group.mnemonic && <span className="badge badge-warning">HD</span>}
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}
                onClick={e => e.stopPropagation()}
              >
                <button className="btn btn-sm btn-ghost" onClick={() => handleQueryBalances(group)}
                  disabled={loadingBalances}
                >
                  {loadingBalances ? '查询中...' : '💰 查余额'}
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => handleCopyAddresses(group.wallets)}>
                  📋 复制地址
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => handleCopyPrivateKeys(group.wallets)}>
                  🔑 复制私钥
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => handleExportCSV(group)}>
                  📤 导出
                </button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDeleteGroup(group.id)}>
                  🗑
                </button>
              </div>
            </div>

            {/* 助记词显示 */}
            {expandedGroup === group.id && group.mnemonic && (
              <div style={{
                padding: 'var(--space-3) var(--space-6)',
                background: 'var(--color-warning-bg)',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
              }}>
                <span>🔐</span>
                <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>助记词:</span>
                <code style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'var(--text-xs)',
                  background: 'rgba(0,0,0,0.05)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                  flex: 1,
                }}>
                  {group.mnemonic}
                </code>
                <button
                  className="copy-btn"
                  onClick={() => {
                    copyToClipboard(group.mnemonic!);
                    showToast('助记词已复制', 'success');
                  }}
                >
                  复制
                </button>
              </div>
            )}

            {/* 钱包表格 */}
            {expandedGroup === group.id && (
              <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>#</th>
                      <th>地址</th>
                      <th>私钥</th>
                      <th>余额</th>
                      <th style={{ width: '80px' }}>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.wallets.map((wallet, idx) => (
                      <tr key={wallet.id}>
                        <td style={{ color: 'var(--color-text-tertiary)' }}>{idx + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="address" title={wallet.address}>
                              {wallet.address}
                            </span>
                            <button
                              className="copy-btn"
                              onClick={() => {
                                copyToClipboard(wallet.address);
                                showToast('地址已复制', 'success');
                              }}
                            >
                              📋
                            </button>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="private-key" title={wallet.privateKey}>
                              {wallet.privateKey}
                            </span>
                            <button
                              className="copy-btn"
                              onClick={() => {
                                copyToClipboard(wallet.privateKey);
                                showToast('私钥已复制', 'success');
                              }}
                            >
                              📋
                            </button>
                          </div>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' }}>
                          {balances[wallet.address]
                            ? `${parseFloat(balances[wallet.address]).toFixed(6)} ${currentChain.nativeCurrency.symbol}`
                            : '-'}
                        </td>
                        <td>
                          <a
                            href={`${currentChain.explorerUrl}/address/${wallet.address}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-ghost"
                            title="在浏览器中查看"
                          >
                            🔗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}

      {/* 显示其他链的钱包组 */}
      {allGroups.filter(g => g.chain !== currentChain.id).length > 0 && (
        <div style={{ marginTop: 'var(--space-6)' }}>
          <h3 style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--color-text-tertiary)',
            marginBottom: 'var(--space-3)',
          }}>
            其他链的钱包组
          </h3>
          {allGroups.filter(g => g.chain !== currentChain.id).map(group => (
            <div key={group.id} className="card" style={{
              marginBottom: 'var(--space-3)',
              opacity: 0.6,
            }}>
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: 'var(--text-sm)' }}>
                  {group.name}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <span className="badge badge-neutral">{group.chain}</span>
                  <span className="badge badge-neutral">{group.wallets.length} 个钱包</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
