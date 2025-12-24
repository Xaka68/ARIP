import {
  Evaluation,
  MessageEntry,
  RecognitionGroup,
  StudentSubmission,
  TUMModule,
} from "../types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Request failed");
  }

  return response.json() as Promise<T>;
}

export const api = {
  fetchModules: () => request<TUMModule[]>("/api/modules"),
  createSubmission: (payload: {
    personalInfo: StudentSubmission["personalInfo"];
    recognitions: RecognitionGroup[];
    gradeTranscript: StudentSubmission["gradeTranscript"];
    gradingSystem: StudentSubmission["gradingSystem"];
    creditSystem: StudentSubmission["creditSystem"];
    additionalNotes?: string;
  }) =>
    request<StudentSubmission>("/api/submissions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  fetchSubmissions: () => request<StudentSubmission[]>("/api/submissions"),
  updateRecognition: (
    submissionId: string,
    recognitionId: string,
    payload: Partial<
      Pick<
        RecognitionGroup,
        "status" 
        | "finalized" 
        | "notes" 
        | "evaluation" 
        | "professorSubmission"
      >
    > & {
      message?: MessageEntry;
    }
  ) =>
    request<StudentSubmission>(
      `/api/submissions/${submissionId}/recognitions/${recognitionId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
  compareCourses: (payload: {
    tumModuleId: string;
    rawTextExternalModules: string[];
  }) =>
    request<Evaluation>("/api/ai/compare", {
      method: "POST",
      body: JSON.stringify({
        tum_module_id: payload.tumModuleId,
        raw_text_external_modules: payload.rawTextExternalModules,
      }),
    }),
  extractCourseText: (payload: { externalModuleDocument: string; mimeType: string }) =>
    request<{ raw_text_external_module: string }>("/api/extract", {
      method: "POST",
      body: JSON.stringify({
        external_module_document: payload.externalModuleDocument,
        mime_type: payload.mimeType,
      }),
    }),
};
