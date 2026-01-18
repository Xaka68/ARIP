import React from 'react';
import { Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { WorkloadComparison } from '../../types';

interface WorkloadCardProps {
  data: WorkloadComparison;
}

const WorkloadCard: React.FC<WorkloadCardProps> = ({ data }) => {
  const isSufficient = data.status === "Sufficient";
  
  // Extract hours from string if possible for a visual bar, 
  // otherwise just display text. 
  // "Applicant Workload: 240h vs TUM: 240h"
  const hoursRegex = /(\d+)h/;
  const matches = data.details.match(hoursRegex);
  const hours = matches ? parseInt(matches[1]) : 0;

  return (
    <div className="flex flex-col p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-slate-100 dark:border-gray-700 h-full">
      <div className="flex items-center gap-2 mb-4">
        <div className={`p-2 rounded-lg ${isSufficient ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300'}`}>
          <Clock size={24} />
        </div>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Workload Check</h3>
      </div>
      
      <div className="flex-grow flex flex-col justify-center">
        <div className="flex items-center gap-2 mb-2">
           {isSufficient ? (
             <CheckCircle2 className="text-green-500" size={20} />
           ) : (
             <AlertCircle className="text-red-500" size={20} />
           )}
           <span className={`font-bold text-xl ${isSufficient ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
             {data.status}
           </span>
        </div>
        <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
          {data.details}
        </p>
      </div>
    </div>
  );
};

export default WorkloadCard;
