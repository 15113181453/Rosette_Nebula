/**
 * 后处理效果组件
 *
 * 使用 @react-three/postprocessing 实现：
 * 1. Bloom 泛光效果
 * 2. Vignette 暗角
 * 3. ChromaticAberration 色差（可选）
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration
} from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { useMemoryStore, PHASES } from '../stores/memoryStore'

function PostEffects() {
  const bloomRef = useRef()
  const {
    phase,
    isCharging,
    chargingProgress,
    isExploding,
    explosionProgress
  } = useMemoryStore()

  // 动态调整 Bloom 强度
  useFrame(() => {
    if (!bloomRef.current) return

    let intensity = 1.5  // 默认强度

    if (phase === PHASES.VOID) {
      intensity = 0.8  // 星海凝视：较弱
    } else if (isCharging) {
      // 蓄力阶段：Bloom 强度急剧增加
      // 使用 easeInExpo 让后期增长更快
      const easedProgress = Math.pow(chargingProgress, 3)
      intensity = 1.5 + easedProgress * 15  // 最高可达 16.5
    } else if (isExploding) {
      // 超新星爆发：强度随进度变化
      // 先增强后减弱
      if (explosionProgress < 0.3) {
        intensity = 16.5 - explosionProgress * 20  // 从蓄力峰值快速下降
      } else {
        intensity = 10.5 - (explosionProgress - 0.3) * 12  // 逐渐减弱
      }
    } else if (phase === PHASES.FINALE) {
      intensity = 0.5  // 落幕：很弱
    }

    // 平滑过渡
    bloomRef.current.intensity = Math.max(0.5, intensity)
  })

  return (
    <EffectComposer>
      {/* Bloom 泛光 */}
      <Bloom
        ref={bloomRef}
        intensity={1.5}
        luminanceThreshold={0.2}
        luminanceSmoothing={0.9}
        mipmapBlur
      />

      {/* 暗角效果 - 蓄力时减弱暗角让画面更亮 */}
      <Vignette
        offset={isCharging ? 0.5 : 0.3}
        darkness={isCharging ? 0.3 : 0.7}
        blendFunction={BlendFunction.NORMAL}
      />

      {/* 色差效果（蓄力和爆炸时增强） */}
      {(isCharging || isExploding) && (
        <ChromaticAberration
          offset={[
            0.002 * (isCharging ? chargingProgress * 2 : explosionProgress),
            0.002 * (isCharging ? chargingProgress * 2 : explosionProgress)
          ]}
          blendFunction={BlendFunction.NORMAL}
        />
      )}
    </EffectComposer>
  )
}

export default PostEffects
