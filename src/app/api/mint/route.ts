/**
 * 铭文批量 Mint API
 */
import { NextRequest, NextResponse } from 'next/server';
import { evmBatchMint } from '@/lib/transfer/batch';
import { getProtocolById } from '@/lib/protocols/registry';
import { getChainById } from '@/lib/chains/config';
import { getSettings } from '@/lib/storage/local';
import { WalletInfo } from '@/lib/chains/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      chainId,
      protocolId,
      wallets,
      mintCount,
      gasMultiplier,
      customData,
    } = body as {
      chainId: string;
      protocolId: string;
      wallets: WalletInfo[];
      mintCount: number;
      gasMultiplier: number;
      customData: Record<string, string>;
    };

    // 参数校验
    if (!chainId || !protocolId || !wallets || wallets.length === 0 || !mintCount) {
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

    const protocol = getProtocolById(protocolId);
    if (!protocol) {
      return NextResponse.json(
        { success: false, error: `不支持的策略: ${protocolId}` },
        { status: 400 }
      );
    }

    // 验证参数
    const validation = protocol.validateParams(customData);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.errors.join('; ') },
        { status: 400 }
      );
    }

    const settings = getSettings();
    const rpcUrl = settings.customRpcs[chainId] || chain.rpcUrl;
    const multiplier = gasMultiplier || settings.defaultGasMultiplier || 1.1;

    // 构建交易模板
    const txTemplate = await protocol.buildTransaction({
      wallet: wallets[0],
      chain,
      rpcUrl,
      mintCount,
      customData,
      gasMultiplier: multiplier,
    });

    // 收集所有结果
    const results: Array<{
      walletAddress: string;
      index: number;
      txHash?: string;
      status: string;
      error?: string;
      timestamp: number;
    }> = [];

    // 执行批量 mint
    await evmBatchMint(
      wallets,
      mintCount,
      txTemplate,
      rpcUrl,
      multiplier,
      (result) => {
        results.push(result);
      }
    );

    // 统计结果
    const successCount = results.filter(r => r.status === 'success').length;
    const failedCount = results.filter(r => r.status === 'failed').length;

    return NextResponse.json({
      success: true,
      data: {
        results,
        summary: {
          total: wallets.length * mintCount,
          success: successCount,
          failed: failedCount,
        },
      },
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
