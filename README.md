# ⛏️ Inscription Minter - 铭文打手通用模板

多链铭文铸造工具，支持 **EVM 全家桶 + BTC**，一站式批量钱包管理、转账、归集、一键打铭文。

> ⚠️ **仅限本地使用**，私钥明文存储，请勿部署到公网。

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 生产构建
npm run build && npm run start
```

打开 [http://localhost:3000](http://localhost:3000) 即可使用。

## 📋 功能概览

| 功能 | 说明 |
|------|------|
| 👛 **钱包管理** | 批量生成 EVM/BTC 钱包、私钥导入、余额查询、CSV 导出 |
| 💸 **批量转账** | 主账户向子钱包批量分发原生代币 |
| 📥 **代币归集** | 子钱包余额自动归集到主账户 |
| ⛏️ **铭文铸造** | 下拉选策略 → 动态表单 → 一键批量 Mint |
| ⚙️ **设置** | 自定义 RPC、Gas 倍率、数据备份 |

## 🔗 支持的链

**EVM**: Ethereum, BSC, Polygon, Arbitrum, Optimism, Base, Avalanche, zkSync Era, Linea, Scroll

**BTC**: Bitcoin (Taproot P2TR)

## ⛏️ 铭文策略扩展

内置**通用 EVM Calldata 铭文**策略，支持绝大多数 EVM 铭文协议（ETHS, IERC-20, BSC-20 等）。

添加新策略只需 3 步：

1. 在 `src/lib/protocols/` 创建新策略文件
2. 继承 `BaseProtocol`，实现 `buildTransaction`、`estimateGas`、`validateParams`
3. 在 `src/lib/protocols/registry.ts` 注册

前端下拉框会自动识别新策略。

## ⛽ Gas 机制

- 实时从链上获取 Gas 价格（15s 刷新）
- Gas 阈值倍率由用户手动填写（如 1.2 = 实际 Gas × 1.2）
- 支持 EIP-1559 和 Legacy 两种 Gas 模式

## 🛠️ 技术栈

- **前端**: React 18 + TypeScript
- **框架**: Next.js 16 (App Router)
- **样式**: Vanilla CSS + CSS Variables
- **EVM**: ethers.js v6
- **BTC**: bitcoinjs-lib v7 + bip32 + bip39
- **存储**: 本地 JSON 文件 (`data/` 目录)
