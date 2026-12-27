/** Single-color app icon that takes the current text color. */
export default function Glyph({ name, size = 20 }: { name: string; size?: number }) {
  const mask = `url(/icons/${name}.svg) center / contain no-repeat`;
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 bg-current"
      style={{ width: size, height: size, mask, WebkitMask: mask }}
    />
  );
}
