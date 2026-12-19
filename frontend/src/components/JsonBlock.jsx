import { useState, useRef, useEffect } from "react";
import Icon from "./Icon";

// Colours JSON text by wrapping keys, strings, numbers and true/false/null
// in <span> elements. We build React elements (not raw HTML), so it is safe.
function highlight(text) {
  const pattern =
    /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

  const nodes = [];
  let lastIndex = 0;
  let key = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    // Keep the plain text (brackets, commas, spaces) between matches
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[1]) {
      // A quoted string: it is an object key if a ":" follows it
      const isKey = Boolean(match[2]);
      nodes.push(
        <span key={key++} className={isKey ? "tok-key" : "tok-str"}>
          {match[1]}
        </span>
      );
      if (isKey) {
        nodes.push(match[2]);
      }
    } else if (match[3]) {
      nodes.push(
        <span key={key++} className="tok-kw">
          {match[0]}
        </span>
      );
    } else {
      nodes.push(
        <span key={key++} className="tok-num">
          {match[0]}
        </span>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

// A dark code block with formatted JSON and a Copy button
export default function JsonBlock({ data }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  // Same formatting the original app used: 2-space indentation
  const text = JSON.stringify(data, null, 2) ?? "null";

  // Clear the "Copied" timer if the component disappears
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  return (
    <div className="code-block">
      <div className="code-bar">
        <span>JSON</span>
        <button type="button" className="copy-btn" onClick={handleCopy}>
          <Icon name={copied ? "check" : "copy"} size={13} />
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre>
        <code>{highlight(text)}</code>
      </pre>
    </div>
  );
}