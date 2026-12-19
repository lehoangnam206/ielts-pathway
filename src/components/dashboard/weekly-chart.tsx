"use client";

import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface WeeklyChartProps {
  data: { label: string; minutes: number; isToday: boolean }[];
  goal: number;
}

export function WeeklyChart({ data, goal }: WeeklyChartProps) {
  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#64748B", fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: "#94A3B8", fontSize: 10 }} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "#F1F5F9" }}
            formatter={(value) => [`${String(value)} min`, "Studied"]}
            contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }}
          />
          <ReferenceLine y={goal} stroke="#F59E0B" strokeDasharray="4 4" />
          <Bar dataKey="minutes" radius={[4, 4, 0, 0]} maxBarSize={28}>
            {data.map((d) => (
              <Cell key={d.label} fill={d.minutes >= goal ? "#10B981" : d.isToday ? "#4F46E5" : "#A5B4FC"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
