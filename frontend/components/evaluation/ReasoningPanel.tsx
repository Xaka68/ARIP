import React from 'react';
import { FileText, Quote } from 'lucide-react';

interface ReasoningPanelProps {
  text: string;
}

const ReasoningPanel: React.FC<ReasoningPanelProps> = ({ text }) => {
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 relative overflow-hidden shadow-sm h-full">
      {/* Decorative Quote Icon Background */}
      <div className="absolute top-0 right-0 p-4 text-blue-500/10 dark:text-blue-400/5 pointer-events-none">
        <Quote size={120} />
      </div>

      <div className="relative z-10 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
            <FileText size={20} />
          </div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
            Evaluation Summary
          </h3>
        </div>

        {/* The Blue Styled Box You Requested */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800/50">
          <p className="text-sm text-blue-800 dark:text-blue-200 italic leading-relaxed">
            <span className="font-bold not-italic">Summary Reasoning:</span> "{text}"
          </p>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 text-[10px] text-gray-400 dark:text-gray-500 font-medium uppercase tracking-widest">
          AI Generated Analysis Result
        </div>
      </div>
    </div>
  );
};

export default ReasoningPanel;