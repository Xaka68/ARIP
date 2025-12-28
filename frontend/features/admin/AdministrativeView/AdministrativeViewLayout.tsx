import React, { useState } from "react";
import Header from "../../../components/layout/Header";
import {
  ChevronDownIcon,
  DownloadIcon,
} from "../../../components/common/Icons";
import StatusStepper from "../../../components/common/StatusStepper";
import SubmissionProgressBar from "../../../components/common/SubmissionProgressBar";
import SimilarityCircle from "../../../components/common/SimilarityCircle";
import {CalculationDetails, Course, ModuleCalculationSummary, StudentSubmission, SubmissionStatus} from "../../../types";

interface AdministrativeViewLayoutProps {
  submissions: StudentSubmission[];
  activeSubmissionId: string | null;
  expandedRecognitionIds: Set<string>;
  isLoading: boolean;
  error: string | null;
  onToggleSubmission: (id: string) => void;
  onToggleRecognition: (id: string, e: React.MouseEvent) => void;
  onNotesChange: (
    submissionId: string,
    recognitionId: string,
    newNotes: string
  ) => void;
  onOpenStudentMessageModal: (payload: {
    submissionId: string;
    recognitionId: string;
    text: string;
  }) => void;
  onOpenProfModal: (payload: {
    submissionId: string;
    recognitionId: string;
    text: string;
  }) => void;
  onOpenFinalizeModal: (payload: {
    submissionId: string;
    recognitionId: string;
    text: string;
  }) => void;
  onDownloadDocument: (
    doc: StudentSubmission["gradeTranscript"],
    label: string
  ) => void;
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

const downloadCourseDocument = (course: Course) => {
  const doc = course.documentUpload;
  if (!doc?.fileBase64) return;
  const link = document.createElement("a");
  link.href = `data:application/pdf;base64,${doc.fileBase64}`;
  const baseName = course.moduleNo || course.title || "module-description";
  link.download = doc.fileName || `${baseName}.pdf`;
  link.click();
};

const isArchivedSubmission = (submission: StudentSubmission) =>
  submission.recognitions.length > 0 &&
  submission.recognitions.every((rec) => rec.finalized);

const AdministrativeViewLayout: React.FC<AdministrativeViewLayoutProps> = ({
  submissions,
  activeSubmissionId,
  expandedRecognitionIds,
  isLoading,
  error,
  onToggleSubmission,
  onToggleRecognition,
  onNotesChange,
  onOpenStudentMessageModal,
  onOpenProfModal,
  onOpenFinalizeModal,
  onDownloadDocument,
}) => {
  const [showActive, setShowActive] = useState(true);
  const [showArchive, setShowArchive] = useState(false);

  const activeSubmissions = submissions.filter(
    (submission) => !isArchivedSubmission(submission)
  );
  const archivedSubmissions = submissions.filter(isArchivedSubmission);

  const renderCalculationSteps = (steps?: string[]) => {
    if (!steps || steps.length === 0) {
      return (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          No calculation steps available.
        </p>
      );
    }

    return (
      <ol className="list-decimal list-inside space-y-1 text-xs text-gray-700 dark:text-gray-300">
        {steps.map((step, index) => (
          <li key={`${step}-${index}`}>{step}</li>
        ))}
      </ol>
    );
  };

  const renderAssumptions = (assumptions?: string[]) => {
    if (!assumptions || assumptions.length === 0) {
      return null;
    }
    return (
      <ul className="list-disc list-inside space-y-1 text-[11px] text-gray-600 dark:text-gray-400">
        {assumptions.map((assumption, index) => (
          <li key={`${assumption}-${index}`}>{assumption}</li>
        ))}
      </ul>
    );
  };

  const renderCalculationBlock = (
    label: string,
    details?: CalculationDetails | null
  ) => (
    <div className="space-y-1">
      <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
        {label}
      </p>
      {details ? (
        <>
          {details.result && (
            <div className="text-[11px] text-gray-700 dark:text-gray-300">
              Result: {details.result}
            </div>
          )}
          <div className="rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-1 font-mono text-[10px] text-gray-600 dark:text-gray-300">
            {details.formula}
          </div>
          {renderCalculationSteps(details.steps)}
          {renderAssumptions(details.assumptions)}
        </>
      ) : (
        <p className="text-[11px] text-gray-500 dark:text-gray-400">
          No calculation available.
        </p>
      )}
    </div>
  );

  const renderModuleCalculations = (
    calculations?: ModuleCalculationSummary[]
  ) => {
    if (!calculations || calculations.length === 0) {
      return (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          No course calculations available.
        </p>
      );
    }

    return (
      <div className="space-y-3">
        {calculations.map((calc, index) => (
          <div
            key={`${calc.module_id || "module"}-${index}`}
            className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 p-2"
          >
            <p className="text-xs font-semibold text-gray-700 dark:text-gray-200 mb-2">
              {calc.title_original || calc.module_id || `Module ${index + 1}`}
            </p>
            <div className="space-y-2">
              {[
                { label: "ECTS Credits", value: calc.credits_calculation },
                { label: "TUM Grade", value: calc.grade_calculation },
              ].map(({ label, value }) => (
                <div key={label}>{renderCalculationBlock(label, value)}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderSubmissions = (items: StudentSubmission[]) =>
    [...items]
      .sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() -
          new Date(a.submittedAt).getTime()
      )
      .map((sub) => (
        <div
          key={sub.id}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700"
        >
          <button
            onClick={() => onToggleSubmission(sub.id)}
            className="w-full flex justify-between items-center p-4 text-left gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors rounded-t-xl"
          >
            <div className="flex-grow">
              <p className="font-bold text-lg text-gray-900 dark:text-white">
                {formatStudentName(sub.personalInfo)}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Matric. No: {sub.personalInfo.matriculationNo} &bull; Submitted:{" "}
                {new Date(sub.submittedAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-4 flex-shrink-0 w-48">
              <SubmissionProgressBar recognitions={sub.recognitions} />
            </div>
            <ChevronDownIcon
              className={`w-6 h-6 transition-transform flex-shrink-0 text-gray-500 ${
                activeSubmissionId === sub.id ? "rotate-180" : ""
              }`}
            />
          </button>
          {activeSubmissionId === sub.id && (
            <div className="p-4 border-t border-gray-200 dark:border-gray-600 space-y-4 bg-gray-50/50 dark:bg-gray-900/30 rounded-b-xl">
              {sub.recognitions.map((rec) => (
                <div
                  key={rec.id}
                  className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm"
                >
                  <div
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    onClick={(e) => onToggleRecognition(rec.id, e)}
                  >
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">
                        {rec.tumCourse.title || "Untitled Course"}
                        <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                          ({rec.tumCourse.moduleNo || "No No."})
                        </span>
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">
                        Mapped from:{" "}
                        {rec.oldCourses.map((c) => c.title).join(", ") ||
                          "Unknown"}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="w-48 sm:w-64">
                        <StatusStepper
                          status={rec.status}
                          finalized={rec.finalized}
                          variant="staff"
                          bare
                        />
                      </div>
                      <ChevronDownIcon
                        className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${
                          expandedRecognitionIds.has(rec.id)
                            ? "rotate-180"
                            : ""
                        }`}
                      />
                    </div>
                  </div>

                  {expandedRecognitionIds.has(rec.id) && (
                    <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/20">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                        <div className="md:col-span-2 space-y-4">
                          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                            <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                              Previous Course Details
                            </h4>
                            <ul className="space-y-3">
                                    {rec.oldCourses.map((oc) => (
                                      <li
                                        key={oc.id}
                                        className="pb-2 border-b border-gray-100 dark:border-gray-700 last:border-0 last:pb-0"
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            downloadCourseDocument(oc)
                                          }
                                          disabled={!oc.documentUpload?.fileBase64}
                                          className="w-full flex flex-col sm:flex-row sm:justify-between sm:items-center text-left text-sm text-gray-700 dark:text-gray-300 hover:text-blue-700 dark:hover:text-blue-300 disabled:cursor-not-allowed disabled:hover:text-gray-700"
                                        >
                                          <span className="font-semibold">
                                            {oc.title}
                                          </span>
                                          <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 sm:mt-0">
                                            {oc.moduleNo} | {oc.credits} Credits
                                            | Grade: {oc.originalGrade}
                                          </span>
                                        </button>
                                      </li>
                                    ))}
                            </ul>
                          </div>

                          {rec.evaluation && (
                          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800/50">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                              <span className="font-bold block mb-2">
                                AI Reasoning:
                              </span>
                              {rec.evaluation.reasoning}
                            </p>
                          </div>
                        )}
                        </div>

                        <div className="flex flex-col gap-4">
                          <div className="flex flex-col items-center justify-center bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                              Similarity
                            </span>
                          {rec.evaluation ? (
                            <div className="flex flex-col items-center gap-2">
                              <SimilarityCircle score={rec.evaluation.match_probability} />
                              <div
                                className={`px-3 py-1 rounded-full text-xs font-bold text-white ${
                                  rec.evaluation.match_probability >= 80
                                    ? "bg-green-600"
                                    : rec.evaluation.match_probability >= 50
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                                }`}
                              >
                                {rec.evaluation.recommendation}
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">N/A</span>
                          )}

                          </div>

                          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                              Course Calculations
                            </p>
                            <div className="max-h-64 overflow-y-auto pr-1">
                              {renderModuleCalculations(
                                rec.evaluation?.module_calculations
                              )}
                            </div>
                          </div>

                          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 flex-grow">
                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                              Student Notes
                            </p>
                            <div className="p-2 bg-gray-50 dark:bg-gray-900 rounded text-xs text-gray-600 dark:text-gray-400 h-32 overflow-y-auto border border-gray-200 dark:border-gray-700 space-y-2">
                              {rec.oldCourses.map((oc, i) => (
                                <div key={oc.id}>
                                  <div className="font-bold border-b border-gray-200 dark:border-gray-700 pb-1 mb-1 text-gray-500 dark:text-gray-500">
                                    {oc.title || `Course ${i + 1}`}
                                  </div>
                                  <div className="whitespace-pre-wrap">
                                    {oc.studentNotes && oc.studentNotes.trim()
                                      ? oc.studentNotes
                                      : "-"}
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="mt-4">
                              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                                Message History
                              </p>
                              {rec.messages.length === 0 ? (
                                <p className="text-xs text-gray-500 dark:text-gray-400">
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
                            {(rec.status === SubmissionStatus.ACCEPTED ||
                              rec.status === SubmissionStatus.REJECTED) &&
                              rec.professorSubmission?.notes && (
                                <div className="mt-4">
                                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                                    Professor Decision
                                  </p>
                                  <div className="text-xs text-gray-700 dark:text-gray-300">
                                    <span className="font-semibold">
                                      {rec.status}
                                    </span>
                                    : {rec.professorSubmission.notes}
                                  </div>
                                </div>
                              )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Notes
                          </label>
                          <textarea
                            placeholder="Add notes for student or staff..."
                            value={rec.notes || ""}
                            onChange={(e) =>
                              onNotesChange(sub.id, rec.id, e.target.value)
                            }
                            className="w-full p-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm transition-colors resize-y min-h-[80px]"
                          />
                        </div>
                      </div>
                      <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                        {rec.status === SubmissionStatus.ACCEPTED ||
                        rec.status === SubmissionStatus.REJECTED ? (
                          rec.finalized ? (
                            <div className="w-full px-4 py-2 text-sm font-medium text-center text-gray-600 bg-gray-100 rounded-lg">
                              Finalized
                            </div>
                          ) : (
                            <button
                              onClick={() =>
                                onOpenFinalizeModal({
                                  submissionId: sub.id,
                                  recognitionId: rec.id,
                                  text: rec.professorSubmission?.notes || "",
                                })
                              }
                              className="w-full px-4 py-3 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors"
                            >
                              Finalize submission
                            </button>
                          )
                        ) : (
                          <div className="flex flex-row gap-2 sm:gap-3">
                            <button
                              onClick={() =>
                                onOpenStudentMessageModal({
                                  submissionId: sub.id,
                                  recognitionId: rec.id,
                                  text: "",
                                })
                              }
                              className="w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                            >
                              Message to Student
                            </button>
                            <button
                              onClick={() =>
                                onOpenProfModal({
                                  submissionId: sub.id,
                                  recognitionId: rec.id,
                                  text: rec.notes || "",
                                })
                              }
                              className="w-full px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
                            >
                              Submit to Professor{" "}
                              {rec.tumCourse.professorName
                                ? `(${rec.tumCourse.professorName})`
                                : ""}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">
                  Student Documents
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    onClick={() =>
                      onDownloadDocument(sub.gradeTranscript, "GradeTranscript")
                    }
                    disabled={!sub.gradeTranscript?.fileBase64}
                    className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    Download Grade Transcript
                  </button>
                  <button
                    onClick={() =>
                      onDownloadDocument(sub.gradingSystem, "GradingSystem")
                    }
                    disabled={!sub.gradingSystem?.fileBase64}
                    className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    Download Grading System
                  </button>
                  <button
                    onClick={() =>
                      onDownloadDocument(sub.creditSystem, "CreditSystem")
                    }
                    disabled={!sub.creditSystem?.fileBase64}
                    className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    Download Credit System
                  </button>
                </div>
                {sub.additionalNotes && (
                  <div className="mt-3 text-sm text-gray-700 dark:text-gray-300">
                    <span className="font-semibold">Additional Notes:</span>{" "}
                    {sub.additionalNotes}
                  </div>
                )}
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">
                  Document Translations
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 dark:bg-gray-900/40 rounded-lg border border-gray-200 dark:border-gray-700">
                    <h5 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                      Credit System Translation
                    </h5>
                    {sub.creditSystemTranslation ? (
                      <div className="max-h-64 overflow-y-auto pr-1 space-y-2 text-xs text-gray-700 dark:text-gray-300">
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                          {sub.creditSystemTranslation.summary}
                        </p>
                        <div className="rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-1 font-mono text-[11px] text-gray-600 dark:text-gray-300">
                          {sub.creditSystemTranslation.ects_formula}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                            Calculation Steps
                          </p>
                          {renderCalculationSteps(
                            sub.creditSystemTranslation.calculation_steps
                          )}
                        </div>
                        {sub.creditSystemTranslation.assumptions &&
                          sub.creditSystemTranslation.assumptions.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                                Assumptions
                              </p>
                              <ul className="list-disc list-inside space-y-1 text-xs text-gray-700 dark:text-gray-300">
                                {sub.creditSystemTranslation.assumptions.map(
                                  (assumption, index) => (
                                    <li key={`${assumption}-${index}`}>
                                      {assumption}
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        No credit system translation available.
                      </p>
                    )}
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-900/40 rounded-lg border border-gray-200 dark:border-gray-700">
                    <h5 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                      Grading System Translation
                    </h5>
                    {sub.gradingSystemTranslation ? (
                      <div className="max-h-64 overflow-y-auto pr-1 space-y-2 text-xs text-gray-700 dark:text-gray-300">
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                          {sub.gradingSystemTranslation.summary}
                        </p>
                        <div className="rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-1 font-mono text-[11px] text-gray-600 dark:text-gray-300">
                          {sub.gradingSystemTranslation.tum_formula}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                            Calculation Steps
                          </p>
                          {renderCalculationSteps(
                            sub.gradingSystemTranslation.calculation_steps
                          )}
                        </div>
                        {sub.gradingSystemTranslation.assumptions &&
                          sub.gradingSystemTranslation.assumptions.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                                Assumptions
                              </p>
                              <ul className="list-disc list-inside space-y-1 text-xs text-gray-700 dark:text-gray-300">
                                {sub.gradingSystemTranslation.assumptions.map(
                                  (assumption, index) => (
                                    <li key={`${assumption}-${index}`}>
                                      {assumption}
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        No grading system translation available.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8">
        <Header
          title="Course Recognition Dashboard"
          subtitle="Review and manage student course recognition submissions."
        />
        <main className="max-w-5xl mx-auto">
          <div className="space-y-6">
            {error && <p className="text-red-600">{error}</p>}
            {isLoading && (
              <p className="text-gray-500 dark:text-gray-400">
                Loading submissions...
              </p>
            )}
            {!isLoading && submissions.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400">
                No submissions yet.
              </p>
            ) : null}

            <div className="space-y-4">
              <button
                onClick={() => setShowActive((prev) => !prev)}
                className="w-full flex items-center justify-between text-left"
              >
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                  Student Submissions ({activeSubmissions.length})
                </h2>
                <ChevronDownIcon
                  className={`w-6 h-6 text-gray-500 transition-transform ${
                    showActive ? "rotate-180" : ""
                  }`}
                />
              </button>
              {showActive && (
                <>
                  {!isLoading && submissions.length > 0 && activeSubmissions.length === 0 ? (
                    <p className="text-gray-500 dark:text-gray-400">
                      No active submissions.
                    </p>
                  ) : null}
                  {renderSubmissions(activeSubmissions)}
                </>
              )}
            </div>

            <div className="space-y-4">
              <button
                onClick={() => setShowArchive((prev) => !prev)}
                className="w-full flex items-center justify-between text-left"
              >
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                  Archive ({archivedSubmissions.length})
                </h2>
                <ChevronDownIcon
                  className={`w-6 h-6 text-gray-500 transition-transform ${
                    showArchive ? "rotate-180" : ""
                  }`}
                />
              </button>
              {showArchive && (
                <>
                  {!isLoading && submissions.length > 0 && archivedSubmissions.length === 0 ? (
                    <p className="text-gray-500 dark:text-gray-400">
                      No archived submissions.
                    </p>
                  ) : null}
                  {renderSubmissions(archivedSubmissions)}
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdministrativeViewLayout;
