'use client';
/**
 * 铭文铸造页面 - 核心功能
 * 下拉框选择铭文策略 + 动态表单 + 批量 Mint + 进度展示
 */
import React, { useState, useEffect } from 'react';
import { useChain } from '@/contexts/ChainContext';
import { useToast } from '@/contexts/ToastContext';
import { WalletGroup, ProtocolField } from '@/lib/chains/types';
import { shortenAddress, formatGwei } from '@/lib/utils/format';

// 策略信息类型（前端用，不含方法）
interface ProtocolInfo {
  id: string;
  name: string;
  chain: string;
  description: string;
  fields: ProtocolField[];
}

// Mint 结果
interface MintResultItem {
  walletAddress: string;
  index: number;
  txHash?: string;
  status: 'pending' | 'mining' | 'success' | 'failed';
  error?: string;
  timestamp: number;
}

export default function MintPage() {
  const { currentChain, gasPrice, maxFeePerGas } = useChain();
  const { showToast } = useToast();

  // 策略列表
  const [protocols, setProtocols] = useState<ProtocolInfo[]>([]);
  const [selectedProtocolId, setSelectedProtocolId] = useState('');
  
  // 钱包组
  const [walletGroups, setWalletGroups] = useState<WalletGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [selectedWalletIds, setSelectedWalletIds] = useState<Set<string>>(new Set());

  // Mint 参数
  const [mintCount, setMintCount] = useState('1');
  const [gasMultiplier, setGasMultiplier] = useState('1.2');
  const [customData, setCustomData] = useState<Record<string, string>>({});

  // 状态
  const [minting, setMinting] = useState(false);
  const [results, setResults] = useState<MintResultItem[]>([]);

  // 加载策略列表
  useEffect(() => {
    fetch('/api/protocols')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data.length > 0) {
          setProtocols(data.data);
          setSelectedProtocolId(data.data[0].id);
          // 初始化默认值
          const defaults: Record<string, string> = {};
          data.data[0].fields.forEach((f: ProtocolField) => {
            if (f.defaultValue) defaults[f.name] = f.defaultValue;
          });
          setCustomData(defaults);
        }
      });
  }, []);

  // 加载钱包组
  useEffect(() => {
    fetch('/api/wallets')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setWalletGroups(data.data.filter((g: WalletGroup) => g.chain === currentChain.id));
        }
      });
  }, [currentChain.id]);

  const selectedProtocol = protocols.find(p => p.id === selectedProtocolId);
  const selectedGroup = walletGroups.find(g => g.id === selectedGroupId);

  // 选择策略时初始化表单默认值
  const handleProtocolChange = (protocolId: string) => {
    setSelectedProtocolId(protocolId);
    const protocol = protocols.find(p => p.id === protocolId);
    if (protocol) {
      const defaults: Record<string, string> = {};
      protocol.fields.forEach(f => {
        if (f.defaultValue) defaults[f.name] = f.defaultValue;
      });
      setCustomData(defaults);
    }
  };

  // 全选/取消全选钱包
  const toggleSelectAll = () => {
    if (!selectedGroup) return;
    if (selectedWalletIds.size === selectedGroup.wallets.length) {
      setSelectedWalletIds(new Set());
    } else {
      setSelectedWalletIds(new Set(selectedGroup.wallets.map(w => w.id)));
    }
  };

  // 选择钱包组时自动全选
  const handleGroupChange = (groupId: string) => {
    setSelectedGroupId(groupId);
    const group = walletGroups.find(g => g.id === groupId);
    if (group) {
      setSelectedWalletIds(new Set(group.wallets.map(w => w.id)));
    }
  };

  // 执行批量 Mint
  const handleMint = async () => {
    if (!selectedProtocol) {
      showToast('请选择铭文策略', 'warning');
      return;
    }
    if (!selectedGroup || selectedWalletIds.size === 0) {
      showToast('请选择参与 Mint 的钱包', 'warning');
      return;
    }
    const count = parseInt(mintCount);
    if (isNaN(count) || count < 1) {
      showToast('Mint 次数至少为 1', 'warning');
      return;
    }

    const selectedWallets = selectedGroup.wallets.filter(w => selectedWalletIds.has(w.id));
    const totalMints = selectedWallets.length * count;

    if (!confirm(`确认开始铭文铸造？\n策略: ${selectedProtocol.name}\n钱包数: ${selectedWallets.length}\n每钱包 Mint ${count} 次\n总计 ${totalMints} 笔交易`)) {
      return;
    }

    setMinting(true);
    setResults([]);

    try {
      const res = await fetch('/api/mint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chainId: currentChain.id,
          protocolId: selectedProtocolId,
          wallets: selectedWallets,
          mintCount: count,
          gasMultiplier: parseFloat(gasMultiplier) || 1.2,
          customData,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResults(data.data.results);
        showToast(
          `铸造完成: ${data.data.summary.success}/${data.data.summary.total} 成功`,
          data.data.summary.success > 0 ? 'success' : 'error'
        );
      } else {
        showToast(data.error || '铸造失败', 'error');
      }
    } catch (error: unknown) {
      showToast('铸造出错: ' + (error instanceof Error ? error.message : String(error)), 'error');
    } finally {
      setMinting(false);
    }
  };

  // 统计
  const successCount = results.filter(r => r.status === 'success').length;
  const failedCount = results.filter(r => r.status === 'failed').length;
  const totalCount = results.length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">⛏️ 铭文铸造</h1>
          <p className="page-subtitle">
            {currentChain.icon} {currentChain.name} · 一键批量铸造铭文
          </p>
        </div>
      </div>

      {/* 铸造总进度（参考 binancelife.ai 的进度条） */}
      {minting && (
        <div className="card" style={{ marginBottom: 'var(--space-5)', border: '2px solid var(--color-primary)' }}>
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
              <span style={{ fontWeight: 600 }}>铸造总进度</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--color-primary)' }}>
                {successCount + failedCount} / {(selectedGroup?.wallets.filter(w => selectedWalletIds.has(w.id)).length || 0) * parseInt(mintCount || '1')}
              </span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${totalCount > 0 ? ((successCount + failedCount) / ((selectedGroup?.wallets.filter(w => selectedWalletIds.has(w.id)).length || 1) * parseInt(mintCount || '1'))) * 100 : 0}%`
                }}
              />
            </div>
            <div className="progress-info">
              <span>✅ {successCount} 成功  ❌ {failedCount} 失败</span>
              <span className="progress-percentage">
                {totalCount > 0 ? Math.round(((successCount + failedCount) / ((selectedGroup?.wallets.filter(w => selectedWalletIds.has(w.id)).length || 1) * parseInt(mintCount || '1'))) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 'var(--space-5)' }}>
        {/* 左侧: 铭文设置 */}
        <div>
          {/* 策略选择 */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-header">
              <h3 className="card-title">📜 铭文策略</h3>
            </div>
            <div className="card-body">
              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label">选择铭文类型</label>
                <select
                  className="form-select"
                  value={selectedProtocolId}
                  onChange={e => handleProtocolChange(e.target.value)}
                  id="protocol-selector"
                >
                  {protocols.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                {selectedProtocol && (
                  <span className="form-hint">{selectedProtocol.description}</span>
                )}
              </div>

              {/* 动态表单 - 根据策略渲染不同字段 */}
              {selectedProtocol && selectedProtocol.fields.map(field => (
                <div key={field.name} className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                  <label className="form-label">
                    {field.label}
                    {field.required && <span style={{ color: 'var(--color-error)', marginLeft: '4px' }}>*</span>}
                  </label>
                  {field.type === 'text' && (
                    <input
                      type="text"
                      className={`form-input ${field.name === 'targetAddress' ? 'mono' : ''}`}
                      value={customData[field.name] || ''}
                      onChange={e => setCustomData(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                    />
                  )}
                  {field.type === 'number' && (
                    <input
                      type="number"
                      className="form-input"
                      value={customData[field.name] || ''}
                      onChange={e => setCustomData(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                    />
                  )}
                  {field.type === 'textarea' && (
                    <textarea
                      className="form-textarea mono"
                      value={customData[field.name] || ''}
                      onChange={e => setCustomData(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                      rows={4}
                    />
                  )}
                  {field.type === 'select' && (
                    <select
                      className="form-select"
                      value={customData[field.name] || field.defaultValue || ''}
                      onChange={e => setCustomData(prev => ({ ...prev, [field.name]: e.target.value }))}
                    >
                      {field.options?.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  )}
                  {field.hint && <span className="form-hint">{field.hint}</span>}
                </div>
              ))}
            </div>
          </div>

          {/* 钱包选择 */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-header">
              <h3 className="card-title">👛 参与 Mint 的钱包</h3>
            </div>
            <div className="card-body">
              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label">选择钱包组</label>
                <select
                  className="form-select"
                  value={selectedGroupId}
                  onChange={e => handleGroupChange(e.target.value)}
                >
                  <option value="">选择钱包组...</option>
                  {walletGroups.map(g => (
                    <option key={g.id} value={g.id}>{g.name} ({g.wallets.length} 个)</option>
                  ))}
                </select>
              </div>

              {selectedGroup && (
                <>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 'var(--space-3)',
                  }}>
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                      已选 {selectedWalletIds.size} / {selectedGroup.wallets.length} 个钱包
                    </span>
                    <button className="btn btn-sm btn-ghost" onClick={toggleSelectAll}>
                      {selectedWalletIds.size === selectedGroup.wallets.length ? '取消全选' : '全选'}
                    </button>
                  </div>
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {selectedGroup.wallets.map((wallet, idx) => (
                      <label
                        key={wallet.id}
                        className="checkbox-wrapper"
                        style={{
                          padding: 'var(--space-2) var(--space-3)',
                          borderRadius: 'var(--radius-sm)',
                          marginBottom: '2px',
                          background: selectedWalletIds.has(wallet.id) ? 'var(--color-primary-light)' : 'transparent',
                        }}
                      >
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={selectedWalletIds.has(wallet.id)}
                          onChange={() => {
                            setSelectedWalletIds(prev => {
                              const next = new Set(prev);
                              if (next.has(wallet.id)) {
                                next.delete(wallet.id);
                              } else {
                                next.add(wallet.id);
                              }
                              return next;
                            });
                          }}
                        />
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', width: '24px' }}>
                          #{idx + 1}
                        </span>
                        <span className="mono" style={{ fontSize: 'var(--text-xs)' }}>
                          {shortenAddress(wallet.address, 8)}
                        </span>
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 右侧: Gas 和执行 */}
        <div>
          {/* Gas 面板 */}
          <div className="gas-panel" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="gas-panel-header">
              <span>⛽</span>
              <span>Gas 设置</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>链上实时:</span>
              <span className="gas-value" style={{ fontSize: 'var(--text-xl)' }}>
                {maxFeePerGas ? formatGwei(maxFeePerGas) : formatGwei(gasPrice)}
              </span>
              <span className="gas-unit">Gwei</span>
            </div>
            <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
              <label className="form-label" style={{ fontSize: 'var(--text-xs)' }}>
                额外 Gas 阈值倍率
              </label>
              <input
                type="text"
                className="form-input"
                value={gasMultiplier}
                onChange={e => setGasMultiplier(e.target.value)}
                placeholder="1.2"
              />
              <span className="form-hint">
                推荐 1.1~1.5，实际 Gas = 链上 × {gasMultiplier || '1.2'}
              </span>
            </div>
          </div>

          {/* Mint 次数 */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">每钱包 Mint 次数</label>
                <input
                  type="number"
                  className="form-input"
                  value={mintCount}
                  onChange={e => setMintCount(e.target.value)}
                  min="1"
                  placeholder="1"
                />
                <span className="form-hint">
                  总计 {selectedWalletIds.size * (parseInt(mintCount) || 0)} 笔交易
                </span>
              </div>
            </div>
          </div>

          {/* 预估费用 */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-body">
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-2)' }}>
                📊 预估总费用
              </div>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xl)',
                fontWeight: 700,
                color: 'var(--color-accent)',
              }}>
                ~{(
                  selectedWalletIds.size *
                  (parseInt(mintCount) || 0) *
                  (parseFloat(maxFeePerGas || gasPrice) || 0) *
                  50000 *
                  (parseFloat(gasMultiplier) || 1.2) /
                  1e9
                ).toFixed(6)} {currentChain.nativeCurrency.symbol}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: '4px' }}>
                基于估算 GasLimit=50000 计算，实际可能有差异
              </div>
            </div>
          </div>

          {/* 开始 Mint 按钮 */}
          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', padding: 'var(--space-4)', fontSize: 'var(--text-lg)' }}
            onClick={handleMint}
            disabled={minting || !selectedProtocolId || selectedWalletIds.size === 0}
          >
            {minting ? (
              <><span className="spinner spinner-sm" /> 铸造中...</>
            ) : (
              <>⛏️ 一键开始铸造</>
            )}
          </button>
        </div>
      </div>

      {/* 铸造结果 */}
      {results.length > 0 && (
        <div className="card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="card-header">
            <h3 className="card-title">📊 铸造结果</h3>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <span className="badge badge-success">✅ {successCount} 成功</span>
              <span className="badge badge-error">❌ {failedCount} 失败</span>
              <span className="badge badge-neutral">📊 总计 {totalCount}</span>
            </div>
          </div>
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>钱包</th>
                  <th>#</th>
                  <th>状态</th>
                  <th>TX Hash</th>
                  <th>错误</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, idx) => (
                  <tr key={idx}>
                    <td className="mono" style={{ fontSize: 'var(--text-xs)' }}>{shortenAddress(r.walletAddress, 6)}</td>
                    <td>{r.index + 1}</td>
                    <td>
                      <span className={`badge ${
                        r.status === 'success' ? 'badge-success' :
                        r.status === 'failed' ? 'badge-error' :
                        r.status === 'mining' ? 'badge-warning' :
                        'badge-neutral'
                      }`}>
                        {r.status === 'success' ? '成功' :
                         r.status === 'failed' ? '失败' :
                         r.status === 'mining' ? '上链中' : '等待'}
                      </span>
                    </td>
                    <td>
                      {r.txHash && (
                        <a
                          href={`${currentChain.explorerUrl}${currentChain.explorerTxPath}${r.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mono"
                          style={{ fontSize: 'var(--text-xs)' }}
                        >
                          {shortenAddress(r.txHash, 8)} ↗
                        </a>
                      )}
                    </td>
                    <td style={{ fontSize: 'var(--text-xs)', color: 'var(--color-error)', maxWidth: '250px', wordBreak: 'break-all' }}>
                      {r.error && <span title={r.error}>{r.error.substring(0, 60)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
