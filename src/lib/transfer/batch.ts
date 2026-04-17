/**
 * 批量转账和归集逻辑
 * 使用 ethers.js v6 处理 EVM 链的转账
 */
import { ethers } from 'ethers';
import { WalletInfo, TransferResult } from '@/lib/chains/types';

/**
 * EVM 单笔转账
 */
export async function evmTransfer(
  fromWallet: WalletInfo,
  toAddress: string,
  amountEther: string,
  rpcUrl: string,
  gasMultiplier: number = 1.1
): Promise<TransferResult> {
  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(fromWallet.privateKey, provider);
    
    // 获取 gas 价格
    const feeData = await provider.getFeeData();
    
    // 构建交易
    const tx: ethers.TransactionRequest = {
      to: toAddress,
      value: ethers.parseEther(amountEther),
    };

    // 估算 gas limit
    const gasLimit = await provider.estimateGas({
      ...tx,
      from: wallet.address,
    });

    // 应用 gas 倍率
    tx.gasLimit = BigInt(Math.ceil(Number(gasLimit) * gasMultiplier));

    // 设置 gas 价格
    if (feeData.maxFeePerGas) {
      // EIP-1559
      tx.maxFeePerGas = BigInt(Math.ceil(Number(feeData.maxFeePerGas) * gasMultiplier));
      tx.maxPriorityFeePerGas = BigInt(Math.ceil(Number(feeData.maxPriorityFeePerGas || 0) * gasMultiplier));
    } else if (feeData.gasPrice) {
      // Legacy
      tx.gasPrice = BigInt(Math.ceil(Number(feeData.gasPrice) * gasMultiplier));
    }

    // 发送交易
    const txResponse = await wallet.sendTransaction(tx);
    
    // 等待确认
    const receipt = await txResponse.wait();

    return {
      fromAddress: fromWallet.address,
      toAddress,
      amount: amountEther,
      txHash: receipt?.hash || txResponse.hash,
      status: 'success',
      gasUsed: receipt?.gasUsed?.toString(),
    };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    return {
      fromAddress: fromWallet.address,
      toAddress,
      amount: amountEther,
      status: 'failed',
      error: errMsg,
    };
  }
}

/**
 * EVM 批量分发（从主账户转到多个子账户）
 * 通过回调函数报告进度
 */
export async function evmBatchDistribute(
  fromWallet: WalletInfo,
  targets: { address: string; amount: string }[],
  rpcUrl: string,
  gasMultiplier: number,
  onProgress?: (result: TransferResult, index: number, total: number) => void
): Promise<TransferResult[]> {
  const results: TransferResult[] = [];
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(fromWallet.privateKey, provider);

  // 获取初始 nonce
  let nonce = await provider.getTransactionCount(wallet.address, 'pending');

  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    try {
      const feeData = await provider.getFeeData();
      
      const tx: ethers.TransactionRequest = {
        to: target.address,
        value: ethers.parseEther(target.amount),
        nonce: nonce,
      };

      // 估算 gas
      const gasLimit = await provider.estimateGas({
        ...tx,
        from: wallet.address,
      });
      tx.gasLimit = BigInt(Math.ceil(Number(gasLimit) * gasMultiplier));

      // 设置 gas 价格
      if (feeData.maxFeePerGas) {
        tx.maxFeePerGas = BigInt(Math.ceil(Number(feeData.maxFeePerGas) * gasMultiplier));
        tx.maxPriorityFeePerGas = BigInt(Math.ceil(Number(feeData.maxPriorityFeePerGas || 0) * gasMultiplier));
      } else if (feeData.gasPrice) {
        tx.gasPrice = BigInt(Math.ceil(Number(feeData.gasPrice) * gasMultiplier));
      }

      const txResponse = await wallet.sendTransaction(tx);
      nonce++;

      const result: TransferResult = {
        fromAddress: fromWallet.address,
        toAddress: target.address,
        amount: target.amount,
        txHash: txResponse.hash,
        status: 'success',
      };
      results.push(result);
      onProgress?.(result, i, targets.length);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      const result: TransferResult = {
        fromAddress: fromWallet.address,
        toAddress: target.address,
        amount: target.amount,
        status: 'failed',
        error: errMsg,
      };
      results.push(result);
      onProgress?.(result, i, targets.length);
    }
  }

  return results;
}

/**
 * EVM 代币归集（多个子钱包余额归集到主账户）
 */
export async function evmCollect(
  wallets: WalletInfo[],
  toAddress: string,
  rpcUrl: string,
  gasMultiplier: number,
  onProgress?: (result: TransferResult, index: number, total: number) => void
): Promise<TransferResult[]> {
  const results: TransferResult[] = [];
  const provider = new ethers.JsonRpcProvider(rpcUrl);

  for (let i = 0; i < wallets.length; i++) {
    const w = wallets[i];
    try {
      const wallet = new ethers.Wallet(w.privateKey, provider);
      const balance = await provider.getBalance(wallet.address);
      
      if (balance === BigInt(0)) {
        const result: TransferResult = {
          fromAddress: w.address,
          toAddress,
          amount: '0',
          status: 'failed',
          error: '余额为 0，跳过',
        };
        results.push(result);
        onProgress?.(result, i, wallets.length);
        continue;
      }

      // 估算 gas 费用
      const feeData = await provider.getFeeData();
      const gasLimit = BigInt(21000);
      
      let gasCost: bigint;
      if (feeData.maxFeePerGas) {
        gasCost = gasLimit * BigInt(Math.ceil(Number(feeData.maxFeePerGas) * gasMultiplier));
      } else {
        gasCost = gasLimit * BigInt(Math.ceil(Number(feeData.gasPrice || 0) * gasMultiplier));
      }

      // 扣除 gas 后的可转金额
      const transferAmount = balance - gasCost;
      
      if (transferAmount <= BigInt(0)) {
        const result: TransferResult = {
          fromAddress: w.address,
          toAddress,
          amount: ethers.formatEther(balance),
          status: 'failed',
          error: '余额不足以支付 Gas 费用',
        };
        results.push(result);
        onProgress?.(result, i, wallets.length);
        continue;
      }

      // 构建交易
      const tx: ethers.TransactionRequest = {
        to: toAddress,
        value: transferAmount,
        gasLimit: BigInt(Math.ceil(Number(gasLimit) * gasMultiplier)),
      };

      if (feeData.maxFeePerGas) {
        tx.maxFeePerGas = BigInt(Math.ceil(Number(feeData.maxFeePerGas) * gasMultiplier));
        tx.maxPriorityFeePerGas = BigInt(Math.ceil(Number(feeData.maxPriorityFeePerGas || 0) * gasMultiplier));
      } else if (feeData.gasPrice) {
        tx.gasPrice = BigInt(Math.ceil(Number(feeData.gasPrice) * gasMultiplier));
      }

      const txResponse = await wallet.sendTransaction(tx);
      
      const result: TransferResult = {
        fromAddress: w.address,
        toAddress,
        amount: ethers.formatEther(transferAmount),
        txHash: txResponse.hash,
        status: 'success',
      };
      results.push(result);
      onProgress?.(result, i, wallets.length);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      const result: TransferResult = {
        fromAddress: w.address,
        toAddress,
        amount: '0',
        status: 'failed',
        error: errMsg,
      };
      results.push(result);
      onProgress?.(result, i, wallets.length);
    }
  }

  return results;
}

/**
 * 批量铭文 Mint（EVM 链）
 * 多钱包并行，单钱包内串行（管理 nonce）
 */
export async function evmBatchMint(
  wallets: WalletInfo[],
  mintCountPerWallet: number,
  txTemplate: { to: string; value: string; data: string },
  rpcUrl: string,
  gasMultiplier: number,
  onProgress?: (result: {
    walletAddress: string;
    index: number;
    txHash?: string;
    status: 'pending' | 'mining' | 'success' | 'failed';
    error?: string;
    timestamp: number;
  }) => void
): Promise<void> {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  
  // 并行处理多个钱包
  const tasks = wallets.map(async (w) => {
    const wallet = new ethers.Wallet(w.privateKey, provider);
    let nonce = await provider.getTransactionCount(wallet.address, 'pending');

    // 每个钱包串行 mint
    for (let i = 0; i < mintCountPerWallet; i++) {
      try {
        onProgress?.({
          walletAddress: w.address,
          index: i,
          status: 'pending',
          timestamp: Date.now(),
        });

        const feeData = await provider.getFeeData();

        const tx: ethers.TransactionRequest = {
          to: txTemplate.to || wallet.address,
          value: BigInt(txTemplate.value || '0x0'),
          data: txTemplate.data,
          nonce: nonce,
        };

        // 估算 gas
        try {
          const gasLimit = await provider.estimateGas({
            ...tx,
            from: wallet.address,
          });
          tx.gasLimit = BigInt(Math.ceil(Number(gasLimit) * gasMultiplier));
        } catch {
          // 如果估算失败，使用一个安全的默认值
          tx.gasLimit = BigInt(100000);
        }

        // 设置 gas 价格
        if (feeData.maxFeePerGas) {
          tx.maxFeePerGas = BigInt(Math.ceil(Number(feeData.maxFeePerGas) * gasMultiplier));
          tx.maxPriorityFeePerGas = BigInt(Math.ceil(Number(feeData.maxPriorityFeePerGas || 0) * gasMultiplier));
        } else if (feeData.gasPrice) {
          tx.gasPrice = BigInt(Math.ceil(Number(feeData.gasPrice) * gasMultiplier));
        }

        const txResponse = await wallet.sendTransaction(tx);
        nonce++;

        onProgress?.({
          walletAddress: w.address,
          index: i,
          txHash: txResponse.hash,
          status: 'mining',
          timestamp: Date.now(),
        });

        // 等待确认
        await txResponse.wait();

        onProgress?.({
          walletAddress: w.address,
          index: i,
          txHash: txResponse.hash,
          status: 'success',
          timestamp: Date.now(),
        });
      } catch (error: unknown) {
        const errMsg = error instanceof Error ? error.message : String(error);
        onProgress?.({
          walletAddress: w.address,
          index: i,
          status: 'failed',
          error: errMsg,
          timestamp: Date.now(),
        });
      }
    }
  });

  await Promise.all(tasks);
}
