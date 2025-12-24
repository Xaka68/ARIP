import React, { useState } from "react";
import Header from "../../../components/layout/Header";
import StatusStepper from "../../../components/common/StatusStepper";
import ScoreGauge from "../../../components/evaluation/ScoreGauge";
import WorkloadCard from "../../../components/evaluation/WorkloadCard";
import TopicsChart from "../../../components/evaluation/TopicsChart";
import ReasoningPanel from "../../../components/evaluation/ReasoningPanel";

import {
  ChevronDownIcon,
  DownloadIcon,
} from "../../../components/common/Icons";
import {
  Course,
  RecognitionGroup,
  StudentSubmission,
  SubmissionStatus,
  TUMModule,
} from "../../../types";

interface ProfessorLayoutProps {
  myModules: TUMModule[];
  selectedCourseId: string | null;
  onSelectCourse: (courseId: string) => void;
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

const formatStudentName = (info: StudentSubmission["personalInfo"]) =>
  `${info.firstNames} ${info.lastNames}`.trim();

const formatMessageTimestamp = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const day = date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return `${time} - ${day}`;
};

const formatSenderLabel = (sender: string) =>
  sender.charAt(0).toUpperCase() + sender.slice(1);

const downloadDocument = (
  doc: StudentSubmission["gradeTranscript"],
  label: string
) => {
  if (!doc?.fileBase64) return;
  const dataUrl = `data:application/pdf;base64,${doc.fileBase64}`;
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = doc.fileName || `${label}.pdf`;
  link.click();
};

const downloadCourseDocument = (course: Course) => {
  const doc = course.documentUpload;
  if (!doc?.fileBase64) return;
  const link = document.createElement("a");
  link.href = `data:application/pdf;base64,${doc.fileBase64}`;
  const baseName = course.moduleNo || course.title || "module-description";
  link.download = doc.fileName || `${baseName}.pdf`;
  link.click();
};

const ProfessorLayout: React.FC<ProfessorLayoutProps> = ({
  myModules,
  selectedCourseId,
  onSelectCourse,
  relevantRecognitions,
  loading,
  error,
  onOpenDecisionModal,
  onOpenInfoModal,
}) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const selectedModule =
    myModules.find((module) => module.id === selectedCourseId) || null;

  const toggleSubmission = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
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
              {myModules.map((module) => {
                const isSelected = module.id === selectedCourseId;
                return (
                  <button
                    key={module.id}
                    type="button"
                    onClick={() => onSelectCourse(module.id)}
                    className={`p-4 border rounded-lg text-left transition-colors ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 text-blue-900"
                        : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700/60"
                    }`}
                  >
                    <div className="font-semibold">{module.title}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {module.moduleNo} • {module.credits} ECTS
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
              {selectedModule
                ? `Submissions for ${selectedModule.title}`
                : "Submissions for your courses"}
            </h3>
            {!selectedModule && myModules.length > 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Select a course to view its submissions.
              </p>
            )}
            {selectedModule &&
              relevantRecognitions.length === 0 &&
              !loading && (
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  No submissions are currently in review.
                </p>
              )}
            <div className="space-y-4">
              {relevantRecognitions.map(({ submission, rec }) => {
                const cardId = `${submission.id}-${rec.id}`;
                const isExpanded = expandedIds.has(cardId);
                const isActionable = rec.status === SubmissionStatus.IN_REVIEW;
                return (
                  <div
                    key={cardId}
                    className="bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-200 dark:border-gray-700"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubmission(cardId)}
                      className="w-full flex justify-between items-center p-4 text-left gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors rounded-t-xl"
                    >
                      <div className="flex-grow">
                        <p className="font-bold text-lg text-gray-900 dark:text-white">
                          {formatStudentName(submission.personalInfo)}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Matric. No: {submission.personalInfo.matriculationNo}{" "}
                          &bull; Submitted:{" "}
                          {new Date(
                            submission.submittedAt
                          ).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 flex-shrink-0 w-56">
                        <StatusStepper
                          status={rec.status}
                          finalized={rec.finalized}
                          variant="staff"
                          bare
                        />
                      </div>
                      <ChevronDownIcon
                        className={`w-6 h-6 transition-transform flex-shrink-0 text-gray-500 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="p-4 border-t border-gray-200 dark:border-gray-600 space-y-4 bg-gray-50/50 dark:bg-gray-900/30 rounded-b-xl">
                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            TUM Course
                          </h4>
                          <p className="text-sm text-gray-800 dark:text-gray-200 mt-1">
                            {rec.tumCourse.title}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {rec.tumCourse.moduleNo} • {rec.tumCourse.credits}{" "}
                            ECTS
                          </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                            Student Courses
                          </h4>
                          <div className="space-y-2">
                            {rec.oldCourses.map((course) => (
                              <button
                                key={course.id}
                                type="button"
                                onClick={() => downloadCourseDocument(course)}
                                disabled={!course.documentUpload?.fileBase64}
                                className="w-full flex items-center justify-between gap-3 p-2 border border-gray-200 dark:border-gray-700 rounded-md text-left bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700/60 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <div>
                                  <div className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                    {course.title || "Untitled Course"}
                                  </div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400">
                                    {course.moduleNo || "No No."} •{" "}
                                    {course.credits || "0"} Credits
                                  </div>
                                </div>
                                <DownloadIcon className="w-4 h-4 text-blue-600 dark:text-blue-300" />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">
                            Student Documents
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <button
                              onClick={() =>
                                downloadDocument(
                                  submission.gradeTranscript,
                                  "GradeTranscript"
                                )
                              }
                              disabled={!submission.gradeTranscript?.fileBase64}
                              className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                            >
                              Download Grade Transcript
                            </button>
                            <button
                              onClick={() =>
                                downloadDocument(
                                  submission.gradingSystem,
                                  "GradingSystem"
                                )
                              }
                              disabled={!submission.gradingSystem?.fileBase64}
                              className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                            >
                              Download Grading System
                            </button>
                            <button
                              onClick={() =>
                                downloadDocument(
                                  submission.creditSystem,
                                  "CreditSystem"
                                )
                              }
                              disabled={!submission.creditSystem?.fileBase64}
                              className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                            >
                              Download Credit System
                            </button>
                          </div>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-4">
                          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            AI Evaluation
                          </h4>

                          {!rec.evaluation ? (
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              No AI evaluation available.
                            </p>
                          ) : (
                            <>
                              {/* KPI Row */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <ScoreGauge
                                  score={rec.evaluation.match_probability}
                                  label="Match Probability"
                                />
                                <WorkloadCard data={rec.evaluation.workload_comparison} />
                                <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                                  <TopicsChart gapAnalysis={rec.evaluation.gap_analysis} />
                                </div>
                              </div>

                              {/* Reasoning */}
                              <ReasoningPanel text={rec.evaluation.reasoning} />

                              {/* Gap Lists (compact version for dashboard) */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div>
                                  <p className="font-semibold text-green-700 mb-1">Covered</p>
                                  <ul className="space-y-1">
                                    {rec.evaluation.gap_analysis.covered.map((t, i) => (
                                      <li key={i} className="text-gray-700 dark:text-gray-300">• {t}</li>
                                    ))}
                                  </ul>
                                </div>

                                <div>
                                  <p className="font-semibold text-amber-700 mb-1">Partial</p>
                                  <ul className="space-y-1">
                                    {rec.evaluation.gap_analysis.partially_covered.map((t, i) => (
                                      <li key={i} className="text-gray-700 dark:text-gray-300">• {t}</li>
                                    ))}
                                  </ul>
                                </div>

                                <div>
                                  <p className="font-semibold text-red-700 mb-1">Not Covered</p>
                                  <ul className="space-y-1">
                                    {rec.evaluation.gap_analysis.not_covered.map((t, i) => (
                                      <li key={i} className="text-gray-700 dark:text-gray-300">• {t}</li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            Admin Notes
                          </h4>
                          <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                            {rec.professorSubmission?.notes || "-"}
                          </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                            Message History
                          </h4>
                          {rec.messages.length === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              No messages yet.
                            </p>
                          ) : (
                            <div className="max-h-48 overflow-y-auto pr-1 space-y-2 text-xs text-gray-700 dark:text-gray-300">
                              {rec.messages.map((message, idx) => (
                                <div
                                  key={`${rec.id}-message-${idx}`}
                                  className="p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded"
                                >
                                  <div className="font-semibold text-gray-700 dark:text-gray-200">
                                    [{formatMessageTimestamp(message.createdAt)}]{" "}
                                    {formatSenderLabel(message.sender)}:
                                  </div>
                                  <div className="mt-1 whitespace-pre-wrap">
                                    {message.text || "-"}
                                  </div>
                                  {message.attachments &&
                                    message.attachments.length > 0 && (
                                      <div className="mt-2 flex flex-wrap gap-2">
                                        {message.attachments.map(
                                          (doc, docIndex) => (
                                            <a
                                              key={`${doc.fileName}-${docIndex}`}
                                              href={`data:application/pdf;base64,${doc.fileBase64}`}
                                              download={
                                                doc.fileName ||
                                                `attachment-${docIndex + 1}.pdf`
                                              }
                                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 rounded"
                                            >
                                              <DownloadIcon className="w-4 h-4" />{" "}
                                              {doc.fileName ||
                                                `Document ${docIndex + 1}`}
                                            </a>
                                          )
                                        )}
                                      </div>
                                    )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() =>
                              onOpenDecisionModal({
                                submissionId: submission.id,
                                recognitionId: rec.id,
                                status: SubmissionStatus.ACCEPTED,
                              })
                            }
                            disabled={!isActionable}
                            className="px-3 py-2 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:bg-gray-400"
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
                            disabled={!isActionable}
                            className="px-3 py-2 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:bg-gray-400"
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
                            disabled={!isActionable}
                            className="px-3 py-2 text-xs font-medium text-white bg-yellow-600 rounded-md hover:bg-yellow-700 disabled:bg-gray-400"
                          >
                            Request more info
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfessorLayout;
