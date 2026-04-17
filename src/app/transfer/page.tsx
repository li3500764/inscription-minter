'use client';
/**
 * 批量转账页面
 * 从主账户分发资金到多个子钱包
 */
import React, { useState, useEffect } from 'react';
import { useChain } from '@/contexts/ChainContext';
import { useToast } from '@/contexts/ToastContext';
import { WalletGroup, WalletInfo, TransferResult } from '@/lib/chains/types';
import { shortenAddress, formatGwei } from '@/lib/utils/format';

export default function TransferPage() {
  const { currentChain, gasPrice, maxFeePerGas } = useChain();
  const { showToast } = useToast();

  const [walletGroups, setWalletGroups] = useState<WalletGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [fromPrivateKey, setFromPrivateKey] = useState('');
  const [amountPerWallet, setAmountPerWallet] = useState('');
  const [gasMultiplier, setGasMultiplier] = useState('1.1');
  const [transferring, setTransferring] = useState(false);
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

  // 执行批量转账
  const handleTransfer = async () => {
    if (!fromPrivateKey.trim()) {
      showToast('请输入主账户私钥', 'warning');
      return;
    }
    if (!selectedGroup) {
      showToast('请选择目标钱包组', 'warning');
      return;
    }
    if (!amountPerWallet || parseFloat(amountPerWallet) <= 0) {
      showToast('请输入有效的转账金额', 'warning');
      return;
    }

    const multiplier = parseFloat(gasMultiplier) || 1.1;
    const totalAmount = parseFloat(amountPerWallet) * selectedGroup.wallets.length;

    if (!confirm(`确认向 ${selectedGroup.wallets.length} 个钱包各转 ${amountPerWallet} ${currentChain.nativeCurrency.symbol}？\n总计: ${totalAmount} ${currentChain.nativeCurrency.symbol}`)) {
      return;
    }

    setTransferring(true);
    setResults([]);

    try {
      // 构造主钱包信息
      const fromWallet: WalletInfo = {
        id: 'main',
        chain: currentChain.id,
        address: '', // API 会从私钥推导
        privateKey: fromPrivateKey.trim(),
        createdAt: new Date().toISOString(),
      };

      const targets = selectedGroup.wallets.map(w => ({
        address: w.address,
        amount: amountPerWallet,
      }));

      const res = await fetch('/api/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chainId: currentChain.id,
          fromWallet,
          targets,
          gasMultiplier: multiplier,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResults(data.data);
        const successCount = data.data.filter((r: TransferResult) => r.status === 'success').length;
        showToast(`转账完成: ${successCount}/${data.data.length} 成功`, successCount > 0 ? 'success' : 'error');
      } else {
        showToast(data.error || '转账失败', 'error');
      }
    } catch (error: unknown) {
      showToast('转账出错: ' + (error instanceof Error ? error.message : String(error)), 'error');
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">💸 批量转账</h1>
          <p className="page-subtitle">
            从主账户向子钱包分发 {currentChain.nativeCurrency.symbol}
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
            <label className="form-label" style={{ fontSize: 'var(--text-xs)' }}>
              Gas 倍率 (阈值调整)
            </label>
            <input
              type="text"
              className="form-input"
              value={gasMultiplier}
              onChange={e => setGasMultiplier(e.target.value)}
              placeholder="1.1"
              style={{ maxWidth: '120px' }}
            />
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
            实际 Gas = 链上价格 × {gasMultiplier || '1.1'}
          </div>
        </div>
      </div>

      {/* 转账表单 */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h3 className="card-title">💳 转账设置</h3>
        </div>
        <div className="card-body">
          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label className="form-label">主账户私钥（资金来源）</label>
            <input
              type="text"
              className="form-input mono"
              value={fromPrivateKey}
              onChange={e => setFromPrivateKey(e.target.value)}
              placeholder="0x..."
            />
            <span className="form-hint">⚠️ 确保此账户有足够的 {currentChain.nativeCurrency.symbol} 余额</span>
          </div>

          <div className="form-row" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label">目标钱包组</label>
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
            <div className="form-group">
              <label className="form-label">每个钱包转账金额 ({currentChain.nativeCurrency.symbol})</label>
              <input
                type="text"
                className="form-input"
                value={amountPerWallet}
                onChange={e => setAmountPerWallet(e.target.value)}
                placeholder="0.01"
              />
              {selectedGroup && amountPerWallet && (
                <span className="form-hint">
                  总计: {(parseFloat(amountPerWallet) * selectedGroup.wallets.length).toFixed(6)} {currentChain.nativeCurrency.symbol}
                </span>
              )}
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg"
            onClick={handleTransfer}
            disabled={transferring || !selectedGroupId || !fromPrivateKey || !amountPerWallet}
          >
            {transferring ? (
              <><span className="spinner spinner-sm" /> 转账中...</>
            ) : (
              <>💸 开始批量转账{selectedGroup ? ` (${selectedGroup.wallets.length} 个钱包)` : ''}</>
            )}
          </button>
        </div>
      </div>

      {/* 转账结果 */}
      {results.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📊 转账结果</h3>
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
                  <th>目标地址</th>
                  <th>金额</th>
                  <th>状态</th>
                  <th>TX Hash</th>
                  <th>错误</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td className="mono">{shortenAddress(r.toAddress, 8)}</td>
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
                    <td style={{ fontSize: 'var(--text-xs)', color: 'var(--color-error)', maxWidth: '200px' }}>
                      {r.error && <span title={r.error}>{r.error.substring(0, 50)}</span>}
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
