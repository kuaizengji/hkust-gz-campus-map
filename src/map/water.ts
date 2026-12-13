import { Box3, Float32BufferAttribute, Frustum, Matrix4 } from 'three'
import type { BufferGeometry, Camera, MeshStandardMaterial } from 'three'

// World-space waves stay attached to the channel when orbiting or zooming.
// Surface normals change without moving the banks or clipping the footbridges.
const ripples = /* glsl */ `
  vec2 p = waterPoint.xy;
  float t = waterTime;
  float pixel = max(length(dFdx(p)), length(dFdy(p)));
  float fine = 1.0 - smoothstep(0.04, 0.21, pixel);
  float swell = 1.0 - smoothstep(0.20, 0.64, pixel);

  vec2 wind = waterNoise(p * 0.47 - t * vec2(0.03, 0.095));
  vec2 q = p + wind * 0.27;
  vec2 wave = waterNoise(q * vec2(0.83, 3.6) - t * vec2(-0.11, 0.64));
  vec2 chop = waterNoise((q + 0.065 * wave) * vec2(2.7, 9.8) - t * vec2(0.22, 1.05));
  vec2 crossWave = sin(q * vec2(4.3, 9.2) + 1.95 * wave + 0.74 * fine * chop - t * 1.72);
  // At grazing angles, keep only broad undulations resolved by the screen.
  vec2 slope = wind * mix(0.118, 0.042, swell) * (1.0 - smoothstep(0.9, 2.0, pixel));
  slope += swell * (0.074 * wave + 0.054 * crossWave) + fine * 0.070 * chop;
  normal = normalize(mat3(viewMatrix) * vec3(slope.x * 0.78, 1.0, slope.y));

  float bank = min(waterPoint.z, waterPoint.w);
  float shallows = 1.0 - smoothstep(0.0, 2.0, bank + slope.x * 1.5);
  float depth = waterNoise(p * 0.095).x;
  diffuseColor.rgb = mix(vec3(0.033, 0.165, 0.177), vec3(0.096, 0.331, 0.26), shallows);
  diffuseColor.rgb *= (1.0 + 0.23 * depth) * (0.62 + 0.38 * smoothstep(0.0, 0.42, bank));
`

const reflections = /* glsl */ `
  float sky = pow(1.0 - clamp(normal.z, 0.0, 1.0), 3.0);
  float crest = dot(slope, normalize(vec2(0.28, 0.94) + 0.45 * vec2(viewMatrix[0][2], viewMatrix[2][2])));
  float glint = smoothstep(0.125, 0.218, crest);
  float lit = smoothstep(0.01, 0.11, reflectedLight.directDiffuse.g);
  outgoingLight += vec3(0.42, 0.68, 0.88) * sky * 0.48;
  outgoingLight += vec3(0.36, 0.74, 0.90) * smoothstep(0.014, 0.149, crest) * 0.103 * (0.24 + 0.76 * lit);
  outgoingLight += vec3(0.84, 0.98, 1.0) * glint * glint * 1.28 * lit;
`

const noise = /* glsl */ `
  vec2 waterHash(vec2 lattice) {
    vec3 p = fract(lattice.xyx * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.xx + p.yz) * p.zy) * 2.0 - 1.0;
  }
  vec2 waterNoise(vec2 p) {
    vec2 a = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(waterHash(a), waterHash(a + vec2(1, 0)), f.x),
               mix(waterHash(a + vec2(0, 1)), waterHash(a + 1.0), f.x), f.y);
  }
`

export function createWater(material: MeshStandardMaterial) {
  const time = { value: 0 }
  material.roughness = 0.47
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = time
    shader.vertexShader = 'varying vec4 waterPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nwaterPoint = vec4(position.xz, uv);',
    )
    shader.fragmentShader = 'varying vec4 waterPoint; uniform float waterTime;\n' + noise + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', ripples)
      .replace('#include <opaque_fragment>', reflections + '\n#include <opaque_fragment>')
  }

  const bounds: Box3[] = []
  const frustum = new Frustum()
  const matrix = new Matrix4()
  function prepare(geometry: BufferGeometry, width?: number) {
    const positions = geometry.getAttribute('position')
    const banks = new Float32Array(positions.count * 2)
    // ribbonGeometry emits (left, right, left), then (right, right, left).
    // Interpolation gives distances in metres. Polygons use deep water.
    if (width) {
      const pair = [0, width, width, 0, 0, width, width, 0, width, 0, 0, width]
      for (let i = 0; i < banks.length; i += pair.length) banks.set(pair, i)
    } else banks.fill(3)
    geometry.setAttribute('uv', new Float32BufferAttribute(banks, 2))
    for (let i = 0; i < positions.array.length; i += 9) {
      bounds.push(new Box3().setFromArray(positions.array.subarray(i, i + 9)))
    }
  }

  function inView(camera: Camera) {
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    return bounds.some(box => frustum.intersectsBox(box))
  }
  return { time, prepare, inView }
}
