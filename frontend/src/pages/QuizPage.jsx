import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Award,
  ArrowLeft,
  History,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function QuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'instructor' || user?.role === 'admin';

  // Hub state
  const [quizzes, setQuizzes] = useState([]);
  const [resultsHistory, setResultsHistory] = useState([]);
  const [hubTab, setHubTab] = useState('available');
  const [loading, setLoading] = useState(true);

  // Active Quiz Runner state
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [quizResult, setQuizResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  // Instructor Quiz Builder state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [myCourses, setMyCourses] = useState([]);
  const [quizForm, setQuizForm] = useState({
    courseId: '',
    title: '',
    description: '',
    timeLimitMinutes: 10,
    passingPercentage: 60,
    questions: [
      {
        questionText: '',
        options: ['', '', '', ''],
        correctOptionIndex: 0,
        explanation: '',
      },
    ],
  });

  const loadHub = async () => {
    setLoading(true);
    try {
      const reqs = [api.get('/quizzes/my'), api.get('/quizzes/results/my')];
      if (isStaff) reqs.push(api.get('/courses/my-teaching'));
      const [qRes, rRes, cRes] = await Promise.all(reqs);
      setQuizzes(qRes.data.quizzes || []);
      setResultsHistory(rRes.data.results || []);
      if (cRes) {
        const list = cRes.data.courses || [];
        setMyCourses(list);
        if (list.length > 0 && !quizForm.courseId) {
          setQuizForm((p) => ({ ...p, courseId: list[0]._id }));
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!quizId) {
      setActiveQuiz(null);
      setQuizResult(null);
      clearInterval(timerRef.current);
      loadHub();
      return undefined;
    }

    // Load specific quiz for taking
    setLoading(true);
    setQuizResult(null);
    api
      .get(`/quizzes/${quizId}`)
      .then((res) => {
        const q = res.data.quiz;
        setActiveQuiz(q);
        setAnswers(new Array(q.questions.length).fill(-1));
        setSecondsLeft((q.timeLimitMinutes || 10) * 60);
        startTimeRef.current = Date.now();
      })
      .catch((err) => {
        showToast(extractErrorMessage(err), 'error');
        navigate('/quizzes');
      })
      .finally(() => setLoading(false));

    return () => clearInterval(timerRef.current);
  }, [quizId]);

  // Countdown timer
  useEffect(() => {
    if (!activeQuiz || quizResult) return undefined;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSubmitQuiz(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [activeQuiz?._id, quizResult]);

  const handleSubmitQuiz = async (autoSubmitted = false) => {
    if (submitting || quizResult || !activeQuiz) return;
    setSubmitting(true);
    clearInterval(timerRef.current);
    const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000);

    try {
      const { data } = await api.post(`/quizzes/${activeQuiz._id}/submit`, {
        answers,
        timeTakenSeconds: elapsed,
      });
      setQuizResult(data);
      if (autoSubmitted) {
        showToast('Time expired! Quiz was submitted automatically.', 'info');
      } else {
        showToast(data.message);
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/quizzes/course/${quizForm.courseId}`, {
        title: quizForm.title,
        description: quizForm.description,
        timeLimitMinutes: Number(quizForm.timeLimitMinutes) || 10,
        passingPercentage: Number(quizForm.passingPercentage) || 60,
        questions: quizForm.questions,
      });
      showToast('Quiz created successfully!');
      setBuilderOpen(false);
      setQuizForm({
        courseId: myCourses[0]?._id || '',
        title: '',
        description: '',
        timeLimitMinutes: 10,
        passingPercentage: 60,
        questions: [
          { questionText: '', options: ['', '', '', ''], correctOptionIndex: 0, explanation: '' },
        ],
      });
      loadHub();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuiz = async (id) => {
    if (!window.confirm('Delete this quiz and all student attempts?')) return;
    try {
      await api.delete(`/quizzes/${id}`);
      showToast('Quiz deleted.');
      loadHub();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  // Active Quiz Runner View
  if (quizId) {
    return (
      <AppLayout>
        {loading ? (
          <LoadingSpinner label="Preparing quiz..." />
        ) : activeQuiz ? (
          <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between gap-4">
              <button
                onClick={() => navigate('/quizzes')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Quizzes
              </button>

              {!quizResult && (
                <div
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
                    secondsLeft < 60
                      ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                      : 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {formatTimer(secondsLeft)}
                </div>
              )}
            </div>

            <div className="card p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                {activeQuiz.course?.title}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                {activeQuiz.title}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Passing Score: {activeQuiz.passingPercentage}% • {activeQuiz.questions.length}{' '}
                Questions
              </p>
            </div>

            {quizResult ? (
              <div className="space-y-6">
                <div
                  className={`rounded-3xl p-6 text-white shadow-lg ${
                    quizResult.result.passed
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                      : 'bg-gradient-to-r from-rose-600 to-purple-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-wider opacity-90">
                        {quizResult.result.passed ? 'Quiz Passed!' : 'Keep Practicing'}
                      </p>
                      <h2 className="mt-1 text-3xl font-extrabold">
                        Score: {quizResult.result.score} / {quizResult.result.totalQuestions} (
                        {quizResult.result.percentage}%)
                      </h2>
                      <p className="mt-1 text-sm opacity-90">
                        Required passing percentage: {quizResult.passingPercentage}%
                      </p>
                    </div>
                    <button
                      onClick={() => navigate('/quizzes')}
                      className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-slate-100"
                    >
                      Back to Quiz Hub
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {quizResult.review.map((item, idx) => (
                    <div key={idx} className="card p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                          {idx + 1}. {item.questionText}
                        </h3>
                        {item.isCorrect ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                        ) : (
                          <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                        )}
                      </div>
                      <div className="space-y-2">
                        {item.options.map((opt, optIdx) => {
                          const isCorrect = optIdx === item.correctOptionIndex;
                          const isSelected = optIdx === item.selectedOptionIndex;
                          return (
                            <div
                              key={optIdx}
                              className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                                isCorrect
                                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200'
                                  : isSelected
                                  ? 'border-red-400 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/50 dark:text-red-200'
                                  : 'border-slate-200 dark:border-slate-800'
                              }`}
                            >
                              {opt}
                              {isCorrect && (
                                <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                  (Correct Answer)
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {item.explanation && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl">
                          <strong>Explanation:</strong> {item.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {activeQuiz.questions.map((q, qIdx) => (
                  <div key={qIdx} className="card p-6 space-y-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {qIdx + 1}. {q.questionText}
                    </h3>
                    <div className="space-y-2.5">
                      {q.options.map((opt, oIdx) => {
                        const selected = answers[qIdx] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => {
                              const next = [...answers];
                              next[qIdx] = oIdx;
                              setAnswers(next);
                            }}
                            className={`w-full flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                              selected
                                ? 'border-blue-600 bg-blue-50 text-blue-900 dark:border-purple-500 dark:bg-purple-950/50 dark:text-purple-100'
                                : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                                selected
                                  ? 'border-blue-600 bg-blue-600 text-white'
                                  : 'border-slate-300 text-slate-500'
                              }`}
                            >
                              {String.fromCharCode(65 + oIdx)}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="flex justify-end">
                  <button
                    onClick={() => handleSubmitQuiz(false)}
                    disabled={submitting}
                    className="btn-primary px-8 py-3 text-base"
                  >
                    {submitting ? 'Evaluating...' : 'Submit Quiz'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </AppLayout>
    );
  }

  // Quiz Hub View
  return (
    <AppLayout>
      <div className="space-y-6 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {isStaff ? 'Quiz Builder & Assessments' : 'Quizzes & Practice Tests'}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isStaff
                ? 'Create timed multiple-choice quizzes for your courses.'
                : 'Test your knowledge with timed quizzes and review your score history.'}
            </p>
          </div>
          {isStaff && (
            <button onClick={() => setBuilderOpen(true)} className="btn-primary">
              <Plus className="h-4.5 w-4.5" /> Create Quiz
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setHubTab('available')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              hubTab === 'available'
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Available Quizzes ({quizzes.length})
          </button>
          <button
            onClick={() => setHubTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              hubTab === 'history'
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <History className="h-3.5 w-3.5" /> Result History ({resultsHistory.length})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading quizzes..." />
        ) : hubTab === 'available' ? (
          quizzes.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="No quizzes available yet"
              description={
                isStaff
                  ? 'Click Create Quiz to build your first multiple-choice quiz.'
                  : 'Enroll in courses to unlock their practice quizzes.'
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {quizzes.map((q) => (
                <div key={q._id} className="card p-6 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-lg bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-950/70 dark:text-purple-300">
                        {q.course?.title}
                      </span>
                      {isStaff && (
                        <button
                          onClick={() => handleDeleteQuiz(q._id)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                      {q.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">{q.description}</p>
                  </div>

                  <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{q.questionCount} questions</span>
                      <span>{q.timeLimitMinutes} min limit</span>
                      <span>Pass: {q.passingPercentage}%</span>
                    </div>

                    {!isStaff && q.bestPercentage !== null && (
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Best Score: {q.bestPercentage}%</span>
                        <span className={q.passed ? 'text-emerald-600' : 'text-amber-600'}>
                          {q.passed ? 'Passed' : 'Not Passed'}
                        </span>
                      </div>
                    )}

                    <button
                      onClick={() => navigate(`/quizzes/${q._id}`)}
                      className="btn-primary w-full py-2.5 text-xs"
                    >
                      {q.attemptsCount > 0 ? 'Retake Quiz' : 'Start Quiz'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : resultsHistory.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No quiz attempts yet"
            description="Complete a quiz to see your scores and pass history here."
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70">
                  <tr>
                    <th className="px-6 py-3">Quiz</th>
                    <th className="px-6 py-3">Course</th>
                    <th className="px-6 py-3">Score</th>
                    <th className="px-6 py-3">Result</th>
                    <th className="px-6 py-3">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {resultsHistory.map((r) => (
                    <tr key={r._id}>
                      <td className="px-6 py-3.5 font-semibold">{r.quiz?.title}</td>
                      <td className="px-6 py-3.5 text-slate-500">{r.course?.title}</td>
                      <td className="px-6 py-3.5 font-bold">
                        {r.score}/{r.totalQuestions} ({r.percentage}%)
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            r.passed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {r.passed ? 'Passed' : 'Failed'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-500">
                        {new Date(r.completedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Instructor Quiz Builder Modal */}
      <Modal
        isOpen={builderOpen}
        onClose={() => setBuilderOpen(false)}
        title="Create Multiple-Choice Quiz"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateQuiz} className="space-y-4">
          <select
            required
            value={quizForm.courseId}
            onChange={(e) => setQuizForm({ ...quizForm, courseId: e.target.value })}
            className="input-field"
          >
            {myCourses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            placeholder="Quiz Title"
            value={quizForm.title}
            onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
            className="input-field"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Time Limit (Minutes)</label>
              <input
                type="number"
                min={1}
                value={quizForm.timeLimitMinutes}
                onChange={(e) => setQuizForm({ ...quizForm, timeLimitMinutes: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Passing Percentage (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={quizForm.passingPercentage}
                onChange={(e) => setQuizForm({ ...quizForm, passingPercentage: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
            {quizForm.questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-xl border border-slate-200 p-4 space-y-2.5 dark:border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-600">Question {qIdx + 1}</span>
                  {quizForm.questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuizForm((p) => ({
                          ...p,
                          questions: p.questions.filter((_, i) => i !== qIdx),
                        }))
                      }
                      className="text-xs text-red-500"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Enter question prompt..."
                  value={q.questionText}
                  onChange={(e) => {
                    const updated = [...quizForm.questions];
                    updated[qIdx].questionText = e.target.value;
                    setQuizForm({ ...quizForm, questions: updated });
                  }}
                  className="input-field"
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        checked={q.correctOptionIndex === oIdx}
                        onChange={() => {
                          const updated = [...quizForm.questions];
                          updated[qIdx].correctOptionIndex = oIdx;
                          setQuizForm({ ...quizForm, questions: updated });
                        }}
                      />
                      <input
                        type="text"
                        required
                        placeholder={`Option ${oIdx + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const updated = [...quizForm.questions];
                          updated[qIdx].options[oIdx] = e.target.value;
                          setQuizForm({ ...quizForm, questions: updated });
                        }}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setQuizForm((p) => ({
                ...p,
                questions: [
                  ...p.questions,
                  {
                    questionText: '',
                    options: ['', '', '', ''],
                    correctOptionIndex: 0,
                    explanation: '',
                  },
                ],
              }))
            }
            className="btn-secondary w-full text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Another Question
          </button>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBuilderOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Publish Quiz'}
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
