import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  Legend,
} from "recharts";
import { Users, MessageSquare, FileText, Clock } from "lucide-react";
import { GlassCard } from "@/components/glass";
import { PageHeader, Panel } from "@/components/dashboard-ui";

export const Route = createFileRoute("/dashboard/analytics")({
  head: () => ({ meta: [{ title: "Analytics — Nova AI" }] }),
  component: AnalyticsPage,
});

const tooltipStyle = {
  background: "oklch(0.2 0.04 274)",
  border: "1px solid oklch(0.85 0.05 285 / 14%)",
  borderRadius: 12,
  color: "white",
};

const overview = [
  { label: "Total Users", value: "12,840", icon: Users },
  { label: "Conversations", value: "48,291", icon: MessageSquare },
  { label: "Documents", value: "3,902", icon: FileText },
  { label: "Avg Response", value: "1.2s", icon: Clock },
];

const monthly = [
  { m: "Jan", c: 2400 }, { m: "Feb", c: 3100 }, { m: "Mar", c: 2900 },
  { m: "Apr", c: 4200 }, { m: "May", c: 4800 }, { m: "Jun", c: 5600 },
];
const growth = [
  { m: "Jan", u: 1200 }, { m: "Feb", u: 2100 }, { m: "Mar", u: 3400 },
  { m: "Apr", u: 5200 }, { m: "May", u: 8100 }, { m: "Jun", u: 12840 },
];
const topics = [
  { name: "Billing", value: 38 },
  { name: "Technical", value: 27 },
  { name: "Onboarding", value: 20 },
  { name: "General", value: 15 },
];
const colors = ["oklch(0.65 0.22 290)", "oklch(0.62 0.2 250)", "oklch(0.7 0.18 200)", "oklch(0.72 0.2 330)"];

function AnalyticsPage() {
  return (
    <div>
      <PageHeader title="Analytics" subtitle="Understand conversation volume, growth and trends." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overview.map((c, i) => (
          <GlassCard key={c.label} delay={i * 0.06}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-aurora glow">
              <c.icon className="h-5 w-5 text-primary-foreground" />
            </span>
            <p className="mt-3 font-display text-2xl font-bold">{c.value}</p>
            <p className="text-sm text-muted-foreground">{c.label}</p>
          </GlassCard>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-4 font-semibold">Monthly activity</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.05 285 / 8%)" />
              <XAxis dataKey="m" stroke="oklch(0.72 0.03 280)" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "oklch(0.65 0.22 290 / 10%)" }} />
              <Bar dataKey="c" radius={[8, 8, 0, 0]} fill="oklch(0.65 0.22 290)" />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <h2 className="mb-4 font-semibold">User growth</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={growth}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.05 285 / 8%)" />
              <XAxis dataKey="m" stroke="oklch(0.72 0.03 280)" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="u" stroke="oklch(0.62 0.2 250)" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <h2 className="mb-4 font-semibold">Popular topics</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={topics} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={4}>
                {topics.map((_, i) => (
                  <Cell key={i} fill={colors[i]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <h2 className="mb-4 font-semibold">Document uploads</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.05 285 / 8%)" />
              <XAxis dataKey="m" stroke="oklch(0.72 0.03 280)" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "oklch(0.62 0.2 250 / 10%)" }} />
              <Bar dataKey="c" radius={[8, 8, 0, 0]} fill="oklch(0.7 0.18 200)" />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
}
