import React, { useEffect, useState } from 'react';
import { Brain, CheckCircle2, XCircle, Loader2, Sparkles } from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { extractPageRangeText } from '../lib/pdfService';
import type { QuizQuestion } from '../types';

export const CheckpointQuiz: React.FC = () => {
  const { pdfDoc, settings, checkpoint, passCheckpointQuiz, failCheckpointQuiz } = useReadGateStore();

  const [loading, setLoading] = useState(true);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [fallbackReason, setFallbackReason] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  // Active Reading fallback state
  const [summary, setSummary] = useState('');
  const [candidateSentences, setCandidateSentences] = useState<string[]>([]);
  const [highlightedSentence, setHighlightedSentence] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!checkpoint?.active) return;

    if (settings.readingMode === 'physical' || !pdfDoc) {
      setLoading(false);
      setFallbackMode(true);
      setFallbackReason('Physical Book Mode: summarize these 10 pages & note one key sentence.');
      setCandidateSentences([]);
      setSubmitted(false);
      setSummary('');
      setHighlightedSentence('');
      return;
    }

    const loadQuiz = async () => {
      setLoading(true);
      setSubmitted(false);
      setAnswers({});
      setSummary('');
      setHighlightedSentence('');

      try {
        const text = await extractPageRangeText(
          pdfDoc,
          checkpoint.docStartPage,
          checkpoint.docEndPage
        );

        // Extract candidate sentences for fallback highlighting
        const sentences = text
          .replace(/\[Page \d+\]/g, '')
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 35 && s.length <= 220)
          .slice(0, 6);
        if (!cancelled) setCandidateSentences(sentences);

        const res = await fetch('/api/quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            blockLabel: `Pages ${checkpoint.blockEndPage - 9}-${checkpoint.blockEndPage}`,
          }),
        });

        const data = await res.json();
        if (cancelled) return;

        if (data.fallback || !Array.isArray(data.questions)) {
          setFallbackMode(true);
          setFallbackReason(data.reason || 'Active reading checkpoint enabled.');
        } else {
          setFallbackMode(false);
          setQuestions(data.questions);
        }
      } catch {
        if (!cancelled) {
          setFallbackMode(true);
          setFallbackReason('Could not reach quiz server; using Active Reading checkpoint.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadQuiz();
    return () => {
      cancelled = true;
    };
  }, [checkpoint, pdfDoc, settings.readingMode]);

  if (!checkpoint?.active) return null;

  const blockLabel = `Pages ${checkpoint.blockEndPage - 9}-${checkpoint.blockEndPage}`;
  const summaryWords = summary.trim().split(/\s+/).filter(Boolean).length;
  const canSubmitFallback =
    summaryWords >= 15 && highlightedSentence.trim().length > 0;

  const handleSubmitQuiz = () => {
    let correct = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) correct++;
    });
    setScore(correct);
    setSubmitted(true);
  };

  const handleContinueAfterQuiz = () => {
    if (score >= 2) {
      passCheckpointQuiz(score, questions.length);
    } else {
      failCheckpointQuiz();
    }
  };

  const handleSubmitFallback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitFallback) return;
    passCheckpointQuiz(2, 3);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 overflow-y-auto">
      <div
        className="w-full max-w-2xl rounded-3xl border p-6 sm:p-7 shadow-2xl my-8 rg-glass relative overflow-hidden"
        style={{
          borderColor: 'var(--rg-border)',
          color: 'var(--rg-text)',
        }}
      >
        <div
          className="absolute top-0 inset-x-0 h-1"
          style={{ background: 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))' }}
        />
        <div className="flex items-center gap-3.5 mb-5">
          <div
            className="p-2.5 rounded-2xl text-white shadow-md"
            style={{ background: 'linear-gradient(135deg, var(--rg-accent), var(--rg-accent-2))' }}
          >
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Checkpoint: {blockLabel}</h2>
            <p className="text-xs font-medium" style={{ color: 'var(--rg-text-muted)' }}>
              {fallbackMode
                ? 'Active Reading Verification'
                : 'Score at least 2/3 to unlock your checkpoint reward'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            <p className="text-sm opacity-75">Generating 3 comprehension questions...</p>
          </div>
        ) : fallbackMode ? (
          <form onSubmit={handleSubmitFallback} className="space-y-5">
            <div className="rounded-lg bg-indigo-500/10 border border-indigo-500/30 px-3.5 py-2 text-xs text-indigo-600 dark:text-indigo-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{fallbackReason}</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold">
                  1. Write a one-line summary of {blockLabel} (min 15 words)
                </label>
                <span
                  className={`text-xs font-medium ${
                    summaryWords >= 15 ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                >
                  {summaryWords} / 15 words
                </span>
              </div>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summarize the key idea or argument from these 10 pages..."
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                style={{
                  backgroundColor: 'var(--rg-bg)',
                  borderColor: 'var(--rg-border)',
                }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                2. Highlight one key sentence from this block
              </label>
              {candidateSentences.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {candidateSentences.map((sent, i) => {
                    const selected = highlightedSentence === sent;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setHighlightedSentence(sent)}
                        className={`w-full text-left rounded-xl border p-3 text-xs sm:text-sm transition cursor-pointer ${
                          selected
                            ? 'border-amber-500 bg-amber-500/15 font-medium'
                            : 'hover:border-indigo-400'
                        }`}
                        style={
                          selected
                            ? undefined
                            : {
                                borderColor: 'var(--rg-border)',
                                backgroundColor: 'var(--rg-surface-muted)',
                              }
                        }
                      >
                        “{sent}”
                      </button>
                    );
                  })}
                </div>
              ) : (
                <input
                  type="text"
                  value={highlightedSentence}
                  onChange={(e) => setHighlightedSentence(e.target.value)}
                  placeholder="Type or paste one key sentence from this block..."
                  className="w-full rounded-xl border px-3.5 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--rg-bg)',
                    borderColor: 'var(--rg-border)',
                  }}
                />
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!canSubmitFallback}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                Verify & Claim Reward
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-5">
            {questions.map((q, qIdx) => {
              const chosen = answers[qIdx];
              const isCorrect = chosen === q.correctIndex;
              return (
                <div
                  key={qIdx}
                  className="rounded-xl border p-4 space-y-2.5"
                  style={{
                    borderColor: 'var(--rg-border)',
                    backgroundColor: 'var(--rg-surface-muted)',
                  }}
                >
                  <p className="text-sm font-semibold">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = chosen === oIdx;
                      const showRight = submitted && oIdx === q.correctIndex;
                      const showWrong = submitted && isSelected && oIdx !== q.correctIndex;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`text-left rounded-lg border px-3 py-2 text-xs sm:text-sm transition cursor-pointer disabled:cursor-default flex items-center justify-between ${
                            showRight
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-medium'
                              : showWrong
                              ? 'border-red-500 bg-red-500/15 text-red-500'
                              : isSelected
                              ? 'border-indigo-500 bg-indigo-500/15 font-medium'
                              : 'hover:border-indigo-400'
                          }`}
                          style={
                            !showRight && !showWrong && !isSelected
                              ? {
                                  borderColor: 'var(--rg-border)',
                                  backgroundColor: 'var(--rg-surface)',
                                }
                              : undefined
                          }
                        >
                          <span>{opt}</span>
                          {showRight && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                          {showWrong && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p
                      className={`text-xs pt-1 ${
                        isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}

            {!submitted ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={Object.keys(answers).length < questions.length}
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  Submit Answers
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="text-sm font-semibold">
                  Score: {score} / {questions.length}{' '}
                  {score >= 2 ? '— Passed!' : '— Failed (need 2/3, must re-read block)'}
                </div>
                <button
                  type="button"
                  onClick={handleContinueAfterQuiz}
                  className={`rounded-xl px-6 py-2.5 text-sm font-semibold text-white cursor-pointer ${
                    score >= 2
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {score >= 2 ? 'Unlock Reward!' : 'Rewind & Re-read Block'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
