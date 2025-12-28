import React from "react";

interface SubmissionOverlayProps {
  isSubmitting: boolean;
  submissionSuccess: boolean;
  submissionError: string | null;
  processingIndex: number;
  processingTotal: number;
  recognitionsCount: number;
  onCloseSuccess: () => void;
  onCloseError: () => void;
  onRetry: () => void;
}

const SubmissionOverlay: React.FC<SubmissionOverlayProps> = ({
  isSubmitting,
  submissionSuccess,
  submissionError,
  processingIndex,
  processingTotal,
  recognitionsCount,
  onCloseSuccess,
  onCloseError,
  onRetry,
}) => {
  const total = processingTotal || recognitionsCount || 0;
  const showOverlay = isSubmitting || submissionSuccess || submissionError;

  if (!showOverlay) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 space-y-4 text-center">
        {isSubmitting && (
          <>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Submitting your application
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Processing credit/grading systems and course mappings...
            </p>
            <div className="w-full bg-blue-100 dark:bg-blue-900/40 rounded-full h-2.5">
              <div
                className="h-2.5 rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-300"
                style={{
                  width: `${total ? (processingIndex / total) * 100 : 0}%`,
                }}
              />
            </div>
            <div className="text-sm font-medium text-blue-800 dark:text-blue-200">
              {processingIndex}/{total}
            </div>
          </>
        )}

        {!isSubmitting && submissionSuccess && (
          <>
            <h3 className="text-lg font-semibold text-green-700 dark:text-green-300">
              Submission successful
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Your application was submitted successfully.
            </p>
            <button
              onClick={onCloseSuccess}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 transition-colors"
            >
              Okay
            </button>
          </>
        )}

        {!isSubmitting && submissionError && (
          <>
            <h3 className="text-lg font-semibold text-red-700 dark:text-red-300">
              Submission failed
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {submissionError}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={onCloseError}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
              <button
                onClick={onRetry}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
              >
                Try again
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SubmissionOverlay;
