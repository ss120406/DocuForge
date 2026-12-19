import { useState } from "react";
import Icon from "./Icon";
import { formatBytes } from "../utils";

// The upload area: a drag-and-drop zone, the selected file, and the upload button.
// All the real work (validation, fetch) stays in App.jsx; this component only
// shows the interface and calls the functions it is given.
export default function UploadPanel({
  selectedFile,
  uploading,
  fileInputRef,
  onFileChosen, // called with a File (used by drag and drop)
  onFileChange, // called with the input's change event (used by the file picker)
  onClear, // removes the selected file
  onUpload, // starts the upload
}) {
  // True while a file is being dragged over the drop zone
  const [dragActive, setDragActive] = useState(false);

  // Open the normal file picker
  const openPicker = () => {
    if (!uploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Let keyboard users open the picker with Enter or Space
  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault(); // required, otherwise the browser refuses the drop
    if (!uploading) {
      setDragActive(true);
    }
  };

  const handleDragLeave = (event) => {
    // Ignore "leave" events fired when moving over child elements
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDragActive(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);

    if (uploading) {
      return;
    }

    const file = event.dataTransfer.files[0];

    if (file) {
      onFileChosen(file);
    }
  };

  return (
    <section
      className="panel upload-panel"
      aria-labelledby="upload-title"
      aria-busy={uploading}
    >
      <div className="panel-head">
        <h2 id="upload-title" className="panel-title">
          Analyse a source file
        </h2>
        <span className="chip">.py</span>
      </div>

      <div
        className={`dropzone${dragActive ? " is-active" : ""}${
          uploading ? " is-disabled" : ""
        }`}
        role="button"
        tabIndex={uploading ? -1 : 0}
        aria-disabled={uploading}
        aria-label="Choose a Python file to upload, or drag and drop one here"
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <span className="dropzone-icon">
          <Icon name="upload" size={20} />
        </span>
        <div>
          <p className="dropzone-title">
            Drop a Python file here, or <span className="link-text">browse</span>
          </p>
          <p className="dropzone-hint">
            Supports .py files that contain FastAPI routes
          </p>
        </div>
      </div>

      {/* The real file input stays hidden; the drop zone above opens it */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".py"
        onChange={onFileChange}
        hidden
      />

      <div className="upload-actions">
        {selectedFile ? (
          <div className="file-row">
            <Icon name="file" />
            <span className="file-name" title={selectedFile.name}>
              {selectedFile.name}
            </span>
            <span className="file-size">{formatBytes(selectedFile.size)}</span>
            <button
              type="button"
              className="icon-button"
              onClick={onClear}
              disabled={uploading}
              aria-label="Remove selected file"
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        ) : (
          <span className="no-file">No file selected</span>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={onUpload}
          disabled={!selectedFile || uploading}
        >
          {uploading ? "Analysing..." : "Upload & Analyse"}
        </button>
      </div>

      {/* Loading bar shown while the backend analyses the file */}
      {uploading && (
        <div className="progress" role="progressbar" aria-label="Analysing file">
          <span />
        </div>
      )}
    </section>
  );
}