/**
 * 玫瑰星云粒子系统
 *
 * 使用 InstancedMesh 渲染 50,000+ 粒子
 * 实现：
 * 1. 对数螺旋 + 费马螺旋混合算法
 * 2. 非对称双悬臂结构
 * 3. Z轴高斯分布（星云盘厚度）
 * 4. 颜色渐变（外围蓝紫 -> 核心粉白）
 * 5. 自转动画 + 呼吸律动
 * 6. 蓄力效果（核心收缩、颜色变化）
 * 7. 超新星爆炸效果
 */

import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useMemoryStore, PHASES } from '../stores/memoryStore'
import { generateNebulaParticles } from '../utils/spiralMath'
import { explosionVelocity } from '../utils/curlNoise'

const PARTICLE_COUNT = 50000
const CHARGING_DURATION = 3  // 蓄力持续时间（秒）

function RoseNebula() {
  const meshRef = useRef()
  const groupRef = useRef()
  const phase = useMemoryStore(state => state.phase)
  const settings = useMemoryStore(state => state.settings)
  const isCharging = useMemoryStore(state => state.isCharging)
  const isExploding = useMemoryStore(state => state.isExploding)
  const setChargingProgress = useMemoryStore(state => state.setChargingProgress)
  const completeCharging = useMemoryStore(state => state.completeCharging)
  const setExplosionProgress = useMemoryStore(state => state.setExplosionProgress)
  const completeExplosion = useMemoryStore(state => state.completeExplosion)

  // 从设置中获取旋转角度（度转弧度）
  const rotationX = (settings.nebula_rotation_x ?? 0) * Math.PI / 180
  const rotationY = (settings.nebula_rotation_y ?? 0) * Math.PI / 180
  const rotationZ = (settings.nebula_rotation_z ?? 0) * Math.PI / 180

  // 蓄力状态
  const chargingRef = useRef({
    active: false,
    time: 0
  })

  // 爆炸状态
  const explosionRef = useRef({
    active: false,
    time: 0,
    velocities: null,
    originalPositions: null
  })

  // 生成粒子数据
  const particleData = useMemo(() => {
    return generateNebulaParticles(PARTICLE_COUNT, {
      mainArmRatio: 0.6,
      logA: 0.3,
      logB: 0.12,
      fermatC: 1.5,
      maxRadius: 15,
      diskThicknessMin: 0.1,
      diskThicknessMax: 0.3
    })
  }, [])

  // 创建几何体
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(particleData.positions.slice(), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(particleData.colors, 3))
    geo.setAttribute('aScale', new THREE.BufferAttribute(particleData.scales, 1))
    return geo
  }, [particleData])

  // 着色器材质
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBreathIntensity: { value: 0.1 },
        uGlowIntensity: { value: 0.8 },
        uOpacity: { value: 1 },
        uPointSize: { value: 100 },
        // 蓄力相关
        uChargingProgress: { value: 0 },
        uContractFactor: { value: 1 },  // 收缩因子，1=正常，0=完全收缩到核心
        uColorShift: { value: 0 }       // 颜色偏移，0=正常，1=全白
      },
      vertexShader: `
        uniform float uTime;
        uniform float uBreathIntensity;
        uniform float uPointSize;
        uniform float uChargingProgress;
        uniform float uContractFactor;

        attribute float aScale;

        varying vec3 vColor;
        varying float vDistance;
        varying float vChargingProgress;
        varying float vRandomPhase;

        // 简化的噪声函数
        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }

        void main() {
          vColor = color;
          vChargingProgress = uChargingProgress;

          // 原始距离
          float originalDistance = length(position.xy);
          vDistance = originalDistance;

          // 基于位置的随机相位（用于闪烁）
          vRandomPhase = hash(position * 100.0) * 6.28318;

          // 动态位置噪动 - 模拟引力漂浮感
          vec3 animatedPos = position;
          float noiseScale = 0.15;  // 噪动幅度
          float noiseFreq = 0.3;    // 噪动频率
          float timeScale = 0.2;    // 时间缩放（慢速）

          // 使用 3D 噪声产生平滑的位置偏移
          vec3 noiseInput = position * noiseFreq + vec3(uTime * timeScale);
          float nx = noise(noiseInput) * 2.0 - 1.0;
          float ny = noise(noiseInput + vec3(100.0)) * 2.0 - 1.0;
          float nz = noise(noiseInput + vec3(200.0)) * 2.0 - 1.0;

          // 外围粒子噪动更大，核心粒子更稳定
          float distanceFactor = smoothstep(0.0, 10.0, originalDistance);
          animatedPos += vec3(nx, ny, nz) * noiseScale * (0.3 + distanceFactor * 0.7);

          // 蓄力时收缩效果：外围粒子向核心收缩
          vec3 contractedPos = animatedPos;
          if (uChargingProgress > 0.0) {
            // 收缩强度随距离增加（外围收缩更多）
            float contractStrength = smoothstep(0.0, 15.0, originalDistance);
            // 收缩方向指向原点
            vec3 toCenter = -normalize(position + vec3(0.001));
            // 收缩距离
            float contractDist = contractStrength * (1.0 - uContractFactor) * originalDistance * 0.8;
            contractedPos = animatedPos + toCenter * contractDist;
          }

          // 呼吸律动（蓄力时加速）
          float breathSpeed = 0.5 + uChargingProgress * 2.0;
          float breath = 1.0 + uBreathIntensity * sin(uTime * breathSpeed + vDistance * 0.3);

          vec4 mvPosition = modelViewMatrix * vec4(contractedPos, 1.0);

          // 蓄力时核心粒子变大
          float sizeBoost = 1.0 + uChargingProgress * (1.0 - smoothstep(0.0, 5.0, originalDistance)) * 2.0;

          gl_PointSize = uPointSize * aScale * breath * sizeBoost * (1.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uGlowIntensity;
        uniform float uOpacity;
        uniform float uChargingProgress;
        uniform float uColorShift;

        varying vec3 vColor;
        varying float vDistance;
        varying float vChargingProgress;
        varying float vRandomPhase;

        void main() {
          vec2 center = gl_PointCoord - 0.5;
          float dist = length(center);

          // 软边缘
          float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
          if (alpha < 0.01) discard;

          // 核心发光（蓄力时增强）
          float glowBoost = 1.0 + uChargingProgress * 3.0;
          float glow = exp(-dist * 3.0) * uGlowIntensity * glowBoost;

          // 真实星空闪烁 - 使用随机相位产生不同步的明暗变化
          float flickerSpeed = 2.0 + uChargingProgress * 5.0;
          float slowTwinkle = sin(uTime * 0.5 + vRandomPhase) * 0.15;  // 慢速大幅度
          float fastTwinkle = sin(uTime * flickerSpeed + vRandomPhase * 2.0) * 0.05;  // 快速小幅度
          float flicker = 0.85 + slowTwinkle + fastTwinkle;

          // 颜色变化：蓄力时从原色渐变到白色
          // 核心区域先变白，外围后变白
          float distanceFactor = smoothstep(0.0, 10.0, vDistance);
          float colorShiftAmount = uColorShift * (1.0 - distanceFactor * 0.5);

          // 中间过渡色：红橙色
          vec3 chargeColor = vec3(1.0, 0.3 + uChargingProgress * 0.4, 0.1);
          vec3 whiteColor = vec3(1.0, 1.0, 1.0);

          // 两阶段颜色变化：原色 -> 红橙 -> 白
          vec3 shiftedColor;
          if (colorShiftAmount < 0.5) {
            // 第一阶段：原色 -> 红橙
            shiftedColor = mix(vColor, chargeColor, colorShiftAmount * 2.0);
          } else {
            // 第二阶段：红橙 -> 白
            shiftedColor = mix(chargeColor, whiteColor, (colorShiftAmount - 0.5) * 2.0);
          }

          vec3 finalColor = shiftedColor * flicker + vec3(1.0) * glow * 0.5;

          gl_FragColor = vec4(finalColor, alpha * uOpacity);
        }
      `,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  }, [])

  // 初始化蓄力
  useEffect(() => {
    if (isCharging && !chargingRef.current.active) {
      chargingRef.current = {
        active: true,
        time: 0
      }
    }
  }, [isCharging])

  // 初始化爆炸数据
  useEffect(() => {
    if (isExploding && !explosionRef.current.active) {
      explosionRef.current = {
        active: true,
        time: 0,
        velocities: new Float32Array(PARTICLE_COUNT * 3),
        originalPositions: particleData.positions.slice()
      }

      // 计算初始爆炸速度
      const positions = geometry.attributes.position.array
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const x = positions[i * 3]
        const y = positions[i * 3 + 1]
        const z = positions[i * 3 + 2]

        const vel = explosionVelocity(x, y, z, 0, 2, 0.5)
        explosionRef.current.velocities[i * 3] = vel.x
        explosionRef.current.velocities[i * 3 + 1] = vel.y
        explosionRef.current.velocities[i * 3 + 2] = vel.z
      }
    }
  }, [isExploding, geometry, particleData])

  // 动画循环
  useFrame((state, delta) => {
    if (!meshRef.current || !material) return

    const time = state.clock.elapsedTime
    material.uniforms.uTime.value = time

    // 蓄力动画
    if (chargingRef.current.active) {
      chargingRef.current.time += delta
      const chargingTime = chargingRef.current.time
      const progress = Math.min(1, chargingTime / CHARGING_DURATION)

      // 更新蓄力进度
      setChargingProgress(progress)

      // 收缩因子：使用 easeInQuad 让收缩加速
      const contractFactor = 1 - progress * progress * 0.7
      material.uniforms.uContractFactor.value = contractFactor
      material.uniforms.uChargingProgress.value = progress

      // 颜色偏移：使用 easeInCubic 让颜色变化在后期加速
      const colorShift = progress * progress * progress
      material.uniforms.uColorShift.value = colorShift

      // 发光强度增加
      material.uniforms.uGlowIntensity.value = 0.8 + progress * 2

      // 蓄力完成，触发爆炸
      if (progress >= 1) {
        chargingRef.current.active = false
        completeCharging()
      }
    }

    // 爆炸动画
    if (explosionRef.current.active) {
      explosionRef.current.time += delta

      const positions = geometry.attributes.position.array
      const velocities = explosionRef.current.velocities
      const explosionTime = explosionRef.current.time

      // 爆炸力度随时间衰减
      const force = Math.max(0, 1 - explosionTime * 0.3)

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        // 更新位置
        positions[i * 3] += velocities[i * 3] * delta * 10 * force
        positions[i * 3 + 1] += velocities[i * 3 + 1] * delta * 10 * force
        positions[i * 3 + 2] += velocities[i * 3 + 2] * delta * 10 * force

        // 添加 Curl Noise 湍流
        if (explosionTime > 0.5) {
          const curl = explosionVelocity(
            positions[i * 3],
            positions[i * 3 + 1],
            positions[i * 3 + 2],
            explosionTime,
            0.1,
            0.3
          )
          positions[i * 3] += curl.x * delta * 2
          positions[i * 3 + 1] += curl.y * delta * 2
          positions[i * 3 + 2] += curl.z * delta * 2
        }
      }

      geometry.attributes.position.needsUpdate = true

      // 透明度衰减
      const opacity = Math.max(0, 1 - explosionTime * 0.2)
      material.uniforms.uOpacity.value = opacity

      // 更新进度
      setExplosionProgress(Math.min(1, explosionTime / 5))

      // 爆炸完成
      if (explosionTime > 5) {
        explosionRef.current.active = false
        completeExplosion()
      }
    }
  })

  return (
    <group ref={groupRef} rotation={[rotationX, rotationY, rotationZ]}>
      <points ref={meshRef} geometry={geometry} material={material} />
    </group>
  )
}

export default RoseNebula
