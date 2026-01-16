import React, { useState, useEffect } from "react";
import {
  MessageEntry,
  RecognitionGroup,
  StudentSubmission,
  SubmissionStatus,
} from "../../../types";
import Modal from "../../../components/common/Modal";
import { api } from "../../../services/api";
import AdministrativeViewLayout from "./AdministrativeViewLayout";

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

const AdministrativeView: React.FC = () => {
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(
    null
  );
  const [expandedRecognitionIds, setExpandedRecognitionIds] = useState<
    Set<string>
  >(new Set());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [studentMessageModal, setStudentMessageModal] = useState<{
    submissionId: string;
    recognitionId: string;
    text: string;
  } | null>(null);
  const [profModal, setProfModal] = useState<{
    submissionId: string;
    recognitionId: string;
    text: string;
  } | null>(null);
  const [finalizeModal, setFinalizeModal] = useState<{
    submissionId: string;
    recognitionId: string;
    status: SubmissionStatus;
    text: string;
  } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await api.fetchSubmissions();
        setSubmissions(data);
      } catch (err) {
        console.error("Failed to load submissions", err);
        setError("Unable to load submissions from the server.");
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    setExpandedRecognitionIds(new Set());
  }, [activeSubmissionId]);

  const syncSubmission = (updated: StudentSubmission) => {
    setSubmissions((prev) =>
      prev.map((sub) => (sub.id === updated.id ? updated : sub))
    );
  };

  const updateRecognitionLocal = (
    submissionId: string,
    recognitionId: string,
    patch: Partial<RecognitionGroup>,
    message?: MessageEntry
  ) => {
    setSubmissions((prev) =>
      prev.map((sub) => {
        if (sub.id !== submissionId) return sub;
        return {
          ...sub,
          recognitions: sub.recognitions.map((rec) =>
            rec.id === recognitionId
              ? {
                  ...rec,
                  ...patch,
                  messages: message
                    ? [...rec.messages, message]
                    : rec.messages,
                }
              : rec
          ),
        };
      })
    );
  };

  const handleNotesChange = async (
    submissionId: string,
    recognitionId: string,
    newNotes: string
  ) => {
    const snapshot = JSON.parse(
      JSON.stringify(submissions)
    ) as StudentSubmission[];
    updateRecognitionLocal(submissionId, recognitionId, { notes: newNotes });
    try {
      const updated = await api.updateRecognition(submissionId, recognitionId, {
        notes: newNotes,
      });
      syncSubmission(updated);
    } catch (err) {
      console.error("Failed to update notes", err);
      alert("Failed to save notes. Please try again.");
      setSubmissions(snapshot);
    }
  };

  const handleStudentMessageSend = async () => {
    if (!studentMessageModal) return;
    const { submissionId, recognitionId, text } = studentMessageModal;
    const snapshot = JSON.parse(
      JSON.stringify(submissions)
    ) as StudentSubmission[];
    const message: MessageEntry = {
      sender: "admin",
      text,
      createdAt: new Date().toISOString(),
    };
    updateRecognitionLocal(
      submissionId,
      recognitionId,
      {
        status: SubmissionStatus.NEEDS_INFO,
        finalized: false,
      },
      message
    );
    try {
      const updated = await api.updateRecognition(submissionId, recognitionId, {
        status: SubmissionStatus.NEEDS_INFO,
        finalized: false,
        message,
      });
      syncSubmission(updated);
      setStudentMessageModal(null);
    } catch (err) {
      console.error("Failed to send message", err);
      alert("Failed to send message. Please try again.");
      setSubmissions(snapshot);
    }
  };

  const handleProfessorSubmit = async () => {
    if (!profModal) return;
    const { submissionId, recognitionId, text } = profModal;
    const snapshot = JSON.parse(
      JSON.stringify(submissions)
    ) as StudentSubmission[];
    const rec = submissions
      .find((s) => s.id === submissionId)
      ?.recognitions.find((r) => r.id === recognitionId);
    const professorName = rec?.tumCourse.professorName || "Professor";
    const payload = {
      professorSubmission: {
        professorName,
        professorId: rec?.tumCourse.professorId || undefined,
        notes: text,
        submittedAt: new Date().toISOString(),
      },
      status: SubmissionStatus.IN_REVIEW,
      finalized: false,
    };
    updateRecognitionLocal(submissionId, recognitionId, {
      professorSubmission: payload.professorSubmission,
      status: SubmissionStatus.IN_REVIEW,
      finalized: false,
    });
    try {
      const updated = await api.updateRecognition(
        submissionId,
        recognitionId,
        payload
      );
      syncSubmission(updated);
      setProfModal(null);
    } catch (err) {
      console.error("Failed to submit to professor", err);
      alert("Failed to submit to professor. Please try again.");
      setSubmissions(snapshot);
    }
  };

  const handleFinalizeSubmission = async () => {
    if (!finalizeModal) return;
    const { submissionId, recognitionId, status, text } = finalizeModal;
    const snapshot = JSON.parse(
      JSON.stringify(submissions)
    ) as StudentSubmission[];
    const message: MessageEntry = {
      sender: "admin",
      text,
      createdAt: new Date().toISOString(),
    };
    updateRecognitionLocal(
      submissionId,
      recognitionId,
      {
        status,
        finalized: true,
      },
      message
    );
    try {
      const updated = await api.updateRecognition(submissionId, recognitionId, {
        status,
        finalized: true,
        message,
      });
      syncSubmission(updated);
      setFinalizeModal(null);
    } catch (err) {
      console.error("Failed to finalize submission", err);
      alert("Failed to finalize submission. Please try again.");
      setSubmissions(snapshot);
    }
  };

  const toggleRecognition = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedRecognitionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <>
      <AdministrativeViewLayout
        submissions={submissions}
        activeSubmissionId={activeSubmissionId}
        expandedRecognitionIds={expandedRecognitionIds}
        isLoading={isLoading}
        error={error}
        onToggleSubmission={(id) =>
          setActiveSubmissionId(activeSubmissionId === id ? null : id)
        }
        onToggleRecognition={toggleRecognition}
        onNotesChange={handleNotesChange}
        onOpenStudentMessageModal={(payload) => setStudentMessageModal(payload)}
        onOpenProfModal={(payload) => setProfModal(payload)}
        onOpenFinalizeModal={(payload) => setFinalizeModal(payload)}
        onDownloadDocument={downloadDocument}
      />
      {studentMessageModal && (
        <Modal
          title="Message to Student"
          description="Ask the student for more information."
          value={studentMessageModal.text}
          onChange={(text) =>
            setStudentMessageModal({ ...studentMessageModal, text })
          }
          onClose={() => setStudentMessageModal(null)}
          onSubmit={handleStudentMessageSend}
          submitLabel="Send"
        />
      )}
      {profModal && (
        <Modal
          title="Submit to Professor"
          description="Provide context for the professor. Notes will be shared."
          value={profModal.text}
          onChange={(text) => setProfModal({ ...profModal, text })}
          onClose={() => setProfModal(null)}
          onSubmit={handleProfessorSubmit}
          submitLabel="Submit"
        />
      )}
      {finalizeModal && (
        <Modal
          title={
            finalizeModal.status === SubmissionStatus.ACCEPTED
              ? "Accept Submission"
              : "Reject Submission"
          }
          description={
            finalizeModal.status === SubmissionStatus.ACCEPTED
              ? "Send the acceptance decision to the student."
              : "Send the rejection decision to the student."
          }
          value={finalizeModal.text}
          onChange={(text) =>
            setFinalizeModal({ ...finalizeModal, text })
          }
          onClose={() => setFinalizeModal(null)}
          onSubmit={handleFinalizeSubmission}
          submitLabel={
            finalizeModal.status === SubmissionStatus.ACCEPTED
              ? "Accept"
              : "Reject"
          }
        />
      )}
    </>
  );
};

export default AdministrativeView;
