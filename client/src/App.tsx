import { useState } from 'react';

import { CreateUrlForm } from '@/components/create-url-form';
import { type CreatedUrl, ShortUrlResult } from '@/components/short-url-result';

export function App() {
  const [created, setCreated] = useState<CreatedUrl | null>(null);

  return (
    <div className="mx-auto max-w-[80rem] px-5 py-8 sm:px-10 sm:py-12">
      <header className="text-2xl font-extrabold">Curt</header>
      <main className="mt-10 sm:mt-14">
        {created ? (
          <ShortUrlResult created={created} onReset={() => setCreated(null)} />
        ) : (
          <CreateUrlForm onCreated={setCreated} />
        )}
      </main>
    </div>
  );
}
