import React from 'react';
import { cn } from '@/lib/utils';

// Classes estáticas para o Tailwind detectar todas as combinações
const LG_SPANS = {
  1: 'lg:col-span-1',
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
};

/**
 * Grid padrão de formulários: 1 coluna no mobile, 2 no tablet e 7 no desktop.
 */
export function FormGrid({ className, children, ...props }) {
  return (
    <div
      className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-x-4 gap-y-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * Item do FormGrid. `span` (1-7) define quantas das 7 colunas ocupa no desktop.
 * Campos com span >= 4 ocupam a linha toda no tablet.
 */
export function FormCol({ span = 7, className, children, ...props }) {
  return (
    <div
      className={cn(
        'space-y-2',
        span >= 4 && 'sm:col-span-2',
        LG_SPANS[span] || LG_SPANS[7],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export default FormGrid;
