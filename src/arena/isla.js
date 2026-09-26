import * as THREE from 'three';
import { Voxeles, V, TIPO } from './voxeles.js';
import { hash3, ruido2 } from './ruido.js';

const apotema = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2);

const ANILLO_INTERIOR = 16.9;
const ANILLO_TORRES = 16.3;

const TORRES = [
  { id: 't1', x: -8.0, z: -17.9, ancho: 5, fondo: 5, alto: 8.2 },
  { id: 't1b', x: -11.2, z: -16.2, ancho: 3, fondo: 3, alto: 6.0 },
  { id: 't2', x: -3.4, z: -18.0, ancho: 4, fondo: 4, alto: 3.0, brasero: true },
  { id: 't2b', x: -0.6, z: -17.4, ancho: 2, fondo: 3, alto: 2.25 },
  { id: 'n1', x: 2.4, z: -17.6, ancho: 2, fondo: 2, alto: 1.1 },
  { id: 'n2', x: 4.6, z: -17.8, ancho: 2, fondo: 2, alto: 0.75 },
  { id: 't3', x: 7.4, z: -17.3, ancho: 3, fondo: 3, alto: 2.25, lavaArriba: true },
  { id: 't4', x: 12.9, z: -12.4, ancho: 4, fondo: 4, alto: 3.0, brasero: true },
  { id: 't5', x: 18.1, z: -6.3, ancho: 4, fondo: 5, alto: 4.5 },
  { id: 't5b', x: 19.1, z: -3.2, ancho: 3, fondo: 3, alto: 3.4 },
  { id: 't6', x: 18.8, z: 0.6, ancho: 4, fondo: 4, alto: 3.0, brasero: true },
  { id: 'e1', x: 18.8, z: 4.6, ancho: 3, fondo: 3, alto: 1.5 },
  { id: 'e2', x: 17.9, z: 8.0, ancho: 3, fondo: 3, alto: 2.2 },
  { id: 'e3', x: 15.6, z: 11.4, ancho: 3, fondo: 3, alto: 3.0 },
  { id: 't8', x: 9.0, z: 17.2, ancho: 4, fondo: 4, alto: 4.5, brasero: true },
  { id: 's1', x: 5.8, z: 19.2, ancho: 3, fondo: 3, alto: 2.2 },
  { id: 's2', x: 3.9, z: 18.3, ancho: 2, fondo: 2, alto: 3.4 },
  { id: 's3', x: -0.4, z: 19.4, ancho: 2, fondo: 3, alto: 2.3 },
  { id: 't9', x: -2.4, z: 18.2, ancho: 4, fondo: 4, alto: 3.0, brasero: true },
  { id: 's4', x: -5.9, z: 19.0, ancho: 2, fondo: 3, alto: 3.0 },
  { id: 't10', x: -9.0, z: 17.2, ancho: 4, fondo: 4, alto: 4.5, brasero: true },
  { id: 'o1', x: -13.2, z: 14.6, ancho: 3, fondo: 3, alto: 2.5 },
  { id: 'o2', x: -16.2, z: 10.8, ancho: 3, fondo: 3, alto: 2.4 },
  { id: 'o3', x: -17.9, z: 6.6, ancho: 3, fondo: 3, alto: 1.8 },
  { id: 'o4', x: -18.6, z: 2.6, ancho: 3, fondo: 3, alto: 2.7 },
  { id: 'o5', x: -18.4, z: -1.4, ancho: 3, fondo: 3, alto: 2.2 },
  { id: 'o6', x: -17.6, z: -5.2, ancho: 3, fondo: 3, alto: 3.0 },
  { id: 'o7', x: -16.6, z: -8.2, ancho: 3, fondo: 3, alto: 3.6 },
  { id: 't12', x: -13.6, z: -10.3, ancho: 4, fondo: 4, alto: 3.6, brasero: true },
  { id: 'r5', x: 20.0, z: 13.2, ancho: 3, fondo: 3, alto: 1.8 },
];

const CANALES = [
  { x: -11.6, z: 15.2, ancho: 3 },
  { x: -4.2, z: 19.0, ancho: 2 },
  { x: 1.7, z: 19.0, ancho: 3 },
  { x: 11.8, z: 15.0, ancho: 2 },
  { x: 15.8, z: 11.6, ancho: 2 },
  { x: -15.2, z: 11.4, ancho: 2 },
  { x: -18.9, z: 4.4, ancho: 2 },
  { x: 19.0, z: -9.4, ancho: 2 },
  { x: -7.0, z: -19.4, ancho: 2 },
];

const ESTANDARTES = [
  { torre: 't1', cara: [0, 0, 1], desplazamiento: 0.35, arriba: 7.2, alto: 3.4, ancho: 1.45 },
  { torre: 't5', cara: [-1, 0, 0], desplazamiento: -0.3, arriba: 3.9, alto: 2.7, ancho: 1.5 },
  { torre: 't8', cara: [0, 0, 1], desplazamiento: -0.95, arriba: 3.9, alto: 4.6, ancho: 1.8 },
  { torre: 't10', cara: [0, 0, 1], desplazamiento: 0.95, arriba: 3.9, alto: 4.6, ancho: 1.8 },
];

const CADENAS = [
  { a: [-5.7, 8.1, -16.2], b: [-5.2, 2.9, -16.5], caida: 0.7 },
  { a: [-6.1, 6.0, -15.7], b: [-4.6, 2.3, -16.2], caida: 0.9 },
  { a: [-1.7, 2.6, -16.3], b: [-0.4, 1.9, -16.2], caida: 0.4 },
  { a: [8.6, 1.8, -15.9], b: [11.3, 2.6, -11.1], caida: 1.1 },
  { a: [14.6, 2.7, -10.9], b: [16.2, 3.6, -7.5], caida: 0.8 },
  { a: [-15.9, 3.3, -7.2], b: [-18.3, 0.8, -3.8], caida: 1.0 },
  { a: [10.55, 2.2, 17.4], b: [15.8, -6.2, 13.6], caida: 1.4 },
];

const VECINOS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const clave = (i, k) => (i + 64) * 256 + (k + 64);
const desclave = (c) => [Math.floor(c / 256) - 64, (c % 256) - 64];
const centro = (i) => (i + 0.5) * V;

const bloquesDeTorre = (torre) => {
  const i0 = Math.round(torre.x / V - torre.ancho / 2);
  const k0 = Math.round(torre.z / V - torre.fondo / 2);
  return { i0, k0, i1: i0 + torre.ancho - 1, k1: k0 + torre.fondo - 1, jArriba: Math.round(torre.alto / V) - 1 };
};

const radioExterior = (i, k) => {
  const cerca = Math.sin(Math.atan2(k, i));
  const grupo = hash3(Math.floor(i / 2), 5, Math.floor(k / 2));
  const saliente = grupo > 0.5 ? (grupo - 0.5) * 2 * (2.4 + 0.8 * cerca) : 0;
  return 18.9 + 0.5 * cerca + 0.6 * ruido2(i * 0.3, k * 0.3, 3) + saliente;
};

const profundidadEn = (i, k, a) => {
  const angulo = Math.atan2(k, i);
  const lateral = 1 - 0.8 * Math.pow(Math.abs(Math.cos(angulo)), 1.5);
  const frontal = 0.2 + 0.8 * Math.pow(Math.max(0, Math.sin(angulo)), 1.5);
  const base = (2.2 + 1.6 * ruido2(i * 0.2, k * 0.2, 11) + hash3(i, 32, k) * 0.8) * (0.55 + 0.45 * lateral);
  if (a < 15.5) return base + 1.5 * (1 - a / 15.5);
  const ci = Math.floor(i / 2);
  const ck = Math.floor(k / 2);
  if (hash3(ci, 31, ck) < 0.38) return base + hash3(i, 33, k) * 1.5;
  const largo = (1.5 + 6.5 * hash3(ci, 35, ck)) * Math.min(1, (a - 15.5) / 3.5) * lateral * frontal;
  return base + largo * (0.75 + 0.25 * hash3(i, 36, k));
};

export const crearIsla = (material) => {
  const alturas = new Map();
  const fondos = new Map();
  const lavas = new Set();

  for (let i = -32; i < 32; i++) {
    for (let k = -32; k < 32; k++) {
      const a = apotema(centro(i), centro(k));
      if (a > radioExterior(i, k)) continue;
      const charco = a > ANILLO_INTERIOR && a < 19.6 && ruido2(i * 0.5, k * 0.5, 8) > 0.6;
      const lejos = k < 0 ? 1.4 : 2.6;
      const arriba = a > ANILLO_INTERIOR && !charco ? -1 + Math.floor(ruido2(i * 0.4, k * 0.4, 5) * lejos + hash3(i, 1, k) * 0.6) : -2 + charco;
      alturas.set(clave(i, k), arriba);
      if (charco) lavas.add(clave(i, k));
      fondos.set(clave(i, k), -Math.round(profundidadEn(i, k, a) / V));
    }
  }

  const levantar = (i, k, arriba) => {
    const a = apotema(centro(i), centro(k));
    if (a < ANILLO_TORRES) return;
    const c = clave(i, k);
    if (!fondos.has(c)) fondos.set(c, -Math.round(profundidadEn(i, k, a) / V));
    alturas.set(c, Math.max(alturas.get(c) ?? -2, arriba));
    lavas.delete(c);
  };

  const torres = new Map();
  for (const torre of TORRES) {
    const b = bloquesDeTorre(torre);
    torres.set(torre.id, { ...torre, ...b });
    for (let i = b.i0; i <= b.i1; i++) {
      for (let k = b.k0; k <= b.k1; k++) {
        const esquinaX = i === b.i0 || i === b.i1;
        const esquinaZ = k === b.k0 || k === b.k1;
        const azar = hash3(i, 41, k);
        const raiz = -Math.round(
          (profundidadEn(i, k, apotema(centro(i), centro(k))) + (1.5 + 3.5 * hash3(b.i0, 37, b.k0)) * Math.max(0.15, torre.z / 18)) / V,
        );
        let arriba = b.jArriba;
        if (!torre.brasero && esquinaX && esquinaZ && azar < 0.55) arriba -= 1 + Math.floor(azar * 3);
        else if (!torre.brasero && (esquinaX || esquinaZ) && azar < 0.18) arriba -= 1;
        levantar(i, k, arriba);
        const c = clave(i, k);
        if (fondos.has(c)) fondos.set(c, Math.min(fondos.get(c), raiz + (esquinaX || esquinaZ ? Math.round(azar * 3) : 0)));
      }
    }

    const contrafuertes = torre.alto > 5 ? 1 : 0;
    for (let n = 0; n < contrafuertes; n++) {
      const azar = (s) => hash3(b.i0 + s, 90 + n, b.k0);
      const lado = Math.floor(azar(0) * 4);
      const largo = 2 + Math.floor(azar(1) * 2);
      const grosor = 1 + Math.floor(azar(2) * 2);
      const altura = Math.round(b.jArriba * (0.3 + 0.2 * azar(3)));
      const libre = (lado < 2 ? torre.fondo : torre.ancho) - largo;
      const inicio = Math.floor(azar(4) * Math.max(1, libre + 1));
      for (let s = 0; s < largo; s++) {
        for (let g = 1; g <= grosor; g++) {
          const h = altura - (g - 1) - (hash3(s, g, b.i0 + n) < 0.3 ? 1 : 0);
          if (lado === 0) levantar(b.i0 - g, b.k0 + inicio + s, h);
          else if (lado === 1) levantar(b.i1 + g, b.k0 + inicio + s, h);
          else if (lado === 2) levantar(b.i0 + inicio + s, b.k0 - g, h);
          else levantar(b.i0 + inicio + s, b.k1 + g, h);
        }
      }
    }
  }

  const cascadas = [];
  for (const canal of CANALES) {
    const angulo = Math.round(Math.atan2(canal.z, canal.x) / (Math.PI / 4)) * (Math.PI / 4);
    const eje = [Math.cos(angulo), Math.sin(angulo)];
    const ancho = canal.ancho * V;
    const medir = (c) => {
      const [i, k] = desclave(c);
      const x = centro(i);
      const z = centro(k);
      return {
        lateral: Math.abs(-(x - canal.x) * eje[1] + (z - canal.z) * eje[0]),
        frente: (x - canal.x) * eje[0] + (z - canal.z) * eje[1],
        a: apotema(x, z),
      };
    };
    let exterior = 0;
    const franja = [];
    for (const c of alturas.keys()) {
      const { lateral, frente, a } = medir(c);
      if (frente < -6 || a < ANILLO_INTERIOR - 1 || lateral > ancho / 2 + 0.01) continue;
      franja.push(c);
      exterior = Math.max(exterior, a);
    }
    for (const c of [...alturas.keys()]) {
      const { lateral, frente, a } = medir(c);
      if (frente > -6 && lateral > ancho / 2 + 0.01 && lateral < ancho / 2 + 1.6 && a > exterior + 0.01) alturas.delete(c);
    }
    for (const c of franja) {
      if (medir(c).a < ANILLO_INTERIOR) continue;
      alturas.set(c, -1);
      lavas.add(c);
    }
    const avance = exterior + (V * (Math.abs(eje[0]) + Math.abs(eje[1]))) / 2 + 0.05 - apotema(canal.x, canal.z);
    cascadas.push({
      posicion: new THREE.Vector3(canal.x + eje[0] * avance, 0, canal.z + eje[1] * avance),
      normal: new THREE.Vector3(eje[0], 0, eje[1]),
      ancho: ancho - 0.08,
    });
  }

  const vox = new Voxeles();
  for (const [c, arriba] of alturas) {
    const [i, k] = desclave(c);
    vox.columna(i, k, fondos.get(c), arriba);
    if (lavas.has(c)) vox.poner(i, arriba, k, TIPO.lava);
  }

  const conEstandarte = new Set(ESTANDARTES.map((e) => `${e.torre}:${e.cara[0]},${e.cara[2]}`));
  for (const torre of torres.values()) {
    const perimetro = [];
    for (let i = torre.i0; i <= torre.i1; i++) perimetro.push([i, torre.k0, 0, -1], [i, torre.k1, 0, 1]);
    for (let k = torre.k0 + 1; k < torre.k1; k++) perimetro.push([torre.i0, k, -1, 0], [torre.i1, k, 1, 0]);
    for (const [i, k, di, dk] of perimetro) {
      const arriba = alturas.get(clave(i, k));
      if (arriba === undefined) continue;
      if (!torre.brasero && torre.ancho >= 3 && arriba === torre.jArriba && (i + k) % 2 === 0) vox.poner(i, arriba + 1, k);
      if (conEstandarte.has(`${torre.id}:${di},${dk}`) || alturas.has(clave(i + di, k + dk))) continue;
      if (hash3(i, 81, k) < 0.3) {
        const j = Math.floor(hash3(i, 82, k) * Math.max(1, arriba - 1));
        const largo = 1 + Math.floor(hash3(i, 83, k) * 2);
        for (let s = 0; s < largo; s++) vox.poner(i + di, j - s, k + dk, TIPO.piedra, 0.95);
      }
    }
  }

  for (const torre of torres.values()) {
    if (torre.lavaArriba) {
      for (let i = torre.i0 + 1; i < torre.i1; i++) {
        for (let k = torre.k0 + 1; k < torre.k1; k++) vox.poner(i, torre.jArriba, k, TIPO.lava);
      }
    }
    if (torre.jArriba > 2) {
      const ventanas = torre.jArriba > 4 ? 2 : 1;
      for (let v = 0; v < ventanas; v++) {
        const lado = v === 0 ? 3 : torre.x > 0 ? 0 : 1;
        const alto = torre.jArriba > 6 ? 3 : 2;
        const base = v === 0 ? Math.max(0, torre.jArriba - alto - 2) : 0;
        const largo = lado < 2 ? torre.k1 - torre.k0 : torre.i1 - torre.i0;
        const posicion = 1 + Math.floor(hash3(torre.i0, 61 + v, torre.k0) * Math.max(1, largo - 1));
        for (let j = base; j < base + alto; j++) {
          if (lado === 0) vox.poner(torre.i0, j, torre.k0 + posicion, TIPO.ventana);
          else if (lado === 1) vox.poner(torre.i1, j, torre.k0 + posicion, TIPO.ventana);
          else vox.poner(torre.i0 + posicion, j, torre.k1, TIPO.ventana);
        }
      }
    }
  }

  for (const [c, arriba] of alturas) {
    const [i, k] = desclave(c);
    if (apotema(centro(i), centro(k)) < 18.5) continue;
    const libres = VECINOS.filter(([di, dk]) => !alturas.has(clave(i + di, k + dk)));
    if (!libres.length) continue;
    const fondo = fondos.get(c);
    const azar = hash3(i, 71, k);
    if (azar < 0.3) {
      const inicio = fondo + 2 + Math.floor(hash3(i, 72, k) * Math.max(1, arriba - fondo - 8));
      const largo = 3 + Math.floor(hash3(i, 73, k) * 5);
      for (let j = inicio; j < Math.min(inicio + largo, arriba - 1); j++) vox.poner(i, j, k, TIPO.veta);
    } else if (azar > 0.86) {
      const [di, dk] = libres[Math.floor(hash3(i, 75, k) * libres.length)];
      const j = fondo + 2 + Math.floor(hash3(i, 74, k) * Math.max(1, arriba - fondo - 3));
      const largo = 1 + Math.floor(hash3(i, 76, k) * 3);
      for (let s = 0; s < largo; s++) vox.poner(i + di, j + s, k + dk, TIPO.piedra, 0.95);
    }
  }

  const malla = new THREE.Mesh(vox.geometria(new THREE.Color(0x76626a)), material);

  const braseros = [];
  for (const torre of torres.values()) {
    if (!torre.brasero) continue;
    braseros.push(
      new THREE.Vector3(((torre.i0 + torre.i1 + 1) / 2) * V, (torre.jArriba + 1) * V, ((torre.k0 + torre.k1 + 1) / 2) * V),
    );
  }

  const estandartes = ESTANDARTES.map((e) => {
    const torre = torres.get(e.torre);
    const cx = ((torre.i0 + torre.i1 + 1) / 2) * V;
    const cz = ((torre.k0 + torre.k1 + 1) / 2) * V;
    const mx = ((torre.i1 - torre.i0 + 1) / 2) * V;
    const mz = ((torre.k1 - torre.k0 + 1) / 2) * V;
    const [nx, , nz] = e.cara;
    return {
      posicion: new THREE.Vector3(
        cx + nx * (mx + 0.08) + (nz !== 0 ? e.desplazamiento : 0),
        e.arriba,
        cz + nz * (mz + 0.08) + (nx !== 0 ? e.desplazamiento : 0),
      ),
      normal: new THREE.Vector3(nx, 0, nz),
      alto: e.alto,
      ancho: e.ancho,
    };
  });

  return {
    malla,
    braseros,
    estandartes,
    cascadas,
    cadenas: CADENAS.map((c) => ({ a: new THREE.Vector3(...c.a), b: new THREE.Vector3(...c.b), caida: c.caida })),
  };
};
