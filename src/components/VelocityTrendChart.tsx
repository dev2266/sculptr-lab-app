import React from 'react';
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip } from 'recharts';
import { cn } from '../lib/utils';

export interface FatiguePoint {
  date: string;
  fatigue: number;
}

export const VelocityTrendChart: React.FC<{ data: FatiguePoint[]; compact?: boolean }> = ({ data, compact = false }) => {
  if (!data || data.length === 0) {
    return null;
  }

  const lastValue = data[data.length - 1].fatigue;
  const prevValue = data.length > 1 ? data[data.length - 2].fatigue : lastValue;
  const isImproving = lastValue <= prevValue;

  return (
    <div className={cn('space-y-3', compact && 'space-y-2')}>
      {!compact && (
        <div className="flex items-center justify-between px-1">
          <div className="flex flex-col">
            <span className="text-[0.8125rem] font-medium text-[#B5B5B5]">High-effort sets</span>
            <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] mt-1 tabular-nums">
              {Math.round(lastValue)}%
            </div>
          </div>
          {data.length > 1 && (
            <div className="text-right">
              <div className="text-[0.8125rem] text-[#B5B5B5]">Change</div>
              <div className={cn('text-[0.8125rem] font-semibold tabular-nums', isImproving ? 'text-[#C87533]' : 'text-[#B5B5B5]')}>
                {isImproving ? '↓' : '↑'} {Math.abs(Math.round((lastValue - prevValue) * 10) / 10)}%
              </div>
            </div>
          )}
        </div>
      )}

      <div className={cn('w-full', compact ? 'h-24' : 'h-40')}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
            <XAxis dataKey="date" hide />
            <YAxis hide domain={[0, 100]} />

            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-[#17181A] border border-[#26282C] px-3 py-2 rounded-[12px]">
                      <div className="text-[0.75rem] text-[#B5B5B5] mb-1">{payload[0].payload.date}</div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[0.8125rem] text-[#B5B5B5]">High fatigue</span>
                        <span className="text-[0.8125rem] font-semibold text-[#F2F2F0] tabular-nums">
                          {Math.round(payload[0].value as number)}%
                        </span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            <Line
              type="monotone"
              dataKey="fatigue"
              stroke="#C87533"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#C87533', strokeWidth: 0 }}
              activeDot={{ r: 4, fill: '#C87533', stroke: '#17181A', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
