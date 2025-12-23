import React from "react";
import { RecognitionGroup, TUMModule, SubmissionStatus } from "../../types";
import RecognitionGroupComponent from "./RecognitionGroup";
import { PlusCircleIcon } from "../../components/common/Icons";

interface CourseRecognitionFormProps {
  recognitions: RecognitionGroup[];
  setRecognitions: React.Dispatch<React.SetStateAction<RecognitionGroup[]>>;
  tumModules: TUMModule[];
}

const CourseRecognitionForm: React.FC<CourseRecognitionFormProps> = ({
  recognitions,
  setRecognitions,
  tumModules,
}) => {
  const addRecognitionGroup = () => {
    setRecognitions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        oldCourses: [
          {
            id: crypto.randomUUID(),
            moduleNo: "",
            title: "",
            credits: "",
            originalGrade: "",
            studentNotes: "",
          },
        ],
        tumCourse: { id: "", moduleNo: "", title: "", credits: "" },
        status: SubmissionStatus.SUBMITTED,
        finalized: false,
        messages: [],
        professorSubmission: undefined,
      },
    ]);
  };

  const removeRecognitionGroup = (id: string) => {
    setRecognitions((prev) => prev.filter((group) => group.id !== id));
  };

  const updateRecognitionGroup = (
    id: string,
    updatedGroup: RecognitionGroup
  ) => {
    setRecognitions((prev) =>
      prev.map((group) => (group.id === id ? updatedGroup : group))
    );
  };

  return (
    <section>
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">
        2. Course Recognition Mapping
      </h2>
      <div className="space-y-8">
        {recognitions.map((group, index) => (
          <RecognitionGroupComponent
            key={group.id}
            group={group}
            updateGroup={(updatedGroup) =>
              updateRecognitionGroup(group.id, updatedGroup)
            }
            removeGroup={() => removeRecognitionGroup(group.id)}
            groupIndex={index}
            tumModules={tumModules}
          />
        ))}
      </div>
      <div className="mt-8 text-center">
        <button
          onClick={addRecognitionGroup}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-center text-white bg-green-600 rounded-lg hover:bg-green-700 focus:ring-4 focus:outline-none focus:ring-green-300 dark:bg-green-500 dark:hover:bg-green-600 dark:focus:ring-green-800 transition-colors"
        >
          <PlusCircleIcon className="w-5 h-5" />
          Add New Recognition Mapping
        </button>
      </div>
    </section>
  );
};

export default CourseRecognitionForm;
