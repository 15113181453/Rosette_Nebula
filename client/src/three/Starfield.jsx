/**
 * 星空背景组件
 *
 * 使用 InstancedMesh 渲染大量星星
 * 实现闪烁动画效果
 */

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const STAR_COUNT = 8000

function Starfield() {
  const meshRef = useRef()
  const materialRef = useRef()

  // 生成星星位置和属性
  const { positions, colors, scales, phases } = useMemo(() => {
    const positions = new Float32Array(STAR_COUNT * 3)
    const colors = new Float32Array(STAR_COUNT * 3)
    const scales = new Float32Array(STAR_COUNT)
    const phases = new Float32Array(STAR_COUNT)  // 闪烁相位

    for (let i = 0; i < STAR_COUNT; i++) {
      // 球形分布
      const radius = 80 + Math.random() * 120  // 80-200 范围
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = radius * Math.cos(phi)

      // 颜色：白色为主，少量蓝色和黄色
      const colorType = Math.random()
      if (colorType < 0.7) {
        // 白色
        colors[i * 3] = 1
        colors[i * 3 + 1] = 1
        colors[i * 3 + 2] = 1
      } else if (colorType < 0.85) {
        // 淡蓝色
        colors[i * 3] = 0.8
        colors[i * 3 + 1] = 0.9
        colors[i * 3 + 2] = 1
      } else {
        // 淡黄色
        colors[i * 3] = 1
        colors[i * 3 + 1] = 0.95
        colors[i * 3 + 2] = 0.8
      }

      // 大小：大部分很小，少数较大
      scales[i] = Math.random() < 0.95 ? 0.5 + Math.random() * 1 : 1.5 + Math.random() * 1.5

      // 闪烁相位
      phases[i] = Math.random() * Math.PI * 2
    }

    return { positions, colors, scales, phases }
  }, [])

  // 创建几何体
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    return geo
  }, [positions, colors, scales, phases])

  // 着色器材质
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 1 }
      },
      vertexShader: `
        attribute float aScale;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vPhase;

        void main() {
          vColor = color;
          vPhase = aPhase;

          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aScale * (200.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vPhase;

        void main() {
          // 圆形点
          vec2 center = gl_PointCoord - 0.5;
          float dist = length(center);
          if (dist > 0.5) discard;

          // 软边缘
          float alpha = 1.0 - smoothstep(0.3, 0.5, dist);

          // 闪烁效果
          float twinkle = 0.7 + 0.3 * sin(uTime * 2.0 + vPhase * 10.0);

          gl_FragColor = vec4(vColor * twinkle, alpha * uOpacity);
        }
      `,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  }, [])

  // 动画
  useFrame((state) => {
    if (material) {
      material.uniforms.uTime.value = state.clock.elapsedTime
    }
  })

  return (
    <points ref={meshRef} geometry={geometry} material={material} />
  )
}

export default Starfield
