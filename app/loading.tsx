export default function Loading() {
  return (
    <main className="page-wrap" aria-busy="true" aria-label="Loading CareQueue">
      <div className="skeleton skeleton-heading" />
      <div className="skeleton-grid">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
    </main>
  );
}
