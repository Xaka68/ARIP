import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";

interface AuthModalProps {
  open: boolean;
  mode: "login" | "register";
  onCancel: () => void;
  onSuccess: () => void;
  targetRole?: "student" | "professor" | "admin";
}

const AuthModal: React.FC<AuthModalProps> = ({
  open,
  mode,
  onCancel,
  onSuccess,
  targetRole = "student",
}) => {
  const auth = useAuth();
  const [isRegistering, setIsRegistering] = useState(mode === "register");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Reset state when modal opens or targetRole changes
  useEffect(() => {
    if (open) {
      // Reset to login mode for professors/admins, keep mode for students
      setIsRegistering(targetRole === "student" ? mode === "register" : false);
      setIdentifier("");
      setPassword("");
      setFirstName("");
      setLastName("");
      setEmail("");
      setError("");
    }
  }, [open, targetRole, mode]);

  if (!open) return null;

  const resetForm = () => {
    setIdentifier("");
    setPassword("");
    setFirstName("");
    setLastName("");
    setEmail("");
    setError("");
  };

  const handleCancel = () => {
    resetForm();
    onCancel();
  };

  const handleSuccess = () => {
    resetForm();
    onSuccess();
  };

  const handleSubmit = async () => {
    setError("");
    setLoading(true);

    try {
      if (isRegistering) {
        if (targetRole !== "student") {
          setError("Only students can register. Professors and admins are pre-created.");
          setLoading(false);
          return;
        }

        if (!firstName || !lastName || !identifier || !password) {
          setError("Please fill in all required fields");
          setLoading(false);
          return;
        }

        await auth.registerStudent({
          first_name: firstName,
          last_name: lastName,
          matriculation_number: identifier,
          email: email || undefined,
          password,
        });
      } else {
        if (!identifier || !password) {
          setError("Please enter your identifier and password");
          setLoading(false);
          return;
        }

        await auth.login(identifier, password);
      }

      handleSuccess();
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const showFirstNameAndLastName = isRegistering && targetRole === "student";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {isRegistering ? "Register" : "Login"}
          {targetRole !== "student" && ` (${targetRole})`}
        </h3>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {showFirstNameAndLastName && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  First Name *
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-white"
                  disabled={loading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Last Name *
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-white"
                  disabled={loading}
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {targetRole === "student"
                ? isRegistering
                  ? "Matriculation Number *"
                  : "Matriculation Number (or Email)"
                : "Username (firstname.lastname)"}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full p-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-white"
              disabled={loading}
              placeholder={
                targetRole === "student"
                  ? isRegistering
                    ? "e.g., 03123456"
                    : "Your matriculation number"
                  : "firstname.lastname"
              }
            />
          </div>

          {showFirstNameAndLastName && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-white"
                disabled={loading}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Password *
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-white"
              disabled={loading}
            />
          </div>
        </div>

        {targetRole === "student" && (
          <div className="text-center">
            <button
              onClick={() => setIsRegistering(!isRegistering)}
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              disabled={loading}
            >
              {isRegistering
                ? "Already have an account? Login"
                : "Don't have an account? Register"}
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? "..." : isRegistering ? "Register" : "Login"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
