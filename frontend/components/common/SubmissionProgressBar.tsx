import React from "react";
import { RecognitionGroup, SubmissionStatus } from "../../types";

const SubmissionProgressBar: React.FC<{ recognitions: RecognitionGroup[] }> = ({
  recognitions,
}) => {
  const total = recognitions.length;
  if (total === 0) return null;
  const processed = recognitions.filter(
    (r) =>
      r.status === SubmissionStatus.ACCEPTED ||
      r.status === SubmissionStatus.REJECTED
  ).length;
  const progress = (processed / total) * 100;

  return (
    <div className="w-full">
      <div className="flex justify-between mb-1">
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
          Processing Progress
        </span>
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
          {processed} / {total}
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
        <div
          className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
};

export default SubmissionProgressBar;
