import * as THREE from 'three';

/** 모둠 캐릭터 말: 옻칠한 나무 몸통 위에 동물 얼굴을 올린 미니어처 */

type Species =
  | 'fox' | 'penguin' | 'frog' | 'rabbit' | 'bear' | 'shiba'
  | 'cat' | 'dragon' | 'chick' | 'hamster' | 'koala' | 'panda';

const FACE: Record<Species, { main: string; second: string }> = {
  fox: { main: '#f5822c', second: '#fff3e2' },
  penguin: { main: '#2b3d6b', second: '#ffffff' },
  frog: { main: '#5fc56d', second: '#dcf7bf' },
  rabbit: { main: '#fbf6f4', second: '#ffc2d6' },
  bear: { main: '#a8683e', second: '#f3d2b0' },
  shiba: { main: '#dd9340', second: '#fff3e2' },
  cat: { main: '#f2c868', second: '#fff8e7' },
  dragon: { main: '#5ccaa0', second: '#d2f8e2' },
  chick: { main: '#ffd338', second: '#ffe98a' },
  hamster: { main: '#eda765', second: '#fff4e6' },
  koala: { main: '#9aa1b3', second: '#eadfe8' },
  panda: { main: '#fbfbfb', second: '#2a2735' },
};

const sphere = new THREE.SphereGeometry(1, 28, 20);
const cone = new THREE.ConeGeometry(1, 1, 20);
const cap = new THREE.CapsuleGeometry(1, 1.6, 6, 16);

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string, rough = 0.42, metal = 0): THREE.MeshStandardMaterial {
  const key = `${color}|${rough}|${metal}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    matCache.set(key, m);
  }
  return m;
}

function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  pos: [number, number, number],
  scale: [number, number, number],
  rot: [number, number, number] = [0, 0, 0]
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(...pos);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rot);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const bodyProfile = [
  [0, 0], [0.3, 0], [0.33, 0.025], [0.33, 0.075], [0.305, 0.1], [0.27, 0.115], [0.255, 0.15],
  [0.225, 0.24], [0.175, 0.36], [0.135, 0.46], [0.14, 0.5], [0.17, 0.53], [0.17, 0.56], [0.12, 0.6], [0, 0.6],
].map(([a, b]) => new THREE.Vector2(a, b));
const bodyGeo = new THREE.LatheGeometry(bodyProfile, 40);
const ringGeo = new THREE.TorusGeometry(0.305, 0.022, 10, 40);
const collarGeo = new THREE.TorusGeometry(0.155, 0.028, 10, 32);

export function speciesOf(avatar: string): Species {
  const m = avatar.match(/char-(\w+)\./);
  return (m && m[1] in FACE ? m[1] : 'bear') as Species;
}

/** 얼굴(머리 중심이 원점, 반지름 약 0.3) */
export function makeHead(species: Species): THREE.Group {
  const g = new THREE.Group();
  const { main, second } = FACE[species];
  const M = mat(main);
  const S = mat(second);
  const ink = mat('#1c1424', 0.12);
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const pink = mat('#ff8fae', 0.6);

  add(g, sphere, M, [0, 0, 0], [0.31, 0.285, 0.275]);

  const both = (fn: (s: 1 | -1) => void) => {
    fn(1);
    fn(-1);
  };
  let eyeY = 0.03;
  let eyeX = 0.115;
  let nose: string | null = '#1c1424';
  let eyes = true;

  switch (species) {
    case 'fox':
    case 'shiba':
    case 'cat': {
      const h = species === 'fox' ? 0.27 : 0.2;
      both((s) => {
        add(g, cone, M, [s * 0.185, 0.27, 0], [0.105, h, 0.07], [0, 0, -s * 0.28]);
        add(g, cone, species === 'cat' ? pink : S, [s * 0.182, 0.255, 0.035], [0.06, h * 0.7, 0.045], [0, 0, -s * 0.28]);
        add(g, sphere, S, [s * 0.115, -0.1, 0.155], [0.145, 0.115, 0.13]);
      });
      add(g, sphere, S, [0, -0.085, 0.235], [0.085, 0.06, 0.07]);
      if (species === 'shiba') both((s) => add(g, sphere, S, [s * 0.1, 0.125, 0.232], [0.035, 0.022, 0.02]));
      if (species === 'cat') {
        const stripe = mat('#c98f2f');
        [-0.07, 0, 0.07].forEach((x) => add(g, cap, stripe, [x, 0.215, 0.165], [0.012, 0.026, 0.012], [0.9, 0, 0]));
        nose = '#ff7f9c';
      }
      break;
    }
    case 'penguin':
      both((s) => add(g, sphere, S, [s * 0.095, -0.015, 0.16], [0.145, 0.165, 0.13]));
      add(g, sphere, S, [0, -0.11, 0.165], [0.18, 0.12, 0.13]);
      add(g, cone, mat('#ffa21f'), [0, -0.055, 0.33], [0.062, 0.12, 0.045], [Math.PI / 2, 0, 0]);
      nose = null;
      break;
    case 'frog':
      both((s) => {
        add(g, sphere, M, [s * 0.155, 0.225, 0.09], [0.105, 0.105, 0.1]);
        add(g, sphere, mat('#ffffff', 0.2), [s * 0.155, 0.235, 0.135], [0.077, 0.08, 0.07]);
        add(g, sphere, ink, [s * 0.15, 0.24, 0.185], [0.042, 0.05, 0.03]);
        add(g, sphere, white, [s * 0.15 - 0.014, 0.262, 0.212], [0.014, 0.014, 0.008]);
        add(g, sphere, mat('#3c8f47'), [s * 0.03, 0.0, 0.275], [0.01, 0.01, 0.008]);
      });
      add(g, sphere, S, [0, -0.13, 0.09], [0.225, 0.13, 0.19]);
      eyes = false;
      nose = null;
      break;
    case 'rabbit':
      both((s) => {
        add(g, cap, M, [s * 0.11, 0.43, -0.02], [0.062, 0.12, 0.045], [0, 0, -s * 0.13]);
        add(g, cap, S, [s * 0.112, 0.43, 0.015], [0.034, 0.095, 0.026], [0, 0, -s * 0.13]);
        add(g, sphere, M, [s * 0.05, -0.095, 0.235], [0.068, 0.055, 0.055]);
      });
      nose = '#ff7fa8';
      break;
    case 'bear':
    case 'hamster':
      both((s) => {
        add(g, sphere, M, [s * 0.215, 0.215, -0.01], [0.095, 0.095, 0.06]);
        add(g, sphere, species === 'bear' ? S : mat('#ffb7b7'), [s * 0.215, 0.213, 0.032], [0.056, 0.056, 0.035]);
        if (species === 'hamster') add(g, sphere, S, [s * 0.15, -0.09, 0.13], [0.15, 0.125, 0.14]);
      });
      add(g, sphere, S, [0, -0.085, 0.215], [0.115, 0.085, 0.09]);
      break;
    case 'koala':
      both((s) => {
        add(g, sphere, M, [s * 0.29, 0.12, -0.01], [0.145, 0.145, 0.075]);
        add(g, sphere, S, [s * 0.29, 0.115, 0.04], [0.09, 0.092, 0.045]);
      });
      add(g, sphere, mat('#2a2735', 0.25), [0, -0.035, 0.275], [0.055, 0.085, 0.05]);
      nose = null;
      break;
    case 'panda':
      both((s) => {
        add(g, sphere, S, [s * 0.215, 0.215, -0.01], [0.095, 0.095, 0.06]);
        add(g, sphere, S, [s * 0.12, 0.02, 0.205], [0.08, 0.092, 0.06], [0, 0, s * 0.5]);
      });
      add(g, sphere, M, [0, -0.09, 0.22], [0.1, 0.07, 0.075]);
      break;
    case 'dragon':
      both((s) => {
        add(g, cone, mat('#ffd84a', 0.35), [s * 0.14, 0.31, -0.02], [0.045, 0.17, 0.045], [-0.2, 0, -s * 0.25]);
        add(g, cone, mat('#ff8ab0'), [s * 0.31, 0.07, -0.03], [0.07, 0.17, 0.03], [0, 0, -s * 1.25]);
        add(g, sphere, ink, [s * 0.04, -0.06, 0.315], [0.013, 0.013, 0.01]);
      });
      add(g, sphere, S, [0, -0.09, 0.205], [0.15, 0.1, 0.125]);
      [0.29, 0.24, 0.12].forEach((y, i) => add(g, cone, mat('#ffd84a', 0.35), [0, y, -0.05 - i * 0.12], [0.04, 0.1, 0.03], [-0.5 * i, 0, 0]));
      nose = null;
      break;
    case 'chick':
      add(g, cone, mat('#ff9a2e'), [0, -0.05, 0.31], [0.052, 0.1, 0.042], [Math.PI / 2, 0, 0]);
      [-0.35, 0, 0.35].forEach((r) => add(g, cap, M, [r * 0.12, 0.315, 0], [0.022, 0.042, 0.022], [0, 0, -r]));
      nose = null;
      eyeY = 0.045;
      eyeX = 0.12;
      break;
  }

  if (eyes) {
    both((s) => {
      add(g, sphere, ink, [s * eyeX, eyeY, 0.247], [0.043, 0.053, 0.032]);
      const hi = add(g, sphere, white, [s * eyeX - 0.013, eyeY + 0.02, 0.275], [0.014, 0.014, 0.008]);
      hi.castShadow = false;
    });
  }
  both((s) => add(g, sphere, pink, [s * 0.195, -0.055, 0.2], [0.042, 0.026, 0.018]).castShadow = false);
  if (nose) add(g, sphere, mat(nose, 0.2), [0, -0.05, species === 'panda' || species === 'bear' || species === 'hamster' ? 0.3 : 0.3], [0.034, 0.024, 0.022]);
  return g;
}

export function makeFigure(avatar: string, color: string): THREE.Group {
  const g = new THREE.Group();
  const lacquer = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  const gold = mat('#e8b54a', 0.28, 1);
  const body = new THREE.Mesh(bodyGeo, lacquer);
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  add(g, ringGeo, gold, [0, 0.1, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  add(g, collarGeo, gold, [0, 0.545, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const head = makeHead(speciesOf(avatar));
  head.position.y = 0.83;
  // 위에서 내려다보는 카메라에 얼굴이 보이도록 고개를 듭니다.
  head.rotation.x = -0.42;
  head.scale.setScalar(1.12);
  head.name = 'head';
  g.add(head);
  return g;
}
