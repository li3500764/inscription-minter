/**
 * 批量转账 API
 */
import { NextRequest, NextResponse } from 'next/server';
import { evmBatchDistribute } from '@/lib/transfer/batch';
import { getChainById } from '@/lib/chains/config';
import { getSettings } from '@/lib/storage/local';
import { WalletInfo, TransferResult } from '@/lib/chains/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { chainId, fromWallet, targets, gasMultiplier } = body as {
      chainId: string;
      fromWallet: WalletInfo;
      targets: { address: string; amount: string }[];
      gasMultiplier: number;
    };

    // 参数校验
    if (!chainId || !fromWallet || !targets || targets.length === 0) {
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

      await evmBatchDistribute(
        fromWallet,
        targets,
        rpcUrl,
        multiplier,
        (result) => {
          results.push(result);
        }
      );

      return NextResponse.json({ success: true, data: results });
    } else {
      return NextResponse.json(
        { success: false, error: 'BTC 批量转账暂不支持' },
        { status: 400 }
      );
    }
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
