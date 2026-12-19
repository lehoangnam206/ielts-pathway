"use client";

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";

interface SkillRadarProps {
  data: { skill: string; band: number; target: number }[];
}

export function SkillRadar({ data }: SkillRadarProps) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="#E2E8F0" />
          <PolarAngleAxis dataKey="skill" tick={{ fill: "#0F172A", fontSize: 12, fontWeight: 500 }} />
          <PolarRadiusAxis domain={[0, 9]} tickCount={4} tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} />
          <Radar name="Target" dataKey="target" stroke="#F59E0B" strokeDasharray="4 4" fill="#F59E0B" fillOpacity={0.05} />
          <Radar name="Your band" dataKey="band" stroke="#4F46E5" strokeWidth={2} fill="#4F46E5" fillOpacity={0.22} />
          <Tooltip
            formatter={(value, name) => [Number(value) > 0 ? Number(value).toFixed(1) : "No data yet", name]}
            contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
