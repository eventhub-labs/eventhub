export function WelcomeFooter() {
  return (
    <footer className="flex flex-col gap-2 border-t border-white/10 pt-8 text-sm text-white/60 sm:flex-row sm:justify-between">
      <p>© {new Date().getFullYear()} EventHub</p>
      <p>Plan together, without the chaos.</p>
    </footer>
  );
}
