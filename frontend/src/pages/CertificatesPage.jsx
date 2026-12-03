import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Download, Eye, GraduationCap, Calendar, ArrowRight } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Modal from '../components/common/Modal';
import ProgressBar from '../components/common/ProgressBar';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import api, { downloadCertificatePdf, extractErrorMessage } from '../services/api';

export default function CertificatesPage() {
  const { showToast } = useToast();
  const [certificates, setCertificates] = useState([]);
  const [inProgress, setInProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [previewCert, setPreviewCert] = useState(null);

  const loadCertificates = () => {
    setLoading(true);
    api
      .get('/certificates/my')
      .then((res) => {
        setCertificates(res.data.certificates || []);
        setInProgress(res.data.inProgress || []);
      })
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCertificates();
  }, []);

  const handleDownload = async (cert) => {
    setDownloadingId(cert._id);
    try {
      await downloadCertificatePdf(cert._id, cert.certificateId);
      showToast('Certificate PDF downloaded!');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to download PDF.'), 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleClaim = async (courseId) => {
    try {
      await api.post(`/certificates/claim/${courseId}`);
      showToast('Certificate unlocked!');
      loadCertificates();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8 animate-fadeIn">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Certificates &amp; Credentials
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Download official SmartLearn PDF certificates for every course you complete.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your certificates..." />
        ) : (
          <>
            {certificates.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No certificates earned yet"
                description="Complete 100% of lessons in any enrolled course to automatically earn your downloadable PDF certificate."
                action={
                  <Link to="/my-courses" className="btn-primary">
                    Continue Learning <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {certificates.map((cert) => (
                  <div
                    key={cert._id}
                    className="card overflow-hidden border-2 border-blue-100 dark:border-purple-900/50"
                  >
                    <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4 text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-5 w-5" />
                        <span className="text-sm font-bold tracking-wide">SMARTLEARN LMS</span>
                      </div>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-mono font-semibold">
                        {cert.certificateId}
                      </span>
                    </div>

                    <div className="p-6 space-y-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Certificate of Completion
                        </p>
                        <h3 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                          {cert.courseTitle}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          Awarded to <span className="font-bold">{cert.studentName}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-100 pt-4 dark:border-slate-800">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-blue-600" />
                          Issued {new Date(cert.issuedAt).toLocaleDateString()}
                        </span>
                        <span>Instructor: {cert.instructorName}</span>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => handleDownload(cert)}
                          disabled={downloadingId === cert._id}
                          className="btn-primary flex-1 text-xs"
                        >
                          <Download className="h-4 w-4" />
                          {downloadingId === cert._id ? 'Generating PDF...' : 'Download PDF'}
                        </button>
                        <button
                          onClick={() => setPreviewCert(cert)}
                          className="btn-secondary text-xs"
                        >
                          <Eye className="h-4 w-4" /> Preview
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Courses in progress */}
            {inProgress.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Upcoming Certificates (In Progress)
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {inProgress.map((item) => (
                    <div key={item.course._id} className="card p-5 space-y-3">
                      <h3 className="font-bold text-slate-900 dark:text-white line-clamp-1">
                        {item.course.title}
                      </h3>
                      <ProgressBar value={item.progressPercentage} size="sm" />
                      {item.progressPercentage >= 100 ? (
                        <button
                          onClick={() => handleClaim(item.course._id)}
                          className="btn-primary w-full py-2 text-xs"
                        >
                          Claim Certificate
                        </button>
                      ) : (
                        <Link
                          to={`/learn/${item.course._id}`}
                          className="btn-secondary w-full py-2 text-xs"
                        >
                          Complete Remaining Lessons
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Certificate Visual Preview Modal */}
      <Modal
        isOpen={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title="Certificate Preview"
        maxWidth="max-w-2xl"
      >
        {previewCert && (
          <div className="space-y-5">
            <div className="rounded-2xl border-4 border-blue-600 bg-gradient-to-br from-slate-50 via-white to-purple-50 p-8 text-center text-slate-900 shadow-inner">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-1 text-xs font-bold text-white">
                <GraduationCap className="h-4 w-4" /> SMARTLEARN LMS
              </div>
              <h2 className="mt-4 text-2xl font-extrabold tracking-wide text-slate-900">
                CERTIFICATE OF COMPLETION
              </h2>
              <p className="mt-4 text-xs uppercase tracking-widest text-slate-500">
                This certifies that
              </p>
              <p className="mt-2 text-3xl font-extrabold text-blue-700">
                {previewCert.studentName}
              </p>
              <p className="mt-3 text-sm text-slate-600">
                has successfully completed the online course
              </p>
              <div className="mt-3 rounded-xl bg-blue-50 px-4 py-3 text-lg font-bold text-indigo-950">
                {previewCert.courseTitle}
              </div>
              <div className="mt-6 flex items-center justify-between text-xs text-slate-600 border-t border-slate-200 pt-4">
                <span>Date: {new Date(previewCert.issuedAt).toLocaleDateString()}</span>
                <span className="font-mono font-bold text-purple-700">
                  ID: {previewCert.certificateId}
                </span>
                <span>Instructor: {previewCert.instructorName}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setPreviewCert(null)} className="btn-secondary">
                Close
              </button>
              <button onClick={() => handleDownload(previewCert)} className="btn-primary">
                <Download className="h-4 w-4" /> Download Official PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
