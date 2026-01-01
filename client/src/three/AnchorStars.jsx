/**
 * 锚点恒星系统
 *
 * 功能：
 * 1. 根据回忆数量生成 N 颗特殊恒星
 * 2. 当前回忆对应的恒星高亮
 * 3. 绘制光束连接 UI 卡片和恒星
 */

import { useRef, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useMemoryStore, PHASES } from '../stores/memoryStore'

function AnchorStars() {
  const groupRef = useRef()
  const beamRef = useRef()
  const { camera } = useThree()

  const {
    memories,
    currentMemoryIndex,
    phase,
    hasArrivedAtMemory,
    settings
  } = useMemoryStore()

  // 从设置中获取旋转角度
  const rotationX = (settings.nebula_rotation_x ?? 0) * Math.PI / 180
  const rotationY = (settings.nebula_rotation_y ?? 0) * Math.PI / 180
  const rotationZ = (settings.nebula_rotation_z ?? 0) * Math.PI / 180

  // 计算锚点恒星位置（沿螺旋路径均匀分布）
  const anchorPositions = useMemo(() => {
    if (memories.length === 0) return []

    const positions = []
    const startDistance = 12
    const endDistance = 3
    const spiralTurns = 2.5

    for (let i = 0; i < memories.length; i++) {
      const t = (i + 0.5) / memories.length
      const distance = startDistance - (startDistance - endDistance) * t
      const angle = t * spiralTurns * Math.PI * 2

      // 螺旋路径上的位置
      const x = Math.cos(angle) * distance
      const y = Math.sin(angle) * distance
      const z = Math.sin(t * Math.PI) * 2 * (1 - t)

      positions.push(new THREE.Vector3(x, y, z))
    }

    return positions
  }, [memories.length])

  // 创建恒星几何体和材质
  const { geometry, material } = useMemo(() => {
    if (anchorPositions.length === 0) return { geometry: null, material: null }

    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(anchorPositions.length * 3)
    const scales = new Float32Array(anchorPositions.length)
    const indices = new Float32Array(anchorPositions.length)

    anchorPositions.forEach((pos, i) => {
      positions[i * 3] = pos.x
      positions[i * 3 + 1] = pos.y
      positions[i * 3 + 2] = pos.z
      scales[i] = 1.5  // 锚点恒星比普通恒星大
      indices[i] = i
    })

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    geo.setAttribute('aIndex', new THREE.BufferAttribute(indices, 1))

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCurrentIndex: { value: -1 },
        uPointSize: { value: 200 },
        uHighlightColor: { value: new THREE.Color('#ffd700') },
        uNormalColor: { value: new THREE.Color('#ffffff') }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uCurrentIndex;
        uniform float uPointSize;

        attribute float aScale;
        attribute float aIndex;

        varying float vIsActive;
        varying float vPulse;

        void main() {
          vIsActive = (abs(aIndex - uCurrentIndex) < 0.5) ? 1.0 : 0.0;

          // 活跃恒星脉冲效果
          vPulse = vIsActive * sin(uTime * 3.0) * 0.3 + 1.0;

          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

          float size = uPointSize * aScale * vPulse;
          // 活跃恒星更大
          size *= (1.0 + vIsActive * 0.5);

          gl_PointSize = size * (1.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uHighlightColor;
        uniform vec3 uNormalColor;

        varying float vIsActive;
        varying float vPulse;

        void main() {
          vec2 center = gl_PointCoord - 0.5;
          float dist = length(center);

          // 软边缘
          float alpha = 1.0 - smoothstep(0.2, 0.5, dist);
          if (alpha < 0.01) discard;

          // 核心发光
          float glow = exp(-dist * 4.0);

          // 颜色混合
          vec3 color = mix(uNormalColor, uHighlightColor, vIsActive);

          // 活跃恒星更亮
          float brightness = 0.6 + vIsActive * 0.4;

          vec3 finalColor = color * brightness + vec3(1.0) * glow * 0.5;

          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })

    return { geometry: geo, material: mat }
  }, [anchorPositions])

  // 创建光束几何体
  const beamGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    // 光束由多个点组成，形成流动效果
    const segments = 20
    const positions = new Float32Array(segments * 3)
    const progress = new Float32Array(segments)

    for (let i = 0; i < segments; i++) {
      progress[i] = i / (segments - 1)
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1))

    return geo
  }, [])

  // 光束材质
  const beamMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color('#ffd700') }
      },
      vertexShader: `
        attribute float aProgress;
        varying float vProgress;

        void main() {
          vProgress = aProgress;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 8.0 * (1.0 - vProgress * 0.5);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;

        varying float vProgress;

        void main() {
          vec2 center = gl_PointCoord - 0.5;
          float dist = length(center);
          float alpha = 1.0 - smoothstep(0.0, 0.5, dist);

          // 流动效果
          float flow = fract(vProgress - uTime * 0.5);
          float flowAlpha = smoothstep(0.0, 0.3, flow) * smoothstep(1.0, 0.7, flow);

          gl_FragColor = vec4(uColor, alpha * flowAlpha * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  }, [])

  // 动画循环
  useFrame((state, delta) => {
    if (!material || !beamMaterial) return

    const time = state.clock.elapsedTime
    material.uniforms.uTime.value = time
    beamMaterial.uniforms.uTime.value = time

    // 更新当前活跃恒星索引
    if (phase === PHASES.JOURNEY && hasArrivedAtMemory) {
      material.uniforms.uCurrentIndex.value = currentMemoryIndex
      beamMaterial.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        beamMaterial.uniforms.uOpacity.value,
        1,
        delta * 3
      )

      // 更新光束位置
      if (beamGeometry && anchorPositions[currentMemoryIndex]) {
        const starPos = anchorPositions[currentMemoryIndex].clone()

        // 应用星云旋转
        const euler = new THREE.Euler(rotationX, rotationY, rotationZ)
        starPos.applyEuler(euler)

        // 卡片位置（相机前方）
        const cardPos = camera.position.clone()
        const cameraDir = new THREE.Vector3()
        camera.getWorldDirection(cameraDir)
        cardPos.add(cameraDir.multiplyScalar(3))

        // 更新光束顶点
        const positions = beamGeometry.attributes.position.array
        const segments = positions.length / 3

        for (let i = 0; i < segments; i++) {
          const t = i / (segments - 1)
          // 使用贝塞尔曲线使光束更平滑
          const midPoint = new THREE.Vector3().lerpVectors(starPos, cardPos, 0.5)
          midPoint.y += 2  // 中间点抬高

          const p1 = new THREE.Vector3().lerpVectors(starPos, midPoint, t)
          const p2 = new THREE.Vector3().lerpVectors(midPoint, cardPos, t)
          const finalPos = new THREE.Vector3().lerpVectors(p1, p2, t)

          positions[i * 3] = finalPos.x
          positions[i * 3 + 1] = finalPos.y
          positions[i * 3 + 2] = finalPos.z
        }

        beamGeometry.attributes.position.needsUpdate = true
      }
    } else {
      material.uniforms.uCurrentIndex.value = -1
      beamMaterial.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        beamMaterial.uniforms.uOpacity.value,
        0,
        delta * 3
      )
    }
  })

  if (!geometry || !material || anchorPositions.length === 0) return null

  return (
    <>
      {/* 锚点恒星 */}
      <group ref={groupRef} rotation={[rotationX, rotationY, rotationZ]}>
        <points geometry={geometry} material={material} />
      </group>

      {/* 光束连线 */}
      <points ref={beamRef} geometry={beamGeometry} material={beamMaterial} />
    </>
  )
}

export default AnchorStars
