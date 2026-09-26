import * as THREE from 'three';
import { GLSL_RUIDO, crearAzar } from './ruido.js';

export const crearBrasas = (tiempo, cantidad = 1100) => {
  const azar = crearAzar(2024);
  const posiciones = new Float32Array(cantidad * 3);
  const semillas = new Float32Array(cantidad * 4);
  for (let n = 0; n < cantidad; n++) {
    const cerca = n < cantidad * 0.6;
    const angulo = azar() * Math.PI * 2;
    const radio = cerca ? Math.sqrt(azar()) * 30 : 30 + azar() * 45;
    posiciones[n * 3] = Math.cos(angulo) * radio;
    posiciones[n * 3 + 1] = cerca ? -13 + azar() * 22 : -16 + azar() * 20;
    posiciones[n * 3 + 2] = Math.sin(angulo) * radio;
    for (let c = 0; c < 4; c++) semillas[n * 4 + c] = azar();
  }

  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geometria.setAttribute('aSemilla', new THREE.Float32BufferAttribute(semillas, 4));
  geometria.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -10, 0), 100);

  const material = new THREE.ShaderMaterial({
    uniforms: { uTiempo: tiempo, uEscala: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 aSemilla;
      uniform float uTiempo;
      uniform float uEscala;
      varying float vBrillo;
      varying float vCalor;
      void main() {
        float vida = fract(uTiempo * (0.025 + aSemilla.x * 0.035) + aSemilla.y);
        vec3 p = position;
        p.y += vida * 14.0;
        p.x += sin(uTiempo * 0.55 + aSemilla.z * 30.0) * 1.3 + vida * 4.0 * (aSemilla.w - 0.5);
        p.z += cos(uTiempo * 0.47 + aSemilla.w * 30.0) * 1.3;
        float parpadeo = 0.6 + 0.4 * sin(uTiempo * (4.0 + aSemilla.z * 6.0) + aSemilla.x * 40.0);
        vBrillo = smoothstep(0.0, 0.12, vida) * (1.0 - smoothstep(0.65, 1.0, vida)) * parpadeo;
        vCalor = aSemilla.z;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1.5, uEscala * (0.07 + aSemilla.w * 0.1) / -mv.z);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vBrillo;
      varying float vCalor;
      ${GLSL_RUIDO}
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float borde = 1.0 - smoothstep(0.25, 0.5, max(abs(c.x), abs(c.y)));
        vec3 color = colorLava(0.55 + 0.4 * vCalor) * 2.6 * vBrillo * borde;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });

  const puntos = new THREE.Points(geometria, material);
  puntos.frustumCulled = false;
  return { puntos, material };
};
