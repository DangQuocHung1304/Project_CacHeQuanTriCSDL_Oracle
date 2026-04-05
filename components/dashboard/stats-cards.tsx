import { Activity, Clock3, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type DashboardSummary = {
  total_present: number;
  total_still_in: number;
  total_late: number;
};

interface StatsCardsProps {
  summary: DashboardSummary;
}

export function StatsCards({ summary }: StatsCardsProps) {
  const cards = [
    {
      title: "Số người chấm công",
      value: summary.total_present,
      description: "Tổng nhân sự đã ghi nhận trong ngày",
      icon: Users,
      iconClass: "text-sky-600",
      panelClass: "bg-sky-500/10",
    },
    {
      title: "Đang ở công ty",
      value: summary.total_still_in,
      description: "Nhân sự chưa thực hiện check-out",
      icon: Activity,
      iconClass: "text-emerald-600",
      panelClass: "bg-emerald-500/10",
    },
    {
      title: "Đi muộn",
      value: summary.total_late,
      description: "Nhân sự check-in trễ hơn quy định",
      icon: Clock3,
      iconClass: "text-rose-600",
      panelClass: "bg-rose-500/10",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.title} className="border-0 ring-1 ring-zinc-200/70 shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-zinc-600">{card.title}</CardDescription>
              <div className={`rounded-lg p-2 ${card.panelClass}`}>
                <card.icon className={`size-4 ${card.iconClass}`} />
              </div>
            </div>
            <CardTitle className="text-3xl font-semibold text-zinc-900">{card.value}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-zinc-500">{card.description}</CardContent>
        </Card>
      ))}
    </section>
  );
}
