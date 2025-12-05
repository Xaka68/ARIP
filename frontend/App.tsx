import React, { useState, useEffect } from 'react';
import StudentView from './components/StudentView';
import AdminstrativeView from './components/AdminstrativeView';
import ProfessorView from './components/ProfessorView';
import { UserIcon, ClipboardCheckIcon, SunIcon, MoonIcon, AcademicCapIcon } from './components/Icons';
import { AuthUser, TUMModule } from './types';
import { api } from './services/api';

const App: React.FC = () => {
  const [view, setView] = useState<'student' | 'admin' | 'professor'>('student');
  const [darkMode, setDarkMode] = useState(false);
  const [tumModules, setTumModules] = useState<TUMModule[]>([]);
  const [modulesError, setModulesError] = useState<string | null>(null);
  const [modulesLoading, setModulesLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmailOrMatric, setAuthEmailOrMatric] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [studentMode, setStudentMode] = useState<'new' | 'submissions'>('new');
  const [pendingRole, setPendingRole] = useState<'student' | 'admin' | 'professor'>('student');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const pathToView = (path: string): 'student' | 'admin' | 'professor' => {
    if (path.startsWith('/admin')) return 'admin';
    if (path.startsWith('/prof')) return 'professor';
    return 'student';
  };

  useEffect(() => {
    setView(pathToView(window.location.pathname));
  }, []);

  useEffect(() => {
    const handler = () => setView(pathToView(window.location.pathname));
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setModulesLoading(true);
        const modules = await api.fetchModules();
        setTumModules(modules);
      } catch (error) {
        console.error('Failed to load modules', error);
        setModulesError('Could not load TUM modules. Please refresh the page.');
      } finally {
        setModulesLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const raw = localStorage.getItem('authUser');
    if (raw) {
      try {
        setAuthUser(JSON.parse(raw));
      } catch {
        localStorage.removeItem('authUser');
      }
    }
  }, []);

  const openAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setShowAuthModal(true);
    setAccountMenuOpen(false);
  };

  const handleAuthSubmit = () => {
    if (!authEmailOrMatric || !authPassword) {
      alert('Please enter your email/matriculation and password.');
      return;
    }
    const role = pendingRole || view;
    const user: AuthUser = { emailOrMatriculation: authEmailOrMatric, role: role as AuthUser['role'] };
    setAuthUser(user);
    localStorage.setItem('authUser', JSON.stringify(user));
    setShowAuthModal(false);
    setAccountMenuOpen(false);
    setAuthPassword('');
  };

  const handleLogout = () => {
    setAuthUser(null);
    localStorage.removeItem('authUser');
    setAccountMenuOpen(false);
  };

  const accountOptions = () => {
    if (!authUser) return [];
    if (view === 'student') {
      return [
        { label: 'New Course Recognition', action: () => setStudentMode('new') },
        { label: 'My Submissions', action: () => setStudentMode('submissions') },
        { label: 'Log out', action: handleLogout },
      ];
    }
    return [{ label: 'Log out', action: handleLogout }];
  };

  const navigateView = (next: 'student' | 'admin' | 'professor') => {
    setView(next);
    window.history.pushState({}, '', next === 'student' ? '/student' : next === 'admin' ? '/admin' : '/prof');
    if (next !== 'student') {
      setPendingRole(next);
    }
  };

  const authorized =
    (view === 'student' && (!authUser || authUser.role === 'student')) ||
    (view === 'admin' && authUser?.role === 'admin') ||
    (view === 'professor' && authUser?.role === 'professor');

  const requireRole = (role: 'student' | 'admin' | 'professor') => {
    setPendingRole(role);
    openAuth('login');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300 pb-24 relative">
      <div className="fixed top-4 right-4 z-50 flex items-center gap-3">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-yellow-500 dark:text-blue-400 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
          title="Toggle Dark Mode"
        >
          {darkMode ? <SunIcon className="w-6 h-6" /> : <MoonIcon className="w-6 h-6" />}
        </button>
        <div className="relative">
          {!authUser ? (
            <button
              onClick={() => { openAuth('login'); setAccountMenuOpen(false); }}
              className="px-4 py-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-medium shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            >
              Login
            </button>
          ) : (
            <>
              <button
                onClick={() => setAccountMenuOpen(prev => !prev)}
                className="px-4 py-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-medium shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              >
                My Account
              </button>
              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-2">
                  {accountOptions().map(opt => (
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

      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50">
        <div className="flex items-center gap-2 p-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-xl backdrop-blur-sm bg-opacity-90 dark:bg-opacity-90">
            <button
                onClick={() => navigateView('student')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${view === 'student' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
                <UserIcon className="w-5 h-5" />
                <span>Student</span>
            </button>
            <button
                onClick={() => navigateView('admin')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${view === 'admin' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
                <ClipboardCheckIcon className="w-5 h-5" />
                <span>Admin</span>
            </button>
            <button
                onClick={() => navigateView('professor')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${view === 'professor' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
                <AcademicCapIcon className="w-5 h-5" />
                <span>Professor</span>
            </button>
        </div>
      </div>

      <div className="pt-4">
        {view === 'student' && (
          <div>
            {modulesError && (
              <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-4 text-red-700">
                {modulesError}
              </div>
            )}
            <StudentView
              tumModules={tumModules}
              authUser={authUser}
              onRequestLogin={() => requireRole('student')}
              studentMode={studentMode}
              setStudentMode={setStudentMode}
            />
            {modulesLoading && (
              <p className="mt-4 text-center text-sm text-gray-500">Loading modules...</p>
            )}
          </div>
        )}
        {view === 'admin' && (
          authorized ? (
            <AdminstrativeView />
          ) : (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">Please log in as an admin to view this page.</p>
                <button
                  onClick={() => requireRole('admin')}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Login
                </button>
              </div>
            </div>
          )
        )}
        {view === 'professor' && (
          authorized ? (
            authUser ? <ProfessorView modules={tumModules} authUser={authUser} /> : null
          ) : (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 text-center">
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">Please log in as a professor to view this page.</p>
                <button
                  onClick={() => requireRole('professor')}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Login
                </button>
              </div>
            </div>
          )
        )}
      </div>

      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {authMode === 'login' ? 'Login' : 'Register'}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email / Matriculation No. / Professor ID
                </label>
                <input
                  type="text"
                  value={authEmailOrMatric}
                  onChange={e => setAuthEmailOrMatric(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={authPassword}
                  onChange={e => setAuthPassword(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => { setShowAuthModal(false); setAuthPassword(''); }}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setAuthMode('login'); handleAuthSubmit(); }}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Login
                </button>
                <button
                  onClick={() => { setAuthMode('register'); handleAuthSubmit(); }}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                >
                  Register
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">For demo purposes, credentials are not validated.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
