import {
  CalendarAdd01Icon,
  Clock01Icon,
  TaskDone01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

import {
  GlassCard,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
} from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

interface Feature {
  title: string;
  description: string;
  icon: IconSvgElement;
  wide?: boolean;
}

const features: Feature[] = [
  {
    title: "Create events",
    description:
      "Set up an event in a minute with a description, place and plan.",
    icon: CalendarAdd01Icon,
  },
  {
    title: "Invite participants",
    description: "Send invitations and see who's coming at a glance.",
    icon: UserGroupIcon,
  },
  {
    title: "Agree on a date",
    description:
      "Propose dates, let everyone vote and pick the one that works.",
    icon: Clock01Icon,
  },
  {
    title: "Tasks and chat",
    description:
      "Split up the work and keep the conversation next to the plan.",
    icon: TaskDone01Icon,
    wide: true,
  },
];

export function FeaturesSection() {
  return (
    <section aria-labelledby="features-heading" className="flex flex-col gap-6">
      <h2 id="features-heading" className="text-2xl font-semibold text-white">
        Everything your event needs
      </h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <li
            key={feature.title}
            className={cn(feature.wide && "md:col-span-3")}
          >
            <GlassCard tint={0.35} className="h-full">
              <HugeiconsIcon
                icon={feature.icon}
                size={26}
                aria-hidden
                className="mb-4"
              />
              <GlassCardHeader className="mb-0 gap-2">
                <GlassCardTitle className="text-lg">
                  {feature.title}
                </GlassCardTitle>
                <GlassCardDescription className="text-white/65">
                  {feature.description}
                </GlassCardDescription>
              </GlassCardHeader>
            </GlassCard>
          </li>
        ))}
      </ul>
    </section>
  );
}
