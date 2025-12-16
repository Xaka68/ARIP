import React from "react";
import Header from "../../../components/layout/Header";
import StatusStepper from "../../../components/common/StatusStepper";
import {
  RecognitionGroup,
  StudentSubmission,
  SubmissionStatus,
  TUMModule,
} from "../../../types";

interface ProfessorLayoutProps {
  myModules: TUMModule[];
  relevantRecognitions: {
    submission: StudentSubmission;
    rec: RecognitionGroup;
  }[];
  loading: boolean;
  error: string | null;
  onOpenDecisionModal: (payload: {
    submissionId: string;
    recognitionId: string;
    status: SubmissionStatus;
  }) => void;
  onOpenInfoModal: (payload: {
    submissionId: string;
    recognitionId: string;
  }) => void;
}

const ProfessorLayout: React.FC<ProfessorLayoutProps> = ({
  myModules,
  relevantRecognitions,
  loading,
  error,
  onOpenDecisionModal,
  onOpenInfoModal,
}) => (
  <div className="container mx-auto p-4 sm:p-6 lg:p-8">
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8">
      <Header
        title="Professor Dashboard"
        subtitle="Review course mappings submitted to you."
      />
      <div className="max-w-5xl mx-auto space-y-6">
        {error && <p className="text-red-600">{error}</p>}
        {loading && (
          <p className="text-gray-600 dark:text-gray-300">Loading...</p>
        )}

        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
            Your Courses
          </h3>
          {myModules.length === 0 && (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              No courses assigned to this professor ID.
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myModules.map((m) => (
              <div
                key={m.id}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800/60"
              >
                <div className="font-semibold text-gray-800 dark:text-gray-100">
                  {m.title}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {m.moduleNo} • {m.credits} ECTS
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
            Submissions for your courses
          </h3>
          {relevantRecognitions.length === 0 && !loading && (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              No submissions have been sent to you yet.
            </p>
          )}
          <div className="space-y-4">
            {relevantRecognitions.map(({ submission, rec }) => (
              <div
                key={`${submission.id}-${rec.id}`}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 shadow-sm"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {rec.tumCourse.title}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {rec.tumCourse.moduleNo} • {rec.tumCourse.credits} ECTS
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Submitted:{" "}
                    {new Date(submission.submittedAt).toLocaleDateString()}
                  </div>
                </div>
                {rec.professorSubmission?.notes && (
                  <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                    <strong>Admin notes:</strong>{" "}
                    {rec.professorSubmission.notes}
                  </div>
                )}
                {rec.professorRequestMessage && (
                  <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                    <strong>Your previous request:</strong>{" "}
                    {rec.professorRequestMessage}
                  </div>
                )}
                <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                  <strong>Student courses:</strong>{" "}
                  {rec.oldCourses.map((o) => o.title).join(", ")}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Sent to you on:{" "}
                  {rec.professorSubmission?.submittedAt
                    ? new Date(
                        rec.professorSubmission.submittedAt
                      ).toLocaleString()
                    : "—"}
                </div>
                <div className="mt-2">
                  <StatusStepper status={rec.status as SubmissionStatus} bare />
                </div>
                {rec.status === SubmissionStatus.IN_REVIEW && (
                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() =>
                        onOpenDecisionModal({
                          submissionId: submission.id,
                          recognitionId: rec.id,
                          status: SubmissionStatus.ACCEPTED,
                        })
                      }
                      className="px-3 py-2 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() =>
                        onOpenDecisionModal({
                          submissionId: submission.id,
                          recognitionId: rec.id,
                          status: SubmissionStatus.REJECTED,
                        })
                      }
                      className="px-3 py-2 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() =>
                        onOpenInfoModal({
                          submissionId: submission.id,
                          recognitionId: rec.id,
                        })
                      }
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
  </div>
);

export default ProfessorLayout;
