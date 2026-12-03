import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { GlassCard } from "@/components/ui/glass-card";
import { GlassSurface } from "@/components/ui/glass";
import { cn } from "@/lib/utils";

interface DateOption {
  weekday: string;
  day: number;
  votes: number;
  leading?: boolean;
}

interface PreviewTask {
  label: string;
  done: boolean;
}

const dateOptions: DateOption[] = [
  { weekday: "Sat", day: 14, votes: 3 },
  { weekday: "Sat", day: 21, votes: 5, leading: true },
  { weekday: "Sun", day: 22, votes: 2 },
];

const tasks: PreviewTask[] = [
  { label: "Book the cabin", done: true },
  { label: "Plan the route", done: false },
];

const participants = [
  { initials: "AK", color: "bg-indigo-500" },
  { initials: "MW", color: "bg-orange-500" },
  { initials: "JN", color: "bg-teal-500" },
];

// Static marketing illustration, so it exposes a single label to assistive
// tech and contains no interactive controls.
export function EventPreviewCard() {
  return (
    <GlassCard
      tint={0.5}
      role="img"
      aria-label="Example event: Weekend hiking trip, planning in progress"
    >
      <div aria-hidden className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-white/60">Example event</p>
            <p className="text-xl font-semibold">Weekend hiking trip</p>
          </div>
          <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-medium text-emerald-200 ring-1 ring-emerald-300/30">
            Planning
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-white/70">Pick a date</p>
          <div className="grid grid-cols-3 gap-2">
            {dateOptions.map((option) => (
              <GlassSurface
                key={`${option.weekday}-${option.day}`}
                tint={option.leading ? 1 : 0.3}
                tintColor={option.leading ? "255,255,255" : undefined}
                radius={14}
                className={
                  option.leading ? "text-black font-semibold" : "text-white"
                }
                contentClassName="flex flex-col items-center py-2"
              >
                <span className="text-xs opacity-70">{option.weekday}</span>
                <span className="text-lg font-semibold">{option.day}</span>
                <span className="text-xs opacity-70">{option.votes} votes</span>
              </GlassSurface>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-white/70">Tasks</p>
          <ul className="flex flex-col gap-1.5 text-sm">
            {tasks.map((task) => (
              <li key={task.label} className="flex items-center gap-2">
                {task.done ? (
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    size={18}
                    className="text-teal-300"
                  />
                ) : (
                  <span className="size-4.5 rounded-full border-[1.5px] border-white/70" />
                )}
                <span className={cn(task.done && "text-white/50 line-through")}>
                  {task.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-4">
          <div className="flex -space-x-2">
            {participants.map((p) => (
              <span
                key={p.initials}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-[11px] font-semibold ring-2 ring-white/20",
                  p.color,
                )}
              >
                {p.initials}
              </span>
            ))}
          </div>
          <span className="text-xs text-white/70">6 participants</span>
        </div>
      </div>
    </GlassCard>
  );
}
