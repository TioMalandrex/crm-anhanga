import React, { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Combobox pesquisável reutilizável.
 * options: [{ value, label, secondary? }]
 */
export default function SearchableSelect({
  options = [],
  value,
  onValueChange,
  placeholder = "Selecione...",
  emptyText = "Nenhuma opção disponível",
  disabled = false,
  className,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = options.find((o) => o.value === value);

  const filtered = options.filter((o) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      o.label?.toLowerCase().includes(q) ||
      o.secondary?.toLowerCase().includes(q)
    );
  });

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setSearch(""); }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          {selected ? (
            <span className="flex flex-col items-start overflow-hidden">
              <span className="truncate leading-tight">{selected.label}</span>
              {selected.secondary && (
                <span className="truncate text-xs text-muted-foreground leading-tight">{selected.secondary}</span>
              )}
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="p-0" align="start" style={{ width: "var(--radix-popover-trigger-width)" }}>
        <Command shouldFilter={false}>
          <CommandInput placeholder="Buscar por nome..." value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>
              {search ? `Nenhum resultado para "${search}"` : emptyText}
            </CommandEmpty>
            <CommandGroup>
              {filtered.map((o) => (
                <CommandItem
                  key={o.value}
                  value={o.value}
                  onSelect={() => {
                    onValueChange?.(o.value);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  <Check className={cn("mr-2 h-4 w-4 shrink-0", value === o.value ? "opacity-100" : "opacity-0")} />
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate">{o.label}</span>
                    {o.secondary && (
                      <span className="truncate text-xs text-muted-foreground">{o.secondary}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}