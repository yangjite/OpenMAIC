'use client';

import { Loader2 } from 'lucide-react';
import { isGeneratedMediaPlaceholder } from '@/lib/media/media-ref';
import { mayNameAPoolAsset } from '@/lib/media/media-placeholder';
import { useAssetUrl } from '@/lib/media/use-asset-url';
import { cn } from '@/lib/utils';

/**
 * Image shown with a quiz question stem, both in the learner's QuizView and in
 * the Pro editor's question cards: a pooled asset (`ast_…`) is leased through
 * the asset pool, a concrete URL is used as-is, and a still-pending generated
 * placeholder (`gen_img_…`) renders a loading box until the media lane fills it.
 */
export function QuizStemImage({
  src,
  alt,
  className,
}: {
  readonly src: string;
  readonly alt?: string;
  readonly className?: string;
}) {
  const poolAsset = mayNameAPoolAsset(src);
  const url = useAssetUrl(poolAsset ? src : undefined);
  if (isGeneratedMediaPlaceholder(src)) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-xl border border-dashed border-violet-200 bg-violet-50/40 dark:border-violet-800 dark:bg-violet-900/20',
          className,
        )}
      >
        <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
      </div>
    );
  }
  const resolved = poolAsset ? url : src;
  if (!resolved) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt ?? ''}
      className={cn(
        'rounded-xl border border-gray-150 bg-white object-contain dark:border-gray-700 dark:bg-gray-900',
        className,
      )}
    />
  );
}
