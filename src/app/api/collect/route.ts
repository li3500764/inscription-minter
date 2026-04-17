/**
 * 代币归集 API
 */
import { NextRequest, NextResponse } from 'next/server';
import { evmCollect } from '@/lib/transfer/batch';
import { getChainById } from '@/lib/chains/config';
import { getSettings } from '@/lib/storage/local';
import { WalletInfo, TransferResult } from '@/lib/chains/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { chainId, wallets, toAddress, gasMultiplier } = body as {
      chainId: string;
      wallets: WalletInfo[];
      toAddress: string;
      gasMultiplier: number;
    };

    if (!chainId || !wallets || wallets.length === 0 || !toAddress) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数' },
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

    const settings = getSettings();
    const rpcUrl = settings.customRpcs[chainId] || chain.rpcUrl;
    const multiplier = gasMultiplier || settings.defaultGasMultiplier || 1.1;

    if (chain.type === 'evm') {
      const results: TransferResult[] = [];

      await evmCollect(
        wallets,
        toAddress,
        rpcUrl,
        multiplier,
        (result) => {
          results.push(result);
        }
      );

      return NextResponse.json({ success: true, data: results });
    } else {
      return NextResponse.json(
        { success: false, error: 'BTC 归集暂不支持' },
        { status: 400 }
      );
    }
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
