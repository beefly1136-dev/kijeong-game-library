import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { RoomState, Tile } from '../types';
import { DIE, FACE_VALUES, restPose, simulateThrow, THROW_SECONDS, type ThrowTrack } from './dice';
import { makeFigure } from './figures';
import { CoinBurst, ParticleField } from './particles';
import { coinPile, goldMat, sideDecks, tileProp } from './props';
import { boardTexture, dieFace, feltTextures, frameGlowTexture, glowTexture, type IconMap, ringTexture, textSprite, tileTexture, woodTextures } from './textures';

const PX = 1.86;
const PZ = 1.5;
const TILE_W = 1.76;
const TILE_D = 1.4;
const TILE_H = 0.13;
const BOARD_W = PX * 7 + 0.24;
const BOARD_D = PZ * 7 + 0.24;
const TRAY = { x: 2.55, z: 1.72 };
const HOP = 0.36;

export interface SceneHooks {
  /** 주사위가 바닥에 부딪힘(0~1) */
  onDiceHit(power: number): void;
  /** 주사위가 멈춤 */
  onDiceSettled(): void;
  onHop(): void;
}

export function tilePos(index: number): THREE.Vector3 {
  let c: number;
  let r: number;
  if (index <= 6) [c, r] = [index, 0];
  else if (index <= 12) [c, r] = [6, index - 6];
  else if (index <= 18) [c, r] = [18 - index, 6];
  else [c, r] = [0, 24 - index];
  return new THREE.Vector3((c - 3) * PX, 0, (r - 3) * PZ);
}

interface Pawn {
  id: string;
  group: THREE.Group;
  shell: THREE.Group;
  avatar: string;
  color: string;
  tile: number;
  /** 앞으로 뛸 칸들 */
  queue: { tile: number; high: boolean }[];
  hop: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; height: number; tile: number } | null;
  squash: number;
  glow: THREE.Sprite;
}

interface TileObj {
  mesh: THREE.Mesh;
  press: number;
  flash: number;
  glow: THREE.Mesh;
}

export class BoardScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(27, 1.6, 0.5, 80);
  private hooks: SceneHooks;
  private raf = 0;
  private last = 0;
  private time = 0;
  private disposed = false;

  private tiles: TileObj[] = [];
  private tileGroup = new THREE.Group();
  private boardKey = '';
  private icons: IconMap = {};
  private pawns = new Map<string, Pawn>();
  private spins: THREE.Object3D[] = [];

  private dice: { mesh: THREE.Mesh; golden: boolean }[] = [];
  private diceMats: { normal: THREE.Material[]; gold: THREE.Material[] } | null = null;
  private throwState: { tracks: ThrowTrack[]; t: number; settled: boolean; hitIdx: number[] } | null = null;
  private diceGroup = new THREE.Group();
  private trayGlow: THREE.Mesh;

  private light = new ParticleField(true);
  private dust = new ParticleField(false);
  private coins = new CoinBurst();
  private rings: { mesh: THREE.Mesh; t: number; dur: number; size: number }[] = [];
  private floats: { s: THREE.Sprite; t: number; from: THREE.Vector3 }[] = [];
  private beacon: THREE.Group;
  private beaconTile = -1;
  private marker: THREE.Mesh;

  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.PointLight;
  private shake = 0;
  private mode: 'home' | 'roll' | 'move' | 'event' = 'home';
  private currentId = '';
  private fever = false;
  private camPos = new THREE.Vector3(0, 30, 16);
  private camLook = new THREE.Vector3(0, 0, 0);
  private intro = 0;
  private sideFrac = 0;
  private home = { pos: new THREE.Vector3(), look: new THREE.Vector3() };

  private perf = { frames: 0, time: 0, level: 0, lock: false };
  private pixelRatio: number;
  private dirtTimer = 0;

  constructor(canvas: HTMLCanvasElement, hooks: SceneHooks, icons: IconMap, lockQuality = false) {
    this.hooks = hooks;
    this.icons = icons;
    this.perf.lock = lockQuality;
    if (lockQuality) this.intro = 1;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene.environmentIntensity = 0.42;
    pm.dispose();
    this.scene.background = new THREE.Color('#1c0f08');

    this.scene.add(new THREE.HemisphereLight('#fff1da', '#54331c', 0.55));
    this.keyLight = new THREE.DirectionalLight('#ffe7c2', 2.7);
    this.keyLight.position.set(-7, 14, -5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    const sc = this.keyLight.shadow.camera;
    sc.left = -10;
    sc.right = 10;
    sc.top = 9;
    sc.bottom = -9;
    sc.near = 2;
    sc.far = 34;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.radius = 4;
    this.scene.add(this.keyLight);
    this.rimLight = new THREE.PointLight('#ffb35c', 26, 18, 1.8);
    this.rimLight.position.set(0, 4.6, 0.6);
    this.scene.add(this.rimLight);

    this.buildTable();
    this.scene.add(this.tileGroup, this.diceGroup, this.light.points, this.dust.points, this.coins.mesh);

    const add = (map: THREE.Texture, color: string, opacity: number) =>
      new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.trayGlow = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.6), add(glowTexture(), '#ffcf70', 0));
    this.trayGlow.rotation.x = -Math.PI / 2;
    this.trayGlow.position.y = 0.03;
    this.scene.add(this.trayGlow);

    // 도착 칸 표시(빛기둥)
    this.beacon = new THREE.Group();
    const beamGeo = new THREE.CylinderGeometry(0.62, 0.72, 2.6, 36, 1, true);
    const cv = document.createElement('canvas');
    cv.width = 4;
    cv.height = 128;
    const cx = cv.getContext('2d') as CanvasRenderingContext2D;
    const gr = cx.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(255,255,255,0.85)');
    cx.fillStyle = gr;
    cx.fillRect(0, 0, 4, 128);
    const beamMat = add(new THREE.CanvasTexture(cv), '#ffd873', 0.55);
    beamMat.side = THREE.DoubleSide;
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 1.4;
    this.beacon.add(beam);
    this.beacon.visible = false;
    this.scene.add(this.beacon);

    // 지금 차례 화살표
    this.marker = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 4), new THREE.MeshStandardMaterial({ color: '#ffcf3a', roughness: 0.25, metalness: 0.7, emissive: '#c77700', emissiveIntensity: 0.6 }));
    this.marker.rotation.x = Math.PI;
    this.marker.castShadow = true;
    this.marker.visible = false;
    this.scene.add(this.marker);

    this.setDice([1], false);
    // 화면이 켜질 때 글꼴이 준비되면 글씨를 다시 그립니다.
    document.fonts
      ?.load('48px "Jua"', '주사위랠리출발완주보너스퀴즈가위바보점수뺏기미니게임무인도현장미션룰렛0123456789GOSTART+-')
      .then(() => {
        if (this.disposed) return;
        this.boardMat.map = boardTexture(BOARD_W, BOARD_D);
        this.boardMat.needsUpdate = true;
        const b = this.boardData;
        this.boardKey = '';
        if (b) this.setBoard(b);
        this.placeDecks();
      })
      .catch(() => {});
  }

  private boardMat = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  private boardData: Tile[] | null = null;
  private deckGroup = new THREE.Group();

  private buildTable(): void {
    const table = woodTextures({ dark: [70, 36, 17], light: [142, 84, 45], planks: 5, seed: 11, repeat: [2, 2] });
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 34),
      new THREE.MeshStandardMaterial({ map: table.map, bumpMap: table.bump, bumpScale: 1.4, roughness: 0.55 })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.42;
    plane.receiveShadow = true;
    this.scene.add(plane);

    // 호두나무 테두리
    const frame = woodTextures({ size: 512, dark: [48, 22, 10], light: [116, 62, 30], seed: 23, repeat: [1.5, 1] });
    const frameMat = new THREE.MeshPhysicalMaterial({ map: frame.map, bumpMap: frame.bump, bumpScale: 0.8, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const rimW = 0.36;
    const box = (w: number, h: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.07), frameMat);
      m.position.set(x, -0.1, z);
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
    };
    box(BOARD_W + rimW * 2, 0.5, rimW, 0, -(BOARD_D + rimW) / 2);
    box(BOARD_W + rimW * 2, 0.5, rimW, 0, (BOARD_D + rimW) / 2);
    box(rimW, 0.5, BOARD_D, -(BOARD_W + rimW) / 2, 0);
    box(rimW, 0.5, BOARD_D, (BOARD_W + rimW) / 2, 0);
    // 황동 모서리
    const corner = new RoundedBoxGeometry(0.74, 0.12, 0.74, 2, 0.04);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const c = new THREE.Mesh(corner, goldMat);
        c.position.set(sx * (BOARD_W / 2 + rimW - 0.32), 0.115, sz * (BOARD_D / 2 + rimW - 0.32));
        c.castShadow = c.receiveShadow = true;
        this.scene.add(c);
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), goldMat);
        rivet.scale.y = 0.6;
        rivet.position.set(c.position.x + sx * 0.12, 0.18, c.position.z + sz * 0.12);
        this.scene.add(rivet);
      }
    }

    // 인쇄된 게임판
    this.boardMat.map = boardTexture(BOARD_W, BOARD_D);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_D), this.boardMat);
    board.rotation.x = -Math.PI / 2;
    board.position.y = -0.005;
    board.receiveShadow = true;
    this.scene.add(board);

    // 펠트 주사위 트레이
    const felt = feltTextures([22, 108, 72]);
    const tray = new THREE.Mesh(
      new THREE.PlaneGeometry(TRAY.x * 2, TRAY.z * 2),
      new THREE.MeshStandardMaterial({ map: felt.map, bumpMap: felt.bump, bumpScale: 2, roughness: 0.96 })
    );
    tray.rotation.x = -Math.PI / 2;
    tray.position.y = 0.012;
    tray.receiveShadow = true;
    this.scene.add(tray);
    const wall = (w: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, 0.36, d, 3, 0.07), frameMat);
      m.position.set(x, 0.15, z);
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
    };
    wall(TRAY.x * 2 + 0.44, 0.22, 0, -TRAY.z - 0.11);
    wall(TRAY.x * 2 + 0.44, 0.22, 0, TRAY.z + 0.11);
    wall(0.22, TRAY.z * 2, -TRAY.x - 0.11, 0);
    wall(0.22, TRAY.z * 2, TRAY.x + 0.11, 0);
    const stud = new THREE.SphereGeometry(0.06, 14, 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const s = new THREE.Mesh(stud, goldMat);
      s.position.set(sx * (TRAY.x + 0.11), 0.34, sz * (TRAY.z + 0.11));
      this.scene.add(s);
    }

    this.scene.add(this.deckGroup);
    this.placeDecks();

    // 탁자 위 소품
    const pile = coinPile(14, 0.34);
    pile.position.set(-BOARD_W / 2 - 1.15, -0.41, 2.6);
    pile.scale.setScalar(1.35);
    this.scene.add(pile);
    [[-BOARD_W / 2 - 1.25, -1.3, '#e11d48'], [-BOARD_W / 2 - 0.95, -2.2, '#2563eb']].forEach(([x, z, color], i) => {
      const die = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.46, 3, 0.07), new THREE.MeshPhysicalMaterial({ color: color as string, roughness: 0.15, clearcoat: 1, transmission: 0 }));
      die.position.set(x as number, -0.19, z as number);
      die.rotation.y = 0.5 + i;
      die.castShadow = true;
      this.scene.add(die);
    });
  }

  private placeDecks(): void {
    this.deckGroup.clear();
    sideDecks(this.icons).forEach(({ group }, i) => {
      group.position.set((i ? 1 : -1) * 3.42, 0, i ? -0.75 : 0.85);
      group.rotation.y = (i ? -1 : 1) * 0.12;
      this.deckGroup.add(group);
    });
  }

  // ---- 게임판 칸 ----

  private setBoard(board: Tile[]): void {
    this.boardData = board;
    const key = board.map((t) => t.type + t.shortTitle).join(',');
    if (key === this.boardKey) return;
    this.boardKey = key;
    this.tileGroup.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.tile) (m.material as THREE.MeshStandardMaterial[]).forEach((x) => { x.map?.dispose(); x.dispose(); });
    });
    this.tileGroup.clear();
    this.tiles = [];
    this.spins = [];
    const geo = new RoundedBoxGeometry(TILE_W, TILE_H, TILE_D, 3, 0.055);
    const glowTex = frameGlowTexture();
    board.forEach((tile) => {
      const pos = tilePos(tile.index);
      const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(tile.color).multiplyScalar(0.55), roughness: 0.6 });
      const top = new THREE.MeshPhysicalMaterial({ map: tileTexture(tile, this.icons), roughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.35, envMapIntensity: 0.55 });
      const mesh = new THREE.Mesh(geo, [side, side, top, side, side, side]);
      mesh.userData.tile = true;
      mesh.position.set(pos.x, TILE_H / 2, pos.z);
      mesh.castShadow = mesh.receiveShadow = true;
      this.tileGroup.add(mesh);

      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(TILE_W * 1.36, TILE_D * 1.36),
        new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffd873', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(pos.x, TILE_H + 0.012, pos.z);
      this.tileGroup.add(glow);
      this.tiles.push({ mesh, press: 0, flash: 0, glow });

      // 판 위쪽 가운데는 제목이 인쇄된 자리라 소품을 놓지 않습니다.
      const overLogo = pos.z < -4 && Math.abs(pos.x) < 2.5;
      const prop = overLogo ? null : tileProp(tile.type);
      if (prop) {
        // 칸 안쪽(가운데 방향)에 소품을 놓습니다.
        const inX = pos.x > 5 ? -1 : pos.x < -5 ? 1 : 0;
        const inZ = pos.z > 4 ? -1 : pos.z < -4 ? 1 : 0;
        if (tile.type === 'start') {
          prop.position.set(pos.x, TILE_H, pos.z - TILE_D * 0.42);
        } else {
          const cornerTile = inX !== 0 && inZ !== 0;
          prop.position.set(pos.x + inX * PX * (cornerTile ? 0.86 : 0.83), 0, pos.z + inZ * PZ * (cornerTile ? 0.9 : 0.8));
          prop.scale.setScalar(0.84);
          if (tile.type === 'bonus') prop.rotation.y = inX * 0.4;
        }
        prop.traverse((o) => (o.name === 'spin' || o.name === 'flag') && this.spins.push(o));
        this.tileGroup.add(prop);
      }
    });
  }

  // ---- 주사위 ----

  private setDice(values: number[], golden: boolean): void {
    if (!this.diceMats) {
      const make = (gold: boolean) =>
        FACE_VALUES.map((v) => {
          const { map, bump } = dieFace(v, gold);
          return new THREE.MeshPhysicalMaterial({
            map,
            bumpMap: bump,
            bumpScale: 3,
            roughness: gold ? 0.24 : 0.2,
            metalness: gold ? 0.85 : 0,
            clearcoat: 1,
            clearcoatRoughness: 0.08,
          });
        });
      this.diceMats = { normal: make(false), gold: make(true) };
    }
    if (this.dice.length !== values.length || this.dice[0]?.golden !== golden) {
      this.diceGroup.clear();
      const geo = new RoundedBoxGeometry(DIE, DIE, DIE, 5, 0.12);
      this.dice = values.map(() => {
        const mesh = new THREE.Mesh(geo, golden ? this.diceMats!.gold : this.diceMats!.normal);
        mesh.castShadow = mesh.receiveShadow = true;
        this.diceGroup.add(mesh);
        return { mesh, golden };
      });
    }
  }

  private restDice(values: number[], golden: boolean): void {
    this.setDice(values, golden);
    values.forEach((v, i) => {
      const { p, q } = restPose(v, i, values.length);
      this.dice[i].mesh.position.copy(p);
      this.dice[i].mesh.quaternion.copy(q);
    });
  }

  private throwDice(values: number[], golden: boolean): void {
    this.setDice(values, golden);
    const tracks = simulateThrow(values, { x: TRAY.x, z: TRAY.z });
    this.throwState = { tracks, t: 0, settled: false, hitIdx: values.map(() => 0) };
  }

  private updateThrow(dt: number): void {
    const st = this.throwState;
    if (!st) return;
    st.t += dt;
    st.tracks.forEach((tr, i) => {
      const f = Math.min(tr.frames.length - 1, st.t * 60);
      const a = tr.frames[Math.floor(f)];
      const b = tr.frames[Math.min(tr.frames.length - 1, Math.floor(f) + 1)];
      const k = f - Math.floor(f);
      const m = this.dice[i].mesh;
      m.position.lerpVectors(a.p, b.p, k);
      m.quaternion.slerpQuaternions(a.q, b.q, k);
      const golden = this.dice[i].golden;
      // 꼬리 빛
      if (st.t < 1.1) {
        this.light.spawn(m.position, new THREE.Color(golden ? '#ffc247' : '#ffe9b8'), { max: 0.35, size: 0.55, grow: -0.4, alpha: golden ? 0.5 : 0.22, drag: 0 });
      }
      while (st.hitIdx[i] < tr.hits.length && tr.hits[st.hitIdx[i]].t <= st.t) {
        const h = tr.hits[st.hitIdx[i]++];
        const pw = Math.min(1, h.power / 9);
        this.hooks.onDiceHit(pw);
        this.shake = Math.max(this.shake, pw * 0.09);
        for (let n = 0; n < 5 + pw * 12; n++) {
          const ang = Math.random() * Math.PI * 2;
          const s = 0.6 + Math.random() * 1.8 * pw;
          this.dust.spawn(h.at, new THREE.Color('#d9cba6'), { max: 0.55, vx: Math.cos(ang) * s, vz: Math.sin(ang) * s, vy: 0.5 + Math.random(), size: 0.16, grow: 0.4, alpha: 0.28, drag: 3.5 });
          if (n < 3 + pw * 8) this.light.spawn(h.at, new THREE.Color(golden ? '#ffb41f' : '#ffe2a0'), { max: 0.45, vx: Math.cos(ang) * s * 2.2, vz: Math.sin(ang) * s * 2.2, vy: 1.5 + Math.random() * 2.5 * pw, g: 9, size: 0.09, alpha: 1, drag: 1 });
        }
      }
    });
    if (!st.settled && st.t >= THROW_SECONDS - 0.12) {
      st.settled = true;
      this.hooks.onDiceSettled();
      this.dice.forEach(({ mesh, golden }) => {
        const at = mesh.position.clone().setY(0.05);
        this.ring(at, golden ? '#ffc247' : '#fff0bd', 2.6, 0.75);
        this.sparkle(mesh.position, golden ? '#ffc247' : '#ffe9a8', golden ? 46 : 26, 2.8);
      });
    }
  }

  // ---- 효과 ----

  private ring(at: THREE.Vector3, color: string, size: number, dur: number): void {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: BoardScene.ringTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.copy(at);
    m.scale.setScalar(0.01);
    this.scene.add(m);
    this.rings.push({ mesh: m, t: 0, dur, size });
  }

  private static _ring: THREE.Texture | null = null;
  private static ringTex(): THREE.Texture {
    return (BoardScene._ring = BoardScene._ring ?? ringTexture());
  }

  private sparkle(at: THREE.Vector3, color: string, n: number, speed: number): void {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.light.spawn(at, i % 4 ? c : new THREE.Color('#ffffff'), {
        max: 0.6 + Math.random() * 0.5,
        vx: Math.cos(a) * s,
        vz: Math.sin(a) * s,
        vy: 1.4 + Math.random() * 3.2,
        g: 6,
        size: 0.08 + Math.random() * 0.1,
        drag: 1.4,
      });
    }
  }

  /** 점수 변화: 말 위로 숫자와 금화 */
  scoreChange(teamId: string, delta: number): void {
    const p = this.pawns.get(teamId);
    if (!p || delta === 0) return;
    const at = p.group.position.clone();
    const s = textSprite(delta > 0 ? `+${delta}` : `${delta}`, delta > 0 ? '#f59e0b' : '#e11d48');
    s.position.copy(at).setY(1.7);
    this.scene.add(s);
    this.floats.push({ s, t: 0, from: s.position.clone() });
    if (delta > 0) {
      this.coins.burst(at.clone().setY(0.9), Math.min(18, 4 + Math.round(delta / 25)));
      this.sparkle(at.setY(0.8), '#ffcf4a', 18, 2);
    } else {
      for (let i = 0; i < 14; i++) this.dust.spawn(at.clone().setY(0.5), new THREE.Color('#4a3560'), { max: 0.8, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, vy: 1 + Math.random(), size: 0.3, grow: 0.5, alpha: 0.5 });
      this.shake = Math.max(this.shake, 0.06);
    }
  }

  // ---- 상태 반영 ----

  sync(room: RoomState, mode: 'home' | 'roll' | 'move' | 'event'): void {
    this.setBoard(room.board);
    this.mode = mode;
    this.fever = room.feverTime;
    this.currentId = room.teams[room.currentTeamIndex]?.id ?? '';

    const alive = new Set(room.teams.map((t) => t.id));
    this.pawns.forEach((p, id) => {
      if (!alive.has(id)) {
        this.scene.remove(p.group);
        this.pawns.delete(id);
      }
    });
    room.teams.forEach((t) => {
      let p = this.pawns.get(t.id);
      if (p && (p.avatar !== t.avatar || p.color !== t.color)) {
        this.scene.remove(p.group);
        this.pawns.delete(t.id);
        p = undefined;
      }
      if (!p) {
        const group = new THREE.Group();
        const shell = new THREE.Group();
        shell.add(makeFigure(t.avatar, t.color));
        group.add(shell);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: t.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.position.y = 0.55;
        glow.scale.set(2, 2, 1);
        group.add(glow);
        group.position.copy(this.slot(t.position, room.teams.findIndex((x) => x.id === t.id), room.teams.length));
        this.scene.add(group);
        p = { id: t.id, group, shell, avatar: t.avatar, color: t.color, tile: t.position, queue: [], hop: null, squash: 0, glow };
        this.pawns.set(t.id, p);
        return;
      }
      if (p.tile !== t.position) {
        const n = room.board.length;
        const fwd = (t.position - p.tile + n) % n;
        if (fwd <= 6) for (let i = 1; i <= fwd; i++) p.queue.push({ tile: (p.tile + i) % n, high: false });
        else p.queue.push({ tile: t.position, high: true });
        p.tile = t.position;
      }
    });
  }

  roll(values: number[], golden: boolean): void {
    this.throwDice(values, golden);
  }

  rest(values: number[], golden: boolean): void {
    if (this.throwState && !this.throwState.settled) return;
    if (!this.throwState || this.dice.length !== values.length) this.restDice(values, golden);
  }

  setBeacon(tile: number): void {
    if (tile === this.beaconTile) return;
    this.beaconTile = tile;
    this.beacon.visible = tile >= 0;
    if (tile >= 0) {
      this.beacon.position.copy(tilePos(tile));
      this.ring(tilePos(tile).setY(TILE_H + 0.03), '#ffd873', 3, 0.8);
    }
  }

  /** 도착 순간의 큰 효과 */
  arrive(tile: number, color: string): void {
    const at = tilePos(tile).setY(TILE_H + 0.05);
    this.ring(at, color, 4.4, 0.9);
    this.ring(at, '#ffffff', 2.8, 0.6);
    this.sparkle(at.clone().setY(0.4), color, 60, 3.6);
    this.shake = Math.max(this.shake, 0.1);
    if (this.tiles[tile]) this.tiles[tile].flash = 1;
  }

  // ---- 말 ----

  private slot(tile: number, i: number, n: number): THREE.Vector3 {
    const c = tilePos(tile);
    c.y = TILE_H;
    if (n <= 1) return c.add(new THREE.Vector3(0, 0, -0.14));
    const cols = n <= 2 ? 2 : n <= 4 ? 2 : n <= 6 ? 3 : 4;
    const rows = Math.ceil(n / cols);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - cols * row : cols;
    return c.add(new THREE.Vector3((col - (inRow - 1) / 2) * (1.5 / cols), 0, (row - (rows - 1) / 2) * (rows > 1 ? 0.56 : 0) - (rows > 1 ? 0 : 0.14)));
  }

  private updatePawns(dt: number): void {
    const groups = new Map<number, Pawn[]>();
    this.pawns.forEach((p) => {
      const tile = p.hop ? p.hop.tile : p.queue.length ? -1 : p.tile;
      if (!groups.has(tile)) groups.set(tile, []);
      groups.get(tile)!.push(p);
    });
    this.pawns.forEach((p) => {
      const isTurn = p.id === this.currentId;
      if (!p.hop && p.queue.length) {
        const next = p.queue.shift()!;
        const to = tilePos(next.tile);
        to.y = TILE_H;
        const speed = p.queue.length > 1 ? 0.7 : 1;
        p.hop = { from: p.group.position.clone(), to, t: 0, dur: next.high ? 0.95 : HOP * speed, height: next.high ? 3.2 : 0.85, tile: next.tile };
        const dir = to.clone().sub(p.hop.from);
        if (!next.high && dir.lengthSq() > 0.01) p.shell.userData.yaw = Math.atan2(dir.x, dir.z) * 0.55;
      }
      if (p.hop) {
        const h = p.hop;
        h.t += dt;
        const k = Math.min(1, h.t / h.dur);
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        p.group.position.lerpVectors(h.from, h.to, e);
        p.group.position.y = TILE_H + Math.sin(Math.PI * k) * h.height;
        p.shell.rotation.x = Math.sin(Math.PI * 2 * k) * 0.16;
        if (h.height > 2) p.shell.rotation.y = k * Math.PI * 4;
        else p.shell.rotation.y += ((p.shell.userData.yaw ?? 0) - p.shell.rotation.y) * Math.min(1, dt * 14);
        if (k >= 1) {
          p.hop = null;
          p.squash = 1;
          p.shell.rotation.x = 0;
          const t = this.tiles[h.tile];
          if (t) {
            t.press = 1;
            t.flash = Math.max(t.flash, 0.7);
          }
          this.hooks.onHop();
          const at = tilePos(h.tile).setY(TILE_H + 0.03);
          this.ring(at, p.color, 1.9, 0.4);
          for (let i = 0; i < 12; i++) {
            const a = Math.random() * Math.PI * 2;
            this.dust.spawn(at, new THREE.Color('#f0e2c0'), { max: 0.5, vx: Math.cos(a) * 1.5, vz: Math.sin(a) * 1.5, vy: 0.35, size: 0.14, grow: 0.36, alpha: 0.4, drag: 4 });
          }
          if (h.tile === this.beaconTile && p.id === this.currentId) {
            this.arrive(h.tile, this.boardData?.[h.tile]?.color ?? p.color);
            this.setBeacon(-1);
          } else if (h.height > 2) this.arrive(h.tile, p.color);
        }
      } else {
        const mates = groups.get(p.tile) ?? [p];
        const target = this.slot(p.tile, mates.indexOf(p), mates.length);
        const f = Math.min(1, dt * 7);
        p.group.position.x += (target.x - p.group.position.x) * f;
        p.group.position.z += (target.z - p.group.position.z) * f;
        const bob = isTurn && this.mode === 'home' ? Math.abs(Math.sin(this.time * 3.1)) * 0.13 : 0;
        p.group.position.y += (TILE_H + bob - p.group.position.y) * Math.min(1, dt * 16);
        p.shell.rotation.y += (Math.sin(this.time * 0.8 + p.group.position.x) * 0.1 - (p.shell.rotation.y % (Math.PI * 2))) * Math.min(1, dt * 6);
      }
      // 크기: 한 칸에 여럿이면 작게
      const here = p.hop ? 1 : (groups.get(p.tile) ?? [p]).length;
      const want = here <= 1 ? 1.16 : here === 2 ? 1.02 : here <= 4 ? 0.84 : here <= 6 ? 0.74 : 0.64;
      const cur = p.group.scale.x + (want - p.group.scale.x) * Math.min(1, dt * 9);
      p.group.scale.setScalar(cur);
      p.squash = Math.max(0, p.squash - dt * 4.2);
      const sq = Math.sin(p.squash * Math.PI * 1.5) * p.squash * 0.24;
      const stretch = p.hop ? Math.sin(Math.PI * Math.min(1, p.hop.t / p.hop.dur)) * 0.12 : 0;
      p.shell.scale.set(1 + sq - stretch * 0.4, 1 - sq + stretch, 1 + sq - stretch * 0.4);
      const gm = p.glow.material;
      gm.opacity += ((isTurn && this.mode !== 'event' ? 0.34 + Math.sin(this.time * 4) * 0.1 : 0) - gm.opacity) * Math.min(1, dt * 6);
    });
    const me = this.pawns.get(this.currentId);
    this.marker.visible = !!me && (this.mode === 'home' || this.mode === 'roll') && !me.hop;
    if (me) {
      this.marker.position.set(me.group.position.x, 1.9 * me.group.scale.x + 0.24 + Math.sin(this.time * 4) * 0.09, me.group.position.z);
      this.marker.rotation.y = this.time * 2;
    }
  }

  isMoving(teamId: string): boolean {
    const p = this.pawns.get(teamId);
    return !!p && (!!p.hop || p.queue.length > 0);
  }

  // ---- 카메라·크기 ----

  resize(w: number, h: number, sidePx: number): void {
    this.renderer.setSize(w, h, false);
    this.sideFrac = Math.min(0.5, sidePx / w);
    const visW = w - sidePx;
    this.camera.aspect = w / h;
    // 점수판에 가려지는 만큼 화면 중심을 왼쪽으로 옮깁니다.
    this.camera.setViewOffset(w, h, sidePx / 2, 0, w, h);
    this.camera.updateProjectionMatrix();
    this.light.setScale((h * this.pixelRatio) / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    this.dust.setScale((h * this.pixelRatio) / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    // 게임판이 보이는 영역에 꽉 차도록 거리를 구합니다.
    const elev = (57 * Math.PI) / 180;
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    const needH = (BOARD_D * Math.sin(elev) + 2.5) / 2 / half;
    const needW = ((BOARD_W + 1.5) / 2 / half) * (h / visW);
    const dist = Math.max(needH, needW) + 1.5;
    this.home.look.set(0, 0, 0.5);
    this.home.pos.set(0, Math.sin(elev) * dist, Math.cos(elev) * dist + 0.12);
  }

  private updateCamera(dt: number): void {
    const pos = this.home.pos.clone();
    const look = this.home.look.clone();
    const zoom = (k: number, tx: number, tz: number, w: number) => {
      const t = new THREE.Vector3(tx * w, 0, tz * w);
      look.add(t);
      pos.sub(this.home.look).multiplyScalar(k).add(this.home.look).add(t);
    };
    const me = this.pawns.get(this.currentId);
    if (this.mode === 'roll') zoom(0.68, 0, 0.1, 1);
    else if (this.mode === 'move' && me) zoom(0.8, me.group.position.x, me.group.position.z, 0.3);
    pos.x += Math.sin(this.time * 0.23) * 0.22;
    pos.y += Math.sin(this.time * 0.31) * 0.1;
    if (this.intro < 1) {
      this.intro = Math.min(1, this.intro + dt / 2.4);
      const e = 1 - (1 - this.intro) ** 3;
      const start = new THREE.Vector3(6, 34, 12);
      this.camPos.lerpVectors(start, pos, e);
      this.camLook.copy(look);
    } else {
      const f = 1 - Math.exp(-dt * 3.4);
      this.camPos.lerp(pos, f);
      this.camLook.lerp(look, f);
    }
    this.camera.position.copy(this.camPos);
    if (this.shake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-dt * 9);
    }
    this.camera.lookAt(this.camLook);
  }

  // ---- 매 프레임 ----

  start(): void {
    const loop = (now: number) => {
      if (this.disposed) return;
      this.raf = requestAnimationFrame(loop);
      const raw = (now - this.last) / 1000;
      // 이벤트 카드가 떠 있는 동안에는 절반만 그려 부담을 줄입니다.
      if (this.mode === 'event' && raw < 0.03 && this.floats.length === 0) return;
      this.last = now;
      const dt = Math.min(this.perf.lock ? 0.2 : 0.1, raw || 0.016);
      this.step(dt);
      this.measure(raw);
    };
    this.last = performance.now();
    this.raf = requestAnimationFrame(loop);
  }

  private measure(raw: number): void {
    if (this.perf.lock || this.mode === 'event' || document.hidden || raw > 0.5) return;
    this.perf.frames++;
    this.perf.time += raw;
    if (this.perf.frames < 70) return;
    const avg = this.perf.time / this.perf.frames;
    this.perf.frames = 0;
    this.perf.time = 0;
    if (avg < 0.03 || this.perf.level >= 3) return;
    // 느린 PC에서는 해상도 → 그림자 → 해상도 순서로 낮춥니다.
    this.perf.level++;
    if (this.perf.level === 2) {
      this.keyLight.castShadow = false;
    } else {
      this.pixelRatio = this.perf.level === 1 ? Math.min(1, this.pixelRatio * 0.75) : 0.6;
      this.renderer.setPixelRatio(this.pixelRatio);
    }
  }

  private step(dt: number): void {
    this.time += dt;
    this.updateThrow(dt);
    this.updatePawns(dt);
    this.light.update(dt);
    this.dust.update(dt);
    this.coins.update(dt);

    this.tiles.forEach((t, i) => {
      t.press = Math.max(0, t.press - dt * 5);
      t.flash = Math.max(0, t.flash - dt * 1.6);
      t.mesh.position.y = TILE_H / 2 - Math.sin(t.press * Math.PI) * 0.05;
      const pulse = i === this.beaconTile ? 0.65 + Math.sin(this.time * 6) * 0.3 : 0;
      const m = t.glow.material as THREE.MeshBasicMaterial;
      m.opacity = Math.max(t.flash, pulse);
      t.glow.visible = m.opacity > 0.01;
    });
    if (this.beacon.visible) this.beacon.children[0].scale.setScalar(1 + Math.sin(this.time * 5) * 0.05);

    this.rings = this.rings.filter((r) => {
      r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        return false;
      }
      r.mesh.scale.setScalar(0.2 + r.size * (1 - (1 - k) ** 3));
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - k;
      return true;
    });
    this.floats = this.floats.filter((f) => {
      f.t += dt;
      const k = f.t / 2;
      if (k >= 1) {
        this.scene.remove(f.s);
        f.s.material.map?.dispose();
        f.s.material.dispose();
        return false;
      }
      f.s.position.y = f.from.y + (1 - (1 - k) ** 2) * 1.3;
      const pop = k < 0.12 ? k / 0.12 : 1;
      f.s.scale.set(2.5 * pop, 0.94 * pop, 1);
      f.s.material.opacity = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      return true;
    });

    this.spins.forEach((s) => {
      if (s.name === 'spin') s.rotation.y += dt * 0.7;
      else s.rotation.x = -0.35 + Math.sin(this.time * 2.2) * 0.09;
    });

    // 주사위 받침 불빛
    const tg = this.trayGlow.material as THREE.MeshBasicMaterial;
    const wantGlow = this.mode === 'home' ? 0.16 + Math.sin(this.time * 3) * 0.08 : this.mode === 'roll' ? 0.3 : 0.03;
    tg.opacity += (wantGlow - tg.opacity) * Math.min(1, dt * 5);

    // 피버: 분홍빛 조명과 불티
    this.rimLight.color.lerp(new THREE.Color(this.fever ? '#ff3f8e' : '#ffb35c'), Math.min(1, dt * 2));
    this.rimLight.intensity += ((this.fever ? 90 + Math.sin(this.time * 7) * 30 : 26) - this.rimLight.intensity) * Math.min(1, dt * 3);
    this.dirtTimer += dt;
    if (this.dirtTimer > (this.fever ? 0.035 : 0.22)) {
      this.dirtTimer = 0;
      const at = new THREE.Vector3((Math.random() - 0.5) * 17, this.fever ? 0.1 : 0.5 + Math.random() * 3, (Math.random() - 0.5) * 12);
      const col = this.fever ? (Math.random() < 0.5 ? '#ff7ab0' : '#ffc53d') : '#ffe6b0';
      this.light.spawn(at, new THREE.Color(col), {
        max: this.fever ? 2 : 4,
        vx: (Math.random() - 0.5) * 0.4,
        vz: (Math.random() - 0.5) * 0.4,
        vy: this.fever ? 1.3 + Math.random() : 0.1,
        size: this.fever ? 0.13 : 0.05,
        alpha: this.fever ? 0.9 : 0.35,
        drag: 0.1,
      });
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
    });
    this.renderer.dispose();
  }
}
