import * as THREE from 'three';
import { GLSL_RUIDO, crearAzar, ruido2 } from './ruido.js';
import { Voxeles, V } from './voxeles.js';
import { geometriaCascada } from './lava.js';
import { soloEmisivo } from './brillo.js';

export const ALTURA_NUBES = -12;

const VOLCAN = { x: 18.6, z: -54.6, base: -27.2, cima: -15.0, radio: 17 };

export const alturaNubes = (x, z) => ALTURA_NUBES - 0.55 * Math.min(40, Math.max(0, Math.hypot(x, z) - 30));

const ROCAS = [
  { x: -20.5, y: -9, z: -38.5, tamano: 4, cascada: true },
  { x: -22.4, y: -11, z: -32.3, tamano: 2, cascada: true },
  { x: -15.8, y: -7, z: -29.6, tamano: 1 },
  { x: -3.5, y: -7, z: -39.8, tamano: 1 },
  { x: 1.9, y: -8, z: -36.7, tamano: 2, cascada: true },
  { x: 4.2, y: -8, z: -37.5, tamano: 1 },
  { x: 7.9, y: -7, z: -32.3, tamano: 2, cascada: true },
  { x: 21.1, y: -8, z: -31.8, tamano: 4, cascada: true },
  { x: 22.6, y: -9, z: -25.9, tamano: 2, cascada: true },
  { x: -25.8, y: -11, z: -37.6, tamano: 1 },
  { x: -24.4, y: -12, z: -27.2, tamano: 1 },
  { x: -17.8, y: -6, z: 12.2, tamano: 1 },
  { x: -16.4, y: -8, z: 16.4, tamano: 3, cascada: true },
  { x: -10.2, y: -9, z: 19.6, tamano: 1 },
  { x: -14.2, y: -11, z: 21.0, tamano: 3, cascada: true },
  { x: -6.7, y: -12, z: 22.2, tamano: 2, cascada: true },
  { x: 8.6, y: -11, z: 21.6, tamano: 3, cascada: true },
  { x: 15.6, y: -9, z: 18.6, tamano: 3, cascada: true },
  { x: 16.6, y: -7, z: 13.6, tamano: 1 },
  { x: 19.6, y: -6, z: 6.2, tamano: 1 },
  { x: 32.0, y: -8, z: -8.0, tamano: 3, cascada: true },
  { x: 36.0, y: -11, z: 10.0, tamano: 2 },
  { x: -34.0, y: -7, z: -10.0, tamano: 3, cascada: true },
  { x: -38.0, y: -12, z: 8.0, tamano: 2 },
  { x: 28.0, y: -10, z: 30.0, tamano: 3 },
  { x: -28.0, y: -11, z: 32.0, tamano: 3, cascada: true },
  { x: 2.0, y: -13, z: 36.0, tamano: 2 },
];

const crearMaterialNubes = (tiempo) =>
  new THREE.ShaderMaterial({
    uniforms: { uTiempo: tiempo, uSoloEmisivo: soloEmisivo, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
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
      uniform float uSoloEmisivo;
      varying vec3 vMundo;
      #include <fog_pars_fragment>
      ${GLSL_RUIDO}
      float bulto(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        float h = 0.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = hash22(i + g);
            vec2 r = g + 0.15 + o * 0.7 - f;
            float radio = 0.55 + 0.35 * hash12(i + g + 17.0);
            h = max(h, sqrt(max(0.0, 1.0 - dot(r, r) / (radio * radio))) * radio);
          }
        }
        return h;
      }
      float nubes(vec2 p) {
        vec2 w = vec2(fbm(p * 0.35 + 1.3), fbm(p * 0.35 + 7.1)) - 0.5;
        p += w * 1.1;
        return bulto(p) * 0.62 + bulto(p * 2.3 + 5.2) * 0.26 + bulto(p * 5.3 + 1.7) * 0.1;
      }
      void main() {
        vec2 p = vMundo.xz / 7.0 + vec2(uTiempo * 0.012, uTiempo * 0.005);
        float h = nubes(p);
        float e = 0.03;
        vec3 n = normalize(vec3((h - nubes(p + vec2(e, 0.0))) / e, 2.2, (h - nubes(p + vec2(0.0, e))) / e));
        float luz = max(dot(n, normalize(vec3(-0.45, 0.75, 0.55))), 0.0);
        float alto = smoothstep(0.15, 0.75, h);
        vec3 sombra = vec3(0.07, 0.018, 0.04);
        vec3 medio = vec3(0.38, 0.06, 0.1);
        vec3 claro = vec3(1.0, 0.2, 0.12);
        vec3 color = mix(sombra, medio, alto);
        color = mix(color, claro, pow(luz, 3.0) * alto);
        color += vec3(0.7, 0.2, 0.04) * pow(luz, 8.0) * alto;
        float d = length(vMundo.xz - vec2(0.0, 6.0));
        color += vec3(1.0, 0.24, 0.05) * exp(-d / 24.0) * 0.4 * (0.35 + 0.65 * alto);
        float dv = length(vMundo.xz - vec2(${VOLCAN.x.toFixed(1)}, ${VOLCAN.z.toFixed(1)}));
        color += vec3(1.0, 0.24, 0.05) * exp(-dv / 26.0) * 0.4 * (0.35 + 0.65 * alto);
        gl_FragColor = vec4(color * (1.0 - uSoloEmisivo), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    fog: true,
    side: THREE.DoubleSide,
  });

const geometriaCuenco = () => {
  const radios = [0, 8, 16, 24, 30, 36, 44, 54, 66, 80, 100, 130, 170, 230, 320, 450, 650];
  const segmentos = 96;
  const posiciones = [];
  const indices = [];
  for (const r of radios) {
    for (let s = 0; s <= segmentos; s++) {
      const a = (s / segmentos) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      posiciones.push(x, alturaNubes(x, z), z);
    }
  }
  for (let anillo = 0; anillo < radios.length - 1; anillo++) {
    for (let s = 0; s < segmentos; s++) {
      const a = anillo * (segmentos + 1) + s;
      const b = a + segmentos + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geometria.setIndex(indices);
  return geometria;
};

const texturaNube = () => {
  const lienzo = document.createElement('canvas');
  lienzo.width = 128;
  lienzo.height = 128;
  const ctx = lienzo.getContext('2d');
  const azar = crearAzar(7);
  for (let n = 0; n < 16; n++) {
    const x = 26 + azar() * 76;
    const y = 50 + azar() * 40 - (Math.abs(x - 64) < 24 ? 16 : 0);
    const r = 14 + azar() * 20;
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(165,165,165,0.8)');
    g.addColorStop(1, 'rgba(100,100,100,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
};

const texturaBrillo = () => {
  const lienzo = document.createElement('canvas');
  lienzo.width = 64;
  lienzo.height = 64;
  const ctx = lienzo.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(lienzo);
};

const crearVolcan = (tiempo) => {
  const alto = VOLCAN.cima - VOLCAN.base;
  const perfil = [
    [1.45, -0.9],
    [1, 0],
    [0.86, 0.1],
    [0.74, 0.2],
    [0.63, 0.3],
    [0.53, 0.4],
    [0.44, 0.5],
    [0.36, 0.6],
    [0.29, 0.7],
    [0.23, 0.8],
    [0.18, 0.9],
    [0.15, 1],
    [0.12, 0.97],
    [0.08, 0.9],
    [0, 0.87],
  ].map(([r, y]) => new THREE.Vector2(r * VOLCAN.radio, VOLCAN.base + y * alto));
  const geometria = new THREE.LatheGeometry(perfil, 96);
  const posiciones = geometria.attributes.position;
  const v = new THREE.Vector3();
  for (let n = 0; n < posiciones.count; n++) {
    v.fromBufferAttribute(posiciones, n);
    const angulo = Math.atan2(v.z, v.x);
    const radio = Math.hypot(v.x, v.z);
    if (radio < 0.01) continue;
    const altura = (VOLCAN.cima - v.y) / (VOLCAN.cima - VOLCAN.base);
    const crestas = 0.2 * Math.pow(Math.abs(Math.sin(angulo * 7 + ruido2(angulo * 2, v.y * 0.15, 5) * 3)), 0.5);
    const factor = 1 + (crestas + 0.3 * (ruido2(angulo * 6, v.y * 0.5, 9) - 0.5)) * Math.min(1, altura * 2.5);
    v.x *= factor;
    v.z *= factor;
    v.y += (ruido2(angulo * 6, v.y * 0.3, 2) - 0.5) * 0.9 * Math.min(1, altura * 3);
    posiciones.setXYZ(n, v.x, v.y, v.z);
  }
  geometria.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({ color: 0x6a444a, roughness: 0.95, flatShading: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTiempo = tiempo;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uTiempo;\nvarying vec3 vLocal;\n${GLSL_RUIDO}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float ang = atan(vLocal.z, vLocal.x);
float r = length(vLocal.xz);
float prof = ${VOLCAN.cima.toFixed(2)} - vLocal.y;
float rios = 0.0;
for (int i = 0; i < 11; i++) {
  float fi = float(i);
  float a0 = fi * 0.571 + 0.3 * hash12(vec2(fi, 3.0));
  float a = a0 + 0.22 * sin(prof * 0.28 + fi * 2.1) + 0.07 * sin(prof * 1.3 + fi);
  float d = abs(atan(sin(ang - a), cos(ang - a))) * r;
  float ancho = 0.16 + 0.03 * prof;
  float largo = 1.0 - smoothstep(9.0 + 13.0 * hash12(vec2(fi, 7.0)), 11.0 + 13.0 * hash12(vec2(fi, 7.0)), prof);
  rios = max(rios, (1.0 - smoothstep(ancho * 0.3, ancho, d)) * largo);
}
float flujo = 0.65 + 0.35 * sin(prof * 1.6 - uTiempo * 2.4 + ang * 3.0);
float crater = (1.0 - smoothstep(${(VOLCAN.radio * 0.05).toFixed(2)}, ${(VOLCAN.radio * 0.13).toFixed(2)}, r)) * (1.0 - smoothstep(1.0, 3.0, prof));
float resplandor = exp(-prof * 0.35) * 0.35;
totalEmissiveRadiance += colorLava(0.62 + 0.3 * flujo) * rios * 1.6 * flujo + colorLava(0.95) * crater * 1.8 + colorLava(0.5) * resplandor;
diffuseColor.rgb *= 1.0 - rios * 0.8;`,
      );
  };

  const malla = new THREE.Mesh(geometria, material);
  malla.position.set(VOLCAN.x, 0, VOLCAN.z);
  return malla;
};

const crearMontes = () => {
  const grupo = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: 0x3e1c22, roughness: 1, flatShading: true });
  for (const [x, z, alto, radio, semilla] of [
    [6, -74, 8, 14, 1],
    [40, -68, 10, 13, 2],
    [56, -84, 9, 14, 3],
    [-30, -80, 7, 14, 4],
    [-70, 10, 12, 14, 5],
    [72, 18, 11, 14, 6],
  ]) {
    const perfil = [];
    for (let s = 0; s <= 8; s++) {
      const t = s / 8;
      perfil.push(new THREE.Vector2(radio * Math.pow(1 - t, 1.3) + (s === 8 ? 0 : 0.2), -6 + t * (alto + 6)));
    }
    const geometria = new THREE.LatheGeometry(perfil, 40);
    const posiciones = geometria.attributes.position;
    const v = new THREE.Vector3();
    for (let n = 0; n < posiciones.count; n++) {
      v.fromBufferAttribute(posiciones, n);
      const angulo = Math.atan2(v.z, v.x);
      const crestas = 0.2 * Math.pow(Math.abs(Math.sin(angulo * 4 + ruido2(angulo * 2, v.y * 0.2, semilla) * 3)), 0.6);
      const factor = 1 + crestas + 0.25 * (ruido2(angulo * 5, v.y * 0.35, semilla + 7) - 0.5);
      posiciones.setXYZ(n, v.x * factor, v.y + (ruido2(angulo * 7, v.y * 0.4, semilla) - 0.5) * 1.4, v.z * factor);
    }
    geometria.computeVertexNormals();
    const monte = new THREE.Mesh(geometria, material);
    monte.position.set(x, alturaNubes(x, z) - 2, z);
    grupo.add(monte);
  }
  return grupo;
};

const generarRoca = (tamano, azar) => {
  const vox = new Voxeles();
  const bloques = 2 + tamano;
  let frente = 0;
  for (let b = 0; b < bloques; b++) {
    const principal = b === 0;
    const lado = principal ? Math.min(3, tamano + 1) : 2 + Math.floor(azar() * 2);
    const ci = principal ? -Math.floor(lado / 2) : Math.round((azar() * 2 - 1) * tamano) - 1;
    const ck = principal ? -Math.floor(lado / 2) : Math.round((azar() * 2 - 1) * tamano) - 1;
    const arriba = principal ? 1 + (tamano > 2 ? 1 : 0) : Math.floor(azar() * 2);
    const abajo = -1 - Math.round((principal ? 0.75 : 0.3 + azar() * 0.45) * (tamano * 1.1 + 1));
    for (let i = ci; i < ci + lado; i++) {
      for (let k = ck; k < ck + lado; k++) {
        vox.columna(i, k, abajo - (azar() < 0.35 ? 1 + Math.floor(azar() * 2) : 0), arriba - (azar() < 0.25 ? 1 : 0));
        if (i >= -1 && i <= 0) frente = Math.max(frente, k + 1);
      }
    }
  }
  return { vox, frente };
};

const crearRocas = (material, materialCascada) => {
  const grupo = new THREE.Group();
  const azar = crearAzar(1337);
  const rocas = ROCAS.map((roca, n) => {
    const { vox, frente } = generarRoca(roca.tamano, azar);
    const malla = new THREE.Mesh(vox.geometria(new THREE.Color(0x76626a), [0, 0, 0]), material);
    const pieza = new THREE.Group();
    pieza.add(malla);
    if (roca.cascada) {
      const ancho = roca.tamano > 2 ? 2 * V : V;
      const cascada = new THREE.Mesh(geometriaCascada(ancho - 0.1, roca.tamano * 2.4 + 5, n * 0.61), materialCascada);
      cascada.position.set(roca.tamano > 2 ? 0 : -V / 2, 0.6, frente * V - 0.2);
      pieza.add(cascada);
    }
    pieza.position.set(roca.x, roca.y, roca.z);
    grupo.add(pieza);
    return { pieza, y: roca.y, fase: n * 1.3 };
  });

  const actualizar = (t) => {
    for (const r of rocas) r.pieza.position.y = r.y + Math.sin(t * 0.45 + r.fase) * 0.35;
  };

  return { grupo, actualizar };
};

const crearBrumas = () => {
  const grupo = new THREE.Group();
  const textura = texturaNube();
  const azar = crearAzar(99);
  const puntos = [];
  for (let n = 0; n < 34; n++) {
    const angulo = azar() * Math.PI * 2;
    const radio = 14 + azar() * 32;
    const x = Math.cos(angulo) * radio;
    const z = Math.sin(angulo) * radio * 0.8 + 6;
    puntos.push([x, alturaNubes(x, z) + 0.5 + azar() * 3, z, 9 + azar() * 12]);
  }
  for (const [x, z] of [
    [-12, 21],
    [-4, 23],
    [2, 23],
    [12, 19],
    [18, 15],
    [-17, 16],
  ]) puntos.push([x, ALTURA_NUBES + 1, z, 8]);
  for (let n = 0; n < 22; n++) {
    const angulo = -Math.PI * (0.05 + azar() * 0.9) + (n % 4 === 0 ? Math.PI : 0);
    const radio = 62 + azar() * 80;
    const x = Math.cos(angulo) * radio;
    const z = Math.sin(angulo) * radio;
    const tamano = 26 + azar() * 34;
    puntos.push([x, alturaNubes(x, z) + tamano * 0.12, z, tamano]);
  }

  const cerca = new THREE.Color(0.95, 0.2, 0.08);
  const medio = new THREE.Color(0.7, 0.1, 0.08);
  const lejos = new THREE.Color(0.62, 0.11, 0.1);
  const brumas = puntos.map(([x, y, z, tamano], n) => {
    const distancia = Math.hypot(x, z - 6);
    const material = new THREE.SpriteMaterial({
      map: textura,
      color: distancia < 26 ? cerca : distancia < 55 ? medio : lejos,
      transparent: true,
      opacity: distancia < 55 ? 0.85 : 0.95,
      depthWrite: false,
      fog: true,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(tamano, tamano * 0.62, 1);
    grupo.add(sprite);
    return { sprite, x, fase: n * 0.7 };
  });

  const actualizar = (t) => {
    for (const b of brumas) b.sprite.position.x = b.x + Math.sin(t * 0.05 + b.fase) * 2.5;
  };

  return { grupo, actualizar };
};

const crearErupcion = (tiempo) => {
  const grupo = new THREE.Group();
  const cima = new THREE.Vector3(VOLCAN.x, VOLCAN.cima + 0.4, VOLCAN.z);
  const brillo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texturaBrillo(),
      color: new THREE.Color(0.9, 0.34, 0.08),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  brillo.position.copy(cima).add(new THREE.Vector3(0, 3.2, 0));
  brillo.scale.set(11, 9, 1);
  grupo.add(brillo);

  const cantidad = 220;
  const semillas = new Float32Array(cantidad * 4);
  const azar = crearAzar(4242);
  for (let n = 0; n < cantidad * 4; n++) semillas[n] = azar();
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cantidad * 3), 3));
  geometria.setAttribute('aSemilla', new THREE.Float32BufferAttribute(semillas, 4));
  geometria.boundingSphere = new THREE.Sphere(cima, 40);
  const material = new THREE.ShaderMaterial({
    uniforms: { uTiempo: tiempo, uCima: { value: cima }, uEscala: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 aSemilla;
      uniform float uTiempo;
      uniform vec3 uCima;
      uniform float uEscala;
      varying float vVida;
      void main() {
        float duracion = 1.8 + aSemilla.w * 1.6;
        float vida = fract(uTiempo / duracion + aSemilla.x);
        float t = vida * duracion;
        float angulo = aSemilla.y * 6.2831;
        float apertura = 0.08 + aSemilla.z * 0.32;
        vec3 v = vec3(cos(angulo) * apertura, 1.0, sin(angulo) * apertura) * (5.0 + aSemilla.w * 5.0);
        vec3 p = uCima + v * t + vec3(0.0, -12.0, 0.0) * t * t * 0.5;
        vVida = vida;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uEscala * (0.26 + aSemilla.z * 0.3) * (1.0 - vida * 0.6) / -mv.z;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vVida;
      ${GLSL_RUIDO}
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (max(abs(c.x), abs(c.y)) > 0.42) discard;
        vec3 color = colorLava(0.95 - vVida * 0.6) * (1.8 - vVida * 1.4);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
    depthWrite: false,
  });
  const chispas = new THREE.Points(geometria, material);
  grupo.add(chispas);

  const humo = [];
  const texturaHumo = texturaNube();
  for (let n = 0; n < 7; n++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texturaHumo,
        color: new THREE.Color(0.9, 0.32, 0.18),
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        fog: true,
      }),
    );
    grupo.add(sprite);
    humo.push({ sprite, fase: n / 7 });
  }

  const actualizar = (t) => {
    brillo.material.color.setRGB(0.9, 0.34, 0.08).multiplyScalar(0.8 + 0.2 * Math.sin(t * 3.1) * Math.sin(t * 1.7));
    for (const h of humo) {
      const vida = (t * 0.035 + h.fase) % 1;
      const tamano = 8 + vida * 16;
      h.sprite.position.set(cima.x + vida * 7 - 2, cima.y + 3 + vida * 12, cima.z - vida * 4);
      h.sprite.scale.set(tamano, tamano * 0.7, 1);
      h.sprite.material.opacity = 0.65 * Math.sin(vida * Math.PI);
      h.sprite.material.rotation = h.fase * 6 + t * 0.03;
    }
  };

  return { grupo, actualizar, material };
};

export const crearEntorno = (tiempo, materialVoxel, materialCascada) => {
  const grupo = new THREE.Group();

  const mar = new THREE.Mesh(geometriaCuenco(), crearMaterialNubes(tiempo));
  grupo.add(mar);

  grupo.add(crearVolcan(tiempo), crearMontes());

  const rocas = crearRocas(materialVoxel, materialCascada);
  const brumas = crearBrumas();
  const erupcion = crearErupcion(tiempo);
  grupo.add(rocas.grupo, brumas.grupo, erupcion.grupo);

  const actualizar = (t) => {
    rocas.actualizar(t);
    brumas.actualizar(t);
    erupcion.actualizar(t);
  };

  return { grupo, actualizar, materialChispas: erupcion.material, sinBrillo: [brumas.grupo] };
};
