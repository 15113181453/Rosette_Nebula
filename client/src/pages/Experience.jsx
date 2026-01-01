/**
 * 主体验页面
 *
 * 包含完整的3D场景和四个阶段：
 * 1. 星海凝视 (The Void)
 * 2. 玫瑰星云构造 (The Rose Nebula)
 * 3. 沉浸式回忆之旅 (The Spiral Journey)
 * 4. 超新星爆发 (The Supernova)
 */

import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Preload } from '@react-three/drei'
import Scene from '../three/Scene'
import UI from '../components/UI'
import './Experience.css'

function Experience() {
  return (
    <div className="experience-container">
      {/* 3D 画布 */}
      <Canvas
        camera={{
          fov: 75,
          near: 0.1,
          far: 1000,
          position: [0, 0, 30]
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance'
        }}
        dpr={[1, 2]}
      >
        <Suspense fallback={null}>
          <Scene />
          <Preload all />
        </Suspense>
      </Canvas>

      {/* UI 叠加层 */}
      <UI />
    </div>
  )
}

export default Experience
