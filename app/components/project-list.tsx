import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Github } from "./brand-icons";
import { Card } from "./card";

/** A piece of Casey's work, as the Projects page shows it. */
export interface Project {
  name: string;
  /** the one line under the name that says what the Project is for */
  pitch: string;
  /**
   * stands for the Project in the Projects page's description, written to
   * read well there, e.g. "FantasyPhish, a fantasy game for Phish tours"
   */
  summary: string;
  /** marks an unfinished Project, e.g. "Currently building" */
  status?: string;
  /** may contain links, which the card styles */
  description: ReactNode;
  /** laid out as equal columns, however many there are */
  stats?: { value: string; label: string }[];
  /**
   * `file` names a 1280×800 `public/projects/<file>.webp` and its 640×400
   * `public/projects/<file>-640.webp` twin
   */
  screenshot: { file: string; alt: string };
  stack: string[];
  /** where people can use it; Projects without one link only to their source */
  live?: { href: string; label: string };
  source: string;
}

/** Every Project, in order, as Project cards. */
export function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <ul className="grid w-full max-w-5xl gap-8">
      {projects.map((project, index) => (
        <li key={project.name}>
          {/* only the first card is above the fold on a phone */}
          <ProjectCard project={project} priority={index === 0} />
        </li>
      ))}
    </ul>
  );
}

/**
 * The Projects' summaries as one clause list for the page description:
 * "A; B, in progress; and C".
 */
export function describeProjects(projects: Project[]): string {
  const clauses = projects.map((project) =>
    project.status ? `${project.summary}, in progress` : project.summary,
  );
  const last = clauses.pop() ?? "";
  return clauses.length === 0 ? last : `${clauses.join("; ")}; and ${last}`;
}

function ProjectCard({
  project,
  priority,
}: {
  project: Project;
  priority: boolean;
}) {
  const { file, alt } = project.screenshot;

  return (
    <Card>
      <article className="relative z-20 grid gap-6 p-4 md:grid-cols-[1.15fr_1fr] md:gap-10 md:p-8">
        {/* duplicates the live site or source link, so it's hidden from
            assistive tech and skipped by keyboard focus */}
        <Link
          to={project.live?.href ?? project.source}
          target="_blank"
          tabIndex={-1}
          aria-hidden="true"
          className="block self-center overflow-hidden border rounded-lg border-zinc-700/80"
        >
          <img
            src={`/projects/${file}.webp`}
            srcSet={`/projects/${file}-640.webp 640w, /projects/${file}.webp 1280w`}
            alt={alt}
            width={1280}
            height={800}
            sizes="(min-width: 768px) 560px, 100vw"
            fetchPriority={priority ? "high" : undefined}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="w-full h-auto transition-transform duration-700 group-hover:scale-[1.02]"
          />
        </Link>
        <div className="flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 className="text-2xl text-white font-display md:text-3xl">
              {project.name}
            </h2>
            {project.status && (
              <p className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-full text-amber-200 bg-amber-400/10 ring-1 ring-amber-300/30">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse motion-reduce:animate-none"
                />
                {project.status}
              </p>
            )}
          </div>
          <p className="mt-1 text-sm font-medium text-indigo-300">
            {project.pitch}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400 [&_a]:rounded-sm [&_a]:text-indigo-300 [&_a]:underline [&_a]:underline-offset-2 [&_a]:hover:text-indigo-200 [&_a]:focus-visible:outline-hidden [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-indigo-300/70">
            {project.description}
          </p>
          {project.stats && (
            <dl className="grid grid-flow-col auto-cols-fr gap-2 py-4 mt-5 border-y border-zinc-800">
              {project.stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse">
                  <dt className="text-xs text-zinc-500">{stat.label}</dt>
                  <dd className="text-xl text-white font-display md:text-2xl">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <ul aria-label="Built with" className="flex flex-wrap gap-1.5 mt-5">
            {project.stack.map((tech) => (
              <li
                key={tech}
                className="px-2 py-0.5 text-xs rounded-md bg-zinc-800/80 text-zinc-300"
              >
                {tech}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3 mt-6">
            {project.live && (
              <Link
                to={project.live.href}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-black transition-colors bg-white rounded-md hover:bg-indigo-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                {project.live.label}
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
            <Link
              to={project.source}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors border rounded-md text-zinc-200 border-zinc-600 hover:border-zinc-300 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-indigo-300/70"
            >
              <Github className="w-4 h-4" aria-hidden="true" />
              View source
            </Link>
          </div>
        </div>
      </article>
    </Card>
  );
}
