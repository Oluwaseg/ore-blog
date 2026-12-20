import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ArticleForm } from '@/components/admin/article-form';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'New article',
};

export default function NewArticlePage() {
  return (
    <main className='mx-auto flex w-full max-w-3xl flex-col gap-6'>
      <div>
        <h1 className='text-2xl font-semibold tracking-tight'>New article</h1>
        <p className='mt-2 text-sm text-muted-foreground'>
          Save as a draft, publish now, or schedule for later.
        </p>
      </div>
      <Suspense fallback={<NewArticlePageFallback />}>
        <NewArticleForm />
      </Suspense>
    </main>
  );
}

async function NewArticleForm() {
  const categories = await db.category.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  });

  return <ArticleForm categories={categories} />;
}

function NewArticlePageFallback() {
  return (
    <section
      aria-busy='true'
      aria-label='Loading article form'
      aria-live='polite'
    >
      <span className='sr-only'>Loading article form</span>
      <div
        aria-hidden='true'
        className='h-80 animate-pulse rounded-md border border-border bg-card'
      />
    </section>
  );
}
