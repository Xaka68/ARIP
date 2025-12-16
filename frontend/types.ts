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
  studentNotes?: string;
  professorName?: string | null;
  professorId?: string | null;
}

export interface DocumentUpload {
  fileName: string;
  fileBase64: string;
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
  notes?: string;
  studentMessage?: string;
  professorRequestMessage?: string;
  professorSubmission?: {
    professorName?: string | null;
    professorId?: string | null;
    notes?: string | null;
    submittedAt?: string;
  };
  additionalDocuments?: DocumentUpload[];
  studentResponse?: string;
  studentResponses?: string[];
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
