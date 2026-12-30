import { FlagHoist } from '@/components/flag-hoist';

export function EndingPreview({ ending }: { ending: string }) {
  return (
    <section aria-label="Preview of the ending" className="mt-12 flex flex-col gap-5">
      {ending ? (
        <>
          <p className="text-3xl font-extrabold wrap-anywhere sm:text-4xl">{ending}</p>
          <FlagHoist code={ending} staggerMs={0} />
        </>
      ) : (
        <>
          <p className="max-w-[60ch] text-muted-foreground">
            Type an ending to see it in ship signal flags, or leave it empty and get a random one.
          </p>
          <FlagHoist code="Curt" />
        </>
      )}
    </section>
  );
}
