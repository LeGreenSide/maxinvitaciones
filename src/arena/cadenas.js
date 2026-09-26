import * as THREE from 'three';

const PASO = 0.3;

const puntoCadena = (cadena, s, t, destino) => {
  const vaiven = 1 + 0.06 * Math.sin(t * 0.9 + cadena.fase);
  destino.lerpVectors(cadena.a, cadena.b, s);
  destino.y -= cadena.caida * vaiven * 4 * s * (1 - s);
  destino.addScaledVector(cadena.lateral, 0.12 * Math.sin(t * 0.7 + cadena.fase) * 4 * s * (1 - s));
  return destino;
};

export const crearCadenas = (lista) => {
  const cadenas = lista.map((c, n) => {
    const direccion = new THREE.Vector3().subVectors(c.b, c.a);
    const lateral = new THREE.Vector3(-direccion.z, 0, direccion.x).normalize();
    let largo = 0;
    const previo = c.a.clone();
    const actual = new THREE.Vector3();
    for (let i = 1; i <= 40; i++) {
      const s = i / 40;
      actual.lerpVectors(c.a, c.b, s);
      actual.y -= c.caida * 4 * s * (1 - s);
      largo += actual.distanceTo(previo);
      previo.copy(actual);
    }
    return { ...c, lateral, fase: n * 1.7, eslabones: Math.max(2, Math.round(largo / PASO)) };
  });

  const total = cadenas.reduce((suma, c) => suma + c.eslabones, 0);
  const geometria = new THREE.TorusGeometry(0.15, 0.052, 6, 12).scale(1.5, 1, 1);
  const material = new THREE.MeshStandardMaterial({ color: 0x3b3134, metalness: 0.75, roughness: 0.42 });
  const malla = new THREE.InstancedMesh(geometria, material, total);
  malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malla.frustumCulled = false;

  const punto = new THREE.Vector3();
  const siguiente = new THREE.Vector3();
  const eje = new THREE.Vector3();
  const arriba = new THREE.Vector3();
  const costado = new THREE.Vector3();
  const vertical = new THREE.Vector3(0, 1, 0);
  const matriz = new THREE.Matrix4();

  const actualizar = (t) => {
    let indice = 0;
    for (const c of cadenas) {
      for (let e = 0; e < c.eslabones; e++) {
        const s = (e + 0.5) / c.eslabones;
        puntoCadena(c, s, t, punto);
        puntoCadena(c, Math.min(1, s + 0.01), t, siguiente);
        eje.subVectors(siguiente, punto).normalize();
        arriba.copy(vertical).addScaledVector(eje, -vertical.dot(eje)).normalize();
        costado.crossVectors(eje, arriba);
        if (e % 2) matriz.makeBasis(eje, costado, arriba.negate());
        else matriz.makeBasis(eje, arriba, costado);
        matriz.setPosition(punto);
        malla.setMatrixAt(indice++, matriz);
      }
    }
    malla.instanceMatrix.needsUpdate = true;
  };

  actualizar(0);
  return { malla, actualizar };
};
