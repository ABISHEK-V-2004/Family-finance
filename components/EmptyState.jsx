export default function EmptyState({ title = "Nothing recorded yet", hint }) {
  return (
    <div className="empty-state">
      <div className="glyph">—</div>
      <strong>{title}</strong>
      {hint && <p>{hint}</p>}
    </div>
  );
}
