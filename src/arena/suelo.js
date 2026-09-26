import * as THREE from 'three';
import { GLSL_RUIDO } from './ruido.js';

const APOTEMA_PISO = 14.5;
const APOTEMA_BORDE = 15.65;
const APOTEMA_FOSO = 17.9;
const ALTURA_LAVA = -0.3;

const GLSL_VORONOI = /* glsl */ `
float bordeVoronoi(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  vec2 mg = vec2(0.0);
  vec2 mr = vec2(0.0);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 r = g + hash22(n + g) - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        mr = r;
        mg = g;
      }
    }
  }
  md = 8.0;
  for (int j = -2; j <= 2; j++) {
    for (int i = -2; i <= 2; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 r = g + hash22(n + g) - f;
      if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
    }
  }
  return md;
}
`;

const octagono = (apotema) => {
  const radio = apotema / Math.cos(Math.PI / 8);
  const puntos = [];
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 8 + (k * Math.PI) / 4;
    puntos.push(new THREE.Vector2(Math.cos(a) * radio, Math.sin(a) * radio));
  }
  return puntos;
};

const anillo = (exterior, interior) => {
  const forma = new THREE.Shape(octagono(exterior));
  forma.holes.push(new THREE.Path(octagono(interior)));
  return forma;
};

const inyectarMundo = (shader, tiempo, declaraciones = '') => {
  shader.uniforms.uTiempo = tiempo;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
    .replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    );
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <common>',
    `#include <common>\nuniform float uTiempo;\nvarying vec3 vMundo;\n${GLSL_RUIDO}\n${declaraciones}`,
  );
};

const crearPiso = (tiempo) => {
  const geometria = new THREE.ShapeGeometry(new THREE.Shape(octagono(APOTEMA_PISO + 0.1)));
  geometria.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({ color: 0x9c6e76, roughness: 0.78, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    inyectarMundo(shader, tiempo, GLSL_VORONOI);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec2 p = vMundo.xz;
vec2 pp = floor(p * 10.0 + 0.5) / 10.0;
vec2 w = vec2(fbm(pp * 0.3 + 1.7), fbm(pp * 0.3 + 8.3)) - 0.5;
vec2 w2 = vec2(ruido(pp * 1.3), ruido(pp * 1.3 + 5.3)) - 0.5;
float g1 = bordeVoronoi(pp * 0.3 + w * 0.6 + w2 * 0.06) / 0.3;
float g2 = bordeVoronoi(pp * 0.55 + w * 0.8 + w2 * 0.08 + 3.0) / 0.55;
float m1 = smoothstep(0.22, 0.36, fbm(pp * 0.15 + 21.0));
float m2 = smoothstep(0.55, 0.65, fbm(pp * 0.2 + 4.0));
float linea = max((1.0 - smoothstep(0.035, 0.075, g1)) * m1, (1.0 - smoothstep(0.025, 0.055, g2)) * m2 * 0.8);
float halo = exp(-g1 * 3.0) * m1 + exp(-g2 * 4.0) * m2 * 0.5;
float flujo = 0.55 + 0.45 * ruido(pp * 0.35 + vec2(uTiempo * 0.35, -uTiempo * 0.22));
float latido = 0.82 + 0.18 * sin(uTiempo * 2.1 + fbm(pp * 0.25) * 12.0);
float fuerza = flujo * latido;

vec2 celda = floor(p + 0.5);
vec2 f = p + 0.5 - celda;
float h = hash12(celda * 1.37 + 0.5);
vec2 q = floor(p * 8.0) / 8.0;
float manchas = fbm(q * 0.3 + 11.0);
float tono = mix(0.5, 1.0, smoothstep(0.34, 0.62, manchas)) * (0.88 + 0.18 * h);
float bt = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
float junta = mix(0.7, 1.0, smoothstep(0.0, 0.035, bt));
vec2 e = abs(f - 0.5);
float punto = 1.0 - smoothstep(0.075, 0.115, (0.5 - e.x) + (0.5 - e.y));
float apo = max(max(abs(p.x), abs(p.y)), (abs(p.x) + abs(p.y)) * 0.70710678);
float sombra = mix(0.45, 1.0, smoothstep(0.0, 1.5, ${APOTEMA_PISO.toFixed(2)} - apo));
diffuseColor.rgb *= tono * junta * (1.0 - 0.85 * punto) * sombra * (1.0 - linea);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += colorLava(0.44 + 0.22 * fuerza) * (linea * 1.35 + halo * 0.06) * fuerza;`,
      );
  };

  return new THREE.Mesh(geometria, material);
};

const crearBorde = (tiempo) => {
  const geometria = new THREE.ExtrudeGeometry(anillo(APOTEMA_BORDE, APOTEMA_PISO - 0.05), {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geometria.rotateX(-Math.PI / 2);
  geometria.translate(0, -0.14, 0);

  const largo = (2 * ((APOTEMA_PISO + APOTEMA_BORDE) / 2) * Math.tan(Math.PI / 8)) / 11;
  const media = (APOTEMA_PISO + APOTEMA_BORDE) * Math.tan(Math.PI / 8) * 0.5;

  const material = new THREE.MeshStandardMaterial({ color: 0xc4acac, roughness: 0.72, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    inyectarMundo(shader, tiempo);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
vec2 p = vMundo.xz;
float ang = atan(p.y, p.x);
float sector = floor(ang / 0.78539816 + 0.5);
float a = sector * 0.78539816;
vec2 tng = vec2(-sin(a), cos(a));
float t = (dot(p, tng) + ${media.toFixed(4)}) / ${largo.toFixed(4)};
float losa = floor(t);
float fs = fract(t);
float junta = smoothstep(0.0, 0.03, min(fs, 1.0 - fs));
float m1 = abs(dot(p, vec2(-sin(a + 0.3926991), cos(a + 0.3926991))));
float m2 = abs(dot(p, vec2(-sin(a - 0.3926991), cos(a - 0.3926991))));
float inglete = smoothstep(0.0, 0.04, min(m1, m2));
float h = hash12(vec2(sector * 3.1 + 1.0, losa + 0.5));
float moteado = 0.9 + 0.16 * ruido(p * 7.0 + vMundo.y * 3.0) - 0.14 * step(0.8, ruido(p * 14.0 + 3.0));
diffuseColor.rgb *= (0.84 + 0.26 * h) * mix(0.35, 1.0, junta * inglete) * moteado;`,
    );
  };

  return new THREE.Mesh(geometria, material);
};

const crearMaterialLava = (tiempo, { escala = 5, brillo = 1 } = {}) =>
  new THREE.ShaderMaterial({
    uniforms: { uTiempo: tiempo, uBrillo: { value: brillo }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec3 vMundo;
      void main() {
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        vMundo = mundo.xyz;
        vec4 mvPosition = viewMatrix * mundo;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTiempo;
      uniform float uBrillo;
      varying vec3 vMundo;
      #include <fog_pars_fragment>
      ${GLSL_RUIDO}
      void main() {
        vec2 p = vMundo.xz;
        vec2 q = floor(p * ${escala.toFixed(1)}) / ${escala.toFixed(1)};
        float n1 = fbm(q * 0.55 + vec2(uTiempo * 0.1, -uTiempo * 0.07));
        float n2 = fbm(q * 1.6 - vec2(uTiempo * 0.18, uTiempo * 0.13));
        float t = smoothstep(0.3, 0.78, n1 * 0.65 + n2 * 0.5);
        vec2 g = fract(p / 0.75);
        float b = min(min(g.x, 1.0 - g.x), min(g.y, 1.0 - g.y));
        float rejilla = 1.0 - smoothstep(0.0, 0.06, b);
        vec3 color = colorLava(0.35 + 0.55 * t) * (0.85 + 0.35 * t) * uBrillo;
        color *= 1.0 - 0.45 * rejilla;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    fog: true,
  });

const crearFoso = (tiempo) => {
  const geometria = new THREE.ShapeGeometry(anillo(APOTEMA_FOSO, APOTEMA_PISO));
  geometria.rotateX(-Math.PI / 2);
  geometria.translate(0, ALTURA_LAVA, 0);
  return new THREE.Mesh(geometria, crearMaterialLava(tiempo));
};

export const crearSuelo = (tiempo) => {
  const grupo = new THREE.Group();
  grupo.add(crearPiso(tiempo), crearBorde(tiempo), crearFoso(tiempo));
  return grupo;
};
