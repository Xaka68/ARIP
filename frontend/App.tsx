import React, { useState, useEffect } from 'react';
import StudentView from './components/StudentView';
import SecretaryView from './components/SecretaryView';
import { UserIcon, ClipboardCheckIcon, SunIcon, MoonIcon } from './components/Icons';
import { TUMModule } from './types';
import { api } from './services/api';

const App: React.FC = () => {
  const [view, setView] = useState<'student' | 'secretary'>('student');
  const [darkMode, setDarkMode] = useState(false);
  const [tumModules, setTumModules] = useState<TUMModule[]>([]);
  const [modulesError, setModulesError] = useState<string | null>(null);
  const [modulesLoading, setModulesLoading] = useState(true);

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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300 pb-24 relative">
      <div className="fixed top-4 right-4 z-50">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-yellow-500 dark:text-blue-400 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            title="Toggle Dark Mode"
          >
            {darkMode ? <SunIcon className="w-6 h-6" /> : <MoonIcon className="w-6 h-6" />}
          </button>
      </div>

      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50">
        <div className="flex items-center gap-2 p-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-xl backdrop-blur-sm bg-opacity-90 dark:bg-opacity-90">
            <button
                onClick={() => setView('student')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${view === 'student' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
                <UserIcon className="w-5 h-5" />
                <span>Student</span>
            </button>
            <button
                onClick={() => setView('secretary')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${view === 'secretary' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
                <ClipboardCheckIcon className="w-5 h-5" />
                <span>Secretary</span>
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
            <StudentView tumModules={tumModules} />
            {modulesLoading && (
              <p className="mt-4 text-center text-sm text-gray-500">Loading modules...</p>
            )}
          </div>
        )}
        {view === 'secretary' && <SecretaryView />}
      </div>
    </div>
  );
};

export default App;