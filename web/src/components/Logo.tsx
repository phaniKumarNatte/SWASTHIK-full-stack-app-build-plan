export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <img src="/favicon.svg" alt="" className={large ? 'size-14' : 'size-8'} />
      <span className={`font-extrabold text-primary ${large ? 'text-2xl' : 'text-lg'}`}>
        SWASTHIK
      </span>
    </span>
  );
}
