import React from 'react';
import { DateInputField } from '@/components/ui/date-input-field';
import { cn } from '@/lib/utils';

export function DateRangePicker({ 
  startDate, 
  endDate, 
  onStartDateChange, 
  onEndDateChange,
  className,
  startLabel,
  endLabel,
  startId = "start-date",
  endId = "end-date",
  disabled = false
}) {
  return (
    <div className={cn("flex gap-2 items-end flex-col sm:flex-row w-full", className)}>
      {/* Data Início */}
      <div className="flex-1 w-full">
        <DateInputField
          date={startDate}
          onChange={onStartDateChange}
          label={startLabel}
          id={startId}
          disabled={disabled}
        />
      </div>

      {/* Data Fim */}
      <div className="flex-1 w-full">
        <DateInputField
          date={endDate}
          onChange={onEndDateChange}
          label={endLabel}
          id={endId}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
