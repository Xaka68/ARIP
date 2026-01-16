import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { MasteryData } from '../../types';

interface MasteryRadarProps {
  data: MasteryData[];
}

const MasteryRadar: React.FC<MasteryRadarProps> = ({ data }) => {
  // Custom Tooltip Component to show Justification
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload; // Access the full MasteryData object
      return (
        <div className="bg-white dark:bg-gray-900 p-3 border border-gray-200 dark:border-gray-700 shadow-xl rounded-lg max-w-xs animate-in fade-in zoom-in duration-200">
          <div className="flex justify-between items-center gap-4 mb-2 border-b border-gray-100 dark:border-gray-800 pb-1">
            <span className="text-xs font-bold text-gray-800 dark:text-gray-100">
              {item.domain}
            </span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold text-white ${
              item.score >= 80 ? 'bg-green-600' : item.score >= 50 ? 'bg-amber-500' : 'bg-red-500'
            }`}>
              {item.score}%
            </span>
          </div>
          <p className="text-[11px] text-gray-600 dark:text-gray-400 italic leading-relaxed">
            {item.justification}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-full w-full min-h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis 
            dataKey="domain" 
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
          />
          <PolarRadiusAxis 
            angle={30} 
            domain={[0, 100]} 
            tick={false} 
            axisLine={false} 
          />
          <Tooltip content={<CustomTooltip />} />
          <Radar
            name="Coverage"
            dataKey="score"
            stroke="#4f46e5"
            fill="#4f46e5"
            fillOpacity={0.4}
            dot={{ r: 4, fillOpacity: 1 }}
            activeDot={{ r: 6 }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MasteryRadar;