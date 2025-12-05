import React, { useEffect, useMemo, useState } from 'react';
import Header from './Header';
import { AuthUser, RecognitionGroup, StudentSubmission, SubmissionStatus, TUMModule } from '../types';
import { api } from '../services/api';
import StatusStepper from './StatusStepper';

interface ProfessorViewProps {
  modules: TUMModule[];
  authUser: AuthUser;
}

const ProfessorView: React.FC<ProfessorViewProps> = ({ modules, authUser }) => {
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [decisionModal, setDecisionModal] = useState<{ submissionId: string; recognitionId: string; status: SubmissionStatus; text: string } | null>(null);
  const [infoModal, setInfoModal] = useState<{ submissionId: string; recognitionId: string; text: string } | null>(null);

  const professorId = authUser.emailOrMatriculation?.toLowerCase();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const subs = await api.fetchSubmissions();
        setSubmissions(subs);
      } catch (err) {
        console.error(err);
        setError('Unable to load submissions.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const myModules = useMemo(
    () => modules.filter(m => (m.professorId || '').toLowerCase() === professorId),
    [modules, professorId],
  );

  const relevantRecognitions: { submission: StudentSubmission; rec: RecognitionGroup }[] = useMemo(() => {
    const matches: { submission: StudentSubmission; rec: RecognitionGroup }[] = [];
    submissions.forEach(sub => {
      sub.recognitions.forEach(rec => {
        const recProfId = (rec.tumCourse.professorId || rec.professorSubmission?.professorId || '').toLowerCase();
        if (rec.professorSubmission && recProfId === professorId) {
          matches.push({ submission: sub, rec });
        }
      });
    });
    return matches;
  }, [submissions, professorId]);

  const submitDecision = async () => {
    if (!decisionModal) return;
    const { submissionId, recognitionId, status, text } = decisionModal;
    try {
      const payload = {
        status,
        professorSubmission: {
          professorName: authUser.emailOrMatriculation,
          professorId,
          notes: text,
          submittedAt: new Date().toISOString(),
        },
      };
      const updated = await api.updateRecognition(submissionId, recognitionId, payload);
      setSubmissions(prev => prev.map(s => s.id === updated.id ? updated : s));
      setDecisionModal(null);
    } catch (err) {
      console.error(err);
      alert('Failed to submit decision.');
    }
  };

  const submitInfoRequest = async () => {
    if (!infoModal) return;
    const { submissionId, recognitionId, text } = infoModal;
    try {
      const payload = {
        status: SubmissionStatus.NEEDS_INFO,
        professorRequestMessage: text,
      };
      const updated = await api.updateRecognition(submissionId, recognitionId, payload);
      setSubmissions(prev => prev.map(s => s.id === updated.id ? updated : s));
      setInfoModal(null);
    } catch (err) {
      console.error(err);
      alert('Failed to request more information.');
    }
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8">
        <Header
          title="Professor Dashboard"
          subtitle="Review course mappings submitted to you."
        />
        <div className="max-w-5xl mx-auto space-y-6">
          {error && <p className="text-red-600">{error}</p>}
          {loading && <p className="text-gray-600 dark:text-gray-300">Loading...</p>}

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Your Courses</h3>
            {myModules.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">No courses assigned to this professor ID.</p>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myModules.map(m => (
                <div key={m.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800/60">
                  <div className="font-semibold text-gray-800 dark:text-gray-100">{m.title}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{m.moduleNo} • {m.credits} ECTS</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Submissions for your courses</h3>
            {relevantRecognitions.length === 0 && !loading && <p className="text-sm text-gray-600 dark:text-gray-300">No submissions have been sent to you yet.</p>}
            <div className="space-y-4">
              {relevantRecognitions.map(({ submission, rec }) => (
                <div key={`${submission.id}-${rec.id}`} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-semibold text-gray-900 dark:text-white">{rec.tumCourse.title}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{rec.tumCourse.moduleNo} • {rec.tumCourse.credits} ECTS</div>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Submitted: {new Date(submission.submittedAt).toLocaleDateString()}
                    </div>
                  </div>
                  {rec.professorSubmission?.notes && (
                    <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                      <strong>Admin notes:</strong> {rec.professorSubmission.notes}
                    </div>
                  )}
                  {rec.professorRequestMessage && (
                    <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                      <strong>Your previous request:</strong> {rec.professorRequestMessage}
                    </div>
                  )}
                  <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                    <strong>Student courses:</strong> {rec.oldCourses.map(o => o.title).join(', ')}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Sent to you on: {rec.professorSubmission?.submittedAt ? new Date(rec.professorSubmission.submittedAt).toLocaleString() : '—'}
                  </div>
                  {rec.status === SubmissionStatus.IN_REVIEW && (
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setDecisionModal({ submissionId: submission.id, recognitionId: rec.id, status: SubmissionStatus.ACCEPTED, text: '' })}
                        className="px-3 py-2 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => setDecisionModal({ submissionId: submission.id, recognitionId: rec.id, status: SubmissionStatus.REJECTED, text: '' })}
                        className="px-3 py-2 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => setInfoModal({ submissionId: submission.id, recognitionId: rec.id, text: '' })}
                        className="px-3 py-2 text-xs font-medium text-white bg-yellow-600 rounded-md hover:bg-yellow-700"
                      >
                        Request more info
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {decisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {decisionModal.status === SubmissionStatus.ACCEPTED ? 'Accept Submission' : 'Reject Submission'}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">Provide a reason. It will be visible to admin and student.</p>
            <textarea
              value={decisionModal.text}
              onChange={e => setDecisionModal({ ...decisionModal, text: e.target.value })}
              className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm resize-y min-h-[120px]"
              placeholder="Reason..."
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setDecisionModal(null)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600">Cancel</button>
              <button onClick={submitDecision} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
      {infoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Request more information</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">This will send a message to the student and set the status to Needs Info.</p>
            <textarea
              value={infoModal.text}
              onChange={e => setInfoModal({ ...infoModal, text: e.target.value })}
              className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm resize-y min-h-[120px]"
              placeholder="Describe what you need..."
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setInfoModal(null)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600">Cancel</button>
              <button onClick={submitInfoRequest} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                Send request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfessorView;
