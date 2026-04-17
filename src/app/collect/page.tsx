'use client';
/**
 * 代币归集页面
 * 将多个子钱包的余额归集到主账户
 */
import React, { useState, useEffect } from 'react';
import { useChain } from '@/contexts/ChainContext';
import { useToast } from '@/contexts/ToastContext';
import { WalletGroup, TransferResult } from '@/lib/chains/types';
import { shortenAddress, formatGwei } from '@/lib/utils/format';

export default function CollectPage() {
  const { currentChain, gasPrice, maxFeePerGas } = useChain();
  const { showToast } = useToast();

  const [walletGroups, setWalletGroups] = useState<WalletGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [toAddress, setToAddress] = useState('');
  const [gasMultiplier, setGasMultiplier] = useState('1.1');
  const [collecting, setCollecting] = useState(false);
  const [results, setResults] = useState<TransferResult[]>([]);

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

  const selectedGroup = walletGroups.find(g => g.id === selectedGroupId);

  // 执行归集
  const handleCollect = async () => {
    if (!toAddress.trim()) {
      showToast('请输入归集目标地址', 'warning');
      return;
    }
    if (!selectedGroup) {
      showToast('请选择要归集的钱包组', 'warning');
      return;
    }

    if (!confirm(`确认将 ${selectedGroup.wallets.length} 个钱包的余额归集到 ${shortenAddress(toAddress)}？`)) {
      return;
    }

    setCollecting(true);
    setResults([]);

    try {
      const res = await fetch('/api/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chainId: currentChain.id,
          wallets: selectedGroup.wallets,
          toAddress: toAddress.trim(),
          gasMultiplier: parseFloat(gasMultiplier) || 1.1,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResults(data.data);
        const successCount = data.data.filter((r: TransferResult) => r.status === 'success').length;
        showToast(`归集完成: ${successCount}/${data.data.length} 成功`, successCount > 0 ? 'success' : 'error');
      } else {
        showToast(data.error || '归集失败', 'error');
      }
    } catch (error: unknown) {
      showToast('归集出错: ' + (error instanceof Error ? error.message : String(error)), 'error');
    } finally {
      setCollecting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">📥 代币归集</h1>
          <p className="page-subtitle">
            将子钱包的 {currentChain.nativeCurrency.symbol} 余额归集到主账户
          </p>
        </div>
      </div>

      {/* Gas 面板 */}
      <div className="gas-panel" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="gas-panel-header">
          <span>⛽</span>
          <span>实时 Gas 价格</span>
        </div>
        <div className="gas-value">
          {maxFeePerGas ? formatGwei(maxFeePerGas) : formatGwei(gasPrice)}
          <span className="gas-unit">Gwei</span>
        </div>
        <div className="gas-extra">
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label" style={{ fontSize: 'var(--text-xs)' }}>Gas 倍率</label>
            <input type="text" className="form-input" value={gasMultiplier}
              onChange={e => setGasMultiplier(e.target.value)} placeholder="1.1"
              style={{ maxWidth: '120px' }}
            />
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
            归集时会自动扣除 Gas 费用，将剩余全部余额转出
          </div>
        </div>
      </div>

      {/* 归集表单 */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h3 className="card-title">📥 归集设置</h3>
        </div>
        <div className="card-body">
          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label className="form-label">归集目标地址（主账户）</label>
            <input
              type="text"
              className="form-input mono"
              value={toAddress}
              onChange={e => setToAddress(e.target.value)}
              placeholder="0x..."
            />
            <span className="form-hint">所有子钱包的余额将转入此地址</span>
          </div>

          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label className="form-label">选择要归集的钱包组</label>
            <select
              className="form-select"
              value={selectedGroupId}
              onChange={e => setSelectedGroupId(e.target.value)}
            >
              <option value="">选择钱包组...</option>
              {walletGroups.map(g => (
                <option key={g.id} value={g.id}>{g.name} ({g.wallets.length} 个)</option>
              ))}
            </select>
          </div>

          {selectedGroup && (
            <div style={{
              padding: 'var(--space-3)',
              background: 'var(--color-bg-tertiary)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              marginBottom: 'var(--space-4)',
            }}>
              📋 将归集 <strong>{selectedGroup.wallets.length}</strong> 个钱包 → <strong>{shortenAddress(toAddress || '...', 6)}</strong>
            </div>
          )}

          <button
            className="btn btn-primary btn-lg"
            onClick={handleCollect}
            disabled={collecting || !selectedGroupId || !toAddress}
          >
            {collecting ? (
              <><span className="spinner spinner-sm" /> 归集中...</>
            ) : (
              <>📥 开始归集{selectedGroup ? ` (${selectedGroup.wallets.length} 个钱包)` : ''}</>
            )}
          </button>
        </div>
      </div>

      {/* 归集结果 */}
      {results.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📊 归集结果</h3>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <span className="badge badge-success">
                ✅ {results.filter(r => r.status === 'success').length} 成功
              </span>
              <span className="badge badge-error">
                ❌ {results.filter(r => r.status === 'failed').length} 失败
              </span>
            </div>
          </div>
          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>来源地址</th>
                  <th>归集金额</th>
                  <th>状态</th>
                  <th>TX Hash</th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td className="mono">{shortenAddress(r.fromAddress, 8)}</td>
                    <td>{r.amount} {currentChain.nativeCurrency.symbol}</td>
                    <td>
                      <span className={`badge ${r.status === 'success' ? 'badge-success' : 'badge-error'}`}>
                        {r.status === 'success' ? '成功' : '失败'}
                      </span>
                    </td>
                    <td>
                      {r.txHash && (
                        <a href={`${currentChain.explorerUrl}${currentChain.explorerTxPath}${r.txHash}`}
                          target="_blank" rel="noopener noreferrer"
                          className="mono" style={{ fontSize: 'var(--text-xs)' }}
                        >
                          {shortenAddress(r.txHash, 8)}
                        </a>
                      )}
                    </td>
                    <td style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', maxWidth: '200px' }}>
                      {r.error}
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
