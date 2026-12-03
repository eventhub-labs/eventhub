export function LoginIntro() {
  return (
    <section aria-labelledby="login-intro-heading" className="flex flex-col gap-6 text-white">
      <h1
        id="login-intro-heading"
        className="text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl"
      >
        Welcome back.
      </h1>
      <p className="max-w-md text-lg text-white/70">
        Log in to see your events, vote on dates and catch up on what your group has been planning.
      </p>
    </section>
  );
}
