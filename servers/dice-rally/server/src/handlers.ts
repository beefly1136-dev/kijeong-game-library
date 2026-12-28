import { GameManager } from './gameManager.js';

/** socket.io 소켓과 브라우저(PeerJS) 연결이 함께 쓰는 최소 인터페이스 */
export interface GameSocket {
  id: string;
  on(event: string, handler: (...args: any[]) => void): unknown;
  join(room: string): unknown;
}

/** 게임 진행 이벤트 처리기: Node 서버와 선생님 브라우저 호스트가 똑같이 사용합니다. */
export function attachGameHandlers(socket: GameSocket, gameManager: GameManager): void {

  socket.on('room:get_default', (_payload, cb) => {
    const room = gameManager.getOrCreateDefaultRoom();
    socket.join(room.roomCode);
    cb?.({ ok: true, room });
  });

  socket.on('room:create', (payload: { customJoinBaseUrl?: string } | undefined, cb) => {
    const room = gameManager.createRoom(payload?.customJoinBaseUrl ?? '');
    socket.join(room.roomCode);
    cb?.({ ok: true, room });
  });

  socket.on('room:join_viewer', ({ roomCode }: { roomCode?: string }, cb) => {
    const room = gameManager.getRoom(roomCode) ?? gameManager.getOrCreateDefaultRoom();
    socket.join(room.roomCode);
    cb?.({ ok: true, room });
  });

  socket.on(
    'team:claim',
    (
      {
        roomCode,
        teamId,
        customName,
        avatar,
        color,
      }: { roomCode?: string; teamId: string; customName?: string; avatar?: string; color?: string },
      cb
    ) => {
      const room = gameManager.getRoom(roomCode) ?? gameManager.getOrCreateDefaultRoom();
      socket.join(room.roomCode);
      const res = gameManager.claimTeam(room.roomCode, teamId, socket.id, customName, avatar, color);
      console.log(`📱 Team joined: ${res.team?.name ?? teamId} (room ${room.roomCode})`);
      cb?.(res);
    }
  );

  socket.on('team:add', ({ roomCode }: { roomCode: string }) => {
    gameManager.addTeam(roomCode);
  });

  socket.on('team:remove', ({ roomCode, teamId }: { roomCode: string; teamId: string }) => {
    gameManager.removeTeam(roomCode, teamId);
  });

  socket.on('team:remove_unconnected', ({ roomCode }: { roomCode: string }, cb) => {
    const res = gameManager.removeUnconnectedTeams(roomCode);
    cb?.(res);
  });

  socket.on(
    'team:update',
    ({
      roomCode,
      teamId,
      name,
      avatar,
      color,
    }: {
      roomCode: string;
      teamId: string;
      name?: string;
      avatar?: string;
      color?: string;
    }) => {
      gameManager.updateTeamProfile(roomCode, teamId, { name, avatar, color });
    }
  );

  socket.on('room:settings', ({ roomCode, settings }) => {
    gameManager.updateSettings(roomCode, settings);
  });

  socket.on('game:start', ({ roomCode }: { roomCode: string }) => {
    gameManager.startGame(roomCode);
  });

  socket.on('game:back_lobby', ({ roomCode }: { roomCode: string }) => {
    gameManager.backToLobby(roomCode);
  });

  socket.on('game:finish', ({ roomCode }: { roomCode: string }) => {
    gameManager.finishGame(roomCode);
  });

  socket.on(
    'game:roll',
    ({ roomCode, teamId, useDoubleItem }: { roomCode: string; teamId?: string | null; useDoubleItem?: boolean }) => {
      gameManager.rollDice(roomCode, teamId ?? null, Boolean(useDoubleItem));
    }
  );

  socket.on('event:quiz_answer', ({ roomCode, teamId, optionIndex, textAnswer }) => {
    gameManager.answerQuiz(roomCode, teamId ?? null, { optionIndex, textAnswer });
  });

  socket.on('event:quiz_approve_manual', ({ roomCode, teamId }) => {
    gameManager.approveQuizManual(roomCode, teamId);
  });

  socket.on('event:quiz_level', ({ roomCode, teamId, level }) => {
    gameManager.chooseQuizLevel(roomCode, teamId ?? null, level);
  });

  socket.on('event:quiz_close', ({ roomCode }) => {
    gameManager.closeQuiz(roomCode);
  });

  socket.on('event:island_answer', ({ roomCode, teamId, optionIndex }) => {
    gameManager.answerIsland(roomCode, teamId ?? null, Number(optionIndex));
  });

  socket.on('event:bonus_bet', ({ roomCode, teamId, pick }) => {
    gameManager.betBonus(roomCode, teamId, pick);
  });

  socket.on('event:roulette_bet', ({ roomCode, teamId, segment }) => {
    gameManager.betRoulette(roomCode, teamId, Number(segment));
  });

  socket.on('shop:buy', ({ roomCode, teamId, item }, cb) => {
    cb?.(gameManager.buyItem(roomCode, teamId, item));
  });

  socket.on('order:press', ({ roomCode, teamId }) => {
    gameManager.pressOrder(roomCode, teamId);
  });

  socket.on('order:skip', ({ roomCode }) => {
    gameManager.skipOrderGame(roomCode);
  });

  socket.on('event:rps_team', ({ roomCode, teamId, choice }) => {
    gameManager.submitRpsTeam(roomCode, teamId ?? null, choice);
  });

  socket.on('event:rps_teacher', ({ roomCode, choice }) => {
    gameManager.submitRpsTeacher(roomCode, choice);
  });

  socket.on('event:rps_bet', ({ roomCode, teamId, bet }) => {
    gameManager.submitRpsBet(roomCode, teamId, bet);
  });

  socket.on('event:steal_card', ({ roomCode, teamId, cardIndex }) => {
    gameManager.pickStealCard(roomCode, teamId ?? null, cardIndex);
  });

  socket.on('event:steal_target', ({ roomCode, teamId, targetTeamId }) => {
    gameManager.pickStealTarget(roomCode, teamId ?? null, targetTeamId);
  });

  socket.on('event:bonus_open', ({ roomCode, teamId }) => {
    gameManager.openBonusChest(roomCode, teamId ?? null);
  });

  socket.on('event:minigame_start', ({ roomCode }) => {
    gameManager.startMinigame(roomCode);
  });

  socket.on('event:minigame_pick', ({ roomCode, kind }) => {
    gameManager.pickMinigame(roomCode, kind);
  });

  socket.on('event:minigame_action', ({ roomCode, teamId, payload }) => {
    gameManager.submitMinigameAction(roomCode, teamId, payload);
  });

  socket.on('event:chosung_remove_word', ({ roomCode, submissionId }) => {
    gameManager.removeChosungWord(roomCode, submissionId);
  });

  socket.on('event:chosung_approve_word', ({ roomCode, submissionId }) => {
    gameManager.approveChosungWord(roomCode, submissionId);
  });

  socket.on('event:minigame_finish', ({ roomCode }) => {
    const room = gameManager.getRoom(roomCode);
    if (room) gameManager.finishMinigame(room);
  });

  socket.on('event:offline_judge', ({ roomCode, success }) => {
    gameManager.judgeOfflineMission(roomCode, Boolean(success));
  });

  socket.on('event:roulette_spin', ({ roomCode, teamId }) => {
    gameManager.spinRoulette(roomCode, teamId ?? null);
  });

  socket.on('game:next_turn', ({ roomCode }) => {
    gameManager.nextTurn(roomCode);
  });

  socket.on('gm:toggle_fever', ({ roomCode }) => {
    gameManager.toggleFever(roomCode);
  });

  socket.on('gm:toggle_pause', ({ roomCode }) => {
    gameManager.togglePause(roomCode);
  });

  socket.on('gm:adjust_score', ({ roomCode, teamId, delta }) => {
    gameManager.adjustScore(roomCode, teamId, Number(delta));
  });

  socket.on('emoji:send', ({ roomCode, teamId, emoji }) => {
    gameManager.sendEmoji(roomCode, teamId, emoji);
  });

  socket.on('disconnect', () => {
    gameManager.handleDisconnect(socket.id);
  });
}
