/**
 * 全息投影框组件
 *
 * 在回忆之旅阶段显示当前回忆的图片
 * 实现：
 * 1. 金色流光边框
 * 2. 波浪扭曲效果
 * 3. 淡入淡出动画
 */

import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useMemoryStore } from '../stores/memoryStore'

function HologramFrame() {
  const meshRef = useRef()
  const materialRef = useRef()
  const { camera } = useThree()

  const {
    memories,
    currentMemoryIndex,
    isWarping,
    hasArrivedAtMemory
  } = useMemoryStore()

  const currentMemory = memories[currentMemoryIndex]

  // 创建纹理
  const texture = useMemo(() => {
    if (!currentMemory?.image_data) return null

    const tex = new THREE.TextureLoader().load(currentMemory.image_data)
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    return tex
  }, [currentMemory?.image_data])

  // 着色器材质
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTexture: { value: null },
        uOpacity: { value: 0 },
        uBorderColor: { value: new THREE.Color('#ffd700') },
        uBorderWidth: { value: 0.03 },
        uWaveIntensity: { value: 0.02 },
        uScanlineSpeed: { value: 2.0 }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uWaveIntensity;
        varying vec2 vUv;

        void main() {
          vUv = uv;

          vec3 pos = position;
          pos.z += sin(uv.x * 10.0 + uTime * 2.0) * uWaveIntensity;
          pos.z += sin(uv.y * 8.0 + uTime * 1.5) * uWaveIntensity * 0.5;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform sampler2D uTexture;
        uniform float uOpacity;
        uniform vec3 uBorderColor;
        uniform float uBorderWidth;
        uniform float uScanlineSpeed;

        varying vec2 vUv;

        void main() {
          // 图片采样
          vec4 texColor = texture2D(uTexture, vUv);

          // 扫描线
          float scanline = sin(vUv.y * 200.0 + uTime * uScanlineSpeed) * 0.03;
          texColor.rgb += scanline;

          // 边框距离
          float borderDist = min(
            min(vUv.x, 1.0 - vUv.x),
            min(vUv.y, 1.0 - vUv.y)
          );

          // 流光动画
          float flowOffset = uTime * 0.5;
          float flowPattern = sin((vUv.x + vUv.y) * 20.0 + flowOffset) * 0.5 + 0.5;

          // 边框发光
          float borderGlow = smoothstep(uBorderWidth, 0.0, borderDist);
          vec3 borderColor = uBorderColor * (1.0 + flowPattern * 0.5);

          // 混合
          vec3 finalColor = mix(texColor.rgb, borderColor, borderGlow * 0.8);

          // 全息闪烁
          float flicker = 0.95 + 0.05 * sin(uTime * 10.0);

          gl_FragColor = vec4(finalColor * flicker, uOpacity * (1.0 - borderGlow * 0.3));
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  }, [])

  // 更新纹理
  useEffect(() => {
    if (material && texture) {
      material.uniforms.uTexture.value = texture
    }
  }, [material, texture])

  // 动画
  useFrame((state, delta) => {
    if (!meshRef.current || !material) return

    const time = state.clock.elapsedTime
    material.uniforms.uTime.value = time

    // 透明度动画 - 只有到达后且不在跃迁中才显示
    const targetOpacity = (!isWarping && hasArrivedAtMemory && currentMemory?.image_data) ? 0.9 : 0
    material.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      material.uniforms.uOpacity.value,
      targetOpacity,
      delta * 3
    )

    // 让全息框面向相机
    if (meshRef.current) {
      meshRef.current.lookAt(camera.position)

      // 位置：在相机前方
      const cameraDir = new THREE.Vector3()
      camera.getWorldDirection(cameraDir)

      meshRef.current.position.copy(camera.position)
      meshRef.current.position.add(cameraDir.multiplyScalar(5))
    }
  })

  if (!currentMemory?.image_data) return null

  return (
    <mesh ref={meshRef} material={material}>
      <planeGeometry args={[3, 2]} />
    </mesh>
  )
}

export default HologramFrame
