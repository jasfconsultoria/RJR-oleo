import React, { useState } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

/**
 * Seletor com múltipla escolha e busca.
 * - options: [{ value, label }]
 * - value: array de valores selecionados ([] = todos)
 * - onChange: (novoArray) => void
 * - label: prefixo exibido no botão (ex.: "Município")
 */
export function MultiSelect({
  options = [],
  value = [],
  onChange,
  label = 'Selecione',
  searchable = true,
  disabled = false,
  labelText,
  inputClassName = '',
  contentClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const selected = Array.isArray(value) ? value : [];

  const toggle = (optionValue) => {
    onChange(
      selected.includes(optionValue)
        ? selected.filter((v) => v !== optionValue)
        : [...selected, optionValue]
    );
  };

  let displayValue;
  if (selected.length === 0) {
    displayValue = `${label}: Todos (${options.length})`;
  } else if (selected.length === 1) {
    const opt = options.find((o) => o.value === selected[0]);
    displayValue = `${label}: ${opt ? opt.label : selected[0]}`;
  } else {
    displayValue = `${label}: ${selected.length} selecionados`;
  }

  return (
    <div className="space-y-2">
      {labelText && <label className="block text-white mb-1 text-sm">{labelText}</label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              'w-full justify-between text-white hover:bg-white/20',
              inputClassName || 'bg-white/10 border-white/30 h-10'
            )}
          >
            <span className="truncate">{displayValue}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className={cn(
            'w-[--radix-popover-trigger-width] min-w-[200px] p-0 bg-gray-800 text-white border-gray-700',
            contentClassName
          )}
        >
          <Command>
            {searchable && <CommandInput placeholder="Buscar..." />}
            <CommandEmpty>Nenhum item encontrado.</CommandEmpty>
            <CommandGroup className="max-h-60 overflow-y-auto">
              {selected.length > 0 && (
                <CommandItem
                  value="__limpar__"
                  onSelect={() => onChange([])}
                  className="hover:bg-emerald-700 text-emerald-300"
                >
                  <X className="mr-2 h-4 w-4" />
                  Limpar seleção
                </CommandItem>
              )}
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={`${option.label} ${option.value}`}
                  onSelect={() => toggle(option.value)}
                  className="hover:bg-emerald-700"
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      selected.includes(option.value) ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default MultiSelect;
