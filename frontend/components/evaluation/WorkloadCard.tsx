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
    <div className="flex flex-col p-6 bg-white rounded-xl shadow-sm border border-slate-100 h-full">
      <div className="flex items-center gap-2 mb-4">
        <div className={`p-2 rounded-lg ${isSufficient ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
          <Clock size={24} />
        </div>
        <h3 className="text-lg font-semibold text-slate-800">Workload Check</h3>
      </div>
      
      <div className="flex-grow flex flex-col justify-center">
        <div className="flex items-center gap-2 mb-2">
           {isSufficient ? (
             <CheckCircle2 className="text-green-500" size={20} />
           ) : (
             <AlertCircle className="text-red-500" size={20} />
           )}
           <span className={`font-bold text-xl ${isSufficient ? 'text-green-700' : 'text-red-700'}`}>
             {data.status}
           </span>
        </div>
        <p className="text-slate-600 text-sm leading-relaxed">
          {data.details}
        </p>
      </div>
    </div>
  );
};

export default WorkloadCard;
