# 🔮 量子纠缠隐形传态模拟器

> Quantum Entanglement Teleportation Simulator - 一个基于简化量子线路模型的全栈量子隐形传态模拟应用

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📋 目录

- [✨ 功能特性](#-功能特性)
- [🏗️ 系统架构](#️-系统架构)
- [🚀 快速开始](#-快速开始)
- [🐳 Docker部署](#-docker部署)
- [🧮 量子信息基础](#-量子信息基础)
- [📊 API接口](#-api接口)
- [🎛️ 模块说明](#️-模块说明)
- [🔬 噪声模型](#-噪声模型)
- [📈 可视化功能](#-可视化功能)
- [📝 开发指南](#-开发指南)

---

## ✨ 功能特性

| 功能 | 描述 |
|------|------|
| ⚛️ **量子态制备** | 可视化调整α、β参数，实时显示量子态 |
| 🔗 **纠缠对生成** | 支持可配置纠缠度的贝尔对生成 |
| 📡 **隐形传态模拟** | 完整的量子隐形传态协议模拟 |
| 🔍 **贝尔态测量** | 四结果贝尔基测量模拟 |
| ⚡ **幺正变换** | 根据经典比特自动应用Pauli校正 |
| 🌐 **布洛赫球可视化** | 3D投影显示量子态在布洛赫球上的位置 |
| 📊 **保真度分析** | 实时计算和显示传态保真度 |
| 📈 **时间序列记录** | 记录传态过程中保真度的变化 |
| 🧪 **多噪声模型** | 振幅阻尼、相位阻尼、消极化等多种噪声信道 |
| 💾 **数据持久化** | SQLite存储所有传态记录和密度矩阵 |
| 🐳 **容器化部署** | 支持Docker Compose一键部署 |

---

## 🏗️ 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                        前端 (浏览器)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │  Canvas动画  │  │ 布洛赫球可视化 │  │ 控制面板 & 图表   │   │
│  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘   │
│         │                  │                    │             │
│         └──────────────────┼────────────────────┘             │
│                            │                                  │
│                     ┌──────▼──────┐                           │
│                     │   HTTP API   │                           │
│                     └──────┬──────┘                           │
└────────────────────────────┼──────────────────────────────────┘
                             │
┌────────────────────────────┼──────────────────────────────────┐
│                        后端 (Node.js)                          │
│                     ┌──────▼──────┐                           │
│                     │ Express 服务 │                           │
│                     └──────┬──────┘                           │
│                            │                                  │
│              ┌─────────────┼─────────────┐                    │
│              ▼             ▼             ▼                    │
│       ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│       │ 量子计算  │  │ 噪声信道  │  │ 数据库   │               │
│       │  模块    │  │  模块    │  │  操作    │               │
│       └──────┬───┘  └──────┬───┘  └──────┬───┘               │
│              │             │             │                    │
│              └─────────────┼─────────────┘                    │
│                            ▼                                  │
│                     ┌──────────────┐                          │
│                     │   SQLite     │                          │
│                     │   数据库      │                          │
│                     └──────────────┘                          │
└───────────────────────────────────────────────────────────────┘
```

---

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- SQLite 3 (Node.js内置)

### 本地安装

```bash
# 克隆项目
git clone <repository-url>
cd Y_106

# 安装依赖
npm install

# 启动服务
npm start
```

应用将在 **http://localhost:8080** 启动。

### 开发模式

```bash
npm run dev
```

---

## 🐳 Docker部署

### 使用Docker Compose (推荐)

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 重启服务
docker-compose restart
```

### 使用Dockerfile

```bash
# 构建镜像
docker build -t quantum-teleportation .

# 运行容器
docker run -p 8080:8080 \
  -v $(pwd)/data:/app/data \
  --name quantum-sim \
  quantum-teleportation
```

### 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `8080` | 服务监听端口 |
| `NODE_ENV` | `production` | 运行环境 |
| `DB_PATH` | `/app/data/quantum.db` | 数据库文件路径 |

---

## 🧮 量子信息基础

### 量子比特 (Qubit)

量子比特是量子计算的基本信息单元，与经典比特不同，它可以同时处于|0⟩和|1⟩的叠加态：

```
|ψ⟩ = α|0⟩ + β|1⟩
```

其中：
- α, β 是复数，称为概率振幅
- |α|² + |β|² = 1 (归一化条件)
- |α|² 是测量得到|0⟩的概率
- |β|² 是测量得到|1⟩的概率

### 布洛赫球表示

单量子比特状态可以用布洛赫球上的一个点来表示：

```
|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)sin(θ/2)|1⟩
```

其中：
- θ ∈ [0, π] 是极角（与Z轴的夹角）
- φ ∈ [0, 2π) 是方位角（在XY平面上的角度）

布洛赫球坐标与X、Y、Z轴的关系：
```
x = sin(θ)cos(φ)
y = sin(θ)sin(φ)
z = cos(θ)
```

### 量子纠缠

当两个量子比特的状态不能独立描述时，它们处于纠缠态：

```
|Φ⁺⟩ = (|00⟩ + |11⟩) / √2  (贝尔态)
```

重要特性：
- 对一个粒子的测量会瞬间确定另一个粒子的状态
- 这种关联是超距的，但不能用于超光速通信
- 纠缠是量子隐形传态的核心资源

### 量子隐形传态协议

量子隐形传态使用一对预先共享的纠缠对（EPR对），将一个未知量子态从发送者（Alice）传输到接收者（Bob）：

**步骤：**
1. **纠缠对分发**：Alice和Bob共享一对纠缠量子比特
2. **贝尔态测量**：Alice对她的两个量子比特进行贝尔基测量
3. **经典通信**：Alice将2比特测量结果通过经典信道发送给Bob
4. **幺正变换**：Bob根据收到的经典信息对他的量子比特执行相应的Pauli门操作
5. **状态恢复**：Bob的量子比特现在与原始态相同（保真度取决于噪声和纠缠度）

```
  Alice 端                          Bob 端
┌───────────┐                  ┌───────────┐
│  未知态   │──────────┐       │  纠缠比特  │
│  |ψ⟩      │          │       │           │
└─────┬─────┘          ▼       └─────┬─────┘
      │         ┌───────────┐         │
      │         │  贝尔测量  │         │
      │         └─────┬─────┘         │
      │               │               │
      │               ▼               │
      │         经典比特 (2位)         │
      │            (00,01,10,11)      │
      └────────────────────────────────┘
                    │
                    ▼
            ┌──────────────┐
            │  幺正校正    │
            │  I,X,Z,Y     │
            └──────┬───────┘
                   ▼
              恢复的量子态
```

### 保真度

保真度衡量两个量子态之间的接近程度：

```
F(|ψ⟩, |φ⟩) = |⟨ψ|φ⟩|²
```

- F = 1 表示完全相同
- F = 1/3 是随机猜测的平均保真度
- F > 0.5 表示传态成功

### 密度矩阵

密度矩阵是描述量子态的另一种数学形式，特别适用于混态：

```
ρ = |ψ⟩⟨ψ| = [ |α|²   αβ* ]
              [ α*β   |β|² ]
```

重要性质：
1. Tr(ρ) = 1 （迹为1）
2. ρ† = ρ （厄米共轭等于自身）
3. 所有本征值非负

---

## 📊 API接口

### 量子传态

```http
POST /api/teleport
Content-Type: application/json

{
  "alpha": 0.8,
  "betaReal": 0.6,
  "betaImag": 0,
  "entanglementDegree": 1.0,
  "noiseParams": {
    "amplitudeDamping": 0.1,
    "phaseDamping": 0.05,
    "depolarizing": 0.02
  },
  "channelNoise": {
    "amplitudeDamping": 0.05
  }
}
```

**响应：**
```json
{
  "initialState": {...},
  "initialDensityMatrix": {...},
  "finalState": {...},
  "finalDensityMatrix": {...},
  "fidelity": 0.89,
  "entanglementDegree": 1.0,
  "teleportationSuccessful": true,
  "circuitSteps": [...],
  "timeSeries": [...],
  "recordId": 42
}
```

### 历史记录

```http
GET /api/history?limit=50
GET /api/density-analysis
GET /api/fidelity-time-series/:recordId
GET /api/fidelity-statistics
```

### 其他接口

```http
POST /api/measure          # 测量量子比特
GET  /api/bell-pair        # 生成贝尔对
POST /api/calculate-entanglement  # 计算纠缠度
POST /api/state            # 保存量子态
GET  /api/states           # 获取所有保存的态
```

---

## 🎛️ 模块说明

### server/quantum_gates.js - 量子门模块

| 类 | 功能 |
|----|------|
| `Complex` | 复数运算（加、乘、共轭、模） |
| `SingleQubitState` | 单量子态表示与操作 |
| `TwoQubitState` | 双量子态与纠缠度量 |
| `HadamardGate` | 哈德玛门 |
| `PauliXGate` | 泡利-X门（NOT门） |
| `PauliYGate` | 泡利-Y门 |
| `PauliZGate` | 泡利-Z门 |
| `EntanglementPreparer` | 纠缠对制备 |
| `BellStateMeasurement` | 贝尔态测量 |
| `UnitaryCorrector` | 幺正校正 |

### server/quantum.js - 量子传态主模块

兼容层，提供高级API：
- `QuantumState` - 量子状态类
- `simulateTeleportation()` - 完整传态模拟
- 各种量子门和噪声信道的便捷函数

### server/database.js - 数据库操作

- `saveTeleportRecord()` - 保存传态记录
- `saveFidelityTimeSeries()` - 保存保真度时间序列
- `getFidelityStatistics()` - 获取24小时统计数据

---

## 🔬 噪声模型

### 振幅阻尼 (Amplitude Damping)

描述能量耗散过程，模拟激发态原子衰变到基态：
- 参数：γ ∈ [0, 1] - 阻尼强度
- 效应：|1⟩ → |0⟩ 的概率 γ

### 相位阻尼 (Phase Damping)

描述去相位过程，不丢失能量但破坏量子相干：
- 参数：λ ∈ [0, 1] - 去相位强度
- 效应：破坏|0⟩和|1⟩之间的相对相位

### 消极化 (Depolarizing)

将量子态以概率p替换为完全混态：
- 参数：p ∈ [0, 1] - 错误概率
- 效应：随机应用Pauli X、Y或Z门

### 退相位 (Dephasing)

在|1⟩分量上施加随机相位：
- 参数：γ ∈ [0, 1] - 相位随机性强度

### 热弛豫 (Thermal Relaxation)

基于T1和T2时间的更真实的噪声模型：
- 参数：T1 (能量弛豫时间), T2 (相位弛豫时间), time (经过时间)

---

## 📈 可视化功能

### 主画布动画

显示完整的量子隐形传态过程：
- Alice和Bob的位置
- 量子通道和粒子动画
- 贝尔测量、经典信息传输、幺正变换的动画演示
- 纠缠粒子的可视化

### 布洛赫球可视化

3D投影显示量子态：
- 蓝色点：初始量子态
- 粉色点：传输后的量子态
- 虚线：态的演化轨迹
- 参数显示：θ, φ, x, y, z

### 传态结果

- 传态成功/失败状态
- 纠缠度百分比
- 测量结果（二进制）
- 保真度数值
- 密度矩阵显示

---

## 📝 开发指南

### 运行测试

```bash
# 运行所有测试
npm test

# 运行量子门测试
node test_refactored.js

# 运行Bug修复验证
node comprehensive_test.js
```

### 项目结构

```
Y_106/
├── public/                 # 前端文件
│   ├── index.html          # 主页面
│   ├── style.css           # 样式
│   └── app.js              # 前端逻辑
├── server/                 # 后端文件
│   ├── app.js              # Express服务
│   ├── database.js         # 数据库操作
│   ├── quantum.js          # 量子传态主模块
│   └── quantum_gates.js    # 量子门模块
├── Dockerfile              # Docker镜像配置
├── docker-compose.yml      # Docker Compose配置
├── package.json            # 项目配置
└── README.md               # 本文件
```

### 扩展开发

#### 添加新的量子门

1. 在 `quantum_gates.js` 中继承 `QuantumGate` 基类
2. 实现 `apply(state)` 方法
3. 在 `quantum.js` 中导出便捷函数

#### 添加新的噪声模型

1. 在 `quantum_gates.js` 中继承 `NoiseChannel` 基类
2. 实现 `apply(state, params)` 方法
3. 在 `CombinedNoiseChannel` 中注册

---

## 📄 许可证

MIT License

---

## 🤝 贡献

欢迎提交Issue和Pull Request！

---

## 📚 参考资料

1. Nielsen, M. A., & Chuang, I. L. (2010). Quantum Computation and Quantum Information.
2. Preskill, J. (2018). Quantum Computing in the NISQ era and beyond.
3. Bennett, C. H., et al. (1993). Teleporting an unknown quantum state via dual classical and Einstein-Podolsky-Rosen channels.

---

**⭐ 如果这个项目对你有帮助，请给个星标！**
