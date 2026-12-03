import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

const benefits = [
  "Invite friends, teams or your community",
  "Vote on dates instead of endless messages",
  "Keep tasks and chat next to the plan",
];

export function RegisterIntro() {
  return (
    <section aria-labelledby="register-intro-heading" className="flex flex-col gap-6 text-white">
      <h1
        id="register-intro-heading"
        className="text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl"
      >
        Start planning together.
      </h1>
      <p className="max-w-md text-lg text-white/70">
        Create a free account and set up your first event in a minute.
      </p>
      <ul className="flex flex-col gap-3">
        {benefits.map((benefit) => (
          <li key={benefit} className="flex items-center gap-3">
            <HugeiconsIcon icon={CheckmarkCircle02Icon} size={20} className="shrink-0 text-teal-300" aria-hidden />
            {benefit}
          </li>
        ))}
      </ul>
    </section>
  );
}
