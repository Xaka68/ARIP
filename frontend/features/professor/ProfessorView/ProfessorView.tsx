import React, { useEffect, useMemo, useState } from "react";
import {
  AuthUser,
  MessageEntry,
  RecognitionGroup,
  StudentSubmission,
  SubmissionStatus,
  TUMModule,
} from "../../../types";
import { api } from "../../../services/api";
import ProfessorLayout from "./ProfessorLayout";

interface ProfessorViewProps {
  modules: TUMModule[];
  authUser: AuthUser;
}

const ProfessorView: React.FC<ProfessorViewProps> = ({ modules, authUser }) => {
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [decisionModal, setDecisionModal] = useState<{
    submissionId: string;
    recognitionId: string;
    status: SubmissionStatus;
    text: string;
  } | null>(null);
  const [infoModal, setInfoModal] = useState<{
    submissionId: string;
    recognitionId: string;
    text: string;
  } | null>(null);

  // TODO: Remove name-based matching once professor IDs are wired end-to-end.
  const normalizeKey = (value?: string | null) =>
    value?.trim().toLowerCase() || "";
  // Use authUser.id for matching - this is the username for professors (e.g., "max.mustermann")
  const professorKey = normalizeKey(authUser.id);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const subs = await api.fetchSubmissions();
        setSubmissions(subs);
      } catch (err) {
        console.error(err);
        setError("Unable to load submissions.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const myModules = useMemo(
    () =>
      modules.filter((m) => {
        // Primary: Use modules_responsible_for if available
        if (authUser.modules_responsible_for && authUser.modules_responsible_for.length > 0) {
          return authUser.modules_responsible_for.includes(m.moduleNo) ||
            authUser.modules_responsible_for.includes(m.id);
        }
        // Fallback: Match by professor name/ID
        const moduleProfId = normalizeKey(m.professorId);
        const moduleProfName = normalizeKey(m.professorName);
        return (
          professorKey &&
          (moduleProfId === professorKey || moduleProfName === professorKey)
        );
      }),
    [modules, authUser.modules_responsible_for, professorKey]
  );

  useEffect(() => {
    if (myModules.length === 0) {
      setSelectedCourseId(null);
      return;
    }
    if (!selectedCourseId || !myModules.some((m) => m.id === selectedCourseId)) {
      setSelectedCourseId(myModules[0].id);
    }
  }, [myModules, selectedCourseId]);

  const selectedModule = useMemo(
    () => myModules.find((m) => m.id === selectedCourseId) || null,
    [myModules, selectedCourseId]
  );

  const relevantRecognitions: {
    submission: StudentSubmission;
    rec: RecognitionGroup;
  }[] = useMemo(() => {
    if (!selectedModule) return [];
    const matches: { submission: StudentSubmission; rec: RecognitionGroup }[] =
      [];
    const selectedModuleNo = (selectedModule.moduleNo || "").toLowerCase();
    submissions.forEach((sub) => {
      sub.recognitions.forEach((rec) => {
        const recProfId =
          normalizeKey(rec.tumCourse.professorId) ||
          normalizeKey(rec.professorSubmission?.professorId) ||
          normalizeKey(rec.professorSubmission?.professorName) ||
          normalizeKey(rec.tumCourse.professorName);
        const recModuleId = rec.tumCourse.id;
        const recModuleNo = (rec.tumCourse.moduleNo || "").toLowerCase();
        const matchesCourse =
          recModuleId === selectedModule.id ||
          (selectedModuleNo && recModuleNo === selectedModuleNo);
        const isInReview = rec.status === SubmissionStatus.IN_REVIEW;
        if (
          isInReview &&
          rec.professorSubmission &&
          recProfId === professorKey &&
          matchesCourse
        ) {
          matches.push({ submission: sub, rec });
        }
      });
    });
    return matches;
  }, [submissions, professorKey, selectedModule]);

  const submitDecision = async () => {
    if (!decisionModal) return;
    const { submissionId, recognitionId, status, text } = decisionModal;
    try {
      const payload = {
        status,
        finalized: false,
        professorSubmission: {
          professorName: `${authUser.first_name} ${authUser.last_name}`,
          professorId: authUser.id,
          notes: text,
          submittedAt: new Date().toISOString(),
        },
      };
      const updated = await api.updateRecognition(
        submissionId,
        recognitionId,
        payload
      );
      setSubmissions((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
      setDecisionModal(null);
    } catch (err) {
      console.error(err);
      alert("Failed to submit decision.");
    }
  };

  const submitInfoRequest = async () => {
    if (!infoModal) return;
    const { submissionId, recognitionId, text } = infoModal;
    try {
      const message: MessageEntry = {
        sender: "professor",
        text,
        createdAt: new Date().toISOString(),
      };
      const payload = {
        status: SubmissionStatus.NEEDS_INFO,
        finalized: false,
        message,
      };
      const updated = await api.updateRecognition(
        submissionId,
        recognitionId,
        payload
      );
      setSubmissions((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
      setInfoModal(null);
    } catch (err) {
      console.error(err);
      alert("Failed to request more information.");
    }
  };

  return (
    <>
      <ProfessorLayout
        myModules={myModules}
        selectedCourseId={selectedCourseId}
        onSelectCourse={(courseId) => setSelectedCourseId(courseId)}
        relevantRecognitions={relevantRecognitions}
        loading={loading}
        error={error}
        onOpenDecisionModal={({ submissionId, recognitionId, status }) =>
          setDecisionModal({ submissionId, recognitionId, status, text: "" })
        }
        onOpenInfoModal={({ submissionId, recognitionId }) =>
          setInfoModal({ submissionId, recognitionId, text: "" })
        }
      />
      {decisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {decisionModal.status === SubmissionStatus.ACCEPTED
                ? "Accept Submission"
                : "Reject Submission"}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Provide a reason. It will be visible to admin and student.
            </p>
            <textarea
              value={decisionModal.text}
              onChange={(e) =>
                setDecisionModal({ ...decisionModal, text: e.target.value })
              }
              className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm resize-y min-h-[120px]"
              placeholder="Reason..."
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDecisionModal(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={submitDecision}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
      {infoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Request more information
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              This will send a message to the student and set the status to
              Needs Info.
            </p>
            <textarea
              value={infoModal.text}
              onChange={(e) =>
                setInfoModal({ ...infoModal, text: e.target.value })
              }
              className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm resize-y min-h-[120px]"
              placeholder="Describe what you need..."
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={submitInfoRequest}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                Send request
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProfessorView;
