export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="max-w-[18ch] text-4xl leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-6xl">
      {children}
    </h2>
  );
}
