import React from "react";
import { MoonIcon, SunIcon } from "../common/Icons";

interface DarkModeToggleProps {
  darkMode: boolean;
  onToggle: () => void;
}

const DarkModeToggle: React.FC<DarkModeToggleProps> = ({
  darkMode,
  onToggle,
}) => (
  <button
    onClick={onToggle}
    className="p-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-yellow-500 dark:text-blue-400 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
    title="Toggle Dark Mode"
  >
    {darkMode ? (
      <SunIcon className="w-6 h-6" />
    ) : (
      <MoonIcon className="w-6 h-6" />
    )}
  </button>
);

export default DarkModeToggle;
