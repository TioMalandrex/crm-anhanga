import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, parseISO } from 'date-fns';

export default function AtendimentosChart({ atendByDay }) {
  const data = Object.entries(atendByDay || {})
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
        <defs>
          <linearGradient id="atendGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D92323" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#D92323" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey="date"
          tickFormatter={(d) => format(parseISO(d), 'dd/MM')}
          tick={{ fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip
          labelFormatter={(d) => format(parseISO(d), 'dd/MM/yyyy')}
          contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid hsl(var(--border))' }}
        />
        <Area type="monotone" dataKey="count" stroke="#D92323" strokeWidth={2} fill="url(#atendGrad)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}