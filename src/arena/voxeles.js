import * as THREE from 'three';
import { GLSL_RUIDO, hash3 } from './ruido.js';

export const V = 0.75;

export const TIPO = { piedra: 0, veta: 1, ventana: 2, lava: 3 };

const CARAS = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];

const ESQUINAS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

const OCLUSION = [0.38, 0.6, 0.8, 1];

const clave = (i, j, k) => ((i + 512) << 20) | ((j + 512) << 10) | (k + 512);

export class Voxeles {
  constructor() {
    this.celdas = new Map();
  }

  poner(i, j, k, tipo = TIPO.piedra, tono = 1) {
    this.celdas.set(clave(i, j, k), { i, j, k, tipo, tono });
  }

  tiene(i, j, k) {
    return this.celdas.has(clave(i, j, k));
  }

  obtener(i, j, k) {
    return this.celdas.get(clave(i, j, k));
  }

  columna(i, k, desde, hasta, tipo = TIPO.piedra) {
    for (let j = desde; j <= hasta; j++) this.poner(i, j, k, tipo, 0.9 + hash3(i, j, k) * 0.2);
  }

  relieve(c) {
    return c.tipo === TIPO.lava ? 0 : V * (0.03 + 0.13 * hash3(c.i, c.j + 101, c.k));
  }

  geometria(color, origen = [0, 0, 0]) {
    const posiciones = [];
    const normales = [];
    const caras = [];
    const colores = [];
    const tipos = [];
    const semillas = [];
    const indices = [];
    let n = 0;

    const vertice = (p, normal, cu, cv, sombra, tipo, semilla) => {
      posiciones.push(p[0], p[1], p[2]);
      normales.push(normal[0], normal[1], normal[2]);
      caras.push(cu, cv);
      colores.push(color.r * sombra, color.g * sombra, color.b * sombra);
      tipos.push(tipo);
      semillas.push(semilla);
      return n++;
    };

    for (const c of this.celdas.values()) {
      const semilla = hash3(c.i, 7, c.k);
      const d = this.relieve(c);
      for (let f = 0; f < 6; f++) {
        const { n: dn, u, v } = CARAS[f];
        const bi = c.i + dn[0];
        const bj = c.j + dn[1];
        const bk = c.k + dn[2];
        if (this.tiene(bi, bj, bk)) continue;

        const lateral = dn[1] === 0;
        const tipo = c.tipo === TIPO.lava || lateral ? c.tipo : TIPO.piedra;
        const ao = [];
        const base = [];
        const tapa = [];
        for (let e = 0; e < 4; e++) {
          const [su, sv] = ESQUINAS[e];
          const l1 = this.tiene(bi + su * u[0], bj + su * u[1], bk + su * u[2]);
          const l2 = this.tiene(bi + sv * v[0], bj + sv * v[1], bk + sv * v[2]);
          const esquina = this.tiene(
            bi + su * u[0] + sv * v[0],
            bj + su * u[1] + sv * v[1],
            bk + su * u[2] + sv * v[2],
          );
          ao.push(l1 && l2 ? 0 : 3 - (l1 + l2 + esquina));
          const p = [
            (c.i + 0.5 + (dn[0] + su * u[0] + sv * v[0]) * 0.5) * V - origen[0],
            (c.j + 0.5 + (dn[1] + su * u[1] + sv * v[1]) * 0.5) * V - origen[1],
            (c.k + 0.5 + (dn[2] + su * u[2] + sv * v[2]) * 0.5) * V - origen[2],
          ];
          base.push(p);
          tapa.push([p[0] + dn[0] * d, p[1] + dn[1] * d, p[2] + dn[2] * d]);
        }

        const q = tapa.map((p, e) =>
          vertice(p, dn, (ESQUINAS[e][0] + 1) / 2, (ESQUINAS[e][1] + 1) / 2, OCLUSION[ao[e]] * c.tono, tipo, semilla),
        );
        if (ao[0] + ao[2] >= ao[1] + ao[3]) indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        else indices.push(q[1], q[2], q[3], q[1], q[3], q[0]);

        if (d < 0.001) continue;
        const bordes = [
          v.map((x) => -x),
          u,
          v,
          u.map((x) => -x),
        ];
        for (let e = 0; e < 4; e++) {
          const siguiente = (e + 1) % 4;
          const hacia = bordes[e];
          const vecino = this.obtener(c.i + hacia[0], c.j + hacia[1], c.k + hacia[2]);
          if (
            vecino &&
            !this.tiene(c.i + hacia[0] + dn[0], c.j + hacia[1] + dn[1], c.k + hacia[2] + dn[2]) &&
            this.relieve(vecino) >= d
          ) continue;
          const sombra = OCLUSION[Math.min(ao[e], ao[siguiente])] * c.tono * 0.85;
          const a = vertice(base[e], hacia, 0.5, 0.5, sombra, TIPO.piedra, semilla);
          const b = vertice(base[siguiente], hacia, 0.5, 0.5, sombra, TIPO.piedra, semilla);
          const t1 = vertice(tapa[siguiente], hacia, 0.5, 0.5, sombra, TIPO.piedra, semilla);
          const t0 = vertice(tapa[e], hacia, 0.5, 0.5, sombra, TIPO.piedra, semilla);
          indices.push(a, b, t1, a, t1, t0);
        }
      }
    }

    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
    geometria.setAttribute('normal', new THREE.Float32BufferAttribute(normales, 3));
    geometria.setAttribute('aCara', new THREE.Float32BufferAttribute(caras, 2));
    geometria.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
    geometria.setAttribute('aTipo', new THREE.Float32BufferAttribute(tipos, 1));
    geometria.setAttribute('aSemilla', new THREE.Float32BufferAttribute(semillas, 1));
    geometria.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(indices, 1) : new THREE.Uint16BufferAttribute(indices, 1));
    geometria.computeBoundingSphere();
    return geometria;
  }
}

export const crearMaterialVoxel = (tiempo) => {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
  });

  material.userData.cascadas = [];
  material.onBeforeCompile = (shader) => {
    const cascadas = material.userData.cascadas;
    shader.uniforms.uTiempo = tiempo;
    shader.uniforms.uCascadas = { value: cascadas };
    shader.defines = { ...shader.defines, NUM_CASCADAS: cascadas.length };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 aCara;
attribute float aTipo;
attribute float aSemilla;
varying vec2 vCara;
varying float vTipo;
varying float vSemilla;
varying vec3 vMundo;
varying vec3 vEjeU;
varying vec3 vEjeV;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
bool plana = abs(normal.y) > 0.5;
vEjeU = normalMatrix * (plana ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 1.0, 0.0), normal));
vEjeV = normalMatrix * (plana ? cross(normal, vec3(1.0, 0.0, 0.0)) : vec3(0.0, 1.0, 0.0));
vCara = aCara;
vTipo = aTipo;
vSemilla = aSemilla;
vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTiempo;
varying vec2 vCara;
varying float vTipo;
varying float vSemilla;
varying vec3 vMundo;
varying vec3 vEjeU;
varying vec3 vEjeV;
#if NUM_CASCADAS > 0
uniform vec4 uCascadas[NUM_CASCADAS];
#endif
${GLSL_RUIDO}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float borde = min(min(vCara.x, 1.0 - vCara.x), min(vCara.y, 1.0 - vCara.y));
float bisel = smoothstep(0.0, 0.085, borde);
float grano = 0.86 + 0.26 * ruido(vMundo.xz * 5.3 + vMundo.y * 4.1) * ruido(vMundo.zy * 3.7 - vMundo.x * 2.3);
diffuseColor.rgb *= mix(0.22, 1.0, bisel) * grano;

float lavaCara = 0.0;
float calor = 0.7;
if (vTipo > 0.5 && vTipo < 1.5) {
  float x = vCara.x - 0.5 + 0.36 * (ruido(vec2(vSemilla * 61.0, vMundo.y * 1.7)) - 0.5);
  lavaCara = 1.0 - smoothstep(0.05, 0.1, abs(x));
  lavaCara *= step(0.3, ruido(vec2(vSemilla * 17.0, vMundo.y * 0.9)));
  calor = 0.66;
} else if (vTipo > 1.5 && vTipo < 2.5) {
  vec2 dv = abs(vCara - 0.5);
  lavaCara = (1.0 - smoothstep(0.28, 0.34, dv.x)) * (1.0 - smoothstep(0.42, 0.48, dv.y));
  calor = 0.6 + 0.3 * (1.0 - smoothstep(0.0, 0.28, dv.x));
} else if (vTipo > 2.5) {
  vec2 q = floor(vCara * 4.0);
  lavaCara = 1.0;
  calor = 0.5 + 0.3 * ruido(q * 1.7 + vSemilla * 40.0 + vec2(0.0, uTiempo * 0.8));
}
float pulso = 0.78 + 0.22 * sin(uTiempo * 1.9 - vMundo.y * 0.8 + vSemilla * 6.2831);
diffuseColor.rgb *= 1.0 - lavaCara;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
vec2 almohada = vCara - 0.5;
float bu = smoothstep(0.34, 0.5, abs(almohada.x)) * sign(almohada.x);
float bv = smoothstep(0.34, 0.5, abs(almohada.y)) * sign(almohada.y);
normal = normalize(normal + (normalize(vEjeU) * bu + normalize(vEjeV) * bv) * 1.2);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += colorLava(calor * pulso + 0.14) * lavaCara * 1.3 * pulso;
float resplandor = 0.0;
#if NUM_CASCADAS > 0
for (int c = 0; c < NUM_CASCADAS; c++) {
  vec4 cascada = uCascadas[c];
  vec2 frente = vec2(cos(cascada.z), sin(cascada.z));
  vec2 d = vMundo.xz - cascada.xy;
  float lado = max(abs(dot(d, vec2(-frente.y, frente.x))) - cascada.w, 0.0);
  float avance = dot(d, frente);
  float distancia = length(vec2(lado, max(-avance, 0.0) * 1.6 + max(avance - 0.4, 0.0)));
  resplandor += exp(-distancia * 1.5) * smoothstep(0.8, -0.6, vMundo.y) * smoothstep(-13.0, -7.0, vMundo.y);
}
#endif
totalEmissiveRadiance += vec3(1.0, 0.1, 0.02) * resplandor * 0.3 * (1.0 - lavaCara);`,
      );
  };

  return material;
};
