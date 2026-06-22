import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Check, Sparkles, Users, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/dashboard-ui";
import { GlassCard } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/subscription")({
  head: () => ({ meta: [{ title: "Subscription — Nova AI" }] }),
  component: SubscriptionPage,
});

type Plan = {
  id: string;
  name: string;
  price: string;
  period: string;
  tagline: string;
  highlight?: boolean;
  icon: typeof Sparkles;
  features: string[];
};

const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    price: "$0",
    period: "/mo",
    tagline: "Future plan placeholder",
    icon: Sparkles,
    features: [
      "Unlimited AI Chat",
      "Unlimited Documents",
      "Unlimited Images",
      "Unlimited Voice Usage",
    ],
  },
  {
    id: "professional",
    name: "Professional",
    price: "$29",
    period: "/mo",
    tagline: "Future plan placeholder",
    highlight: true,
    icon: Zap,
    features: [
      "Unlimited AI Chat",
      "Unlimited Documents",
      "Unlimited Images",
      "Unlimited Voice Usage",
      "Team Collaboration",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    period: "",
    tagline: "Future plan placeholder",
    icon: Users,
    features: [
      "Unlimited AI Chat",
      "Unlimited Documents",
      "Unlimited Images",
      "Unlimited Voice Usage",
      "Advanced Analytics",
      "API Access",
    ],
  },
];

function SubscriptionPage() {
  const [current] = useState("starter");

  return (
    <div>
      <PageHeader
        title="Subscription"
        subtitle="All features are currently unlimited for every user. Choose a plan to support future development."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((p, idx) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }}
          >
            <GlassCard
              hover={false}
              className={cn(
                "relative flex h-full flex-col",
                p.highlight && "ring-2 ring-primary",
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-aurora px-3 py-1 text-xs font-semibold text-primary-foreground">
                  Most popular
                </span>
              )}
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-aurora">
                  <p.icon className="h-5 w-5 text-primary-foreground" />
                </span>
                <div>
                  <h3 className="font-display text-lg">{p.name}</h3>
                  <p className="text-xs text-muted-foreground">{p.tagline}</p>
                </div>
              </div>
              <div className="mt-5 flex items-baseline gap-1">
                <span className="font-display text-4xl">{p.price}</span>
                <span className="text-sm text-muted-foreground">{p.period}</span>
              </div>
              <ul className="mt-5 flex-1 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                variant={p.highlight ? "hero" : "glass"}
                className="mt-6 w-full"
                onClick={() =>
                  toast.success(
                    `${p.name} selected — all features remain unlimited.`,
                  )
                }
              >
                {current === p.id ? "Current plan" : `Choose ${p.name}`}
              </Button>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl bg-aurora/10 p-5 text-sm text-muted-foreground">
        <strong className="text-foreground">Note:</strong> Nova AI is currently
        free with unlimited access to every feature for all users. Plans above
        are placeholders for future monetization and do not restrict any
        functionality today.
      </div>
    </div>
  );
}
