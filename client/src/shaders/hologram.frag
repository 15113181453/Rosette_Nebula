// 全息投影片段着色器
// 实现波浪扭曲、扫描线和金色流光边框效果

uniform float uTime;
uniform sampler2D uTexture;
uniform float uOpacity;
uniform vec3 uBorderColor;
uniform float uBorderWidth;
uniform float uWaveIntensity;
uniform float uScanlineSpeed;

varying vec2 vUv;

void main() {
  // 波浪扭曲 UV
  vec2 distortedUv = vUv;
  distortedUv.x += sin(vUv.y * 10.0 + uTime * 2.0) * uWaveIntensity;
  distortedUv.y += sin(vUv.x * 8.0 + uTime * 1.5) * uWaveIntensity * 0.5;

  // 图片采样
  vec4 texColor = texture2D(uTexture, distortedUv);

  // 扫描线效果
  float scanline = sin(vUv.y * 200.0 + uTime * uScanlineSpeed) * 0.03;
  texColor.rgb += scanline;

  // 计算到边框的距离
  float borderDist = min(
    min(vUv.x, 1.0 - vUv.x),
    min(vUv.y, 1.0 - vUv.y)
  );

  // 流光动画：沿边框移动的高光
  float flowOffset = uTime * 0.5;
  float flowPattern = sin((vUv.x + vUv.y) * 20.0 + flowOffset) * 0.5 + 0.5;

  // 边框发光
  float borderGlow = smoothstep(uBorderWidth, 0.0, borderDist);
  vec3 borderColor = uBorderColor * (1.0 + flowPattern * 0.5);

  // 混合图片和边框
  vec3 finalColor = mix(texColor.rgb, borderColor, borderGlow * 0.8);

  // 全息闪烁效果
  float flicker = 0.95 + 0.05 * sin(uTime * 10.0);

  // 边缘透明度降低
  float edgeAlpha = 1.0 - borderGlow * 0.3;

  gl_FragColor = vec4(finalColor * flicker, uOpacity * edgeAlpha * texColor.a);
}
