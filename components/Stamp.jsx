export default function Stamp({ children, tone = "default", size = "sm" }) {
  const toneClass = tone !== "default" ? `stamp-${tone}` : "";
  const sizeClass = size === "md" ? "stamp-md" : "stamp-sm";
  return <span className={`stamp ${sizeClass} ${toneClass}`}>{children}</span>;
}
