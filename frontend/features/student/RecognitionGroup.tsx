import React, { useState, useRef, useEffect } from "react";
import { RecognitionGroup, Course, TUMModule, ModuleSuggestion } from "../../types";
import {
  PlusCircleIcon,
  TrashIcon,
  UploadIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  SparklesIcon,
  QuestionMarkCircleIcon,
} from "../../components/common/Icons";
import { api } from "../../services/api";
import { fileToBase64 } from "../../utils/fileUtils";

interface RecognitionGroupProps {
  group: RecognitionGroup;
  updateGroup: (updatedGroup: RecognitionGroup) => void;
  removeGroup: () => void;
  groupIndex: number;
  tumModules: TUMModule[];
}

const LoadingSpinner: React.FC = () => (
  <div className="inline-flex items-center justify-center space-x-1">
    <div
      className="w-1.5 h-1.5 rounded-full bg-current animate-bounce"
      style={{ animationDelay: "0s" }}
    ></div>
    <div
      className="w-1.5 h-1.5 rounded-full bg-current animate-bounce"
      style={{ animationDelay: "0.2s" }}
    ></div>
    <div
      className="w-1.5 h-1.5 rounded-full bg-current animate-bounce"
      style={{ animationDelay: "0.4s" }}
    ></div>
  </div>
);

// Simulated Progress Bar - fills over ~20 seconds
const ProgressBar: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    if (!isActive) {
      setProgress(0);
      return;
    }

    // Reset progress when starting
    setProgress(0);

    // Simulate progress: fast at first, then slow down
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return prev; // Cap at 95% until done
        // Logarithmic-ish progression: fast early, slow later
        const increment = Math.max(0.5, (100 - prev) / 25);
        return Math.min(95, prev + increment);
      });
    }, 200);

    return () => clearInterval(interval);
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div className="w-full mt-3">
      <div className="flex justify-between text-xs text-purple-600 dark:text-purple-400 mb-1">
        <span>Finding similar modules...</span>
        <span>{Math.round(progress)}%</span>
      </div>
      <div className="h-2 bg-purple-100 dark:bg-purple-900/30 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-purple-500 to-purple-600 rounded-full transition-all duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center">
        This may take 15-20 seconds
      </p>
    </div>
  );
};

// Skeleton Card for suggestions while loading
const SkeletonCard: React.FC = () => (
  <div className="p-3 border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-900/10 rounded-lg animate-pulse">
    <div className="flex justify-between items-start">
      <div className="w-full">
        <div className="h-4 bg-purple-200 dark:bg-purple-800 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-purple-100 dark:bg-purple-900 rounded w-1/2 mb-2"></div>
        <div className="flex gap-1 mt-2">
          <div className="h-4 bg-purple-100 dark:bg-purple-900 rounded-full w-16"></div>
          <div className="h-4 bg-purple-100 dark:bg-purple-900 rounded-full w-20"></div>
          <div className="h-4 bg-purple-100 dark:bg-purple-900 rounded-full w-14"></div>
        </div>
        <div className="h-3 bg-purple-100 dark:bg-purple-900 rounded w-24 mt-2"></div>
      </div>
    </div>
  </div>
);

const RecognitionGroupComponent: React.FC<RecognitionGroupProps> = ({
  group,
  updateGroup,
  removeGroup,
  groupIndex,
  tumModules,
}) => {
  const [uploadingCourses, setUploadingCourses] = useState<
    Record<string, boolean>
  >({});

  // AI Suggestions State
  const [suggestions, setSuggestions] = useState<ModuleSuggestion[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);

  // Searchable Dropdown State
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const filteredModules = tumModules.filter(
    (m) =>
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.moduleNo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectTumModule = (module: TUMModule) => {
    updateGroup({
      ...group,
      tumCourse: {
        id: module.id,
        moduleNo: module.moduleNo,
        title: module.title,
        credits: module.credits.toString(),
        professorName: module.professorName || "",
        professorId: module.professorId || "",
      },
    });
    setShowDropdown(false);
    setSearchTerm("");
    // Clear suggestions when a module is selected? 
    // Or keep them? User said "make the appeared ranking of suggestion adjust accordingly".
    // I will keep them but maybe hide them if a course is selected, or keep them visible to allow switching.
    // For now, I'll clear them to clean up the UI, as the user has made a choice.
    // Actually, let's keep them if the user wants to switch.
    // But the user interface requirement implied the button is under the scroll.
  };

  const selectSuggestion = (suggestion: ModuleSuggestion) => {
    // Find the TUM module from the full list to ensure we have all data (like professorId if needed)
    // or just use the suggestion data if it maps well.
    // The suggestion has ID, Title, Credits.
    // We need to match it to a known TUMModule to get all details, or trust the suggestion.
    // Using the full list is safer to ensure consistency.
    const foundModule = tumModules.find(m => m.moduleNo === suggestion.module_id || m.id === suggestion.module_id);

    if (foundModule) {
      selectTumModule(foundModule);
    } else {
      // Fallback if not found in pre-loaded list (shouldn't happen if list is complete)
      updateGroup({
        ...group,
        tumCourse: {
          id: suggestion.module_id, // Assuming suggestion module_id maps to ID or No
          moduleNo: suggestion.module_id,
          title: suggestion.title,
          credits: suggestion.credits?.toString() || "",
        },
      });
    }
  };


  const clearTumModule = () => {
    updateGroup({
      ...group,
      tumCourse: {
        id: "",
        moduleNo: "",
        title: "",
        credits: "",
      },
    });
  };

  const handleOldCourseChange = (
    id: string,
    field: keyof Course,
    value: string
  ) => {
    const updatedCourses = group.oldCourses.map((c) =>
      c.id === id ? { ...c, [field]: value } : c
    );
    updateGroup({ ...group, oldCourses: updatedCourses });
  };

  const addOldCourse = () => {
    const newCourse: Course = {
      id: crypto.randomUUID(),
      moduleNo: "",
      title: "",
      credits: "",
      originalGrade: "",
      studentNotes: "",
    };
    updateGroup({ ...group, oldCourses: [...group.oldCourses, newCourse] });
  };

  const removeOldCourse = (id: string) => {
    if (group.oldCourses.length <= 1) return;
    const updatedCourses = group.oldCourses.filter((c) => c.id !== id);
    updateGroup({ ...group, oldCourses: updatedCourses });
  };

  const handleCourseFileUpload = async (
    courseId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCourses((prev) => ({ ...prev, [courseId]: true }));
    try {
      const base64 = await fileToBase64(file);
      const response = await api.extractCourseText({
        externalModuleDocument: base64,
        mimeType: file.type,
      });
      const text = response.raw_text_external_module;

      const updatedCourses = group.oldCourses.map((c) =>
        c.id === courseId
          ? {
            ...c,
            documentText: text,
            documentUpload: {
              fileName: file.name,
              fileBase64: base64,
              mimeType: file.type,
            },
          }
          : c
      );
      updateGroup({ ...group, oldCourses: updatedCourses });
    } catch (error) {
      console.error(error);
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Could not analyze document. Please verify the file type and try again.";
      alert(message);
    } finally {
      setUploadingCourses((prev) => ({ ...prev, [courseId]: false }));
    }
  };

  const handleGetSuggestions = async () => {
    const texts = group.oldCourses
      .map(c => c.documentText)
      .filter((t): t is string => !!t && t.length > 0);

    if (texts.length === 0) {
      alert("Please upload module descriptions for your previous courses first to get AI suggestions.");
      return;
    }

    setIsSuggesting(true);
    try {
      const response = await api.suggestTUMModules(texts);
      setSuggestions(response.suggestions);
    } catch (error) {
      console.error("Failed to get suggestions:", error);
      alert("Could not fetch AI suggestions. Please try again.");
    } finally {
      setIsSuggesting(false);
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700 relative">
      <span className="absolute -top-3 -left-3 flex items-center justify-center w-8 h-8 bg-blue-600 text-white font-bold rounded-full">
        {groupIndex + 1}
      </span>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4 pr-0 lg:pr-8 lg:border-r border-gray-200 dark:border-gray-600">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
            Previous University Course(s)
          </h3>
          {group.oldCourses.map((course) => (
            <div
              key={course.id}
              className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg relative border border-gray-200 dark:border-gray-600"
            >
              {group.oldCourses.length > 1 && (
                <button
                  onClick={() => removeOldCourse(course.id)}
                  className="absolute top-2 right-2 text-gray-400 hover:text-red-500 transition-colors z-10"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              )}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <input
                  type="text"
                  placeholder="Module No."
                  value={course.moduleNo}
                  onChange={(e) =>
                    handleOldCourseChange(course.id, "moduleNo", e.target.value)
                  }
                  className="col-span-2 sm:col-span-1 w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="Credits"
                  value={course.credits}
                  onChange={(e) =>
                    handleOldCourseChange(course.id, "credits", e.target.value)
                  }
                  className="w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="Course Title"
                  value={course.title}
                  onChange={(e) =>
                    handleOldCourseChange(course.id, "title", e.target.value)
                  }
                  className="col-span-2 w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="Original Grade"
                  value={course.originalGrade}
                  onChange={(e) =>
                    handleOldCourseChange(
                      course.id,
                      "originalGrade",
                      e.target.value
                    )
                  }
                  className="col-span-2 w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"
                />
                <div className="col-span-2 space-y-1">
                  <div className="relative">
                    <textarea
                      placeholder="Optional Notes"
                      value={course.studentNotes ?? ""}
                      onChange={(e) =>
                        handleOldCourseChange(
                          course.id,
                          "studentNotes",
                          e.target.value.slice(0, 500)
                        )
                      }
                      maxLength={500}
                      className="w-full text-sm p-2 pr-16 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 resize-y min-h-[80px]"
                    />
                    <div className="absolute bottom-2 right-2 text-xs text-gray-500 dark:text-gray-400 bg-white/80 dark:bg-gray-800/80 px-2 rounded">
                      {course.studentNotes?.length ?? 0}/500
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-600">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors">
                  <UploadIcon className="w-4 h-4" />
                  <span>
                    {course.documentUpload
                      ? "Replace Module Description"
                      : "Upload Module Description"}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="application/pdf"
                    onChange={(e) => handleCourseFileUpload(course.id, e)}
                  />
                </label>
                <div className="flex items-center">
                  {uploadingCourses[course.id] && (
                    <span className="text-blue-500 text-xs flex items-center gap-1">
                      <LoadingSpinner /> Processing...
                    </span>
                  )}
                  {!uploadingCourses[course.id] && course.documentUpload && (
                    <span className="text-green-600 dark:text-green-400 text-xs flex items-center gap-1">
                      <CheckCircleIcon className="w-4 h-4" /> Uploaded
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          <button
            onClick={addOldCourse}
            className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400 hover:underline"
          >
            <PlusCircleIcon className="w-4 h-4" /> Add another course
          </button>
        </div>
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
            Target TUM Course
          </h3>

          {/* Searchable Dropdown or Selected Course Card */}
          {!group.tumCourse.title ? (
            <div className="relative" ref={dropdownRef}>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search Module Handbook (e.g. 'IN0001' or 'Databases')"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                <ChevronDownIcon className="absolute right-3 top-3.5 w-5 h-5 text-gray-400 pointer-events-none" />
              </div>

              {showDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                  {filteredModules.length > 0 ? (
                    filteredModules.map((module) => (
                      <div
                        key={module.id}
                        onClick={() => selectTumModule(module)}
                        className="p-3 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-100 dark:border-gray-700 last:border-0 transition-colors"
                      >
                        <div className="font-semibold text-gray-800 dark:text-white">
                          {module.title}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 flex justify-between mt-1">
                          <span>{module.moduleNo}</span>
                          <span className="bg-gray-100 dark:bg-gray-600 px-2 py-0.5 rounded text-gray-600 dark:text-gray-300">
                            {module.credits} ECTS
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-center text-gray-500 dark:text-gray-400 text-sm">
                      No modules found.
                    </div>
                  )}
                </div>
              )}
              {/* AI Suggest Section */}
              <div className="mt-4">
                <button
                  onClick={handleGetSuggestions}
                  disabled={isSuggesting}
                  className="flex items-center gap-2 text-sm text-purple-600 bg-purple-50 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300 dark:hover:bg-purple-900/50 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSuggesting ? (
                    <LoadingSpinner />
                  ) : (
                    <SparklesIcon className="w-4 h-4" />
                  )}
                  <span>{isSuggesting ? "Finding matches..." : "Get AI Suggestions"}</span>
                </button>

                {/* Progress bar and skeleton cards while loading */}
                {isSuggesting && (
                  <div className="mt-3 space-y-2">
                    <ProgressBar isActive={isSuggesting} />
                    <div className="mt-4 space-y-2">
                      <SkeletonCard />
                      <SkeletonCard />
                      <SkeletonCard />
                    </div>
                  </div>
                )}

                {suggestions.length > 0 && !isSuggesting && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-1">
                      <span>Suggested Modules</span>
                      <div className="group relative">
                        <QuestionMarkCircleIcon className="w-3.5 h-3.5 cursor-help" />
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity w-64 text-center pointer-events-none z-10">
                          These suggestions, based on document similarity, are intended to help you but you make the final choice.
                        </div>
                      </div>
                    </div>
                    {suggestions.map((suggestion) => (
                      <div
                        key={suggestion.module_id}
                        onClick={() => selectSuggestion(suggestion)}
                        className="p-3 border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-900/10 rounded-lg hover:border-purple-400 dark:hover:border-purple-600 cursor-pointer transition-all"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-medium text-purple-900 dark:text-purple-100 text-sm">
                              {suggestion.title} <span className="text-purple-500">({suggestion.module_id})</span>
                            </div>
                            {suggestion.level && (
                              <div className="text-xs text-purple-700 dark:text-purple-300 mt-0.5">
                                {suggestion.level}
                              </div>
                            )}
                            {suggestion.keywords && suggestion.keywords.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 mt-1.5">
                                <span className="text-xs text-purple-800 dark:text-purple-300 mr-1">Similar topics :</span>
                                {suggestion.keywords.map((kw, i) => (
                                  <span key={i} className="text-[10px] px-1.5 py-0.5 bg-purple-100 dark:bg-purple-800 text-purple-700 dark:text-purple-300 rounded-full border border-purple-200 dark:border-purple-700">
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                              {suggestion.credits} Credits
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center justify-between group hover:border-blue-300 dark:hover:border-blue-700 transition-all">
              <div>
                <div className="text-xs font-bold text-blue-600 dark:text-blue-400 mb-1">
                  {group.tumCourse.moduleNo} &bull; {group.tumCourse.credits}{" "}
                  ECTS
                </div>
                <div className="font-bold text-gray-800 dark:text-gray-100">
                  {group.tumCourse.title}
                </div>
              </div>
              <button
                onClick={clearTumModule}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                title="Change Course"
              >
                <TrashIcon className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
      <button
        onClick={removeGroup}
        className="absolute -top-3 -right-3 flex items-center justify-center w-8 h-8 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all shadow-md"
      >
        <TrashIcon className="w-4 h-4" />
      </button>
    </div>
  );
};

export default RecognitionGroupComponent;
