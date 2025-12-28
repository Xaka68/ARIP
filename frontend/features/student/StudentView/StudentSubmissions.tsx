import React, { useEffect, useState } from "react";
import {
  AuthUser,
  DocumentUpload,
  StudentSubmission,
  SubmissionStatus,
} from "../../../types";
import { api } from "../../../services/api";
import {
  ChevronDownIcon,
  DownloadIcon,
} from "../../../components/common/Icons";
import StatusStepper from "../../../components/common/StatusStepper";
import { fileToBase64 } from "../../../utils/fileUtils";

interface StudentSubmissionsProps {
  authUser: AuthUser | null;
  onRequireLogin: () => void;
  onBackToNew: () => void;
}

const downloadDocument = (
  doc: StudentSubmission["gradeTranscript"],
  fallback: string
) => {
  if (!doc?.fileBase64) return;
  const link = document.createElement("a");
  link.href = `data:application/pdf;base64,${doc.fileBase64}`;
  link.download = doc.fileName || `${fallback}.pdf`;
  link.click();
};

const getSummaryLabel = (recognitions: StudentSubmission["recognitions"]) => {
  if (recognitions.length === 0) return "In progress";
  const allFinalized = recognitions.every((rec) => rec.finalized);
  if (!allFinalized) return "In progress";
  const allAccepted = recognitions.every(
    (rec) => rec.status === SubmissionStatus.ACCEPTED
  );
  if (allAccepted) return "Accepted";
  const anyRejected = recognitions.some(
    (rec) => rec.status === SubmissionStatus.REJECTED
  );
  return anyRejected ? "Rejected" : "Finalized";
};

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

const StudentSubmissions: React.FC<StudentSubmissionsProps> = ({
  authUser,
  onRequireLogin,
  onBackToNew,
}) => {
  const [subs, setSubs] = useState<StudentSubmission[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [responseText, setResponseText] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!authUser) return;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const all = await api.fetchSubmissions();
        const identifier = authUser.emailOrMatriculation.toLowerCase();
        const filtered = all.filter(
          (s) =>
            s.personalInfo.email?.toLowerCase() === identifier ||
            s.personalInfo.matriculationNo?.toLowerCase() === identifier
        );
        setSubs(filtered);
      } catch (err) {
        console.error(err);
        setError("Unable to load your submissions.");
      } finally {
        setLoading(false);
      }
    })();
  }, [authUser]);

  const submitResponse = async (
    submissionId: string,
    recognitionId: string
  ) => {
    const key = `${submissionId}-${recognitionId}`;
    const text = responseText[key] || "";
    try {
      setUploading((prev) => ({ ...prev, [key]: true }));
      const updatedDocs = pendingDocs[key] || [];
      const payload = {
        status: SubmissionStatus.SUBMITTED,
        message: {
          sender: "student",
          text,
          createdAt: new Date().toISOString(),
          attachments: updatedDocs,
        },
      };
      const updated = await api.updateRecognition(
        submissionId,
        recognitionId,
        payload
      );
      setSubs((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setResponseText((prev) => ({ ...prev, [key]: "" }));
      setPendingDocs((prev) => ({ ...prev, [key]: [] }));
    } catch (err) {
      console.error(err);
      alert("Failed to send response.");
    } finally {
      setUploading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const [pendingDocs, setPendingDocs] = useState<
    Record<string, DocumentUpload[]>
  >({});

  const handleSelectDocs = async (
    submissionId: string,
    recognitionId: string,
    files: File[]
  ) => {
    const key = `${submissionId}-${recognitionId}`;
    try {
      setUploading((prev) => ({ ...prev, [key]: true }));
      const converted: DocumentUpload[] = [];
      for (const file of files) {
        const fileBase64 = await fileToBase64(file);
        converted.push({ fileName: file.name, fileBase64, mimeType: file.type });
      }
      setPendingDocs((prev) => ({
        ...prev,
        [key]: [...(prev[key] || []), ...converted],
      }));
    } catch (err) {
      console.error(err);
      alert("Failed to read selected files.");
    } finally {
      setUploading((prev) => ({ ...prev, [key]: false }));
    }
  };

  if (!authUser) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
        <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
          Please log in to view your submissions.
        </p>
        <button
          onClick={onRequireLogin}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              My Submissions
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Track the progress of your course recognition requests.
            </p>
          </div>
          <button
            onClick={onBackToNew}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
          >
            New Course Recognition
          </button>
        </div>
        {loading && (
          <p className="text-gray-600 dark:text-gray-300">
            Loading your submissions...
          </p>
        )}
        {error && <p className="text-red-600">{error}</p>}
        {!loading && subs.length === 0 && (
          <p className="text-gray-600 dark:text-gray-300">
            No submissions found for this account.
          </p>
        )}
        {subs.map((sub) => (
          <div
            key={sub.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-200 dark:border-gray-700"
          >
            <button
              onClick={() => setActiveId(activeId === sub.id ? null : sub.id)}
              className="w-full flex justify-between items-center p-4 text-left gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors rounded-t-xl"
            >
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  Submission {new Date(sub.submittedAt).toLocaleDateString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Status:{" "}
                  {getSummaryLabel(sub.recognitions)}
                </p>
              </div>
              <ChevronDownIcon
                className={`w-5 h-5 text-gray-500 transition-transform ${
                  activeId === sub.id ? "rotate-180" : ""
                }`}
              />
            </button>
            {activeId === sub.id && (
              <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Course Mappings
                  </h4>
                  <div className="space-y-3">
                    {sub.recognitions.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-3 bg-gray-50 dark:bg-gray-900/40 rounded border border-gray-200 dark:border-gray-700"
                        >
                          <div className="flex justify-between items-center">
                            <div>
                              <div className="font-semibold text-gray-800 dark:text-gray-100">
                                {rec.tumCourse.title}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {rec.tumCourse.moduleNo} •{" "}
                                {rec.tumCourse.credits} ECTS
                              </div>
                            </div>
                            <div className="w-50">
                              <StatusStepper
                                status={rec.status}
                                finalized={rec.finalized}
                                variant="student"
                                bare
                              />
                            </div>
                          </div>
                          <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                            <strong>Previous courses:</strong>{" "}
                            {rec.oldCourses.map((o) => o.title).join(", ")}
                          </div>
                          <div className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                            <strong>Your notes:</strong>{" "}
                            {rec.oldCourses
                              .map((o) => o.studentNotes)
                              .filter(Boolean)
                              .join(" • ") || "—"}
                          </div>
                          <div className="mt-3">
                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Message history
                            </p>
                            {rec.messages.length === 0 ? (
                              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                No messages yet.
                              </p>
                            ) : (
                              <div className="mt-2 max-h-48 overflow-y-auto pr-1 space-y-2 text-xs text-gray-700 dark:text-gray-300">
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
                                                className="text-xs text-blue-600 dark:text-blue-300 underline"
                                              >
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
                          {rec.status === SubmissionStatus.NEEDS_INFO && (
                            <div className="mt-3 space-y-2">
                              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-100">
                                Your Response:
                              </label>
                              <textarea
                                value={responseText[`${sub.id}-${rec.id}`] || ""}
                                onChange={(e) =>
                                  setResponseText((prev) => ({
                                    ...prev,
                                    [`${sub.id}-${rec.id}`]: e.target.value,
                                  }))
                                }
                                className="w-full p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md text-sm resize-y min-h-[80px]"
                                placeholder="Provide more information..."
                              />
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-3">
                                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-white bg-blue-600 rounded-md cursor-pointer hover:bg-blue-700">
                                    Upload PDF(s)
                                    <input
                                      type="file"
                                      accept="application/pdf"
                                      multiple
                                      className="hidden"
                                      onChange={(e) => {
                                        const files = e.target.files
                                          ? (Array.from(e.target.files) as File[])
                                          : [];
                                        if (files.length)
                                          handleSelectDocs(
                                            sub.id,
                                            rec.id,
                                            files
                                          );
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                  <button
                                    onClick={() => submitResponse(sub.id, rec.id)}
                                    disabled={uploading[`${sub.id}-${rec.id}`]}
                                    className="px-3 py-2 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:bg-gray-400"
                                  >
                                    {uploading[`${sub.id}-${rec.id}`]
                                      ? "Sending..."
                                      : "Send response"}
                                  </button>
                                </div>
                                {pendingDocs[`${sub.id}-${rec.id}`] &&
                                  pendingDocs[`${sub.id}-${rec.id}`].length >
                                    0 && (
                                    <div className="flex flex-wrap gap-2 text-xs text-gray-600 dark:text-gray-300">
                                      <strong className="mr-2">
                                        To upload:
                                      </strong>
                                      {pendingDocs[`${sub.id}-${rec.id}`].map(
                                        (doc, idx) => (
                                          <span
                                            key={`${doc.fileName}-${idx}`}
                                            className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded"
                                          >
                                            {doc.fileName}
                                          </span>
                                        )
                                      )}
                                    </div>
                                  )}
                              </div>
                            </div>
                          )}
                        </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Your Documents
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <button
                      onClick={() =>
                        downloadDocument(sub.gradeTranscript, "GradeTranscript")
                      }
                      disabled={!sub.gradeTranscript?.fileBase64}
                      className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      <DownloadIcon className="w-4 h-4" /> Grade Transcript
                    </button>
                    <button
                      onClick={() =>
                        downloadDocument(sub.gradingSystem, "GradingSystem")
                      }
                      disabled={!sub.gradingSystem?.fileBase64}
                      className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      <DownloadIcon className="w-4 h-4" /> Grading System
                    </button>
                    <button
                      onClick={() =>
                        downloadDocument(sub.creditSystem, "CreditSystem")
                      }
                      disabled={!sub.creditSystem?.fileBase64}
                      className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      <DownloadIcon className="w-4 h-4" /> Credit System
                    </button>
                  </div>
                </div>

                {sub.additionalNotes && (
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    <strong>Additional notes:</strong> {sub.additionalNotes}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default StudentSubmissions;
