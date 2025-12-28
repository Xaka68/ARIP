import React from "react";
import { DocumentUpload } from "../../../types";
import { fileToBase64 } from "../../../utils/fileUtils";

interface DocumentUploadFieldProps {
  label: string;
  description: string;
  value: DocumentUpload | null;
  onChange: (doc: DocumentUpload | null) => void;
}

const DocumentUploadField: React.FC<DocumentUploadFieldProps> = ({
  label,
  description,
  value,
  onChange,
}) => {
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      alert("Please upload a PDF file.");
      return;
    }
    try {
      const fileBase64 = await fileToBase64(file);
      onChange({ fileName: file.name, fileBase64, mimeType: file.type });
    } catch (err) {
      console.error(err);
      alert("Could not read the file. Please try again.");
    }
  };

  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {label}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {description}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {value && (
            <span className="text-xs text-green-700 dark:text-green-300 bg-green-100 dark:bg-green-900/40 px-2 py-1 rounded">
              {value.fileName}
            </span>
          )}
          <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md cursor-pointer hover:bg-blue-700 transition-colors">
            Upload PDF
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handleFile}
            />
          </label>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="text-xs text-red-600 dark:text-red-300 hover:underline"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentUploadField;
