// 게임 상태 타입은 서버(브라우저 호스트와 공유)의 정의를 그대로 씁니다.
export * from '../../server/src/types';
import type { ItemType } from '../../server/src/types';

export interface NetworkInfo {
  lanIp: string;
  port: number;
  suggestedBaseUrl: string;
  tunnelUrl: string | null;
  tunnelStatus: 'idle' | 'starting' | 'connected' | 'error';
  tunnelError?: string;
}

export const AVATAR_OPTIONS = [
  { label: '여우', path: 'images/avatar-fox.jpg', color: '#F97316' },
  { label: '펭귄', path: 'images/avatar-penguin.jpg', color: '#0EA5E9' },
  { label: '개구리', path: 'images/avatar-frog.jpg', color: '#10B981' },
  { label: '토끼', path: 'images/avatar-rabbit.jpg', color: '#8B5CF6' },
  { label: '곰돌이', path: 'images/avatar-bear.jpg', color: '#EC4899' },
  { label: '시바견', path: 'images/avatar-shiba.jpg', color: '#14B8A6' },
  { label: '고양이', path: 'images/avatar-cat.svg', color: '#EAB308' },
  { label: '드래곤', path: 'images/avatar-dragon.svg', color: '#6366F1' },
];

export const ITEM_LABELS: Record<ItemType, { name: string; icon: string; desc: string }> = {
  double_dice: { name: '주사위 2배권', icon: '🎲', desc: '주사위 2개를 동시에 굴립니다!' },
  shield: { name: '방어막', icon: '🛡️', desc: '상대의 점수 뺏기를 1회 자동 방어!' },
  escape_island: { name: '무인도 탈출권', icon: '⛵', desc: '무인도에서 즉시 탈출!' },
};
