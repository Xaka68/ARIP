import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { MasteryData } from '../../types';

interface MasteryRadarProps {
  data: MasteryData[];
}

const MasteryRadar: React.FC<MasteryRadarProps> = ({ data }) => {
  // Recharts Radar expects the data keys to match the ones in Radar component
  const chartData = data.map(item => ({
    subject: item.domain,
    A: item.score,
    fullMark: 100,
  }));

  return (
    <div className="h-80 w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
          />
          <PolarRadiusAxis 
            angle={30} 
            domain={[0, 100]} 
            tick={false}
            axisLine={false}
          />
          <Radar
            name="Applicant Mastery"
            dataKey="A"
            stroke="#3b82f6"
            fill="#3b82f6"
            fillOpacity={0.5}
            animationDuration={1500}
          />
          <Tooltip 
             contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
             formatter={(value: number) => [`${value}%`, 'Mastery Score']}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MasteryRadar;
