import * as THREE from 'three';

const LLAMA = [
  '.....o......',
  '.....oo.....',
  '....ooo...o.',
  '....oooo..o.',
  '...ooyoo.oo.',
  '..oooyyooo..',
  '..ooyyyyoo..',
  '.ooyyyyyyoo.',
  '.ooyyrryyoo.',
  'oooyrrrryooo',
  'ooyyrrrryyoo',
  'ooyrrrrrryoo',
  '.oyyrrrryyo.',
  '.ooyyrryyoo.',
  '..oooyyooo..',
  '....oooo....',
];

const ANCHO = 20;
const ALTO = 50;
const CUERPO = 39;

const mitadVisible = (fila) => (fila <= CUERPO ? ANCHO / 2 : (ANCHO / 2) * (1 - (fila - CUERPO) / (ALTO - CUERPO + 0.6)));

const texturaEstandarte = () => {
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const ctx = lienzo.getContext('2d');
  const pintar = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };

  for (let y = 0; y < ALTO; y++) {
    const mitad = mitadVisible(y);
    for (let x = 0; x < ANCHO; x++) {
      const d = Math.abs(x + 0.5 - ANCHO / 2);
      if (d > mitad) continue;
      const borde = mitad - d;
      const bordeInferior = y > CUERPO ? borde * 0.76 : borde;
      let color = x < 5 || x > 14 ? '#8f1a20' : '#a8212a';
      if (y < 2 || bordeInferior < 1.6) color = '#e89436';
      else if (y < 3 || bordeInferior < 2.6) color = '#f6c35e';
      else if (y < 4 || bordeInferior < 3.4) color = '#7c1419';
      pintar(x, y, color);
    }
  }

  const colores = { o: '#ee8a33', y: '#ffc553', r: '#9a1a20' };
  LLAMA.forEach((fila, y) => {
    [...fila].forEach((c, x) => {
      if (colores[c]) pintar(x + 4, y + 13, colores[c]);
    });
  });

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.magFilter = THREE.NearestFilter;
  textura.minFilter = THREE.NearestMipmapLinearFilter;
  textura.anisotropy = 4;
  return textura;
};

const crearMaterialTela = (tiempo) => {
  const material = new THREE.MeshStandardMaterial({
    map: texturaEstandarte(),
    alphaTest: 0.5,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTiempo = tiempo;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTiempo;\nattribute float aFase;')
      .replace(
        '#include <beginnormal_vertex>',
        `float caida = 1.0 - uv.y;
float ondaA = uTiempo * 1.6 + position.y * 1.4 + aFase;
float ondaB = uTiempo * 2.7 + position.x * 2.6 + aFase * 2.0;
float ola = (sin(ondaA) * 0.11 + sin(ondaB) * 0.035) * caida;
float dx = cos(ondaB) * 0.035 * 2.6 * caida;
float dy = cos(ondaA) * 0.11 * 1.4 * caida;
vec3 objectNormal = normalize(vec3(-dx, -dy, 1.0));`,
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += ola + 0.08 * caida * caida;');
  };
  return material;
};

export const crearEstandartes = (lista, tiempo) => {
  const grupo = new THREE.Group();
  const tela = crearMaterialTela(tiempo);
  const oro = new THREE.MeshStandardMaterial({ color: 0xd38a2e, metalness: 0.8, roughness: 0.38 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x3a2e30, metalness: 0.6, roughness: 0.5 });

  lista.forEach((e, n) => {
    const soporte = new THREE.Group();
    const plano = new THREE.PlaneGeometry(e.ancho, e.alto, 6, 18).translate(0, -e.alto / 2 - 0.08, 0.16);
    plano.setAttribute('aFase', new THREE.Float32BufferAttribute(new Array(plano.attributes.position.count).fill(n * 1.9), 1));
    soporte.add(new THREE.Mesh(plano, tela));

    const vara = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, e.ancho + 0.5, 8).rotateZ(Math.PI / 2), oro);
    vara.position.set(0, 0, 0.18);
    soporte.add(vara);
    for (const lado of [-1, 1]) {
      const pomo = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), oro);
      pomo.position.set(lado * (e.ancho / 2 + 0.3), 0, 0.18);
      soporte.add(pomo);
      const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.22), hierro);
      brazo.position.set(lado * (e.ancho / 2 - 0.1), 0, 0.08);
      soporte.add(brazo);
    }

    soporte.position.copy(e.posicion);
    soporte.lookAt(e.posicion.clone().add(e.normal));
    grupo.add(soporte);
  });

  return grupo;
};
