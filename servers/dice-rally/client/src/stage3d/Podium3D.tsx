import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Team } from '../types';
import { makeFigure } from './figures';
import { CoinBurst, ParticleField } from './particles';
import { goldMat } from './props';
import { feltTextures, glowTexture, toTexture, woodTextures } from './textures';

/** 단상 앞면: 금속 판에 순위와 점수 */
function plaque(rank: number, score: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  const tones = { 1: ['#fff3b8', '#d99a1e'], 2: ['#ffffff', '#98a2b3'], 3: ['#ffd9b0', '#a8602a'] }[rank] ?? ['#fff', '#999'];
  const g = x.createLinearGradient(0, 0, 512, 384);
  g.addColorStop(0, tones[0]);
  g.addColorStop(0.45, tones[1]);
  g.addColorStop(0.6, tones[0]);
  g.addColorStop(1, tones[1]);
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 384);
  x.strokeStyle = 'rgba(60,30,5,.55)';
  x.lineWidth = 10;
  x.strokeRect(20, 20, 472, 344);
  x.fillStyle = '#3a1f06';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = '190px Jua, sans-serif';
  x.fillText(`${rank}위`, 256, 145);
  x.font = '88px Jua, sans-serif';
  x.fillText(`${score}점`, 256, 295);
  return toTexture(c);
}

/** 이름표: 나무 명패 */
function nameTag(name: string, color: string): THREE.Sprite {
  const c = document.createElement('canvas');
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.font = '64px Jua, sans-serif';
  c.width = Math.ceil(x.measureText(name).width) + 72;
  c.height = 104;
  x.beginPath();
  x.roundRect(5, 5, c.width - 10, 94, 26);
  x.fillStyle = '#fff6dc';
  x.fill();
  x.lineWidth = 9;
  x.strokeStyle = color;
  x.stroke();
  x.font = '64px Jua, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#3b2440';
  x.fillText(name, c.width / 2, 56);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTexture(c), depthWrite: false, toneMapped: false }));
  s.scale.set(c.width / c.height, 1, 1);
  return s;
}

/** 4위부터 서는 자리(단상 양옆) */
const SIDES = [[-2.95, 1.2], [2.95, 1.2], [-4.1, 0.3], [4.1, 0.3], [-4.2, 1.9]];

const SPOTS = [
  { x: 0, h: 1.5, at: 4.2 },
  { x: -1.75, h: 1.0, at: 2.6 },
  { x: 1.75, h: 0.68, at: 1.2 },
];

/** 3D 시상대: 3위 → 2위 → 1위 순서로 말이 내려앉습니다. */
export const Podium3D: React.FC<{ teams: Team[]; onReveal?(rank: number): void; onFail(): void }> = ({ teams, onReveal, onFail }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onReveal);
  cb.current = onReveal;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    const scene = new THREE.Scene();
    const clean: (() => void)[] = [];

    const build = async () => {
      await document.fonts?.load('48px "Jua"', `${teams.map((t) => t.name).join('')}0123456789위점`).catch(() => {});
      if (!alive) return;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      } catch {
        onFail();
        return;
      }
      const r = renderer;
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFSoftShadowMap;
      const pm = new THREE.PMREMGenerator(r);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
      scene.environmentIntensity = 0.4;
      pm.dispose();
      scene.background = new THREE.Color('#1a0d06');
      scene.fog = new THREE.Fog('#1a0d06', 13, 24);
      const cam = new THREE.PerspectiveCamera(30, 1.8, 0.1, 60);

      scene.add(new THREE.HemisphereLight('#fff1da', '#54331c', 0.5));
      const key = new THREE.DirectionalLight('#ffe7c2', 2.2);
      key.position.set(-4, 9, 7);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4 });
      key.shadow.bias = -0.0006;
      scene.add(key);
      const spot = new THREE.SpotLight('#ffd98a', 0, 20, 0.3, 0.6, 1);
      spot.position.set(0, 10, 4);
      spot.target.position.set(0, 1.5, 0);
      scene.add(spot, spot.target);

      const wood = woodTextures({ dark: [70, 36, 17], light: [142, 84, 45], planks: 5, seed: 11, repeat: [2, 2] });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 34), new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bump, bumpScale: 1.4, roughness: 0.5 }));
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
      const felt = feltTextures([150, 28, 34]);
      const rug = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.1, 0.05, 72), new THREE.MeshStandardMaterial({ map: felt.map, roughness: 0.95 }));
      rug.position.y = 0.025;
      rug.receiveShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.06, 12, 96), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.05;
      scene.add(rug, rim);

      const sparks = new ParticleField(true);
      const coins = new CoinBurst();
      scene.add(sparks.points, coins.mesh);

      const box = woodTextures({ size: 512, dark: [48, 22, 10], light: [116, 62, 30], seed: 23, repeat: [1, 1] });
      const boxMat = new THREE.MeshPhysicalMaterial({ map: box.map, roughness: 0.4, clearcoat: 0.6 });
      const actors = teams.map((t, i) => {
        const fig = makeFigure(t.avatar, t.color);
        const name = nameTag(t.name, t.color);
        const spotAt = SPOTS[i];
        const base = spotAt ? new THREE.Vector3(spotAt.x, spotAt.h + 0.04, 0) : new THREE.Vector3(SIDES[(i - 3) % SIDES.length][0], 0.05, SIDES[(i - 3) % SIDES.length][1]);
        const scale = spotAt ? 1.25 : 0.85;
        fig.scale.setScalar(scale);
        const head = fig.getObjectByName('head');
        if (head) head.rotation.x = -0.12;
        if (spotAt) {
          const b = new THREE.Mesh(new RoundedBoxGeometry(1.66, spotAt.h, 1.5, 3, 0.06), boxMat);
          b.position.set(spotAt.x, spotAt.h / 2, 0);
          b.castShadow = b.receiveShadow = true;
          const top = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.09, 1.58, 3, 0.04), goldMat);
          top.position.set(spotAt.x, spotAt.h, 0);
          top.castShadow = top.receiveShadow = true;
          const ph = Math.min(0.92, spotAt.h - 0.12);
          const p = new THREE.Mesh(
            new THREE.PlaneGeometry(ph * 1.33, ph),
            new THREE.MeshStandardMaterial({ map: plaque(i + 1, t.score), roughness: 0.35, metalness: 0.25 })
          );
          p.position.set(spotAt.x, spotAt.h / 2 - 0.02, 0.76);
          scene.add(b, top, p);
        }
        if (i === 0) {
          const crown = new THREE.Group();
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.1, 24, 1, true), goldMat.clone());
          (band.material as THREE.Material).side = THREE.DoubleSide;
          crown.add(band);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 4), goldMat);
            spike.position.set(Math.cos(a) * 0.19, 0.12, Math.sin(a) * 0.19);
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshPhysicalMaterial({ color: k % 2 ? '#e0344a' : '#3b82f6', roughness: 0.1, clearcoat: 1 }));
            ball.position.set(Math.cos(a) * 0.19, 0.22, Math.sin(a) * 0.19);
            crown.add(spike, ball);
          }
          crown.position.y = 1.27;
          crown.rotation.z = -0.08;
          fig.add(crown);
        }
        const h = (i === 0 ? 1.72 : 1.42) * scale;
        const w = name.scale.x / name.scale.y;
        const nh = spotAt ? 0.36 : 0.27;
        name.scale.set(Math.min(w * nh, 1.75), Math.min(nh, 1.75 / w), 1);
        scene.add(fig, name);
        return { fig, name, base, h, at: spotAt?.at ?? 0.2 + (i - 3) * 0.12, landed: false, rank: i + 1 };
      });

      const beam = new THREE.Mesh(
        new THREE.PlaneGeometry(5, 5),
        new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#ffca5e', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      beam.position.set(0, 2.6, -0.9);
      scene.add(beam);

      const fit = () => {
        const w = canvas.clientWidth || 1;
        const h = canvas.clientHeight || 1;
        r.setSize(w, h, false);
        cam.aspect = w / h;
        cam.fov = cam.aspect < 1.5 ? 42 : 30;
        cam.updateProjectionMatrix();
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(canvas);
      clean.push(() => ro.disconnect());

      let last = performance.now();
      let time = 0;
      let rain = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        const real = Math.min(0.3, (now - last) / 1000);
        const dt = Math.min(0.05, real);
        last = now;
        time += real;
        actors.forEach((a, i) => {
          const t = time - a.at;
          const k = Math.max(0, Math.min(1, t / 0.55));
          a.fig.visible = t > 0;
          a.name.visible = t > 0 && a.rank !== 1;
          const drop = (1 - k * k) * 5;
          const bounce = k >= 1 ? Math.abs(Math.sin((time + i * 0.4) * (a.rank === 1 ? 4.2 : 3))) * (a.rank === 1 ? 0.22 : a.rank < 4 ? 0.09 : 0.05) : 0;
          a.fig.position.set(a.base.x, a.base.y + drop + bounce, a.base.z);
          a.fig.rotation.y = Math.sin(time * 1.6 + i) * 0.22;
          a.name.position.set(a.base.x, a.base.y + a.h + drop + bounce + 0.14, a.base.z);
          if (k >= 1 && !a.landed) {
            a.landed = true;
            if (a.rank <= 3) {
              coins.burst(a.base.clone().add(new THREE.Vector3(0, 0.4, 0.5)), a.rank === 1 ? 50 : 12);
              cb.current?.(a.rank);
            }
          }
        });
        const win = Math.max(0, Math.min(1, (time - 4.3) / 0.6));
        spot.intensity = win * 120;
        (beam.material as THREE.MeshBasicMaterial).opacity = win * (0.5 + Math.sin(time * 3) * 0.08);
        if (win >= 1) {
          rain += dt;
          if (rain > 1.6) {
            rain = 0;
            coins.burst(new THREE.Vector3((Math.random() - 0.5) * 5, 0.2, 0.9), 9);
          }
        }
        cam.position.set(Math.sin(time * 0.18) * 1.1, 3.1, 11.6 - Math.min(1, time / 5) * 1.1);
        cam.lookAt(0, 1.95, 0);
        coins.update(dt);
        sparks.update(dt);
        r.render(scene, cam);
      };
      raf = requestAnimationFrame(loop);
    };
    void build();
    const lost = (e: Event) => {
      e.preventDefault();
      onFail();
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', lost);
      clean.forEach((f) => f());
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      renderer?.dispose();
    };
  }, []);

  return <canvas ref={ref} className="block w-full h-full" />;
};
