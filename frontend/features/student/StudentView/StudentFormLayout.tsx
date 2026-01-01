import React from "react";
import Header from "../../../components/layout/Header";
import {
  DocumentUpload,
  PersonalInfo,
  RecognitionGroup,
  TUMModule,
} from "../../../types";
import PersonalInfoForm from "../PersonalInfoForm";
import CourseRecognitionForm from "../CourseRecognitionForm";
import DocumentUploadField from "./DocumentUploadField";
import StudentFooterSubmit from "./StudentFooterSubmit";
import { SegmentedToggle } from "../../../components/common/SegmentedToggleOption";
import { AcademicCapIcon, ClipboardCheckIcon, UserIcon } from "../../../components/common/Icons";

type DocType = "gradeTranscript" | "gradingSystem" | "creditSystem";

const STUDENT_DOC_OPTIONS = [
  { value: "gradeTranscript", label: "Grade Transcript", icon: <UserIcon className="w-5 h-5" /> },
  { value: "gradingSystem", label: "Grading System", icon: <ClipboardCheckIcon className="w-5 h-5" /> },
  { value: "creditSystem", label: "Credit System", icon: <AcademicCapIcon className="w-5 h-5" /> },
];

interface StudentFormLayoutProps {
  personalInfo: PersonalInfo;
  setPersonalInfo: React.Dispatch<React.SetStateAction<PersonalInfo>>;
  recognitions: RecognitionGroup[];
  setRecognitions: React.Dispatch<React.SetStateAction<RecognitionGroup[]>>;
  tumModules: TUMModule[];
  gradeTranscript: DocumentUpload | null;
  gradingSystem: DocumentUpload | null;
  creditSystem: DocumentUpload | null;
  additionalNotes: string;
  setAdditionalNotes: React.Dispatch<React.SetStateAction<string>>;
  setGradeTranscript: React.Dispatch<
    React.SetStateAction<DocumentUpload | null>
  >;
  setGradingSystem: React.Dispatch<React.SetStateAction<DocumentUpload | null>>;
  setCreditSystem: React.Dispatch<React.SetStateAction<DocumentUpload | null>>;
  progress: number;
  isSubmitting: boolean;
  submitDisabled: boolean;
  processingIndex: number;
  processingTotal: number;
  onSubmit: () => void;
  onGoToSubmissions: () => void;
}






const StudentFormLayout: React.FC<StudentFormLayoutProps> = ({
  personalInfo,
  setPersonalInfo,
  recognitions,
  setRecognitions,
  tumModules,
  gradeTranscript,
  gradingSystem,
  creditSystem,
  additionalNotes,
  setAdditionalNotes,
  setGradeTranscript,
  setGradingSystem,
  setCreditSystem,
  progress,
  isSubmitting,
  submitDisabled,
  processingIndex,
  processingTotal,
  onSubmit,
  onGoToSubmissions,
}) => {
  const [selectedDocType, setSelectedDocType] = React.useState<DocType>("gradeTranscript");

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8">
        <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pt-2 pb-4 bg-white/95 dark:bg-gray-800/95 backdrop-blur border-b border-gray-200 dark:border-gray-700 rounded-t-2xl">
          <Header
            title="Course Recognition Assistant"
            progress={progress}
            className="mb-4"
          />
          <p className="mt-2 text-center text-xs italic text-gray-600 dark:text-gray-400">
            Do you already have a submission?{" "}
            <button
              type="button"
              onClick={onGoToSubmissions}
              className="text-blue-600 dark:text-blue-300 hover:underline font-semibold italic"
            >
              Click here
            </button>{" "}
            to track its progress.
          </p>
        </div>
        <main className="pt-6">
          <>
            <PersonalInfoForm
              personalInfo={personalInfo}
              setPersonalInfo={setPersonalInfo}
            />
            <CourseRecognitionForm
              recognitions={recognitions}
              setRecognitions={setRecognitions}
              tumModules={tumModules}
            />
            <section className="mt-10 space-y-8">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                3. Supporting Documents
              </h2>
              <div className="mb-6">
                <SegmentedToggle
                  options={STUDENT_DOC_OPTIONS}
                  value={selectedDocType}
                  onChange={setSelectedDocType}
                />
              </div>
              {selectedDocType === "gradeTranscript" && (
                <DocumentUploadField
                  label="Grade Transcript Document"
                  description="Upload an official PDF of your grade transcript."
                  value={gradeTranscript}
                  onChange={setGradeTranscript}
                />
              )}
              {selectedDocType === "gradingSystem" && (
                <DocumentUploadField
                  label="Grading System Document"
                  description="Upload an official PDF that explains your university's grading scheme."
                  value={gradingSystem}
                  onChange={setGradingSystem}
                />
              )}
              {selectedDocType === "creditSystem" && (
                <DocumentUploadField
                  label="Credit System Document"
                  description="Upload an official PDF that explains your university's credit system."
                  value={creditSystem}
                  onChange={setCreditSystem}
                />
              )}
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                  4. Additional Notes
                </h2>
                <textarea
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Provide any extra context or clarifications."
                  className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm resize-y min-h-[120px]"
                />
              </div>
            </section>
          </>
        </main>
      </div>
      <StudentFooterSubmit
        disabled={submitDisabled}
        isSubmitting={isSubmitting}
        processingIndex={processingIndex}
        processingTotal={processingTotal}
        recognitionsCount={recognitions.length}
        onSubmit={onSubmit}
      />
    </div>
  );
};

export default StudentFormLayout;
