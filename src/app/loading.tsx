export default function Loading() {
  return (
    <main className="app-loading">
      <div className="app-loading__mark" aria-hidden="true">
        <span className="app-loading__orbit" />
        <span className="app-loading__logo" />
      </div>
      <p className="app-loading__message" role="status" aria-live="polite">
        Loading WiZrd Labs
      </p>
    </main>
  );
}
