import React from "react";

interface HeaderProps {
  title: string;
  subtitle?: string;
  progress?: number;
  className?: string;
}

const Header: React.FC<HeaderProps> = ({
  title,
  subtitle = "",
  progress,
  className = "",
}) => {
  return (
    <header className={`mb-12 ${className}`}>
      <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-white text-center tracking-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-300 text-center max-w-3xl mx-auto">
          {subtitle}
        </p>
      )}
      {progress !== undefined && (
        <div className="mt-8 max-w-xl mx-auto">
          <div className="flex justify-between mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
            <div
              className="bg-blue-600 h-2.5 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-xs mt-1 text-gray-500 dark:text-gray-400">
            <span>Personal Info</span>
            <span>Course Mapping</span>
            <span>Documents</span>
            <span>Submit</span>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
