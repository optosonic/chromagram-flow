export default function StageShell({ width, children }) {
  if (!width) {
    return <div className="flex items-center justify-center">{children}</div>;
  }
  return (
    <div
      className="flex w-full max-w-[1180px] items-center justify-center border border-white/10 bg-black"
      style={{ aspectRatio: `${width} / 1706` }}
    >
      <div className="h-full w-full">{children}</div>
    </div>
  );
}