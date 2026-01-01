/**
 * 螺旋数学工具
 *
 * 实现 Arp 273 玫瑰星云的几何算法：
 * 1. 对数螺旋 (Logarithmic Spiral)
 * 2. 费马螺旋 (Fermat Spiral)
 * 3. 混合螺旋算法
 * 4. 高斯分布
 */

/**
 * 对数螺旋
 * 公式: r = a * e^(b * theta)
 * 特点: 等角螺旋，自然界常见（鹦鹉螺、银河系悬臂）
 */
export function logarithmicSpiral(theta, a = 0.5, b = 0.15) {
  return a * Math.exp(b * theta)
}

/**
 * 费马螺旋
 * 公式: r = c * sqrt(theta)
 * 特点: 粒子分布更均匀，适合填充星云盘面
 */
export function fermatSpiral(theta, c = 2.0) {
  return c * Math.sqrt(Math.abs(theta))
}

/**
 * Box-Muller 变换生成高斯随机数
 * 用于生成星云盘的 Z 轴厚度分布
 */
export function gaussianRandom(mean = 0, stdDev = 1) {
  const u1 = Math.random()
  const u2 = Math.random()
  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  return z0 * stdDev + mean
}

/**
 * 黄金角
 */
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/**
 * 生成真正的螺旋臂粒子
 *
 * 关键改进：
 * 1. 粒子沿螺旋臂分布，不是均匀圆盘
 * 2. 使用对数螺旋作为主要形态
 * 3. 添加臂宽度的高斯扰动
 */
export function generateSpiralArmParticle(index, totalInArm, armIndex, config = {}) {
  const {
    spiralTightness = 0.2,    // 螺旋紧密度 (b 参数)
    spiralScale = 0.8,        // 螺旋缩放 (a 参数)
    maxRadius = 15,           // 最大半径
    armWidth = 0.8,           // 臂宽度
    armCount = 2,             // 悬臂数量
    rotations = 2.5,          // 螺旋圈数
    diskThickness = 0.5,      // 盘厚度
    coreRadius = 1.5          // 核心半径
  } = config

  // 沿螺旋臂的进度 (0-1)
  const t = index / totalInArm

  // 螺旋角度：从核心向外旋转
  const theta = t * rotations * Math.PI * 2

  // 对数螺旋半径
  let r = spiralScale * Math.exp(spiralTightness * theta)

  // 添加核心区域
  r = coreRadius + r

  // 限制最大半径
  r = Math.min(r, maxRadius)

  // 悬臂角度偏移（双臂相差约 180°，但不完全对称）
  const armAngleOffset = (armIndex / armCount) * Math.PI * 2
  // 次悬臂添加扭曲（模拟 Arp 273 的潮汐效应）
  const tideDistortion = armIndex === 1 ? 0.3 * Math.sin(theta * 0.5) : 0

  const finalTheta = theta + armAngleOffset + tideDistortion

  // 臂宽度的高斯扰动（让臂有厚度，不是一条线）
  // 外围臂更宽
  const widthFactor = armWidth * (0.5 + t * 0.5)
  const lateralOffset = gaussianRandom(0, widthFactor)

  // 计算基础位置
  const baseX = r * Math.cos(finalTheta)
  const baseY = r * Math.sin(finalTheta)

  // 添加横向偏移（垂直于螺旋方向）
  const perpAngle = finalTheta + Math.PI / 2
  const x = baseX + lateralOffset * Math.cos(perpAngle)
  const y = baseY + lateralOffset * Math.sin(perpAngle)

  // Z轴高斯分布：核心薄，外围厚
  const zThickness = diskThickness * (0.3 + t * 0.7)
  const z = gaussianRandom(0, zThickness)

  return { x, y, z, r, t }
}

/**
 * 生成核心区域粒子（密集的中心）
 */
export function generateCoreParticle(index, totalInCore, config = {}) {
  const {
    coreRadius = 2.5,
    coreThickness = 0.3
  } = config

  // 核心使用球形高斯分布
  const r = Math.abs(gaussianRandom(0, coreRadius * 0.4))
  const theta = Math.random() * Math.PI * 2
  const phi = Math.acos(2 * Math.random() - 1)

  // 压扁成盘状
  const x = r * Math.sin(phi) * Math.cos(theta)
  const y = r * Math.sin(phi) * Math.sin(theta)
  const z = gaussianRandom(0, coreThickness) * 0.5

  return { x, y, z, r: Math.sqrt(x*x + y*y), t: 0 }
}

/**
 * 生成完整的星云粒子数据
 *
 * 结构：
 * - 核心区域：密集的中心
 * - 主悬臂：较亮较宽
 * - 次悬臂：被扭曲，模拟潮汐效应
 */
export function generateNebulaParticles(count, config = {}) {
  const {
    coreRatio = 0.15,        // 核心粒子比例
    mainArmRatio = 0.5,      // 主悬臂粒子比例
    secondArmRatio = 0.35,   // 次悬臂粒子比例
    ...spiralConfig
  } = config

  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const scales = new Float32Array(count)
  const velocities = new Float32Array(count * 3)

  // 颜色定义
  const colorOuter = { r: 0.29, g: 0, b: 0.5 }      // 外围蓝紫 #4a0080
  const colorMid = { r: 1, g: 0.41, b: 0.71 }       // 中间粉红 #ff69b4
  const colorCore = { r: 1, g: 1, b: 1 }            // 核心白色

  const coreCount = Math.floor(count * coreRatio)
  const mainArmCount = Math.floor(count * mainArmRatio)
  const secondArmCount = count - coreCount - mainArmCount

  const maxRadius = spiralConfig.maxRadius || 15

  for (let i = 0; i < count; i++) {
    let pos

    if (i < coreCount) {
      // 核心区域
      pos = generateCoreParticle(i, coreCount, spiralConfig)
    } else if (i < coreCount + mainArmCount) {
      // 主悬臂
      const localIndex = i - coreCount
      pos = generateSpiralArmParticle(localIndex, mainArmCount, 0, spiralConfig)
    } else {
      // 次悬臂
      const localIndex = i - coreCount - mainArmCount
      pos = generateSpiralArmParticle(localIndex, secondArmCount, 1, {
        ...spiralConfig,
        armWidth: (spiralConfig.armWidth || 0.8) * 1.2  // 次悬臂稍宽（被拉伸）
      })
    }

    positions[i * 3] = pos.x
    positions[i * 3 + 1] = pos.y
    positions[i * 3 + 2] = pos.z

    // 颜色渐变：基于到中心的距离
    const distance = Math.sqrt(pos.x ** 2 + pos.y ** 2)
    const t = Math.min(distance / maxRadius, 1)

    // 三段式渐变
    let color
    if (t < 0.2) {
      // 核心：白色
      const localT = t / 0.2
      color = {
        r: colorCore.r + (colorMid.r - colorCore.r) * localT,
        g: colorCore.g + (colorMid.g - colorCore.g) * localT,
        b: colorCore.b + (colorMid.b - colorCore.b) * localT
      }
    } else if (t < 0.5) {
      // 中间：粉红
      const localT = (t - 0.2) / 0.3
      color = {
        r: colorMid.r,
        g: colorMid.g * (1 - localT * 0.3),
        b: colorMid.b + (colorOuter.b - colorMid.b) * localT * 0.5
      }
    } else {
      // 外围：蓝紫
      const localT = (t - 0.5) / 0.5
      color = {
        r: colorMid.r + (colorOuter.r - colorMid.r) * localT,
        g: colorMid.g * 0.7 + (colorOuter.g - colorMid.g * 0.7) * localT,
        b: colorMid.b * 0.5 + colorOuter.b * 0.5 + localT * 0.2
      }
    }

    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b

    // 粒子大小：核心更大更亮
    scales[i] = 0.03 + (1 - t) * 0.1

    // 预计算爆炸速度向量
    const len = Math.sqrt(pos.x ** 2 + pos.y ** 2 + pos.z ** 2) || 1
    velocities[i * 3] = pos.x / len
    velocities[i * 3 + 1] = pos.y / len
    velocities[i * 3 + 2] = pos.z / len
  }

  return { positions, colors, scales, velocities }
}

/**
 * 缓动函数：easeInOutCubic
 */
export function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/**
 * 线性插值
 */
export function lerp(a, b, t) {
  return a + (b - a) * t
}

export default {
  logarithmicSpiral,
  fermatSpiral,
  gaussianRandom,
  generateSpiralArmParticle,
  generateCoreParticle,
  generateNebulaParticles,
  easeInOutCubic,
  lerp,
  GOLDEN_ANGLE
}
