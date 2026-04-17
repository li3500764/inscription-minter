/**
 * 钱包余额查询 API
 */
import { NextRequest, NextResponse } from 'next/server';
import { getEvmBalances } from '@/lib/wallet/evm';
import { getChainById } from '@/lib/chains/config';
import { getSettings } from '@/lib/storage/local';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { chainId, addresses } = body;

    if (!chainId || !addresses || !Array.isArray(addresses)) {
      return NextResponse.json(
        { success: false, error: '请提供链 ID 和地址列表' },
        { status: 400 }
      );
    }

    const chain = getChainById(chainId);
    if (!chain) {
      return NextResponse.json(
        { success: false, error: `不支持的链: ${chainId}` },
        { status: 400 }
      );
    }

    // 获取自定义 RPC
    const settings = getSettings();
    const rpcUrl = settings.customRpcs[chainId] || chain.rpcUrl;

    if (chain.type === 'evm') {
      const balances = await getEvmBalances(addresses, rpcUrl);
      return NextResponse.json({ success: true, data: balances });
    } else {
      // BTC 余额查询 - 通过 mempool API
      const balances: Record<string, string> = {};
      for (const addr of addresses) {
        try {
          const res = await fetch(`${rpcUrl}/address/${addr}`);
          const data = await res.json();
          const satoshi = (data.chain_stats?.funded_txo_sum || 0) - (data.chain_stats?.spent_txo_sum || 0);
          balances[addr] = (satoshi / 1e8).toString();
        } catch {
          balances[addr] = '0';
        }
      }
      return NextResponse.json({ success: true, data: balances });
    }
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
