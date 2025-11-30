import React, { useState, useEffect } from 'react';
import { StudentSubmission, RecognitionGroup, SubmissionStatus } from '../types';
import Header from './Header';
import { ChevronDownIcon } from './Icons';
import StatusStepper from './StatusStepper';
import { api } from '../services/api';
import { DownloadIcon } from './Icons';

const Modal: React.FC<{
    title: string;
    description?: string;
    value: string;
    onChange: (v: string) => void;
    onClose: () => void;
    onSubmit: () => void;
    submitLabel: string;
}> = ({ title, description, value, onChange, onClose, onSubmit, submitLabel }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
        <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
                    {description && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{description}</p>}
                </div>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <textarea
                value={value}
                onChange={e => onChange(e.target.value)}
                className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm resize-y min-h-[140px]"
            />
            <div className="flex justify-end gap-2">
                <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600">Cancel</button>
                <button onClick={onSubmit} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">{submitLabel}</button>
            </div>
        </div>
    </div>
);

const formatStudentName = (info: StudentSubmission['personalInfo']) =>
    `${info.firstNames} ${info.lastNames}`.trim();

const downloadDocument = (doc: StudentSubmission['gradeTranscript'], label: string) => {
    if (!doc?.fileBase64) return;
    const dataUrl = `data:application/pdf;base64,${doc.fileBase64}`;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = doc.fileName || `${label}.pdf`;
    link.click();
};

const SimilarityCircle: React.FC<{ score: number }> = ({ score }) => {
    const circumference = 2 * Math.PI * 16;
    const offset = circumference - (score / 100) * circumference;
    const color = score > 75 ? 'stroke-green-500' : score > 50 ? 'stroke-yellow-500' : 'stroke-red-500';

    return (
        <div className="relative flex items-center justify-center w-10 h-10">
            <svg className="absolute w-full h-full" viewBox="0 0 36 36">
                <circle className="stroke-gray-300 dark:stroke-gray-600" strokeWidth="3" fill="transparent" r="16" cx="18" cy="18" />
                <circle className={`transform -rotate-90 origin-center ${color}`} strokeWidth="3" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" fill="transparent" r="16" cx="18" cy="18" />
            </svg>
            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{score}</span>
        </div>
    );
};

const SubmissionProgressBar: React.FC<{ recognitions: RecognitionGroup[] }> = ({ recognitions }) => {
    const total = recognitions.length;
    if (total === 0) return null;
    const processed = recognitions.filter(r => r.status === SubmissionStatus.ACCEPTED || r.status === SubmissionStatus.REJECTED).length;
    const progress = (processed / total) * 100;

    return (
        <div className="w-full">
            <div className="flex justify-between mb-1">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Processing Progress</span>
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{processed} / {total}</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                <div 
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" 
                  style={{ width: `${progress}%` }}
                ></div>
            </div>
        </div>
    );
};

const AdministrativeView: React.FC = () => {
    const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
    const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
    const [expandedRecognitionIds, setExpandedRecognitionIds] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [studentMessageModal, setStudentMessageModal] = useState<{ submissionId: string; recognitionId: string; text: string } | null>(null);
    const [profModal, setProfModal] = useState<{ submissionId: string; recognitionId: string; text: string } | null>(null);

    useEffect(() => {
        (async () => {
            try {
                setIsLoading(true);
                setError(null);
                const data = await api.fetchSubmissions();
                setSubmissions(data);
            } catch (err) {
                console.error("Failed to load submissions", err);
                setError("Unable to load submissions from the server.");
            } finally {
                setIsLoading(false);
            }
        })();
    }, []);

    useEffect(() => {
        setExpandedRecognitionIds(new Set());
    }, [activeSubmissionId]);

    const syncSubmission = (updated: StudentSubmission) => {
        setSubmissions(prev => prev.map(sub => (sub.id === updated.id ? updated : sub)));
    };

    const patchRecognitionLocal = (
        submissionId: string,
        recognitionId: string,
        patch: Partial<RecognitionGroup>,
    ) => {
        setSubmissions(prev =>
            prev.map(sub => {
                if (sub.id !== submissionId) return sub;
                return {
                    ...sub,
                    recognitions: sub.recognitions.map(rec =>
                        rec.id === recognitionId ? { ...rec, ...patch } : rec,
                    ),
                };
            }),
        );
    };

    const handleStatusChange = async (submissionId: string, recognitionId: string, newStatus: SubmissionStatus) => {
        const snapshot = JSON.parse(JSON.stringify(submissions)) as StudentSubmission[];
        patchRecognitionLocal(submissionId, recognitionId, { status: newStatus });
        try {
            const updated = await api.updateRecognition(submissionId, recognitionId, { status: newStatus });
            syncSubmission(updated);
        } catch (err) {
            console.error("Failed to update status", err);
            alert("Failed to update status. Please try again.");
            setSubmissions(snapshot);
        }
    };

    const handleNotesChange = async (submissionId: string, recognitionId: string, newNotes: string) => {
        const snapshot = JSON.parse(JSON.stringify(submissions)) as StudentSubmission[];
        patchRecognitionLocal(submissionId, recognitionId, { notes: newNotes });
        try {
            const updated = await api.updateRecognition(submissionId, recognitionId, { notes: newNotes });
            syncSubmission(updated);
        } catch (err) {
            console.error("Failed to update notes", err);
            alert("Failed to save notes. Please try again.");
            setSubmissions(snapshot);
        }
    };

    const handleStudentMessageSend = async () => {
        if (!studentMessageModal) return;
        const { submissionId, recognitionId, text } = studentMessageModal;
        const snapshot = JSON.parse(JSON.stringify(submissions)) as StudentSubmission[];
        patchRecognitionLocal(submissionId, recognitionId, { studentMessage: text, status: SubmissionStatus.NEEDS_INFO });
        try {
            const updated = await api.updateRecognition(submissionId, recognitionId, { studentMessage: text, status: SubmissionStatus.NEEDS_INFO });
            syncSubmission(updated);
            setStudentMessageModal(null);
        } catch (err) {
            console.error("Failed to send message", err);
            alert("Failed to send message. Please try again.");
            setSubmissions(snapshot);
        }
    };

    const handleProfessorSubmit = async () => {
        if (!profModal) return;
        const { submissionId, recognitionId, text } = profModal;
        const snapshot = JSON.parse(JSON.stringify(submissions)) as StudentSubmission[];
        const rec = submissions.find(s => s.id === submissionId)?.recognitions.find(r => r.id === recognitionId);
        const professorName = rec?.tumCourse.professorName || 'Professor';
        const payload = {
            professorSubmission: {
                professorName,
                professorId: rec?.tumCourse.professorId || undefined,
                notes: text,
                submittedAt: new Date().toISOString(),
            },
            status: SubmissionStatus.IN_REVIEW,
        };
        patchRecognitionLocal(submissionId, recognitionId, { professorSubmission: payload.professorSubmission, status: SubmissionStatus.IN_REVIEW });
        try {
            const updated = await api.updateRecognition(submissionId, recognitionId, payload);
            syncSubmission(updated);
            setProfModal(null);
        } catch (err) {
            console.error("Failed to submit to professor", err);
            alert("Failed to submit to professor. Please try again.");
            setSubmissions(snapshot);
        }
    };

    const toggleRecognition = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setExpandedRecognitionIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    return (
        <>
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8">
                <Header 
                    title="Course Recognition Dashboard"
                    subtitle="Review and manage student course recognition submissions."
                />
                <main className="max-w-5xl mx-auto">
                    <div className="space-y-6">
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Student Submissions ({submissions.length})</h2>
                        {error && <p className="text-red-600">{error}</p>}
                        {isLoading && <p className="text-gray-500 dark:text-gray-400">Loading submissions...</p>}
                        {!isLoading && submissions.length === 0 ? <p className="text-gray-500 dark:text-gray-400">No submissions yet.</p> : null}
                        {submissions.sort((a,b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()).map(sub => (
                            <div key={sub.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
                                <button onClick={() => setActiveSubmissionId(activeSubmissionId === sub.id ? null : sub.id)} className="w-full flex justify-between items-center p-4 text-left gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors rounded-t-xl">
                                    <div className="flex-grow">
                                        <p className="font-bold text-lg text-gray-900 dark:text-white">{formatStudentName(sub.personalInfo)}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Matric. No: {sub.personalInfo.matriculationNo} &bull; Submitted: {new Date(sub.submittedAt).toLocaleDateString()}</p>
                                    </div>
                                    <div className='flex items-center gap-4 flex-shrink-0 w-48'>
                                        <SubmissionProgressBar recognitions={sub.recognitions} />
                                    </div>
                                    <ChevronDownIcon className={`w-6 h-6 transition-transform flex-shrink-0 text-gray-500 ${activeSubmissionId === sub.id ? 'rotate-180' : ''}`} />
                                </button>
                                {activeSubmissionId === sub.id && (
                                    <div className="p-4 border-t border-gray-200 dark:border-gray-600 space-y-4 bg-gray-50/50 dark:bg-gray-900/30 rounded-b-xl">
                                        {sub.recognitions.map(rec => (
                                            <div key={rec.id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                                                <div 
                                                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                                    onClick={(e) => toggleRecognition(rec.id, e)}
                                                >
                                                    <div className="flex-1">
                                                        <p className="font-semibold text-gray-800 dark:text-gray-200">
                                                            {rec.tumCourse.title || 'Untitled Course'} 
                                                            <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">({rec.tumCourse.moduleNo || 'No No.'})</span>
                                                        </p>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">
                                                            Mapped from: {rec.oldCourses.map(c => c.title).join(', ') || 'Unknown'}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                                                        <div className="w-48 sm:w-64">
                                                            <StatusStepper status={rec.status} bare />
                                                        </div>
                                                        <ChevronDownIcon className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${expandedRecognitionIds.has(rec.id) ? 'rotate-180' : ''}`} />
                                                    </div>
                                                </div>

                                                {expandedRecognitionIds.has(rec.id) && (
                                                    <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/20">
                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                                                            <div className="md:col-span-2 space-y-4">
                                                                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                                    <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Previous Course Details</h4>
                                                                    <ul className="space-y-3">
                                                                        {rec.oldCourses.map(oc => (
                                                                            <li key={oc.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center text-sm text-gray-700 dark:text-gray-300 pb-2 border-b border-gray-100 dark:border-gray-700 last:border-0 last:pb-0">
                                                                                <span className="font-semibold">{oc.title}</span>
                                                                                <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 sm:mt-0">
                                                                                    {oc.moduleNo} | {oc.credits} Credits | Grade: {oc.originalGrade}
                                                                                </span>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                                
                                                                {rec.analysis && (
                                                                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800/50">
                                                                        <p className="text-sm text-blue-800 dark:text-blue-200">
                                                                            <span className='font-bold block mb-2'>AI Analysis:</span> 
                                                                            {rec.analysis.analysis}
                                                                        </p>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div className="flex flex-col gap-4">
                                                                <div className="flex flex-col items-center justify-center bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Similarity</span>
                                                                    {rec.analysis ? <SimilarityCircle score={rec.analysis.similarityScore} /> : <span className="text-sm text-gray-400">N/A</span>}
                                                                </div>
                                                                
                                                                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 flex-grow">
                                                                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Student Notes</p>
                                                                    <div className="p-2 bg-gray-50 dark:bg-gray-900 rounded text-xs text-gray-600 dark:text-gray-400 h-32 overflow-y-auto border border-gray-200 dark:border-gray-700 space-y-2">
                                                                        {rec.oldCourses.map((oc, i) => (
                                                                            <div key={oc.id}>
                                                                                <div className="font-bold border-b border-gray-200 dark:border-gray-700 pb-1 mb-1 text-gray-500 dark:text-gray-500">
                                                                                   {oc.title || `Course ${i+1}`}
                                                                               </div>
                                                                               <div className="whitespace-pre-wrap">
                                                                                   {(oc.studentNotes && oc.studentNotes.trim()) ? oc.studentNotes : "-"}
                                                                               </div>
                                                                           </div>
                                                                       ))}
                                                                   </div>
                                                                   {rec.studentResponses && rec.studentResponses.length > 0 && (
                                                                       <div className="mt-4">
                                                                           <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Student Responses</p>
                                                                           <div className="space-y-2 text-xs text-gray-700 dark:text-gray-300">
                                                                               {rec.studentResponses.map((resp, idx) => (
                                                                                   <div key={idx} className="p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded">
                                                                                        {resp || '-'}
                                                                                   </div>
                                                                               ))}
                                                                           </div>
                                                                       </div>
                                                                   )}
                                                                    {rec.additionalDocuments && rec.additionalDocuments.length > 0 && (
                                                                        <div className="mt-4">
                                                                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Additional Documents</p>
                                                                            <div className="flex flex-wrap gap-2">
                                                                                {rec.additionalDocuments.map((doc, idx) => (
                                                                                    <a
                                                                                        key={`${doc.fileName}-${idx}`}
                                                                                        href={`data:application/pdf;base64,${doc.fileBase64}`}
                                                                                        download={doc.fileName || `additional-${idx + 1}.pdf`}
                                                                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 rounded"
                                                                                    >
                                                                                        <DownloadIcon className="w-4 h-4" /> {doc.fileName || `Document ${idx + 1}`}
                                                                                    </a>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                    {rec.professorSubmission?.notes && (
                                                                        <div className="mt-4">
                                                                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Professor Decision</p>
                                                                            <div className="text-xs text-gray-700 dark:text-gray-300">
                                                                                <span className="font-semibold">{rec.status}</span>: {rec.professorSubmission.notes}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        
                                                        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                                                            <div>
                                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                                                                <textarea
                                                                    placeholder="Add notes for student or staff..."
                                                                    value={rec.notes || ''}
                                                                    onChange={e => handleNotesChange(sub.id, rec.id, e.target.value)}
                                                                    className="w-full p-2.5 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm transition-colors resize-y min-h-[80px]"
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                                                            <div className="flex flex-row gap-2 sm:gap-3">
                                                                <button
                                                                    onClick={() => setStudentMessageModal({ submissionId: sub.id, recognitionId: rec.id, text: rec.studentMessage || '' })}
                                                                    className="w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                                                                >
                                                                    Message to Student
                                                                </button>
                                                                <button
                                                                    onClick={() => setProfModal({ submissionId: sub.id, recognitionId: rec.id, text: rec.notes || '' })}
                                                                    className="w-full px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
                                                                >
                                                                    Submit to Professor {rec.tumCourse.professorName ? `(${rec.tumCourse.professorName})` : ''}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                                            <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Student Documents</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                <button
                                                    onClick={() => downloadDocument(sub.gradeTranscript, 'GradeTranscript')}
                                                    disabled={!sub.gradeTranscript?.fileBase64}
                                                    className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    Download Grade Transcript
                                                </button>
                                                <button
                                                    onClick={() => downloadDocument(sub.gradingSystem, 'GradingSystem')}
                                                    disabled={!sub.gradingSystem?.fileBase64}
                                                    className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    Download Grading System
                                                </button>
                                                <button
                                                    onClick={() => downloadDocument(sub.creditSystem, 'CreditSystem')}
                                                    disabled={!sub.creditSystem?.fileBase64}
                                                    className="w-full px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                                                >
                                                    Download Credit System
                                                </button>
                                            </div>
                                            {sub.additionalNotes && (
                                                <div className="mt-3 text-sm text-gray-700 dark:text-gray-300">
                                                    <span className="font-semibold">Additional Notes:</span> {sub.additionalNotes}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </main>
            </div>
        </div>
        {studentMessageModal && (
            <Modal
                title="Message to Student"
                description="Ask the student for more information."
                value={studentMessageModal.text}
                onChange={text => setStudentMessageModal({ ...studentMessageModal, text })}
                onClose={() => setStudentMessageModal(null)}
                onSubmit={handleStudentMessageSend}
                submitLabel="Send"
            />
        )}
        {profModal && (
            <Modal
                title="Submit to Professor"
                description="Provide context for the professor. Notes will be shared."
                value={profModal.text}
                onChange={text => setProfModal({ ...profModal, text })}
                onClose={() => setProfModal(null)}
                onSubmit={handleProfessorSubmit}
                submitLabel="Submit"
            />
        )}
        </>
    );
};

export default AdministrativeView;
