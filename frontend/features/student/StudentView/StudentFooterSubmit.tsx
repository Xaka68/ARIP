import React from "react";

interface StudentFooterSubmitProps {
  disabled: boolean;
  isSubmitting: boolean;
  processingIndex: number;
  processingTotal: number;
  recognitionsCount: number;
  onSubmit: () => void;
}

const StudentFooterSubmit: React.FC<StudentFooterSubmitProps> = ({
  disabled,
  isSubmitting,
  processingIndex,
  processingTotal,
  recognitionsCount,
  onSubmit,
}) => {
  const total = processingTotal || recognitionsCount || 0;
  const label = isSubmitting
    ? processingTotal > 0
      ? `Processing ${processingIndex}/${total}...`
      : "Submitting..."
    : "Submit Application";

  return (
    <footer className="mt-8 text-center">
      <button
        onClick={onSubmit}
        className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300"
        disabled={disabled}
      >
        {label}
      </button>
      <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
        Your progress is saved automatically in your browser until you submit.
      </p>
    </footer>
  );
};

export default StudentFooterSubmit;
