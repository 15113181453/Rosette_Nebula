/**
 * 相机控制器
 *
 * 实现：
 * 1. Catmull-Rom Spline 螺旋路径
 * 2. Warp Effect（FOV 变化）
 * 3. 悬停时的 Floating 微动
 * 4. 平滑过渡动画
 * 5. 超新星爆炸前的 Dolly Zoom 拉远效果
 */

import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { useMemoryStore, PHASES } from '../stores/memoryStore'
import { easeInOutCubic, lerp } from '../utils/spiralMath'

function CameraController() {
  const { camera } = useThree()
  const {
    phase,
    memories,
    currentMemoryIndex,
    isWarping,
    isJourneyActive,
    isCharging,
    completeWarp,
    setPhase,
    setArrivedAtMemory,
    settings
  } = useMemoryStore()

  // 状态引用
  const stateRef = useRef({
    progress: 0,           // 路径进度 0-1
    targetProgress: 0,     // 目标进度
    floatTime: 0,          // 悬浮时间
    isAnimating: false,
    isPullingBack: false,  // 是否正在拉远
    initialPosition: new THREE.Vector3(0, 0, 30)
  })

  // 生成螺旋路径
  const curve = useMemo(() => {
    const points = []
    const segments = 100
    const startDistance = 25
    const endDistance = 5
    const spiralTurns = 3
    const heightVariation = 5

    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const easedT = easeInOutCubic(t)
      const distance = lerp(startDistance, endDistance, easedT)
      const angle = t * spiralTurns * Math.PI * 2
      const height = Math.sin(t * Math.PI * 4) * heightVariation * (1 - t)

      points.push(new THREE.Vector3(
        Math.cos(angle) * distance,
        Math.sin(angle) * distance,
        height
      ))
    }

    return new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5)
  }, [])

  // 计算回忆点位置（均匀分布在路径上）
  const memoryStops = useMemo(() => {
    if (memories.length === 0) return []
    return memories.map((_, i) => (i + 1) / (memories.length + 1))
  }, [memories])

  // 处理阶段变化
  useEffect(() => {
    if (phase === PHASES.NEBULA && !stateRef.current.isAnimating) {
      // 从星海凝视进入星云阶段：相机飞入
      stateRef.current.isAnimating = true

      gsap.to(stateRef.current, {
        progress: 0.05,
        duration: 3,
        ease: 'power2.inOut',
        onComplete: () => {
          stateRef.current.isAnimating = false
          setPhase(PHASES.JOURNEY)
          // 进入 JOURNEY 阶段后，设置已到达第一个回忆点
          setArrivedAtMemory(true)
        }
      })
    }
  }, [phase, setPhase, setArrivedAtMemory])

  // 处理超新星蓄力阶段 - Dolly Zoom 拉远
  useEffect(() => {
    if (isCharging && !stateRef.current.isPullingBack) {
      stateRef.current.isPullingBack = true

      // 获取配置的爆炸距离
      const explosionDistance = settings.explosion_distance ?? 50

      // Dolly Zoom 效果：相机拉远 + FOV 变化
      const timeline = gsap.timeline()

      // 相机拉远到配置的距离
      timeline.to(camera.position, {
        z: explosionDistance,
        x: 0,
        y: 0,
        duration: 2.5,
        ease: 'power2.inOut'
      }, 0)

      // 同时调整 FOV 产生 Dolly Zoom 效果
      timeline.to(camera, {
        fov: 45,  // 缩小 FOV 保持主体大小
        duration: 2.5,
        ease: 'power2.inOut',
        onUpdate: () => camera.updateProjectionMatrix()
      }, 0)
    }
  }, [isCharging, camera, settings.explosion_distance])

  // 处理 Warp 跃迁
  useEffect(() => {
    if (isWarping && currentMemoryIndex >= 0 && currentMemoryIndex < memoryStops.length) {
      const targetProgress = memoryStops[currentMemoryIndex]

      // FOV 动画
      gsap.timeline()
        .to(camera, {
          fov: 120,
          duration: 0.5,
          ease: 'power2.in',
          onUpdate: () => camera.updateProjectionMatrix()
        })
        .to(camera, {
          fov: 75,
          duration: 0.8,
          ease: 'power2.out',
          onUpdate: () => camera.updateProjectionMatrix()
        })

      // 路径进度动画
      gsap.to(stateRef.current, {
        progress: targetProgress,
        duration: 1.5,
        ease: 'power2.inOut',
        onComplete: () => {
          completeWarp()
        }
      })
    }
  }, [isWarping, currentMemoryIndex, memoryStops, camera, completeWarp])

  // 动画循环
  useFrame((state, delta) => {
    const { progress, floatTime } = stateRef.current

    // 根据阶段决定相机行为
    if (phase === PHASES.VOID) {
      // 阶段1：相机在远处，轻微漂浮
      const time = state.clock.elapsedTime
      camera.position.set(
        Math.sin(time * 0.1) * 2,
        Math.cos(time * 0.15) * 1,
        30 + Math.sin(time * 0.2) * 0.5
      )
      camera.lookAt(0, 0, 0)
    } else if (phase === PHASES.SUPERNOVA) {
      // 超新星阶段：相机保持看向中心
      camera.lookAt(0, 0, 0)
    } else if (phase === PHASES.FINALE) {
      // 落幕：相机缓慢后退
      camera.position.z += delta * 0.5
      camera.lookAt(0, 0, 0)
    } else if (isJourneyActive) {
      // 阶段2-4：沿路径移动
      const position = curve.getPoint(progress)

      // 悬停时的 Floating 微动
      if (!isWarping && !stateRef.current.isAnimating) {
        stateRef.current.floatTime += delta
        const ft = stateRef.current.floatTime
        position.x += Math.sin(ft * 0.5) * 0.3
        position.y += Math.cos(ft * 0.3) * 0.2
        position.z += Math.sin(ft * 0.7) * 0.1
      }

      // 平滑移动相机
      camera.position.lerp(position, isWarping ? 0.1 : 0.05)

      // 相机看向星云中心（稍微偏移）
      const lookTarget = new THREE.Vector3(0, 0, 0)
      camera.lookAt(lookTarget)
    }
  })

  return null
}

export default CameraController
