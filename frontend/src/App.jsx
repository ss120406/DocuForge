import { useState, useEffect, useRef } from "react";
import "./App.css";
import Icon, { BrandMark } from "./components/Icon";
import Banner from "./components/Banner";
import UploadPanel from "./components/UploadPanel";
import ProjectList from "./components/ProjectList";
import DocsView, { DocsSkeleton } from "./components/DocsView";

const API_URL = import.meta.env.VITE_API_URL.replace(/\/+$/, "");

// Safely read responses, including unexpected non-JSON responses
async function readResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

// Get a useful error message from the backend
function getErrorMessage(data, fallback) {
  if (typeof data.detail === "string") {
    return data.detail;
  }

  if (Array.isArray(data.detail)) {
    return data.detail.map((item) => item.msg).join(", ");
  }

  return fallback;
}

function App() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(""); // error for the project list
  const [retryCount, setRetryCount] = useState(0); // bump this to reload projects
  const [backendOnline, setBackendOnline] = useState(null); // null = not known yet

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [selectedProject, setSelectedProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(false);

  const fileInputRef = useRef(null);

  // Fetch all projects from the backend
  const fetchProjects = async () => {
    const response = await fetch(`${API_URL}/projects`);
    const data = await readResponse(response);

    if (!response.ok) {
      throw new Error(
        getErrorMessage(data, "Could not load projects.")
      );
    }

    if (!Array.isArray(data.projects)) {
      throw new Error("Unexpected response received from the server.");
    }

    setProjects(data.projects);
  };

  // Load projects when the dashboard opens (and again when "Try again" is clicked)
  useEffect(() => {
    const loadProjects = async () => {
      try {
        await fetchProjects();
        setLoadError("");
        setBackendOnline(true);
      } catch (error) {
        console.error("Error loading projects:", error);

        if (error instanceof TypeError) {
          // fetch() throws a TypeError when the server can't be reached at all
          setBackendOnline(false);
          setLoadError(
            "Unable to connect to the server. Make sure the backend is running."
          );
        } else {
          setLoadError(error.message || "Could not load projects.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadProjects();
  }, [retryCount]);

  // "Try again" button in the project list error state
  const handleRetry = () => {
    setLoading(true);
    setLoadError("");
    setRetryCount((count) => count + 1);
  };

  // Auto-hide success messages after a few seconds
  useEffect(() => {
    if (messageType !== "success") {
      return undefined;
    }

    const timer = setTimeout(() => {
      setMessage("");
      setMessageType("");
    }, 6000);

    return () => clearTimeout(timer);
  }, [message, messageType]);

  const dismissMessage = () => {
    setMessage("");
    setMessageType("");
  };

  // Validate and store a chosen file (used by the file picker AND drag and drop)
  const chooseFile = (file) => {
    setSelectedFile(file || null);
    setMessage("");
    setMessageType("");

    if (file && !file.name.toLowerCase().endsWith(".py")) {
      setSelectedFile(null);
      setMessage("Please select a valid Python (.py) file.");
      setMessageType("error");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Handle file selection from the file picker
  const handleFileChange = (event) => {
    chooseFile(event.target.files[0]);
  };

  // Remove the selected file
  const clearFile = () => {
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Upload and analyse a Python file
  const handleUpload = async () => {
    if (!selectedFile) {
      setMessage("Please select a Python file first.");
      setMessageType("error");
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".py")) {
      setMessage("Only Python (.py) files are supported.");
      setMessageType("error");
      return;
    }

    const uploadedName = selectedFile.name;

    setUploading(true);
    setMessage("");
    setMessageType("");

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(`${API_URL}/analyze`, {
        method: "POST",
        body: formData,
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "File analysis failed.")
        );
      }

      setBackendOnline(true);

      // The upload succeeded. Refresh the dashboard separately.
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      try {
        await fetchProjects();
        setLoadError("");

        setMessage(`File analysed successfully! ${uploadedName} is ready.`);
        setMessageType("success");
      } catch (refreshError) {
        console.error("Project refresh failed:", refreshError);

        setMessage(
          "File analysed successfully, but the project list could not refresh. Please reload the dashboard."
        );
        setMessageType("error");
      }
    } catch (error) {
      console.error("Upload error:", error);

      if (error instanceof TypeError) {
        setBackendOnline(false);
        setMessage(
          "Unable to connect to the server. Check whether the backend is running."
        );
      } else {
        setMessage(error.message || "Something went wrong during upload.");
      }

      setMessageType("error");
    } finally {
      setUploading(false);
    }
  };

  // Fetch documentation for a selected project
  const viewProject = async (projectId) => {
    setProjectLoading(true);
    setSelectedProject(null);
    setMessage("");
    setMessageType("");

    try {
      const response = await fetch(
        `${API_URL}/projects/${projectId}`
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Could not load project details.")
        );
      }

      if (!Array.isArray(data.endpoints)) {
        throw new Error("Invalid project data received from the server.");
      }

      setBackendOnline(true);
      setSelectedProject(data);
      window.scrollTo({ top: 0 });
    } catch (error) {
      console.error("Error fetching project:", error);

      if (error instanceof TypeError) {
        setBackendOnline(false);
        setMessage(
          "Unable to connect to the server. Please check your backend."
        );
      } else {
        setMessage(error.message || "Could not load project details.");
      }

      setMessageType("error");

      // The error banner is at the top of the dashboard, so scroll up to show it
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setProjectLoading(false);
    }
  };

  // Download project documentation as Markdown
  const downloadDocumentation = () => {
    if (!selectedProject) {
      return;
    }

    let markdown = "";

    markdown += `# API Documentation - ${selectedProject.filename}\n\n`;
    markdown += `Total Endpoints: ${selectedProject.total_endpoints}\n\n`;
    markdown += "---\n\n";

    selectedProject.endpoints.forEach((endpoint) => {
      markdown += `## ${endpoint.method} ${endpoint.path}\n\n`;

      markdown += `**Function:** ${endpoint.function || endpoint.function_name || "Unknown"}\n\n`;
      markdown += `**Description:** ${endpoint.description || "No description available"}\n\n`;
      markdown += `**Response Type:** ${endpoint.response_type || "Unknown"}\n\n`;

      if (endpoint.parameters && endpoint.parameters.length > 0) {
        markdown += "### Parameters\n\n";
        markdown += "| Name | Type | Location | Required |\n";
        markdown += "|---|---|---|---|\n";

        endpoint.parameters.forEach((parameter) => {
          markdown += `| ${parameter.name} | ${parameter.type} | ${parameter.location} | ${parameter.required ? "Yes" : "No"} |\n`;
        });

        markdown += "\n";
      }

      if (endpoint.schemas) {
        Object.entries(endpoint.schemas).forEach(([type, schema]) => {
          markdown += `### ${type.toUpperCase()} Schema\n\n`;
          markdown += "```json\n";
          markdown += JSON.stringify(schema, null, 2);
          markdown += "\n```\n\n";
        });
      }

      markdown += "---\n\n";
    });

    const blob = new Blob([markdown], {
      type: "text/markdown",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
      selectedProject.filename.replace(/\.py$/i, "") +
      "_documentation.md";

    link.click();

    URL.revokeObjectURL(url);
  };

  // Leave the documentation view. If scrollToProjects is true we jump to the list.
  const goToDashboard = (scrollToProjects) => {
    setSelectedProject(null);

    setTimeout(() => {
      if (scrollToProjects) {
        document
          .getElementById("projects")
          ?.scrollIntoView({ behavior: "smooth" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 50);
  };

  // Used by the empty state's "Choose a file" button
  const openFilePicker = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Values used in the layout below
  const inDocs = Boolean(selectedProject) || projectLoading;
  const backendHost = API_URL.replace(/^https?:\/\//, "");
  const totalEndpoints = projects.reduce(
    (total, project) => total + (project.total_endpoints || 0),
    0
  );
  const showStats = !loading && !loadError;

  let statusClass = "";
  let statusText = "Checking backend...";

  if (backendOnline === true) {
    statusClass = "is-online";
    statusText = "Backend connected";
  } else if (backendOnline === false) {
    statusClass = "is-offline";
    statusText = "Backend unreachable";
  }

  return (
    <div className="app">
      {/* ---------- Sidebar ---------- */}
      <aside className="sidebar">
        <div className="brand">
          <BrandMark />
          <span className="brand-name">
            DocuForge<span className="brand-dot">.</span>
          </span>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <p className="nav-label">Workspace</p>

          <button
            type="button"
            className={`nav-item${!inDocs ? " is-active" : ""}`}
            aria-current={!inDocs ? "page" : undefined}
            onClick={() => goToDashboard(false)}
          >
            <Icon name="dashboard" />
            <span className="nav-text">Dashboard</span>
          </button>

          <button
            type="button"
            className="nav-item"
            onClick={() => goToDashboard(true)}
          >
            <Icon name="layers" />
            <span className="nav-text">My Projects</span>
          </button>

          {/* Shows which project is currently open */}
          {selectedProject && (
            <div className="nav-item is-active is-file" aria-current="page">
              <Icon name="file" />
              <span className="nav-text">{selectedProject.filename}</span>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="status">
            <span className={`status-dot ${statusClass}`} />
            {statusText}
          </div>
          <span className="sidebar-tagline">API Documentation Generator</span>
        </div>
      </aside>

      {/* ---------- Main area ---------- */}
      <main className="main">
        <header className="topbar">
          <div className="crumbs">
            <span>Workspace</span>
            <Icon name="chevron" size={12} />
            <strong>
              {selectedProject
                ? selectedProject.filename
                : projectLoading
                ? "Loading project..."
                : "Dashboard"}
            </strong>
          </div>
          <span className="host-tag">{backendHost}</span>
        </header>

        <div className="page">
          {selectedProject ? (
            <DocsView
              key={selectedProject.project_id}
              project={selectedProject}
              onBack={() => goToDashboard(true)}
              onDownload={downloadDocumentation}
            />
          ) : projectLoading ? (
            <DocsSkeleton />
          ) : (
            <>
              <div className="page-head">
                <p className="eyebrow">Workspace</p>
                <h1 className="page-title">Documentation workspace</h1>
                <p className="lede">
                  Upload a FastAPI source file and DocuForge turns its routes
                  into a browsable API reference you can export as Markdown.
                </p>
              </div>

              {message && (
                <Banner type={messageType} onDismiss={dismissMessage}>
                  {message}
                </Banner>
              )}

              <div className="overview">
                <UploadPanel
                  selectedFile={selectedFile}
                  uploading={uploading}
                  fileInputRef={fileInputRef}
                  onFileChosen={chooseFile}
                  onFileChange={handleFileChange}
                  onClear={clearFile}
                  onUpload={handleUpload}
                />

                {/* Real numbers only: shown as a dash until the data has loaded */}
                <dl className="ledger">
                  <div className="ledger-item">
                    <dt className="ledger-label">Total Projects</dt>
                    <dd className="ledger-value">
                      {showStats ? projects.length : "–"}
                    </dd>
                  </div>
                  <div className="ledger-item">
                    <dt className="ledger-label">Total Endpoints</dt>
                    <dd className="ledger-value">
                      {showStats ? totalEndpoints : "–"}
                    </dd>
                  </div>
                </dl>
              </div>

              <ProjectList
                projects={projects}
                loading={loading}
                loadError={loadError}
                opening={projectLoading}
                onRetry={handleRetry}
                onOpen={viewProject}
                onChooseFile={openFilePicker}
              />
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;