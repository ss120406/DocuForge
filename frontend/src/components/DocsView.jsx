import { useState } from "react";
import Icon from "./Icon";
import JsonBlock from "./JsonBlock";
import { formatDate } from "../utils";

// Coloured GET / POST / PUT / DELETE label
function MethodBadge({ method, large = false }) {
  const name = (method || "").toUpperCase();

  return (
    <span
      className={`method method-${name.toLowerCase()}${large ? " method-large" : ""}`}
    >
      {name}
    </span>
  );
}

// Show a parameter's default value as readable text
function formatDefault(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

// "request" -> "Request schema"
function schemaLabel(schemaType) {
  return schemaType.charAt(0).toUpperCase() + schemaType.slice(1) + " schema";
}

// The right-hand panel: everything about ONE endpoint
function EndpointDetail({ endpoint }) {
  // Some endpoints have no parameters or schemas, so we guard against that.
  const parameters = Array.isArray(endpoint.parameters)
    ? endpoint.parameters
    : [];

  // schemas is an OBJECT (not an array), so we use Object.entries
  const schemas =
    endpoint.schemas && typeof endpoint.schemas === "object"
      ? Object.entries(endpoint.schemas)
      : [];

  return (
    <article className="endpoint-detail">
      <header className="endpoint-head">
        <div className="endpoint-route">
          <MethodBadge method={endpoint.method} large />
          <h2 className="endpoint-path">{endpoint.path}</h2>
        </div>

        <p
          className={`endpoint-desc${endpoint.description ? "" : " is-missing"}`}
        >
          {endpoint.description || "No description available"}
        </p>
      </header>

      <dl className="facts">
        <div>
          <dt>Function</dt>
          <dd className="mono">{endpoint.function_name}</dd>
        </div>
        <div>
          <dt>Response type</dt>
          <dd className="mono">{endpoint.response_type || "Unknown"}</dd>
        </div>
        <div>
          <dt>Parameters</dt>
          <dd>{parameters.length}</dd>
        </div>
      </dl>

      <section className="detail-section">
        <h3 className="section-title">
          Parameters <span>{parameters.length}</span>
        </h3>

        {parameters.length === 0 ? (
          <p className="muted">This endpoint takes no parameters.</p>
        ) : (
          <div className="table-wrap">
            <table className="param-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  <th scope="col">Location</th>
                  <th scope="col">Required</th>
                  <th scope="col">Default</th>
                </tr>
              </thead>
              <tbody>
                {parameters.map((parameter, parameterIndex) => (
                  <tr key={parameterIndex}>
                    <td className="param-name">{parameter.name}</td>
                    <td className="param-type">{parameter.type}</td>
                    <td>
                      <span className={`loc loc-${parameter.location}`}>
                        {parameter.location}
                      </span>
                    </td>
                    <td>
                      {parameter.required ? (
                        <span className="req">Required</span>
                      ) : (
                        <span className="opt">Optional</span>
                      )}
                    </td>
                    <td className="param-default">
                      {formatDefault(parameter.default)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {schemas.length > 0 && (
        <section className="detail-section">
          <h3 className="section-title">
            Schemas <span>{schemas.length}</span>
          </h3>

          {schemas.map(([schemaType, schemaData]) => (
            // <details> is collapsible by default and works with the keyboard
            <details className="schema" key={schemaType} open>
              <summary>
                <Icon name="chevron" size={14} className="schema-chevron" />
                {schemaLabel(schemaType)}
              </summary>
              <JsonBlock data={schemaData} />
            </details>
          ))}
        </section>
      )}
    </article>
  );
}

// Placeholder shown while GET /projects/{id} is loading
export function DocsSkeleton() {
  return (
    <div role="status">
      <span className="visually-hidden">Loading project documentation...</span>
      <div className="doc-head" aria-hidden="true">
        <div className="skeleton-line" style={{ width: "90px" }} />
        <div
          className="skeleton-line"
          style={{ width: "280px", height: "26px", marginTop: "22px" }}
        />
        <div className="skeleton-line" style={{ width: "200px" }} />
      </div>
      <div className="skeleton-card skeleton-panel" aria-hidden="true" />
    </div>
  );
}

// The whole documentation explorer for one project
export default function DocsView({ project, onBack, onDownload }) {
  // Which endpoint is open on the right (index into project.endpoints)
  const [activeIndex, setActiveIndex] = useState(0);
  // Text typed into the filter box
  const [query, setQuery] = useState("");

  const endpoints = project.endpoints;
  const search = query.trim().toLowerCase();

  // Keep the original index of each endpoint so selecting still works while filtering
  const visible = endpoints
    .map((endpoint, index) => ({ endpoint, index }))
    .filter(
      ({ endpoint }) =>
        !search ||
        `${endpoint.method} ${endpoint.path} ${endpoint.function_name}`
          .toLowerCase()
          .includes(search)
    );

  const active = endpoints[activeIndex];

  return (
    <div>
      <div className="doc-head">
        <button type="button" className="back-link" onClick={onBack}>
          <Icon name="back" size={14} />
          Back to Projects
        </button>

        <div className="doc-title-row">
          <div>
            <p className="eyebrow">API reference</p>
            <h1 className="doc-title">{project.filename}</h1>
            <p className="doc-meta">
              <span>Total Endpoints: {project.total_endpoints}</span>
              <span>Project ID {project.project_id}</span>
              <span>Analysed {formatDate(project.created_at)}</span>
            </p>
          </div>

          <button type="button" className="btn btn-primary" onClick={onDownload}>
            <Icon name="download" />
            Download Documentation
          </button>
        </div>
      </div>

      {endpoints.length === 0 ? (
        <div className="state-box">
          <span className="state-icon">
            <Icon name="file" size={18} />
          </span>
          <p className="state-title">No endpoints found</p>
          <p className="state-text">
            DocuForge didn't detect any API routes in this file.
          </p>
        </div>
      ) : (
        <div className="docs-layout">
          <nav className="endpoint-index" aria-label="API endpoints">
            <label className="index-search">
              <Icon name="search" size={14} />
              <input
                type="search"
                placeholder="Filter endpoints"
                aria-label="Filter endpoints"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <p className="index-count">
              {visible.length} of {endpoints.length} endpoints
            </p>

            {visible.length === 0 ? (
              <p className="index-empty">No endpoints match “{query}”.</p>
            ) : (
              <ul className="index-list">
                {visible.map(({ endpoint, index }) => (
                  <li key={index}>
                    <button
                      type="button"
                      className={`index-item${
                        index === activeIndex ? " is-active" : ""
                      }`}
                      aria-current={index === activeIndex ? "true" : undefined}
                      onClick={() => setActiveIndex(index)}
                    >
                      <MethodBadge method={endpoint.method} />
                      <span className="index-path" title={endpoint.path}>
                        {endpoint.path}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </nav>

          {/* key makes React reset the schema toggles when you switch endpoints */}
          <EndpointDetail key={activeIndex} endpoint={active} />
        </div>
      )}
    </div>
  );
}