import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArticleForm } from '@/components/admin/article-form';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Edit article',
};

export default function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<EditArticlePageFallback />}>
      <EditArticlePageContent params={params} />
    </Suspense>
  );
}

async function EditArticlePageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [article, categories] = await Promise.all([
    db.article.findUnique({
      where: { id },
      include: {
        categories: true,
        tags: { include: { tag: true } },
      },
    }),
    db.category.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ]);

  if (!article) {
    notFound();
  }

  return (
    <main className='mx-auto flex w-full max-w-3xl flex-col gap-6'>
      <div>
        <h1 className='text-2xl font-semibold tracking-tight'>Edit article</h1>
        <p className='mt-2 text-sm text-muted-foreground'>
          Update content, metadata, categories, and publishing status.
        </p>
      </div>
      <ArticleForm
        key={article.id}
        article={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt ?? '',
          contentWarning: article.contentWarning ?? '',
          content: article.content,
          featuredImage: article.featuredImage ?? '',
          status: article.status,
          scheduledAt: article.scheduledAt,
          metaTitle: article.metaTitle ?? '',
          metaDescription: article.metaDescription ?? '',
          categoryIds: article.categories.map((item) => item.categoryId),
          tags: article.tags.map((item) => item.tag.name).join(', '),
        }}
        categories={categories}
      />
    </main>
  );
}

function EditArticlePageFallback() {
  return (
    <main className='mx-auto flex w-full max-w-3xl flex-col gap-6'>
      <div className='h-8 w-48 animate-pulse rounded bg-muted' />
      <div className='h-5 w-72 animate-pulse rounded bg-muted' />
      <div className='h-80 animate-pulse rounded-md border border-border bg-card' />
    </main>
  );
}
