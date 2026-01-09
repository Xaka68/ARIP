import React, { useState, useEffect } from "react";
import StudentView from "../features/student/StudentView/StudentView";
import AdministrativeView from "../features/admin/AdministrativeView/AdministrativeView";
import ProfessorView from "../features/professor/ProfessorView/ProfessorView";
import BottomNav from "../components/layout/BottomNav";
import DarkModeToggle from "../components/layout/DarkModeToggle";
import AuthModal from "../components/layout/AuthModal";
import GradeCalculatorPopover from "../components/layout/GradeCalculatorPopover";
import { AuthUser, TUMModule } from "../types";
import { api } from "../services/api";

type View = "student" | "admin" | "professor";

const AppShell: React.FC = () => {
  const [view, setView] = useState<View>("student");
  const [darkMode, setDarkMode] = useState(false);
  const [tumModules, setTumModules] = useState<TUMModule[]>([]);
  const [modulesError, setModulesError] = useState<string | null>(null);
  const [modulesLoading, setModulesLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmailOrMatric, setAuthEmailOrMatric] = useState("");
  const [authPassword, setAuthPassword] = useState("");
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

  useEffect(() => {
    const raw = localStorage.getItem("authUser");
    if (raw) {
      try {
        setAuthUser(JSON.parse(raw));
      } catch {
        localStorage.removeItem("authUser");
      }
    }
  }, []);

  const openAuth = (mode: "login" | "register") => {
    setAuthMode(mode);
    setShowAuthModal(true);
    setAccountMenuOpen(false);
  };

  const handleAuthSubmit = () => {
    if (!authEmailOrMatric || !authPassword) {
      alert("Please enter your email/matriculation and password.");
      return;
    }
    const role = pendingRole || view;
    const user: AuthUser = {
      emailOrMatriculation: authEmailOrMatric,
      role: role as AuthUser["role"],
    };
    setAuthUser(user);
    localStorage.setItem("authUser", JSON.stringify(user));
    setShowAuthModal(false);
    setAccountMenuOpen(false);
    setAuthPassword("");
  };

  const handleLogout = () => {
    setAuthUser(null);
    localStorage.removeItem("authUser");
    setAccountMenuOpen(false);
  };

  const accountOptions = () => {
    if (!authUser) return [];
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
    if (next !== "student") {
      setPendingRole(next);
    }
  };

  const authorized =
    (view === "student" && (!authUser || authUser.role === "student")) ||
    (view === "admin" && authUser?.role === "admin") ||
    (view === "professor" && authUser?.role === "professor");

  const requireRole = (role: View) => {
    setPendingRole(role);
    openAuth("login");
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
          {!authUser ? (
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
                My Account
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
        {view === "student" && (
          <div>
            {modulesError && (
              <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
                {modulesError}
              </div>
            )}
            <StudentView
              tumModules={tumModules}
              authUser={authUser}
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
        )}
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
            authUser ? (
              <ProfessorView modules={tumModules} authUser={authUser} />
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
        emailOrMatric={authEmailOrMatric}
        password={authPassword}
        onChangeEmail={setAuthEmailOrMatric}
        onChangePassword={setAuthPassword}
        onCancel={() => {
          setShowAuthModal(false);
          setAuthPassword("");
        }}
        onSubmitLogin={() => {
          setAuthMode("login");
          handleAuthSubmit();
        }}
        onSubmitRegister={() => {
          setAuthMode("register");
          handleAuthSubmit();
        }}
      />
    </div>
  );
};

export default AppShell;
