import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const POSICION = new THREE.Vector3(0, 52.24, 39.79);
const OBJETIVO = new THREE.Vector3(0, -8.78, 0);
const FOV = 41.87;
const ASPECTO_REFERENCIA = 0.75;
const INCLINACION = 0.35;

class CamaraOblicua extends THREE.PerspectiveCamera {
  constructor(...argumentos) {
    super(...argumentos);
    this.cizalla = new THREE.Matrix4();
  }

  aplicarCizalla() {
    const e = this.matrixWorld.elements;
    const largo = Math.hypot(e[8], e[10]) || 1;
    const x = (-e[8] / largo) * INCLINACION;
    const z = (-e[10] / largo) * INCLINACION;
    this.cizalla.set(1, x, 0, 0, 0, 1, 0, 0, 0, z, 1, 0, 0, 0, 0, 1);
    this.matrixWorldInverse.multiply(this.cizalla);
  }

  updateMatrixWorld(forzar) {
    super.updateMatrixWorld(forzar);
    this.aplicarCizalla();
  }

  updateWorldMatrix(padres, hijos) {
    super.updateWorldMatrix(padres, hijos);
    this.aplicarCizalla();
  }
}

export const crearCamara = (canvas) => {
  const camara = new CamaraOblicua(FOV, ASPECTO_REFERENCIA, 0.5, 1200);
  camara.position.copy(POSICION);

  const controles = new OrbitControls(camara, canvas);
  controles.target.copy(OBJETIVO);
  controles.enableDamping = true;
  controles.dampingFactor = 0.06;
  controles.enablePan = false;
  controles.rotateSpeed = 0.6;
  controles.minDistance = 38;
  controles.maxDistance = 120;
  controles.minPolarAngle = 0.25;
  controles.maxPolarAngle = 1.2;
  controles.update();

  const ajustar = (ancho, alto) => {
    const aspecto = ancho / alto;
    const mitad = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camara.aspect = aspecto;
    camara.fov =
      aspecto < ASPECTO_REFERENCIA
        ? THREE.MathUtils.radToDeg(2 * Math.atan((mitad * ASPECTO_REFERENCIA) / aspecto))
        : FOV;
    camara.updateProjectionMatrix();
  };

  return { camara, controles, ajustar };
};
