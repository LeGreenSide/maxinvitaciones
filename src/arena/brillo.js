import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const soloEmisivo = { value: 0 };

const parchear = (material) => {
  if (!material?.isMeshStandardMaterial || material.userData.parcheEmisivo) return;
  material.userData.parcheEmisivo = true;
  const previo = material.onBeforeCompile;
  const clave = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previo.call(material, shader, renderer);
    shader.uniforms.uSoloEmisivo = soloEmisivo;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSoloEmisivo;')
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\nif (uSoloEmisivo > 0.5) gl_FragColor = vec4(totalEmissiveRadiance, 1.0);',
      );
  };
  material.customProgramCacheKey = () => `${clave}|emisivo`;
};

export const crearBrillo = (renderer, escena, camara, { fuerza, radio, umbral, ocultos = [] }) => {
  escena.traverse((objeto) => {
    const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
    materiales.forEach(parchear);
  });

  const destino = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), fuerza, radio, umbral);
  const negro = new THREE.Color(0x000000);
  const niebla = new THREE.Color();
  const visibles = [];

  const mezcla = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tBrillo: { value: null } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D tBrillo;
      varying vec2 vUv;
      void main() {
        vec4 base = texture2D(tDiffuse, vUv);
        gl_FragColor = vec4(base.rgb + texture2D(tBrillo, vUv).rgb, base.a);
      }
    `,
  });
  mezcla.uniforms.tBrillo.value = bloom.renderTargetsHorizontal[0].texture;

  const renderizar = () => {
    const fondo = escena.background;
    niebla.copy(escena.fog.color);
    escena.background = negro;
    escena.fog.color.copy(negro);
    ocultos.forEach((objeto, n) => {
      visibles[n] = objeto.visible;
      objeto.visible = false;
    });
    soloEmisivo.value = 1;

    renderer.setRenderTarget(destino);
    renderer.clear();
    renderer.render(escena, camara);
    bloom.render(renderer, null, destino, 0, false);

    soloEmisivo.value = 0;
    ocultos.forEach((objeto, n) => {
      objeto.visible = visibles[n];
    });
    escena.fog.color.copy(niebla);
    escena.background = fondo;
    renderer.setRenderTarget(null);
  };

  const ajustar = (ancho, alto) => {
    const mitadAncho = Math.max(1, Math.round(ancho / 2));
    const mitadAlto = Math.max(1, Math.round(alto / 2));
    destino.setSize(mitadAncho, mitadAlto);
    bloom.setSize(mitadAncho, mitadAlto);
  };

  return { bloom, mezcla, renderizar, ajustar };
};
