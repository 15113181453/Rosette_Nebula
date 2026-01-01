// 冲击波片段着色器
// 实现超新星爆炸的冲击波折射效果

uniform float uTime;
uniform float uProgress;      // 冲击波扩散进度 0-1
uniform float uIntensity;     // 折射强度
uniform sampler2D tDiffuse;   // 场景纹理
uniform vec2 uResolution;

varying vec2 vUv;

void main() {
  vec2 center = vec2(0.5);
  vec2 dir = vUv - center;
  float dist = length(dir);

  // 冲击波环的位置和宽度
  float ringRadius = uProgress * 0.7;  // 环的半径随进度扩大
  float ringWidth = 0.05 + uProgress * 0.1;  // 环的宽度

  // 计算到环的距离
  float ringDist = abs(dist - ringRadius);

  // 环内的折射强度
  float refraction = smoothstep(ringWidth, 0.0, ringDist) * uIntensity;

  // 折射方向：向外推
  vec2 refractDir = normalize(dir) * refraction;

  // 采样折射后的位置
  vec2 refractedUv = vUv + refractDir * 0.1;

  // 边界检查
  refractedUv = clamp(refractedUv, 0.0, 1.0);

  // 采样场景
  vec4 color = texture2D(tDiffuse, refractedUv);

  // 冲击波边缘发光
  float edgeGlow = smoothstep(ringWidth * 1.5, 0.0, ringDist) * (1.0 - uProgress);
  vec3 glowColor = vec3(1.0, 0.8, 0.6);  // 暖白色

  color.rgb += glowColor * edgeGlow * 0.5;

  // 中心闪光（爆炸初期）
  float centerFlash = (1.0 - uProgress) * exp(-dist * 10.0);
  color.rgb += vec3(1.0) * centerFlash;

  gl_FragColor = color;
}
