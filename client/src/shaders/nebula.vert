// 星云粒子顶点着色器
// 处理粒子位置、大小和呼吸动画

uniform float uTime;
uniform float uBreathIntensity;
uniform float uPointSize;

attribute float aScale;
attribute vec3 aColor;

varying vec3 vColor;
varying float vDistance;

void main() {
  vColor = aColor;

  // 计算到中心的距离
  vDistance = length(position.xy);

  // 呼吸律动：基于时间和位置的正弦波
  float breath = 1.0 + uBreathIntensity * sin(uTime * 0.5 + vDistance * 0.3);

  // 应用变换
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

  // 点大小：基础大小 * 缩放 * 呼吸 * 距离衰减
  gl_PointSize = uPointSize * aScale * breath * (300.0 / -mvPosition.z);

  gl_Position = projectionMatrix * mvPosition;
}
