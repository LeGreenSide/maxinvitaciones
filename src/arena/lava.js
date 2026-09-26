import * as THREE from 'three';
import { GLSL_RUIDO } from './ruido.js';

const crearMaterialCascada = (tiempo) =>
  new THREE.ShaderMaterial({
    uniforms: { uTiempo: tiempo, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      attribute float aAncho;
      attribute float aSemilla;
      attribute float aTramo;
      varying vec2 vUv;
      varying float vAncho;
      varying float vSemilla;
      varying float vTramo;
      void main() {
        vUv = uv;
        vAncho = aAncho;
        vSemilla = aSemilla;
        vTramo = aTramo;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTiempo;
      varying vec2 vUv;
      varying float vAncho;
      varying float vSemilla;
      varying float vTramo;
      #include <fog_pars_fragment>
      ${GLSL_RUIDO}
      void main() {
        float columnas = max(3.0, floor(vAncho / 0.12));
        float cx = (floor(vUv.x * columnas) + 0.5) / columnas;
        float fila = floor(vUv.y * 7.0) / 7.0;
        float velocidad = 4.5;
        float n1 = ruido(vec2(cx * columnas * 0.9 + vSemilla * 31.0, (fila - uTiempo * velocidad) * 0.32));
        float n2 = ruido(vec2(cx * columnas * 1.7 + 11.0, (fila - uTiempo * velocidad * 1.4) * 1.1));
        float centro = 1.0 - pow(abs(cx - 0.5) * 2.0, 1.5);
        float t = 0.46 + 0.5 * centro + 0.3 * (n1 - 0.5) + 0.22 * (n2 - 0.5);
        vec3 color = colorLava(t) * (0.9 + 0.5 * centro);
        float alfa = 1.0 - smoothstep(0.72, 1.0, vTramo);
        gl_FragColor = vec4(color, alfa);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: true,
  });

const perfilCascada = (caida) => {
  const puntos = [
    [-0.7, 0.03],
    [-0.1, 0.03],
  ];
  for (let a = 1; a <= 5; a++) {
    const t = (a / 5) * (Math.PI / 2);
    puntos.push([-0.1 + 0.34 * Math.sin(t), 0.03 - 0.34 * (1 - Math.cos(t))]);
  }
  const pasos = 24;
  for (let s = 1; s <= pasos; s++) puntos.push([0.24, -0.31 - (caida - 0.31) * (s / pasos)]);
  return puntos;
};

export const geometriaCascada = (ancho, caida, semilla = 0) => {
  const perfil = perfilCascada(caida);
  const posiciones = [];
  const uvs = [];
  const anchos = [];
  const semillas = [];
  const tramos = [];
  const indices = [];
  let recorrido = 0;
  let total = 0;
  for (let p = 1; p < perfil.length; p++) total += Math.hypot(perfil[p][0] - perfil[p - 1][0], perfil[p][1] - perfil[p - 1][1]);

  perfil.forEach(([z, y], p) => {
    if (p > 0) recorrido += Math.hypot(z - perfil[p - 1][0], y - perfil[p - 1][1]);
    const abertura = 1 + 0.12 * Math.max(0, recorrido / total - 0.5);
    for (const lado of [0, 1]) {
      posiciones.push((lado - 0.5) * ancho * abertura, y, z);
      uvs.push(lado, recorrido);
      anchos.push(ancho);
      semillas.push(semilla);
      tramos.push(recorrido / total);
    }
    if (p > 0) {
      const a = (p - 1) * 2;
      indices.push(a, a + 3, a + 1, a, a + 2, a + 3);
    }
  });

  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometria.setAttribute('aAncho', new THREE.Float32BufferAttribute(anchos, 1));
  geometria.setAttribute('aSemilla', new THREE.Float32BufferAttribute(semillas, 1));
  geometria.setAttribute('aTramo', new THREE.Float32BufferAttribute(tramos, 1));
  geometria.setIndex(indices);
  return geometria;
};

export const crearCascadas = (cascadas, tiempo, fondo) => {
  const material = crearMaterialCascada(tiempo);
  const grupo = new THREE.Group();
  cascadas.forEach((c, n) => {
    const malla = new THREE.Mesh(geometriaCascada(c.ancho, c.posicion.y - fondo, n * 0.37 + 0.11), material);
    malla.position.copy(c.posicion);
    malla.lookAt(c.posicion.clone().add(c.normal));
    malla.renderOrder = 2;
    grupo.add(malla);
  });
  return { grupo, material };
};
