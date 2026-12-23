import * as THREE from 'three';
import * as CANNON from 'cannon-es';

/**
 * 주사위 물리.
 * 던지는 장면을 물리 엔진으로 먼저 끝까지 계산해 두고, 멈췄을 때 위로 오는 면이
 * 서버가 정한 눈이 되도록 처음 자세만 돌려 놓은 뒤 그대로 재생합니다.
 */

export const DIE = 0.74;
/** BoxGeometry 면 순서(+x,-x,+y,-y,+z,-z)의 눈. 마주 보는 면의 합은 7 */
export const FACE_VALUES = [2, 5, 1, 6, 3, 4];
const NORMALS = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1),
];

export interface ThrowTrack {
  /** 프레임별 위치·자세(60fps) */
  frames: { p: THREE.Vector3; q: THREE.Quaternion }[];
  /** 부딪힌 시각(초)과 세기 */
  hits: { t: number; power: number; at: THREE.Vector3 }[];
}

const STEP = 1 / 120;
export const THROW_SECONDS = 3.4;
/** 이 시각까지는 힘차게 구르고, 그 뒤로 잦아듭니다. */
const ROLL_UNTIL = 2.3;
/** 한 번 던질 때 최소한 이만큼은 돌아야 합니다(바퀴). */
const MIN_TURNS = 4.5;

/** 바닥에 닿은 주사위가 면으로 주저앉지 않고 계속 데굴데굴 구르게 밀어 줍니다. */
function keepRolling(b: CANNON.Body, t: number): void {
  const want = 10.5 - 5 * (t / ROLL_UNTIL);
  const speed = Math.hypot(b.velocity.x, b.velocity.z);
  if (speed < 0.05) return;
  const dx = b.velocity.x / speed;
  const dz = b.velocity.z / speed;
  const next = speed < want ? speed + (want - speed) * 0.2 : speed;
  b.velocity.x = dx * next;
  b.velocity.z = dz * next;
  const spin = next / (DIE * 0.6);
  b.angularVelocity.x += (dz * spin - b.angularVelocity.x) * 0.2;
  b.angularVelocity.z += (-dx * spin - b.angularVelocity.z) * 0.2;
}

/** 기록 전체에서 돈 바퀴 수 */
function turns(track: ThrowTrack): number {
  let a = 0;
  for (let i = 1; i < track.frames.length; i++) a += track.frames[i].q.angleTo(track.frames[i - 1].q);
  return a / (Math.PI * 2);
}

function trySimulate(count: number, half: { x: number; z: number }): { tracks: ThrowTrack[]; tops: number[] } | null {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -30, 0) });
  world.allowSleep = false;
  const matDie = new CANNON.Material('die');
  const matFelt = new CANNON.Material('felt');
  world.addContactMaterial(new CANNON.ContactMaterial(matDie, matFelt, { friction: 0.45, restitution: 0.46 }));
  const matWall = new CANNON.Material('wall');
  world.addContactMaterial(new CANNON.ContactMaterial(matDie, matWall, { friction: 0.2, restitution: 0.72 }));
  world.addContactMaterial(new CANNON.ContactMaterial(matDie, matDie, { friction: 0.1, restitution: 0.5 }));

  const plane = (pos: [number, number, number], euler: [number, number, number], wall = true) => {
    const b = new CANNON.Body({ mass: 0, material: wall ? matWall : matFelt, shape: new CANNON.Plane() });
    b.position.set(...pos);
    b.quaternion.setFromEuler(...euler);
    world.addBody(b);
  };
  plane([0, 0, 0], [-Math.PI / 2, 0, 0], false);
  plane([-half.x, 0, 0], [0, Math.PI / 2, 0]);
  plane([half.x, 0, 0], [0, -Math.PI / 2, 0]);
  plane([0, 0, -half.z], [0, 0, 0]);
  plane([0, 0, half.z], [0, Math.PI, 0]);

  const side = Math.random() < 0.5 ? 1 : -1;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const bodies = Array.from({ length: count }, (_, i) => {
    const b = new CANNON.Body({ mass: 1, material: matDie, shape: new CANNON.Box(new CANNON.Vec3(DIE / 2, DIE / 2, DIE / 2)) });
    b.position.set(side * (half.x - 0.6), 2.1 + i * 0.25, half.z - 0.6 - i * 0.95);
    const vx = -side * rnd(10, 13);
    const vz = -rnd(4, 7);
    b.velocity.set(vx, rnd(0.5, 2), vz);
    // 날아가는 방향으로 앞구르기하듯 돕니다.
    b.angularVelocity.set(vz * 2.6 + rnd(-5, 5), rnd(-8, 8), -vx * 2.2 + rnd(-5, 5));
    b.quaternion.setFromEuler(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    b.linearDamping = 0.03;
    b.angularDamping = 0.04;
    world.addBody(b);
    return b;
  });

  const tracks: ThrowTrack[] = bodies.map(() => ({ frames: [], hits: [] }));
  let t = 0;
  bodies.forEach((b, i) => {
    let last = -1;
    b.addEventListener('collide', (e: { contact: CANNON.ContactEquation }) => {
      const power = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (power > 1.4 && t - last > 0.07) {
        last = t;
        tracks[i].hits.push({ t, power, at: new THREE.Vector3(b.position.x, 0.02, b.position.z) });
      }
    });
  });

  const steps = Math.round(THROW_SECONDS / STEP);
  for (let s = 0; s < steps; s++) {
    // 끝으로 갈수록 천의 마찰로 잦아들게
    const fade = Math.max(0, Math.min(1, (t - ROLL_UNTIL) / 0.5));
    bodies.forEach((b) => {
      if (fade > 0) b.angularDamping = b.linearDamping = 0.05 + fade * 0.75;
      else if (b.position.y < DIE * 0.72) keepRolling(b, t);
    });
    world.step(STEP);
    t += STEP;
    if (s % 2 === 0) {
      bodies.forEach((b, i) =>
        tracks[i].frames.push({
          p: new THREE.Vector3(b.position.x, b.position.y, b.position.z),
          q: new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w),
        })
      );
    }
  }

  const tops: number[] = [];
  for (const [i, b] of bodies.entries()) {
    if (b.velocity.length() > 0.5 || b.position.y > DIE / 2 + 0.06) return null;
    const q = tracks[i].frames[tracks[i].frames.length - 1].q;
    let best = 0;
    let bestY = -2;
    NORMALS.forEach((n, k) => {
      const y = n.clone().applyQuaternion(q).y;
      if (y > bestY) {
        bestY = y;
        best = k;
      }
    });
    if (bestY < 0.985) return null;
    // 남은 기울기를 마지막 몇 프레임에 걸쳐 없앱니다.
    const fix = new THREE.Quaternion().setFromUnitVectors(NORMALS[best].clone().applyQuaternion(q), new THREE.Vector3(0, 1, 0));
    const f = tracks[i].frames;
    const N = 12;
    for (let k = 0; k < N; k++) {
      const fr = f[f.length - N + k];
      const part = new THREE.Quaternion().slerp(fix, (k + 1) / N);
      fr.q.premultiply(part);
      fr.p.y += (DIE / 2 - fr.p.y) * ((k + 1) / N);
    }
    tops.push(best);
  }
  return { tracks, tops };
}

/** 원하는 눈이 위로 오는 던지기 기록을 만듭니다. */
export function simulateThrow(values: number[], half: { x: number; z: number }): ThrowTrack[] {
  for (let attempt = 0; attempt < 24; attempt++) {
    const r = trySimulate(values.length, half);
    // 끝까지 못 찾는 일이 없도록 뒤쪽 시도에서는 바퀴 수를 따지지 않습니다.
    if (!r || (attempt < 8 && r.tracks.some((tr) => turns(tr) < MIN_TURNS))) continue;
    r.tracks.forEach((track, i) => {
      const want = FACE_VALUES.indexOf(values[i]);
      const pre = new THREE.Quaternion().setFromUnitVectors(NORMALS[want], NORMALS[r.tops[i]]);
      track.frames.forEach((f) => f.q.multiply(pre));
    });
    return r.tracks;
  }
  // 드물게 모두 실패하면 놓인 자세만 돌려줍니다.
  return values.map((v, i) => ({ frames: [restPose(v, i, values.length)], hits: [] }));
}

/** 트레이에 가만히 놓인 자세 */
export function restPose(value: number, i: number, count: number) {
  const q = new THREE.Quaternion().setFromUnitVectors(NORMALS[FACE_VALUES.indexOf(value)], new THREE.Vector3(0, 1, 0));
  q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.35 - i * 0.7));
  return { p: new THREE.Vector3((i - (count - 1) / 2) * 1.3, DIE / 2, 0.1), q };
}
