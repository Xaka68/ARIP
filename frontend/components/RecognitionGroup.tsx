import React, { useState, useRef, useEffect } from 'react';
import { RecognitionGroup, Course, TUMModule } from '../types';
import {
  PlusCircleIcon,
  TrashIcon,
  SparklesIcon,
  UploadIcon,
  CheckCircleIcon,
  ChevronDownIcon,
} from './Icons';
import { api } from '../services/api';
import { fileToBase64 } from '../utils/fileUtils';

interface RecognitionGroupProps {
  group: RecognitionGroup;
  updateGroup: (updatedGroup: RecognitionGroup) => void;
  removeGroup: () => void;
  groupIndex: number;
  tumModules: TUMModule[];
}

const LoadingSpinner: React.FC = () => (
    <div className="inline-flex items-center justify-center space-x-1">
        <div className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{animationDelay: '0s'}}></div>
        <div className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{animationDelay: '0.2s'}}></div>
        <div className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{animationDelay: '0.4s'}}></div>
    </div>
);

const SimilarityCircle: React.FC<{ score: number }> = ({ score }) => {
    const circumference = 2 * Math.PI * 20;
    const offset = circumference - (score / 100) * circumference;
    const color = score > 75 ? 'stroke-green-500' : score > 50 ? 'stroke-yellow-500' : 'stroke-red-500';

    return (
        <div className="relative flex items-center justify-center w-20 h-20 flex-shrink-0">
            <svg className="absolute w-full h-full" viewBox="0 0 44 44">
                <circle className="stroke-gray-300 dark:stroke-gray-600" strokeWidth="3" fill="transparent" r="20" cx="22" cy="22" />
                <circle
                    className={`transform -rotate-90 origin-center transition-all duration-1000 ease-out ${color}`}
                    strokeWidth="3"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    fill="transparent"
                    r="20"
                    cx="22"
                    cy="22"
                />
            </svg>
            <span className="text-xl font-bold text-gray-700 dark:text-gray-200">{score}</span>
        </div>
    );
};

const RecognitionGroupComponent: React.FC<RecognitionGroupProps> = ({
  group,
  updateGroup,
  removeGroup,
  groupIndex,
  tumModules,
}) => {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [uploadingCourses, setUploadingCourses] = useState<Record<string, boolean>>({});
    
    // Searchable Dropdown State
    const [searchTerm, setSearchTerm] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const filteredModules = tumModules.filter(m => 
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
                credits: module.credits.toString()
            }
        });
        setShowDropdown(false);
        setSearchTerm('');
    };

    const clearTumModule = () => {
         updateGroup({
            ...group,
            tumCourse: {
                id: '',
                moduleNo: '',
                title: '',
                credits: ''
            }
        });
    };

    const handleOldCourseChange = (id: string, field: keyof Course, value: string) => {
        const updatedCourses = group.oldCourses.map(c => c.id === id ? { ...c, [field]: value } : c);
        updateGroup({ ...group, oldCourses: updatedCourses });
    };

    const addOldCourse = () => {
        const newCourse: Course = { id: crypto.randomUUID(), moduleNo: '', title: '', credits: '', originalGrade: '' };
        updateGroup({ ...group, oldCourses: [...group.oldCourses, newCourse] });
    };

    const removeOldCourse = (id: string) => {
        if (group.oldCourses.length <= 1) return;
        const updatedCourses = group.oldCourses.filter(c => c.id !== id);
        updateGroup({ ...group, oldCourses: updatedCourses });
    };

    const handleCompare = async () => {
        if (!group.tumCourse.title) {
             alert("Please select a Target TUM Course from the handbook.");
             return;
        }
        
        // Check if any documents are uploaded
        const courseDocuments = group.oldCourses
            .map(c => c.documentText)
            .filter(text => text && text.trim().length > 0);
            
        if (courseDocuments.length === 0) {
            alert("Please upload module descriptions for your previous courses before analyzing.");
            return;
        }

        // Find TUM Module for description
        const tumModule = tumModules.find(m => m.id === group.tumCourse.id) || tumModules.find(m => m.moduleNo.toLowerCase() === group.tumCourse.moduleNo.toLowerCase());
        
        if (!tumModule) {
             alert("The selected TUM course could not be found in the handbook. Please re-select the course.");
             return;
        }

        setIsAnalyzing(true);
        try {
            const result = await api.compareCourses({
                targetModuleId: tumModule.id,
                courseDocuments,
            });
            updateGroup({ ...group, analysis: result });
        } catch (error) {
            console.error(error);
            alert("Could not get AI analysis. Please try again.");
        } finally {
            setIsAnalyzing(false);
        }
    };
    
    const handleCourseFileUpload = async (courseId: string, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingCourses(prev => ({ ...prev, [courseId]: true }));
        try {
            const base64 = await fileToBase64(file);
            const response = await api.extractCourseText({ fileBase64: base64, mimeType: file.type });
            const text = response.text;
            
            const updatedCourses = group.oldCourses.map(c => 
                c.id === courseId ? { ...c, documentText: text } : c
            );
            updateGroup({ ...group, oldCourses: updatedCourses });
        } catch (error) {
            console.error(error);
            alert("Could not analyze document. Please verify the file type and try again.");
        } finally {
            setUploadingCourses(prev => ({ ...prev, [courseId]: false }));
        }
    };

  return (
    <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700 relative">
        <span className="absolute -top-3 -left-3 flex items-center justify-center w-8 h-8 bg-blue-600 text-white font-bold rounded-full">{groupIndex + 1}</span>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4 pr-0 lg:pr-8 lg:border-r border-gray-200 dark:border-gray-600">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Previous University Course(s)</h3>
                {group.oldCourses.map((course) => (
                    <div key={course.id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg relative border border-gray-200 dark:border-gray-600">
                       {group.oldCourses.length > 1 && (
                            <button onClick={() => removeOldCourse(course.id)} className="absolute top-2 right-2 text-gray-400 hover:text-red-500 transition-colors z-10">
                                <TrashIcon className="w-4 h-4" />
                            </button>
                        )}
                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <input type="text" placeholder="Module No." value={course.moduleNo} onChange={e => handleOldCourseChange(course.id, 'moduleNo', e.target.value)} className="col-span-2 sm:col-span-1 w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"/>
                            <input type="text" placeholder="Credits" value={course.credits} onChange={e => handleOldCourseChange(course.id, 'credits', e.target.value)} className="w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"/>
                            <input type="text" placeholder="Course Title" value={course.title} onChange={e => handleOldCourseChange(course.id, 'title', e.target.value)} className="col-span-2 w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"/>
                            <input type="text" placeholder="Original Grade" value={course.originalGrade} onChange={e => handleOldCourseChange(course.id, 'originalGrade', e.target.value)} className="col-span-2 w-full text-sm p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500"/>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-600">
                             <label className="flex items-center gap-2 cursor-pointer text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors">
                                <UploadIcon className="w-4 h-4" /> 
                                <span>{course.documentText ? 'Replace Module Description' : 'Upload Module Description'}</span>
                                <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => handleCourseFileUpload(course.id, e)} />
                             </label>
                             <div className="flex items-center">
                                 {uploadingCourses[course.id] && <span className="text-blue-500 text-xs flex items-center gap-1"><LoadingSpinner /> Processing...</span>}
                                 {!uploadingCourses[course.id] && course.documentText && <span className="text-green-600 dark:text-green-400 text-xs flex items-center gap-1"><CheckCircleIcon className="w-4 h-4"/> Uploaded</span>}
                             </div>
                        </div>
                    </div>
                ))}
                <button onClick={addOldCourse} className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400 hover:underline">
                    <PlusCircleIcon className="w-4 h-4"/> Add another course
                </button>
            </div>
            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Target TUM Course</h3>
                
                {/* Searchable Dropdown or Selected Course Card */}
                {!group.tumCourse.title ? (
                    <div className="relative" ref={dropdownRef}>
                        <div className="relative">
                            <input 
                                type="text" 
                                placeholder="Search Module Handbook (e.g. 'IN0001' or 'Databases')" 
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setShowDropdown(true); }}
                                onFocus={() => setShowDropdown(true)}
                                className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            />
                            <ChevronDownIcon className="absolute right-3 top-3.5 w-5 h-5 text-gray-400 pointer-events-none" />
                        </div>
                        
                        {showDropdown && (
                            <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                                {filteredModules.length > 0 ? (
                                    filteredModules.map(module => (
                                        <div 
                                            key={module.id}
                                            onClick={() => selectTumModule(module)}
                                            className="p-3 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-100 dark:border-gray-700 last:border-0 transition-colors"
                                        >
                                            <div className="font-semibold text-gray-800 dark:text-white">{module.title}</div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 flex justify-between mt-1">
                                                <span>{module.moduleNo}</span>
                                                <span className="bg-gray-100 dark:bg-gray-600 px-2 py-0.5 rounded text-gray-600 dark:text-gray-300">{module.credits} ECTS</span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-3 text-center text-gray-500 dark:text-gray-400 text-sm">No modules found.</div>
                                )}
                            </div>
                        )}
                    </div>
                ) : (
                     <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center justify-between group hover:border-blue-300 dark:hover:border-blue-700 transition-all">
                        <div>
                            <div className="text-xs font-bold text-blue-600 dark:text-blue-400 mb-1">{group.tumCourse.moduleNo} &bull; {group.tumCourse.credits} ECTS</div>
                            <div className="font-bold text-gray-800 dark:text-gray-100">{group.tumCourse.title}</div>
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
                
                 {group.analysis && (
                    <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg flex items-start gap-4 animate-fade-in">
                        <SimilarityCircle score={group.analysis.similarityScore} />
                        <div>
                            <h5 className="font-bold text-blue-800 dark:text-blue-300">Preliminary AI Analysis</h5>
                            <p className="text-sm text-blue-700 dark:text-blue-200">{group.analysis.analysis}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600 flex justify-end">
             <button onClick={handleCompare} disabled={isAnalyzing} className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg shadow-sm hover:bg-indigo-700 disabled:bg-indigo-400 transition-colors">
                <SparklesIcon/> {isAnalyzing ? 'Analyzing All Documents...' : 'Get Preliminary Analysis'}
            </button>
        </div>
        <button onClick={removeGroup} className="absolute -top-3 -right-3 flex items-center justify-center w-8 h-8 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all shadow-md">
            <TrashIcon className="w-4 h-4" />
        </button>
    </div>
  );
};

export default RecognitionGroupComponent;