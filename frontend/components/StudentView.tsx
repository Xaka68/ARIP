
import React, { useState, useEffect } from 'react';
import { PersonalInfo, RecognitionGroup, TUMModule, SubmissionStatus, DocumentUpload, AuthUser } from '../types';
import Header from './Header';
import PersonalInfoForm from './PersonalInfoForm';
import CourseRecognitionForm from './CourseRecognitionForm';
import { api } from '../services/api';
import { fileToBase64 } from '../utils/fileUtils';
import StudentSubmissions from './StudentSubmissions';

interface StudentViewProps {
  tumModules: TUMModule[];
  authUser: AuthUser | null;
  onRequestLogin: () => void;
  studentMode: 'new' | 'submissions';
  setStudentMode: (mode: 'new' | 'submissions') => void;
}

interface DocumentUploadFieldProps {
  label: string;
  description: string;
  value: DocumentUpload | null;
  onChange: (doc: DocumentUpload | null) => void;
}

const DocumentUploadField: React.FC<DocumentUploadFieldProps> = ({ label, description, value, onChange }) => {
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file.');
      return;
    }
    try {
      const fileBase64 = await fileToBase64(file);
      onChange({ fileName: file.name, fileBase64 });
    } catch (err) {
      console.error(err);
      alert('Could not read the file. Please try again.');
    }
  };

  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{label}</p>
          <p className="text-xs text-gray-600 dark:text-gray-400">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          {value && (
            <span className="text-xs text-green-700 dark:text-green-300 bg-green-100 dark:bg-green-900/40 px-2 py-1 rounded">
              {value.fileName}
            </span>
          )}
          <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md cursor-pointer hover:bg-blue-700 transition-colors">
            Upload PDF
            <input type="file" accept="application/pdf" className="hidden" onChange={handleFile} />
          </label>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="text-xs text-red-600 dark:text-red-300 hover:underline"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const sanitizePersonalInfo = (data: Partial<PersonalInfo> | null | undefined): PersonalInfo => ({
  firstNames: data?.firstNames ?? '',
  lastNames: data?.lastNames ?? '',
  matriculationNo: data?.matriculationNo ?? '',
  email: data?.email ?? '',
});

const StudentView: React.FC<StudentViewProps> = ({ tumModules, authUser, onRequestLogin, studentMode, setStudentMode }) => {
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    firstNames: '',
    lastNames: '',
    matriculationNo: '',
    email: '',
  });

  const [recognitions, setRecognitions] = useState<RecognitionGroup[]>([]);
  const [gradeTranscript, setGradeTranscript] = useState<DocumentUpload | null>(null);
  const [gradingSystem, setGradingSystem] = useState<DocumentUpload | null>(null);
  const [creditSystem, setCreditSystem] = useState<DocumentUpload | null>(null);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingIndex, setProcessingIndex] = useState(0);
  const [processingTotal, setProcessingTotal] = useState(0);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const showOverlay = isSubmitting || submissionSuccess || submissionError;

  useEffect(() => {
    try {
      // Load student's draft
      const savedDraft = localStorage.getItem('studentDraft');
      if (savedDraft) {
        const {
          personalInfo: savedPersonalInfo,
          recognitions: savedRecognitions,
          gradeTranscript: savedTranscript,
          gradingSystem: savedGrading,
          creditSystem: savedCredit,
          additionalNotes: savedNotes,
        } = JSON.parse(savedDraft);
        if (savedPersonalInfo) setPersonalInfo(sanitizePersonalInfo(savedPersonalInfo));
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

  useEffect(() => {
    try {
      // Save student's draft
      const dataToSave = JSON.stringify({
        personalInfo,
        recognitions,
        gradeTranscript,
        gradingSystem,
        creditSystem,
        additionalNotes,
      });
      localStorage.setItem('studentDraft', dataToSave);
    } catch (error) {
      console.error("Failed to save data to localStorage", error);
    }
  }, [personalInfo, recognitions, gradeTranscript, gradingSystem, creditSystem, additionalNotes]);
  
  const isPersonalInfoComplete = personalInfo.firstNames && personalInfo.lastNames && personalInfo.matriculationNo && personalInfo.email;
  const areRecognitionsStarted = recognitions.length > 0 && recognitions.every(r => r.tumCourse.title && r.oldCourses.length > 0 && r.oldCourses.every(o => o.title));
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
    console.log('%c-- Form Validity Check --', 'color: blue; font-weight: bold;');
    console.log(`Personal info complete: ${isPersonalInfoComplete}`);
    if(!isPersonalInfoComplete) {
        if(!personalInfo.firstNames) console.log('  - ❌ First name(s) is missing.');
        if(!personalInfo.lastNames) console.log('  - ❌ Last name(s) is missing.');
        if(!personalInfo.matriculationNo) console.log('  - ❌ Matriculation No. is missing.');
        if(!personalInfo.email) console.log('  - ❌ Email is missing.');
    }
    console.log(`Recognitions started & valid: ${areRecognitionsStarted}`);
    if (recognitions.length === 0) {
        console.log('  - ❌ At least one course mapping is required.');
    } else {
        recognitions.forEach((rec, index) => {
            const tumCourseValid = !!rec.tumCourse.title;
            const oldCoursesValid = rec.oldCourses.length > 0 && rec.oldCourses.every(o => !!o.title);
            if (!tumCourseValid || !oldCoursesValid) {
                console.log(`  - ❌ Recognition Group ${index + 1} is incomplete:`);
                if(!tumCourseValid) console.log(`    - Target TUM Course title is missing.`);
                if(rec.oldCourses.length === 0) console.log(`    - At least one previous course is required.`);
                rec.oldCourses.forEach((oldCourse, oldIndex) => {
                    if (!oldCourse.title) {
                        console.log(`    - Previous Course ${oldIndex + 1} title is missing.`);
                    }
                })
            }
        });
    }
    console.log(`Submit button disabled: ${!isPersonalInfoComplete || !areRecognitionsStarted}`);
    console.log('%c-------------------------', 'color: blue; font-weight: bold;');
  }, [personalInfo, recognitions, isPersonalInfoComplete, areRecognitionsStarted]);

  const runPreliminaryAnalysis = async (rec: RecognitionGroup, idx: number): Promise<RecognitionGroup> => {
    setProcessingIndex(idx + 1);
    const courseDocuments = rec.oldCourses
      .map(c => c.documentText)
      .filter((text): text is string => !!text && text.trim().length > 0);

    if (courseDocuments.length === 0) {
      throw new Error(`Mapping ${idx + 1}: Please upload at least one module description to run analysis.`);
    }

    const tumModule = tumModules.find(
      m => m.id === rec.tumCourse.id || m.moduleNo.toLowerCase() === rec.tumCourse.moduleNo.toLowerCase(),
    );

    if (!tumModule) {
      throw new Error(`Mapping ${idx + 1}: The selected TUM course could not be found. Please re-select it.`);
    }

    const analysis = await api.compareCourses({
      targetModuleId: tumModule.id,
      courseDocuments,
    });

    return { ...rec, analysis };
  };

  const handleSubmit = async () => {
    console.log("Submit button clicked.");
    if (!isPersonalInfoComplete || !areRecognitionsStarted || !docsComplete) {
        const message = "Please complete your personal information, required documents, and add at least one course mapping before submitting. Check the developer console for details on what's missing.";
        console.warn("Submission blocked due to incomplete form.", { isPersonalInfoComplete, areRecognitionsStarted, docsComplete });
        alert(message);
        return;
    }

    setSubmissionError(null);
    setSubmissionSuccess(false);
    setProcessingTotal(recognitions.length);
    setProcessingIndex(0);
    setIsSubmitting(true);
    try {
        const analyzedRecognitions: RecognitionGroup[] = [];
        for (let i = 0; i < recognitions.length; i++) {
            const analyzed = await runPreliminaryAnalysis(recognitions[i], i);
            analyzedRecognitions.push({ ...analyzed, status: SubmissionStatus.SUBMITTED });
        }

        await api.createSubmission({
            personalInfo,
            recognitions: analyzedRecognitions,
            gradeTranscript: gradeTranscript!,
            gradingSystem: gradingSystem!,
            creditSystem: creditSystem!,
            additionalNotes: additionalNotes || undefined,
        });

        setPersonalInfo({ firstNames: '', lastNames: '', matriculationNo: '', email: '' });
        setRecognitions([]);
        setGradeTranscript(null);
        setGradingSystem(null);
        setCreditSystem(null);
        setAdditionalNotes('');
        localStorage.removeItem('studentDraft');
        setSubmissionSuccess(true);
    } catch (error) {
        console.error("Failed to submit application", error);
        setSubmissionError(error instanceof Error ? error.message : "There was an error submitting your application.");
    } finally {
        setIsSubmitting(false);
        setProcessingIndex(0);
        setProcessingTotal(0);
    }
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8">
        <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pt-2 pb-4 bg-white/95 dark:bg-gray-800/95 backdrop-blur border-b border-gray-200 dark:border-gray-700 rounded-t-2xl">
          <Header 
              title="Course Recognition Assistant"
              progress={progress} 
              className="mb-0"
          />
        </div>
        <main className="pt-6">
          {studentMode === 'new' ? (
            <>
              <PersonalInfoForm personalInfo={personalInfo} setPersonalInfo={setPersonalInfo} />
              <CourseRecognitionForm 
                recognitions={recognitions} 
                setRecognitions={setRecognitions} 
                tumModules={tumModules}
              />
              <section className="mt-10 space-y-8">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">3. Supporting Documents</h2>
                <DocumentUploadField
                  label="Grade Transcript Document"
                  description="Upload an official PDF of your grade transcript."
                  value={gradeTranscript}
                  onChange={setGradeTranscript}
                />
                <DocumentUploadField
                  label="Grading System Document"
                  description="Upload an official PDF that explains your university's grading scheme."
                  value={gradingSystem}
                  onChange={setGradingSystem}
                />
                <DocumentUploadField
                  label="Credit System Document"
                  description="Upload an official PDF that explains your university's credit system."
                  value={creditSystem}
                  onChange={setCreditSystem}
                />
                <div className="space-y-2">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">4. Additional Notes</h2>
                  <textarea
                    value={additionalNotes}
                    onChange={e => setAdditionalNotes(e.target.value)}
                    placeholder="Provide any extra context or clarifications."
                    className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm resize-y min-h-[120px]"
                  />
                </div>
              </section>
            </>
          ) : (
            <StudentSubmissions authUser={authUser} onRequireLogin={onRequestLogin} />
          )}
        </main>
      </div>
      {showOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 space-y-4 text-center">
            {isSubmitting && (
              <>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Submitting your application</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Processing course recognition mappings...
                </p>
                <div className="w-full bg-blue-100 dark:bg-blue-900/40 rounded-full h-2.5">
                  <div
                    className="h-2.5 rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-300"
                    style={{ width: `${processingTotal ? (processingIndex / processingTotal) * 100 : 0}%` }}
                  />
                </div>
                <div className="text-sm font-medium text-blue-800 dark:text-blue-200">
                  {processingIndex}/{processingTotal || recognitions.length || 0}
                </div>
              </>
            )}

            {!isSubmitting && submissionSuccess && (
              <>
                <h3 className="text-lg font-semibold text-green-700 dark:text-green-300">Submission successful</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Your application was submitted successfully.
                </p>
                <button
                  onClick={() => setSubmissionSuccess(false)}
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 transition-colors"
                >
                  Okay
                </button>
              </>
            )}

            {!isSubmitting && submissionError && (
              <>
                <h3 className="text-lg font-semibold text-red-700 dark:text-red-300">Submission failed</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {submissionError}
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setSubmissionError(null)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleSubmit}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
                  >
                    Try again
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      <footer className="mt-8 text-center">
         <button
          onClick={handleSubmit}
          className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300"
          disabled={studentMode !== 'new' || !isPersonalInfoComplete || !areRecognitionsStarted || isSubmitting}
        >
          {isSubmitting && processingTotal > 0
            ? `Processing ${processingIndex}/${processingTotal}...`
            : isSubmitting
            ? 'Submitting...'
            : 'Submit Application'}
        </button>
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          Your progress is saved automatically in your browser until you submit.
        </p>
      </footer>
    </div>
  );
};

export default StudentView;
