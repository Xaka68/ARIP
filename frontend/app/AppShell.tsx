import React, { useState, useEffect } from "react";
import StudentView from "../features/student/StudentView/StudentView";
import AdministrativeView from "../features/admin/AdministrativeView/AdministrativeView";
import ProfessorView from "../features/professor/ProfessorView/ProfessorView";
import BottomNav from "../components/layout/BottomNav";
import DarkModeToggle from "../components/layout/DarkModeToggle";
import AuthModal from "../components/layout/AuthModal";
import GradeCalculatorPopover from "../components/layout/GradeCalculatorPopover";
import { TUMModule } from "../types";
import { api } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

type View = "student" | "admin" | "professor";

const AppShell: React.FC = () => {
  const auth = useAuth();
  const [view, setView] = useState<View>("student");
  const [darkMode, setDarkMode] = useState(false);
  const [tumModules, setTumModules] = useState<TUMModule[]>([]);
  const [modulesError, setModulesError] = useState<string | null>(null);
  const [modulesLoading, setModulesLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [studentMode, setStudentMode] = useState<"new" | "submissions">("new");
  const [pendingRole, setPendingRole] = useState<View>("student");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const pathToView = (path: string): View => {
    if (path.startsWith("/admin")) return "admin";
    if (path.startsWith("/prof")) return "professor";
    return "student";
  };

  useEffect(() => {
    setView(pathToView(window.location.pathname));
  }, []);

  useEffect(() => {
    const handler = () => setView(pathToView(window.location.pathname));
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setModulesLoading(true);
        const modules = await api.fetchModules();
        setTumModules(modules);
      } catch (error) {
        console.error("Failed to load modules", error);
        setModulesError("Could not load TUM modules. Please refresh the page.");
      } finally {
        setModulesLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  const openAuth = (mode: "login" | "register") => {
    setAuthMode(mode);
    setShowAuthModal(true);
    setAccountMenuOpen(false);
  };

  const handleAuthSuccess = () => {
    setShowAuthModal(false);
    setAccountMenuOpen(false);
  };

  const handleLogout = () => {
    auth.logout();
    setAccountMenuOpen(false);
    // Redirect to student view if logging out from protected view
    if (view !== "student") {
      navigateView("student");
    }
  };

  const accountOptions = () => {
    if (!auth.user) return [];
    if (view === "student") {
      return [
        {
          label: "New Course Recognition",
          action: () => setStudentMode("new"),
        },
        {
          label: "My Submissions",
          action: () => setStudentMode("submissions"),
        },
        { label: "Log out", action: handleLogout },
      ];
    }
    return [{ label: "Log out", action: handleLogout }];
  };

  const navigateView = (next: View) => {
    setView(next);
    window.history.pushState(
      {},
      "",
      next === "student" ? "/student" : next === "admin" ? "/admin" : "/prof"
    );
    setPendingRole(next);
  };

  const authorized =
    (view === "student" && (!auth.user || auth.user.role === "student")) ||
    (view === "admin" && auth.user?.role === "admin") ||
    (view === "professor" && auth.user?.role === "professor");

  // Check if a non-student (admin/professor) is trying to access student view
  const isNonStudentOnStudentView =
    view === "student" && auth.user && auth.user.role !== "student";

  const requireRole = (role: View) => {
    setPendingRole(role);
    openAuth("login");
  };

  const getUserDisplayName = () => {
    if (!auth.user) return "";
    return `${auth.user.first_name} ${auth.user.last_name}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300 pb-24 relative">
      <div className="fixed top-4 right-4 z-50 flex items-center gap-3">
        <DarkModeToggle
          darkMode={darkMode}
          onToggle={() => setDarkMode(!darkMode)}
        />
        {view === "admin" && <GradeCalculatorPopover />}
        <div className="relative">
          {!auth.user ? (
            <button
              onClick={() => {
                openAuth("login");
                setAccountMenuOpen(false);
              }}
              className="px-4 py-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-medium shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            >
              Login
            </button>
          ) : (
            <>
              <button
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="px-4 py-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-medium shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              >
                {getUserDisplayName()}
              </button>
              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-2">
                  {accountOptions().map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        opt.action();
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <BottomNav view={view} onNavigate={navigateView} />

      <div className="pt-4">
        {view === "student" &&
          (isNonStudentOnStudentView ? (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                  You are logged in as {auth.user?.role}. Please log in with a student account to access this page.
                </p>
                <button
                  onClick={() => requireRole("student")}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Login as Student
                </button>
              </div>
            </div>
          ) : (
            <div>
              {modulesError && (
                <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
                  {modulesError}
                </div>
              )}
              <StudentView
                tumModules={tumModules}
                authUser={auth.user}
                onRequestLogin={() => requireRole("student")}
                studentMode={studentMode}
                setStudentMode={setStudentMode}
              />
              {modulesLoading && (
                <p className="mt-4 text-center text-sm text-gray-500">
                  Loading modules...
                </p>
              )}
            </div>
          ))}
        {view === "admin" &&
          (authorized ? (
            <AdministrativeView />
          ) : (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                  Please log in as an admin to view this page.
                </p>
                <button
                  onClick={() => requireRole("admin")}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Login
                </button>
              </div>
            </div>
          ))}
        {view === "professor" &&
          (authorized ? (
            auth.user ? (
              <ProfessorView modules={tumModules} authUser={auth.user} />
            ) : null
          ) : (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                  Please log in as a professor to view this page.
                </p>
                <button
                  onClick={() => requireRole("professor")}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Login
                </button>
              </div>
            </div>
          ))}
      </div>
      <AuthModal
        open={showAuthModal}
        mode={authMode}
        onCancel={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
        targetRole={pendingRole}
      />
    </div>
  );
};

export default AppShell;
