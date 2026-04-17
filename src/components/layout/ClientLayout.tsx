'use client';
/**
 * 客户端布局包装器
 * 包含所有 Context Provider 和布局组件
 */
import React from 'react';
import { ChainProvider } from '@/contexts/ChainContext';
import { ToastProvider } from '@/contexts/ToastContext';
import Sidebar from './Sidebar';
import Header from './Header';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChainProvider>
      <ToastProvider>
        <div className="app-layout">
          <Sidebar />
          <main className="app-main">
            <Header />
            <div className="app-content">
              {children}
            </div>
          </main>
        </div>
      </ToastProvider>
    </ChainProvider>
  );
}
