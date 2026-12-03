import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <Link to="/" className="underline underline-offset-4">
        Go to home page
      </Link>
    </main>
  );
}
