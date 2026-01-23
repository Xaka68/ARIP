import {
  CreditSystemTranslation,
  Evaluation,
  GradingSystemTranslation,
  LoginResponse,
  MessageEntry,
  RecognitionGroup,
  StudentRegistration,
  StudentSubmission,
  TUMModule,
} from "../types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

// Token management
let authToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
  if (token) {
    localStorage.setItem("auth_token", token);
  } else {
    localStorage.removeItem("auth_token");
  }
};

export const getAuthToken = (): string | null => {
  if (!authToken) {
    authToken = localStorage.getItem("auth_token");
  }
  return authToken;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers,
    ...options,
  });

  if (!response.ok) {
    let message = "Request failed";
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json().catch(() => null);
      if (data?.detail) {
        message = typeof data.detail === "string"
          ? data.detail
          : JSON.stringify(data.detail);
      } else if (data?.message) {
        message = data.message;
      } else if (data) {
        message = JSON.stringify(data);
      }
    } else {
      const text = await response.text();
      if (text) {
        message = text;
      }
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  // Authentication
  login: (identifier: string, password: string) =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),
  registerStudent: (data: StudentRegistration) =>
    request<LoginResponse>("/api/auth/register/student", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Modules
  fetchModules: () => request<TUMModule[]>("/api/modules"),

  // Submissions
  fetchMySubmissions: () => request<StudentSubmission[]>("/api/submissions/my-submissions"),
  createSubmission: (payload: {
    personalInfo: StudentSubmission["personalInfo"];
    recognitions: RecognitionGroup[];
    gradeTranscript: StudentSubmission["gradeTranscript"];
    gradingSystem: StudentSubmission["gradingSystem"];
    creditSystem: StudentSubmission["creditSystem"];
    gradingSystemTranslation?: GradingSystemTranslation;
    creditSystemTranslation?: CreditSystemTranslation;
    additionalNotes?: string;
  }) =>
    request<StudentSubmission>("/api/submissions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** 
   * Fetch all submissions. 
   * **Requires admin or professor role**. 
   * Students should use fetchMySubmissions() instead.
   */
  fetchSubmissions: () => request<StudentSubmission[]>("/api/submissions"),

  /** 
   * Update recognition status, evaluation, or add messages.
   * Admins/professors can update any field.
   * Students can only add messages to their own submissions.
   */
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
    externalModules: {
      rawText: string;
      moduleTitle?: string;
      moduleCode?: string;
      studentCredits?: string;
      studentGrade?: string;
    }[];
    creditSystemTranslation?: CreditSystemTranslation;
    gradingSystemTranslation?: GradingSystemTranslation;
  }) =>
    request<Evaluation>("/api/ai/compare", {
      method: "POST",
      body: JSON.stringify({
        tum_module_id: payload.tumModuleId,
        external_modules: payload.externalModules.map((module) => ({
          raw_text: module.rawText,
          module_title: module.moduleTitle,
          module_code: module.moduleCode,
          student_credits: module.studentCredits,
          student_grade: module.studentGrade,
        })),
        credit_system_translation: payload.creditSystemTranslation,
        grading_system_translation: payload.gradingSystemTranslation,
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
  translateCreditSystem: (payload: { documentBase64: string; mimeType: string }) =>
    request<CreditSystemTranslation>("/api/ai/system-translation/credit", {
      method: "POST",
      body: JSON.stringify({
        document_base64: payload.documentBase64,
        mime_type: payload.mimeType,
      }),
    }),
  translateGradingSystem: (payload: { documentBase64: string; mimeType: string }) =>
    request<GradingSystemTranslation>("/api/ai/system-translation/grading", {
      method: "POST",
      body: JSON.stringify({
        document_base64: payload.documentBase64,
        mime_type: payload.mimeType,
      }),
    }),
  suggestTUMModules: (rawTexts: string[]) =>
    request<{ suggestions: import("../types").ModuleSuggestion[] }>("/api/extract/suggest", {
      method: "POST",
      body: JSON.stringify({ raw_texts: rawTexts }),
    }),
};
