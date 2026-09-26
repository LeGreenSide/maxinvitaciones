import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash3 } from './ruido.js';

const NUCLEO = [
  [0, 0, 0, 0.26],
  [-1, 0, 0, 0.22],
  [1, 0, 0, 0.22],
  [0, 0, -1, 0.22],
  [0, 0, 1, 0.22],
  [-1, 0, -1, 0.17],
  [1, 0, -1, 0.17],
  [-1, 0, 1, 0.17],
  [1, 0, 1, 0.17],
  [0, 1, 0, 0.25],
  [-0.8, 1, 0, 0.2],
  [0.8, 1, 0, 0.2],
  [0, 1, -0.8, 0.2],
  [0, 1, 0.8, 0.2],
  [-0.4, 2, -0.4, 0.21],
  [0.4, 2, -0.4, 0.21],
  [-0.4, 2, 0.4, 0.21],
  [0.4, 2, 0.4, 0.21],
  [0, 3, 0, 0.22],
  [0.5, 3, -0.4, 0.13],
  [0, 4, 0, 0.17],
  [-0.3, 5, 0.2, 0.11],
];

const CHISPAS = 12;

const caja = (ancho, alto, fondo, x, y, z) => new THREE.BoxGeometry(ancho, alto, fondo).translate(x, y, z);

const geometriaCuenco = () =>
  mergeGeometries([
    caja(1.9, 0.26, 1.9, 0, 0.13, 0),
    caja(1.9, 0.42, 0.38, 0, 0.47, 0.76),
    caja(1.9, 0.42, 0.38, 0, 0.47, -0.76),
    caja(0.38, 0.42, 1.14, 0.76, 0.47, 0),
    caja(0.38, 0.42, 1.14, -0.76, 0.47, 0),
  ]);

const geometriaLlama = () => {
  const geometria = new THREE.BoxGeometry(1, 1, 1);
  const normales = geometria.attributes.normal;
  const colores = [];
  for (let n = 0; n < normales.count; n++) {
    const y = normales.getY(n);
    const k = y > 0.5 ? 1 : y < -0.5 ? 0.55 : Math.abs(normales.getX(n)) > 0.5 ? 0.78 : 0.88;
    colores.push(k, k, k);
  }
  geometria.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  return geometria;
};

export const crearBraseros = (puntos) => {
  const grupo = new THREE.Group();

  const cuenco = new THREE.InstancedMesh(
    geometriaCuenco(),
    new THREE.MeshStandardMaterial({ color: 0x5a464c, roughness: 0.82 }),
    puntos.length,
  );
  const brasas = new THREE.InstancedMesh(
    caja(1.16, 0.1, 1.16, 0, 0.31, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.12, 0.02) }),
    puntos.length,
  );
  const matriz = new THREE.Matrix4();
  puntos.forEach((p, n) => {
    matriz.makeTranslation(p.x, p.y, p.z);
    cuenco.setMatrixAt(n, matriz);
    brasas.setMatrixAt(n, matriz);
  });
  grupo.add(cuenco, brasas);

  const porBrasero = NUCLEO.length + CHISPAS;
  const fuego = new THREE.InstancedMesh(
    geometriaLlama(),
    new THREE.MeshBasicMaterial({ vertexColors: true }),
    puntos.length * porBrasero,
  );
  fuego.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fuego.setColorAt(0, new THREE.Color());
  fuego.instanceColor.setUsage(THREE.DynamicDrawUsage);
  fuego.frustumCulled = false;
  grupo.add(fuego);

  const luces = puntos.map((p) => {
    const luz = new THREE.PointLight(0xff4a2a, 10, 16, 1.8);
    luz.position.set(p.x, p.y + 2.3, p.z);
    grupo.add(luz);
    return luz;
  });

  const posicion = new THREE.Vector3();
  const escala = new THREE.Vector3();
  const giro = new THREE.Quaternion();
  const color = new THREE.Color();
  const amarillo = new THREE.Color(1.4, 0.62, 0.08);
  const naranja = new THREE.Color(1.15, 0.24, 0.03);
  const rojo = new THREE.Color(0.6, 0.05, 0.01);

  const actualizar = (t) => {
    puntos.forEach((p, b) => {
      const base = b * porBrasero;
      NUCLEO.forEach(([x, nivel, z, lado], n) => {
        const fase = hash3(b, n, 3) * 6.2831;
        const parpadeo = 0.82 + 0.18 * Math.sin(t * 11 + fase) * Math.sin(t * 7.3 + fase * 1.7);
        const s = lado * 1.3 * parpadeo;
        posicion.set(p.x + x * 0.34, p.y + 0.5 + nivel * 0.44 + 0.06 * Math.sin(t * 9 + fase), p.z + z * 0.34);
        escala.set(s, s, s);
        matriz.compose(posicion, giro, escala);
        fuego.setMatrixAt(base + n, matriz);
        const calor = Math.min(1, nivel * 0.16 + (Math.abs(x) + Math.abs(z)) * 0.3);
        color.copy(amarillo).lerp(naranja, calor).multiplyScalar(0.85 + 0.2 * parpadeo);
        fuego.setColorAt(base + n, color);
      });
      for (let c = 0; c < CHISPAS; c++) {
        const semilla = hash3(b, c, 9);
        const vida = (t * (0.7 + semilla * 0.6) + semilla * 13.7) % 1;
        const deriva = hash3(b, c, 11) - 0.5;
        const s = (0.16 - vida * 0.12) * (0.7 + semilla * 0.5);
        posicion.set(
          p.x + deriva * 0.8 * (0.4 + vida) + Math.sin(t * 3 + semilla * 9) * 0.08,
          p.y + 1.2 + vida * 2.6,
          p.z + (hash3(b, c, 12) - 0.5) * 0.8 * (0.4 + vida),
        );
        escala.set(s, s, s);
        matriz.compose(posicion, giro, escala);
        fuego.setMatrixAt(base + NUCLEO.length + c, matriz);
        color.copy(amarillo).lerp(vida < 0.4 ? naranja : rojo, vida < 0.4 ? vida / 0.4 : (vida - 0.4) / 0.6);
        fuego.setColorAt(base + NUCLEO.length + c, color);
      }
      luces[b].intensity = 10 * (0.82 + 0.12 * Math.sin(t * 13 + b) + 0.08 * Math.sin(t * 29 + b * 2.3));
    });
    fuego.instanceMatrix.needsUpdate = true;
    fuego.instanceColor.needsUpdate = true;
  };

  return { grupo, actualizar };
};
