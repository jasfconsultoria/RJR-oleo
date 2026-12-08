import React from 'react';
import { format, parseISO, isValid, isDate } from 'date-fns';
import { cn } from '@/lib/utils';

export function DateInputField({ 
  date, 
  onChange,
  label,
  placeholder = "Selecione uma data",
  className,
  disabled = false,
  id
}) {
  // Garantir que date seja um objeto Date válido
  const safeDate = React.useMemo(() => {
    if (!date) return '';
    if (isDate(date)) return isValid(date) ? format(date, 'yyyy-MM-dd') : '';
    if (typeof date === 'string') {
      if (date.includes('-')) return date; // já está no formato yyyy-MM-dd
      const parsed = parseISO(date);
      return isValid(parsed) ? format(parsed, 'yyyy-MM-dd') : '';
    }
    return '';
  }, [date]);

  const handleChange = (e) => {
    const val = e.target.value;
    if (val) {
      const parsed = parseISO(val);
      if (isValid(parsed)) {
        onChange(parsed);
      }
    } else {
      onChange(null);
    }
  };

  return (
    <div className="w-full">
      {label && (
        <label 
          htmlFor={id}
          className="block text-white mb-1 text-xs font-medium"
        >
          {label}
        </label>
      )}
      <input
        type="date"
        id={id}
        value={safeDate}
        onChange={handleChange}
        disabled={disabled}
        placeholder={placeholder}
        className={cn(
          "flex h-10 w-full border px-3 py-2 text-sm text-white ring-offset-background",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "placeholder:text-white/60",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "bg-white/10 border-white/30 rounded-xl",
          className
        )}
      />
    </div>
  );
}
