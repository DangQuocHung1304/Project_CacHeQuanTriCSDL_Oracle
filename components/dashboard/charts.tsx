"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
  XAxis,
  YAxis,
} from "recharts";

interface FingerprintStatusDataPoint {
  name: string;
  value: number;
}

interface MonthlySummaryDataPoint {
  employeeId: number;
  fullName: string;
  totalDaysWorked: number;
}

const PIE_COLORS = ["#2563eb", "#f97316", "#16a34a", "#64748b"];

export function FingerprintStatusChart({
  data,
}: {
  data: FingerprintStatusDataPoint[];
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={56}
            outerRadius={90}
            paddingAngle={3}
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${Number(value ?? 0)} người`, String(name ?? "")]} 
            labelFormatter={() => "Trạng thái đăng ký"}
          />
          <Legend verticalAlign="bottom" height={36} formatter={(value) => value} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlySummaryBarChart({
  data,
}: {
  data: MonthlySummaryDataPoint[];
}) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 28 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="fullName"
            angle={-25}
            textAnchor="end"
            interval={0}
            height={64}
            label={{ value: "Nhân viên", position: "insideBottom", offset: -10 }}
          />
          <YAxis
            allowDecimals={false}
            label={{ value: "Số ngày công", angle: -90, position: "insideLeft" }}
          />
          <Tooltip
            formatter={(value) => [`${Number(value ?? 0)} ngày`, "Tổng số ngày làm"]}
            labelFormatter={(label) => `Nhân viên: ${String(label ?? "")}`}
          />
          <Bar dataKey="totalDaysWorked" fill="#14b8a6" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
