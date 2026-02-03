import React, { useEffect, useState } from "react";
import {
  AuthUser,
  CreditSystemTranslation,
  DocumentUpload,
  GradingSystemTranslation,
  PersonalInfo,
  RecognitionGroup,
  SubmissionStatus,
  TUMModule,
} from "../../../types";
import { api } from "../../../services/api";
import StudentSubmissions from "./StudentSubmissions";
import StudentFormLayout from "./StudentFormLayout";
import SubmissionOverlay from "./SubmissionOverlay";

interface StudentViewProps {
  tumModules: TUMModule[];
  authUser: AuthUser | null;
  onRequestLogin: () => void;
  studentMode: "new" | "submissions";
  setStudentMode: (mode: "new" | "submissions") => void;
}

const sanitizePersonalInfo = (
  data: Partial<PersonalInfo> | null | undefined
): PersonalInfo => ({
  firstNames: data?.firstNames ?? "",
  lastNames: data?.lastNames ?? "",
  matriculationNo: data?.matriculationNo ?? "",
  email: data?.email ?? "",
});

const StudentView: React.FC<StudentViewProps> = ({
  tumModules,
  authUser,
  onRequestLogin,
  studentMode,
  setStudentMode,
}) => {
  void setStudentMode;
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    firstNames: "",
    lastNames: "",
    matriculationNo: "",
    email: "",
  });
  const [recognitions, setRecognitions] = useState<RecognitionGroup[]>([]);
  const [gradeTranscript, setGradeTranscript] = useState<DocumentUpload | null>(
    null
  );
  const [gradingSystem, setGradingSystem] = useState<DocumentUpload | null>(
    null
  );
  const [creditSystem, setCreditSystem] = useState<DocumentUpload | null>(null);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingIndex, setProcessingIndex] = useState(0);
  const [processingTotal, setProcessingTotal] = useState(0);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem("studentDraft");
      if (savedDraft) {
        const {
          personalInfo: savedPersonalInfo,
          recognitions: savedRecognitions,
          gradeTranscript: savedTranscript,
          gradingSystem: savedGrading,
          creditSystem: savedCredit,
          additionalNotes: savedNotes,
        } = JSON.parse(savedDraft);
        if (savedPersonalInfo)
          setPersonalInfo(sanitizePersonalInfo(savedPersonalInfo));
        if (savedRecognitions) setRecognitions(savedRecognitions);
        if (savedTranscript) setGradeTranscript(savedTranscript);
        if (savedGrading) setGradingSystem(savedGrading);
        if (savedCredit) setCreditSystem(savedCredit);
        if (savedNotes) setAdditionalNotes(savedNotes);
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
    }
  }, []);

  // Auto-fill personal info from authUser when logged in
  useEffect(() => {
    if (authUser && authUser.role === "student") {
      setPersonalInfo({
        firstNames: authUser.first_name,
        lastNames: authUser.last_name,
        matriculationNo: authUser.matriculation_number || "",
        email: authUser.email || "",
      });
    }
  }, [authUser]);

  useEffect(() => {
    try {
      const dataToSave = JSON.stringify({
        personalInfo,
        recognitions,
        gradeTranscript,
        gradingSystem,
        creditSystem,
        additionalNotes,
      });
      localStorage.setItem("studentDraft", dataToSave);
    } catch (error) {
      console.error("Failed to save data to localStorage", error);
    }
  }, [
    personalInfo,
    recognitions,
    gradeTranscript,
    gradingSystem,
    creditSystem,
    additionalNotes,
  ]);

  const isPersonalInfoComplete =
    personalInfo.firstNames &&
    personalInfo.lastNames &&
    personalInfo.matriculationNo &&
    personalInfo.email;
  const areRecognitionsStarted =
    recognitions.length > 0 &&
    recognitions.every(
      (r) =>
        r.tumCourse.title &&
        r.oldCourses.length > 0 &&
        r.oldCourses.every((o) => o.title)
    );
  const docsComplete = !!(gradeTranscript && gradingSystem && creditSystem);
  const completedSections = [
    isPersonalInfoComplete,
    areRecognitionsStarted,
    !!gradeTranscript,
    !!gradingSystem,
    !!creditSystem,
  ].filter(Boolean).length;
  const progress = Math.round((completedSections / 5) * 100);

  useEffect(() => {
    console.log(
      "%c-- Form Validity Check --",
      "color: blue; font-weight: bold;"
    );
    console.log(`Personal info complete: ${isPersonalInfoComplete}`);
    if (!isPersonalInfoComplete) {
      if (!personalInfo.firstNames)
        console.log("  - ❌ First name(s) is missing.");
      if (!personalInfo.lastNames)
        console.log("  - ❌ Last name(s) is missing.");
      if (!personalInfo.matriculationNo)
        console.log("  - ❌ Matriculation No. is missing.");
      if (!personalInfo.email) console.log("  - ❌ Email is missing.");
    }
    console.log(`Recognitions started & valid: ${areRecognitionsStarted}`);
    if (recognitions.length === 0) {
      console.log("  - ❌ At least one course mapping is required.");
    } else {
      recognitions.forEach((rec, index) => {
        const tumCourseValid = !!rec.tumCourse.title;
        const oldCoursesValid =
          rec.oldCourses.length > 0 && rec.oldCourses.every((o) => !!o.title);
        if (!tumCourseValid || !oldCoursesValid) {
          console.log(`  - ❌ Recognition Group ${index + 1} is incomplete:`);
          if (!tumCourseValid)
            console.log("    - Target TUM Course title is missing.");
          if (rec.oldCourses.length === 0)
            console.log("    - At least one previous course is required.");
          rec.oldCourses.forEach((oldCourse, oldIndex) => {
            if (!oldCourse.title) {
              console.log(
                `    - Previous Course ${oldIndex + 1} title is missing.`
              );
            }
          });
        }
      });
    }
    console.log(
      `Submit button disabled: ${!isPersonalInfoComplete || !areRecognitionsStarted
      }`
    );
    console.log(
      "%c-------------------------",
      "color: blue; font-weight: bold;"
    );
  }, [
    personalInfo,
    recognitions,
    isPersonalInfoComplete,
    areRecognitionsStarted,
  ]);

  const runPreliminaryAnalysis = async (
    rec: RecognitionGroup,
    idx: number,
    offset: number,
    creditTranslation: CreditSystemTranslation,
    gradingTranslation: GradingSystemTranslation
  ): Promise<RecognitionGroup> => {
    setProcessingIndex(offset + idx + 1);
    const externalModules = rec.oldCourses
      .filter((course) => course.documentText && course.documentText.trim().length > 0)
      .map((course) => ({
        rawText: course.documentText as string,
        moduleTitle: course.title,
        moduleCode: course.moduleNo,
        studentCredits: course.credits,
        studentGrade: course.originalGrade,
      }));

    if (externalModules.length === 0) {
      throw new Error(
        `Mapping ${idx + 1
        }: Please upload at least one module description to run analysis.`
      );
    }

    const tumModule = tumModules.find(
      (m) =>
        m.id === rec.tumCourse.id ||
        m.moduleNo.toLowerCase() === rec.tumCourse.moduleNo.toLowerCase()
    );

    if (!tumModule) {
      throw new Error(
        `Mapping ${idx + 1
        }: The selected TUM course could not be found. Please re-select it.`
      );
    }

    const evaluation = await api.compareCourses({
      tumModuleId: tumModule.id,
      externalModules,
      creditSystemTranslation: creditTranslation,
      gradingSystemTranslation: gradingTranslation,
    });

    return { ...rec, evaluation };
  };

  const handleSubmit = async () => {
    console.log("Submit button clicked.");
    if (!isPersonalInfoComplete || !areRecognitionsStarted || !docsComplete) {
      const message =
        "Please complete your personal information, required documents, and add at least one course mapping before submitting. Check the developer console for details on what's missing.";
      console.warn("Submission blocked due to incomplete form.", {
        isPersonalInfoComplete,
        areRecognitionsStarted,
        docsComplete,
      });
      alert(message);
      return;
    }

    setSubmissionError(null);
    setSubmissionSuccess(false);
    const translationSteps = 2;
    setProcessingTotal(recognitions.length + translationSteps);
    setProcessingIndex(0);
    setIsSubmitting(true);
    try {
      const creditTranslation = await api.translateCreditSystem({
        documentBase64: creditSystem!.fileBase64,
        mimeType: creditSystem!.mimeType || "application/pdf",
      });
      setProcessingIndex(1);

      const gradingTranslation = await api.translateGradingSystem({
        documentBase64: gradingSystem!.fileBase64,
        mimeType: gradingSystem!.mimeType || "application/pdf",
      });
      setProcessingIndex(2);

      const analyzedRecognitions: RecognitionGroup[] = [];
      for (let i = 0; i < recognitions.length; i++) {
        const analyzed = await runPreliminaryAnalysis(
          recognitions[i],
          i,
          translationSteps,
          creditTranslation,
          gradingTranslation
        );
        analyzedRecognitions.push({
          ...analyzed,
          status: SubmissionStatus.SUBMITTED,
          finalized: false,
          messages: [],
        });
      }

      await api.createSubmission({
        personalInfo,
        recognitions: analyzedRecognitions,
        gradeTranscript: gradeTranscript!,
        gradingSystem: gradingSystem!,
        creditSystem: creditSystem!,
        gradingSystemTranslation: gradingTranslation,
        creditSystemTranslation: creditTranslation,
        additionalNotes: additionalNotes || undefined,
      });

      setPersonalInfo({
        firstNames: "",
        lastNames: "",
        matriculationNo: "",
        email: "",
      });
      setRecognitions([]);
      setGradeTranscript(null);
      setGradingSystem(null);
      setCreditSystem(null);
      setAdditionalNotes("");
      localStorage.removeItem("studentDraft");
      setSubmissionSuccess(true);
    } catch (error) {
      console.error("Failed to submit application", error);
      setSubmissionError(
        error instanceof Error
          ? error.message
          : "There was an error submitting your application."
      );
    } finally {
      setIsSubmitting(false);
      setProcessingIndex(0);
      setProcessingTotal(0);
    }
  };

  const goToSubmissions = () => {
    setStudentMode("submissions");
    if (!authUser) {
      onRequestLogin();
    }
  };

  const showSubmissions = studentMode === "submissions";

  return (
    <>
      {showSubmissions ? (
        <StudentSubmissions
          authUser={authUser}
          onRequireLogin={onRequestLogin}
          onBackToNew={() => setStudentMode("new")}
        />
      ) : (
        <StudentFormLayout
          personalInfo={personalInfo}
          setPersonalInfo={setPersonalInfo}
          recognitions={recognitions}
          setRecognitions={setRecognitions}
          tumModules={tumModules}
          gradeTranscript={gradeTranscript}
          gradingSystem={gradingSystem}
          creditSystem={creditSystem}
          additionalNotes={additionalNotes}
          setAdditionalNotes={setAdditionalNotes}
          setGradeTranscript={setGradeTranscript}
          setGradingSystem={setGradingSystem}
          setCreditSystem={setCreditSystem}
          progress={progress}
          isSubmitting={isSubmitting}
          submitDisabled={
            studentMode !== "new" ||
            !isPersonalInfoComplete ||
            !areRecognitionsStarted ||
            isSubmitting
          }
          processingIndex={processingIndex}
          processingTotal={processingTotal}
          onSubmit={handleSubmit}
          onGoToSubmissions={goToSubmissions}
          authUser={authUser}
          isPersonalInfoEditable={!authUser || authUser.role !== "student"}
        />
      )}

      <SubmissionOverlay
        isSubmitting={isSubmitting}
        submissionSuccess={submissionSuccess}
        submissionError={submissionError}
        processingIndex={processingIndex}
        processingTotal={processingTotal}
        recognitionsCount={recognitions.length}
        onCloseSuccess={() => setSubmissionSuccess(false)}
        onCloseError={() => setSubmissionError(null)}
        onRetry={handleSubmit}
      />
    </>
  );
};

export default StudentView;
