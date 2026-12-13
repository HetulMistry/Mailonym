import { Component, type ReactNode, useEffect, useState } from "react";

import { getVersion } from "./api";

export function App() {
  const [status, setStatus] = useState("Connecting to the API…");

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setStatus("API unavailable");
    }, 5000);
    getVersion(controller.signal)
      .then((version) => {
        if (!controller.signal.aborted) setStatus(`API connected (${version})`);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("API unavailable");
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  return (
    <main>
      <h1>Mailonym</h1>
      <p role="status">{status}</p>
    </main>
  );
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <p role="alert">Mailonym failed to load.</p>;
    return this.props.children;
  }
}
