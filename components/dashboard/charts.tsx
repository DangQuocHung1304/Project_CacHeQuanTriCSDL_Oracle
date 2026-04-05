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

export interface FingerprintStatusDataPoint {
  name: string;
  value: number;
}

export interface MonthlySummaryDataPoint {
  employee_id: number;
  fullName: string;
  totalDaysWorked: number;
  totalLateDays: number;
}

const PIE_COLORS = ["#0f766e", "#3b82f6", "#f97316", "#64748b"];

export function FingerprintStatusChart({
  data,
}: {
  data: FingerprintStatusDataPoint[];
}) {
  const hasData = data.length > 0;

  return (
    <div className="h-72 w-full min-w-0 min-h-[18rem]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
        <PieChart>
          <Pie
            data={hasData ? data : [{ name: "Chưa có dữ liệu", value: 1 }]}
            dataKey="value"
            nameKey="name"
            innerRadius={56}
            outerRadius={90}
            paddingAngle={3}
          >
            {(hasData ? data : [{ name: "Chưa có dữ liệu", value: 1 }]).map((entry, index) => (
              <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${Number(value ?? 0)} người`, String(name ?? "")]} 
            labelFormatter={() => "Trạng thái đăng ký"}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => value}
            wrapperStyle={{ fontSize: 12 }}
          />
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
  const chartData = data.map((item) => ({
    name: item.fullName,
    totalDaysWorked: item.totalDaysWorked,
    totalLateDays: item.totalLateDays,
  }));

  return (
    <div className="h-80 w-full min-w-0 min-h-[20rem]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={280}>
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 28 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="name"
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
            formatter={(value, label) => {
              if (label === "Số ngày đi muộn") {
                return [`${Number(value ?? 0)} ngày`, "Số ngày đi muộn"];
              }

              return [`${Number(value ?? 0)} ngày`, "Tổng số ngày làm"];
            }}
            labelFormatter={(label) => `Nhân viên: ${String(label ?? "")}`}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar name="Tổng ngày công" dataKey="totalDaysWorked" fill="#0f766e" radius={[6, 6, 0, 0]} />
          <Bar name="Số ngày đi muộn" dataKey="totalLateDays" fill="#f97316" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
