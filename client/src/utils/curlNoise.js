/**
 * Curl Noise 湍流噪声
 *
 * 用于超新星爆炸时的粒子扩散效果
 * 产生无散度的速度场，让粒子像烟雾一样翻滚、湍流扩散
 */

import { createNoise3D } from 'simplex-noise'

// 创建 3D 噪声函数
const noise3D = createNoise3D()

/**
 * 计算 Curl Noise
 * 通过计算噪声场的旋度得到无散度的速度场
 *
 * @param {number} x - X 坐标
 * @param {number} y - Y 坐标
 * @param {number} z - Z 坐标
 * @param {number} time - 时间（用于动画）
 * @param {number} scale - 噪声缩放
 */
export function curlNoise(x, y, z, time = 0, scale = 0.5) {
  const eps = 0.0001  // 微分步长

  // 添加时间偏移
  const tx = x * scale + time * 0.1
  const ty = y * scale + time * 0.1
  const tz = z * scale + time * 0.1

  // 计算噪声梯度
  // ∂n/∂y
  const dny = (noise3D(tx, ty + eps, tz) - noise3D(tx, ty - eps, tz)) / (2 * eps)
  // ∂n/∂z
  const dnz = (noise3D(tx, ty, tz + eps) - noise3D(tx, ty, tz - eps)) / (2 * eps)
  // ∂n/∂x
  const dnx = (noise3D(tx + eps, ty, tz) - noise3D(tx - eps, ty, tz)) / (2 * eps)

  // 使用第二个噪声场来获得更丰富的旋度
  const tx2 = x * scale * 1.5 + time * 0.15 + 100
  const ty2 = y * scale * 1.5 + time * 0.15 + 100
  const tz2 = z * scale * 1.5 + time * 0.15 + 100

  const dny2 = (noise3D(tx2, ty2 + eps, tz2) - noise3D(tx2, ty2 - eps, tz2)) / (2 * eps)
  const dnz2 = (noise3D(tx2, ty2, tz2 + eps) - noise3D(tx2, ty2, tz2 - eps)) / (2 * eps)
  const dnx2 = (noise3D(tx2 + eps, ty2, tz2) - noise3D(tx2 - eps, ty2, tz2)) / (2 * eps)

  // 计算旋度 curl = ∇ × F
  // curl_x = ∂Fz/∂y - ∂Fy/∂z
  // curl_y = ∂Fx/∂z - ∂Fz/∂x
  // curl_z = ∂Fy/∂x - ∂Fx/∂y
  const curlX = dny2 - dnz
  const curlY = dnz2 - dnx
  const curlZ = dnx2 - dny

  return { x: curlX, y: curlY, z: curlZ }
}

/**
 * 分形布朗运动 (FBM) 增强的 Curl Noise
 * 叠加多个频率的噪声，产生更自然的湍流效果
 *
 * @param {number} x - X 坐标
 * @param {number} y - Y 坐标
 * @param {number} z - Z 坐标
 * @param {number} time - 时间
 * @param {number} octaves - 叠加层数
 * @param {number} persistence - 振幅衰减
 */
export function fbmCurlNoise(x, y, z, time = 0, octaves = 4, persistence = 0.5) {
  let totalX = 0
  let totalY = 0
  let totalZ = 0
  let amplitude = 1
  let frequency = 1
  let maxValue = 0

  for (let i = 0; i < octaves; i++) {
    const curl = curlNoise(
      x * frequency,
      y * frequency,
      z * frequency,
      time,
      1
    )

    totalX += curl.x * amplitude
    totalY += curl.y * amplitude
    totalZ += curl.z * amplitude

    maxValue += amplitude
    amplitude *= persistence
    frequency *= 2
  }

  // 归一化
  return {
    x: totalX / maxValue,
    y: totalY / maxValue,
    z: totalZ / maxValue
  }
}

/**
 * 计算爆炸粒子的速度
 * 结合径向爆炸力和 Curl Noise 湍流
 *
 * @param {number} x - 粒子 X 坐标
 * @param {number} y - 粒子 Y 坐标
 * @param {number} z - 粒子 Z 坐标
 * @param {number} time - 时间
 * @param {number} explosionForce - 爆炸力度
 * @param {number} turbulence - 湍流强度
 */
export function explosionVelocity(x, y, z, time, explosionForce = 1, turbulence = 0.3) {
  // 径向爆炸方向
  const len = Math.sqrt(x * x + y * y + z * z) || 1
  const radialX = x / len
  const radialY = y / len
  const radialZ = z / len

  // Curl Noise 湍流
  const curl = fbmCurlNoise(x, y, z, time, 3, 0.5)

  // 混合径向力和湍流
  return {
    x: radialX * explosionForce + curl.x * turbulence,
    y: radialY * explosionForce + curl.y * turbulence,
    z: radialZ * explosionForce + curl.z * turbulence
  }
}

export default {
  curlNoise,
  fbmCurlNoise,
  explosionVelocity
}
