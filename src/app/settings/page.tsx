'use client';
/**
 * 设置页面
 * RPC 管理、Gas 默认值、数据导入导出
 */
import React, { useState, useEffect } from 'react';
import { useChain } from '@/contexts/ChainContext';
import { useToast } from '@/contexts/ToastContext';
import { CHAIN_CONFIGS } from '@/lib/chains/config';

export default function SettingsPage() {
  const { setCustomRpc } = useChain();
  const { showToast } = useToast();

  const [settings, setSettings] = useState({
    customRpcs: {} as Record<string, string>,
    defaultGasMultiplier: 1.1,
    theme: 'light',
  });
  const [saving, setSaving] = useState(false);
  const [rpcInputs, setRpcInputs] = useState<Record<string, string>>({});

  // 加载设置
  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setSettings(data.data);
          setRpcInputs(data.data.customRpcs || {});
        }
      });
  }, []);

  // 保存设置
  const handleSave = async () => {
    setSaving(true);
    try {
      const newSettings = {
        ...settings,
        customRpcs: rpcInputs,
      };
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.data);
        // 同步到 Context
        Object.entries(rpcInputs).forEach(([chainId, rpcUrl]) => {
          setCustomRpc(chainId, rpcUrl);
        });
        showToast('设置已保存', 'success');
      }
    } catch {
      showToast('保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  // 测试 RPC 连接
  const testRpc = async (chainId: string) => {
    try {
      const res = await fetch(`/api/gas?chainId=${chainId}`);
      const data = await res.json();
      if (data.success) {
        showToast(`${chainId} RPC 连接正常 ✅`, 'success');
      } else {
        showToast(`${chainId} RPC 连接失败`, 'error');
      }
    } catch {
      showToast(`${chainId} RPC 连接失败`, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">⚙️ 设置</h1>
          <p className="page-subtitle">RPC 管理、Gas 和系统设置</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '💾 保存设置'}
          </button>
        </div>
      </div>

      {/* 默认 Gas 设置 */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h3 className="card-title">⛽ Gas 设置</h3>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">默认 Gas 倍率</label>
            <input
              type="number"
              className="form-input"
              value={settings.defaultGasMultiplier}
              onChange={e => setSettings(prev => ({ ...prev, defaultGasMultiplier: parseFloat(e.target.value) || 1.1 }))}
              step="0.1"
              min="1"
              max="5"
              style={{ maxWidth: '200px' }}
            />
            <span className="form-hint">
              建议 1.1~1.5。实际 Gas 价格 = 链上实时 × 此倍率。值越大交易越快但费用越高。
            </span>
          </div>
        </div>
      </div>

      {/* RPC 管理 */}
      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h3 className="card-title">🔗 RPC 管理</h3>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
            自定义 RPC 地址（留空使用默认值）
          </span>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {CHAIN_CONFIGS.map(chain => (
              <div key={chain.id} style={{
                display: 'grid',
                gridTemplateColumns: '200px 1fr auto',
                gap: 'var(--space-3)',
                alignItems: 'center',
                padding: 'var(--space-3)',
                background: 'var(--color-bg-tertiary)',
                borderRadius: 'var(--radius-md)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <span>{chain.icon}</span>
                  <span style={{ fontWeight: 500, fontSize: 'var(--text-sm)' }}>{chain.name}</span>
                </div>
                <input
                  type="text"
                  className="form-input"
                  value={rpcInputs[chain.id] || ''}
                  onChange={e => setRpcInputs(prev => ({ ...prev, [chain.id]: e.target.value }))}
                  placeholder={chain.rpcUrl}
                  style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}
                />
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => testRpc(chain.id)}
                >
                  🔍 测试
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 数据管理 */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">💾 数据管理</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={async () => {
              try {
                const res = await fetch('/api/wallets');
                const data = await res.json();
                const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `wallets_backup_${new Date().toISOString().split('T')[0]}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showToast('钱包数据已导出', 'success');
              } catch {
                showToast('导出失败', 'error');
              }
            }}>
              📤 导出全部钱包数据
            </button>
            <button className="btn btn-secondary" onClick={() => {
              const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `settings_backup_${new Date().toISOString().split('T')[0]}.json`;
              a.click();
              URL.revokeObjectURL(url);
              showToast('设置已导出', 'success');
            }}>
              📤 导出设置
            </button>
          </div>

          <div style={{
            marginTop: 'var(--space-5)',
            padding: 'var(--space-4)',
            background: 'var(--color-error-bg)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(246, 70, 93, 0.2)',
          }}>
            <div style={{ fontWeight: 600, color: 'var(--color-error)', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)' }}>
              ⚠️ 安全提醒
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
              此工具仅限本地使用。私钥以明文方式存储在本地 data/ 目录下。
              请勿在公共网络或服务器上部署此应用。备份数据时请妥善保管导出文件。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
