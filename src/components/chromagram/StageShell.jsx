export default function StageShell({ wide, children }) {
  if (!wide) {
    return <div className="flex items-center justify-center">{children}</div>;
  }
  return (
    <div
      className="flex w-full max-w-[1180px] items-center justify-center border border-white/10 bg-black"
      style={{ aspectRatio: "9840 / 1706" }}
    >
      <div className="aspect-square h-full">{children}</div>
    </div>
  );
}