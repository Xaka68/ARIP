import React from 'react';
import { FileText, Quote } from 'lucide-react';

interface ReasoningPanelProps {
  text: string;
}

const ReasoningPanel: React.FC<ReasoningPanelProps> = ({ text }) => {
  return (
    <div className="bg-white border border-slate-100 rounded-xl p-6 relative overflow-hidden shadow-sm h-full">
      <div className="absolute top-0 right-0 p-4 text-slate-50 opacity-10 pointer-events-none">
        <Quote size={120} />
      </div>
      <div className="relative z-10 flex flex-col h-full">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
            <FileText size={20} />
          </div>
          <h3 className="text-lg font-semibold text-slate-800">Evaluation Summary</h3>
        </div>
        <div className="flex-grow">
          <p className="text-slate-600 leading-relaxed text-sm text-justify italic">
            "{text}"
          </p>
        </div>
        <div className="mt-6 pt-4 border-t border-slate-50 text-xs text-slate-400 font-medium uppercase tracking-widest">
          Generated Analysis Result
        </div>
      </div>
    </div>
  );
};

export default ReasoningPanel;
