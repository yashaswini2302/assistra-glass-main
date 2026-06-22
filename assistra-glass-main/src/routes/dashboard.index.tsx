import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Users,
  MessageSquare,
  FileText,
  Search,
  Clock,
  Smile,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, CartesianGrid } from "recharts";
import { GlassCard } from "@/components/glass";
import { PageHeader, Panel } from "@/components/dashboard-ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard/")({
  head: () => ({ meta: [{ title: "Dashboard — Nova AI" }] }),
  component: DashboardHome,
});

const cards = [
  { label: "Total Users", value: "12,840", delta: "+8.2%", icon: Users },
  { label: "Total Conversations", value: "48,291", delta: "+12.4%", icon: MessageSquare },
  { label: "Total Documents", value: "3,902", delta: "+4.1%", icon: FileText },
  { label: "Total Queries", value: "182,540", delta: "+18.9%", icon: Search },
  { label: "Avg Response Time", value: "1.2s", delta: "-0.3s", icon: Clock },
  { label: "Satisfaction Score", value: "4.9/5", delta: "+0.2", icon: Smile },
];

const chartData = [
  { day: "Mon", v: 320 },
  { day: "Tue", v: 480 },
  { day: "Wed", v: 410 },
  { day: "Thu", v: 620 },
  { day: "Fri", v: 720 },
  { day: "Sat", v: 540 },
  { day: "Sun", v: 690 },
];

const activity = [
  { who: "Ava", what: "resolved a billing ticket", when: "2m ago" },
  { who: "Nova AI", what: "summarized 14 conversations", when: "18m ago" },
  { who: "Marcus", what: "uploaded product-guide.pdf", when: "1h ago" },
  { who: "Priya", what: "started a voice session", when: "3h ago" },
];

function DashboardHome() {
  return (
    <div>
      <PageHeader
        title="Welcome back 👋"
        subtitle="Here's what's happening across your support workspace today."
        action={
          <Button asChild variant="hero">
            <Link to="/dashboard/chat">
              <Sparkles className="h-4 w-4" /> Ask Nova
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c, i) => (
          <GlassCard key={c.label} delay={i * 0.06}>
            <div className="flex items-start justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-aurora glow">
                <c.icon className="h-5 w-5 text-primary-foreground" />
              </span>
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <ArrowUpRight className="h-3 w-3" /> {c.delta}
              </span>
            </div>
            <p className="mt-4 font-display text-3xl font-bold">{c.value}</p>
            <p className="text-sm text-muted-foreground">{c.label}</p>
          </GlassCard>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Daily conversations</h2>
            <span className="text-xs text-muted-foreground">Last 7 days</span>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="oklch(0.65 0.22 290)" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="oklch(0.65 0.22 290)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.05 285 / 8%)" />
              <XAxis dataKey="day" stroke="oklch(0.72 0.03 280)" tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "oklch(0.2 0.04 274)",
                  border: "1px solid oklch(0.85 0.05 285 / 14%)",
                  borderRadius: 12,
                  color: "white",
                }}
              />
              <Area type="monotone" dataKey="v" stroke="oklch(0.7 0.2 290)" strokeWidth={2.5} fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <h2 className="mb-4 font-semibold">Recent activity</h2>
          <ul className="space-y-4">
            {activity.map((a, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold">
                  {a.who.charAt(0)}
                </span>
                <div className="min-w-0 text-sm">
                  <p>
                    <span className="font-medium">{a.who}</span>{" "}
                    <span className="text-muted-foreground">{a.what}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{a.when}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
