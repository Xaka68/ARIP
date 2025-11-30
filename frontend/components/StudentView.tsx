
import React, { useState, useEffect } from 'react';
import { PersonalInfo, RecognitionGroup, TUMModule, SubmissionStatus } from '../types';
import Header from './Header';
import PersonalInfoForm from './PersonalInfoForm';
import CourseRecognitionForm from './CourseRecognitionForm';
import { api } from '../services/api';

interface StudentViewProps {
  tumModules: TUMModule[];
}

const normalizePersonalInfo = (data: Partial<PersonalInfo> | null | undefined): PersonalInfo => {
  const legacyName = (data as any)?.name as string | undefined;
  let derivedFirstNames = data?.firstNames ?? '';
  let derivedLastNames = data?.lastNames ?? '';

  if (!derivedFirstNames && legacyName) {
    const parts = legacyName.trim().split(/\s+/);
    if (parts.length > 1) {
      derivedFirstNames = parts.slice(0, -1).join(' ');
      derivedLastNames = parts.slice(-1).join(' ');
    } else {
      derivedFirstNames = legacyName;
    }
  }

  return {
    firstNames: derivedFirstNames,
    lastNames: derivedLastNames,
    matriculationNo: data?.matriculationNo ?? '',
    email: data?.email ?? '',
  };
};

const StudentView: React.FC<StudentViewProps> = ({ tumModules }) => {
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    firstNames: '',
    lastNames: '',
    matriculationNo: '',
    email: '',
  });

  const [recognitions, setRecognitions] = useState<RecognitionGroup[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    try {
      // Load student's draft
      const savedDraft = localStorage.getItem('studentDraft');
      if (savedDraft) {
        const { personalInfo: savedPersonalInfo, recognitions: savedRecognitions } = JSON.parse(savedDraft);
        if (savedPersonalInfo) setPersonalInfo(normalizePersonalInfo(savedPersonalInfo));
        if (savedRecognitions) setRecognitions(savedRecognitions);
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
    }
  }, []);

  useEffect(() => {
    try {
      // Save student's draft
      const dataToSave = JSON.stringify({ personalInfo, recognitions });
      localStorage.setItem('studentDraft', dataToSave);
    } catch (error) {
      console.error("Failed to save data to localStorage", error);
    }
  }, [personalInfo, recognitions]);
  
  const isPersonalInfoComplete = personalInfo.firstNames && personalInfo.lastNames && personalInfo.matriculationNo && personalInfo.email;
  const areRecognitionsStarted = recognitions.length > 0 && recognitions.every(r => r.tumCourse.title && r.oldCourses.length > 0 && r.oldCourses.every(o => o.title));
  const progress = isPersonalInfoComplete ? (areRecognitionsStarted ? 100 : 50) : 0;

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

  const handleSubmit = async () => {
    console.log("Submit button clicked.");
    if (!isPersonalInfoComplete || !areRecognitionsStarted) {
        const message = "Please complete your personal information and add at least one course mapping before submitting. Check the developer console for details on what's missing.";
        console.warn("Submission blocked due to incomplete form.", { isPersonalInfoComplete, areRecognitionsStarted });
        alert(message);
        return;
    }

    setIsSubmitting(true);
    try {
        await api.createSubmission({
            personalInfo,
            recognitions: recognitions.map(r => ({ ...r, status: SubmissionStatus.SUBMITTED })),
        });

        setPersonalInfo({ firstNames: '', lastNames: '', matriculationNo: '', email: '' });
        setRecognitions([]);
        localStorage.removeItem('studentDraft');
        alert("Application submitted successfully!");
    } catch (error) {
        console.error("Failed to submit application", error);
        alert("There was an error submitting your application. Please try again.");
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8">
        <Header 
            title="Course Recognition Assistant"
            subtitle="Streamline your course recognition process. Fill in your details, map your previous courses to TUM modules, and get AI-powered insights."
            progress={progress} 
        />
        <main>
          <PersonalInfoForm personalInfo={personalInfo} setPersonalInfo={setPersonalInfo} />
          <CourseRecognitionForm 
            recognitions={recognitions} 
            setRecognitions={setRecognitions} 
            tumModules={tumModules}
          />
        </main>
      </div>
      <footer className="mt-8 text-center">
         <button
          onClick={handleSubmit}
          className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300"
          disabled={!isPersonalInfoComplete || !areRecognitionsStarted || isSubmitting}
        >
          {isSubmitting ? 'Submitting...' : 'Submit Application'}
        </button>
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          Your progress is saved automatically in your browser until you submit.
        </p>
      </footer>
    </div>
  );
};

export default StudentView;
