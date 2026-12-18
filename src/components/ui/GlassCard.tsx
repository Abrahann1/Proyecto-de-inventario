import React from 'react';
import { cn } from '@/utils/cn';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function GlassCard({
  children,
  className,
  elevated = false,
  padding = 'md',
  ...props
}: GlassCardProps) {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };

  return (
    <div
      className={cn(
        'rounded-2xl transition-colors duration-200',
        elevated ? 'glass-elevated' : 'glass-panel',
        padMap[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
