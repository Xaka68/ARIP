import type { TUMModule, AuthUser, StudentSubmission, PersonalInfo, RecognitionGroup, Course, DocumentUpload } from "../frontend/types";
import { SubmissionStatus } from "../frontend/types";

// IMPORTANT: adjust fields to match your real interfaces in frontend/types.ts

// Mock TUMModule data
export const fakeModules: TUMModule[] = [
  {
    id: "mod-1",
    moduleNo: "IN0001",
    title: "Introduction to Databases",
    description: "Learn the fundamentals of database design and SQL.",
    credits: 6,
    professorName: "Dr. Smith",
    professorId: "prof-1",
  },
  {
    id: "mod-2",
    moduleNo: "IN0002",
    title: "Software Engineering",
    description: "Principles of software development and project management.",
    credits: 8,
    professorName: "Prof. Johnson",
    professorId: "prof-2",
  },
];

// Mock AuthUser data
export const fakeAuthUser: AuthUser = {
  emailOrMatriculation: "fake.prof@tum.de",
  role: "professor",
};

// Mock PersonalInfo for submissions
const fakePersonalInfo: PersonalInfo = {
  firstNames: "Alice",
  lastNames: "Example",
  matriculationNo: "12345678",
  email: "alice.example@student.tum.de",
};

// Mock Course for RecognitionGroup
const fakeOldCourse: Course = {
  id: "course-1",
  moduleNo: "CS101",
  title: "Computer Science Basics",
  credits: "6",
  originalGrade: "A",
};

const fakeTUMCourse: Course = {
  id: "tum-course-1",
  moduleNo: "IN0001",
  title: "Introduction to Databases",
  credits: "6",
  professorName: "Dr. Smith",
  professorId: "fake.prof@tum.de", // Match the authUser's emailOrMatriculation
};

// Mock RecognitionGroup
const fakeRecognitionGroup: RecognitionGroup = {
  id: "rec-1",
  oldCourses: [fakeOldCourse],
  tumCourse: fakeTUMCourse,
  status: SubmissionStatus.IN_REVIEW, // Changed to IN_REVIEW to make it visible
  finalized: false,
  professorSubmission: { // Added to satisfy the filter
    professorName: "Dr. Smith",
    professorId: "fake.prof@tum.de",
    notes: "Initial review in progress",
    submittedAt: "2023-10-01T12:00:00Z",
  },
  messages: [],
};

// Mock DocumentUpload
const fakeDocumentUpload: DocumentUpload = {
  fileName: "transcript.pdf",
  fileBase64: "base64encodedstring",
  mimeType: "application/pdf",
};

// Mock StudentSubmission data
export const fakeSubmissions: StudentSubmission[] = [
  {
    id: "sub-1",
    submittedAt: "2023-10-01T10:00:00Z",
    updatedAt: "2023-10-02T10:00:00Z",
    personalInfo: fakePersonalInfo,
    recognitions: [fakeRecognitionGroup],
    gradeTranscript: fakeDocumentUpload,
    additionalNotes: "Please review my application.",
  },
];