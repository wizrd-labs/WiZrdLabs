export default function AdminLoading() {
  return (
    <div aria-label="Loading Command Center" className="admin-loading" role="status">
      <span className="admin-loading__orb" aria-hidden="true" />
      <p className="admin-eyebrow">COMMAND CENTER / SECURE VIEW</p>
      <span>Loading operational records…</span>
    </div>
  );
}
