import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { crearCamara } from './camara.js';
import { crearSuelo } from './suelo.js';
import { crearMaterialVoxel } from './voxeles.js';
import { crearIsla } from './isla.js';
import { crearCascadas } from './lava.js';
import { crearBraseros } from './braseros.js';
import { crearEstandartes } from './estandartes.js';
import { crearCadenas } from './cadenas.js';
import { crearEntorno, ALTURA_NUBES } from './entorno.js';
import { crearBrasas } from './particulas.js';
import { crearBrillo } from './brillo.js';

const COLOR_NIEBLA = 0xa83a3c;

const crearAmbiente = (renderer) => {
  const escena = new THREE.Scene();
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: /* glsl */ `
        varying vec3 vDireccion;
        void main() {
          vDireccion = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDireccion;
        void main() {
          float y = vDireccion.y;
          vec3 abajo = vec3(0.85, 0.3, 0.3);
          vec3 horizonte = vec3(0.5, 0.17, 0.2);
          vec3 arriba = vec3(0.26, 0.11, 0.15);
          vec3 color = y < 0.0 ? mix(horizonte, abajo, smoothstep(0.0, -0.7, y)) : mix(horizonte, arriba, smoothstep(0.0, 0.8, y));
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    }),
  );
  escena.add(cielo);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const textura = pmrem.fromScene(escena, 0.04).texture;
  pmrem.dispose();
  return textura;
};

export const iniciarArena = (canvas) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(COLOR_NIEBLA);
  escena.fog = new THREE.Fog(COLOR_NIEBLA, 140, 480);
  escena.environment = crearAmbiente(renderer);
  escena.environmentIntensity = 0.6;

  const tiempo = { value: 0 };
  const animables = [];

  const { camara, controles, ajustar } = crearCamara(canvas);

  const sol = new THREE.DirectionalLight(0xffc6c6, 3.2);
  sol.position.set(-25, 55, 22);
  escena.add(sol);
  const contraluz = new THREE.DirectionalLight(0xff5040, 0.6);
  contraluz.position.set(35, 15, -25);
  escena.add(contraluz);

  escena.add(crearSuelo(tiempo));

  const materialVoxel = crearMaterialVoxel(tiempo);
  const isla = crearIsla(materialVoxel);
  escena.add(isla.malla);
  materialVoxel.userData.cascadas = isla.cascadas.map(
    (c) => new THREE.Vector4(c.posicion.x, c.posicion.z, Math.atan2(c.normal.z, c.normal.x), c.ancho / 2),
  );

  const cascadas = crearCascadas(isla.cascadas, tiempo, ALTURA_NUBES + 1);
  escena.add(cascadas.grupo);

  const braseros = crearBraseros(isla.braseros);
  escena.add(braseros.grupo);
  animables.push(braseros.actualizar);

  escena.add(crearEstandartes(isla.estandartes, tiempo));

  const cadenas = crearCadenas(isla.cadenas);
  escena.add(cadenas.malla);
  animables.push(cadenas.actualizar);

  const entorno = crearEntorno(tiempo, materialVoxel, cascadas.material);
  escena.add(entorno.grupo);
  animables.push(entorno.actualizar);

  const brasas = crearBrasas(tiempo);
  escena.add(brasas.puntos);
  const conPuntos = [brasas.material, entorno.materialChispas];

  const brillo = crearBrillo(renderer, escena, camara, {
    fuerza: 0.2,
    radio: 0.2,
    umbral: 0.3,
    ocultos: entorno.sinBrillo,
  });

  const destino = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, destino);
  composer.addPass(new RenderPass(escena, camara));
  composer.addPass(brillo.mezcla);
  composer.addPass(new OutputPass());

  const tamano = new THREE.Vector2();
  const redimensionar = () => {
    const ancho = canvas.clientWidth;
    const alto = canvas.clientHeight;
    renderer.setSize(ancho, alto, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(ancho, alto);
    ajustar(ancho, alto);
    renderer.getDrawingBufferSize(tamano);
    brillo.ajustar(tamano.x, tamano.y);
    const escala = tamano.y / (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)));
    for (const material of conPuntos) material.uniforms.uEscala.value = escala;
  };
  redimensionar();
  new ResizeObserver(redimensionar).observe(canvas);

  const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reloj = new THREE.Timer();
  reloj.connect(document);
  let primerCuadro = true;
  renderer.setAnimationLoop((marca) => {
    reloj.update(marca);
    const dt = movimientoReducido.matches ? 0 : Math.min(reloj.getDelta(), 0.1);
    tiempo.value += dt;
    for (const animable of animables) animable(tiempo.value, dt);
    controles.update();
    brillo.renderizar();
    composer.render();
    if (primerCuadro) {
      primerCuadro = false;
      canvas.dataset.listo = 'true';
    }
  });
};
