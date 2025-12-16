import React from "react";
import { AcademicCapIcon, ClipboardCheckIcon, UserIcon } from "../common/Icons";

type View = "student" | "admin" | "professor";

interface BottomNavProps {
  view: View;
  onNavigate: (view: View) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ view, onNavigate }) => (
  <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50">
    <div className="flex items-center gap-2 p-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-xl backdrop-blur-sm bg-opacity-90 dark:bg-opacity-90">
      <button
        onClick={() => onNavigate("student")}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
          view === "student"
            ? "bg-blue-600 text-white shadow-md"
            : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        }`}
      >
        <UserIcon className="w-5 h-5" />
        <span>Student</span>
      </button>
      <button
        onClick={() => onNavigate("admin")}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
          view === "admin"
            ? "bg-blue-600 text-white shadow-md"
            : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        }`}
      >
        <ClipboardCheckIcon className="w-5 h-5" />
        <span>Admin</span>
      </button>
      <button
        onClick={() => onNavigate("professor")}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
          view === "professor"
            ? "bg-blue-600 text-white shadow-md"
            : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        }`}
      >
        <AcademicCapIcon className="w-5 h-5" />
        <span>Professor</span>
      </button>
    </div>
  </div>
);

export default BottomNav;
