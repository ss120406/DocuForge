import Icon from "./Icon";
import { formatDate } from "../utils";

// The "Projects" section: loading, error, empty and normal states.
export default function ProjectList({
  projects,
  loading,
  loadError,
  opening, // true while a project is being fetched
  onRetry,
  onOpen,
  onChooseFile,
}) {
  return (
    <section className="projects" id="projects" aria-labelledby="projects-title">
      <div className="section-head">
        <h2 id="projects-title" className="section-heading">
          Projects
        </h2>
        {!loading && !loadError && (
          <span className="count-pill">{projects.length}</span>
        )}
      </div>

      {loading ? (
        // 1. Loading state: placeholder cards
        <>
          <p className="visually-hidden" role="status">
            Loading projects...
          </p>
          <ul className="project-grid" aria-hidden="true">
            <li className="skeleton-card" />
            <li className="skeleton-card" />
            <li className="skeleton-card" />
          </ul>
        </>
      ) : loadError ? (
        // 2. Error state: backend unavailable or bad response
        <div className="state-box is-error" role="alert">
          <span className="state-icon">
            <Icon name="alert" size={18} />
          </span>
          <p className="state-title">Couldn't load your projects</p>
          <p className="state-text">{loadError}</p>
          <div className="state-actions">
            <button type="button" className="btn btn-secondary" onClick={onRetry}>
              <Icon name="refresh" />
              Try again
            </button>
          </div>
        </div>
      ) : projects.length === 0 ? (
        // 3. Empty state: nothing uploaded yet
        <div className="state-box">
          <span className="state-icon">
            <Icon name="file" size={18} />
          </span>
          <p className="state-title">No projects yet</p>
          <p className="state-text">
            No projects found. Upload a Python file to get started.
          </p>
          <div className="state-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onChooseFile}
            >
              <Icon name="upload" />
              Choose a file
            </button>
          </div>
        </div>
      ) : (
        // 4. Normal state: one card per project
        <ul className="project-grid">
          {projects.map((project) => (
            <li key={project.project_id}>
              <button
                type="button"
                className="project-card"
                onClick={() => onOpen(project.project_id)}
                disabled={opening}
                aria-label={`Open documentation for ${project.filename}`}
              >
                <span className="card-top">
                  <span className="card-glyph">
                    <Icon name="file" size={18} />
                  </span>
                  <span className="id-tag">ID {project.project_id}</span>
                </span>

                <span className="card-name" title={project.filename}>
                  {project.filename}
                </span>

                <span className="card-meta">
                  <strong>{project.total_endpoints}</strong>{" "}
                  {project.total_endpoints === 1 ? "endpoint" : "endpoints"} ·{" "}
                  {formatDate(project.created_at)}
                </span>

                <span className="card-open">
                  Open documentation
                  <Icon name="arrow" size={14} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}