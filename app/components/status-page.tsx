import { Link } from "react-router";
import { SubPageShell } from "./sub-page-shell";

interface StatusPageProps {
  heading: string;
  message: string;
}

/** Full-page message for the 404 page and the root error boundary. */
export function StatusPage({ heading, message }: StatusPageProps) {
  return (
    <SubPageShell heading={heading}>
      <p className="max-w-md text-sm leading-relaxed text-center text-zinc-400">
        {message}
      </p>
      <Link
        to="/"
        className="inline-flex items-center px-4 py-2 mt-8 text-sm font-medium text-black transition-colors bg-white rounded-md hover:bg-indigo-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        Back to home
      </Link>
    </SubPageShell>
  );
}
