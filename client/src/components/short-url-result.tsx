import { useState } from 'react';

import { FlagHoist } from '@/components/flag-hoist';
import { Button } from '@/components/ui/button';

export type CreatedUrl = { shortUrl: string; longUrl: string; expiresAt?: string };

type Props = { created: CreatedUrl; onReset: () => void };

export function ShortUrlResult({ created: { shortUrl, longUrl, expiresAt }, onReset }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <>
      <h1 className="text-2xl font-extrabold">Your short link is ready</h1>

      <a
        href={shortUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-block rounded-lg text-3xl font-extrabold wrap-anywhere underline decoration-2 underline-offset-8 outline-none hover:decoration-4 focus-visible:ring-3 focus-visible:ring-ring sm:text-6xl"
      >
        {shortUrl}
      </a>

      <div className="mt-9 flex flex-wrap gap-4">
        {/* The form is gone, so focus moves to the next step: copying. */}
        <Button autoFocus onClick={copy} className="min-w-40">
          {copyState === 'copied' ? 'Copied' : 'Copy link'}
        </Button>
        <Button variant="outline" onClick={onReset}>
          Shorten another
        </Button>
      </div>
      <p role="status" className={copyState === 'failed' ? 'mt-4 text-destructive' : 'sr-only'}>
        {copyState === 'copied' && 'Link copied'}
        {copyState === 'failed' && 'Could not copy. Select the link above and copy it by hand.'}
      </p>

      <div className="mt-12">
        <FlagHoist code={shortUrl.slice(shortUrl.lastIndexOf('/') + 1)} staggerMs={60} />
      </div>

      <dl className="mt-10 grid gap-x-10 gap-y-5 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <dt className="font-semibold">Leads to</dt>
          <dd className="line-clamp-3 wrap-anywhere text-muted-foreground">{longUrl}</dd>
        </div>
        {expiresAt && (
          <div>
            <dt className="font-semibold">Last day it works</dt>
            <dd className="text-muted-foreground">
              {new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(new Date(expiresAt))}
            </dd>
          </div>
        )}
      </dl>
    </>
  );
}
