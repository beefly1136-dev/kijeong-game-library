import React, { useEffect, useRef, useState } from 'react';
import type { RoomState, Tile } from '../types';
import { soundEngine } from '../soundEngine';
import { TileIcon } from '../components/art';
import { BoardScene } from './BoardScene';
import type { IconMap } from './textures';

const TYPES: Tile['type'][] = ['start', 'quiz', 'rps', 'steal', 'bonus', 'minigame', 'offline', 'island', 'roulette'];

export function hasWebGL(): boolean {
  if (new URLSearchParams(window.location.search).get('flat') === '1') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

interface Props {
  room: RoomState;
  /** 화면을 가리는 카드가 떠 있는지 */
  covered: boolean;
  /** 오른쪽 점수판이 차지하는 폭 */
  sidePx: number;
  /** 주사위가 멈춰 눈이 보이는 순간 */
  onSettled(): void;
  /** 3D를 쓸 수 없을 때 */
  onFail(): void;
}

/** 3D 게임판 */
export const Stage3D: React.FC<Props> = ({ room, covered, sidePx, onSettled, onFail }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const iconBox = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<BoardScene | null>(null);
  const latest = useRef(room);
  latest.current = room;
  const settledCb = useRef(onSettled);
  settledCb.current = onSettled;
  const scores = useRef<Map<string, number>>(new Map());
  const rolling = useRef(false);

  useEffect(() => {
    let alive = true;
    let s: BoardScene | null = null;
    const load = async () => {
      const icons: IconMap = {};
      const svgs = iconBox.current?.querySelectorAll('svg') ?? [];
      await Promise.all(
        TYPES.map(
          (type, i) =>
            new Promise<void>((done) => {
              const img = new Image(192, 192);
              img.onload = img.onerror = () => done();
              img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgs[i]?.outerHTML ?? '')}`;
              icons[type] = img;
            })
        )
      );
      if (!alive || !canvas.current) return;
      try {
        s = new BoardScene(
          canvas.current,
          {
            onDiceHit: (p) => soundEngine.clack(p),
            onDiceSettled: () => {
              const r = latest.current;
              const team = r.teams[r.currentTeamIndex];
              if (team && r.dice.total > 0 && r.turnPhase !== 'event') s?.setBeacon((team.position + r.dice.total) % r.board.length);
              settledCb.current();
            },
            onHop: () => {},
          },
          icons,
          new URLSearchParams(window.location.search).get('q') === 'high'
        );
      } catch (e) {
        console.warn('3D 게임판을 열 수 없어 평면 게임판으로 바꿉니다.', e);
        onFail();
        return;
      }
      s.start();
      setScene(s);
    };
    void load();
    const lost = (e: Event) => {
      e.preventDefault();
      onFail();
    };
    const c = canvas.current;
    c?.addEventListener('webglcontextlost', lost);
    return () => {
      alive = false;
      c?.removeEventListener('webglcontextlost', lost);
      s?.dispose();
    };
  }, []);

  useEffect(() => {
    if (!scene || !wrap.current) return;
    const el = wrap.current;
    const fit = () => scene.resize(el.clientWidth, el.clientHeight, sidePx);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scene, sidePx]);

  useEffect(() => {
    if (!scene) return;
    const mode = covered ? 'event' : room.turnPhase === 'rolling' ? 'roll' : room.turnPhase === 'moving' ? 'move' : 'home';
    scene.sync(room, mode);

    if (room.dice.rolling && !rolling.current) {
      scene.setBeacon(-1);
      scene.roll(room.dice.values, room.dice.isDoubleItem);
    } else if (!room.dice.rolling) {
      scene.rest(room.dice.values, room.dice.isDoubleItem);
    }
    rolling.current = room.dice.rolling;
    if (room.turnPhase === 'waiting_roll') scene.setBeacon(-1);

    room.teams.forEach((t) => {
      const prev = scores.current.get(t.id);
      if (prev !== undefined && prev !== t.score) scene.scoreChange(t.id, t.score - prev);
      scores.current.set(t.id, t.score);
    });
  }, [scene, room, covered]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <canvas ref={canvas} className="block w-full h-full" />
      <div ref={iconBox} className="hidden" aria-hidden="true">
        {TYPES.map((t) => (
          <TileIcon key={t} type={t} size={192} />
        ))}
      </div>
    </div>
  );
};
