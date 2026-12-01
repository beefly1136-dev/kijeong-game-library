(function () {
  const t = document.createElement("link").relList;
  if (t && t.supports && t.supports("modulepreload")) return;
  for (const o of document.querySelectorAll('link[rel="modulepreload"]')) i(o);
  new MutationObserver((o) => {
    for (const s of o)
      if (s.type === "childList")
        for (const n of s.addedNodes)
          n.tagName === "LINK" && n.rel === "modulepreload" && i(n);
  }).observe(document, { childList: !0, subtree: !0 });
  function e(o) {
    const s = {};
    return (
      o.integrity && (s.integrity = o.integrity),
      o.referrerPolicy && (s.referrerPolicy = o.referrerPolicy),
      o.crossOrigin === "use-credentials"
        ? (s.credentials = "include")
        : o.crossOrigin === "anonymous"
          ? (s.credentials = "omit")
          : (s.credentials = "same-origin"),
      s
    );
  }
  function i(o) {
    if (o.ep) return;
    o.ep = !0;
    const s = e(o);
    fetch(o.href, s);
  }
})();
class $ {
  constructor() {
    ((this.ctx = null),
      (this.enabled = !0),
      (this.masterGain = null),
      (this.ambientOsc = null));
  }
  init() {
    if (this.ctx) return;
    const t = window.AudioContext || window.webkitAudioContext;
    t &&
      ((this.ctx = new t()),
      (this.masterGain = this.ctx.createGain()),
      (this.masterGain.gain.value = 0.25),
      this.masterGain.connect(this.ctx.destination));
  }
  resume() {
    (this.ctx || this.init(),
      this.ctx && this.ctx.state === "suspended" && this.ctx.resume());
  }
  toggleSound() {
    return (
      (this.enabled = !this.enabled),
      this.masterGain && (this.masterGain.gain.value = this.enabled ? 0.25 : 0),
      this.enabled
    );
  }
  playKeypadClick(t = 900) {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const e = this.ctx.createOscillator(),
      i = this.ctx.createGain();
    ((e.type = "sine"),
      e.frequency.setValueAtTime(t, this.ctx.currentTime),
      e.frequency.exponentialRampToValueAtTime(
        t * 1.5,
        this.ctx.currentTime + 0.04,
      ),
      i.gain.setValueAtTime(0.3, this.ctx.currentTime),
      i.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05),
      e.connect(i),
      i.connect(this.masterGain),
      e.start(),
      e.stop(this.ctx.currentTime + 0.05));
  }
  playSuccess() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((e, i) => {
      const o = this.ctx.createOscillator(),
        s = this.ctx.createGain(),
        n = this.ctx.currentTime + i * 0.1;
      ((o.type = "triangle"),
        o.frequency.setValueAtTime(e, n),
        s.gain.setValueAtTime(0.25, n),
        s.gain.exponentialRampToValueAtTime(0.001, n + 0.35),
        o.connect(s),
        s.connect(this.masterGain),
        o.start(n),
        o.stop(n + 0.35));
    });
  }
  playError() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const t = this.ctx.createOscillator(),
      e = this.ctx.createGain();
    ((t.type = "sawtooth"),
      t.frequency.setValueAtTime(150, this.ctx.currentTime),
      t.frequency.linearRampToValueAtTime(110, this.ctx.currentTime + 0.25),
      e.gain.setValueAtTime(0.3, this.ctx.currentTime),
      e.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25),
      t.connect(e),
      e.connect(this.masterGain),
      t.start(),
      t.stop(this.ctx.currentTime + 0.25));
  }
  playSpark() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const t = this.ctx.sampleRate * 0.15,
      e = this.ctx.createBuffer(1, t, this.ctx.sampleRate),
      i = e.getChannelData(0);
    for (let r = 0; r < t; r++) i[r] = Math.random() * 2 - 1;
    const o = this.ctx.createBufferSource();
    o.buffer = e;
    const s = this.ctx.createBiquadFilter();
    ((s.type = "bandpass"), (s.frequency.value = 3200), (s.Q.value = 3));
    const n = this.ctx.createGain();
    (n.gain.setValueAtTime(0.3, this.ctx.currentTime),
      n.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15),
      o.connect(s),
      s.connect(n),
      n.connect(this.masterGain),
      o.start());
  }
  playPowerRestore() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const t = this.ctx.createOscillator(),
      e = this.ctx.createGain();
    ((t.type = "sawtooth"),
      t.frequency.setValueAtTime(60, this.ctx.currentTime),
      t.frequency.exponentialRampToValueAtTime(440, this.ctx.currentTime + 0.8),
      e.gain.setValueAtTime(0.05, this.ctx.currentTime),
      e.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.5),
      e.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.2),
      t.connect(e),
      e.connect(this.masterGain),
      t.start(),
      t.stop(this.ctx.currentTime + 1.2));
  }
  playItemPickup() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const t = this.ctx.createOscillator(),
      e = this.ctx.createGain();
    ((t.type = "sine"),
      t.frequency.setValueAtTime(440, this.ctx.currentTime),
      t.frequency.exponentialRampToValueAtTime(
        880,
        this.ctx.currentTime + 0.12,
      ),
      e.gain.setValueAtTime(0.25, this.ctx.currentTime),
      e.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15),
      t.connect(e),
      e.connect(this.masterGain),
      t.start(),
      t.stop(this.ctx.currentTime + 0.15));
  }
  playLightbulb() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const t = this.ctx.createOscillator(),
      e = this.ctx.createGain();
    ((t.type = "sine"),
      t.frequency.setValueAtTime(1174.66, this.ctx.currentTime),
      t.frequency.setValueAtTime(1760, this.ctx.currentTime + 0.05),
      e.gain.setValueAtTime(0.35, this.ctx.currentTime),
      e.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.6),
      t.connect(e),
      e.connect(this.masterGain),
      t.start(),
      t.stop(this.ctx.currentTime + 0.6));
  }
  playStamp() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const t = this.ctx.createOscillator(),
      e = this.ctx.createGain();
    ((t.type = "triangle"),
      t.frequency.setValueAtTime(140, this.ctx.currentTime),
      t.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.18),
      e.gain.setValueAtTime(0.5, this.ctx.currentTime),
      e.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2),
      t.connect(e),
      e.connect(this.masterGain),
      t.start(),
      t.stop(this.ctx.currentTime + 0.2));
  }
  playVictory() {
    if (!this.enabled || (this.resume(), !this.ctx)) return;
    const t = [
      { f: 523.25, d: 0.15 },
      { f: 659.25, d: 0.15 },
      { f: 783.99, d: 0.15 },
      { f: 1046.5, d: 0.4 },
      { f: 880, d: 0.15 },
      { f: 1046.5, d: 0.8 },
    ];
    let e = this.ctx.currentTime;
    t.forEach((i) => {
      const o = this.ctx.createOscillator(),
        s = this.ctx.createGain();
      ((o.type = "triangle"),
        o.frequency.setValueAtTime(i.f, e),
        s.gain.setValueAtTime(0.3, e),
        s.gain.exponentialRampToValueAtTime(0.001, e + i.d),
        o.connect(s),
        s.connect(this.masterGain),
        o.start(e),
        o.stop(e + i.d),
        (e += i.d * 0.9));
    });
  }
}
const a = new $();
const MISSION_TOTAL = 7;
function R(A) {
  const t = [...A];
  for (let e = t.length - 1; e > 0; e--) {
    const i = Math.floor(Math.random() * (e + 1));
    [t[e], t[i]] = [t[i], t[e]];
  }
  return t;
}
const M = [
    {
      id: "room_left",
      code: "ZONE 02",
      name: "지식재산권 연구 & 권리 심사실",
      bg: "images/room-zone2-ip-office.webp",
      subtitle:
        "특허·실용신안·디자인·상표·저작권 5대 권리를 판별하는 심사 구역",
    },
    {
      id: "room_center",
      code: "ZONE 01",
      name: "한국발명진흥 창의발명센터 실습실",
      bg: "images/room-zone1-lab.webp",
      subtitle:
        "발명과 발견 구분, SCAMPER 발명 기법 탐색, 설계 도면 확인",
    },
    {
      id: "room_right",
      code: "ZONE 03",
      name: "KIPRIS 선행기술조사국 & 특허청 금고실",
      bg: "images/room-zone3-kipris-vault.webp",
      subtitle:
        "특허정보검색서비스(KIPRIS)로 기존 특허를 조사하고 신규성을 검증하는 구역",
    },
    {
      id: "room_stage2",
      code: "ZONE 04",
      name: "첨단 발명 시제품 제작소 & 특허 전자출원 관제실",
      bg: "images/room-zone4-prototype.webp",
      subtitle:
        "친환경 발명품 시제품(Prototype) 조립 및 특허청 최종 전자출원 전송 구역",
    },
  ],
  T = {
    umbrella_frame: {
      id: "umbrella_frame",
      name: "3D 우산 프레임",
      icon: "images/item-umbrella-frame.webp",
      desc: "3D 프린터로 출력한 친환경 스마트 빗물받이 우산의 뼈대 프레임.",
    },
    master_key: {
      id: "master_key",
      name: "특허청 보안 마스터 키",
      icon: "images/item-master-key.webp",
      desc: "지식재산권 5대 권리 심사를 통과하여 발급받은 특허청 보안 금고 접근 승인 황금 마스터 키카드!",
    },
    elastic_gasket: {
      id: "elastic_gasket",
      name: "탄성 압착 가스켓",
      icon: "images/item-elastic-gasket.webp",
      desc: "특허청 보안 금고에서 획득한 실리콘 탄성 링. 상하 슬라이딩하여 우산의 빗물을 훑어냅니다.",
    },
    diatomite_cap: {
      id: "diatomite_cap",
      name: "천연 규조토 캡",
      icon: "images/item-diatomite-cap.webp",
      desc: "신소재 보관함 서랍에서 찾은 규조토 캡. 잔여 수분을 빠르게 흡수합니다.",
    },
    magnetic_cup: {
      id: "magnetic_cup",
      name: "자석형 물받이 컵",
      icon: "images/item-magnetic-cup.webp",
      desc: "신소재 보관함 서랍에서 찾은 탈착형 네오디뮴 컵. 모인 물을 손쉽게 비웁니다.",
    },
  };
class N {
  constructor() {
    ((this.currentRoomIndex = 1),
      (this.inventory = [null, null, null, null, null]),
      (this.selectedInvSlot = null),
      (this.clues = []),
      (this.story = {
        stage: "STAGE_1_INVESTIGATE",
        introDone: !1,
        whiteboardSolved: !1,
        blueprintFound: !1,
        framePrinted: !1,
        gasketFound: !1,
        capFound: !1,
        cupFound: !1,
        m2Solved: !1,
        notebookRead: !1,
        m3Solved: !1,
        prototypeAssembled: !1,
        patentApproved: !1,
        doorUnlocked: !1,
        escapeReadyNotified: !1,
        ipBoardsViewed: !1,
        curriculumViewed: !1,
        stage2StudyNotified: !1,
        patentAppNumber: "10-2026-0042918",
      }),
      (this.pickedItems = {
        umbrella_frame: !1,
        elastic_gasket: !1,
        diatomite_cap: !1,
        magnetic_cup: !1,
        master_key: !1,
      }),
      (this.m1Classification = {}),
      (this.m1Techniques = {}),
      (this.m2Judgments = {}),
      (this.m4FittedParts = {
        elastic_gasket: !1,
        diatomite_cap: !1,
        magnetic_cup: !1,
      }),
      (this.m5IsSigned = !1),
      (this.timeLimit = 45 * 60),
      (this.timeRemaining = 45 * 60),
      (this.timerInterval = null),
      (this.practiceMode = !1),
      (this.stats = { wrong: {}, hints: 0 }),
      (this.gameStartTime = Date.now()),
      (this.dialogQueue = []),
      (this.currentDialog = null),
      (this.typingTimer = null),
      (this.isTyping = !1),
      (this.onDialogQueueComplete = null),
      (this.gameStarted = !1),
      (this.savedStudentData = null));
  }
  saveProgress() {
    var t, e, i, o;
    try {
      if (
        !this.gameStarted &&
        !this.timerInterval &&
        !this.story.whiteboardSolved
      )
        return;
      const s = document.getElementById("student-name"),
        n = document.getElementById("student-school"),
        r = document.getElementById("reflection-learned"),
        l = document.getElementById("reflection-feeling"),
        h = {
          version: 1,
          timestamp: Date.now(),
          gameStarted: !0,
          currentRoomIndex: this.currentRoomIndex,
          inventory: this.inventory.map((u) =>
            u ? (typeof u == "string" ? u : u.id) : null,
          ),
          selectedInvSlot: this.selectedInvSlot,
          clues: this.clues || [],
          story: { ...this.story },
          pickedItems: { ...this.pickedItems },
          m1Classification: { ...this.m1Classification },
          m1Techniques: { ...this.m1Techniques },
          m2Judgments: { ...this.m2Judgments },
          m4FittedParts: { ...this.m4FittedParts },
          m5IsSigned: !!this.m5IsSigned,
          timeRemaining: this.timeRemaining,
          timeLimit: this.timeLimit,
          practiceMode: !!this.practiceMode,
          stats: this.stats,
          gameStartTime: this.gameStartTime || Date.now(),
          studentName: s
            ? s.value
            : ((t = this.savedStudentData) == null ? void 0 : t.name) || "",
          studentSchool: n
            ? n.value
            : ((e = this.savedStudentData) == null ? void 0 : e.school) || "",
          reflectionLearned: r
            ? r.value
            : ((i = this.savedStudentData) == null ? void 0 : i.learned) || "",
          reflectionFeeling: l
            ? l.value
            : ((o = this.savedStudentData) == null ? void 0 : o.feeling) || "",
        };
      ((h.version = 2),
        localStorage.setItem("TECH_ESCAPE_GAME_SAVE_V1", JSON.stringify(h)));
    } catch (s) {
      console.warn("[Storage] saveProgress failed:", s);
    }
  }
  getSavedProgressData() {
    try {
      const t = localStorage.getItem("TECH_ESCAPE_GAME_SAVE_V1");
      if (!t) return null;
      const e = JSON.parse(t);
      return e && e.gameStarted ? e : null;
    } catch {
      return null;
    }
  }
  clearSaveProgress() {
    try {
      (localStorage.removeItem("TECH_ESCAPE_GAME_SAVE_V1"),
        document.documentElement.classList.remove("has-saved-game"));
    } catch (t) {
      console.warn("[Storage] clearSaveProgress failed:", t);
    }
  }
  showResumeChoiceModal(t) {
    var E, k, d, p, g, c, b;
    if (!document.getElementById("modal-resume-choice")) {
      this.applyResumeGame(t);
      return;
    }
    const i = M[t.currentRoomIndex] || M[1],
      o = document.getElementById("resume-stat-room");
    o && (o.textContent = `${i.name} (${i.code})`);
    const s = document.getElementById("resume-stat-time");
    if (s) {
      if (t.timeLimit === 0 || t.practiceMode) s.textContent = "시간 제한 없음";
      else {
        const I = Math.floor((t.timeRemaining || 0) / 60),
          w = (t.timeRemaining || 0) % 60;
        s.textContent = `${I}분 ${String(w).padStart(2, "0")}초`;
      }
    }
    const n = this.countMissions(t.story || {}, t.pickedItems || {});
    const r = document.getElementById("resume-stat-progress");
    r && (r.textContent = `${n} / ${MISSION_TOTAL} 완수`);
    const h = [
        { id: "umbrella_frame", name: "3D 우산 프레임" },
        { id: "master_key", name: "특허청 마스터키" },
        { id: "elastic_gasket", name: "탄성 가스켓" },
        { id: "diatomite_cap", name: "규조토 캡" },
        { id: "magnetic_cup", name: "자석형 컵" },
      ]
        .filter((I) => t.pickedItems && t.pickedItems[I.id])
        .map((I) => I.name),
      u = document.getElementById("resume-stat-parts");
    u &&
      (h.length === 0
        ? (u.textContent = "수집된 부품 없음 (0개)")
        : (u.textContent = `${h.join(", ")} (${h.length}개)`));
    const v = document.getElementById("btn-resume-continue"),
      x = document.getElementById("btn-resume-new");
    (v &&
      (v.onclick = () => {
        (a.playKeypadClick(750),
          this.closeModal("modal-resume-choice"),
          this.applyResumeGame(t));
      }),
      x &&
        (x.onclick = () => {
          (a.playKeypadClick(550),
            confirm(
              "이전 진행 기록을 삭제하고 처음부터 새로 시작하시겠습니까?",
            ) &&
              (this.closeModal("modal-resume-choice"), this.startFreshGame()));
        }),
      this.openModal("modal-resume-choice"));
  }
  applyResumeGame(t) {
    try {
      (typeof t.currentRoomIndex == "number" &&
        t.currentRoomIndex >= 0 &&
        t.currentRoomIndex < M.length &&
        (this.currentRoomIndex = t.currentRoomIndex),
        Array.isArray(t.inventory) &&
          (this.inventory = t.inventory.map((n) => (n && T[n] ? T[n] : null))),
        typeof t.selectedInvSlot == "number" &&
          (this.selectedInvSlot = t.selectedInvSlot),
        Array.isArray(t.clues) && (this.clues = t.clues),
        t.story &&
          typeof t.story == "object" &&
          (this.story = { ...this.story, ...t.story }),
        t.pickedItems &&
          typeof t.pickedItems == "object" &&
          (this.pickedItems = { ...this.pickedItems, ...t.pickedItems }),
        t.m1Classification &&
          typeof t.m1Classification == "object" &&
          (this.m1Classification = { ...t.m1Classification }),
        t.m1Techniques &&
          typeof t.m1Techniques == "object" &&
          (this.m1Techniques = { ...t.m1Techniques }),
        t.m2Judgments &&
          typeof t.m2Judgments == "object" &&
          (this.m2Judgments = { ...t.m2Judgments }),
        t.m4FittedParts &&
          typeof t.m4FittedParts == "object" &&
          (this.m4FittedParts = { ...t.m4FittedParts }),
        typeof t.m5IsSigned == "boolean" && (this.m5IsSigned = t.m5IsSigned),
        typeof t.timeLimit == "number" && (this.timeLimit = t.timeLimit),
        typeof t.timeRemaining == "number" &&
          (this.timeRemaining = Math.max(0, t.timeRemaining)),
        (this.practiceMode = !!t.practiceMode),
        t.stats &&
          typeof t.stats == "object" &&
          (this.stats = { wrong: {}, hints: 0, ...t.stats }),
        typeof t.gameStartTime == "number" &&
          (this.gameStartTime = t.gameStartTime),
        (this.gameStarted = !0),
        this.closeModal("modal-briefing"),
        document.documentElement.classList.add("has-saved-game"),
        this.renderInventory(),
        this.updateTargetPartsWidget(),
        this.renderHotspots(),
        this.checkEscapeReady(),
        this.updateRoomDisplay(),
        this.renderJournalClues(),
        this.updateProgressHUD(),
        this.updateQuestDisplayBasedOnStory(),
        this.updateMaterialsLockerUI(),
        this.story.doorUnlocked || this.startTimer());
      const e = document.getElementById("student-name"),
        i = document.getElementById("student-school"),
        o = document.getElementById("reflection-learned"),
        s = document.getElementById("reflection-feeling");
      (e && t.studentName && (e.value = t.studentName),
        i && t.studentSchool && (i.value = t.studentSchool),
        o && t.reflectionLearned && (o.value = t.reflectionLearned),
        s && t.reflectionFeeling && (s.value = t.reflectionFeeling),
        this.story.doorUnlocked &&
          setTimeout(() => {
            this.triggerVictory();
          }, 300),
        setTimeout(() => {
          var u;
          a.playPowerRestore();
          const n =
              ((u = M[this.currentRoomIndex]) == null ? void 0 : u.name) ||
              "실습실",
            r = Math.floor(this.timeRemaining / 60),
            l = this.timeRemaining % 60,
            h = this.hasTimeLimit()
              ? ` • 남은 시간: ${r}분 ${String(l).padStart(2, "0")}초`
              : "";
          this.showToast(`🔄 이전에 하던 곳(${n})에서 이어서 시작합니다.${h}`);
        }, 250));
    } catch (e) {
      console.warn("[Resume] applyResumeGame failed:", e);
    }
  }
  startFreshGame() {
    (this.clearSaveProgress(),
      (this.currentRoomIndex = 1),
      (this.inventory = [null, null, null, null, null]),
      (this.selectedInvSlot = null),
      (this.clues = []),
      (this.story = {
        stage: "STAGE_1_INVESTIGATE",
        introDone: !1,
        whiteboardSolved: !1,
        blueprintFound: !1,
        framePrinted: !1,
        gasketFound: !1,
        capFound: !1,
        cupFound: !1,
        m2Solved: !1,
        notebookRead: !1,
        m3Solved: !1,
        prototypeAssembled: !1,
        patentApproved: !1,
        doorUnlocked: !1,
        escapeReadyNotified: !1,
        ipBoardsViewed: !1,
        curriculumViewed: !1,
        stage2StudyNotified: !1,
        patentAppNumber: "10-2026-0042918",
      }),
      (this.pickedItems = {
        umbrella_frame: !1,
        elastic_gasket: !1,
        diatomite_cap: !1,
        magnetic_cup: !1,
        master_key: !1,
      }),
      (this.m1Classification = {}),
      (this.m1Techniques = {}),
      (this.m2Judgments = {}),
      (this.m4FittedParts = {
        elastic_gasket: !1,
        diatomite_cap: !1,
        magnetic_cup: !1,
      }),
      (this.m5IsSigned = !1),
      (this.timeLimit = 45 * 60),
      (this.timeRemaining = 45 * 60),
      (this.practiceMode = !1),
      (this.stats = { wrong: {}, hints: 0 }),
      (this.gameStartTime = Date.now()),
      (this.gameStarted = !1),
      this.timerInterval &&
        (clearInterval(this.timerInterval), (this.timerInterval = null)));
    this.renderTimer();
    const e = document.getElementById("timer-box");
    (e && e.classList.remove("warning", "practice"),
      this.renderInventory(),
      this.updateTargetPartsWidget(),
      this.renderHotspots(),
      this.updateRoomDisplay(),
      this.updateProgressHUD(),
      this.renderJournalClues(),
      this.updateMaterialsLockerUI(),
      this.updateQuestDisplayBasedOnStory(
        "STAGE 1",
        "재난 인지 및 칠판 발명 개념 조사",
        "실습실 중앙 칠판을 클릭하여 발명과 발견의 차이를 정리하고 조합 발명기법 아이디어를 도출하세요.",
      ),
      setTimeout(() => {
        (this.openModal("modal-briefing"),
          this.showToast("✨ 새로운 방탈출 게임을 시작합니다!"));
      }, 150));
  }
  renderJournalClues() {
    const t = document.getElementById("journal-clues-list"),
      e = document.getElementById("clue-count");
    (e && (e.textContent = this.clues.length),
      t &&
        ((t.innerHTML = ""),
        [...this.clues].reverse().forEach((i) => {
          const o = document.createElement("div");
          ((o.className = "journal-clue-item"),
            (o.innerHTML = `
          <div class="journal-clue-title"><span>📌</span> <span>${i.title}</span></div>
          <div class="journal-clue-text">${i.text}</div>
        `),
            t.appendChild(o));
        })),
      this.updateJournalPartsChecklist());
  }
  updateQuestDisplayBasedOnStory() {
    const t = this.story,
      e = this.pickedItems,
      q = (i, o, n) => this.updateQuestDisplay(i, o, n);
    t.doorUnlocked
      ? q("탈출 성공", "실습실 탈출 완료!", "결과 보고서에 이름과 소감을 쓰고 이미지로 저장하세요.")
      : t.patentApproved
        ? q("FINAL", "도어락 암호를 풀고 탈출", "1구역 실습실 오른쪽 도어락을 누르고, 구역마다 배운 숫자 4개로 암호를 맞히세요.")
        : t.prototypeAssembled
          ? q("STAGE 5", "특허 출원서 작성과 전자출원", "4구역 특허 전자출원 단말기에서 출원서 4가지 항목을 작성하고 서명 후 제출하세요.")
          : this.getZone4Missing().length === 0
            ? q("STAGE 4", "4구역에서 시제품 조립", "3구역에서 오른쪽으로 이동해 4구역 시제품 제작소의 조립대를 누르세요.")
            : t.m3Solved
              ? q("STAGE 3", "남은 부품 모으기", "3구역 보안 금고와 신소재 보관함에서 남은 부품을 모으세요.")
              : t.m2Solved
                ? q("STAGE 3", "3구역 선행기술조사", "3구역에서 발명 노트를 읽고 KIPRIS 검색 단말기로 비슷한 특허가 있는지 조사하세요. 금고와 보관함에서 부품도 찾으세요.")
                : e.umbrella_frame
                  ? q("STAGE 2", "2구역 지식재산권 심사", "왼쪽 2구역으로 가서 안내 현판과 책장을 읽고, 심사대에서 5가지 권리를 판별하세요.")
                  : t.blueprintFound
                    ? q("STAGE 1-3", "3D 프린터로 살대 출력", "실습실 왼쪽 3D 프린터를 눌러 우산 살대 프레임을 출력하세요.")
                    : t.whiteboardSolved || t.m1Solved
                      ? q("STAGE 1-2", "작업대 도면 확인", "실습실 바닥 작업대의 설계 도면을 눌러 확인하세요.")
                      : q("STAGE 1", "칠판의 발명 강의 정리", "실습실 가운데 칠판을 눌러 발명과 발견을 구분하고 SCAMPER 기법을 연결하세요.");
  }
  setupReflectionAutoSave() {
    [
      "student-name",
      "student-school",
      "reflection-learned",
      "reflection-feeling",
    ].forEach((t) => {
      const e = document.getElementById(t);
      e && e.addEventListener("input", () => this.saveProgress());
    });
  }
  init() {
    if (window.innerHeight <= 540) {
      const w = document.getElementById("target-parts-widget"),
        b = document.getElementById("btn-toggle-parts-widget");
      (w && w.classList.add("collapsed"), b && (b.textContent = "▲"));
    }
    (a.init(),
      this.renderInventory(),
      this.updateTargetPartsWidget(),
      this.renderHotspots(),
      this.checkEscapeReady(),
      this.updateRoomDisplay(),
      this.setupEventListeners(),
      this.setupJournal(),
      this.initMission1(),
      this.initIpBoardsZoom(),
      this.initAdminConsole(),
      this.initMission2(),
      this.initMission3(),
      this.initMission4(),
      this.initMission5(),
      this.initMaterialsLocker(),
      this.initDoorlockEscape(),
      this.updateProgressHUD());
    const t = this.getSavedProgressData();
    t
      ? (this.closeModal("modal-briefing"),
        setTimeout(() => {
          this.showResumeChoiceModal(t);
        }, 100))
      : setTimeout(() => {
          this.openModal("modal-briefing");
        }, 150);
  }
  isDialogueActive() {
    const t = document.getElementById("dialog-box-container");
    return !!(
      t &&
      t.style.display !== "none" &&
      t.style.display !== "" &&
      (this.currentDialog !== null ||
        (this.dialogQueue && this.dialogQueue.length > 0))
    );
  }
  showDialog(t, e = null) {
    if (!t || t.length === 0) {
      e && e();
      return;
    }
    ((this.dialogQueue = [...t]), (this.onDialogQueueComplete = e));
    const i = document.getElementById("dialog-box-container");
    (i && ((i.style.display = "flex"), (i.style.pointerEvents = "auto")),
      this.advanceDialog());
  }
  advanceDialog() {
    if (this.isTyping) {
      this.finishTyping();
      return;
    }
    if (this.dialogQueue.length === 0) {
      this.currentDialog = null;
      const e = document.getElementById("minji-cutin-container");
      e && (e.style.display = "none");
      const i = document.getElementById("dialog-box-container");
      if (
        (i && ((i.style.display = "none"), (i.style.pointerEvents = "none")),
        this.onDialogQueueComplete)
      ) {
        const o = this.onDialogQueueComplete;
        ((this.onDialogQueueComplete = null), o());
      }
      return;
    }
    const t = this.dialogQueue.shift();
    ((this.currentDialog = t), this.renderDialogLine(t));
  }
  renderDialogLine(t) {
    const e = document.getElementById("dialog-speaker-avatar"),
      i = document.getElementById("dialog-speaker-name"),
      o = document.getElementById("dialog-text"),
      s = document.getElementById("dialog-next-indicator"),
      n =
        !t.speaker ||
        t.speaker.includes("민지") ||
        t.avatar === "🧑‍🔬" ||
        t.avatar === "minji";
    if (
      (e &&
        (n
          ? (e.innerHTML =
              '<img src="images/minji-portrait.webp" alt="예비 발명가 민지" class="dialog-avatar-img" />')
          : (e.innerHTML =
              '<span class="dialog-avatar-emoji">' +
              (t.avatar || "🤖") +
              "</span>")),
      i && (i.textContent = t.speaker || "예비 발명가 민지"),
      s && (s.style.display = "none"),
      !o)
    )
      return;
    ((o.textContent = ""), (this.isTyping = !0));
    let r = 0;
    const l = t.text;
    (clearInterval(this.typingTimer),
      (this.typingTimer = setInterval(() => {
        r < l.length
          ? ((o.textContent += l[r]),
            r % 3 === 0 && a.playKeypadClick(700 + (r % 5) * 40),
            r++)
          : this.finishTyping();
      }, 24)));
  }
  finishTyping() {
    (clearInterval(this.typingTimer), (this.isTyping = !1));
    const t = document.getElementById("dialog-text"),
      e = document.getElementById("dialog-next-indicator");
    (t && this.currentDialog && (t.textContent = this.currentDialog.text),
      e && (e.style.display = "inline-block"));
  }
  skipDialog() {
    (clearInterval(this.typingTimer),
      (this.isTyping = !1),
      (this.dialogQueue = []),
      (this.currentDialog = null));
    const t = document.getElementById("minji-cutin-container");
    t && (t.style.display = "none");
    const e = document.getElementById("dialog-box-container");
    if (
      (e && ((e.style.display = "none"), (e.style.pointerEvents = "none")),
      this.onDialogQueueComplete)
    ) {
      const i = this.onDialogQueueComplete;
      ((this.onDialogQueueComplete = null), i());
    }
  }
  playIntroStory() {
    const t = document.getElementById("emergency-intro-overlay");
    (t && t.classList.add("active"),
      a.playError(),
      setTimeout(() => {
        this.showDialog(
          [
            {
              speaker: "중앙 관제 AI 넥서스",
              avatar: "🚨",
              text: "🚨 [긴급 경보: 1급 비상 락다운] 중앙 관제 시스템 재귀 오류(Recursive Failure) 발생! 센터의 모든 외부 방화 철문이 보안 폐쇄되었습니다!",
            },
            {
              speaker: "예비 발명가 민지",
              avatar: "🧑‍🔬",
              text: "뭐라고?! 정문이 완전히 잠겼어... 캠프 수료는커녕 연구실에 영영 갇히게 생겼잖아!",
            },
            {
              speaker: "중앙 관제 AI 넥서스",
              avatar: "🚨",
              text: "원인 분석: 국지성 폭우로 인해 로비에 버려진 수천 장의 일회용 우산 비닐 쓰레기가 지하 집수 배수구를 막아 침수/누전 위기 초래!",
            },
            {
              speaker: "중앙 관제 AI 넥서스",
              avatar: "🤖",
              text: "탈출 조건: 일회용 비닐 쓰레기를 영구히 없앨 [친환경 스마트 빗물 우산]을 창작하고, 특허청(KIPO)에 정식 특허를 전자출원하여 승인 번호를 발급받으십시오.",
            },
            {
              speaker: "예비 발명가 민지",
              avatar: "🧑‍🔬",
              text: "특허청 정식 출원을 완료해야만 문이 열린다는 거지? 우선 실습실 칠판에 적힌 발명 강의 메모부터 확인해보자!",
            },
          ],
          () => {
            (t && t.classList.remove("active"),
              this.openModal("modal-briefing"),
              this.addJournalClue(
                "🚨 긴급 재난 보고: 우산 비닐 락다운",
                "집중호우로 로비에 버려진 수천 장의 우산 비닐이 배수구를 막아 락다운 발령! 탈출을 위해 친환경 스마트 우산을 제작하고 특허를 출원해야 합니다.",
              ),
              this.updateQuestDisplayBasedOnStory(
                "STAGE 1",
                "재난 인지 및 칠판 발명 개념 조사",
                "실습실 중앙 칠판을 클릭하여 발명과 발견의 차이를 정리하고 조합 발명기법 아이디어를 도출하세요.",
              ));
          },
        );
      }, 1200));
  }
  setupJournal() {
    const t = document.getElementById("btn-clues");
    document.getElementById("journal-drawer");
    const e = document.getElementById("journal-backdrop"),
      i = document.getElementById("btn-close-journal");
    (t &&
      (t.onclick = () => {
        (a.playKeypadClick(750), this.openJournal());
      }),
      i &&
        (i.onclick = () => {
          (a.playKeypadClick(600), this.closeJournal());
        }),
      e && (e.onclick = () => this.closeJournal()));
  }
  openJournal() {
    const t = document.getElementById("journal-drawer"),
      e = document.getElementById("journal-backdrop");
    (t && t.classList.add("active"), e && e.classList.add("active"));
  }
  closeJournal() {
    const t = document.getElementById("journal-drawer"),
      e = document.getElementById("journal-backdrop");
    (t && t.classList.remove("active"), e && e.classList.remove("active"));
  }
  updateQuestDisplay(t, e, i) {
    const o = document.getElementById("quest-current-stage-badge"),
      s = document.getElementById("quest-current-title"),
      n = document.getElementById("quest-current-desc");
    (o && (o.textContent = t),
      s && (s.textContent = e),
      n && (n.textContent = i));
  }
  addJournalClue(t, e) {
    if (this.clues.some((s) => s.title === t)) return;
    this.clues.push({ title: t, text: e });
    const i = document.getElementById("clue-count");
    i && (i.textContent = this.clues.length);
    const o = document.getElementById("journal-clues-list");
    if (o) {
      const s = document.createElement("div");
      ((s.className = "journal-clue-item"),
        (s.innerHTML = `
        <div class="journal-clue-title"><span>📌</span> <span>${t}</span></div>
        <div class="journal-clue-text">${e}</div>
      `),
        o.prepend(s));
    }
    this.saveProgress();
  }
  updateJournalPartsChecklist() {
    [
      { id: "umbrella_frame", elemId: "jpart-frame" },
      { id: "elastic_gasket", elemId: "jpart-gasket" },
      { id: "diatomite_cap", elemId: "jpart-cap" },
      { id: "magnetic_cup", elemId: "jpart-cup" },
    ].forEach((e) => {
      const i = document.getElementById(e.elemId);
      if (i) {
        const o = this.pickedItems[e.id],
          s = i.querySelector(".part-pill-check");
        o
          ? (i.classList.add("collected"), s && (s.textContent = "✅"))
          : (i.classList.remove("collected"), s && (s.textContent = "❌"));
      }
    });
  }
  hasTimeLimit() {
    return this.timeLimit > 0 && !this.practiceMode;
  }
  renderTimer() {
    const t = document.getElementById("timer-display"),
      e = document.getElementById("timer-box"),
      i = document.getElementById("timer-label");
    if (!t) return;
    const fmt = (x) =>
      `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
    if (this.hasTimeLimit())
      ((t.textContent = fmt(Math.max(0, this.timeRemaining))),
        i && (i.textContent = "남은 시간"),
        e &&
          (e.classList.remove("practice"),
          e.classList.toggle("warning", this.timeRemaining < 300)));
    else {
      const el = Math.max(
        0,
        Math.floor((Date.now() - (this.gameStartTime || Date.now())) / 1e3),
      );
      ((t.textContent = fmt(Math.min(el, 5999))),
        i && (i.textContent = this.practiceMode ? "연습 모드" : "경과 시간"),
        e &&
          (e.classList.remove("warning"),
          e.classList.toggle("practice", this.practiceMode)));
    }
  }
  startTimer() {
    if (this.timerInterval || this.story.doorUnlocked) return;
    (this.renderTimer(),
      (this.timerInterval = setInterval(() => {
        if (this.hasTimeLimit()) {
          (this.timeRemaining--,
            this.timeRemaining % 5 === 0 && this.saveProgress());
          if (this.timeRemaining <= 0) {
            ((this.timeRemaining = 0), this.renderTimer(), this.onTimeUp());
            return;
          }
        } else
          Math.floor(Date.now() / 1e3) % 10 === 0 && this.saveProgress();
        this.renderTimer();
      }, 1e3)));
  }
  stopTimer() {
    (clearInterval(this.timerInterval), (this.timerInterval = null));
  }
  onTimeUp() {
    (this.stopTimer(), a.playError(), this.saveProgress());
    const t = document.getElementById("timeup-progress");
    t &&
      (t.textContent = `${this.countMissions(this.story, this.pickedItems)} / ${MISSION_TOTAL}`);
    (document
      .querySelectorAll(".modal-backdrop.active")
      .forEach((e) => this.closeModal(e.id)),
      this.openModal("modal-timeup"));
  }
  continueAsPractice() {
    ((this.practiceMode = !0),
      this.closeModal("modal-timeup"),
      this.saveProgress(),
      this.startTimer(),
      this.showToast(
        "연습 모드로 이어서 합니다. 결과 보고서에 '시간 초과 후 완료'로 기록됩니다.",
      ));
  }
  recordWrong(t) {
    ((this.stats.wrong[t] = (this.stats.wrong[t] || 0) + 1), this.saveProgress());
  }
  countMissions(t, e) {
    let i = 0;
    return (
      (t.whiteboardSolved || t.m1Solved) && i++,
      t.m2Solved && i++,
      t.m3Solved && i++,
      e.diatomite_cap && e.magnetic_cup && i++,
      t.prototypeAssembled && i++,
      t.patentApproved && i++,
      t.doorUnlocked && i++,
      i
    );
  }
  showProblemZoomModal({
    badge: t = "발명·특허 문제 상세 분석",
    title: e = "문제 확대 보기",
    icon: i = "🔎",
    img: o = null,
    caption: s = "",
    desc: n = "",
    choices: r = null,
    selectedChoice: l = null,
    onSelectChoice: h = null,
    hint: u = "",
  }) {
    const v = document.getElementById("modal-problem-zoom");
    if (!v) return;
    a.playKeypadClick(800);
    const x = document.getElementById("zoom-problem-badge"),
      E = document.getElementById("zoom-problem-title"),
      k = document.getElementById("zoom-problem-icon"),
      d = document.getElementById("zoom-img-box"),
      p = document.getElementById("zoom-problem-img"),
      g = document.getElementById("zoom-problem-caption"),
      c = document.getElementById("zoom-problem-heading"),
      b = document.getElementById("zoom-problem-desc"),
      I = document.getElementById("zoom-choices-area"),
      w = document.getElementById("zoom-choices-grid"),
      P = document.getElementById("zoom-problem-hint");
    (x && (x.textContent = t),
      E && (E.textContent = e),
      k && (k.textContent = i),
      c && (c.textContent = e),
      b && (b.innerHTML = n),
      P && (P.innerHTML = u),
      o && p && d
        ? ((p.src = o),
          (d.style.display = "flex"),
          g && (g.textContent = s || ""))
        : d && (d.style.display = "none"),
      r && r.length > 0 && I && w
        ? ((I.style.display = "block"),
          (w.innerHTML = ""),
          r.forEach((y) => {
            const S = document.createElement("button");
            S.type = "button";
            const B = y.tech || y.choice || y.val;
            ((S.className = `zoom-choice-btn ${l === B ? "active" : ""}`),
              (S.innerHTML = y.label || y.title),
              (S.onclick = (D) => {
                (D.stopPropagation(),
                  a.playKeypadClick(750),
                  w
                    .querySelectorAll(".zoom-choice-btn")
                    .forEach((_) => _.classList.remove("active")),
                  S.classList.add("active"),
                  h && h(B));
              }),
              w.appendChild(S));
          }))
        : I && (I.style.display = "none"),
      v.classList.add("active"),
      (v.style.display = "flex"));
    const m = document.getElementById("btn-close-problem-zoom"),
      C = document.getElementById("btn-confirm-problem-zoom"),
      f = () => {
        (a.playKeypadClick(500),
          v.classList.remove("active"),
          (v.style.display = "none"));
      };
    (m && (m.onclick = f), C && (C.onclick = f));
  }
  updateProgressHUD() {
    const t = this.countMissions(this.story, this.pickedItems || {});
    const e = document.getElementById("mission-progress-count");
    (e && (e.textContent = `${t} / ${MISSION_TOTAL}`),
      this.updateQuestDisplayBasedOnStory());
  }
  changeRoom(t) {
    if (!this.isDialogueActive()) {
      if (this.currentRoomIndex === 1) {
        if (!this.story.m1Solved && !this.story.whiteboardSolved) {
          (a.playError(),
            this.showDialog([
              {
                speaker: "예비 발명가 민지",
                avatar: "🧑‍🔬",
                text: "잠깐! 칠판의 [미션 1: 발명 vs 발견 분류 & SCAMPER 7대 기법 매칭]을 먼저 완료해야 다른 구역으로 갈 수 있어!",
              },
            ]));
          return;
        }
        if (!this.story.blueprintFound) {
          (a.playError(),
            this.showDialog([
              {
                speaker: "예비 발명가 민지",
                avatar: "🧑‍🔬",
                text: "중앙 작업대 위의 친환경 우산 설계 도면(📐)을 먼저 확인해야 해!",
              },
            ]));
          return;
        }
        if (!this.pickedItems.umbrella_frame) {
          (a.playError(),
            this.showDialog([
              {
                speaker: "예비 발명가 민지",
                avatar: "🧑‍🔬",
                text: "좌측 3D 프린터(🖨️)에서 [3D 우산 살대 프레임]을 먼저 출력해서 챙겨야 다른 구역으로 이동할 수 있어!",
              },
            ]));
          return;
        }
        if (t === "prev") (a.playKeypadClick(400), (this.currentRoomIndex = 0));
        else if (t === "next") {
          if (!this.story.m2Solved || !this.pickedItems.master_key) {
            (a.playError(),
              this.showDialog([
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text: "잠깐! 3구역 선행기술조사실로 가려면 먼저 2구역 심사실(좌측 이동)에서 [지식재산권 5대 권리 심사]를 통과하고 [보안 마스터 키]를 받아와야 해!",
                },
              ]));
            return;
          }
          (a.playKeypadClick(400), (this.currentRoomIndex = 2));
        }
      } else if (this.currentRoomIndex === 0) {
        if (t === "next") {
          if (!this.story.ipBoardsViewed || !this.story.curriculumViewed) {
            a.playError();
            const e = [];
            (this.story.ipBoardsViewed ||
              e.push("상단 [지식재산권 5대 권리 종합 안내 현판]"),
              this.story.curriculumViewed ||
                e.push("좌측 서가 [기술 교과서: 발명과 지식재산권 핵심 정리]"),
              this.showDialog([
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text:
                    `잠깐! 2구역을 나가기 전에 심사에 필요한 필수 학습 자료를 먼저 확인해야 해!

• 미열람 자료:
` +
                    e.map((i) => "• " + i).join(`
`) +
                    `

안내 현판과 핵심 정리를 모두 클릭해서 확인한 후에 나갈 수 있어!`,
                },
              ]));
            return;
          }
          (a.playKeypadClick(400), (this.currentRoomIndex = 1));
        }
      } else if (this.currentRoomIndex === 2) {
        if (t === "prev") (a.playKeypadClick(400), (this.currentRoomIndex = 1));
        else if (t === "next") {
          const miss = this.getZone4Missing();
          if (miss.length > 0) {
            (a.playError(),
              this.showDialog([
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text:
                    `4구역 시제품 제작소는 아직 잠겨 있어. 먼저 이것부터 끝내자!
` + miss.map((i) => "• " + i).join(`
`),
                },
              ]));
            return;
          }
          (a.playKeypadClick(400), (this.currentRoomIndex = 3));
        }
      } else
        this.currentRoomIndex === 3 &&
          t === "prev" &&
          (a.playKeypadClick(400), (this.currentRoomIndex = 2));
      (this.saveProgress(),
        this.updateRoomDisplay(),
        this.renderHotspots(),
        this.checkEscapeReady());
    }
  }
  goToRoom(t) {
    (a.playKeypadClick(450),
      (this.currentRoomIndex = t),
      this.updateRoomDisplay(),
      this.renderHotspots(),
      this.saveProgress());
  }
  updateRoomDisplay() {
    const t = M[this.currentRoomIndex],
      e = document.getElementById("room-bg-img"),
      i = document.getElementById("room-code-badge"),
      o = document.getElementById("room-name-display");
    (e && (e.src = (window.ROOM_IMAGES && window.ROOM_IMAGES[t.id]) || t.bg),
      i && (i.textContent = t.code),
      o && (o.textContent = t.name));
    const s = document.getElementById("nav-prev"),
      n = document.getElementById("nav-next"),
      r = document.getElementById("nav-prev-label"),
      l = document.getElementById("nav-next-label");
    this.currentRoomIndex === 1
      ? (s && (s.style.display = "flex"),
        n && (n.style.display = "flex"),
        r && (r.textContent = "◀ 2구역 심사실"),
        l && (l.textContent = "3구역 조사실 ▶"))
      : this.currentRoomIndex === 0
        ? (s && (s.style.display = "none"),
          n && (n.style.display = "flex"),
          l && (l.textContent = "1구역 실습실 ▶"))
        : this.currentRoomIndex === 2
          ? (s && (s.style.display = "flex"),
            n && (n.style.display = "flex"),
            r && (r.textContent = "◀ 1구역 실습실"),
            l &&
              (l.textContent =
                this.getZone4Missing().length > 0
                  ? "🔒 4구역 제작소"
                  : "4구역 제작소 ▶"))
          : this.currentRoomIndex === 3 &&
            (s && (s.style.display = "flex"),
            n && (n.style.display = "none"),
            r && (r.textContent = "◀ 3구역 조사실"));
    const rc = document.getElementById("room-container");
    rc && (rc.dataset.room = t.id);
  }
  createComponentPin({
    left: t,
    top: e,
    icon: i,
    iconImg: o,
    label: s,
    status: n = "cyan",
    onClick: r,
  }) {
    const l = document.createElement("div");
    ((l.className = "component-pin"),
      (l.style.left = t),
      (l.style.top = e),
      s && (l.title = s));
    const h = o
        ? `<img src="${o}" class="pin-icon-img" alt="${s || "아이콘"}" />`
        : `<span>${i || "💡"}</span>`,
      u = s ? `<div class="pin-label">${s}</div>` : "";
    return (
      (l.innerHTML = `
      <div class="pin-badge ${n}">
        <div class="pin-icon-box">${h}</div>
      </div>
      <div class="pin-pointer"></div>
      ${u}
    `),
      r &&
        (l.onclick = (v) => {
          (v.stopPropagation(), r(v));
        }),
      l
    );
  }
  renderHotspots() {
    const t = document.getElementById("hotspots-layer");
    if (!t) return;
    t.innerHTML = "";
    const e = M[this.currentRoomIndex];
    if (e.id === "room_center") {
      const i = document.createElement("div");
      ((i.className = "hotspot-blackboard"),
        (i.title = "중앙 칠판 조사하기 (클릭)"),
        (i.onclick = (u) => {
          (u && u.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(),
              this.showDialog(
                [
                  {
                    speaker: "예비 발명가 민지",
                    avatar: "🧑‍🔬",
                    text: '강의 때 선생님이 적어두신 칠판이야! 자연계에 있던 물질을 찾는 "발견"과 새로운 기술을 창조하는 "발명"의 차이가 적혀 있어. 우리의 과제는 전에 없던 새로운 친환경 "발명"이야!',
                  },
                ],
                () => {
                  this.openModal("modal-mission1");
                },
              )));
        }),
        t.appendChild(i));
      const o = document.createElement("div");
      ((o.className = "hotspot-blueprint"),
        (o.title = "작업대 도면 조사하기 (클릭)"),
        (o.onclick = (u) => {
          (u && u.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(),
              this.story.whiteboardSolved
                ? this.showDialog(
                    [
                      {
                        speaker: "예비 발명가 민지",
                        avatar: "🧑‍🔬",
                        text: "작업대에 친환경 빗물 압착 우산의 3대 핵심 구조 설계 도면이 놓여 있어!",
                      },
                      {
                        speaker: "도면 분석 결과",
                        avatar: "📐",
                        text: `① 빗물 탄성 가스켓: 우산 포를 훑어내어 빗물 95% 압착 분리 (실리콘 링)

② 천연 규조토 캡: 잔여 수분을 빠르게 흡수하는 천연 광물

③ 자석 배출 컵: 네오디뮴 자석으로 탈착되는 빗물 회수 컵`,
                      },
                      {
                        speaker: "예비 발명가 민지",
                        avatar: "🧑‍🔬",
                        text: "일회용 비닐 대신 빗물을 물리적으로 짜내고 흡수하는 구조야! 이 도면 데이터로 좌측 3D 프린터에서 프레임을 출력하고, 실습실과 금고에서 부품들을 찾아야 해!",
                      },
                    ],
                    () => {
                      ((this.story.blueprintFound = !0),
                        (this.story.stage = "STAGE_3_PARTS"),
                        this.saveProgress(),
                        this.addJournalClue(
                          "📐 스마트 우산 3대 핵심 구조 설계 도면",
                          `① 탄성 가스켓 링(빗물 압착) + ② 규조토 캡(수분 건조) + ③ 자석형 컵(빗물 배출).
도면 데이터를 확보했으므로 3D 프린터를 가동할 수 있습니다.`,
                        ),
                        this.updateQuestDisplayBasedOnStory(
                          "STAGE 2",
                          "부품 탐색 & 3D 프린터 프레임 출력",
                          "3D 프린터에서 우산 살대를 출력하고, 신소재 보관함 서랍과 보안 금고에서 4대 부품을 찾으세요.",
                        ),
                        this.renderHotspots());
                    },
                  )
                : this.showDialog([
                    {
                      speaker: "예비 발명가 민지",
                      avatar: "🧑‍🔬",
                      text: "작업대 위에 어지럽게 도면들이 널려 있어. 하지만 칠판의 발명 강의 내용을 먼저 정리해야 무엇을 만들어야 할지 알 수 있을 것 같아.",
                    },
                  ])));
        }),
        t.appendChild(o));
      const s = document.createElement("div");
      ((s.className = "hotspot-printer"),
        (s.title = "3D 프린터 가동하기 (클릭)"),
        (s.onclick = (u) => {
          (u && u.stopPropagation(),
            !this.isDialogueActive() &&
              (this.story.blueprintFound
                ? this.pickedItems.umbrella_frame
                  ? (a.playKeypadClick(800),
                    this.showDialog([
                      {
                        speaker: "3D 프린터 시스템",
                        avatar: "🖨️",
                        text: "우산 살대 프레임 출력이 이미 100% 완료되었습니다.",
                      },
                    ]))
                  : (a.playItemPickup(),
                    this.pickupItem("umbrella_frame"),
                    (this.story.framePrinted = !0),
                    this.showDialog(
                      [
                        {
                          speaker: "3D 프린터 시스템",
                          avatar: "🖨️",
                          text: "✅ [도면 데이터 수신 완료] 친환경 PLA 소재 고탄성 8K 우산 프레임 출력을 시작합니다.",
                        },
                        {
                          speaker: "예비 발명가 민지",
                          avatar: "🧑‍🔬",
                          text: "지잉-! 탄성 복합소재로 제작된 3D 우산 살대 프레임을 획득했어! 강풍에도 부러지지 않는 친환경 골격이야.",
                        },
                      ],
                      () => {
                        (this.addJournalClue(
                          "🖨️ 3D 우산 살대 프레임 획득",
                          "3D 프린터로 친환경 복합소재 우산 골격 프레임을 출력 완료했습니다.",
                        ),
                          this.renderHotspots());
                      },
                    ))
                : (a.playError(),
                  this.showDialog([
                    {
                      speaker: "3D 프린터 시스템",
                      avatar: "🖨️",
                      text: "❌ [출력 불가] 원료(PLA)와 도면 데이터가 없어 가동할 수 없습니다. 작업대의 설계 도면을 먼저 확보하세요.",
                    },
                  ]))));
        }),
        t.appendChild(s));
      const n = (u) => {
          (u && u.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playKeypadClick(700),
              this.showDialog([
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text: "신소재 부품(천연 규조토 흡수 캡, 자석형 물받이 컵)은 3구역 선행기술조사실의 [신소재 분석 캐비닛]에 보관되어 있어! 3구역에서 찾아보자!",
                },
              ])));
        },
        r = document.createElement("div");
      ((r.className = "hotspot-drawers"),
        (r.title = "신소재 보관함 서랍 열기 (클릭)"),
        (r.onclick = n),
        t.appendChild(r));
      const l = document.createElement("div");
      ((l.className = "hotspot-drawers-right"),
        (l.title = "신소재 보관함 서랍 열기 (클릭)"),
        (l.onclick = n),
        t.appendChild(l));
      const h = document.createElement("div");
      ((h.className = "hotspot-doorlock"),
        (h.title =
          "디지털 도어락 및 비상 방화문 조사하기 (클릭하여 암호 입력)"),
        (h.onclick = (u) => {
          (u && u.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(), this.openDoorlockEscapeModal()));
        }),
        t.appendChild(h));
    } else if (e.id === "room_left") {
      const i = document.createElement("div");
      ((i.className = "hotspot-ip-desk"),
        (i.title = "지식재산권 심사대 조사하기 (미션 2 시작)"),
        (i.onclick = (r) => {
          (r && r.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(),
              this.showDialog(
                [
                  {
                    speaker: "예비 발명가 민지",
                    avatar: "🧑‍🔬",
                    text: "지식재산권 연구 & 권리 심사실의 메인 심사대야! 특허청 공인 5대 지식재산권(특허·실용신안·디자인·상표·저작권) 권리 판별 심사를 통과하면 보안 금고의 [탄성 압착 가스켓]을 얻을 수 있어!",
                  },
                ],
                () => {
                  this.openModal("modal-mission2");
                },
              )));
        }),
        t.appendChild(i));
      const o = document.createElement("div");
      ((o.className = "hotspot-ip-boards"),
        (o.title = "5대 지식재산권 종합 가이드보드 열람 (클릭)"),
        (o.onclick = (r) => {
          (r && r.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(),
              (this.story.ipBoardsViewed = !0),
              this.openModal("modal-ip-boards"),
              this.checkStage2StudyStatus()));
        }),
        t.appendChild(o));
      const s = document.createElement("div");
      ((s.className = "hotspot-ip-bookshelf"),
        (s.title = "특허청 법률 전서 및 기술 교육 교재 열람 (클릭)"),
        (s.onclick = (r) => {
          (r && r.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playKeypadClick(600),
              (this.story.curriculumViewed = !0),
              this.openModal("modal-curriculum"),
              this.checkStage2StudyStatus()));
        }),
        t.appendChild(s));
      const n = document.createElement("div");
      ((n.className = "hotspot-ip-door"),
        (n.title = "실습실로 이동하기 (클릭)"),
        (n.onclick = () => {
          if (!this.story.ipBoardsViewed || !this.story.curriculumViewed) {
            a.playError();
            const r = [];
            (this.story.ipBoardsViewed ||
              r.push("상단 [지식재산권 5대 권리 종합 안내 현판]"),
              this.story.curriculumViewed ||
                r.push("좌측 서가 [기술 교과서: 발명과 지식재산권 핵심 정리]"),
              this.showDialog([
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text:
                    `잠깐! 2구역을 나가기 전에 심사에 필요한 필수 학습 자료를 먼저 확인해야 해!

• 미열람 자료:
` +
                    r.map((l) => "• " + l).join(`
`) +
                    `

안내 현판과 핵심 정리를 모두 클릭해서 확인한 후에 나갈 수 있어!`,
                },
              ]));
            return;
          }
          (a.playKeypadClick(700),
            this.showDialog(
              [
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text: "창의발명센터 실습실(ZONE 01)로 통하는 출입문이야. 실습실로 돌아가자!",
                },
              ],
              () => {
                this.goToRoom(1);
              },
            ));
        }),
        t.appendChild(n));
    } else if (e.id === "room_right") {
      const i = document.createElement("div");
      ((i.className = "hotspot-invention-notebook"),
        (i.title = "누군가의 발명 노트 열기 (클릭)"),
        (i.onclick = (r) => {
          (r && r.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(),
              (this.story.notebookRead = !0),
              this.addJournalClue(
                "📖 [단서 발견] 누군가의 발명 노트",
                `• 친환경 슬라이딩 우산 개발 일지와 KIPRIS 불리언 검색식 단서 확인 완료
• 단서: [우산] AND [빗물] NOT [비닐]`,
              ),
              this.openModal("modal-invention-notebook")));
        }),
        t.appendChild(i));
      const o = document.createElement("div");
      ((o.className = "hotspot-kipris-terminal"),
        (o.title = "KIPRIS 선행기술조사 터미널 접속 (클릭)"),
        (o.onclick = (r) => {
          if ((r && r.stopPropagation(), !this.isDialogueActive())) {
            if (!this.story.notebookRead) {
              (a.playError(),
                this.showDialog([
                  {
                    speaker: "예비 발명가 민지",
                    avatar: "🧑‍🔬",
                    text: "KIPRIS 선행기술조사 터미널에 접속하려면 어떤 특허를 검색할지 단서가 필요해. 우선 책상 위 [발명 노트]를 먼저 열어서 확인해보자!",
                  },
                ]));
              return;
            }
            (a.playLightbulb(), this.openModal("modal-mission3"));
          }
        }),
        t.appendChild(o));
      const s = document.createElement("div");
      ((s.className = "hotspot-vault-door"),
        (s.title = "특허청 공인 보안 금고실 조사하기 (클릭)"),
        (s.onclick = (r) => {
          (r && r.stopPropagation(),
            !this.isDialogueActive() &&
              (this.pickedItems.master_key || this.story.m2Solved
                ? this.pickedItems.elastic_gasket
                  ? this.showToast(
                      "보안 금고에서 가스켓 링을 이미 획득했습니다.",
                    )
                  : (a.playItemPickup(),
                    this.pickupItem("elastic_gasket"),
                    (this.story.gasketFound = !0),
                    this.showDialog(
                      [
                        {
                          speaker: "예비 발명가 민지",
                          avatar: "🧑‍🔬",
                          text: "찰칵! 2단계에서 받은 [특허청 보안 마스터 키]로 금고가 열렸어! 비닐 없이 빗물을 와이퍼처럼 훑어내는 핵심 부품 [탄성 압착 가스켓 링]을 확보했다!",
                        },
                      ],
                      () => {
                        (this.addJournalClue(
                          "🗄️ 탄성 압착 가스켓 링 획득",
                          "특허청 공인 보안 금고에서 빗물을 훑어내는 핵심 탄성 가스켓 링을 확보했습니다.",
                        ),
                          this.renderHotspots());
                      },
                    ))
                : (a.playError(),
                  this.showDialog([
                    {
                      speaker: "보안 금고 시스템",
                      avatar: "🔒",
                      text: "🔒 [접근 거부] 2구역 심사실 [미션 2: 지식재산권 심사]를 통과하여 [특허청 보안 마스터 키]를 발급받아야 금고를 열 수 있습니다.",
                    },
                  ]))));
        }),
        t.appendChild(s));
      const n = document.createElement("div");
      ((n.className = "hotspot-stage3-materials"),
        (n.title = "신소재 부품 보관 캐비닛 조사하기 (클릭)"),
        (n.onclick = (r) => {
          (r && r.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playKeypadClick(700), this.openMaterialsLocker()));
        }),
        t.appendChild(n));
    } else if (e.id === "room_stage2") {
      const i = document.createElement("div");
      ((i.className = "hotspot-assembly-bench"),
        (i.title = "시제품 조립대 (미션 4)"),
        (i.onclick = (u) => {
          (u && u.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(),
              this.story.prototypeAssembled
                ? this.showToast("시제품은 이미 완성했어요. 오른쪽 특허 출원 단말기로 가세요.")
                : (this.renderMission4(), this.openModal("modal-mission4"))));
        }),
        t.appendChild(i));
      const o = document.createElement("div");
      ((o.className = "hotspot-filing-terminal"),
        (o.title = "특허 전자출원 단말기 (미션 5)"),
        (o.onclick = (u) => {
          (u && u.stopPropagation(),
            !this.isDialogueActive() &&
              (a.playLightbulb(),
              this.story.patentApproved
                ? this.showToast(
                    `출원번호 ${this.story.patentAppNumber}을 이미 받았어요. 1구역 도어락으로 가세요.`,
                  )
                : this.story.prototypeAssembled
                  ? this.openModal("modal-mission5")
                  : this.showDialog([
                      {
                        speaker: "특허 전자출원 단말기",
                        avatar: "📜",
                        text: "출원할 발명품이 아직 없습니다. 왼쪽 조립대에서 시제품을 먼저 완성하세요.",
                      },
                    ])));
        }),
        t.appendChild(o));
    }
    this.applyHotspotLayout(t, e.id);
  }
  applyHotspotLayout(t, e) {
    const i = (window.HOTSPOT_LAYOUT || {})[e] || {};
    [...t.children].forEach((o) => {
      const s = [...o.classList].find((n) => n.startsWith("hotspot-")),
        n = s && i[s.replace("hotspot-", "")];
      if (
        (s &&
          !o.querySelector(".hs-marker") &&
          (o.insertAdjacentHTML(
            "beforeend",
            '<span class="hs-marker" aria-hidden="true"></span><span class="hs-debug-label">' +
              s.replace("hotspot-", "") +
              "</span>",
          ),
          o.setAttribute("role", "button"),
          o.setAttribute("aria-label", o.title || s)),
        n)
      ) {
        const [l, r, h, u] = n;
        Object.assign(o.style, {
          left: l + "%",
          top: r + "%",
          width: h + "%",
          height: u + "%",
        });
      }
    });
  }
  getZone4Missing() {
    const t = [];
    return (
      this.story.m3Solved || t.push("3구역 KIPRIS 선행기술조사 (미션 3)"),
      this.pickedItems.umbrella_frame || t.push("부품: 3D 우산 살대 프레임 (1구역 3D 프린터)"),
      this.pickedItems.elastic_gasket || t.push("부품: 탄성 압착 가스켓 (3구역 보안 금고)"),
      this.pickedItems.diatomite_cap || t.push("부품: 천연 규조토 캡 (3구역 신소재 보관함)"),
      this.pickedItems.magnetic_cup || t.push("부품: 자석형 물받이 컵 (3구역 신소재 보관함)"),
      t
    );
  }
  pickupItem(t) {
    const e = T[t];
    if (!e) return;
    if (this.inventory.some((n) => n && n.id === t) || this.pickedItems[t]) {
      this.showToast(`이미 인벤토리에 보관된 물품입니다: [${e.name}]`);
      return;
    }
    let s = {
      umbrella_frame: 0,
      master_key: 1,
      elastic_gasket: 2,
      diatomite_cap: 3,
      magnetic_cup: 4,
    }[t];
    ((s === void 0 || this.inventory[s] !== null) &&
      (s = this.inventory.findIndex((n) => n === null)),
      s !== -1
        ? ((this.inventory[s] = e),
          (this.pickedItems[t] = !0),
          this.renderInventory(),
          this.updateJournalPartsChecklist(),
          this.updateTargetPartsWidget(),
          this.showItemPickupModal(e),
          this.checkEscapeReady(),
          this.saveProgress())
        : this.showToast("인벤토리가 가득 찼습니다."));
  }
  showImageLightbox(t, e, i) {
    a.playKeypadClick(700);
    const o = document.getElementById("modal-image-lightbox"),
      s = document.getElementById("lightbox-img"),
      n = document.getElementById("lightbox-title"),
      r = document.getElementById("lightbox-caption");
    (s && (s.src = t || ""),
      n &&
        (n.textContent = e
          ? `🔍 [도면 상세 확대] ${e}`
          : "도면 상세 확대 보기"),
      r && (r.textContent = i || ""),
      o && this.openModal(o.id));
  }
  showItemPickupModal(t) {
    a.playSuccess();
    const e = document.getElementById("modal-item-pickup"),
      i = document.getElementById("pickup-modal-img"),
      o = document.getElementById("pickup-modal-name"),
      s = document.getElementById("pickup-modal-desc");
    (i && (i.src = t.icon || ""),
      o && (o.textContent = t.name || ""),
      s && (s.textContent = t.desc || ""),
      e && this.openModal(e.id));
  }
  renderInventory() {
    const t = document.querySelectorAll(".inv-slot"),
      e = [
        { num: "1", name: "3D 우산 살대", icon: "🖨️", hint: "1구역 3D 프린터" },
        { num: "2", name: "보안 마스터키", icon: "🔑", hint: "2구역 심사대" },
        { num: "3", name: "탄성 가스켓", icon: "🗄️", hint: "3구역 보안 금고" },
        { num: "4", name: "규조토 캡", icon: "🧪", hint: "3구역 신소재함" },
        {
          num: "5",
          name: "자석 물받이 컵",
          icon: "🧲",
          hint: "3구역 신소재함",
        },
      ];
    (t.forEach((i, o) => {
      let s = this.inventory[o];
      if (
        (typeof s == "string" && T[s] && ((s = T[s]), (this.inventory[o] = s)),
        (i.innerHTML = ""),
        (i.className = "inv-slot"),
        s)
      ) {
        (i.classList.add("occupied"),
          this.selectedInvSlot === o && i.classList.add("selected"));
        const n =
          typeof s.icon == "string" && s.icon.includes("/")
            ? `<img src="${s.icon}" class="inv-item-img" alt="${s.name}" />`
            : `<span class="inv-item-icon">${s.icon}</span>`;
        ((i.innerHTML = `
          ${n}
          <span class="inv-item-name" title="${s.name}">${s.name}</span>
        `),
          (i.onclick = () => this.handleSlotClick(o)));
      } else {
        const n = e[o];
        (i.classList.add("empty-hint-slot"),
          (i.innerHTML = `
          <div class="slot-ph-box">
            <span class="slot-ph-icon">${n.icon}</span>
            <span class="slot-ph-name">[${n.num}] ${n.name}</span>
            <span class="slot-ph-hint">${n.hint}</span>
          </div>
        `),
          (i.onclick = () => {
            this.showToast(
              `🔍 [부품 단서] ${n.name}: ${n.hint} 구역에서 찾아보세요!`,
            );
          }));
      }
    }),
      this.updateTargetPartsWidget());
  }
  updateTargetPartsWidget() {
    const t = [
      { id: "umbrella_frame", elemId: "part-item-umbrella" },
      { id: "elastic_gasket", elemId: "part-item-gasket" },
      { id: "diatomite_cap", elemId: "part-item-cap" },
      { id: "magnetic_cup", elemId: "part-item-cup" },
    ];
    let e = 0;
    t.forEach((o) => {
      const s = this.pickedItems[o.id];
      s && e++;
      const n = document.getElementById(o.elemId);
      if (n) {
        const r = n.querySelector(".part-item-status");
        s
          ? (n.classList.add("done"), r && (r.textContent = "✅"))
          : (n.classList.remove("done"), r && (r.textContent = "❌"));
      }
    });
    const i = document.getElementById("parts-collected-badge");
    i &&
      (e === 4 &&
        !this._partsAutoCollapsed &&
        ((this._partsAutoCollapsed = !0),
        document.getElementById("target-parts-widget")?.classList.add("collapsed")),
      (i.textContent = `${e} / 4`),
      e === 4
        ? ((i.style.background = "rgba(16, 185, 129, 0.3)"),
          (i.style.borderColor = "#10b981"),
          (i.style.color = "#4ade80"))
        : ((i.style.background = "rgba(56, 189, 248, 0.2)"),
          (i.style.borderColor = "rgba(56, 189, 248, 0.4)"),
          (i.style.color = "#7dd3fc")));
  }
  handleSlotClick(t) {
    let e = this.inventory[t];
    (typeof e == "string" && T[e] && ((e = T[e]), (this.inventory[t] = e)),
      e &&
        (a.playKeypadClick(700),
        (this.selectedInvSlot = this.selectedInvSlot === t ? null : t),
        this.renderInventory(),
        this.showToast(`[${e.name}]: ${e.desc}`)));
  }
  initMission1() {
    const t = document.getElementById("tab-btn-classify"),
      e = document.getElementById("tab-btn-techniques"),
      i = document.getElementById("m1-view-classify"),
      o = document.getElementById("m1-view-techniques"),
      s = document.getElementById("m1-status-msg"),
      n = document.getElementById("btn-submit-m1");
    let r = "classify";
    const l = () => {
      if (r === "classify") {
        const m = Object.keys(this.m1Classification).length;
        (s && (s.textContent = `1단계 분류 진행률: 10개 중 ${m}개 완료`),
          n && (n.textContent = "1단계 분류 검증 및 다음 ▶"));
      } else {
        const m = Object.keys(this.m1Techniques).length;
        (s &&
          (s.textContent = `2단계 스캠퍼(SCAMPER) 기법 선택: 7개 중 ${m}개 완료`),
          n &&
            (n.textContent =
              "2단계 스캠퍼 기법 검증 및 아이디어 승인 완료 💡"));
      }
    };
    (t &&
      (t.onclick = () => {
        (a.playKeypadClick(600),
          (r = "classify"),
          t.classList.add("active"),
          e && e.classList.remove("active"),
          i && (i.style.display = "block"),
          o && (o.style.display = "none"),
          l());
      }),
      e &&
        (e.onclick = () => {
          (a.playKeypadClick(600),
            (r = "tech"),
            e.classList.add("active"),
            t && t.classList.remove("active"),
            i && (i.style.display = "none"),
            o && (o.style.display = "block"),
            l());
        }));
    const h = [
        {
          id: "gravity_law",
          name: "만유인력 법칙",
          desc: "뉴턴이 밝혀낸 자연계의 물리적 인력 법칙",
          icon: "🍎",
          answer: "discovery",
        },
        {
          id: "oxygen",
          name: "산소(O2) 원소",
          desc: "대기 중에 원래 존재하던 기체 원소의 규명",
          icon: "🫧",
          answer: "discovery",
        },
        {
          id: "x_ray",
          name: "X선 (방사선)",
          desc: "뢴트겐이 우연히 관측한 투과성 광선",
          icon: "🦴",
          answer: "discovery",
        },
        {
          id: "penicillin",
          name: "페니실린 항생물질",
          desc: "푸른곰팡이가 자연 분비하는 살균 물질 발견",
          icon: "🧫",
          answer: "discovery",
        },
        {
          id: "dinosaur_fossil",
          name: "공룡 화석",
          desc: "지층 속에 묻혀 보존된 고대 생물의 유해",
          icon: "🦖",
          answer: "discovery",
        },
        {
          id: "pencil_eraser",
          name: "지우개 달린 연필",
          desc: "연필 끝에 지우개를 결합하여 필기와 수정을 하나로 해결",
          icon: "✏️",
          answer: "invention",
        },
        {
          id: "velcro",
          name: "벨크로(찍찍이)",
          desc: "도꼬마리 갈고리를 인공 섬유로 모방하여 만든 체결구",
          icon: "📎",
          answer: "invention",
        },
        {
          id: "bladeless_fan_item",
          name: "날개 없는 선풍기",
          desc: "유체역학 원리로 회전 날개 없이 안전한 바람을 내는 기기",
          icon: "🌀",
          answer: "invention",
        },
        {
          id: "corrugated_straw_item",
          name: "자유자재 주름 빨대",
          desc: "주름 구조로 빨대 각도를 꺾을 수 있게 만든 편의 도구",
          icon: "🥤",
          answer: "invention",
        },
        {
          id: "post_it_item",
          name: "포스트잇 메모지",
          desc: "접착력이 약한 풀을 발라 뗐다 붙였다 할 수 있는 메모지",
          icon: "📑",
          answer: "invention",
        },
      ],
      u = document.getElementById("classify-source-items"),
      v = document.getElementById("items-discovery"),
      x = document.getElementById("items-invention"),
      E = document.querySelector(".classify-source-pool"),
      k = R(h),
      d = () => {
        (u && (u.innerHTML = ""),
          v && (v.innerHTML = ""),
          x && (x.innerHTML = ""),
          k.forEach((m) => {
            const C = this.m1Classification[m.id],
              f = document.createElement("div");
            ((f.className = "classify-drag-item"),
              (f.draggable = !0),
              (f.dataset.id = m.id),
              (f.innerHTML = `
          <div class="drag-item-main zoomable-problem" title="클릭하여 대상 상세 정보 확대 보기">
            <span class="drag-item-icon">${m.icon}</span>
            <div class="drag-item-text">
              <div class="drag-item-name">${m.name} <span class="zoom-badge-pill" style="font-size: 10.5px; padding: 2px 6px; margin: 0;">🔍 확대</span></div>
              <div class="drag-item-sub">${m.desc}</div>
            </div>
          </div>
          <div class="drag-item-btns">
            <button type="button" class="disc-inv-btn btn-to-disc ${C === "discovery" ? "active" : ""}" title="자연계 기존 원리·물질: 발견으로 분류">
              <span>🔬 발견</span>
            </button>
            <button type="button" class="disc-inv-btn btn-to-inv ${C === "invention" ? "active" : ""}" title="새로운 기술적 창작: 발명으로 분류">
              <span>⚙️ 발명</span>
            </button>
          </div>
        `));
            const y = f.querySelector(".drag-item-main");
            (y &&
              (y.onclick = (D) => {
                (D.stopPropagation(),
                  this.showProblemZoomModal({
                    badge: "1단계: 발명 vs 발견 분류 분석",
                    title: `${m.icon} ${m.name}`,
                    icon: m.icon,
                    desc: `
                <strong>[학습 대상 상세 설명]</strong><br/>
                ${m.desc}
                <br/><br/>
                💡 <strong>분류 기준 안내:</strong><br/>
                • <strong>🔬 발견(Discovery):</strong> 이미 자연계에 존재하던 물질이나 자연법칙, 과학적 원리를 인간이 새롭게 찾아내고 밝혀낸 것.<br/>
                • <strong>⚙️ 발명(Invention):</strong> 자연법칙을 이용하여 인간 생활의 편의를 위해 세상에 없던 새로운 물건, 장치, 기술을 고안·창작해낸 것.
              `,
                    hint: "이 대상은 자연계에 원래부터 존재하던 물질일까요, 아니면 인간이 목적을 갖고 새롭게 창작한 기술일까요? 카드의 [🔬 발견] 또는 [⚙️ 발명] 버튼을 누르거나 상자로 드래그하세요.",
                  }));
              }),
              f.addEventListener("dragstart", (D) => {
                (D.dataTransfer.setData("text/plain", m.id),
                  f.classList.add("dragging"));
              }),
              f.addEventListener("dragend", () => {
                f.classList.remove("dragging");
              }));
            const S = f.querySelector(".btn-to-disc"),
              B = f.querySelector(".btn-to-inv");
            (S &&
              (S.onclick = (D) => {
                (D.stopPropagation(),
                  a.playKeypadClick(750),
                  this.m1Classification[m.id] === "discovery"
                    ? delete this.m1Classification[m.id]
                    : (this.m1Classification[m.id] = "discovery"),
                  d());
              }),
              B &&
                (B.onclick = (D) => {
                  (D.stopPropagation(),
                    a.playKeypadClick(750),
                    this.m1Classification[m.id] === "invention"
                      ? delete this.m1Classification[m.id]
                      : (this.m1Classification[m.id] = "invention"),
                    d());
                }),
              C === "discovery" && v
                ? v.appendChild(f)
                : C === "invention" && x
                  ? x.appendChild(f)
                  : u && u.appendChild(f));
          }),
          l());
      },
      p = (m, C) => {
        m &&
          (m.addEventListener("dragover", (f) => {
            (f.preventDefault(),
              (f.dataTransfer.dropEffect = "move"),
              m.classList.add("highlight"));
          }),
          m.addEventListener("dragenter", (f) => {
            (f.preventDefault(), m.classList.add("highlight"));
          }),
          m.addEventListener("dragleave", (f) => {
            m.contains(f.relatedTarget) || m.classList.remove("highlight");
          }),
          m.addEventListener("drop", (f) => {
            (f.preventDefault(), m.classList.remove("highlight"));
            const y = f.dataTransfer.getData("text/plain");
            if (y && h.some((S) => S.id === y)) {
              if ((a.playStamp(), C)) {
                this.m1Classification[y] = C;
                const S = C === "discovery" ? "발견" : "발명",
                  B = h.find((D) => D.id === y);
                this.showToast(`📥 "${B ? B.name : y}" ➔ [${S}] 분류 완료`);
              } else delete this.m1Classification[y];
              d();
            }
          }));
      };
    (p(v, "discovery"), p(x, "invention"), p(E, null), d());
    const g = document.getElementById("btn-reset-m1");
    g &&
      (g.onclick = () => {
        (a.playKeypadClick(600),
          (this.m1Classification = {}),
          d(),
          this.showToast(
            "🔄 [분류 초기화] 모든 카드가 초기 대기 위치로 복귀되었습니다.",
          ));
      });
    const c = [
        {
          id: "c_combine",
          icon: "✏️",
          title: "지우개 달린 연필",
          desc: "연필 끝에 고무 지우개를 결합하여 필기와 수정을 한 번에 해결한 대표적 결합 발명품",
          answer: "combine",
        },
        {
          id: "c_eliminate",
          icon: "🌀",
          title: "날개 없는 선풍기",
          desc: "어린이 손 끼임 사고를 유발하는 위험한 고속 회전 날개를 과감히 없애고 공기 순환을 적용한 발명품",
          answer: "eliminate",
        },
        {
          id: "c_substitute",
          icon: "🧃",
          title: "페트병 & 종이팩 (유리병 대체)",
          desc: "무겁고 깨지기 쉬운 유리병 대신 가볍고 안전한 합성수지(PET) 및 종이팩 소재로 대체한 발명품",
          answer: "substitute",
        },
        {
          id: "c_adapt",
          icon: "📎",
          title: "벨크로 (찍찍이 테이프)",
          desc: "옷에 달라붙는 도꼬마리 열매의 미세 갈고리 구조를 인공 섬유에 모방·응용하여 만든 체결구",
          answer: "adapt",
        },
        {
          id: "c_reverse",
          icon: "🍅",
          title: "거꾸로 세워놓는 케첩 용기",
          desc: "내용물이 얼마 남지 않았을 때 털어 쓰기 힘든 문제를 입구를 바닥으로 거꾸로 뒤집어 해결한 역발상 발명품",
          answer: "reverse",
        },
        {
          id: "c_modify",
          icon: "🥤",
          title: "자유자재 주름 빨대",
          desc: "환자나 아이가 편하게 마실 수 있도록 빨대 목 부분에 주름 형상을 주어 자유롭게 구부러지게 변형한 발명품",
          answer: "modify",
        },
        {
          id: "c_put",
          icon: "📑",
          title: "포스트잇 (붙였다 떼는 메모지)",
          desc: '접착력이 약해 실패작이었던 접착제를 "뗐다 붙였다 하는 임시 메모지"라는 새로운 용도로 전환한 발명품',
          answer: "put",
        },
      ],
      b = [
        { tech: "substitute", label: "🔄 S: 대체하기 (Substitute)" },
        { tech: "combine", label: "➕ C: 결합하기 (Combine)" },
        { tech: "adapt", label: "🌿 A: 응용하기 (Adapt)" },
        { tech: "modify", label: "∿ M: 변형하기 (Modify)" },
        { tech: "put", label: "📑 P: 다른 용도 (Put to use)" },
        { tech: "eliminate", label: "➖ E: 제거하기 (Eliminate)" },
        { tech: "reverse", label: "🔃 R: 반대로 하기 (Reverse)" },
      ],
      I = [...c],
      w =
        document.getElementById("techniques-list") ||
        document.getElementById("tech-cases-list"),
      P = () => {
        w &&
          ((w.innerHTML = ""),
          I.forEach((m, C) => {
            const f = document.createElement("div");
            ((f.className = "technique-row"), (f.dataset.case = m.id));
            const y = b
              .map(
                (_) => `
          <button type="button" class="tech-opt-btn ${this.m1Techniques[m.id] === _.tech ? "active" : ""}" data-tech="${_.tech}">${_.label}</button>
        `,
              )
              .join("");
            f.innerHTML = `
          <div class="tech-example-info zoomable-problem" title="클릭하여 발명품 설명 및 스캠퍼 7대 원리를 큰 화면으로 확대 보기">
            <span class="tech-example-icon">${m.icon}</span>
            <div style="flex: 1;">
              <div class="tech-example-title">
                <span>${m.title}</span>
                <span class="zoom-badge-pill">🔍 클릭하여 문제·원리 확대</span>
              </div>
              <div class="tech-example-desc">${m.desc}</div>
            </div>
          </div>
          <div class="tech-options-group">
            ${y}
          </div>
        `;
            const S = () => {
                this.showProblemZoomModal({
                  badge: `스캠퍼(SCAMPER) 7대 기법 매칭 [사례 0${C + 1}/07]`,
                  title: `${m.icon} ${m.title}`,
                  icon: m.icon,
                  desc: `
              <strong>[발명품 탄생 배경 및 해결 과제]</strong><br/>
              ${m.desc}
              <br/><br/>
              💡 <strong>핵심 발명 과제:</strong> 이 발명품은 기존 물건의 불편함을 개선하기 위해 <strong>스캠퍼(SCAMPER) 7대 기법 중 어떤 발명 사고 원리</strong>를 적용했을까요? 아래 선택지에서 알맞은 원리를 고르거나, 팝업을 닫고 매칭하세요.
            `,
                  choices: b,
                  selectedChoice: this.m1Techniques[m.id],
                  onSelectChoice: (_) => {
                    ((this.m1Techniques[m.id] = _), P(), l());
                  },
                  hint: `
              <strong>💡 스캠퍼(SCAMPER) 7대 발명 사고 기법 핵심 가이드:</strong><br/>
              • <strong>S (대체하기, Substitute)</strong>: 기존 재료, 성분, 부품을 다른 것으로 바꾸기 (예: 유리병 ➔ 페트병/종이팩)<br/>
              • <strong>C (결합하기, Combine)</strong>: 두 가지 이상의 물건이나 기능을 하나로 합치기 (예: 연필 + 지우개)<br/>
              • <strong>A (응용하기, Adapt)</strong>: 자연 원리나 다른 분야의 아이디어를 빌려와 모방·적용하기 (예: 도꼬마리 갈고리 ➔ 벨크로 찍찍이)<br/>
              • <strong>M (변형·확대·축소하기, Modify)</strong>: 모양, 형태, 크기, 색상을 주름잡거나 변경하기 (예: 각도 조절 주름 빨대)<br/>
              • <strong>P (다른 용도로 쓰기, Put to other uses)</strong>: 본래 목적과 전혀 다른 새로운 용도로 전환하기 (예: 접착력 약한 풀 ➔ 포스트잇)<br/>
              • <strong>E (제거하기, Eliminate)</strong>: 불필요하거나 복잡하고 위험한 부품을 없애기 (예: 회전 날개 제거 ➔ 날개 없는 선풍기)<br/>
              • <strong>R (반대로·재배열하기, Reverse/Rearrange)</strong>: 순서나 방향을 뒤집거나 상하를 거꾸로 하기 (예: 거꾸로 세우는 케첩 용기)
            `,
                });
              },
              B = f.querySelector(".tech-example-info");
            B && (B.onclick = S);
            const D = f.querySelectorAll(".tech-opt-btn");
            (D.forEach((_) => {
              _.onclick = () => {
                (a.playKeypadClick(750),
                  D.forEach((L) => L.classList.remove("active")),
                  _.classList.add("active"),
                  (this.m1Techniques[m.id] = _.dataset.tech),
                  l());
              };
            }),
              w.appendChild(f));
          }));
      };
    (P(),
      n &&
        (n.onclick = () => {
          if (r === "classify") {
            const m = Object.keys(this.m1Classification).length;
            if (m < h.length) {
              (a.playError(),
                this.showToast(
                  `분류 미완료: 10개 항목 중 ${m}개만 분류되었습니다.`,
                ));
              return;
            }
            let C = !0;
            for (const f of h)
              if (this.m1Classification[f.id] !== f.answer) {
                C = !1;
                break;
              }
            C
              ? (a.playSuccess(),
                this.showToast(
                  "🎉 [1단계 통과] 10개 예시 분류 완벽 정답! 2단계 스캠퍼(SCAMPER) 7대 기법으로 이동합니다.",
                ),
                e && e.click())
              : (() => {
                  (a.playError(), this.recordWrong("m1"));
                  let wc = 0;
                  (h.forEach((f) => {
                    const el = document.querySelector(
                      `.classify-drag-item[data-id="${f.id}"]`,
                    );
                    const bad = this.m1Classification[f.id] !== f.answer;
                    (bad && wc++, el && el.classList.toggle("wrong", bad));
                  }),
                    this.showToast(
                      `❌ ${wc}개가 잘못 분류됐어요(빨간 카드). 자연에 원래 있던 것은 [발견], 사람이 새로 만든 것은 [발명]이에요.`,
                    ));
                })();
          } else {
            const m = Object.keys(this.m1Techniques).length;
            if (m < I.length) {
              (a.playError(),
                this.showToast(
                  `스캠퍼 기법 매칭 미완료: 7개 중 ${m}개만 선택되었습니다.`,
                ));
              return;
            }
            let C = !0;
            if (
              (I.forEach((y) => {
                this.m1Techniques[y.id] !== y.answer && (C = !1);
              }),
              !C)
            ) {
              (a.playError(), this.recordWrong("m1"));
              let wc = 0;
              (I.forEach((y) => {
                const el = document.querySelector(
                  `.technique-row[data-case="${y.id}"]`,
                );
                const bad = this.m1Techniques[y.id] !== y.answer;
                (bad && wc++, el && el.classList.toggle("wrong", bad));
              }),
                this.showToast(
                  `❌ ${wc}개가 맞지 않아요(빨간 줄). 사례를 눌러 SCAMPER 설명을 다시 읽어 보세요.`,
                ));
              return;
            }
            const f =
              document.getElementById("techniques-list") ||
              document.getElementById("tech-cases-list") ||
              w;
            (f &&
              I.forEach((y) => {
                const S = f.querySelector(
                  `.technique-row[data-case="${y.id}"]`,
                );
                if (S) {
                  const B = S.querySelector(".tech-opt-btn.active");
                  B && B.classList.add("correct");
                }
              }),
              (this.story.whiteboardSolved = !0),
              (this.story.m1Solved = !0),
              (this.story.stage = "STAGE_2_BLUEPRINT"),
              this.saveProgress(),
              a.playVictory(),
              this.closeModal("modal-mission1"),
              this.updateProgressHUD(),
              this.showDialog(
                [
                  {
                    speaker: "예비 발명가 민지",
                    avatar: "🧑‍🔬",
                    text: "좋아! 스캠퍼(SCAMPER) 7대 기법 중 [제거하기(E)]로 비닐을 없애고, [대체하기(S)]로 규조토를 쓰고, [결합하기(C)]로 자석 물받이를 조합하면 완벽해!",
                  },
                  {
                    speaker: "예비 발명가 민지",
                    avatar: "🧑‍🔬",
                    text: "중앙 작업대 위에 친환경 우산의 설계 도면이 놓여 있을 거야. 도면을 조사해서 부품 규격을 확인하자!",
                  },
                ],
                () => {
                  (this.addJournalClue(
                    "💡 [칠판 메모] 발명 vs 발견 & 스캠퍼(SCAMPER) 7대 기법",
                    `• 발견: 자연 법칙·물질 확인 (만유인력, 산소, X선)
• 발명: 없던 새 기술 창작 (지우개연필, 벨크로)
• 스캠퍼 조합: E(비닐 제거) + S(규조토 대체) + C(자석 컵 결합) + M(가스켓 변형)`,
                  ),
                    this.updateQuestDisplayBasedOnStory(
                      "STAGE 2",
                      "작업대 도면 조사 & 3D 프린터 프레임 출력",
                      "실습실 중앙 작업대(📐)를 클릭하여 스마트 우산의 3대 핵심 구조 도면을 확보하세요.",
                    ),
                    this.renderHotspots());
                },
              ));
          }
        }));
  }
  initMission2() {
    const t = document.getElementById("btn-goto-mission2-from-board");
    t &&
      (t.onclick = () => {
        (a.playKeypadClick(600),
          this.closeModal("modal-ip-boards"),
          this.openModal("modal-mission2"));
      });
    const i = R([
        ...[
          {
            id: "case1",
            title: "사례: 슬라이딩 가스켓 링 구조",
            tech: "우산 천 표면에 밀착하여 상하로 슬라이딩하면서 빗물을 95% 이상 압착 분리하는 고도한 메커니즘 기술 (대발명)",
            hint: "자연법칙을 이용한 기술적 사상의 창작으로서 고도(高度)한 것 (대발명)",
            img: "images/case1-patent-gasket.webp",
            imgCaption: "📜 [특허청 명세서 제1도: 압착 가스켓 기술 메커니즘]",
            answer: "patent",
          },
          {
            id: "case2",
            title: "사례: 자석식 탈착 물받이 컵",
            tech: "우산 꼭지 끝부분에 네오디뮴 자석으로 탈부착하여 모인 물을 손쉽게 비울 수 있도록 고안한 물품의 형상 및 구조적 개량 (소발명)",
            hint: "물품의 형상, 구조 또는 조합에 관한 실용적인 고안 (소발명)",
            img: "images/case2-utility-cup.webp",
            imgCaption: "🔧 [실용신안 분해도: 자석 탈착식 컵 결합 구조]",
            answer: "utility",
          },
          {
            id: "case3",
            title: "사례: 물방울 형상 규조토 캡 외관",
            tech: "빗방울의 유려한 곡선미를 시각적으로 형상화하여 소비자에게 세련된 심미감을 주는 우산 끝단 캡의 독창적인 외관 형상",
            hint: "물품의 형상·모양·색채가 시각을 통해 미감을 느끼게 하는 것 (외관)",
            img: "images/case3-design-cap.webp",
            imgCaption: "🎨 [디자인 등록 출원서: 우산 캡 6면도 외관 형상]",
            answer: "design",
          },
          {
            id: "case4",
            title: '사례: 친환경 우산 브랜드 로고 "AquaShield"',
            tech: "타사 제품과의 식별을 위해 우산 원단과 손잡이에 인쇄하는 독창적인 브랜드 명칭 및 특허청 등록 심볼 표장",
            hint: "상품을 타인의 상품과 식별시키기 위하여 사용하는 기호·문자·도형 (브랜드)",
            img: "images/case4-trademark-logo.webp",
            imgCaption: "🏷️ [상표 등록 출원서: AquaShield 식별 표장]",
            answer: "trademark",
          },
          {
            id: "case5",
            title: "사례: 발명 홍보 웹툰 및 연구 설명서",
            tech: "민지와 연구팀이 직접 창작한 친환경 빗물 우산 제품 홍보 웹툰 캐릭터 스토리 및 발명 해설 문학 창작물",
            hint: "인간의 사상 또는 감정을 표현한 창작물 (창작 즉시 자연 발생, 무방식주의)",
            img: "images/case5-copyright-webtoon.webp",
            imgCaption: "📖 [창작 저작물: 발명 홍보 웹툰 일러스트 패널]",
            answer: "copyright",
          },
        ],
      ]),
      o = [
        {
          choice: "patent",
          title: "📜 특허권 (Patent)",
          period: "고도 기술 / 출원일 20년",
        },
        {
          choice: "utility",
          title: "🔧 실용신안권 (Utility)",
          period: "형상·구조 / 출원일 10년",
        },
        {
          choice: "design",
          title: "🎨 디자인권 (Design)",
          period: "심미적 외관 / 출원일부터 20년",
        },
        {
          choice: "trademark",
          title: "🏷️ 상표권 (Trademark)",
          period: "브랜드 표장 / 10년(갱신)",
        },
        {
          choice: "copyright",
          title: "📖 저작권 (Copyright)",
          period: "창작물 / 저작자 사후 70년",
        },
      ];
    let s = 0;
    const n = document.getElementById("ip-step-tabs"),
      r = document.getElementById("ip-case-single-container"),
      l = document.getElementById("ip-step-indicator"),
      h = document.getElementById("btn-ip-prev"),
      u = document.getElementById("btn-ip-next"),
      v = document.getElementById("m2-status-msg"),
      x = document.getElementById("btn-submit-m2"),
      E = () => {
        const p = Object.keys(this.m2Judgments).length;
        v && (v.textContent = `5개 무작위 사례 판정 진행률: ${p} / 5개 완료`);
      },
      k = () => {
        n &&
          ((n.innerHTML = ""),
          i.forEach((p, g) => {
            const c = document.createElement("button");
            ((c.type = "button"),
              (c.className = "ip-step-btn"),
              g === s && c.classList.add("active"),
              this.m2Judgments[p.id] && c.classList.add("answered"),
              (c.innerHTML = `<span>사례 ${g + 1}</span> ${this.m2Judgments[p.id] ? "✓" : ""}`),
              (c.onclick = () => {
                (a.playKeypadClick(600), (s = g), d(), k());
              }),
              n.appendChild(c));
          }));
      },
      d = () => {
        if (!r) return;
        const p = i[s],
          g = this.m2Judgments[p.id];
        l && (l.textContent = `사례 ${s + 1} / ${i.length}`);
        const c = R([...o]),
          b = c
            .map(
              (y) => `
        <div class="ip-choice-card ${g === y.choice ? "selected" : ""}" data-choice="${y.choice}">
          <div class="ip-choice-title">${y.title}</div>
          <div class="ip-choice-period">${y.period}</div>
        </div>
      `,
            )
            .join("");
        r.innerHTML = `
        <div class="ip-case-body-layout">
          <div class="ip-case-image-box zoomable-problem" title="🔍 클릭하여 도면과 문제 설명을 큰 화면으로 확대 보기">
            <img src="${p.img}" alt="${p.title}" class="ip-case-img" />
            <div class="ip-case-zoom-hint">🔍 클릭하여 문제·도면 확대</div>
            <div class="ip-case-img-caption">${p.imgCaption}</div>
          </div>
          <div class="ip-case-info-box">
            <div class="ip-case-header-row">
              <span class="ip-case-step-tag">CASE 0${s + 1} / 05</span>
              <div class="ip-case-title-text"><span>⚖️</span> <span>${p.title}</span></div>
            </div>
            <div class="ip-case-desc-box zoomable-problem" title="클릭하여 상세 법률 가이드 확대">
              <strong>[심사 대상 발명 내용]</strong><br/>
              ${p.tech}
              <div style="margin-top: 10px; font-size: 13.5px; color: #38bdf8; opacity: 0.95;">
                💡 <strong>법률 심사 가이드:</strong> ${p.hint}
              </div>
              <div class="zoom-badge-pill" style="margin-top: 8px;">🔍 클릭하여 사례 상세 및 권리 판별 확대</div>
            </div>
            <div class="ip-choices-grid">
              ${b}
            </div>
          </div>
        </div>
      `;
        const I = () => {
            this.showProblemZoomModal({
              badge: `지식재산권 5대 권리 판별 심사 [사례 0${s + 1}/05]`,
              title: `⚖️ ${p.title}`,
              img: p.img,
              caption: p.imgCaption,
              desc: `
            <strong>[심사 대상 발명 내용]</strong><br/>
            ${p.tech}
            <br/><br/>
            💡 <strong>특허청 심사관 법률 가이드:</strong><br/>
            ${p.hint}
          `,
              choices: c.map((y) => ({
                choice: y.choice,
                label: `${y.title} <span style="font-size: 12px; color: #94a3b8;">(${y.period})</span>`,
              })),
              selectedChoice: this.m2Judgments[p.id],
              onSelectChoice: (y) => {
                ((this.m2Judgments[p.id] = y), d(), k(), E());
              },
              hint: `
            <strong>💡 지식재산권 5대 권리 핵심 판별 기준:</strong><br/>
            • <strong>📜 특허권:</strong> 자연법칙을 이용한 기술적 사상의 창작 중 고도한 것 (대발명, 신규성·진보성, 출원일로부터 20년)<br/>
            • <strong>🔧 실용신안권:</strong> 물품의 형상·구조 또는 조합에 관한 실용적인 창작 (소발명, 실용적 편의 개량, 출원일로부터 10년)<br/>
            • <strong>🎨 디자인권:</strong> 물품의 형상·모양·색채 또는 이들의 결합으로 시각을 통해 미감을 느끼게 하는 것 (심미적 외관, 등록일로부터 20년)<br/>
            • <strong>🏷️ 상표권:</strong> 상품을 타인의 상품과 식별시키기 위하여 사용하는 기호·문자·도형 등의 표장 (브랜드, 10년마다 갱신)<br/>
            • <strong>📖 저작권:</strong> 인간의 사상 또는 감정을 표현한 창작물 (창작 즉시 자연 발생, 무방식주의, 저작자 사후 70년)
          `,
            });
          },
          w = r.querySelector(".ip-case-image-box");
        w && (w.onclick = I);
        const P = r.querySelector(".ip-case-desc-box");
        P && (P.onclick = I);
        const m = r.querySelectorAll(".ip-choice-card");
        m.forEach((y) => {
          y.onclick = () => {
            (a.playKeypadClick(750),
              m.forEach((S) => S.classList.remove("selected")),
              y.classList.add("selected"),
              (this.m2Judgments[p.id] = y.dataset.choice),
              k(),
              E());
          };
        });
        const C = r.querySelector(".ip-case-image-box");
        C &&
          (C.onclick = (y) => {
            (y && y.stopPropagation(),
              this.showImageLightbox(p.img, p.title, p.imgCaption));
          });
        const f = r.querySelector(".ip-case-img");
        f &&
          (f.onclick = (y) => {
            (y && y.stopPropagation(),
              this.showImageLightbox(p.img, p.title, p.imgCaption));
          });
      };
    (h &&
      (h.onclick = () => {
        (a.playKeypadClick(600), s > 0 && (s--, d(), k()));
      }),
      u &&
        (u.onclick = () => {
          (a.playKeypadClick(600), s < i.length - 1 && (s++, d(), k()));
        }),
      k(),
      d(),
      E(),
      x &&
        (x.onclick = () => {
          const p = Object.keys(this.m2Judgments).length;
          if (p < i.length) {
            (a.playError(),
              this.showToast(
                `심사 미완료: 5개 사례 중 ${p}개만 판정되었습니다.`,
              ));
            return;
          }
          let g = !0;
          if (
            (i.forEach((c) => {
              this.m2Judgments[c.id] !== c.answer && (g = !1);
            }),
            !g)
          ) {
            (a.playError(), this.recordWrong("m2"));
            const wl = i
              .map((c, idx) => (this.m2Judgments[c.id] !== c.answer ? idx + 1 : 0))
              .filter(Boolean);
            this.showToast(
              `❌ 사례 ${wl.join(", ")}번의 판정이 맞지 않아요. 기술(특허·실용신안), 겉모양(디자인), 이름·로고(상표), 창작 표현(저작권)을 구분해 보세요.`,
            );
            return;
          }
          ((this.story.m2Solved = !0),
            a.playVictory(),
            this.closeModal("modal-mission2"),
            this.updateProgressHUD(),
            this.pickupItem("master_key"),
            this.showDialog(
              [
                {
                  speaker: "특허청 수석 변리사 콘솔",
                  avatar: "⚖️",
                  text: "🎉 [5대 지식재산권 판정 완벽 통과] 빗물 압착 가스켓(특허), 자석 컵(실용신안), 물방울 캡(디자인), AquaShield(상표), 제품 홍보웹툰(저작권) 권리 분석이 승인되었습니다!",
                },
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text: "심사가 승인되면서 우측 ZONE 03 특허청 보안 금고실의 접근 권한(마스터 키)을 획득했어! 이제 우측 KIPRIS 선행기술조사국으로 가서 보안 금고를 열고 [탄성 압착 가스켓]을 꺼내자!",
                },
              ],
              () => {
                (this.addJournalClue(
                  "⚖️ [심사 승인] 지식재산권 5대 권리 통과 & 금고 접근 권한 획득",
                  `• 특허권(고도기술, 20년), 실용신안권(물품구조, 10년), 디자인권(외관, 20년), 상표권(식별표장, 10년갱신), 저작권(표현창작, 사후70년)
• ZONE 03 보안 금고 잠금 해제 권한 획득 완료! 금고를 열어 탄성 가스켓을 획득하세요.`,
                ),
                  this.updateQuestDisplayBasedOnStory(
                    "STAGE 3",
                    "보안 금고 해제 & 선행기술조사",
                    "우측 KIPRIS 선행기술조사국(ZONE 03)으로 이동하여 보안 금고를 열어 [탄성 압착 가스켓]을 획득하고 KIPRIS 조사를 진행하세요.",
                  ),
                  this.renderHotspots());
              },
            ));
        }));
  }
  openMaterialsLocker() {
    (this.updateMaterialsLockerUI(), this.openModal("modal-materials-locker"));
  }
  updateMaterialsLockerUI() {
    const t = document.getElementById("tag-status-drawer3"),
      e = document.getElementById("quiz-sec-drawer3"),
      i = document.getElementById("unlocked-sec-drawer3"),
      o = document.getElementById("card-drawer-diatomite");
    this.pickedItems.diatomite_cap
      ? (t &&
          ((t.className = "locker-status-tag unlocked"),
          (t.textContent = "🔓 잠금 해제됨")),
        e && (e.style.display = "none"),
        i && (i.style.display = "flex"),
        o && o.classList.add("unlocked-card"))
      : (t &&
          ((t.className = "locker-status-tag locked"),
          (t.textContent = "🔒 잠김")),
        e && (e.style.display = "flex"),
        i && (i.style.display = "none"),
        o && o.classList.remove("unlocked-card"));
    const s = document.getElementById("tag-status-drawer4"),
      n = document.getElementById("quiz-sec-drawer4"),
      r = document.getElementById("unlocked-sec-drawer4"),
      l = document.getElementById("card-drawer-magnetic");
    this.pickedItems.magnetic_cup
      ? (s &&
          ((s.className = "locker-status-tag unlocked"),
          (s.textContent = "🔓 잠금 해제됨")),
        n && (n.style.display = "none"),
        r && (r.style.display = "flex"),
        l && l.classList.add("unlocked-card"))
      : (s &&
          ((s.className = "locker-status-tag locked"),
          (s.textContent = "🔒 잠김")),
        n && (n.style.display = "flex"),
        r && (r.style.display = "none"),
        l && l.classList.remove("unlocked-card"));
    const h = document.getElementById("locker-summary-msg");
    h &&
      (this.pickedItems.diatomite_cap && this.pickedItems.magnetic_cup
        ? (h.innerHTML =
            '<strong style="color: #10b981;">🎉 신소재 보관함 부품 2종(규조토 캡, 자석 컵) 수집 완료!</strong>')
        : (h.textContent =
            "서랍 3번과 4번에서 2대 핵심 부품(천연 규조토 캡, 자석형 컵)을 모두 확보하세요."));
  }
  initMaterialsLocker() {
    const t = document.querySelector(
      "#card-drawer-diatomite .drawer-preview-box",
    );
    if (t) {
      if (
        (t.classList.add("zoomable-problem"),
        !t.querySelector(".zoom-badge-pill"))
      ) {
        const s = document.createElement("span");
        ((s.className = "zoom-badge-pill"),
          (s.innerHTML = "🔍 부품 과제 및 SCAMPER 원리 확대"),
          t.appendChild(s));
      }
      t.onclick = () => {
        this.showProblemZoomModal({
          badge: "신소재 보관함: 서랍 ③ 천연 규조토 흡수 캡",
          title: "🧪 천연 규조토 흡수 캡의 원리와 발명 과제",
          img: "images/item-diatomite-cap.webp",
          caption: "천연 규조토 다공질 급속 흡수 캡",
          desc: `
            <strong>[해결 과제]</strong><br/>
            우산 표면을 훑은 뒤 끝부분에 맺히는 잔여 물방울을 빠르게 흡수하고 자연 건조시키고자 한다.<br/><br/>
            💡 <strong>적용된 SCAMPER 발명 기법:</strong><br/>
            플라스틱 대신 무수한 초미세 다공질 광물인 <strong>규조토(Diatomite)</strong>를 적용하여 <strong>[재료 바꾸기 (Substitute)]</strong>를 수행했습니다.
          `,
          hint: "규조토는 아주 작은 구멍이 무수히 많아 물을 빠르게 빨아들이고 쉽게 마르는 성질이 있습니다. (규조토 발매트를 떠올려 보세요.)",
        });
      };
    }
    const e = document.querySelector(
      "#card-drawer-magnetic .drawer-preview-box",
    );
    if (e) {
      if (
        (e.classList.add("zoomable-problem"),
        !e.querySelector(".zoom-badge-pill"))
      ) {
        const s = document.createElement("span");
        ((s.className = "zoom-badge-pill"),
          (s.innerHTML = "🔍 부품 과제 및 SCAMPER 원리 확대"),
          e.appendChild(s));
      }
      e.onclick = () => {
        this.showProblemZoomModal({
          badge: "신소재 보관함: 서랍 ④ 자석형 물받이 컵",
          title: "🧲 자석형 물받이 컵의 원리와 발명 과제",
          img: "images/item-magnetic-cup.webp",
          caption: "네오디뮴 자석 탈착식 물받이 컵",
          desc: `
            <strong>[해결 과제]</strong><br/>
            모인 빗물이 넘치지 않도록 간편하게 떼어내어 물을 버리고 다시 결합할 수 있는 탈착식 기구가 필요하다.<br/><br/>
            💡 <strong>적용된 SCAMPER 발명 기법:</strong><br/>
            우산 꼭지 끝단에 네오디뮴 자석의 인력을 결합(+)하여 원터치로 탈부착되도록 <strong>[더하기 / 결합하기 (Combine)]</strong>를 적용했습니다.
          `,
          hint: "나사를 돌릴 필요 없이 자석의 인력으로 착 달라붙어 손쉽게 물을 버릴 수 있는 탈착식 구조입니다.",
        });
      };
    }
    const i = document.getElementById("btn-unlock-drawer3");
    i &&
      (i.onclick = () => {
        if (this.pickedItems.diatomite_cap) {
          (a.playKeypadClick(700),
            this.showToast(
              "이미 3번 서랍에서 [천연 규조토 흡수 캡]을 획득했습니다.",
            ));
          return;
        }
        const s = document.querySelector('input[name="opt-drawer3"]:checked');
        if (!s) {
          (a.playError(),
            this.showToast(
              "3번 서랍의 발명 기법 및 원리 보기를 선택해주세요.",
            ));
          return;
        }
        s.value === "A"
          ? (a.playItemPickup(),
            this.pickupItem("diatomite_cap"),
            this.updateMaterialsLockerUI(),
            this.updateProgressHUD(),
            this.showToast(
              "✅ 3번 서랍 잠금 해제! [천연 규조토 흡수 캡]을 획득했습니다.",
            ),
            this.addJournalClue(
              "🧪 천연 규조토 캡 획득 (3번 서랍)",
              "SCAMPER [재료 바꾸기] 기법을 적용하여 빠르게 수분을 흡수하는 천연 규조토 캡을 확보했습니다.",
            ),
            this.checkBothLockerItems())
          : (a.playError(), this.recordWrong("drawers"),
            this.showToast(
              "❌ 잘못된 발명 기법입니다. 규조토의 다공질 급속 흡수 특성을 고려해 다시 풀어보세요.",
            ));
      });
    const o = document.getElementById("btn-unlock-drawer4");
    o &&
      (o.onclick = () => {
        if (this.pickedItems.magnetic_cup) {
          (a.playKeypadClick(700),
            this.showToast(
              "이미 4번 서랍에서 [자석형 물받이 컵]을 획득했습니다.",
            ));
          return;
        }
        const s = document.querySelector('input[name="opt-drawer4"]:checked');
        if (!s) {
          (a.playError(),
            this.showToast(
              "4번 서랍의 발명 기법 및 원리 보기를 선택해주세요.",
            ));
          return;
        }
        s.value === "A"
          ? (a.playItemPickup(),
            this.pickupItem("magnetic_cup"),
            this.updateMaterialsLockerUI(),
            this.updateProgressHUD(),
            this.showToast(
              "✅ 4번 서랍 잠금 해제! [자석형 물받이 컵]을 획득했습니다.",
            ),
            this.addJournalClue(
              "🧲 자석형 물받이 컵 획득 (4번 서랍)",
              "SCAMPER [더하기(+)] 기법을 적용하여 네오디뮴 자석으로 손쉽게 탈착되는 물받이 컵을 확보했습니다.",
            ),
            this.checkBothLockerItems())
          : (a.playError(), this.recordWrong("drawers"),
            this.showToast(
              "❌ 잘못된 발명 기법입니다. 네오디뮴 자석의 원터치 탈착 결합 원리를 고려해 다시 풀어보세요.",
            ));
      });
  }
  checkBothLockerItems() {
    (this.renderHotspots(),
      this.pickedItems.diatomite_cap &&
        this.pickedItems.magnetic_cup &&
        (a.playSuccess(),
        this.showDialog([
          {
            speaker: "예비 발명가 민지",
            avatar: "🧑‍🔬",
            text: "대단해! 신소재 보관함 3번과 4번 서랍을 모두 열고 [천연 규조토 흡수 캡]과 [자석형 물받이 컵]을 모두 손에 넣었어!",
          },
        ])));
  }
  initMission3() {
    const t = document.getElementById("search-k1"),
      e = document.getElementById("search-k2"),
      i = document.getElementById("search-op"),
      o = document.getElementById("search-not"),
      s = document.getElementById("formula-preview-text"),
      n = () => {
        const d = (t && t.value.trim()) || "키워드1",
          p = i ? (i.value === "AND" ? "*" : "+") : "*",
          g = (e && e.value.trim()) || "키워드2",
          c = (o && o.value.trim()) || "제외어";
        s && (s.textContent = `(( ${d} ${p} ${g} ) ! ${c})`);
      },
      r = document.querySelectorAll(".kipris-chip");
    (r.forEach((d) => {
      d.onclick = (p) => {
        (p && p.stopPropagation(), a.playKeypadClick(650));
        const g = d.dataset.target,
          c = d.dataset.val;
        (g === "k1"
          ? t && (t.value = c)
          : g === "k2"
            ? e && (e.value = c)
            : g === "not" && o && (o.value = c),
          r.forEach((b) => {
            b.dataset.target === g && b.classList.remove("active");
          }),
          d.classList.add("active"),
          n());
      };
    }),
      t && (t.oninput = n),
      e && (e.oninput = n),
      i && (i.onchange = n),
      o && (o.oninput = n));
    const l =
        document.getElementById("btn-run-search") ||
        document.getElementById("btn-kipris-search"),
      h =
        document.getElementById("kipris-results-body") ||
        document.getElementById("kipris-results-box"),
      u = document.getElementById("chk-industrial"),
      v = document.getElementById("chk-novelty"),
      x = document.getElementById("chk-inventive"),
      E = document.getElementById("btn-issue-report"),
      k = document.getElementById("m3-status-msg");
    (l &&
      (l.onclick = () => {
        if (!this.story.notebookRead) {
          (a.playError(),
            this.showToast(
              "책상 위의 [발명 노트]를 먼저 읽어야 선행특허 조사를 진행할 수 있습니다.",
            ));
          return;
        }
        const d = t ? t.value.trim().replace(/\s+/g, "") : "",
          p = i ? i.value : "AND",
          g = e ? e.value.trim().replace(/\s+/g, "") : "",
          c = o ? o.value.trim().replace(/\s+/g, "") : "";
        if (!d || !g) {
          (a.playError(),
            this.showToast(
              "발명 대상 키워드와 문제 해결 요소를 모두 입력하세요.",
            ));
          return;
        }
        a.playKeypadClick(700);
        const w =
            ((d === "우산" && g === "빗물") ||
              (d === "빗물" && g === "우산") ||
              (d === "가스켓" && g === "압착") ||
              (d === "압착" && g === "가스켓")) &&
            p === "AND",
          P = c === "비닐";
        if (w && P) {
          (a.playSuccess(),
            (h.innerHTML = `
            <div class="result-card safe">
              <div class="result-title">✅ [KIPRIS 선행특허 저촉 없음: 신규성·진보성 충족]</div>
              <div class="result-meta">조사 검색식: (( ${d} * ${g} ) ! ${c}) | 유사 저촉 특허 0건</div>
              <div class="result-abstract">
                • <strong>신규성(Novelty):</strong> 비닐 없이 빗물을 와이퍼처럼 훑어내는 독립 슬라이딩 가스켓 링 메커니즘은 국내외 특허 DB에 존재하지 않는 완전 신규 기술임 (100% 충족)<br>
                • <strong>진보성(Inventive Step):</strong> 기존 비닐 방식 대비 자원 낭비 제로화 및 누수 방지 효과가 현저하게 우수함 (100% 충족)<br>
                • <strong>산업상 이용가능성:</strong> 양산 및 제조 가능성 검증 완료 (100% 충족)
              </div>
              <div style="margin-top: 8px; color: #4ade80; font-weight: 800; font-size: 13px;">
                🎉 선행기술조사 완벽 통과! 하단 [선행기술조사 보고서 및 출원번호 발급] 버튼을 누르세요.
              </div>
            </div>
          `),
            v && (v.checked = !0),
            x && (x.checked = !0),
            u && (u.checked = !0));
          const m = document.getElementById("req-novelty-label"),
            C = document.getElementById("req-inventive-label");
          (m &&
            (m.innerHTML =
              '<input type="checkbox" id="chk-novelty" checked disabled /> <span style="color: #4ade80; font-weight: 800;">② 신규성: 기존에 없던 새로운 기술 ✅ (검증 완료)</span>'),
            C &&
              (C.innerHTML =
                '<input type="checkbox" id="chk-inventive" checked disabled /> <span style="color: #4ade80; font-weight: 800;">③ 진보성: 기술 발전 현저성 검증 완료 ✅ (검증 완료)</span>'),
            E &&
              ((E.disabled = !1),
              (E.style.filter = "none"),
              (E.style.cursor = "pointer"),
              (E.style.boxShadow = "0 0 20px rgba(6, 182, 212, 0.7)")),
            k &&
              (k.innerHTML =
                '<span style="color: #4ade80; font-weight: 800;">✅ 특허 등록 3대 요건 모두 충족! 보고서를 발급할 수 있습니다.</span>'),
            (this.story.m3Solved = !0),
            this.checkEscapeReady(),
            this.saveProgress());
        } else
          w && !P
            ? (a.playError(), this.recordWrong("m3"),
              (h.innerHTML = `
            <div class="result-card conflict">
              <div class="result-title">⚠️ 검색 결과가 너무 많아요: 일회용 우산 비닐 커버 특허가 대부분이에요</div>
              <div class="result-meta">예시 검색 결과 | 비닐 방식 우산 커버 특허 다수</div>
              <div class="result-abstract">
                우리 발명은 비닐을 쓰지 않으므로 비닐 방식 특허는 비교 대상이 아니에요.<br>
                NOT(제외)에 <strong>[비닐]</strong>을 넣어 우리 발명과 <strong>비슷한 기술만</strong> 골라 보세요.
              </div>
            </div>
          `),
              k &&
                (k.innerHTML =
                  '<span style="color: #f87171; font-weight: 700;">⚠️ 비닐 방식 특허가 섞여 있어요. NOT(제외)에 [비닐]을 넣어 보세요.</span>'))
            : (a.playError(), this.recordWrong("m3"),
              (h.innerHTML = `
            <div class="result-card warning">
              <div class="result-title">⚠️ 부적절한 검색식 또는 무관한 키워드</div>
              <div class="result-abstract">
                입력하신 키워드로는 친환경 우산 발명의 특허성을 입증할 수 없습니다.<br>
                책상 위 발명 노트의 연구 일지를 다시 참고하여 올바른 검색식을 완성하세요.
              </div>
            </div>
          `),
              k &&
                (k.innerHTML =
                  '<span style="color: #facc15;">책상 위 발명노트를 참고하여 올바른 검색식을 완성하세요.</span>'));
      }),
      E &&
        (E.onclick = () => {
          if (!this.story.m3Solved) {
            (a.playError(),
              this.showToast("KIPRIS 선행특허 검색을 먼저 완료하세요."));
            return;
          }
          (a.playVictory(),
            this.closeModal("modal-mission3"),
            this.updateProgressHUD(),
            this.addJournalClue(
              "🔍 [미션 3 완료] KIPRIS 선행기술조사 통과",
              `• 검색식: (( 우산 * 빗물 ) ! 비닐) 정식 검증 완료
• 신규성·진보성·산업상 이용가능성 3대 특허 등록 요건 100% 충족!`,
            ),
            this.showDialog(
              [
                {
                  speaker: "KIPRIS 선행조사관 AI",
                  avatar: "💻",
                  text: "🎉 축하합니다! 검색식 (( 우산 * 빗물 ) ! 비닐) 대조 결과, 기존 특허 저촉 없이 신규성·진보성·산업상 이용가능성이 완벽히 입증되었습니다!",
                },
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text: "우리가 고안한 친환경 스마트 우산이 세상에 유일무이한 신규 발명이라는 게 증명됐어! 이제 우측 보안 금고의 [탄성 압착 가스켓]을 챙기고 4대 부품을 모두 완성하자!",
                },
              ],
              () => {
                this.renderHotspots();
              },
            ));
        }));
  }
  renderMission4() {
    const t = { elastic_gasket: "gasket", diatomite_cap: "cap", magnetic_cup: "cup" };
    let e = 0;
    (Object.keys(t).forEach((i) => {
      const o = document.querySelector(`.assembly-slot[data-part="${i}"]`),
        s = document.querySelector(`.m4-pos[data-pos="${t[i]}"]`),
        n = !!this.m4FittedParts[i];
      (n && e++,
        o &&
          (o.classList.toggle("fitted", n),
          o.classList.toggle("selected", this.m4Selected === i && !n),
          (o.querySelector(".slot-state").textContent = n
            ? "✅ 결합 완료"
            : this.m4Selected === i
              ? "👉 도면에서 자리를 누르세요"
              : "자리 고르기")),
        s && s.classList.toggle("fitted", n));
    }),
      document
        .querySelectorAll(".m4-pos")
        .forEach((i) => i.classList.toggle("armed", !!this.m4Selected)));
    const i = document.getElementById("m4-status-msg"),
      o = document.getElementById("btn-complete-prototype"),
      s = document.getElementById("m4-prototype-device-img"),
      n = document.getElementById("m4-blueprint-svg");
    (i && (i.textContent = `${e} / 3 결합`),
      o && (o.disabled = e < 3 || this.story.prototypeAssembled),
      s && (s.style.display = this.story.prototypeAssembled ? "block" : "none"),
      n && (n.style.display = this.story.prototypeAssembled ? "none" : "block"));
  }
  initMission4() {
    const pos = { elastic_gasket: "gasket", diatomite_cap: "cap", magnetic_cup: "cup" },
      why = {
        gasket: "B 우산대 자리는 우산 천을 훑으며 위아래로 움직이는 부품이 들어갈 곳이에요.",
        cap: "C 손잡이 자리는 손에 닿는 물기를 빨아들이는 부품이 들어갈 곳이에요.",
        cup: "A 꼭지 끝 자리는 우산을 세웠을 때 흘러내린 빗물이 모이는 곳이에요.",
      },
      msg = document.getElementById("assembly-visual-msg");
    (this.m4Selected = null,
      document.querySelectorAll(".assembly-slot").forEach((t) => {
        t.onclick = () => {
          const e = t.dataset.part;
          this.m4FittedParts[e] ||
            (a.playKeypadClick(700),
            (this.m4Selected = this.m4Selected === e ? null : e),
            this.renderMission4());
        };
      }),
      document.querySelectorAll(".m4-pos").forEach((t) => {
        const e = () => {
          const i = this.m4Selected;
          if (!i) {
            this.showToast("먼저 오른쪽에서 부품을 고르세요.");
            return;
          }
          const o = t.dataset.pos;
          pos[i] === o
            ? (a.playItemPickup(),
              (this.m4FittedParts[i] = !0),
              (this.m4Selected = null),
              msg && (msg.textContent = `✅ ${T[i].name} 결합! ${why[o]}`),
              this.saveProgress())
            : (a.playError(),
              this.recordWrong("m4"),
              msg && (msg.textContent = `❌ 그 자리가 아니에요. ${why[o]}`));
          this.renderMission4();
        };
        ((t.onclick = e),
          (t.onkeydown = (i) => {
            (i.key === "Enter" || i.key === " ") && (i.preventDefault(), e());
          }));
      }));
    const t = document.getElementById("btn-complete-prototype");
    t &&
      (t.onclick = () => {
        if (Object.values(this.m4FittedParts).filter(Boolean).length < 3) return;
        (a.playStamp(),
          (this.pickedItems.smart_umbrella_prototype = !0),
          (this.story.prototypeAssembled = !0),
          (this.story.stage = "STAGE_5_FILING"),
          this.updateProgressHUD(),
          this.saveProgress(),
          this.closeModal("modal-mission4"),
          a.playVictory(),
          this.showDialog(
            [
              {
                speaker: "예비 발명가 민지",
                avatar: "🛠️",
                text: "와! 살대 프레임에 탄성 가스켓, 규조토 캡, 자석 컵을 결합해서 [친환경 빗물받이 우산 시제품]이 완성됐어!",
              },
              {
                speaker: "예비 발명가 민지",
                avatar: "🧑‍🔬",
                text: "이제 오른쪽 특허 전자출원 단말기에서 출원서를 써서 제출하자! 실제로는 특허청의 '특허로' 누리집에서 전자출원을 해.",
              },
            ],
            () => {
              (this.addJournalClue(
                "🛠️ 친환경 우산 시제품 완성",
                "살대 프레임에 가스켓(우산대), 규조토 캡(손잡이), 자석 컵(꼭지 끝)을 결합했습니다. 이제 특허 출원서를 작성할 수 있습니다.",
              ),
                this.updateQuestDisplayBasedOnStory(
                  "STAGE 5",
                  "특허 출원서 작성과 전자출원",
                  "4구역 오른쪽 특허 전자출원 단말기에서 출원서 4가지 항목을 작성하고 전자서명 후 제출하세요.",
                ),
                this.renderHotspots());
            },
          ));
      });
  }
  initMission5() {
    const t = document.getElementById("spec-title"),
      e = document.getElementById("spec-field"),
      i = document.getElementById("spec-effect"),
      o = document.getElementById("spec-claim"),
      s = document.getElementById("btn-sign-doc"),
      n = document.getElementById("sig-status-text"),
      r = document.getElementById("btn-submit-patent");
    (s &&
      (s.onclick = () => {
        (a.playStamp(),
          (this.m5IsSigned = !0),
          (n.textContent = "✅ 서명 완료"),
          n.classList.add("signed"));
      }),
      r &&
        (r.onclick = () => {
          const fb = {
              "spec-title": {
                w1: "명칭에는 '최고', '가장' 같은 꾸밈말 대신 발명의 구조가 드러나야 해요.",
                w2: "우리 발명은 비닐을 쓰지 않아요. 우리가 만든 물건의 이름을 고르세요.",
              },
              "spec-field": {
                w1: "우리 발명은 비닐을 만드는 기술이 아니에요.",
                w2: "빗물을 깨끗하게 만드는 기술이 아니라 우산이라는 생활용품이에요.",
              },
              "spec-effect": {
                w1: "보기에 아름다운 것은 디자인권과 관련 있어요. 기술적 효과를 고르세요.",
                w2: "브랜드를 구별하는 것은 상표권의 역할이에요.",
              },
              "spec-claim": {
                w1: "청구 범위가 너무 넓으면 신규성이 없어 등록될 수 없어요. 우리 발명의 핵심 구조를 적어야 해요.",
                w2: "손잡이 모양은 디자인권의 대상이에요. 기술적 구조를 고르세요.",
              },
            },
            sel = [t, e, i, o];
          (sel.forEach((c) => c.classList.remove("wrong", "right")),
            document.getElementById("m5-status-msg"));
          const empty = sel.filter((c) => !c.value);
          if (empty.length) {
            (a.playError(),
              this.showToast(`아직 고르지 않은 항목이 ${empty.length}개 있어요.`));
            return;
          }
          const bad = sel.filter((c) => c.value !== "ok");
          if (
            (sel.forEach((c) => c.classList.add(c.value === "ok" ? "right" : "wrong")),
            bad.length)
          ) {
            (a.playError(), this.recordWrong("m5"));
            const c = document.getElementById("m5-status-msg");
            c && (c.textContent = "❌ " + fb[bad[0].id][bad[0].value]);
            return;
          }
          if (!this.m5IsSigned) {
            (a.playError(),
              this.showToast("발명자 전자서명을 해야 제출할 수 있어요."));
            return;
          }
          ((this.story.patentApproved = !0),
            this.saveProgress(),
            (this.pickedItems.patent_certificate = !0),
            a.playStamp(),
            a.playVictory(),
            this.updateProgressHUD(),
            this.closeModal("modal-mission5"),
            this.showDialog(
              [
                {
                  speaker: "특허청 전자출원 시스템",
                  avatar: "📜",
                  text: `🎉 특허 출원이 접수되었습니다.
출원번호: ${this.story.patentAppNumber}
(출원은 '신청'이에요. 심사를 통과해 등록되어야 특허권이 생겨요.)`,
                },
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text: "출원서의 필수 항목이 몇 개였는지 기억해 둬! 도어락 암호의 마지막 자리야. 이제 1구역 실습실로 돌아가서 도어락을 열자!",
                },
              ],
              () => {
                (this.addJournalClue(
                  `📜 특허 출원 완료 (출원번호 ${this.story.patentAppNumber})`,
                  "출원서 필수 항목(발명의 명칭, 기술분야, 발명의 효과, 청구항)을 작성하고 전자서명으로 제출했습니다.",
                ),
                  this.checkEscapeReady(),
                  this.updateQuestDisplayBasedOnStory(),
                  this.renderHotspots());
              },
            ));
        }));
  }
  addClue(t, e) {
    this.addJournalClue(t, e);
  }
  triggerVictory() {
    (this.stopTimer(), a.playVictory(), this.prepareReportForm());
    const t = Math.floor(
        (Date.now() - (this.gameStartTime || Date.now())) / 1e3,
      ),
      e = Math.floor(t / 60),
      i = t % 60,
      o = document.getElementById("stat-escape-time");
    (o &&
      (o.textContent = `${String(e).padStart(2, "0")}:${String(i).padStart(2, "0")}`),
      this.openModal("modal-victory"));
  }
  openModal(t) {
    const e = document.getElementById(t);
    (t === "modal-briefing" &&
      e &&
      e.classList.toggle("started", !!this.gameStarted),
      e && ((e.style.display = "flex"), e.classList.add("active")));
  }
  closeModal(t) {
    const e = document.getElementById(t);
    e && (e.classList.remove("active"), (e.style.display = "none"));
  }
  initIpBoardsZoom() {
    const t = {
      patent: {
        badge: "지식재산권 [특허권 (Patent)] 핵심 가이드",
        title: "📜 특허권 (Patent) - 고도한 기술적 대발명",
        desc: `
          <strong>[보호 대상 및 법적 정의]</strong><br/>
          • 자연법칙을 이용한 기술적 사상의 창작으로서 <strong>고도(高度)한 것</strong>을 보호합니다.<br/>
          • 실용신안보다 기술적 난이도와 창의성이 훨씬 높은 대발명(Major Invention)에 부여됩니다.<br/><br/>
          <strong>[존속 기간 및 등록 요건]</strong><br/>
          • 존속기간: <strong>출원일로부터 20년</strong> (독점적 배타적 실시권)<br/>
          • 3대 등록 요건: <strong>신규성, 진보성, 산업상 이용가능성</strong>을 모두 엄격하게 심사받습니다.<br/><br/>
          <strong>[우리 발명 적용 사례]</strong><br/>
          • 우산 천 표면에 완벽하게 밀착하여 상하로 슬라이딩하면서 빗물을 95% 이상 압착 분리해내는 <strong>탄성 슬라이딩 가스켓 링 메커니즘</strong>
        `,
        hint: "기존에 없던 고도한 기술 원리나 메커니즘 기술은 모두 [특허권]의 심사 대상입니다.",
      },
      utility: {
        badge: "지식재산권 [실용신안권 (Utility)] 핵심 가이드",
        title: "🔧 실용신안권 (Utility Model) - 형상·구조의 실용적 소발명",
        desc: `
          <strong>[보호 대상 및 법적 정의]</strong><br/>
          • 자연법칙을 이용한 기술적 사상의 창작 중 <strong>물품의 형상, 구조 또는 조합</strong>에 관한 실용적인 고안을 보호합니다.<br/>
          • 고도성을 요하지 않는 실용적 편의 개량(소발명, Minor Invention)에 적합합니다.<br/><br/>
          <strong>[존속 기간 및 등록 요건]</strong><br/>
          • 존속기간: <strong>출원일로부터 10년</strong><br/>
          • 대상 제한: 반드시 '형태가 있는 물품'이어야 하며, 제조 방법이나 물질 자체는 출원할 수 없습니다.<br/><br/>
          <strong>[우리 발명 적용 사례]</strong><br/>
          • 우산 꼭지 끝에 네오디뮴 자석을 결합하여 손쉽게 원터치로 떼어내 빗물을 비우고 다시 붙이는 <strong>자석 탈착식 컵 결합 구조</strong>
        `,
        hint: "물품의 모양, 형태, 결합 방식을 실용적으로 편리하게 바꾼 구조는 [실용신안권]의 대상입니다.",
      },
      design: {
        badge: "지식재산권 [디자인권 (Design)] 핵심 가이드",
        title: "🎨 디자인권 (Design) - 독창적인 심미적 외관 형상",
        desc: `
          <strong>[보호 대상 및 법적 정의]</strong><br/>
          • 물품의 <strong>형상, 모양, 색채</strong> 또는 이들의 결합으로 시각을 통하여 <strong>미감(美感)</strong>을 느끼게 하는 것을 보호합니다.<br/>
          • 기능이나 기술적 원리가 아닌, 오직 겉으로 드러나는 '외관과 심미성'이 보호 대상입니다.<br/><br/>
          <strong>[존속 기간 및 등록 요건]</strong><br/>
          • 존속기간: <strong>설정등록 후 출원일부터 20년</strong><br/>
          • 심사 기준: 형태의 심미성, 창작성, 신규성 (도면 6면도 제출 필수)<br/><br/>
          <strong>[우리 발명 적용 사례]</strong><br/>
          • 빗방울의 유려한 곡선미를 시각적으로 형상화하여 소비자에게 세련된 감성 디자인을 선사하는 <strong>규조토 흡수 캡의 독창적인 외관 디자인</strong>
        `,
        hint: "물품의 기능이 아니라 눈으로 보았을 때의 아름다움(형상, 곡선, 색채, 패턴)은 [디자인권]입니다.",
      },
      trademark: {
        badge: "지식재산권 [상표권 (Trademark)] 핵심 가이드",
        title: "🏷️ 상표권 (Trademark) - 브랜드 식별 표장",
        desc: `
          <strong>[보호 대상 및 법적 정의]</strong><br/>
          • 상품을 생산·가공 또는 판매하는 자가 자기의 상품을 <strong>타인의 상품과 식별시키기 위하여 사용하는 기호, 문자, 도형, 소리, 냄새 등의 표장</strong>을 보호합니다.<br/>
          • 기업의 신용과 브랜드 가치, 소비자의 신뢰를 지켜줍니다.<br/><br/>
          <strong>[존속 기간 및 등록 요건]</strong><br/>
          • 존속기간: <strong>설정등록일로부터 10년</strong><br/>
          • ⭐ <strong>영구 독점 가능:</strong> 10년마다 갱신등록 신청을 통해 대를 이어 영구적으로 독점 사용할 수 있는 유일한 권리입니다.<br/><br/>
          <strong>[우리 발명 적용 사례]</strong><br/>
          • 타사 제품과의 식별을 위해 우산 원단과 손잡이에 인쇄하는 친환경 우산 브랜드 로고 및 심볼 표장 <strong>"AquaShield"</strong>
        `,
        hint: "소비자가 회사를 구별하고 믿고 살 수 있게 하는 로고, 브랜드 이름, 마크는 [상표권]입니다.",
      },
      copyright: {
        badge: "지식재산권 [저작권 (Copyright)] 핵심 가이드",
        title: "📖 저작권 (Copyright) - 인간의 사상·감정 표현 창작물",
        desc: `
          <strong>[보호 대상 및 법적 정의]</strong><br/>
          • 인간의 <strong>사상 또는 감정을 독창적으로 표현</strong>한 창작물(문학, 음악, 미술, 연극, 컴퓨터프로그램 등)을 보호합니다.<br/>
          • 아이디어 그 자체가 아니라, 겉으로 '표현된 결과물'을 보호합니다.<br/><br/>
          <strong>[존속 기간 및 등록 요건 (무방식주의)]</strong><br/>
          • 존속기간: <strong>저작자 사후 70년</strong><br/>
          • ⭐ <strong>무방식주의:</strong> 특허청에 출원이나 등록 절차를 거치지 않아도, <strong>창작하는 즉시 저작권이 자동으로 발생</strong>합니다.<br/><br/>
          <strong>[우리 발명 적용 사례]</strong><br/>
          • 민지와 연구팀이 직접 그리고 집필한 친환경 우산 <strong>홍보 웹툰 캐릭터 스토리 및 발명 원리 해설 문학 창작물</strong>
        `,
        hint: "출원 등록 없이 창작 즉시 생기며, 사후 70년간 보호되는 문학, 미술, 만화, 글 등은 [저작권]입니다.",
      },
    };
    document.querySelectorAll(".ip-board-card[data-ip-card]").forEach((i) => {
      i.onclick = (o) => {
        o && o.stopPropagation();
        const s = i.dataset.ipCard,
          n = t[s];
        n &&
          this.showProblemZoomModal({
            badge: n.badge,
            title: n.title,
            desc: n.desc,
            hint: n.hint,
          });
      };
    });
    const e = document.getElementById("btn-zoom-all-ip");
    e &&
      (e.onclick = (i) => {
        (i && i.stopPropagation(),
          this.showProblemZoomModal({
            badge: "특허청 지식재산권 5대 권리 종합 비교 가이드",
            title: "📜 지식재산권 5대 권리 한눈에 비교하기",
            desc: `
            <strong>[지식재산권 5대 권리 핵심 비교표]</strong><br/><br/>
            • <strong>📜 특허권:</strong> 고도한 기술적 창작 (대발명) | 존속기간 <strong>출원일 20년</strong><br/>
            • <strong>🔧 실용신안권:</strong> 물품 형상·구조의 실용적 개량 (소발명) | 존속기간 <strong>출원일 10년</strong><br/>
            • <strong>🎨 디자인권:</strong> 물품의 독창적 심미적 외관 형상·색채 | 존속기간 <strong>출원일부터 20년</strong><br/>
            • <strong>🏷️ 상표권:</strong> 자타 상품 식별 브랜드 표장 | 존속기간 <strong>10년 (영구 갱신 가능)</strong><br/>
            • <strong>📖 저작권:</strong> 사상·감정 표현 창작물 | <strong>창작 즉시 자동 발생 (사후 70년)</strong>
          `,
            hint: "각 권리의 보호 대상(고도기술, 형상구조, 외관, 브랜드, 창작물)과 존속기간(20년, 10년, 20년, 10년갱신, 사후70년)을 확실히 기억하면 심사대 미션을 100% 성공할 수 있습니다!",
          }));
      });
  }
  wrongTotal() {
    return Object.values(this.stats.wrong || {}).reduce((t, e) => t + e, 0);
  }
  escapeTimeText() {
    const t =
        this.story.escapeSeconds ??
        Math.floor((Date.now() - (this.gameStartTime || Date.now())) / 1e3),
      e = Math.floor(t / 60),
      i = t % 60;
    return `${String(e).padStart(2, "0")}:${String(i).padStart(2, "0")}`;
  }
  modeText() {
    return this.practiceMode
      ? "시간 초과 후 연습 모드로 완료"
      : this.timeLimit > 0
        ? `제한 시간 ${this.timeLimit / 60}분 안에 탈출`
        : "시간 제한 없이 완료";
  }
  prepareReportForm() {
    const t = (e, i) => {
      const o = document.getElementById(e);
      o && (o.textContent = i);
    };
    (t("stat-escape-time", this.escapeTimeText()),
      t("stat-missions", `${this.countMissions(this.story, this.pickedItems)} / ${MISSION_TOTAL}`),
      t("stat-wrong", `${this.wrongTotal()}회`),
      t("stat-mode", this.practiceMode ? "연습 모드 완료" : "시간 안에 탈출"));
  }
  generateAndDownloadReport() {
    a.playStamp();
    const val = (id) => {
        const e = document.getElementById(id);
        return e ? e.value.trim() : "";
      },
      name = val("student-name"),
      school = val("student-school"),
      learned = val("reflection-learned"),
      feeling = val("reflection-feeling");
    if (!name) {
      (this.showToast("이름을 먼저 써 주세요."),
        document.getElementById("student-name")?.focus());
      return;
    }
    this.saveProgress();
    const W = 1240,
      H = 1754,
      c = document.createElement("canvas");
    ((c.width = W), (c.height = H));
    const g = c.getContext("2d"),
      F = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif',
      font = (w, sz) => (g.font = `${w} ${sz}px ${F}`),
      wrap = (txt, x, y, maxW, lh, maxLines) => {
        const lines = [];
        (txt || "").split("\n").forEach((para) => {
          let line = "";
          for (const ch of para) {
            const test = line + ch;
            g.measureText(test).width > maxW && line
              ? (lines.push(line), (line = ch))
              : (line = test);
          }
          lines.push(line);
        });
        const out = lines.slice(0, maxLines);
        return (
          lines.length > maxLines && (out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + "…"),
          out.forEach((l, i) => g.fillText(l, x, y + i * lh)),
          y + out.length * lh
        );
      };
    ((g.fillStyle = "#ffffff"),
      g.fillRect(0, 0, W, H),
      (g.fillStyle = "#0f172a"),
      g.fillRect(0, 0, W, 190),
      (g.fillStyle = "#fbbf24"),
      font(800, 26),
      g.fillText("기술 교과 · 발명과 지식재산권", 70, 72),
      (g.fillStyle = "#ffffff"),
      font(900, 50),
      g.fillText("지식재산 방탈출 활동 결과 보고서", 70, 140));
    const d = new Date(),
      dateText = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
    let y = 250;
    const info = [
      ["이름", name],
      ["학교 / 학번", school || "-"],
      ["날짜", dateText],
      ["탈출 시간", this.escapeTimeText()],
      ["기록", this.modeText()],
      ["다시 도전한 횟수", `${this.wrongTotal()}회`],
    ];
    (font(700, 24),
      info.forEach(([k, v], i) => {
        const col = i % 2,
          x = 70 + col * 560,
          yy = y + Math.floor(i / 2) * 58;
        ((g.fillStyle = "#64748b"), font(700, 22), g.fillText(k, x, yy));
        ((g.fillStyle = "#0f172a"), font(800, 26));
        const vv = v.length > 18 ? v.slice(0, 17) + "…" : v;
        g.fillText(vv, x + 190, yy);
      }),
      (y += 3 * 58 + 20),
      (g.fillStyle = "#e2e8f0"),
      g.fillRect(70, y, W - 140, 2),
      (y += 56),
      (g.fillStyle = "#0f172a"),
      font(900, 32),
      g.fillText("미션 결과", 70, y),
      (y += 24));
    const w = this.stats.wrong || {},
      rows = [
        ["1구역", "발명과 발견 구분 · SCAMPER 기법", this.story.m1Solved || this.story.whiteboardSolved, w.m1],
        ["2구역", "지식재산권 5가지 판별", this.story.m2Solved, w.m2],
        ["3구역", "KIPRIS 선행기술조사", this.story.m3Solved, w.m3],
        ["3구역", "신소재 보관함 (SCAMPER 적용)", this.pickedItems.diatomite_cap && this.pickedItems.magnetic_cup, w.drawers],
        ["4구역", "시제품 조립", this.story.prototypeAssembled, w.m4],
        ["4구역", "특허 출원서 작성", this.story.patentApproved, w.m5],
        ["1구역", "도어락 암호 해제", this.story.doorUnlocked, w.doorlock],
      ];
    ((g.fillStyle = "#f1f5f9"),
      g.fillRect(70, y, W - 140, 54),
      (g.fillStyle = "#475569"),
      font(800, 22),
      g.fillText("구역", 92, y + 36),
      g.fillText("미션", 230, y + 36),
      g.fillText("결과", 860, y + 36),
      g.fillText("다시 도전", 1000, y + 36),
      (y += 54),
      rows.forEach(([z, m, ok, n], i) => {
        (i % 2 && ((g.fillStyle = "#f8fafc"), g.fillRect(70, y, W - 140, 56)),
          (g.fillStyle = "#334155"),
          font(700, 23),
          g.fillText(z, 92, y + 37),
          (g.fillStyle = "#0f172a"),
          font(700, 24),
          g.fillText(m, 230, y + 37),
          (g.fillStyle = ok ? "#059669" : "#dc2626"),
          font(800, 24),
          g.fillText(ok ? "해결" : "미해결", 860, y + 37),
          (g.fillStyle = "#334155"),
          font(700, 24),
          g.fillText(`${n || 0}회`, 1000, y + 37),
          (y += 56));
      }),
      (y += 50),
      (g.fillStyle = "#0f172a"),
      font(900, 32),
      g.fillText("핵심 개념 정리", 70, y),
      (y += 46),
      (g.fillStyle = "#334155"),
      font(500, 23));
    [
      "· 발견은 자연에 이미 있던 것을 찾아낸 것, 발명은 자연법칙을 이용해 새로운 것을 만든 것",
      "· SCAMPER: 대체, 결합, 응용, 변형, 다른 용도, 제거, 반대로 하기 (7가지)",
      "· 지식재산권: 특허권, 실용신안권, 디자인권, 상표권, 저작권",
      "· 특허 요건: 신규성, 진보성, 산업상 이용 가능성 (3가지)",
      "· 출원서 항목: 발명의 명칭, 기술분야, 발명의 효과, 청구항",
    ].forEach((t) => {
      y = wrap(t, 70, y, W - 140, 34, 2) + 6;
    });
    const box = (title, txt) => {
      ((y += 34),
        (g.fillStyle = "#0f172a"),
        font(900, 30),
        g.fillText(title, 70, y),
        (y += 18));
      const top = y;
      ((g.strokeStyle = "#cbd5e1"),
        (g.lineWidth = 2),
        g.strokeRect(70, top, W - 140, 160),
        (g.fillStyle = txt ? "#0f172a" : "#94a3b8"),
        font(500, 24),
        wrap(txt || "(작성하지 않음)", 94, top + 42, W - 188, 34, 4),
        (y = top + 160));
    };
    (box("새롭게 배운 점", learned),
      box("느낀 점과 다짐", feeling),
      (g.fillStyle = "#94a3b8"),
      font(600, 20),
      g.fillText("기정T의 기술가정 놀이터 · 지식재산 방탈출 게임", 70, H - 40));
    const fn = `IP-escape-report-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}.png`;
    c.toBlob((b) => {
      if (!b) {
        this.showToast("이미지를 만들지 못했어요. 다시 눌러 주세요.");
        return;
      }
      const u = URL.createObjectURL(b),
        l = document.createElement("a");
      ((l.href = u),
        (l.download = fn),
        document.body.appendChild(l),
        l.click(),
        l.remove(),
        setTimeout(() => URL.revokeObjectURL(u), 4e3),
        this.showToast("🖼️ 결과 보고서 이미지를 저장했어요."));
    }, "image/png");
  }
  initAdminConsole() {
    ((this.isAdminTimerPaused = !1),
      window.addEventListener("keydown", (d) => {
        ((d.ctrlKey && d.shiftKey && (d.key === "A" || d.key === "a")) ||
          (d.altKey && (d.key === "a" || d.key === "A"))) &&
          (d.preventDefault(), this.requestAdminAccess());
      }));
    const t = document.getElementById("btn-admin-mode");
    t &&
      (t.onclick = (d) => {
        (d && (d.preventDefault(), d.stopPropagation()),
          this.requestAdminAccess());
      });
    const e = document.getElementById("btn-admin-login-submit"),
      i = document.getElementById("admin-password-input");
    (e &&
      (e.onclick = (d) => {
        (d && d.stopPropagation(), this.submitAdminPassword());
      }),
      i &&
        (i.onkeydown = (d) => {
          d.key === "Enter"
            ? (d.preventDefault(), this.submitAdminPassword())
            : d.key === "Escape" && this.closeModal("modal-admin-login");
        }),
      document.querySelectorAll(".admin-btn.btn-warp").forEach((d) => {
        d.onclick = (p) => {
          p && p.stopPropagation();
          const g = parseInt(d.dataset.warp, 10);
          (a.playKeypadClick(700),
            this.goToRoom(g),
            this.closeModal("modal-admin-console"),
            this.showToast(
              `🚀 [관리자] ${M[g] ? M[g].code + " " + M[g].name : ""}(으)로 이동했습니다.`,
            ));
        };
      }));
    const am4 = document.getElementById("admin-solve-m4"),
      am5 = document.getElementById("admin-solve-m5"),
      ahs = document.getElementById("admin-toggle-hotspots");
    (am4 && (am4.onclick = () => this.adminSolveM4()),
      am5 && (am5.onclick = () => this.adminSolveM5()),
      ahs &&
        (ahs.onclick = () => {
          const on = document.body.classList.toggle("debug-hotspots");
          (this.closeModal("modal-admin-console"),
            this.showToast(
              on
                ? "🎯 클릭 영역을 표시합니다. 영역 위치는 game-config.js에서 고칠 수 있어요."
                : "클릭 영역 표시를 껐습니다.",
            ));
        }));
    const o = document.getElementById("admin-solve-m1");
    o && (o.onclick = () => this.adminSolveM1());
    const s = document.getElementById("admin-solve-m2");
    s && (s.onclick = () => this.adminSolveM2());
    const n = document.getElementById("admin-solve-m3");
    n && (n.onclick = () => this.adminSolveM3());
    const r = document.getElementById("admin-solve-drawers");
    r && (r.onclick = () => this.adminSolveDrawers());
    const l = document.getElementById("admin-solve-doorlock");
    l && (l.onclick = () => this.adminSolveDoorlock());
    const h = document.getElementById("admin-solve-all");
    h && (h.onclick = () => this.adminSolveAll());
    const u = document.getElementById("admin-give-all-parts");
    u && (u.onclick = () => this.adminGiveAllParts());
    const v = document.getElementById("admin-toggle-timer");
    v && (v.onclick = () => this.adminToggleTimer());
    const x = document.getElementById("admin-add-time");
    x &&
      (x.onclick = () => {
        ((this.timeRemaining += 600),
          a.playKeypadClick(600),
          this.showToast("⏳ [관리자] 타이머에 10분이 추가되었습니다."));
      });
    const E = document.getElementById("admin-warning-time");
    E &&
      (E.onclick = () => {
        ((this.timeRemaining = 179),
          a.playError(),
          this.showToast(
            "⚠️ [관리자] 타이머가 2분 59초(경고 상태)로 변경되었습니다.",
          ),
          this.saveProgress());
      });
    const k = document.getElementById("admin-reset-progress");
    k &&
      (k.onclick = () => {
        confirm(
          "⚠️ [교사용 관리자] 저장된 모든 학생 플레이 데이터를 초기화하고 처음 상태로 새로고침하시겠습니까?",
        ) && (this.clearSaveProgress(), window.location.reload());
      });
  }
  requestAdminAccess() {
    a.playLightbulb();
    const t = document.getElementById("modal-admin-console");
    if (t && t.classList.contains("active")) {
      this.closeModal("modal-admin-console");
      return;
    }
    const e = document.getElementById("admin-password-input"),
      i = document.getElementById("admin-login-error");
    (i && (i.style.display = "none"),
      e && (e.value = ""),
      this.openModal("modal-admin-login"),
      setTimeout(() => {
        e && e.focus();
      }, 150));
  }
  submitAdminPassword() {
    const t = document.getElementById("admin-password-input"),
      e = document.getElementById("admin-login-error"),
      i = document.querySelector(".admin-login-input-row");
    (t ? t.value.trim() : "") === "tech30"
      ? (a.playSuccess(),
        e && (e.style.display = "none"),
        t && (t.value = ""),
        this.closeModal("modal-admin-login"),
        this.openModal("modal-admin-console"),
        this.showToast("✅ [인증 성공] 교사용 관리자 콘솔이 활성화되었습니다."))
      : (a.playError(),
        e &&
          ((e.style.display = "block"),
          (e.textContent = "❌ 관리자 암호가 일치하지 않습니다.")),
        i &&
          (i.classList.add("input-shake"),
          setTimeout(() => i.classList.remove("input-shake"), 400)),
        t && t.select());
  }
  adminSolveM1() {
    (a.playSuccess(),
      (this.story.whiteboardSolved = !0),
      (this.story.m1Solved = !0),
      (this.pickedItems.umbrella_frame = !0),
      (this.inventory[0] = T.umbrella_frame),
      (this.m1Classification = {
        gravity_law: "discovery",
        oxygen: "discovery",
        x_ray: "discovery",
        penicillin: "discovery",
        dinosaur_fossil: "discovery",
        pencil_eraser: "invention",
        velcro: "invention",
        bladeless_fan_item: "invention",
        corrugated_straw_item: "invention",
        post_it_item: "invention",
      }),
      (this.m1Techniques = {
        c_combine: "combine",
        c_eliminate: "eliminate",
        c_substitute: "substitute",
        c_adapt: "adapt",
        c_reverse: "reverse",
        c_modify: "modify",
        c_put: "put",
      }),
      this.renderInventory(),
      this.updateTargetPartsWidget(),
      this.updateProgressHUD(),
      this.renderHotspots(),
      this.showToast(
        "✅ [관리자] 미션 1 (발명/발견 & SCAMPER) 완료 및 3D 프레임 지급!",
      ));
  }
  adminSolveM2() {
    (a.playSuccess(),
      (this.story.ipBoardsViewed = !0),
      (this.story.curriculumViewed = !0),
      (this.story.m2Solved = !0),
      (this.pickedItems.master_key = !0),
      (this.inventory[1] = T.master_key),
      (this.m2Judgments = {
        case1: "patent",
        case2: "utility",
        case3: "design",
        case4: "trademark",
        case5: "copyright",
      }),
      this.renderInventory(),
      this.updateTargetPartsWidget(),
      this.updateProgressHUD(),
      this.renderHotspots(),
      this.showToast(
        "✅ [관리자] 미션 2 (지식재산권 5대 권리) 완료 및 마스터키 지급!",
      ));
  }
  adminSolveM3() {
    (a.playSuccess(),
      (this.story.notebookRead = !0),
      (this.story.m3Solved = !0),
      (this.pickedItems.elastic_gasket = !0),
      (this.inventory[2] = T.elastic_gasket),
      this.renderInventory(),
      this.updateTargetPartsWidget(),
      this.updateProgressHUD(),
      this.renderHotspots(),
      this.showToast(
        "✅ [관리자] 미션 3 (KIPRIS 조사식 & 3대 요건) 완료 및 가스켓 획득!",
      ));
  }
  adminSolveDrawers() {
    (a.playSuccess(),
      (this.pickedItems.diatomite_cap = !0),
      (this.pickedItems.magnetic_cup = !0),
      (this.inventory[3] = T.diatomite_cap),
      (this.inventory[4] = T.magnetic_cup),
      this.updateMaterialsLockerUI(),
      this.renderInventory(),
      this.updateTargetPartsWidget(),
      this.updateProgressHUD(),
      this.renderHotspots(),
      this.showToast(
        "✅ [관리자] 신소재 서랍 3 & 4번 잠금 해제 및 부품 2개 획득!",
      ));
  }
  adminSolveDoorlock() {
    (setTimeout(() => this.saveProgress(), 100),
      a.playVictory(),
      this.closeModal("modal-admin-console"),
      this.closeModal("modal-doorlock-escape"),
      (this.story.doorUnlocked = !0),
      this.updateProgressHUD(),
      this.triggerVictory(),
      this.showToast(
        "🎉 [관리자] 도어락 암호(7534) 인증 완료! 최종 탈출 화면으로 이동했습니다.",
      ));
  }
  adminSolveM4() {
    (a.playSuccess(),
      ["elastic_gasket", "diatomite_cap", "magnetic_cup"].forEach(
        (t) => (this.m4FittedParts[t] = !0),
      ),
      (this.pickedItems.smart_umbrella_prototype = !0),
      (this.story.prototypeAssembled = !0),
      this.renderMission4(),
      this.updateProgressHUD(),
      this.renderHotspots(),
      this.saveProgress(),
      this.showToast("✅ [관리자] 미션 4 시제품 조립 완료"));
  }
  adminSolveM5() {
    (a.playSuccess(),
      (this.story.patentApproved = !0),
      (this.m5IsSigned = !0),
      this.updateProgressHUD(),
      this.renderHotspots(),
      this.saveProgress(),
      this.showToast("✅ [관리자] 미션 5 특허 출원 완료"));
  }
  adminSolveAll() {
    (setTimeout(() => this.saveProgress(), 100),
      a.playVictory(),
      this.adminSolveM1(),
      (this.story.blueprintFound = !0),
      this.adminSolveM2(),
      this.adminSolveM3(),
      this.adminSolveDrawers(),
      this.adminGiveAllParts(),
      this.adminSolveM4(),
      this.adminSolveM5(),
      this.updateProgressHUD(),
      this.showToast(
        "🔥 [관리자] 모든 미션 & 부품 100% 완료 완료! 이제 도어락을 열거나 탈출할 수 있습니다.",
      ));
  }
  adminGiveAllParts() {
    (a.playItemPickup(),
      (this.pickedItems.umbrella_frame = !0),
      (this.pickedItems.master_key = !0),
      (this.pickedItems.elastic_gasket = !0),
      (this.pickedItems.diatomite_cap = !0),
      (this.pickedItems.magnetic_cup = !0),
      (this.inventory[0] = T.umbrella_frame),
      (this.inventory[1] = T.master_key),
      (this.inventory[2] = T.elastic_gasket),
      (this.inventory[3] = T.diatomite_cap),
      (this.inventory[4] = T.magnetic_cup),
      this.renderInventory(),
      this.updateTargetPartsWidget(),
      this.updateProgressHUD(),
      this.showToast(
        "📦 [관리자] 4대 핵심 부품 및 마스터키 전체 인벤토리 지급 완료!",
      ));
  }
  adminToggleTimer() {
    const t = document.getElementById("admin-timer-label");
    this.isAdminTimerPaused
      ? ((this.isAdminTimerPaused = !1),
        this.startTimer(),
        a.playKeypadClick(600),
        t && (t.textContent = "⏸️ 타이머 일시정지"),
        this.showToast("▶️ [관리자] 타이머가 재개되었습니다."))
      : ((this.isAdminTimerPaused = !0),
        clearInterval(this.timerInterval),
        a.playKeypadClick(600),
        t && (t.textContent = "▶️ 타이머 다시 시작"),
        this.showToast("⏸️ [관리자] 타이머가 일시정지되었습니다."));
  }
  setupEventListeners() {
    (window.addEventListener("beforeunload", () => this.saveProgress()),
      window.addEventListener("pagehide", () => this.saveProgress()),
      this.setupReflectionAutoSave());
    const t = document.getElementById("parts-widget-toggle"),
      e = document.getElementById("btn-toggle-parts-widget"),
      i = document.getElementById("target-parts-widget");
    if (t && i) {
      const c = (b) => {
        (b && (b.preventDefault(), b.stopPropagation()),
          a.playKeypadClick(600));
        const I = i.classList.toggle("collapsed");
        (e &&
          ((e.textContent = I ? "▲" : "▼"),
          (e.title = I ? "클릭하여 펼치기" : "클릭하여 접기")),
          (t.title = I ? "클릭하여 펼치기" : "클릭하여 접기"));
      };
      ((t.onclick = c), e && (e.onclick = c));
    }
    const o = document.getElementById("nav-prev");
    o && (o.onclick = () => this.changeRoom("prev"));
    const s = document.getElementById("nav-next");
    (s && (s.onclick = () => this.changeRoom("next")),
      document.querySelectorAll(".nav-arrow.prev").forEach((c) => {
        c.onclick = () => this.changeRoom("prev");
      }),
      document.querySelectorAll(".nav-arrow.next").forEach((c) => {
        c.onclick = () => this.changeRoom("next");
      }));
    const n = document.getElementById("btn-go-home");
    n && (n.onclick = () => this.goToRoom(1));
    const r = document.getElementById("btn-sound");
    r &&
      (r.onclick = () => {
        const c = a.toggleSound(),
          b = document.getElementById("sound-icon"),
          I = document.getElementById("sound-text");
        (b && (b.textContent = c ? "🔊" : "🔇"),
          I && (I.textContent = c ? "소리 켜짐" : "소리 꺼짐"));
      });
    const l = document.getElementById("btn-curriculum");
    l &&
      (l.onclick = () => {
        (a.playKeypadClick(700), this.openModal("modal-curriculum"));
      });
    const h = document.getElementById("btn-goto-mission2-from-board");
    h &&
      (h.onclick = (c) => {
        (c.preventDefault(),
          c.stopPropagation(),
          a.playKeypadClick(600),
          this.closeModal("modal-ip-boards"),
          this.openModal("modal-mission2"));
      });
    const u = document.getElementById("btn-story-briefing");
    u &&
      (u.onclick = () => {
        (a.playLightbulb(), this.openModal("modal-briefing"));
      });
    const v = document.getElementById("btn-journal");
    v && (v.onclick = () => this.openJournal());
    const x = document.getElementById("btn-close-journal");
    x && (x.onclick = () => this.closeJournal());
    document.querySelectorAll("#briefing-time-options .time-opt").forEach((c) => {
      c.onclick = () => {
        (a.playKeypadClick(700),
          document
            .querySelectorAll("#briefing-time-options .time-opt")
            .forEach((b) => b.classList.toggle("active", b === c)),
          (this.timeLimit = parseInt(c.dataset.minutes, 10) * 60),
          (this.timeRemaining = this.timeLimit),
          this.renderTimer());
      };
    });
    const tu1 = document.getElementById("btn-timeup-practice"),
      tu2 = document.getElementById("btn-timeup-restart");
    (tu1 && (tu1.onclick = () => this.continueAsPractice()),
      tu2 &&
        (tu2.onclick = () => {
          (this.clearSaveProgress(), window.location.reload());
        }));
    const E = document.getElementById("btn-start-game");
    (E &&
      (E.onclick = () => {
        if (this.gameStarted) {
          this.closeModal("modal-briefing");
          return;
        }
        (a.playSuccess(),
          (this.gameStarted = !0),
          (this.gameStartTime = Date.now()),
          (this.timeRemaining = this.timeLimit),
          this.saveProgress(),
          this.closeModal("modal-briefing"));
        const tl = this.timeLimit > 0 ? `남은 시간은 ${this.timeLimit / 60}분!` : "시간은 넉넉해!";
        const c = document.getElementById("minji-cutin-container");
        (c && (c.style.display = "flex"),
          this.showDialog(
            [
              {
                speaker: "예비 발명가 민지",
                avatar: "minji",
                text: "큰일 났어! 바깥 폭우 때문에 로비에 버려진 수천 장의 우산 비닐 쓰레기가 지하 배수구를 꽉 막아버렸대!",
              },
              {
                speaker: "예비 발명가 민지",
                avatar: "minji",
                text: "누전 화재 위험으로 연구실에 1급 비상 락다운이 걸렸어... 문을 열려면 일회용 비닐이 필요 없는 [친환경 스마트 우산]을 직접 발명해서 특허청에 전자출원 승인을 받아야 해!",
              },
              {
                speaker: "예비 발명가 민지",
                avatar: "minji",
                text: `${tl} 우선 실습실 가운데 칠판의 [발명 강의 메모]부터 확인하고, 우산 부품 4개를 모으러 가자!`,
              },
            ],
            () => {
              (c && (c.style.display = "none"),
                this.timerInterval ||
                  (this.startTimer(),
                  this.showToast(
                    this.timeLimit > 0
                      ? `🚨 ${this.timeLimit / 60}분 카운트다운 시작! 칠판을 먼저 눌러 보세요.`
                      : "🚨 탐험 시작! 칠판을 먼저 눌러 보세요.",
                  )),
                this.addJournalClue(
                  "🚨 비상 락다운 발령: 우산 비닐 재난",
                  "폭우로 버려진 우산 비닐이 배수구를 막아 락다운 발령! 친환경 스마트 우산을 제작하고 특허를 출원해야 탈출할 수 있습니다.",
                ),
                this.updateQuestDisplayBasedOnStory(
                  "STAGE 1",
                  "재난 인지 및 칠판 발명 개념 조사",
                  "실습실 중앙 칠판을 클릭하여 발명과 발견의 차이를 정리하고 조합 발명기법 아이디어를 도출하세요.",
                ));
            },
          ));
      }),
      document.querySelectorAll(".btn-close, [data-close]").forEach((c) => {
        c.onclick = () => {
          var I;
          a.playKeypadClick(500);
          const b =
            c.getAttribute("data-close") ||
            ((I = c.closest(".modal-backdrop")) == null ? void 0 : I.id);
          if (b === "modal-briefing" && !this.gameStarted) {
            const st = document.getElementById("btn-start-game");
            st && st.click();
            return;
          }
          b && this.closeModal(b);
        };
      }));
    const k = document.querySelector(".dialog-window");
    k &&
      (k.addEventListener("click", (c) => {
        (c.stopPropagation(), this.advanceDialog());
      }),
      k.addEventListener("mousedown", (c) => {
        c.stopPropagation();
      }));
    const d = document.getElementById("dialog-btn-skip");
    d &&
      (d.onclick = (c) => {
        (c.stopPropagation(), this.skipDialog());
      });
    const p = document.getElementById("btn-download-report");
    p && (p.onclick = () => this.generateAndDownloadReport());
    const g = document.getElementById("btn-restart");
    (g &&
      (g.onclick = () => {
        confirm(
          "게임을 처음부터 새로 시작하시겠습니까? (이전 진행 기록이 초기화됩니다)",
        ) && (this.clearSaveProgress(), window.location.reload());
      }),
      window.addEventListener("keydown", (c) => {
        const tg = c.target && c.target.tagName;
        if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT") return;
        const open = [
          ...document.querySelectorAll(".modal-backdrop.active"),
        ].filter((b) => b.style.display !== "none");
        if (c.key === "Escape") {
          const top = open[open.length - 1];
          (top &&
            !["modal-briefing", "modal-resume-choice", "modal-timeup", "modal-victory"].includes(top.id) &&
            this.closeModal(top.id),
            this.closeJournal());
          return;
        }
        if (open.length > 0) return;
        if (c.key === "ArrowLeft") this.changeRoom("prev");
        if (c.key === "ArrowRight") this.changeRoom("next");
        if (c.key === " " || c.key === "Enter") {
          const b = document.getElementById("dialog-box-container");
          b &&
            b.style.display !== "none" &&
            (c.preventDefault(), this.advanceDialog());
        }
      }));
  }
  checkStage2StudyStatus() {
    this.story.ipBoardsViewed &&
      this.story.curriculumViewed &&
      !this.story.stage2StudyNotified &&
      ((this.story.stage2StudyNotified = !0),
      a.playLightbulb(),
      this.showToast(
        "✅ [2구역 학습 완료] 5대 권리 안내 현판과 핵심 정리를 모두 열람했습니다!",
      ),
      this.addJournalClue(
        "📚 2구역 심사대 필수 학습 완료",
        `• 지식재산권 5대 권리 종합 안내 현판 열람 완료
• 기술 교과서 발명과 지식재산권 핵심 정리 정독 완료`,
      ));
  }
  isAllContentCompleted() {
    const t = !!(
        (this.story.m1Solved || this.story.whiteboardSolved) &&
        this.story.blueprintFound &&
        this.story.ipBoardsViewed &&
        this.story.curriculumViewed &&
        this.story.m2Solved &&
        this.story.m3Solved &&
        this.story.notebookRead &&
        this.story.prototypeAssembled &&
        this.story.patentApproved
      ),
      e = !!(
        this.pickedItems.umbrella_frame &&
        this.pickedItems.master_key &&
        this.pickedItems.elastic_gasket &&
        this.pickedItems.diatomite_cap &&
        this.pickedItems.magnetic_cup
      );
    return t && e;
  }
  getMissingTasks() {
    const t = [];
    return (
      !this.story.m1Solved &&
        !this.story.whiteboardSolved &&
        t.push("1구역 칠판: 발명 vs 발견 & SCAMPER 매칭 (미션 1)"),
      this.story.blueprintFound || t.push("1구역 작업대: 우산 설계 도면 확인"),
      this.pickedItems.umbrella_frame ||
        t.push("1구역 3D 프린터: [3D 우산 살대 프레임] 출력"),
      this.story.ipBoardsViewed ||
        t.push("2구역: [지식재산권 5대 권리 종합 안내 현판] 열람"),
      this.story.curriculumViewed ||
        t.push("2구역: [발명과 지식재산권 기술 교과서 핵심 정리] 정독"),
      this.story.m2Solved ||
        t.push("2구역 심사대: 지식재산권 5대 권리 판별 심사 (미션 2)"),
      this.pickedItems.master_key || t.push("2구역: [보안 마스터 키] 획득"),
      this.story.notebookRead || t.push("3구역 책상: [비밀 발명 노트] 정독"),
      this.story.m3Solved ||
        t.push("3구역 KIPRIS: 선행기술조사 특허 검색 (미션 3)"),
      this.pickedItems.elastic_gasket ||
        t.push("3구역 보안 금고: [탄성 압착 가스켓] 획득"),
      this.pickedItems.diatomite_cap ||
        t.push("3구역 신소재함 3번 서랍: [천연 규조토 캡] 획득"),
      this.pickedItems.magnetic_cup ||
        t.push("3구역 신소재함 4번 서랍: [자석형 물받이 컵] 획득"),
      this.story.prototypeAssembled ||
        t.push("4구역 조립대: 시제품 조립 (미션 4)"),
      this.story.patentApproved ||
        t.push("4구역 단말기: 특허 출원서 제출 (미션 5)"),
      t
    );
  }
  checkEscapeReady() {
    this.isAllContentCompleted() &&
      !this.story.escapeReadyNotified &&
      ((this.story.escapeReadyNotified = !0),
      a.playVictory(),
      this.showDialog(
        [
          {
            speaker: "예비 발명가 민지",
            avatar: "🧑‍🔬",
            text: "🎉 모든 미션을 해결했어! 이제 1구역 실습실 도어락으로 가자. 각 구역에서 배운 숫자 4개가 암호야!",
          },
        ],
        () => {
          this.renderHotspots();
        },
      ));
  }
  openDoorlockEscapeModal() {
    if (!this.isAllContentCompleted()) {
      a.playError();
      const e = this.getMissingTasks();
      this.showDialog([
        {
          speaker: "중앙 관제 AI 넥서스",
          avatar: "🚨",
          text: "🔒 도어락이 잠겨 있습니다. 모든 미션을 마쳐야 키패드가 켜집니다.",
        },
        {
          speaker: "예비 발명가 민지",
          avatar: "🧑‍🔬",
          text:
            `잠깐! 아직 완료하지 않은 과제가 남아있어!

• 미완료 항목 (` +
            e.length +
            `건):
` +
            e.map((i) => "• " + i).join(`
`) +
            `

모든 구역의 미션을 끝내야 도어락이 작동해!`,
        },
      ]);
      return;
    }
    (a.playLightbulb(), (this.doorlockCode = ""), this.updateDoorlockDisplay());
    const t = document.getElementById("modal-doorlock-escape");
    t && this.openModal(t.id);
  }
  updateDoorlockDisplay(t = "normal", e = "ENTER 4-DIGIT CODE") {
    const i = [
        document.getElementById("pin-digit-0"),
        document.getElementById("pin-digit-1"),
        document.getElementById("pin-digit-2"),
        document.getElementById("pin-digit-3"),
      ],
      o = document.getElementById("doorlock-screen-msg"),
      s = document.getElementById("doorlock-screen"),
      n = document.getElementById("doorlock-led");
    (o && (o.textContent = e),
      i.forEach((r, l) => {
        r &&
          ((r.className = "pin-slot"),
          l < this.doorlockCode.length
            ? ((r.textContent = this.doorlockCode[l]),
              r.classList.add("filled"))
            : (r.textContent = "_"),
          t === "success"
            ? r.classList.add("success")
            : t === "error" && r.classList.add("error"));
      }),
      s &&
        t === "error" &&
        (s.classList.add("shake"),
        setTimeout(() => s.classList.remove("shake"), 400)),
      n &&
        (t === "success"
          ? n.classList.add("unlocked")
          : n.classList.remove("unlocked")));
  }
  initDoorlockEscape() {
    this.doorlockCode = "";
    const t = document.querySelectorAll(".doorlock-clue-item"),
      e = [
        {
          badge: "1번째 자리 [천의 자리] 단서 상세 분석",
          title: "💡 1구역 칠판: SCAMPER 발명 기법의 총 개수",
          desc: "1구역 칠판 미션에서 발명품마다 연결했던 <strong>SCAMPER 발명 기법</strong>을 떠올려 보세요. 영어 머리글자 하나가 기법 하나예요.",
          hint: "S·C·A·M·P·E·R 글자 수를 세어 보세요.",
        },
        {
          badge: "2번째 자리 [백의 자리] 단서 상세 분석",
          title: "⚖️ 2구역 심사대: 지식재산권 핵심 권리의 총 개수",
          desc: "2구역 심사대에서 사례마다 판별했던 <strong>지식재산권의 종류</strong>를 떠올려 보세요.",
          hint: "단서 수첩의 '지식재산권 심사 승인' 기록을 다시 읽어 보세요.",
        },
        {
          badge: "3번째 자리 [십의 자리] 단서 상세 분석",
          title: "🔍 3구역 KIPRIS: 특허 등록 필수 요건의 총 개수",
          desc: "3구역 KIPRIS 조사 화면에서 확인했던 <strong>특허를 받기 위한 조건</strong>을 떠올려 보세요.",
          hint: "새로운가? 쉽게 생각할 수 없는가? 산업에 쓸 수 있는가?",
        },
        {
          badge: "4번째 자리 [일의 자리] 단서 상세 분석",
          title: "📜 4구역: 특허 출원서의 필수 항목 수",
          desc: "4구역에서 작성한 <strong>특허 출원서의 항목</strong>을 떠올려 보세요.",
          hint: "명칭부터 청구항까지 몇 칸을 채웠나요?",
        },
      ];
    (t.forEach((n, r) => {
      if (
        (n.classList.add("zoomable-problem"),
        !n.querySelector(".zoom-badge-pill"))
      ) {
        const l = document.createElement("span");
        ((l.className = "zoom-badge-pill"),
          (l.innerHTML = "🔍 클릭하여 단서 상세 확대"),
          n.appendChild(l));
      }
      n.onclick = () => {
        const l = e[r];
        l &&
          this.showProblemZoomModal({
            badge: l.badge,
            title: l.title,
            desc: `<strong>[구역별 학습 암호 단서]</strong><br/>${l.desc}`,
            hint: l.hint,
          });
      };
    }),
      document.querySelectorAll(".doorlock-key[data-key]").forEach((n) => {
        n.onclick = (r) => {
          if ((r && r.stopPropagation(), this.doorlockCode.length >= 4)) {
            a.playKeypadClick(300);
            return;
          }
          const l = n.dataset.key;
          ((this.doorlockCode += l),
            a.playKeypadClick(500 + this.doorlockCode.length * 70),
            this.updateDoorlockDisplay(),
            this.doorlockCode.length === 4 &&
              setTimeout(() => this.submitDoorlockCode(), 200));
        };
      }));
    const o = document.querySelector('.doorlock-key[data-action="clear"]');
    o &&
      (o.onclick = (n) => {
        (n && n.stopPropagation(),
          a.playKeypadClick(400),
          (this.doorlockCode = ""),
          this.updateDoorlockDisplay("normal", "CLEARED - ENTER CODE"));
      });
    const s = document.querySelector('.doorlock-key[data-action="enter"]');
    (s &&
      (s.onclick = (n) => {
        (n && n.stopPropagation(), this.submitDoorlockCode());
      }),
      window.addEventListener("keydown", (n) => {
        const r = document.getElementById("modal-doorlock-escape");
        !r ||
          !r.classList.contains("active") ||
          (n.key >= "0" && n.key <= "9"
            ? this.doorlockCode.length < 4 &&
              ((this.doorlockCode += n.key),
              a.playKeypadClick(500 + this.doorlockCode.length * 70),
              this.updateDoorlockDisplay(),
              this.doorlockCode.length === 4 &&
                setTimeout(() => this.submitDoorlockCode(), 200))
            : n.key === "Backspace"
              ? this.doorlockCode.length > 0 &&
                ((this.doorlockCode = this.doorlockCode.slice(0, -1)),
                a.playKeypadClick(400),
                this.updateDoorlockDisplay())
              : n.key === "Enter" && this.submitDoorlockCode());
      }));
  }
  submitDoorlockCode() {
    if (this.doorlockCode.length !== 4) {
      (a.playError(),
        this.updateDoorlockDisplay("error", "PLEASE ENTER 4 DIGITS"));
      return;
    }
    if (this.doorlockCode === "7534") {
      (a.playVictory(),
        this.updateDoorlockDisplay("success", "ACCESS GRANTED! GATE OPENING"),
        (this.story.doorUnlocked = !0),
        this.stopTimer(),
        (this.escapeSeconds = Math.floor(
          (Date.now() - (this.gameStartTime || Date.now())) / 1e3,
        )),
        (this.story.escapeSeconds = this.escapeSeconds),
        this.updateProgressHUD(),
        this.saveProgress());
      const e = document.getElementById("doorlock-badge");
      (e &&
        ((e.className = "modal-badge success"),
        (e.textContent = "인증 완료 • 문 열림")),
        setTimeout(() => {
          (this.closeModal("modal-doorlock-escape"),
            a.playVictory(),
            this.showDialog(
              [
                {
                  speaker: "중앙 관제 AI 넥서스",
                  avatar: "🔓",
                  text: "🎉 암호 확인! SCAMPER 기법 7가지, 지식재산권 5가지, 특허 요건 3가지, 출원서 항목 4가지. 출입문을 엽니다.",
                },
                {
                  speaker: "예비 발명가 민지",
                  avatar: "🧑‍🔬",
                  text: "우와! 4자리의 모든 발명 비밀번호를 완벽하게 풀었어! 문이 활짝 열렸어, 어서 탈출하자!",
                },
              ],
              () => {
                this.triggerVictory();
              },
            ));
        }, 900));
    } else
      (a.playError(),
        this.recordWrong("doorlock"),
        this.updateDoorlockDisplay("error", "CODE MISMATCH - ACCESS DENIED"),
        this.showToast(
          "❌ 암호가 틀렸어요. 왼쪽 단서 카드를 눌러 구역마다 배운 숫자를 다시 확인하세요.",
        ),
        setTimeout(() => {
          ((this.doorlockCode = ""),
            this.updateDoorlockDisplay("normal", "RE-ENTER 4-DIGIT CODE"));
        }, 1200));
  }
  showToast(t, e = !1) {
    const i = document.getElementById("toast-container"),
      o = document.createElement("div");
    ((o.className = "toast"),
      e && (o.style.borderColor = "#ef4444"),
      (o.textContent = t),
      i.appendChild(o),
      setTimeout(() => {
        o.remove();
      }, 3500));
  }
}
window.addEventListener("DOMContentLoaded", () => {
  const A = new N();
  (A.init(), (window.__gameInstance = A));
});
