import Icon from "./Icon";

// An inline message box used instead of browser alerts.
// type is "success" or "error". onDismiss is called by the close button.
export default function Banner({ type, onDismiss, children }) {
  const isError = type === "error";

  return (
    <div
      className={`banner ${isError ? "banner-error" : "banner-success"}`}
      // Errors are announced immediately by screen readers, successes politely
      role={isError ? "alert" : "status"}
    >
      <Icon name={isError ? "alert" : "check"} />
      <p className="banner-text">{children}</p>
      <button
        type="button"
        className="icon-button"
        onClick={onDismiss}
        aria-label="Dismiss message"
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}