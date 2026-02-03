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
  mimeType?: string;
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
  evaluation?: Evaluation;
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
  gradingSystemTranslation?: GradingSystemTranslation;
  creditSystemTranslation?: CreditSystemTranslation;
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
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  role: UserRole;
  matriculation_number?: string | null;
  modules_responsible_for?: string[];
  is_active: boolean;
  created_at?: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface StudentRegistration {
  first_name: string;
  last_name: string;
  matriculation_number: string;
  email?: string;
  password: string;
  role: "student";
}

export interface WorkloadComparison {
  status: string;
  details: string;
}

export interface GapAnalysis {
  covered: string[];
  partially_covered: string[];
  not_covered: string[];
}

export interface MasteryData {
  domain: string;
  score: number;
  justification: string;
}

export interface DynamicAnalysis {
  mastery_map: MasteryData[];
  key_insight: string;
  critical_deviation: string;
}

export interface Evaluation {
  match_probability: number;
  recommendation: string;
  reasoning: string;
  gap_analysis: GapAnalysis;
  workload_comparison: WorkloadComparison;
  mastery_map?: MasteryData[];
  module_calculations?: ModuleCalculationSummary[];
}

export interface CreditSystemTranslation {
  summary: string;
  ects_formula: string;
  calculation_steps: string[];
  assumptions?: string[];
}

export interface GradingSystemTranslation {
  summary: string;
  tum_formula: string;
  calculation_steps: string[];
  assumptions?: string[];
}

export interface CalculationDetails {
  formula: string;
  steps: string[];
  result?: string | number;
  assumptions?: string[];
}

export interface ModuleCalculationSummary {
  module_id?: string;
  title_original?: string;
  credits_calculation?: CalculationDetails;
  grade_calculation?: CalculationDetails;
}

export interface ComparisonResult {
  evaluation: Evaluation;
}

export interface ModuleSuggestion {
  module_id: string;
  title: string;
  similarity_score: number;
  brief_description?: string;
  keywords?: string[];
  credits?: number;
  level?: string;
}

export interface ModuleSuggestionsResponse {
  suggestions: ModuleSuggestion[];
}
