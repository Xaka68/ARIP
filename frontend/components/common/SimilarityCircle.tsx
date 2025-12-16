import React from "react";

const SimilarityCircle: React.FC<{ score: number }> = ({ score }) => {
  const circumference = 2 * Math.PI * 16;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score > 75
      ? "stroke-green-500"
      : score > 50
      ? "stroke-yellow-500"
      : "stroke-red-500";

  return (
    <div className="relative flex items-center justify-center w-10 h-10">
      <svg className="absolute w-full h-full" viewBox="0 0 36 36">
        <circle
          className="stroke-gray-300 dark:stroke-gray-600"
          strokeWidth="3"
          fill="transparent"
          r="16"
          cx="18"
          cy="18"
        />
        <circle
          className={`transform -rotate-90 origin-center ${color}`}
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
          r="16"
          cx="18"
          cy="18"
        />
      </svg>
      <span className="text-sm font-bold text-gray-700 dark:text-gray-200">
        {score}
      </span>
    </div>
  );
};

export default SimilarityCircle;
