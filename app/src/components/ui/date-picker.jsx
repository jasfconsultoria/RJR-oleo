import React from 'react';
import { DateInputField } from '@/components/ui/date-input-field';

export function DatePicker({ 
  date, 
  setDate, 
  onDateChange,
  label = "Selecione uma data",
  id = "date-picker",
  disabled = false,
  className
}) {
  const handleChange = (newDate) => {
    if (onDateChange) {
      onDateChange(newDate);
    } else if (setDate) {
      setDate(newDate);
    }
  };

  return (
    <DateInputField
      date={date}
      onChange={handleChange}
      label={label}
      id={id}
      disabled={disabled}
      className={className}
    />
  );
}