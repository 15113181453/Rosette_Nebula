// 全息投影顶点着色器
// 处理波浪扭曲变形

uniform float uTime;
uniform float uWaveIntensity;

varying vec2 vUv;

void main() {
  vUv = uv;

  // 波浪扭曲顶点位置
  vec3 pos = position;
  pos.z += sin(uv.x * 10.0 + uTime * 2.0) * uWaveIntensity;
  pos.z += sin(uv.y * 8.0 + uTime * 1.5) * uWaveIntensity * 0.5;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
