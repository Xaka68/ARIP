import React from 'react';
import { Check, X, BookOpen, MinusCircle, ShieldCheck, Target } from 'lucide-react';
import ScoreGauge from '../../../components/evaluation/ScoreGauge'; 
import WorkloadCard from '../../../components/evaluation/WorkloadCard';
import TopicsChart from '../../../components/evaluation/TopicsChart';
import MasteryRadar from '../../../components/evaluation/MasteryRadar';

interface ComparisonReportProps {
  evaluation: any; // Use your actual Recognition['evaluation'] type
}

const ComparisonReport: React.FC<ComparisonReportProps> = ({ evaluation }) => {
  if (!evaluation) return null;

  return (
    <div className="mt-4 space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ScoreGauge score={evaluation.match_probability} label="Match Probability" />
        <WorkloadCard data={evaluation.workload_comparison} />
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
          <h4 className="text-sm font-bold flex items-center gap-2 mb-2 text-gray-700 dark:text-gray-200">
            <BookOpen size={16} className="text-blue-500"/> Topic Distribution
          </h4>
          <TopicsChart gapAnalysis={evaluation.gap_analysis} />
        </div>
      </div>

      {/* Gap Analysis Grid */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-4 flex items-center gap-2">
          <Target size={18} /> Detailed Gap Analysis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Covered */}
          <div className="bg-green-50/50 dark:bg-green-900/10 p-4 rounded-lg border border-green-100 dark:border-green-900/30">
            <div className="flex items-center gap-2 mb-3 text-green-700 dark:text-green-400 font-bold text-xs uppercase">
              <Check size={14} /> Covered
            </div>
            <ul className="space-y-1.5">
              {evaluation.gap_analysis?.covered.map((topic: string, i: number) => (
                <li key={i} className="text-[11px] text-gray-600 dark:text-gray-300 flex items-start gap-2 leading-tight">
                  <span className="mt-1 w-1.5 h-1.5 bg-green-500 rounded-full flex-shrink-0" /> {topic}
                </li>
              ))}
            </ul>
          </div>

          {/* Partial */}
          <div className="bg-amber-50/50 dark:bg-amber-900/10 p-4 rounded-lg border border-amber-100 dark:border-amber-900/30">
            <div className="flex items-center gap-2 mb-3 text-amber-700 dark:text-amber-400 font-bold text-xs uppercase">
              <MinusCircle size={14} /> Partial
            </div>
            <ul className="space-y-1.5">
              {evaluation.gap_analysis?.partially_covered.map((topic: string, i: number) => (
                <li key={i} className="text-[11px] text-gray-600 dark:text-gray-300 flex items-start gap-2 leading-tight">
                  <span className="mt-1 w-1.5 h-1.5 bg-amber-500 rounded-full flex-shrink-0" /> {topic}
                </li>
              ))}
            </ul>
          </div>

          {/* Not Covered */}
          <div className="bg-red-50/50 dark:bg-red-900/10 p-4 rounded-lg border border-red-100 dark:border-red-900/30">
            <div className="flex items-center gap-2 mb-3 text-red-700 dark:text-red-400 font-bold text-xs uppercase">
              <X size={14} /> Not Covered
            </div>
            <ul className="space-y-1.5">
              {evaluation.gap_analysis?.not_covered.map((topic: string, i: number) => (
                <li key={i} className="text-[11px] text-gray-600 dark:text-gray-300 flex items-start gap-2 leading-tight">
                  <span className="mt-1 w-1.5 h-1.5 bg-red-500 rounded-full flex-shrink-0" /> {topic}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Mastery Radar Section */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
         <h3 className="text-sm font-bold mb-4 flex items-center gap-2 text-gray-700 dark:text-gray-200">
            <ShieldCheck className="text-indigo-500" /> AI Competency Mapping
         </h3>
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="flex justify-center h-[300px]">
              <MasteryRadar data={evaluation.mastery_map || []} />
            </div>
            <div className="space-y-4">
               {evaluation.key_insight && (
                 <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs italic border-l-4 border-blue-500 dark:text-blue-200">
                   <strong>Foundational Strengths:</strong> {evaluation.key_insight}
                 </div>
               )}
               {evaluation.critical_deviation && (
                 <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg text-xs italic border-l-4 border-red-500 dark:text-red-200">
                   <strong>Critical Deviations:</strong> {evaluation.critical_deviation}
                 </div>
               )}
            </div>
         </div>
      </div>
    </div>
  );
};

export default ComparisonReport;