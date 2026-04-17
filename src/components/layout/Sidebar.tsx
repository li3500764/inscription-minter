'use client';
/**
 * 侧边栏组件
 */
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// 导航菜单配置
const NAV_ITEMS = [
  { section: '概览', items: [
    { path: '/', icon: '📊', label: '仪表盘' },
  ]},
  { section: '钱包管理', items: [
    { path: '/wallets', icon: '👛', label: '钱包管理' },
  ]},
  { section: '资金操作', items: [
    { path: '/transfer', icon: '💸', label: '批量转账' },
    { path: '/collect', icon: '📥', label: '代币归集' },
  ]},
  { section: '铭文工具', items: [
    { path: '/mint', icon: '⛏️', label: '铭文铸造' },
  ]},
  { section: '系统', items: [
    { path: '/settings', icon: '⚙️', label: '设置' },
  ]},
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="app-sidebar">
      {/* Logo 区域 */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">⛏</div>
        <div>
          <div className="sidebar-logo-text">Inscription</div>
          <span className="sidebar-logo-badge">Minter</span>
        </div>
      </div>

      {/* 导航区域 */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((section) => (
          <React.Fragment key={section.section}>
            <div className="sidebar-section-title">{section.section}</div>
            {section.items.map((item) => (
              <Link
                key={item.path}
                href={item.path}
                className={`sidebar-nav-item ${pathname === item.path ? 'active' : ''}`}
              >
                <span className="sidebar-nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </React.Fragment>
        ))}
      </nav>

      {/* 底部信息 */}
      <div className="sidebar-footer">
        <div style={{ fontSize: 'var(--text-xs)', color: 'rgba(255,255,255,0.35)' }}>
          v1.0.0 · 本地部署
        </div>
      </div>
    </aside>
  );
}
