// Motor de render: WebGL com tone mapping ACES, sombras suaves, oclusão de ambiente (GTAO), profundidade de campo (Bokeh),
// brilho leve nas luzes práticas (Bloom) e um passe de cor (lift/gain, vinheta, grão). Presets de qualidade para render e celular.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const QUALIDADE = {
  render: { w: 1080, h: 1920, ao: true, dof: true, bloom: true, sombras: 2048, pr: 1 },
  celular: { w: 540, h: 960, ao: false, dof: false, bloom: false, sombras: 512, pr: 1 },
};
const Grade = {
  uniforms: { tDiffuse: { value: null }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, vinheta: { value: 0.35 }, grao: { value: 0.035 }, tempo: { value: 0 }, fade: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 lift; uniform vec3 gain; uniform float vinheta, grao, tempo, fade; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + tempo*37.0) * 43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; c = c*gain + lift*(1.0-c);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, 1.08);                       // leve saturação
      vec2 d = vUv-0.5; d.x *= 0.62; c *= 1.0 - vinheta*smoothstep(0.2, 0.75, length(d)*1.6);       // vinheta
      c += (h(vUv*vec2(1080.0,1920.0)) - 0.5) * grao;                                               // grão de filme
      gl_FragColor = vec4(c*(1.0-fade), 1.0); }`,
};
export function criarMotor(q = QUALIDADE.render) {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(q.pr); R.setSize(q.w, q.h); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
  const composers = new Map();
  function composerPara(cena, cam) {
    if (composers.has(cena)) return composers.get(cena);
    const c = new EffectComposer(R); c.setSize(q.w, q.h); c.addPass(new RenderPass(cena, cam));
    let ao = null, dof = null; if (q.ao) { ao = new GTAOPass(cena, cam, q.w / 2, q.h / 2); ao.blendIntensity = 0.85; ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.6, thickness: 1.2, scale: 1 }); c.addPass(ao); }
    if (q.dof) { dof = new BokehPass(cena, cam, { focus: 2, aperture: 0.004, maxblur: 0.006 }); c.addPass(dof); }
    if (q.bloom) c.addPass(new UnrealBloomPass(new THREE.Vector2(q.w / 2, q.h / 2), 0.25, 0.5, 0.92));
    c.addPass(new OutputPass()); const gr = new ShaderPass(Grade); c.addPass(gr);
    const o = { c, ao, dof, gr }; composers.set(cena, o); return o;
  }
  return { R, env, q, composerPara };
}
