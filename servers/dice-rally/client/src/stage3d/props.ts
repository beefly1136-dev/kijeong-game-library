import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Tile } from '../types';
import { cardBack, rouletteTexture, type IconMap } from './textures';

/** 게임판 위에 놓는 작은 소품 */

const M = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

const goldMat = M('#d99a2b', 0.3, 1);

export function coinGeometry(): THREE.BufferGeometry {
  const pts = [[0, 0], [0.1, 0], [0.13, 0.006], [0.135, 0.02], [0.13, 0.034], [0.115, 0.036], [0.105, 0.028], [0, 0.028]].map(
    ([a, b]) => new THREE.Vector2(a, b)
  );
  return new THREE.LatheGeometry(pts, 28);
}
export { goldMat };

export function coinPile(n: number, spread = 0.3): THREE.Group {
  const g = new THREE.Group();
  const geo = coinGeometry();
  const stacks = [[0, 0], [spread, 0.08], [0.12, spread * 0.95]];
  for (let i = 0; i < n; i++) {
    const [sx, sz] = stacks[i % 3];
    const level = Math.floor(i / 3);
    const c = mesh(geo, goldMat, sx + Math.sin(i * 5) * 0.015, level * 0.037, sz + Math.cos(i * 7) * 0.015);
    c.scale.setScalar(1.15);
    g.add(c);
  }
  const lean = mesh(geo, goldMat, -spread * 0.75, 0.06, 0.2);
  lean.rotation.set(0.5, 0, 0.5);
  g.add(lean);
  return g;
}

export function cardDeck(color: string, icon: HTMLImageElement | undefined, label: string, n = 9): THREE.Group {
  const g = new THREE.Group();
  const geo = new RoundedBoxGeometry(0.82, 0.03, 1.12, 2, 0.013);
  const side = M('#f6ecd2', 0.8);
  const top = new THREE.MeshStandardMaterial({ map: cardBack(color, icon, label), roughness: 0.45 });
  for (let i = 0; i < n; i++) {
    const c = mesh(geo, i === n - 1 ? [side, side, top, side, side, side] : side, Math.sin(i * 3.1) * 0.018, 0.016 + i * 0.031, Math.cos(i * 2.3) * 0.018);
    c.rotation.y = Math.sin(i * 4.7) * 0.03;
    g.add(c);
  }
  return g;
}

function chest(): THREE.Group {
  const g = new THREE.Group();
  const wood = M('#8a4b1f', 0.6);
  g.add(mesh(new RoundedBoxGeometry(0.62, 0.3, 0.4, 2, 0.03), wood, 0, 0.15, 0));
  const lid = new THREE.Group();
  const lidMesh = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 24, 1, false, 0, Math.PI), wood);
  lidMesh.rotation.set(0, 0, Math.PI / 2);
  lid.add(lidMesh);
  [-0.2, 0.2].forEach((x) => {
    const band = mesh(new THREE.TorusGeometry(0.205, 0.018, 8, 24, Math.PI), goldMat, x, 0, 0);
    band.rotation.y = Math.PI / 2;
    lid.add(band);
    g.add(mesh(new THREE.BoxGeometry(0.045, 0.3, 0.42), goldMat, x, 0.15, 0));
  });
  lid.position.set(0, 0.3, -0.19);
  lidMesh.position.z = 0.19;
  lid.children.slice(1).forEach((b) => (b.position.z = 0.19));
  lid.rotation.x = -0.75;
  g.add(lid);
  g.add(mesh(new THREE.BoxGeometry(0.1, 0.12, 0.03), goldMat, 0, 0.25, 0.21));
  const coins = coinPile(6, 0.16);
  coins.scale.setScalar(0.8);
  coins.position.set(-0.05, 0.25, -0.03);
  g.add(coins);
  return g;
}

function palmIsland(): THREE.Group {
  const g = new THREE.Group();
  const sea = mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 32), new THREE.MeshPhysicalMaterial({ color: '#28b8d2', roughness: 0.08, clearcoat: 1 }), 0, 0.025, 0);
  g.add(sea);
  const sand = mesh(new THREE.SphereGeometry(0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#ecca86', 0.95), 0, 0.03, 0);
  sand.scale.y = 0.34;
  g.add(sand);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0.05, 0.35, 0), new THREE.Vector3(0.17, 0.62, 0)]);
  g.add(mesh(new THREE.TubeGeometry(curve, 12, 0.035, 8), M('#8b5a2b', 0.8)));
  const leafGeo = new THREE.SphereGeometry(1, 10, 6);
  const leafMat = M('#2fa84e', 0.6);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = mesh(leafGeo, leafMat, 0.17 + Math.cos(a) * 0.17, 0.61, Math.sin(a) * 0.17);
    leaf.scale.set(0.2, 0.016, 0.065);
    leaf.rotation.set(0, -a, -0.45, 'YXZ');
    g.add(leaf);
  }
  [0, 2, 4].forEach((a) => {
    const c = mesh(leafGeo, M('#6b3f1d', 0.7), 0.17 + Math.cos(a) * 0.045, 0.57, Math.sin(a) * 0.045);
    c.scale.setScalar(0.035);
    g.add(c);
  });
  return g;
}

function rouletteWheel(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.12, 40), M('#5b2c12', 0.35), 0, 0.06, 0));
  const face = mesh(
    new THREE.CylinderGeometry(0.39, 0.39, 0.04, 40),
    [goldMat, new THREE.MeshStandardMaterial({ map: rouletteTexture(['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#eab308']), roughness: 0.75, envMapIntensity: 0.4 }), goldMat],
    0,
    0.125,
    0
  );
  face.name = 'spin';
  g.add(face);
  const rim = mesh(new THREE.TorusGeometry(0.42, 0.03, 10, 48), goldMat, 0, 0.13, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  g.add(mesh(new THREE.SphereGeometry(0.075, 20, 14), goldMat, 0, 0.17, 0));
  return g;
}

function mic(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 28), M('#2a2433', 0.3, 0.6), 0, 0.025, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12), M('#c9cbd6', 0.2, 1), 0, 0.24, 0));
  const head = mesh(new THREE.CapsuleGeometry(0.1, 0.1, 8, 20), M('#ec4899', 0.35, 0.3), 0, 0.53, 0);
  g.add(head);
  const band = mesh(new THREE.TorusGeometry(0.102, 0.016, 8, 28), M('#e7e8ee', 0.2, 1), 0, 0.5, 0);
  band.rotation.x = Math.PI / 2;
  g.add(band);
  return g;
}

function mask(): THREE.Group {
  const g = new THREE.Group();
  const bag = mesh(new THREE.SphereGeometry(0.24, 24, 18), M('#5b3aa0', 0.85), 0, 0.2, 0);
  bag.scale.set(1.05, 0.9, 1);
  g.add(bag);
  g.add(mesh(new THREE.ConeGeometry(0.12, 0.16, 16), M('#5b3aa0', 0.85), 0, 0.46, 0)).children;
  const tie = mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 20), goldMat, 0, 0.405, 0);
  tie.rotation.x = Math.PI / 2;
  g.add(tie);
  const c = coinPile(4, 0.13);
  c.position.set(0.3, 0, 0.12);
  g.add(c);
  return g;
}

function arch(): THREE.Group {
  const g = new THREE.Group();
  const post = M('#c0342b', 0.4);
  [-0.6, 0.6].forEach((x) => {
    g.add(mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 14), post, x, 0.42, 0));
    g.add(mesh(new THREE.SphereGeometry(0.075, 16, 12), goldMat, x, 0.88, 0));
  });
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 112;
  const x = cv.getContext('2d') as CanvasRenderingContext2D;
  x.fillStyle = '#fff8e6';
  x.fillRect(0, 0, 512, 112);
  x.fillStyle = '#241a2c';
  for (let i = 0; i < 32; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 && (j < 1 || j > 5 || i < 4 || i > 27)) x.fillRect(i * 16, j * 16, 16, 16);
  x.fillStyle = '#c0342b';
  x.font = '66px "Jua", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('START', 256, 60);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const banner = mesh(new THREE.PlaneGeometry(1.16, 0.26, 16, 1), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }), 0, 0.7, 0);
  banner.name = 'flag';
  banner.rotation.x = -0.35;
  g.add(banner);
  return g;
}

/** 칸 안쪽에 세우는 소품(없는 종류는 null) */
export function tileProp(type: Tile['type']): THREE.Group | null {
  switch (type) {
    case 'start': return arch();
    case 'bonus': return chest();
    case 'island': return palmIsland();
    case 'roulette': return rouletteWheel();
    case 'offline': return mic();
    case 'steal': return mask();
    default: return null;
  }
}

export function sideDecks(icons: IconMap): { name: string; group: THREE.Group }[] {
  return [
    { name: 'quiz', group: cardDeck('#2563eb', icons.quiz, '퀴즈') },
    { name: 'minigame', group: cardDeck('#ea580c', icons.minigame, '게임') },
  ];
}
