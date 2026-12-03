import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Timer } from 'lucide-react';
import { ActiveEvent, RoomState, RpsChoice } from '../types';

interface EventPopupProps {
  room: RoomState;
  event: ActiveEvent;
}

const RPS_EMOJI: Record<RpsChoice, { icon: string; label: string }> = {
  rock: { icon: '✊', label: '바위' },
  scissors: { icon: '✌️', label: '가위' },
  paper: { icon: '✋', label: '보' },
};

const EVENT_IMAGES: Record<ActiveEvent['type'], string> = {
  quiz: 'images/event-quiz.jpg',
  rps: 'images/event-rps.jpg',
  steal: 'images/event-steal.jpg',
  bonus: 'images/event-bonus.svg',
  minigame: 'images/event-minigame.jpg',
  offline: 'images/event-offline.jpg',
  island: 'images/event-island.svg',
  roulette: 'images/event-roulette.svg',
};

export const EventPopup: React.FC<EventPopupProps> = ({ room, event }) => {
  const actorTeam = room.teams.find((t) => t.id === event.teamId);
  const timeLeft = 'timeLeft' in event ? event.timeLeft ?? 0 : 0;
  const showTimer =
    timeLeft > 0 &&
    event.phase !== 'result' &&
    event.phase !== 'ready' &&
    !(event.type === 'quiz' && event.phase === 'choose_level');
  const teamName = (id: string) => room.teams.find((t) => t.id === id)?.name ?? '';
  const BetLine = ({ count, winners }: { count: number; winners?: string[] }) =>
    count > 0 ? (
      <div className="text-base text-slate-200">
        🔮 예측 참여 {count}개 모둠
        {winners && winners.length > 0 && (
          <span className="text-emerald-300 font-bold"> · 적중: {winners.map(teamName).join(', ')}</span>
        )}
      </div>
    ) : null;
  const bannerImg = EVENT_IMAGES[event.type];

  return (
    <motion.div
      initial={{ scale: 0.86, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.9, opacity: 0 }}
      className="w-full h-full bg-slate-900/95 backdrop-blur-xl border-4 border-amber-400 rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.75)] flex flex-col"
    >
      {/* Rich Visual Header */}
      <div className="relative h-28 md:h-32 shrink-0 overflow-hidden border-b-2 border-white/15">
        <img src={bannerImg} alt={event.tileTitle} className="w-full h-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-950/30" />
        <div className="absolute inset-0 px-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {actorTeam && (
              <img
                src={actorTeam.avatar}
                alt={actorTeam.name}
                className="w-16 h-16 rounded-2xl object-cover border-4 shadow-xl"
                style={{ borderColor: actorTeam.color }}
              />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-bold px-2.5 py-0.5 rounded-full text-slate-950"
                  style={{ backgroundColor: actorTeam?.color ?? '#FACC15' }}
                >
                  {actorTeam?.name}
                </span>
                {room.feverTime && (
                  <span className="text-xs font-black bg-gradient-to-r from-pink-500 to-amber-400 text-white px-2.5 py-0.5 rounded-full animate-pulse">
                    🔥 피버 2배!
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl md:text-3xl text-white drop-shadow mt-0.5">{event.tileTitle}</h2>
            </div>
          </div>

          {showTimer && (
            <div className="flex items-center gap-2 bg-slate-950/85 border-2 border-amber-400 px-4 py-2 rounded-2xl">
              <Timer className={`w-6 h-6 ${timeLeft <= 5 ? 'text-rose-400 animate-bounce' : 'text-amber-300'}`} />
              <span className={`font-display text-3xl ${timeLeft <= 5 ? 'text-rose-400' : 'text-amber-300'}`}>{timeLeft}초</span>
            </div>
          )}
          {event.phase === 'result' && typeof room.autoNextIn === 'number' && (
            <div className="bg-slate-950/85 border-2 border-white/30 px-3 py-1.5 rounded-2xl font-display text-lg text-slate-200">
              {room.paused ? '⏸️ 멈춤' : `⏭️ ${room.autoNextIn}초 뒤 다음 차례`}
            </div>
          )}
        </div>
      </div>

      {/* Event Stage Body (Pure Student Display) */}
      <div className="flex-1 p-4 md:p-5 overflow-y-auto flex flex-col justify-center gap-3">
        {/* 1. SPEED / NONSENSE QUIZ */}
        {event.type === 'quiz' && event.phase === 'choose_level' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <div className="font-display text-3xl text-sky-200">📚 {actorTeam?.name} 퀴즈 난이도 고르는 중...</div>
            <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
              <div className="bg-emerald-500/20 border-2 border-emerald-400 rounded-2xl p-4">
                <div className="font-display text-2xl text-emerald-200">😊 쉬움 · 객관식</div>
                <div className="text-sm text-slate-200 mt-1">차례 모둠 +150 · 다른 모둠 +50</div>
              </div>
              <div className="bg-rose-500/20 border-2 border-rose-400 rounded-2xl p-4">
                <div className="font-display text-2xl text-rose-200">🔥 어려움 · 넌센스</div>
                <div className="text-sm text-slate-200 mt-1">차례 모둠 +300 · 다른 모둠 +100</div>
              </div>
            </div>
            <p className="text-base text-amber-200">
              모든 모둠이 함께 풀어요! 차례 모둠이 연속으로 맞히면 보너스
              {(actorTeam?.quizStreak ?? 0) > 0 && ` (지금 🔥${actorTeam?.quizStreak}연속)`}
            </p>
          </div>
        )}
        {event.type === 'quiz' && event.quiz && (() => {
          const quiz = event.quiz;
          const submitted = Object.keys(event.answers);
          return (
            <div className="flex-1 flex flex-col justify-center gap-3">
              <div className="bg-white/10 border border-sky-400/40 rounded-2xl p-5 text-center">
                <span
                  className={`inline-block text-xs font-bold px-3 py-0.5 rounded-full mb-2 ${
                    quiz.inputType === 'text' ? 'bg-amber-400 text-slate-950' : 'bg-sky-400 text-slate-950'
                  }`}
                >
                  {quiz.inputType === 'text' ? '⌨️ 넌센스 주관식 · ' : '🔢 객관식 · '}
                  {quiz.category}
                </span>
                <p className="font-display text-2xl md:text-3xl leading-snug text-white">{quiz.question}</p>
              </div>

              {quiz.inputType === 'text' ? (
                event.phase === 'result' && (
                  <div className="bg-slate-800/80 border-2 border-amber-300/40 rounded-2xl p-4 text-center">
                    <div className="text-sm text-slate-300">정답 공개</div>
                    <div className="font-display text-4xl text-emerald-300">"{quiz.acceptedAnswers?.[0]}"</div>
                  </div>
                )
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {(quiz.options ?? []).map((opt, idx) => {
                    const isAnswer = event.phase === 'result' && idx === quiz.answerIndex;
                    return (
                      <div
                        key={idx}
                        className={`text-left px-4 py-3.5 rounded-2xl border-2 font-bold text-lg flex items-center gap-3 ${
                          isAnswer
                            ? 'bg-emerald-500 border-emerald-200 text-slate-950 scale-[1.02]'
                            : 'bg-slate-800/90 border-white/15 text-white'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center font-display shrink-0">
                          {idx + 1}
                        </span>
                        <span className="leading-tight">{opt}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 모둠별 제출 현황 / 결과 */}
              <div className="flex flex-wrap justify-center gap-2">
                {room.teams.map((t) => {
                  const a = event.answers[t.id];
                  const award = event.awards.filter((x) => x.teamId === t.id).reduce((sum, x) => sum + x.delta, 0);
                  const label =
                    event.phase === 'answering'
                      ? a
                        ? '✅ 제출'
                        : '…'
                      : a?.correct
                      ? `⭕ +${award}`
                      : a
                      ? `❌${a.text ? ` ${a.text}` : ''}`
                      : '—';
                  return (
                    <div
                      key={t.id}
                      className={`px-3 py-1.5 rounded-full border-2 text-sm font-bold flex items-center gap-1.5 ${
                        event.phase === 'result' && a?.correct ? 'bg-emerald-500/30' : 'bg-slate-800/90'
                      }`}
                      style={{ borderColor: t.color }}
                    >
                      <span>{t.id === event.teamId ? '🎯 ' : ''}{t.name}</span>
                      <span className="text-white/90">{label}</span>
                    </div>
                  );
                })}
              </div>
              {event.phase === 'answering' && (
                <div className="text-center text-base text-sky-200">
                  📱 모든 모둠이 폰으로 한 번씩 답해요! ({submitted.length}/{room.teams.length} 제출)
                </div>
              )}

              {event.phase === 'result' && (
                <div className="p-3.5 rounded-2xl text-center font-display text-2xl bg-amber-500/20 text-amber-100 border border-amber-400">
                  {event.resultMessage}
                </div>
              )}
            </div>
          );
        })()}

        {/* 2. TEACHER RPS */}
        {event.type === 'rps' && (
          <div className="flex-1 flex flex-col justify-center gap-4">
            <div className="grid grid-cols-3 items-center gap-3 text-center">
              <div className="bg-white/10 rounded-3xl p-4 border-2" style={{ borderColor: actorTeam?.color }}>
                <div className="font-display text-xl mb-2" style={{ color: actorTeam?.color }}>
                  {actorTeam?.name}
                </div>
                <div className="text-7xl my-2">
                  {event.phase === 'result' && event.teamChoice
                    ? RPS_EMOJI[event.teamChoice].icon
                    : event.teamChoice
                    ? '🔒'
                    : '🤔'}
                </div>
                <div className="text-sm text-slate-300">
                  {event.phase === 'result' && event.teamChoice
                    ? RPS_EMOJI[event.teamChoice].label
                    : event.teamChoice
                    ? '선택 완료!'
                    : '모둠 폰에서 선택 중...'}
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="font-display text-5xl text-amber-400 drop-shadow">VS</div>
                {event.phase === 'reveal' && (
                  <div className="mt-2 font-display text-2xl text-pink-300 animate-bounce">가위~ 바위~ 보!!</div>
                )}
                {event.phase === 'choosing' && (
                  <div className="mt-3 text-xs text-slate-200 bg-slate-800/90 px-3 py-2 rounded-xl border border-white/10">
                    🔮 관전 모둠 승패 베팅 중!
                    <div className="text-amber-300 font-bold mt-0.5">{Object.keys(event.bets).length}모둠 참여</div>
                  </div>
                )}
              </div>

              <div className="bg-white/10 rounded-3xl p-4 border-2 border-amber-400">
                <div className="font-display text-xl text-amber-300 mb-2">👨‍🏫 선생님</div>
                <div className="text-7xl my-2">
                  {event.phase === 'result' && event.teacherChoice
                    ? RPS_EMOJI[event.teacherChoice].icon
                    : event.teacherChoice
                    ? '🔒'
                    : '😎'}
                </div>
                <div className="text-sm text-slate-300">
                  {event.phase === 'result' && event.teacherChoice
                    ? RPS_EMOJI[event.teacherChoice].label
                    : event.teacherChoice
                    ? '비밀 선택 완료!'
                    : '선생님 고민 중...'}
                </div>
              </div>
            </div>

            {event.phase === 'result' && (
              <div className="bg-amber-400/20 border-2 border-amber-400 rounded-2xl p-4 text-center font-display text-2xl text-amber-200">
                {event.resultMessage}
              </div>
            )}
          </div>
        )}

        {/* 3. STEAL / CHANCE CARDS */}
        {event.type === 'steal' && (
          <div className="flex-1 flex flex-col justify-center gap-4">
            {event.phase === 'pick_card' && (
              <>
                <p className="text-center font-display text-2xl text-purple-200">
                  📱 모둠 대표 폰에서 3장의 찬스 카드 중 1장을 고르세요!
                </p>
                <div className="grid grid-cols-3 gap-4">
                  {event.cards.map((c, idx) => (
                    <div
                      key={c.id}
                      className="bg-gradient-to-b from-violet-500 to-purple-800 border-2 border-amber-300/70 rounded-3xl py-8 flex flex-col items-center gap-2 shadow-xl"
                    >
                      <span className="text-6xl">🃏</span>
                      <span className="font-display text-2xl text-amber-200">카드 {idx + 1}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {event.phase === 'pick_target' && (
              <div className="bg-rose-500/20 border-2 border-rose-400 rounded-3xl p-6 text-center space-y-2">
                <div className="text-6xl animate-bounce">😈</div>
                <p className="font-display text-3xl text-rose-200">
                  {actorTeam?.name}이(가) 점수를 빼앗을 모둠을 고르고 있어요!!
                </p>
                <p className="text-sm text-slate-200">방어막 아이템이 있는 모둠은 자동으로 막아냅니다!</p>
              </div>
            )}

            {event.phase === 'result' && (
              <div className="bg-purple-500/25 border-2 border-purple-300 rounded-3xl p-6 text-center font-display text-2xl md:text-3xl text-white">
                {event.resultMessage}
              </div>
            )}
          </div>
        )}

        {/* 4. BONUS CHEST */}
        {event.type === 'bonus' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            {event.phase === 'opening' ? (
              <div className="space-y-3">
                <div className="text-7xl animate-bounce">🎁</div>
                <p className="font-display text-3xl text-amber-200">
                  ✨ {actorTeam?.name}, 대표 폰에서 보물 상자를 열어주세요!
                </p>
              </div>
            ) : (
              <motion.div
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="bg-gradient-to-br from-amber-400/25 to-yellow-500/20 border-2 border-amber-300 rounded-3xl p-6 max-w-lg w-full"
              >
                <Sparkles className="w-14 h-14 text-amber-300 mx-auto mb-2" />
                <div className="font-display text-3xl text-amber-200">{event.rewardLabel}</div>
              </motion.div>
            )}
            {event.phase === 'opening' && (
              <p className="text-lg text-amber-100">다른 모둠은 폰에서 상자 속이 💰점수일지 🎒아이템일지 예측하세요! (적중 +60)</p>
            )}
            <BetLine count={Object.keys(event.bets ?? {}).length} winners={event.phase === 'result' ? event.betWinners : undefined} />
          </div>
        )}

        {/* 5. ALL-TEAM MINIGAMES */}
        {event.type === 'minigame' && (
          <div className="flex-1 flex flex-col justify-center gap-3">
            {event.phase === 'ready' && (
              <div className="text-center space-y-3">
                <div className="inline-block bg-orange-500 text-slate-950 font-display text-xl px-5 py-1 rounded-full">
                  🔥 전 모둠 동시 참여 미니게임!
                </div>
                <h3 className="font-display text-4xl text-amber-300">
                  {event.gameKind === 'nunchi' && '🦊 모둠 눈치 게임 (1·2·3 소수결)'}
                  {event.gameKind === 'tap_relay' && '⚡ 12초 릴레이 광클 배틀!'}
                  {event.gameKind === 'chosung' && '💡 초성 단어 많이 쓰기 배틀!'}
                </h3>
                <p className="text-base md:text-lg text-slate-200 max-w-2xl mx-auto">
                  {event.gameKind === 'nunchi' &&
                    '모든 모둠이 상의해 1, 2, 3번 중 하나를 선택합니다! 가장 적은 모둠이 고른 번호를 선택한 팀이 승리!'}
                  {event.gameKind === 'tap_relay' &&
                    '대표 폰을 책상 가운데 두고 12초 동안 모둠원들이 함께 신나게 연타하세요!'}
                  {event.gameKind === 'chosung' &&
                    '제시된 쉬운 2글자 초성에 맞는 단어를 25초 동안 최대한 많이 입력하세요! 중복 단어만 아니면 모두 인정!'}
                </p>
                <div className="text-sm text-amber-200 animate-pulse">선생님이 곧 미니게임을 시작합니다... 준비하세요!</div>
              </div>
            )}

            {event.phase === 'playing' && (
              <div className="space-y-3">
                {event.gameKind === 'nunchi' && (
                  <div className="text-center space-y-4">
                    <div className="font-display text-3xl text-amber-300">
                      📱 각 모둠 대표 폰에서 1 · 2 · 3번 중 하나를 선택하세요!
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                      {room.teams.map((t) => {
                        const picked = Boolean(event.nunchiChoices[t.id]);
                        return (
                          <div
                            key={t.id}
                            className={`px-4 py-2.5 rounded-2xl border-2 flex items-center gap-2.5 ${
                              picked ? 'bg-emerald-500/25 border-emerald-400' : 'bg-slate-800 border-white/15'
                            }`}
                          >
                            <img src={t.avatar} alt={t.name} className="w-9 h-9 rounded-full object-cover" />
                            <span className="font-display text-base">{t.name}</span>
                            <span className="text-xs font-bold">{picked ? '✅ 완료' : '⏳ 고민중'}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {event.gameKind === 'tap_relay' && (
                  <div className="space-y-2.5">
                    <div className="text-center font-display text-2xl text-amber-300">
                      📱 모둠 폰을 다 같이 연타하세요!!
                    </div>
                    {room.teams.map((t) => {
                      const count = event.tapCounts[t.id] ?? 0;
                      const pct = Math.min(100, (count / 120) * 100);
                      return (
                        <div key={t.id} className="flex items-center gap-3">
                          <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-full object-cover border-2" style={{ borderColor: t.color }} />
                          <div className="w-32 font-display text-base truncate">{t.name}</div>
                          <div className="flex-1 h-8 bg-slate-800 rounded-full overflow-hidden border border-white/15">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ backgroundColor: t.color }}
                              animate={{ width: `${Math.max(4, pct)}%` }}
                              transition={{ duration: 0.12 }}
                            />
                          </div>
                          <div className="w-16 text-right font-display text-xl text-amber-300">{count}</div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {event.gameKind === 'chosung' && event.chosung && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-center gap-6 bg-slate-800/90 border-2 border-amber-400/60 rounded-3xl py-4 px-6">
                      <div className="font-display text-6xl tracking-[0.25em] text-amber-300">
                        {event.chosung.chosung}
                      </div>
                      <div className="text-left">
                        <div className="font-display text-xl text-white">2글자 단어 많이 쓰기!</div>
                        <div className="text-xs text-sky-300 mt-0.5">{event.chosung.hint}</div>
                        {event.chosungLastNotice && (
                          <div className="text-sm font-bold text-emerald-300 mt-1">{event.chosungLastNotice}</div>
                        )}
                      </div>
                    </div>

                    {/* Live Word Count per Team */}
                    <div className="flex flex-wrap justify-center gap-2">
                      {room.teams.map((t) => {
                        const cnt = event.chosungSubmissions.filter((s) => s.teamId === t.id).length;
                        return (
                          <div
                            key={t.id}
                            className="bg-white/10 border rounded-xl px-3 py-1.5 flex items-center gap-2"
                            style={{ borderColor: t.color }}
                          >
                            <img src={t.avatar} alt={t.name} className="w-6 h-6 rounded-full object-cover" />
                            <span className="font-display text-sm">{t.name}</span>
                            <span className="font-display text-lg text-amber-300">{cnt}개</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Live Submitted Words Feed */}
                    <div className="flex flex-wrap justify-center gap-2 max-h-28 overflow-y-auto p-1">
                      {event.chosungSubmissions.slice(0, 18).map((sub) => {
                        const t = room.teams.find((x) => x.id === sub.teamId);
                        return (
                          <motion.span
                            key={sub.id}
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="px-3 py-1 rounded-full font-display text-base text-slate-950 shadow"
                            style={{ backgroundColor: t?.color ?? '#FACC15' }}
                          >
                            {sub.word} <span className="text-xs opacity-75">({t?.name})</span>
                          </motion.span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {event.phase === 'result' && (
              <div className="space-y-3">
                <div className="bg-orange-500/25 border-2 border-amber-400 rounded-2xl p-3.5 text-center font-display text-2xl text-amber-200">
                  {event.resultMessage}
                </div>
                {event.rankings.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {event.rankings.slice(0, 6).map((r) => {
                      const t = room.teams.find((x) => x.id === r.teamId);
                      if (!t) return null;
                      return (
                        <div key={r.teamId} className="bg-white/10 rounded-xl px-3 py-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <img src={t.avatar} alt={t.name} className="w-9 h-9 rounded-full object-cover" />
                            <div>
                              <div className="font-display text-base">{t.name}</div>
                              <div className="text-xs text-slate-300">{r.detail}</div>
                            </div>
                          </div>
                          {r.delta > 0 && <span className="font-display text-lg text-emerald-300">+{r.delta}점</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. OFFLINE MISSION */}
        {event.type === 'offline' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <div className="bg-pink-500/20 border-2 border-pink-400/60 rounded-3xl p-6 max-w-xl w-full">
              <div className="text-sm font-bold text-pink-300 uppercase tracking-wider mb-1">
                🎤 모둠 전원 현장 미션 (성공 시 +{event.mission.reward * (room.feverTime ? 2 : 1)}점)
              </div>
              <h3 className="font-display text-3xl text-white mb-2">{event.mission.title}</h3>
              <p className="text-base md:text-lg text-pink-100 leading-relaxed">{event.mission.description}</p>
            </div>
            {event.phase === 'result' ? (
              <div className="font-display text-3xl text-amber-300">{event.resultMessage}</div>
            ) : (
              <div className="text-sm text-slate-300 animate-pulse">미션 수행 후 선생님이 성공 여부를 판정합니다!</div>
            )}
          </div>
        )}

        {/* 7. DESERTED ISLAND */}
        {event.type === 'island' && event.phase === 'escape_quiz' && event.quiz && (
          <div className="flex-1 flex flex-col justify-center gap-3">
            <div className="text-center font-display text-2xl text-cyan-200">🏝️ 정답을 맞히면 바로 탈출해서 주사위를 굴려요!</div>
            <div className="bg-white/10 border border-cyan-400/40 rounded-2xl p-5 text-center">
              <p className="font-display text-2xl md:text-3xl leading-snug text-white">{event.quiz.question}</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(event.quiz.options ?? []).map((opt, idx) => (
                <div key={idx} className="text-left px-4 py-3.5 rounded-2xl border-2 font-bold text-lg flex items-center gap-3 bg-slate-800/90 border-white/15 text-white">
                  <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center font-display shrink-0">{idx + 1}</span>
                  <span className="leading-tight">{opt}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {event.type === 'island' && event.phase !== 'escape_quiz' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <div className="text-7xl">{event.escaped ? '⛵🎉' : '🏝️🦀'}</div>
            {event.dicePair && (
              <div className="flex gap-3">
                {event.dicePair.map((v, i) => (
                  <div
                    key={i}
                    className="w-16 h-16 rounded-2xl bg-white text-slate-950 font-display text-4xl flex items-center justify-center shadow-xl border-4 border-amber-400"
                  >
                    {v}
                  </div>
                ))}
              </div>
            )}
            <p className="font-display text-2xl text-cyan-200 max-w-lg">{event.resultMessage}</p>
          </div>
        )}

        {/* 8. FORTUNE ROULETTE */}
        {event.type === 'roulette' && (
          <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-6">
            <div className="relative w-56 h-56 md:w-64 md:h-64 shrink-0">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 text-3xl drop-shadow">🔻</div>
              <motion.svg
                viewBox="0 0 200 200"
                className="w-full h-full drop-shadow-2xl"
                animate={{
                  rotate:
                    event.phase === 'spinning' || event.phase === 'result'
                      ? 360 * 5 + (360 - ((event.winningIndex ?? 0) * 45 + 22.5))
                      : 0,
                }}
                transition={{ duration: 3.4, ease: [0.14, 0.88, 0.22, 1] }}
              >
                <circle cx="100" cy="100" r="98" fill="#F59E0B" />
                {event.segments.map((seg, i) => {
                  const startAngle = (i * 45 - 90) * (Math.PI / 180);
                  const endAngle = ((i + 1) * 45 - 90) * (Math.PI / 180);
                  const x1 = 100 + 92 * Math.cos(startAngle);
                  const y1 = 100 + 92 * Math.sin(startAngle);
                  const x2 = 100 + 92 * Math.cos(endAngle);
                  const y2 = 100 + 92 * Math.sin(endAngle);
                  const midAngle = i * 45 + 22.5 - 90;
                  return (
                    <g key={seg.id}>
                      <path
                        d={`M100,100 L${x1},${y1} A92,92 0 0,1 ${x2},${y2} Z`}
                        fill={seg.color}
                        stroke="#FFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x="100"
                        y="100"
                        fill="#FFFFFF"
                        fontSize="7.5"
                        fontWeight="bold"
                        textAnchor="middle"
                        transform={`rotate(${midAngle + 90}, 100, 100) translate(0, -60)`}
                      >
                        {seg.label.slice(0, 9)}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="18" fill="#FEF08A" stroke="#FFF" strokeWidth="3" />
              </motion.svg>
            </div>

            <div className="flex flex-col items-center md:items-start gap-2 text-center md:text-left max-w-sm">
              {event.phase === 'ready' && (
                <>
                  <div className="font-display text-3xl text-purple-200">🎡 운명의 대역전 룰렛!</div>
                  <p className="text-base text-slate-200">
                    {actorTeam?.name} 대표 폰에서 룰렛 돌리기 버튼을 눌러주세요!
                  </p>
                  <p className="text-sm text-purple-200">다른 모둠은 폰에서 멈출 칸을 예측하세요! (적중 +150)</p>
                </>
              )}
              <BetLine count={Object.keys(event.bets ?? {}).length} winners={event.phase === 'result' ? event.betWinners : undefined} />
              {event.phase === 'spinning' && (
                <div className="font-display text-4xl text-amber-300 animate-pulse">두구두구두구~!! 🥁</div>
              )}
              {event.phase === 'result' && (
                <div className="bg-purple-500/25 border-2 border-amber-300 rounded-2xl p-4 font-display text-2xl text-amber-200">
                  {event.resultMessage}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
