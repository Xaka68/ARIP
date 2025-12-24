import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { GapAnalysis } from '../../types';

interface TopicsChartProps {
  gapAnalysis: GapAnalysis;
}

const TopicsChart: React.FC<TopicsChartProps> = ({ gapAnalysis }) => {
  const coveredCount = gapAnalysis.covered.length;
  const partialCount = gapAnalysis.partially_covered.length;
  const notCoveredCount = gapAnalysis.not_covered.length;

  const data = [
    { name: 'Covered', value: coveredCount },
    { name: 'Partial', value: partialCount },
    { name: 'Not Covered', value: notCoveredCount },
  ];

  const COLORS = ['#10b981', '#f59e0b', '#ef4444']; // Green, Amber, Red

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            fill="#8884d8"
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            itemStyle={{ color: '#1e293b' }}
          />
          <Legend verticalAlign="bottom" height={36}/>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TopicsChart;
