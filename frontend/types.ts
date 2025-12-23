export interface PersonalInfo {
  firstNames: string;
  lastNames: string;
  matriculationNo: string;
  email: string;
}

export interface Course {
  id: string;
  moduleNo: string;
  title: string;
  credits: string;
  originalGrade?: string;
  documentText?: string;
  documentUpload?: DocumentUpload;
  studentNotes?: string;
  professorName?: string | null;
  professorId?: string | null;
}

export interface DocumentUpload {
  fileName: string;
  fileBase64: string;
}

export type MessageSender = "student" | "admin" | "professor";

export interface MessageEntry {
  sender: MessageSender;
  text: string;
  createdAt: string;
  attachments?: DocumentUpload[];
}

export enum SubmissionStatus {
  SUBMITTED = "Submitted",
  IN_REVIEW = "In Review",
  NEEDS_INFO = "Needs Info",
  ACCEPTED = "Accepted",
  REJECTED = "Rejected",
}

export interface RecognitionGroup {
  id: string;
  oldCourses: Course[];
  tumCourse: Course;
  analysis?: {
    analysis: string;
    similarityScore: number;
  };
  status: SubmissionStatus;
  finalized: boolean;
  notes?: string;
  professorSubmission?: {
    professorName?: string | null;
    professorId?: string | null;
    notes?: string | null;
    submittedAt?: string;
  };
  messages: MessageEntry[];
}

export interface StudentSubmission {
  id: string;
  submittedAt: string;
  updatedAt?: string;
  personalInfo: PersonalInfo;
  recognitions: RecognitionGroup[];
  gradeTranscript?: DocumentUpload;
  gradingSystem?: DocumentUpload;
  creditSystem?: DocumentUpload;
  additionalNotes?: string;
}

export interface TUMModule {
  id: string;
  moduleNo: string;
  title: string;
  description: string;
  credits: number;
  professorName?: string | null;
  professorId?: string | null;
}

export type UserRole = "student" | "admin" | "professor" | "guest";

export interface AuthUser {
  emailOrMatriculation: string;
  role: UserRole;
}

export interface Evaluation {
  match_probability: number;
  recommendation: "Approve" | "Review Required" | "Reject";
  reasoning: string;
  gap_analysis: {
    covered: string[];
    partially_covered: string[];
    not_covered: string[];
  };
  workload_comparison: {
    status: "Sufficient" | "Insufficient" | "Unclear";
    details: string;
  };
}

