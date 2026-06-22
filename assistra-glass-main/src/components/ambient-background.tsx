import { motion } from "framer-motion";
import { useEffect, useState } from "react";

type Particle = { id: number; left: number; top: number; size: number; duration: number; delay: number };

/** Floating glowing orbs + subtle particle field. Purely decorative. */
export function AmbientBackground() {
  // Generate particles only on the client to avoid SSR hydration mismatches.
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    setParticles(
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 2 + Math.random() * 4,
        duration: 6 + Math.random() * 10,
        delay: Math.random() * 6,
      })),
    );
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-32 top-[-10%] h-[460px] w-[460px] rounded-full bg-primary/30 blur-[120px] animate-pulse-glow" />
      <div className="absolute right-[-10%] top-1/4 h-[420px] w-[420px] rounded-full bg-accent/25 blur-[130px] animate-float-slow" />
      <div className="absolute bottom-[-15%] left-1/3 h-[400px] w-[400px] rounded-full bg-fuchsia-500/20 blur-[130px] animate-float" />

      {particles.map((p) => (
        <motion.span
          key={p.id}
          className="absolute rounded-full bg-white/40"
          style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size }}
          animate={{ y: [0, -40, 0], opacity: [0, 0.8, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
