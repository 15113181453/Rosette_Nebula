/**
 * 3D 场景主组件
 *
 * 整合所有3D元素：
 * 1. 星空背景
 * 2. 玫瑰星云
 * 3. 相机控制
 * 4. 全息投影
 * 5. 后处理效果
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useMemoryStore, PHASES } from '../stores/memoryStore'
import Starfield from './Starfield'
import RoseNebula from './RoseNebula'
import CameraController from './CameraController'
import HologramFrame from './HologramFrame'
import PostEffects from './PostEffects'

function Scene() {
  const phase = useMemoryStore(state => state.phase)
  const groupRef = useRef()

  // 场景整体缓慢旋转（仅在非爆炸阶段）
  useFrame((state, delta) => {
    if (groupRef.current && phase !== PHASES.SUPERNOVA && phase !== PHASES.FINALE) {
      groupRef.current.rotation.z += delta * 0.01
    }
  })

  return (
    <>
      {/* 环境光 */}
      <ambientLight intensity={0.1} />

      {/* 点光源（核心发光） */}
      <pointLight
        position={[0, 0, 0]}
        intensity={phase === PHASES.SUPERNOVA ? 5 : 1}
        color="#ff69b4"
        distance={50}
        decay={2}
      />

      {/* 场景组 */}
      <group ref={groupRef}>
        {/* 星空背景 - 始终显示 */}
        <Starfield />

        {/* 玫瑰星云 - 阶段2开始显示 */}
        {phase !== PHASES.VOID && <RoseNebula />}

        {/* 全息投影框 - 阶段3显示 */}
        {phase === PHASES.JOURNEY && <HologramFrame />}
      </group>

      {/* 相机控制器 */}
      <CameraController />

      {/* 后处理效果 */}
      <PostEffects />
    </>
  )
}

export default Scene
