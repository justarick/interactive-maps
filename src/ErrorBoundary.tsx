import { Component, type ReactNode } from "react";
import { useRouteError } from "react-router-dom";

interface State {
  error: Error | null;
}

/** Zeigt Fehler sichtbar an, statt die Seite leer zu räumen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <ErrorNotice error={error} onRetry={() => this.setState({ error: null })} />;
  }
}

/** Fehleranzeige für Fehler, die der Router abfängt (errorElement). */
export function RouteError() {
  const error = useRouteError();
  return <ErrorNotice error={error instanceof Error ? error : new Error(String(error))} />;
}

function ErrorNotice({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="page">
      <div className="empty-hint">
        <p><strong>Es ist ein Fehler aufgetreten.</strong> Deine Daten sind davon nicht betroffen.</p>
        <pre className="error">{error.message}</pre>
        {onRetry && <button onClick={onRetry}>Erneut versuchen</button>}{" "}
        <button onClick={() => location.reload()}>Seite neu laden</button>{" "}
        <button onClick={() => location.assign(location.pathname)}>Zur Übersicht</button>
      </div>
    </div>
  );
}
