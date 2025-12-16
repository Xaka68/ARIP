import React from "react";

interface AuthModalProps {
  open: boolean;
  mode: "login" | "register";
  emailOrMatric: string;
  password: string;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onCancel: () => void;
  onSubmitLogin: () => void;
  onSubmitRegister: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({
  open,
  mode,
  emailOrMatric,
  password,
  onChangeEmail,
  onChangePassword,
  onCancel,
  onSubmitLogin,
  onSubmitRegister,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {mode === "login" ? "Login" : "Register"}
        </h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email / Matriculation No. / Professor ID
            </label>
            <input
              type="text"
              value={emailOrMatric}
              onChange={(e) => onChangeEmail(e.target.value)}
              className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => onChangePassword(e.target.value)}
              className="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md"
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={onSubmitLogin}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              Login
            </button>
            <button
              onClick={onSubmitRegister}
              className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
            >
              Register
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          For demo purposes, credentials are not validated.
        </p>
      </div>
    </div>
  );
};

export default AuthModal;
