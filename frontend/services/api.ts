import { RecognitionGroup, StudentSubmission, TUMModule } from "../types";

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
        | "status"
        | "notes"
        | "analysis"
        | "studentMessage"
        | "professorRequestMessage"
        | "professorSubmission"
        | "additionalDocuments"
        | "studentResponse"
      >
    >
  ) =>
    request<StudentSubmission>(
      `/api/submissions/${submissionId}/recognitions/${recognitionId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
  compareCourses: (payload: {
    targetModuleId: string;
    courseDocuments: string[];
  }) =>
    request<{ analysis: string; similarityScore: number }>("/api/ai/compare", {
      method: "POST",
      body: JSON.stringify({
        targetModuleId: payload.targetModuleId,
        courseDocuments: payload.courseDocuments,
      }),
    }),
  extractCourseText: (payload: { fileBase64: string; mimeType: string }) =>
    request<{ text: string }>("/api/ai/extract", {
      method: "POST",
      body: JSON.stringify({
        fileBase64: payload.fileBase64,
        mimeType: payload.mimeType,
      }),
    }),
};
