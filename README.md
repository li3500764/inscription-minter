<div align="center">
  <img src="https://upload.wikimedia.org/wikipedia/commons/4/46/Bitcoin.svg" alt="Logo" width="80" height="80">
  <h1 align="center">Inscription Minter</h1>

  <p align="center">
    <strong>多链 Web3 铭文批量铸造与资金管理本地工具</strong>
  </p>

  <p align="center">
    <a href="#功能特性">功能特性</a> •
    <a href="#快速开始">快速开始</a> •
    <a href="#使用指南">使用指南</a> •
    <a href="#策略扩展">策略扩展</a> •
    <a href="#安全说明">安全说明</a>
  </p>
</div>

---

## 📖 简介

**Inscription Minter** 是一个专为 Web3 "链上科学家" 设计的开源**本地运行**工具。它集成了 EVM 全家桶与 Bitcoin 的批量钱包管理、批量转账、代币自动归集以及一键铭文铸造功能。

基于 Next.js 16 构建，拥有极致顺滑的类交易所（亮色/金色点缀）UI 体验。**核心逻辑全部在本地运行，数据存储在本地存储中，保障您的私钥和资金安全。**

> ⚠️ **强烈警告**：本项目设计为纯本地运行 (`localhost`)。私钥未加密明文保存在本地 `data/` 目录。**绝对不要**将本项目部署到公网服务器或 Vercel 等云平台！

---

## ✨ 功能特性

- 👛 **跨链钱包管理**: 一键批量生成 EVM (基于 BIP-39) 或 BTC (Taproot P2TR) 钱包，支持私钥导入，支持实时余额查询与 CSV 导出。
- 💸 **智能资金分发 (批量转账)**: 自动计算并管理 Nonce，支持多钱包并发的资金下发，内置防卡链动态 Gas 设置。
-  📥 **一键资金归集**: 扫尾必备。一键将下属几十上百个子钱包中的粉尘余额、代币，扣除 Gas 后安全回拢至主账户。
- ⛏️ **通用铭文铸造引擎**: 内置 EVM 通用 Calldata 打铭文策略（支持 Text/Hex 模式），通过策略模式轻松扩展支持各种新协议（如 BSC-20, ASC-20, ETHS 等）。采用单钱包串行、多钱包并行的铸造多线程策略。
- ⛽ **实时 Gas 监控与防拥堵**: 自动抓取链上实时 Gas 价格，支持预设全局 Gas 倍率阈值（如 `1.1x` 或 `1.5x`），有效防范链上拥堵导致交易 Pending。
- ⚙️ **完全的本地控制**: 可自定义替换任何链的私有 RPC 节点，支持全量数据的一键导出与备份。

### 🌐 默认支持的区块链

| EVM 链 | Bitcoin |
|:---|:---|
| Ethereum, BSC, Polygon, Arbitrum One, Optimism | Bitcoin Mainnet (Taproot) |
| Base, Avalanche C-Chain, zkSync Era, Linea, Scroll | Bitcoin Testnet (Configurable) |

*(可轻松在代码中扩展更多 EVM 兼容链)*

---

## 🚀 快速开始

本项目依赖 Node.js (推荐 v18+)。

```bash
# 1. 克隆仓库
git clone https://github.com/li3500764/inscription-minter.git
cd inscription-minter

# 2. 安装依赖
npm install

# 3. 运行开发服务器 (推荐用于本地使用)
npm run dev
```

启动后，在浏览器访问 [http://localhost:3000](http://localhost:3000) 即可开始使用。

---

## 🛠️ 使用指南

### 1. 准备钱包
进入 **👛 钱包管理** 页面。选择需要交互的链（例如 BSC），选择生成数量并点击“批量生成”，或者直接粘贴您的私钥列表进行导入。

### 2. 资金下发
进入 **💸 批量转账** 页面。输入您的资金主账户私钥，选择目标“钱包组”，并设定每个子钱包下发多少 Gas 费（如 0.01 BNB）。确认预估总费用后点击开始转账，系统会自动将资金批量分发。

### 3. 铭文铸造
进入 **⛏️ 铭文铸造** 页面。
- **选择策略**: 选择预设的铭文策略（例如“通用 EVM Calldata 铭文”）
- **填写数据**: 填写打铭文的文本或 Hex Calldata (`data:application/json,{"p":"bsc-20","op":"mint","tick":"bnbs","amt":"1000"}`)
- **选择钱包**: 勾选刚刚充值过 Gas 费的钱包组。
- **设置参数**: 输入每钱包铸造次数、Gas 倍率阈值。
- **一键铸造**: 确认预估总费用后，点击铸造，进度条会实时更新交易 Hash。

### 4. 资金归集
完成铸造后，进入 **📥 代币归集** 页面。输入您的主账户收款地址，选择参与打铭文的钱包组，系统会自动计算各钱包剩余余额，扣除转账 Gas 费后，把剩余余额全部转回您的主账户中。

---

## 🧩 策略扩展 (开发者)

本系统采用 `Strategy Pattern` (策略模式)。如果您碰到新的代币类型或新的 Mint 逻辑（如合约 Mint、带 Value 的 Mint），无需修改核心逻辑，只需 3 步即可扩展：

1. 在 `src/lib/protocols/` 目录下新建您的策略类文件 (例如 `my-custom-mint.ts`)。
2. 继承 `BaseProtocol` 协议基类，配置前端所需的表单字段 `fields`，并重写 `buildTransaction()` 生成您的专属 TX 模板。
3. 在 `src/lib/protocols/registry.ts` 中注册您的新策略。

```typescript
// 注册示例 (registry.ts)
import { MyCustomMintProtocol } from './my-custom-mint';
registerProtocol(new MyCustomMintProtocol());
```
刷新前端页面，您的新策略及其动态表单就会神奇地出现在“选择铭文类型”的下拉框里！

---

## 🔒 隐私与安全说明 (必读)

1. **零后端**: 所有的密钥推导 (HD Wallet)、交易签名 (Tx Signing)、私钥保存，全部在您的浏览器和本地 Node.js 服务器内存与磁盘上完成，**没有任何数据会上传到外部服务器**。
2. **免责声明**: 无论是在本地还是服务器使用该工具引起的任何密钥泄露或资金损失，本开源项目及开发者概不负责。建议专门生成临时的小额账户供“打狗”使用，切勿导入存有巨额资产的主力钱包私钥。
3. **数据存放路径**: 所有钱包数据默认以明文形式保存在项目根目录的 `/data/wallets.json` 文件中。`.gitignore` 已默认忽略并拦截 `/data` 目录的 Git 提交。

---

## 📜 开源协议

本项目基于 [MIT License](./LICENSE) 开源。欢迎 Star ⭐️ 和 Fork 参与贡献！
