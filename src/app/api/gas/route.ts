/**
 * 实时 Gas 价格查询 API
 */
import { NextRequest, NextResponse } from 'next/server';
import { getEvmGasPrice } from '@/lib/wallet/evm';
import { getChainById } from '@/lib/chains/config';
import { getSettings } from '@/lib/storage/local';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chainId = searchParams.get('chainId');

    if (!chainId) {
      return NextResponse.json(
        { success: false, error: '请提供链 ID' },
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

    if (chain.type === 'evm') {
      const gasInfo = await getEvmGasPrice(rpcUrl);
      return NextResponse.json({
        success: true,
        data: {
          ...gasInfo,
          chain: chainId,
          timestamp: Date.now(),
        },
      });
    } else {
      // BTC 费率通过 mempool API
      try {
        const res = await fetch(`${rpcUrl}/v1/fees/recommended`);
        const data = await res.json();
        return NextResponse.json({
          success: true,
          data: {
            fastestFee: data.fastestFee,
            halfHourFee: data.halfHourFee,
            hourFee: data.hourFee,
            minimumFee: data.minimumFee,
            chain: chainId,
            timestamp: Date.now(),
          },
        });
      } catch {
        return NextResponse.json({
          success: true,
          data: {
            fastestFee: 0,
            halfHourFee: 0,
            hourFee: 0,
            chain: chainId,
            timestamp: Date.now(),
          },
        });
      }
    }
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
