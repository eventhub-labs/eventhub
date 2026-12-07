import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

// Text written by users. react-markdown is safe by default: raw HTML shows as
// plain text and unsafe URLs (javascript:, data:) are dropped. Each element
// takes only the props it needs, so nothing unexpected reaches the DOM.
//
// Headings move down two levels (# → h3): the text sits under the page's h1
// and a card's h2, and mustn't break that outline.
const headingClass = "font-semibold text-white";

const components: Components = {
  h1: ({ className, children }) => (
    <h3 className={cn(headingClass, "text-lg", className)}>{children}</h3>
  ),
  h2: ({ className, children }) => (
    <h4 className={cn(headingClass, "text-base", className)}>{children}</h4>
  ),
  h3: ({ className, children }) => (
    <h5 className={cn(headingClass, "text-sm", className)}>{children}</h5>
  ),
  h4: ({ className, children }) => (
    <h6 className={cn(headingClass, "text-sm text-white/80", className)}>{children}</h6>
  ),
  h5: ({ className, children }) => (
    <h6 className={cn(headingClass, "text-sm text-white/80", className)}>{children}</h6>
  ),
  h6: ({ className, children }) => (
    <h6 className={cn(headingClass, "text-sm text-white/80", className)}>{children}</h6>
  ),
  a: ({ href, children }) => {
    // Footnote links point inside the page; everything else leaves the app.
    const external = !href?.startsWith("#");
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        // nofollow ugc: user-written links get no search ranking from us.
        rel={external ? "noopener noreferrer nofollow ugc" : undefined}
        className="rounded font-medium text-indigo-300 underline underline-offset-4 outline-none hover:text-indigo-200 focus-visible:ring-2 focus-visible:ring-white/70"
      >
        {children}
      </a>
    );
  },
  // An image would make every viewer's browser call a server the writer
  // chose (revealing their IP), so only its description is shown.
  img: ({ alt }) => (alt ? <span>{alt}</span> : null),
  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
  del: ({ children }) => <del className="text-white/55">{children}</del>,
  ul: ({ className, children }) => (
    <ul
      className={cn(
        "list-disc space-y-1 pl-5 marker:text-white/50",
        // Task lists show checkboxes instead of bullets.
        className?.includes("contains-task-list") && "list-none pl-0",
      )}
    >
      {children}
    </ul>
  ),
  ol: ({ start, children }) => (
    <ol start={start} className="list-decimal space-y-1 pl-5 marker:text-white/50">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="[&>ol]:mt-1 [&>ul]:mt-1">{children}</li>,
  // Task list checkbox; remark-gfm renders it disabled, so it's display only.
  input: ({ type, checked, disabled }) => (
    <input
      type={type}
      checked={checked}
      disabled={disabled}
      className="mr-2 align-middle accent-indigo-400"
    />
  ),
  blockquote: ({ children }) => (
    <blockquote className="space-y-2 border-l-2 border-white/30 pl-4 text-white/70">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[0.85em] text-white">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-xl bg-black/30 p-3 font-mono text-xs leading-relaxed text-white/90 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[1em]">
      {children}
    </pre>
  ),
  hr: () => <hr className="border-white/15" />,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">{children}</table>
    </div>
  ),
  // `style` carries the column alignment from the markdown (:---:).
  th: ({ style, children }) => (
    <th style={style} className="border-b border-white/25 px-3 py-1.5 font-semibold text-white">
      {children}
    </th>
  ),
  td: ({ style, children }) => (
    <td style={style} className="border-b border-white/10 px-3 py-1.5">
      {children}
    </td>
  ),
};

interface MarkdownContentProps {
  /** Markdown source. */
  children: string;
  className?: string;
}

export function MarkdownContent({ children, className }: MarkdownContentProps) {
  return (
    <div
      className={cn(
        "space-y-3 text-sm leading-relaxed text-white/85 wrap-anywhere",
        className,
      )}
    >
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </Markdown>
    </div>
  );
}
