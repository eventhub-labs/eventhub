// Glass surfaces only look like glass when there is colour behind them to blur.
export function GlowBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b0d1f]">
      <div className="absolute -top-40 -left-32 size-[42rem] rounded-full bg-indigo-600/45 blur-[140px]" />
      <div className="absolute top-24 -right-40 size-[36rem] rounded-full bg-rose-500/30 blur-[140px]" />
      <div className="absolute top-[55%] left-1/3 size-[40rem] rounded-full bg-teal-500/25 blur-[150px]" />
    </div>
  );
}
