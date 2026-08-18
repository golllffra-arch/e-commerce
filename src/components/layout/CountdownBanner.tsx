"use client";

import { useEffect, useState } from "react";
import { FESTIVAL } from "@/lib/constants";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function CountdownBanner() {
  const [left, setLeft] = useState<{
    days: number;
    hours: number;
    mins: number;
    secs: number;
    done: boolean;
  }>({ days: 0, hours: 0, mins: 0, secs: 0, done: false });

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const ms = FESTIVAL.end.getTime() - now;
      if (ms <= 0) {
        setLeft({ days: 0, hours: 0, mins: 0, secs: 0, done: true });
        return;
      }
      setLeft({
        days: Math.floor(ms / 86400000),
        hours: Math.floor((ms / 3600000) % 24),
        mins: Math.floor((ms / 60000) % 60),
        secs: Math.floor((ms / 1000) % 60),
        done: false,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (left.done) return null;

  return (
    <div className="bg-stone-900 px-4 py-2 text-center text-xs font-semibold text-amber-300 sm:text-sm">
      ⏳ Festival window is live — festival prints are limited stock.{" "}
      <span className="tabular-nums">
        Ends in {left.days}d {pad(left.hours)}h {pad(left.mins)}m {pad(left.secs)}s
      </span>
    </div>
  );
}