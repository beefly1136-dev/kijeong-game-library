import * as THREE from 'three';
import { coinGeometry, goldMat } from './props';
import { glowTexture } from './textures';

const MAX = 900;

interface P {
  life: number;
  max: number;
  vx: number;
  vy: number;
  vz: number;
  g: number;
  drag: number;
  size: number;
  grow: number;
  alpha: number;
}

/** 빛·먼지 입자. additive와 일반 두 벌로 씁니다. */
export class ParticleField {
  readonly points: THREE.Points;
  private pos = new Float32Array(MAX * 3);
  private col = new Float32Array(MAX * 4);
  private size = new Float32Array(MAX);
  private items: (P | null)[] = Array(MAX).fill(null);
  private cursor = 0;
  private live = 0;
  private material: THREE.ShaderMaterial;

  constructor(additive: boolean) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('acolor', new THREE.BufferAttribute(this.col, 4));
    geo.setAttribute('asize', new THREE.BufferAttribute(this.size, 1));
    this.material = new THREE.ShaderMaterial({
      uniforms: { map: { value: glowTexture() }, scale: { value: 600 } },
      vertexShader: `
        attribute vec4 acolor; attribute float asize; varying vec4 vColor; uniform float scale;
        void main() {
          vColor = acolor;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = asize * scale / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D map; varying vec4 vColor;
        void main() {
          float a = texture2D(map, gl_PointCoord).a * vColor.a;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vColor.rgb, a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 11 : 10;
  }

  setScale(px: number): void {
    this.material.uniforms.scale.value = px;
  }

  spawn(at: THREE.Vector3, color: THREE.Color, o: Partial<P> & { vx?: number }): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % MAX;
    this.items[i] = {
      life: 0,
      max: o.max ?? 0.8,
      vx: o.vx ?? 0,
      vy: o.vy ?? 0,
      vz: o.vz ?? 0,
      g: o.g ?? 0,
      drag: o.drag ?? 1.5,
      size: o.size ?? 0.2,
      grow: o.grow ?? 0,
      alpha: o.alpha ?? 1,
    };
    this.pos.set([at.x, at.y, at.z], i * 3);
    this.col.set([color.r, color.g, color.b, 0], i * 4);
    this.live = 1;
  }

  update(dt: number): void {
    if (!this.live) return;
    let any = 0;
    for (let i = 0; i < MAX; i++) {
      const p = this.items[i];
      if (!p) continue;
      p.life += dt;
      if (p.life >= p.max) {
        this.items[i] = null;
        this.col[i * 4 + 3] = 0;
        this.size[i] = 0;
        any = 1;
        continue;
      }
      any = 1;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vz *= d;
      p.vy = p.vy * d - p.g * dt;
      this.pos[i * 3] += p.vx * dt;
      this.pos[i * 3 + 1] = Math.max(0.03, this.pos[i * 3 + 1] + p.vy * dt);
      this.pos[i * 3 + 2] += p.vz * dt;
      const k = p.life / p.max;
      this.size[i] = p.size + p.grow * k;
      this.col[i * 4 + 3] = p.alpha * Math.min(1, k * 8) * (1 - k * k);
    }
    this.live = any;
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.acolor.needsUpdate = a.asize.needsUpdate = true;
  }
}

/** 튀어 오르는 금화 */
export class CoinBurst {
  readonly mesh: THREE.InstancedMesh;
  private items: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; life: number }[] = [];
  private dummy = new THREE.Object3D();
  private N = 70;

  constructor() {
    this.mesh = new THREE.InstancedMesh(coinGeometry(), goldMat, this.N);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  burst(at: THREE.Vector3, n: number): void {
    for (let i = 0; i < n; i++) {
      if (this.items.length >= this.N) this.items.shift();
      const a = Math.random() * Math.PI * 2;
      const s = 0.5 + Math.random() * 1.5;
      this.items.push({
        p: at.clone(),
        v: new THREE.Vector3(Math.cos(a) * s, 4 + Math.random() * 2.6, Math.sin(a) * s),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0),
        w: new THREE.Vector3(Math.random() * 14 - 7, Math.random() * 8, Math.random() * 14 - 7),
        life: 0,
      });
    }
  }

  update(dt: number): void {
    if (this.items.length === 0 && this.mesh.count === 0) return;
    this.items = this.items.filter((c) => c.life < 1.7);
    this.items.forEach((c, i) => {
      c.life += dt;
      c.v.y -= 13 * dt;
      c.p.addScaledVector(c.v, dt);
      if (c.p.y < 0.05 && c.v.y < 0) {
        c.p.y = 0.05;
        c.v.y *= -0.42;
        c.v.x *= 0.6;
        c.v.z *= 0.6;
        c.w.multiplyScalar(0.55);
      }
      c.r.x += c.w.x * dt;
      c.r.y += c.w.y * dt;
      c.r.z += c.w.z * dt;
      this.dummy.position.copy(c.p);
      this.dummy.rotation.copy(c.r);
      this.dummy.scale.setScalar(c.life > 1.35 ? Math.max(0.001, (1.7 - c.life) / 0.35) : 1);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.mesh.count = this.items.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
