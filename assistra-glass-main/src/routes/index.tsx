import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  MessageSquare,
  FileText,
  Image as ImageIcon,
  Mic,
  BarChart3,
  Users,
  Ticket,
  ListChecks,
  Sparkles,
  ArrowRight,
  Star,
} from "lucide-react";
import heroAi from "@/assets/hero-ai.png";
import { AmbientBackground } from "@/components/ambient-background";
import { Navbar, Footer } from "@/components/site-chrome";
import { GlassCard, Reveal, stagger, fadeUp } from "@/components/glass";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nova AI — AI-Powered Customer Support Platform" },
      {
        name: "description",
        content:
          "Automate customer support, analyze conversations, and provide instant intelligent assistance with Nova AI.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: MessageSquare, title: "AI Chat Support", desc: "Instant, human-like answers powered by streaming AI across every channel." },
  { icon: FileText, title: "PDF Knowledge Base", desc: "Upload docs and let the assistant answer from your own knowledge." },
  { icon: ImageIcon, title: "Image Understanding", desc: "Analyze screenshots and images, extract text, and surface insights." },
  { icon: Mic, title: "Voice Assistant", desc: "Natural speech-to-text and text-to-speech voice conversations." },
  { icon: BarChart3, title: "Conversation Analytics", desc: "Track volume, sentiment, response times and satisfaction." },
  { icon: Users, title: "Team Collaboration", desc: "Shared inboxes, assignments and notes keep your team aligned." },
  { icon: Ticket, title: "Ticket Management", desc: "Auto-route, prioritize and resolve tickets without the busywork." },
  { icon: ListChecks, title: "Conversation Summaries", desc: "Auto summaries with key points, decisions and action items." },
  { icon: Sparkles, title: "Customer Insights", desc: "Understand intent and trends to delight every customer." },
];

const stats = [
  { value: "2.4M+", label: "Conversations handled" },
  { value: "63%", label: "Faster resolutions" },
  { value: "4.9/5", label: "Customer satisfaction" },
  { value: "120+", label: "Languages supported" },
];

const testimonials = [
  { name: "Ava Chen", role: "Head of Support, Lumina", quote: "Nova AI cut our response times in half and our customers love it." },
  { name: "Marcus Reed", role: "COO, Drift Labs", quote: "The analytics alone paid for the platform. Insightful and beautiful." },
  { name: "Priya Nair", role: "CX Lead, Northwind", quote: "Voice and document understanding feel genuinely magical." },
];

function Landing() {
  return (
    <div className="relative min-h-screen">
      <AmbientBackground />
      <Navbar />

      {/* Hero */}
      <section className="relative mx-auto flex max-w-6xl flex-col items-center gap-12 px-4 pb-24 pt-36 lg:flex-row lg:pt-44">
        <motion.div
          initial="hidden"
          animate="show"
          variants={stagger}
          className="flex-1 text-center lg:text-left"
        >
          <motion.div variants={fadeUp} className="mb-6 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Next-gen AI customer support
          </motion.div>
          <motion.h1 variants={fadeUp} className="font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            <span className="text-gradient">AI-Powered</span> Customer Support Platform
          </motion.h1>
          <motion.p variants={fadeUp} className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground lg:mx-0">
            Automate customer support, analyze conversations, and provide instant intelligent assistance.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <Button asChild variant="hero" size="xl">
              <Link to="/signup">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="glass" size="xl">
              <Link to="/dashboard">Live demo</Link>
            </Button>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1"
        >
          <motion.img
            src={heroAi}
            alt="AI assistant helping customers with floating chat bubbles"
            width={1024}
            height={1024}
            className="mx-auto w-full max-w-md drop-shadow-2xl"
            animate={{ y: [0, -18, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s, i) => (
            <GlassCard key={s.label} delay={i * 0.08} className="text-center">
              <p className="font-display text-3xl font-bold text-gradient">{s.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Everything your support team needs</h2>
          <p className="mt-4 text-muted-foreground">
            A complete AI toolkit to automate, understand, and elevate every customer interaction.
          </p>
        </Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <GlassCard key={f.title} delay={(i % 3) * 0.08}>
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-aurora glow">
                <f.icon className="h-6 w-6 text-primary-foreground" />
              </span>
              <h3 className="text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Showcase */}
      <section id="showcase" className="mx-auto max-w-6xl px-4 py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Loved by modern support teams</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <GlassCard key={t.name} delay={i * 0.1}>
              <div className="mb-3 flex gap-1 text-primary">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="text-foreground/90">“{t.quote}”</p>
              <div className="mt-4">
                <p className="font-semibold">{t.name}</p>
                <p className="text-sm text-muted-foreground">{t.role}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-20">
        <GlassCard className="glass-strong overflow-hidden p-10 text-center sm:p-16">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">
            Ready to transform your <span className="text-gradient">customer support</span>?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Join thousands of teams delivering instant, intelligent assistance. Free to start.
          </p>
          <div className="mt-8 flex justify-center">
            <Button asChild variant="hero" size="xl">
              <Link to="/signup">
                Get started free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </GlassCard>
      </section>

      <Footer />
    </div>
  );
}
