import Image from "next/image";
import Link from "next/link";
import { createConfirmationHref } from "@/data/services";
import type { Tables } from "@/lib/supabase/database.types";

type ProjectHistoryItem = Pick<
  Tables<"projects">,
  | "id"
  | "service_name_snapshot"
  | "offer_name_snapshot"
  | "status"
  | "created_at"
  | "updated_at"
>;

type ProjectHistoryProps = {
  authorName: string;
  avatarUrl: string | null;
  error: boolean;
  projects: ProjectHistoryItem[];
};

function formatProjectStatus(status: string): string {
  return status.replace(/_/g, " ").replace(/^\w/, (character) =>
    character.toUpperCase(),
  );
}

function formatProjectDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    date,
  );
}

export function ProjectHistory({
  authorName,
  avatarUrl,
  error,
  projects,
}: ProjectHistoryProps) {
  return (
    <section
      aria-labelledby="project-history-title"
      className="project-history"
    >
      <header className="project-history__header">
        <div>
          <p className="screen-eyebrow">YOUR WORK / PROJECTS</p>
          <h2 id="project-history-title">Project history</h2>
        </div>
        {!error ? (
          <span className="project-history__count">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </span>
        ) : null}
      </header>

      {error ? (
        <p
          className="project-history__message project-history__message--error"
          role="alert"
        >
          Your project history could not be loaded. Please try again later.
        </p>
      ) : projects.length === 0 ? (
        <div className="project-history__empty">
          <p>You do not have any saved projects yet.</p>
          <Link className="portal-button portal-button--quiet" href="/">
            Explore services
          </Link>
        </div>
      ) : (
        <ul className="project-history__list">
          {projects.map((project) => (
            <li key={project.id}>
              <article
                aria-label={`${project.service_name_snapshot} project`}
                className="project-history__post"
              >
                <header className="project-history__post-author">
                  <span className="project-history__avatar">
                    {avatarUrl ? (
                      <Image
                        alt=""
                        fill
                        sizes="40px"
                        src={avatarUrl}
                        unoptimized
                      />
                    ) : (
                      <span aria-hidden="true">
                        {Array.from(authorName)[0]?.toUpperCase() ?? "W"}
                      </span>
                    )}
                  </span>
                  <div className="project-history__post-author-copy">
                    <strong>{authorName}</strong>
                    <time dateTime={project.created_at}>
                      {formatProjectDate(project.created_at)}
                    </time>
                  </div>
                  <span className="project-history__status">
                    {formatProjectStatus(project.status)}
                  </span>
                </header>

                <div className="project-history__post-content">
                  <h3>{project.service_name_snapshot}</h3>
                  <p>{project.offer_name_snapshot}</p>
                </div>

                {project.status === "consultation" ? (
                  <p className="project-history__status-note">
                    This consultation has not been submitted.
                  </p>
                ) : null}

                <footer className="project-history__post-footer">
                  <span>
                    Updated {formatProjectDate(project.updated_at)}
                  </span>
                  <Link
                    className="portal-button portal-button--quiet project-history__link"
                    href={createConfirmationHref(project.id)}
                  >
                    View project
                    <span aria-hidden="true">→</span>
                  </Link>
                </footer>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
