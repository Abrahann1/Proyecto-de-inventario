import { useState } from 'react';
import { cn } from '@/utils/cn';

interface BrandAvatarProps {
  name: string;
  logoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export function BrandAvatar({
  name,
  logoUrl,
  size = 'sm',
  className,
}: BrandAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const sizeClass = {
    xs: 'h-4 w-4 text-[8px]',
    sm: 'h-6 w-6 text-[10px]',
    md: 'h-8 w-8 text-xs',
  }[size];

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt={`Logo de ${name}`}
        onError={() => setImgFailed(true)}
        className={cn(
          'shrink-0 rounded-lg border border-slate-200/80 bg-white object-cover dark:border-white/15',
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/12 font-semibold text-indigo-700 dark:text-indigo-300',
        sizeClass,
        className
      )}
    >
      {initials || 'M'}
    </span>
  );
}
