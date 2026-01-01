// 星云粒子片段着色器
// 处理粒子颜色、发光和闪烁效果

uniform float uTime;
uniform float uGlowIntensity;
uniform float uOpacity;

varying vec3 vColor;
varying float vDistance;

void main() {
  // 计算到点中心的距离（gl_PointCoord 范围 0-1）
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);

  // 软边缘衰减：创建圆形粒子
  float alpha = 1.0 - smoothstep(0.3, 0.5, dist);

  // 丢弃完全透明的片段
  if (alpha < 0.01) discard;

  // 核心发光效果
  float glow = exp(-dist * 3.0) * uGlowIntensity;

  // 颜色闪烁：基于时间和距离的微小变化
  float flicker = 0.9 + 0.1 * sin(uTime * 2.0 + vDistance * 10.0);

  // 最终颜色：基础颜色 + 发光
  vec3 finalColor = vColor * flicker + vec3(1.0) * glow * 0.5;

  gl_FragColor = vec4(finalColor, alpha * uOpacity);
}
