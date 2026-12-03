import React, { useEffect, useState } from 'react';
import { X, Plus, Trash2, Save, RotateCcw } from 'lucide-react';
import { CustomContent, OfflineMission, QuizItem } from '../types';

interface QuizEditorModalProps {
  open: boolean;
  onClose: () => void;
}

export const QuizEditorModal: React.FC<QuizEditorModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'quiz' | 'mission'>('quiz');
  const [content, setContent] = useState<CustomContent>({ quizzes: [], offlineMissions: [] });
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // New quiz form
  const [qType, setQType] = useState<'text' | 'choice'>('text');
  const [qCategory, setQCategory] = useState('넌센스 (직접 입력)');
  const [qText, setQText] = useState('');
  const [qAccepted, setQAccepted] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qAns, setQAns] = useState(0);

  // New mission form
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mReward, setMReward] = useState(250);

  useEffect(() => {
    if (!open) return;
    fetch('/api/content')
      .then((r) => r.json())
      .then((data) => setContent(data))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const saveAll = async (next: CustomContent) => {
    setSaving(true);
    try {
      await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      setContent(next);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuiz = () => {
    if (!qText.trim()) return;
    let item: QuizItem;
    if (qType === 'text') {
      const answers = qAccepted
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (answers.length === 0) return;
      item = {
        id: `custom-q-${Date.now()}`,
        category: qCategory.trim() || '넌센스 (직접 입력)',
        inputType: 'text',
        question: qText.trim(),
        acceptedAnswers: answers,
      };
    } else {
      if (qOpts.some((o) => !o.trim())) return;
      item = {
        id: `custom-q-${Date.now()}`,
        category: qCategory.trim() || '우리 반 퀴즈',
        inputType: 'choice',
        question: qText.trim(),
        options: [qOpts[0].trim(), qOpts[1].trim(), qOpts[2].trim(), qOpts[3].trim()],
        answerIndex: qAns,
      };
    }
    const next = { ...content, quizzes: [item, ...content.quizzes] };
    void saveAll(next);
    setQText('');
    setQAccepted('');
    setQOpts(['', '', '', '']);
    setQAns(0);
  };

  const handleDeleteQuiz = (id: string) => {
    const next = { ...content, quizzes: content.quizzes.filter((q) => q.id !== id) };
    void saveAll(next);
  };

  const handleAddMission = () => {
    if (!mTitle.trim() || !mDesc.trim()) return;
    const item: OfflineMission = {
      id: `custom-m-${Date.now()}`,
      title: mTitle.trim(),
      description: mDesc.trim(),
      reward: mReward,
    };
    const next = { ...content, offlineMissions: [item, ...content.offlineMissions] };
    void saveAll(next);
    setMTitle('');
    setMDesc('');
  };

  const handleDeleteMission = (id: string) => {
    const next = { ...content, offlineMissions: content.offlineMissions.filter((m) => m.id !== id) };
    void saveAll(next);
  };

  const handleResetDefaults = async () => {
    const res = await fetch('/api/content/reset', { method: 'POST' });
    const data = await res.json();
    setContent(data);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border-2 border-amber-400/50 rounded-3xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl text-amber-300">📚 퀴즈 & 현장 미션 편집기</h2>
            <p className="text-xs text-slate-300">주관식(넌센스 직접 입력)과 객관식(4지선다) 문제를 모두 추가할 수 있습니다.</p>
          </div>
          <div className="flex items-center gap-2">
            {savedNotice && <span className="text-xs bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full">저장 완료!</span>}
            <button
              onClick={handleResetDefaults}
              className="text-xs bg-slate-700 hover:bg-slate-600 px-3 py-2 rounded-xl flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 기본값 복원
            </button>
            <button onClick={onClose} className="p-2 rounded-xl bg-white/10 hover:bg-white/20">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex gap-2 px-6 pt-4">
          <button
            onClick={() => setTab('quiz')}
            className={`px-5 py-2 rounded-2xl font-display text-lg ${
              tab === 'quiz' ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-300'
            }`}
          >
            ❓ 스피드/넌센스 퀴즈 ({content.quizzes.length})
          </button>
          <button
            onClick={() => setTab('mission')}
            className={`px-5 py-2 rounded-2xl font-display text-lg ${
              tab === 'mission' ? 'bg-pink-500 text-white' : 'bg-white/10 text-slate-300'
            }`}
          >
            🎤 현장 단체 미션 ({content.offlineMissions.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'quiz' ? (
            <>
              <div className="bg-slate-800/70 rounded-2xl p-4 border border-sky-400/30 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="font-display text-sky-300">새 퀴즈 추가</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setQType('text');
                        setQCategory('넌센스 (직접 입력)');
                      }}
                      className={`text-xs px-3 py-1.5 rounded-xl font-bold ${
                        qType === 'text' ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      ⌨️ 주관식 (직접 입력)
                    </button>
                    <button
                      onClick={() => {
                        setQType('choice');
                        setQCategory('보드게임 상식');
                      }}
                      className={`text-xs px-3 py-1.5 rounded-xl font-bold ${
                        qType === 'choice' ? 'bg-sky-400 text-slate-950' : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      🔢 객관식 (4지선다)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input
                    value={qCategory}
                    onChange={(e) => setQCategory(e.target.value)}
                    placeholder="카테고리"
                    className="bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="문제를 입력하세요"
                    className="md:col-span-3 bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm"
                  />
                </div>

                {qType === 'text' ? (
                  <input
                    value={qAccepted}
                    onChange={(e) => setQAccepted(e.target.value)}
                    placeholder="인정할 정답 입력 (쉼표로 여러 개 가능, 예: 로딩중, 로딩중학교)"
                    className="w-full bg-slate-900 border border-amber-400/40 rounded-xl px-3 py-2 text-sm"
                  />
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {qOpts.map((opt, i) => (
                      <div key={i} className="flex items-center gap-1.5 bg-slate-900 border border-white/15 rounded-xl px-2.5 py-1.5">
                        <input
                          type="radio"
                          name="correctOpt"
                          checked={qAns === i}
                          onChange={() => setQAns(i)}
                          className="accent-emerald-400"
                        />
                        <input
                          value={opt}
                          onChange={(e) => {
                            const copy: [string, string, string, string] = [...qOpts];
                            copy[i] = e.target.value;
                            setQOpts(copy);
                          }}
                          placeholder={`보기 ${i + 1}`}
                          className="w-full bg-transparent text-sm focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={handleAddQuiz}
                    disabled={saving}
                    className="btn-toy bg-sky-500 hover:bg-sky-400 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-1.5 text-sm"
                  >
                    <Plus className="w-4 h-4" /> 퀴즈 추가 저장
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {content.quizzes.map((q) => (
                  <div
                    key={q.id}
                    className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-start justify-between gap-3"
                  >
                    <div>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full mr-2 font-bold ${
                          q.inputType === 'text' ? 'bg-amber-400/20 text-amber-300' : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {q.inputType === 'text' ? '⌨️ 주관식' : '🔢 객관식'} · {q.category}
                      </span>
                      <span className="font-bold text-sm">{q.question}</span>
                      {q.inputType === 'text' ? (
                        <div className="mt-1.5 text-xs text-emerald-300">
                          인정 정답: <strong>{(q.acceptedAnswers ?? []).join(', ')}</strong>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2 mt-2 text-xs">
                          {(q.options ?? []).map((opt, idx) => (
                            <span
                              key={idx}
                              className={`px-2.5 py-0.5 rounded-lg ${
                                idx === q.answerIndex
                                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 font-bold'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {idx + 1}. {opt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteQuiz(q.id)}
                      className="p-2 text-rose-400 hover:bg-rose-500/20 rounded-xl shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="bg-slate-800/70 rounded-2xl p-4 border border-pink-400/30 space-y-3">
                <div className="font-display text-pink-300">새 현장 단체 미션 추가</div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input
                    value={mTitle}
                    onChange={(e) => setMTitle(e.target.value)}
                    placeholder="미션 제목"
                    className="md:col-span-3 bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    value={mReward}
                    onChange={(e) => setMReward(Number(e.target.value))}
                    step={50}
                    className="bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm"
                    placeholder="보상 점수"
                  />
                </div>
                <textarea
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  rows={2}
                  placeholder="모둠원 전원이 함께 수행할 현장 미션 설명을 입력하세요."
                  className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm"
                />
                <div className="flex justify-end">
                  <button
                    onClick={handleAddMission}
                    disabled={saving}
                    className="btn-toy bg-pink-500 hover:bg-pink-400 text-white px-4 py-2 rounded-xl flex items-center gap-1.5 text-sm"
                  >
                    <Save className="w-4 h-4" /> 미션 추가 저장
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {content.offlineMissions.map((m) => (
                  <div
                    key={m.id}
                    className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-pink-200">
                        {m.title} <span className="text-amber-300 text-xs ml-1">(+{m.reward}점)</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteMission(m.id)}
                      className="p-2 text-rose-400 hover:bg-rose-500/20 rounded-xl shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
