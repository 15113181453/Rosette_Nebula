# 🌹 玫瑰星云 - 3D互动回忆录系统

一个基于 Three.js 的全栈3D互动回忆录系统，模拟 Arp 273 玫瑰星云的视觉效果。

## 功能特性

- **数据持久化**：SQLite 数据库存储用户的图片、文字、音乐配置
- **自动初始化**：后端启动时自动创建数据库表结构
- **极致视觉效果**：
  - 50,000+ 粒子玫瑰星云
  - 对数螺旋 + 费马螺旋混合算法
  - 沉浸式螺旋运镜
  - 超新星爆炸效果

## 技术栈

### 后端
- Node.js + Express
- SQLite (better-sqlite3)

### 前端
- React 18 + Vite
- Three.js + React Three Fiber
- GSAP 动画
- Zustand 状态管理

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
cd server
npm install

# 安装前端依赖
cd ../client
npm install
```

### 2. 启动服务

```bash
# 启动后端（端口 3001）
cd server
npm start

# 启动前端（端口 5173）
cd ../client
npm run dev
```

### 3. 访问应用

- 主体验页面：http://localhost:5173
- 后台编辑器：http://localhost:5173/admin

## 项目结构

```
rose-nebula/
├── server/                 # 后端服务
│   ├── server.js          # Express 主服务
│   ├── db.js              # SQLite 数据库封装
│   └── package.json
├── client/                 # 前端应用
│   ├── src/
│   │   ├── components/    # React 组件
│   │   ├── three/         # Three.js 场景模块
│   │   ├── shaders/       # GLSL 着色器
│   │   ├── hooks/         # 自定义 Hooks
│   │   ├── stores/        # Zustand 状态管理
│   │   ├── utils/         # 工具函数
│   │   └── pages/         # 页面组件
│   └── package.json
└── README.md
```

## 四个阶段

1. **星海凝视 (The Void)**
   - 深邃黑暗，星光闪烁
   - 显示标题，等待用户开启

2. **玫瑰星云构造 (The Rose Nebula)**
   - 50,000+ 粒子形成双悬臂结构
   - 颜色渐变：外围蓝紫 → 核心粉白
   - 缓慢自转 + 呼吸律动

3. **沉浸式回忆之旅 (The Spiral Journey)**
   - Catmull-Rom 螺旋路径
   - Warp Effect 光速推进
   - 全息投影展示回忆

4. **超新星爆发 (The Supernova)**
   - 核心收缩蓄力
   - Curl Noise 湍流粒子扩散
   - 最终寄语浮现

## API 接口

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/init` | GET | 获取所有配置和回忆数据 |
| `/api/settings` | GET | 获取设置 |
| `/api/memories` | GET | 获取回忆列表 |
| `/api/save` | POST | 全量保存数据 |
| `/api/health` | GET | 健康检查 |

## 核心算法

### 螺旋生成
```javascript
// 对数螺旋: r = a * e^(b*θ)
// 费马螺旋: r = c * √θ
// 混合算法生成非对称双悬臂结构
```

### Curl Noise 湍流
```javascript
// 使用 simplex-noise 生成无散度速度场
// 产生烟雾般的翻滚、湍流效果
```

## 许可证

MIT
