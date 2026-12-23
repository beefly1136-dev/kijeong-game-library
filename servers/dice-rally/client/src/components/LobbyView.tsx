import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Smartphone, Volume2, VolumeX, Music, Globe, Loader2 } from 'lucide-react';
import { NetworkInfo, RoomState } from '../types';
import { soundEngine } from '../soundEngine';
import { HeroArt } from './art';
import { P2P } from '../net/mode';
import { viewUrl } from '../routes';

interface LobbyViewProps {
  room: RoomState;
  networkInfo: NetworkInfo | null;
}

export const LobbyView: React.FC<LobbyViewProps> = ({ room, networkInfo }) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [bgmOn, setBgmOn] = useState(soundEngine.isBgmEnabled());

  const effectiveBaseUrl = (
    room.settings.customJoinBaseUrl ||
    networkInfo?.suggestedBaseUrl ||
    window.location.origin
  ).replace(/\/$/, '');
  const joinUrl = viewUrl('play', room.roomCode, effectiveBaseUrl);
  const connectedCount = room.teams.filter((t) => t.connected).length;
  const isPublicTunnel = P2P || Boolean(room.settings.customJoinBaseUrl || networkInfo?.tunnelUrl);

  return (
    <div className="min-h-screen w-full table-wood text-white flex flex-col overflow-hidden relative select-none">
      {/* Hero Backdrop Banner */}
      <div className="relative w-full h-44 md:h-52 overflow-hidden shrink-0 shadow-[0_8px_0_rgba(0,0,0,0.25)]">
        <HeroArt className="absolute inset-0" title={false} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#3b2440]/85 via-[#3b2440]/45 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-between px-6 md:px-10">
          <div className="flex flex-col">
            <div className="ribbon inline-flex items-center gap-2 font-display text-sm md:text-base px-4 py-1 rounded-full w-fit shadow-lg mb-2">
              <span>🎉 우리 반 보드게임 동아리 대축제</span>
              <span className="font-sans font-black">방 코드 {room.roomCode}</span>
            </div>
            <h1 className="title-stamp text-5xl md:text-7xl font-display">주사위 랠리</h1>
            <p className="text-sm md:text-lg text-amber-100/95 font-medium mt-1 drop-shadow">
              모둠 대표 스마트폰 1대로 QR코드를 스캔하고, 우리 모둠 이름을 입력해 입장하세요!
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                soundEngine.unlock();
                setMuted(soundEngine.toggleMute());
              }}
              className="btn-toy bg-[#3b2440]/85 hover:bg-[#3b2440] border-2 border-white/40 px-3.5 py-2.5 rounded-2xl flex items-center gap-2 text-sm"
            >
              {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
              <span>{muted ? '음소거' : '사운드 ON'}</span>
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                setBgmOn(soundEngine.toggleBgm());
              }}
              className="btn-toy bg-[#3b2440]/85 hover:bg-[#3b2440] border-2 border-white/40 px-3.5 py-2.5 rounded-2xl flex items-center gap-2 text-sm"
            >
              <Music className={`w-5 h-5 ${bgmOn && !muted ? 'text-amber-300' : 'text-slate-400'}`} />
              <span>BGM</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Student Stage Lobby */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 md:p-8 max-w-[1680px] w-full mx-auto overflow-y-auto">
        {/* LEFT: Giant Scannable QR Station */}
        <div className="lg:col-span-4 flex flex-col justify-center">
          <div className="paper-card p-6 flex flex-col items-center text-center">
            <div className="flex items-center gap-2 text-[#3b2440] font-display text-3xl mb-1">
              <Smartphone className="w-7 h-7" />
              <span>모둠 대표 QR 입장</span>
            </div>
            <p className="text-sm text-[#5a4a5e] mb-4">
              스마트폰 카메라로 아래 QR코드를 비춘 뒤<br />
              <strong className="text-[#c2410c]">모둠 이름</strong>을 직접 적어 입장하세요!
            </p>

            {networkInfo?.tunnelStatus === 'starting' && !room.settings.customJoinBaseUrl ? (
              <div className="w-[248px] h-[248px] bg-slate-900/80 rounded-3xl border-4 border-amber-300/40 flex flex-col items-center justify-center gap-3 p-4">
                <Loader2 className="w-12 h-12 text-amber-300 animate-spin" />
                <div className="font-display text-lg text-amber-200">외부 QR 접속 주소 생성 중...</div>
                <div className="text-xs text-slate-400">잠시만 기다려주세요 (약 3초)</div>
              </div>
            ) : (
              <div className="bg-white p-4 rounded-3xl shadow-md border-4 border-[#3b2440]">
                <QRCodeSVG value={joinUrl} size={240} level="M" includeMargin={false} />
              </div>
            )}

            <div className="mt-4 w-full">
              {isPublicTunnel ? (
                <div className="inline-flex items-center gap-1.5 bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold px-3.5 py-1.5 rounded-full">
                  <Globe className="w-4 h-4" />
                  <span>LTE · 5G · Wi-Fi 어디서나 즉시 입장 가능!</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 bg-amber-100 border border-amber-300 text-amber-800 text-xs font-bold px-3.5 py-1.5 rounded-full">
                  <span>같은 네트워크 주소 사용 중</span>
                </div>
              )}
              <div className="mt-2 text-xs font-mono text-[#5a4a5e] break-all bg-[#f3e6c6] rounded-xl px-3 py-2">
                {joinUrl}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Live Participating Teams Showcase */}
        <div className="lg:col-span-8 flex flex-col gap-5 justify-center">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-3xl md:text-4xl font-display flex items-center gap-3 [text-shadow:0_3px_0_rgba(0,0,0,0.35)]">
              <span>🏆 참가 모둠 현황</span>
              <span className="bg-[#fff7e3] text-[#3b2440] text-xl px-4 py-1 rounded-full [text-shadow:none] shadow-md">
                {connectedCount} / {room.teams.length} 모둠 입장 완료!
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <AnimatePresence>
              {room.teams.map((team, idx) => (
                <motion.div
                  key={team.id}
                  layout
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.75, opacity: 0 }}
                  className={`paper-card p-4 flex items-center gap-4 ${team.connected ? '' : 'opacity-70 grayscale-[35%]'}`}
                  style={{ borderLeft: `12px solid ${team.color}` }}
                >
                  <div
                    className="pawn w-20 h-20 shrink-0"
                  >
                    <img src={team.avatar} alt={team.name} className="w-full h-full rounded-full object-cover border-4 bg-white" style={{ borderColor: team.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold uppercase tracking-wider opacity-80" style={{ color: team.color }}>
                      TEAM {idx + 1}
                    </div>
                    <div className="font-display text-2xl text-[#3b2440] truncate">{team.name}</div>
                    <div className="mt-1.5">
                      {team.connected ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          입장 완료!
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-[#efe3c6] text-[#7a5a3a] border border-[#e2d2ad] px-2.5 py-0.5 rounded-full">
                          <span className="w-2 h-2 rounded-full bg-slate-400" />
                          QR 입장 대기 중...
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="ribbon rounded-2xl p-4 text-center font-display text-xl">
            ✨ 모든 모둠이 입장하면 선생님 화면에서 게임을 시작합니다!
          </div>
        </div>
      </div>
    </div>
  );
};
