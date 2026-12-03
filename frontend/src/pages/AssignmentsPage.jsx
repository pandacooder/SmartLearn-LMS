import { useEffect, useState } from 'react';
import {
  ClipboardList,
  Calendar,
  Upload,
  CheckCircle2,
  Clock,
  Plus,
  FileText,
  Award,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function AssignmentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'instructor' || user?.role === 'admin';

  const [assignments, setAssignments] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Student submit modal
  const [submitTarget, setSubmitTarget] = useState(null);
  const [subContent, setSubContent] = useState('');
  const [subFile, setSubFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Instructor create assignment modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newAssign, setNewAssign] = useState({
    courseId: '',
    title: '',
    description: '',
    dueDate: '',
    maxScore: 100,
  });

  // Instructor view & grade submissions modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [gradingId, setGradingId] = useState(null);
  const [gradeForm, setGradeForm] = useState({ grade: '', feedback: '' });

  const loadData = async () => {
    try {
      const reqs = [api.get('/assignments/my')];
      if (isStaff) reqs.push(api.get('/courses/my-teaching'));
      const [assignRes, courseRes] = await Promise.all(reqs);
      setAssignments(assignRes.data.assignments || []);
      if (courseRes) {
        const list = courseRes.data.courses || [];
        setMyCourses(list);
        if (list.length > 0 && !newAssign.courseId) {
          setNewAssign((p) => ({ ...p, courseId: list[0]._id }));
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    if (!submitTarget) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('content', subContent);
      if (subFile) fd.append('file', subFile);
      await api.post(`/assignments/${submitTarget._id}/submit`, fd);
      showToast('Assignment submitted successfully!');
      setSubmitTarget(null);
      setSubContent('');
      setSubFile(null);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/assignments/course/${newAssign.courseId}`, {
        title: newAssign.title,
        description: newAssign.description,
        dueDate: newAssign.dueDate,
        maxScore: Number(newAssign.maxScore) || 100,
      });
      showToast('Assignment created!');
      setCreateOpen(false);
      setNewAssign({
        courseId: myCourses[0]?._id || '',
        title: '',
        description: '',
        dueDate: '',
        maxScore: 100,
      });
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openSubmissionsModal = async (assignment) => {
    setReviewTarget(assignment);
    setGradingId(null);
    try {
      const { data } = await api.get(`/assignments/${assignment._id}/submissions`);
      setSubmissions(data.submissions || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveGrade = async (submissionId) => {
    try {
      await api.put(`/assignments/submissions/${submissionId}/grade`, {
        grade: Number(gradeForm.grade),
        feedback: gradeForm.feedback,
      });
      showToast('Submission graded!');
      setGradingId(null);
      const { data } = await api.get(`/assignments/${reviewTarget._id}/submissions`);
      setSubmissions(data.submissions || []);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const filteredAssignments = assignments.filter((a) => {
    if (isStaff || filter === 'all') return true;
    if (filter === 'pending') return !a.submission;
    if (filter === 'submitted') return a.submission?.status === 'submitted';
    if (filter === 'graded') return a.submission?.status === 'graded';
    return true;
  });

  return (
    <AppLayout>
      <div className="space-y-6 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {isStaff ? 'Assignments & Grading' : 'My Assignments'}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isStaff
                ? 'Create course assignments, review student work, and publish grades.'
                : 'Submit coursework before deadlines and view instructor grades & feedback.'}
            </p>
          </div>
          {isStaff && (
            <button onClick={() => setCreateOpen(true)} className="btn-primary">
              <Plus className="h-4.5 w-4.5" /> Create Assignment
            </button>
          )}
        </div>

        {!isStaff && (
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'submitted', label: 'Submitted' },
              { id: 'graded', label: 'Graded' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  filter === t.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading assignments..." />
        ) : filteredAssignments.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No assignments found"
            description={
              isStaff
                ? 'Create an assignment for one of your courses to get started.'
                : 'Enroll in courses or switch your filter to view assignments.'
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredAssignments.map((a) => {
              const sub = a.submission;
              return (
                <div key={a._id} className="card p-6 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                        {a.course?.title}
                      </span>

                      {!isStaff && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            sub?.status === 'graded'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : sub?.status === 'submitted'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {sub?.status === 'graded' ? (
                            <>
                              <Award className="h-3.5 w-3.5" /> Graded: {sub.grade}/{a.maxScore}
                            </>
                          ) : sub?.status === 'submitted' ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Submitted
                            </>
                          ) : (
                            <>
                              <Clock className="h-3.5 w-3.5" /> Pending
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                      {a.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                      {a.description}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-purple-600" />
                        Due {new Date(a.dueDate).toLocaleDateString()}
                      </span>
                      <span>Max Score: {a.maxScore} pts</span>
                    </div>

                    {sub?.feedback && (
                      <div className="rounded-xl bg-emerald-50/80 p-3 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <span className="font-bold">Instructor Feedback:</span> {sub.feedback}
                      </div>
                    )}

                    {isStaff ? (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          {a.submissionStats?.total || 0} submission(s) ({a.submissionStats?.pending || 0} pending)
                        </span>
                        <button
                          onClick={() => openSubmissionsModal(a)}
                          className="btn-secondary text-xs py-2"
                        >
                          Review Submissions
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setSubmitTarget(a);
                          setSubContent(sub?.content || '');
                          setSubFile(null);
                        }}
                        className="btn-primary w-full py-2.5 text-xs"
                      >
                        <Upload className="h-4 w-4" />
                        {sub ? 'Update Submission' : 'Submit Assignment'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Student Submit Modal */}
      <Modal
        isOpen={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={`Submit: ${submitTarget?.title || ''}`}
      >
        <form onSubmit={handleStudentSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Written Solution / Notes</label>
            <textarea
              rows={5}
              value={subContent}
              onChange={(e) => setSubContent(e.target.value)}
              placeholder="Write your solution summary, repository link, or notes..."
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Attach File (PDF, DOCX, ZIP, Image — Optional)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.zip,.png,.jpg,.jpeg"
              onChange={(e) => setSubFile(e.target.files?.[0] || null)}
              className="input-field py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSubmitTarget(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting...' : 'Submit Work'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Instructor Create Assignment Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Assignment"
      >
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Course</label>
            <select
              required
              value={newAssign.courseId}
              onChange={(e) => setNewAssign({ ...newAssign, courseId: e.target.value })}
              className="input-field"
            >
              {myCourses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Assignment Title"
            value={newAssign.title}
            onChange={(e) => setNewAssign({ ...newAssign, title: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={4}
            required
            placeholder="Assignment instructions & rubric..."
            value={newAssign.description}
            onChange={(e) => setNewAssign({ ...newAssign, description: e.target.value })}
            className="input-field"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Due Date</label>
              <input
                type="date"
                required
                value={newAssign.dueDate}
                onChange={(e) => setNewAssign({ ...newAssign, dueDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Max Score</label>
              <input
                type="number"
                min={1}
                value={newAssign.maxScore}
                onChange={(e) => setNewAssign({ ...newAssign, maxScore: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Instructor Review & Grade Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Submissions: ${reviewTarget?.title || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No student submissions received yet.
            </p>
          ) : (
            submissions.map((s) => (
              <div
                key={s._id}
                className="rounded-2xl border border-slate-200 p-4 space-y-3 dark:border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">{s.student?.name}</p>
                    <p className="text-xs text-slate-500">
                      Submitted {new Date(s.submittedAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      s.status === 'graded'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {s.status === 'graded'
                      ? `Graded: ${s.grade}/${reviewTarget?.maxScore}`
                      : 'Pending Grade'}
                  </span>
                </div>

                {s.content && (
                  <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                    {s.content}
                  </p>
                )}

                {s.fileUrl && (
                  <a
                    href={s.fileUrl}
                    download
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <FileText className="h-4 w-4" /> Download {s.fileName || 'Submitted File'}
                  </a>
                )}

                {gradingId === s._id ? (
                  <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="number"
                        min={0}
                        max={reviewTarget?.maxScore || 100}
                        placeholder="Score"
                        value={gradeForm.grade}
                        onChange={(e) => setGradeForm({ ...gradeForm, grade: e.target.value })}
                        className="input-field"
                      />
                      <input
                        type="text"
                        placeholder="Feedback comment..."
                        value={gradeForm.feedback}
                        onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                        className="input-field sm:col-span-2"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setGradingId(null)}
                        className="btn-secondary text-xs py-1.5"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveGrade(s._id)}
                        className="btn-primary text-xs py-1.5"
                      >
                        Save Grade
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">
                      {s.feedback ? `Feedback: ${s.feedback}` : 'Not graded yet'}
                    </p>
                    <button
                      onClick={() => {
                        setGradingId(s._id);
                        setGradeForm({
                          grade: s.grade ?? '',
                          feedback: s.feedback || '',
                        });
                      }}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      {s.status === 'graded' ? 'Update Grade' : 'Grade Submission'}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </Modal>
    </AppLayout>
  );
}
