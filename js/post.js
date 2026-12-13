import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/**
 * Clamp HDR values (and drop NaN/Inf) before bloom. Without this, one razor-sharp specular
 * highlight can overflow the half-float buffer and the bloom spreads it over the whole screen.
 */
export function makeClampPass(max = 12) {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uMax: { value: max } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uMax; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        if (isnan(c.r) || isnan(c.g) || isnan(c.b) || isinf(c.r) || isinf(c.g) || isinf(c.b)) c.rgb = vec3(0.0);
        gl_FragColor = vec4(min(c.rgb, vec3(uMax)), c.a);
      }`,
  });
}
