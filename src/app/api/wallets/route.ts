/**
 * 钱包管理 API
 * 处理钱包的生成、查询、删除等操作
 */
import { NextRequest, NextResponse } from 'next/server';
import { getWalletGroups, addWalletGroup, deleteWalletGroup, saveWalletGroups } from '@/lib/storage/local';
import { generateRandomEvmWallets, generateHdEvmWallets, importEvmWallets } from '@/lib/wallet/evm';
import { generateBtcWallets } from '@/lib/wallet/btc';
import { getChainById } from '@/lib/chains/config';
import { WalletGroup } from '@/lib/chains/types';

// 获取所有钱包组
export async function GET() {
  try {
    const groups = getWalletGroups();
    return NextResponse.json({ success: true, data: groups });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}

// 创建钱包组（批量生成 / 导入）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, chainId, count, mode, name, privateKeys, mnemonic } = body;

    const chain = getChainById(chainId);
    if (!chain) {
      return NextResponse.json({ success: false, error: `不支持的链: ${chainId}` }, { status: 400 });
    }

    let group: WalletGroup;
    const groupId = `group-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const groupName = name || `${chain.name} 钱包组 ${new Date().toLocaleString('zh-CN')}`;

    if (action === 'generate') {
      // 批量生成钱包
      if (!count || count < 1 || count > 500) {
        return NextResponse.json({ success: false, error: '生成数量需在 1-500 之间' }, { status: 400 });
      }

      if (chain.type === 'evm') {
        if (mode === 'hd') {
          // HD 模式
          const result = generateHdEvmWallets(count, chainId, mnemonic);
          group = {
            id: groupId,
            name: groupName,
            chain: chainId,
            wallets: result.wallets,
            createdAt: new Date().toISOString(),
            mnemonic: result.mnemonic,
          };
        } else {
          // 随机模式
          const wallets = generateRandomEvmWallets(count, chainId);
          group = {
            id: groupId,
            name: groupName,
            chain: chainId,
            wallets,
            createdAt: new Date().toISOString(),
          };
        }
      } else if (chain.type === 'btc') {
        // BTC 钱包生成
        const result = generateBtcWallets(count, mnemonic, chain.network);
        group = {
          id: groupId,
          name: groupName,
          chain: chainId,
          wallets: result.wallets,
          createdAt: new Date().toISOString(),
          mnemonic: result.mnemonic,
        };
      } else {
        return NextResponse.json({ success: false, error: `不支持的链类型: ${chain.type}` }, { status: 400 });
      }
    } else if (action === 'import') {
      // 从私钥导入
      if (!privateKeys || !Array.isArray(privateKeys) || privateKeys.length === 0) {
        return NextResponse.json({ success: false, error: '请提供私钥列表' }, { status: 400 });
      }

      if (chain.type === 'evm') {
        const wallets = importEvmWallets(privateKeys, chainId);
        group = {
          id: groupId,
          name: groupName,
          chain: chainId,
          wallets,
          createdAt: new Date().toISOString(),
        };
      } else {
        return NextResponse.json({ success: false, error: 'BTC 钱包导入暂不支持' }, { status: 400 });
      }
    } else {
      return NextResponse.json({ success: false, error: `未知操作: ${action}` }, { status: 400 });
    }

    addWalletGroup(group);
    return NextResponse.json({ success: true, data: group });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}

// 删除钱包组
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get('id');

    if (!groupId) {
      return NextResponse.json({ success: false, error: '请提供钱包组 ID' }, { status: 400 });
    }

    const groups = deleteWalletGroup(groupId);
    return NextResponse.json({ success: true, data: groups });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}

// 更新钱包组（重命名等）
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { groupId, name } = body;

    const groups = getWalletGroups();
    const group = groups.find(g => g.id === groupId);
    if (!group) {
      return NextResponse.json({ success: false, error: '钱包组不存在' }, { status: 404 });
    }

    if (name) group.name = name;
    saveWalletGroups(groups);

    return NextResponse.json({ success: true, data: group });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
