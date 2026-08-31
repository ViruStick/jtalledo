"use client";

import { useMemo, useState } from "react";
import { format, isValid, parse } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const DATE_FORMAT = "d 'de' MMMM 'de' yyyy";

interface DatePickerFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function DatePickerField({ value, onChange }: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = useMemo(() => {
    if (!value) return undefined;
    const parsed = parse(value, DATE_FORMAT, new Date(), { locale: es });
    return isValid(parsed) ? parsed : undefined;
  }, [value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              "w-full justify-between font-normal",
              !value && "text-muted-foreground",
            )}
          />
        }
      >
        <span>{value || "Selecciona una fecha"}</span>
        <CalendarDays className="size-4" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={es}
          selected={selectedDate}
          defaultMonth={selectedDate}
          captionLayout="dropdown"
          startMonth={new Date(2000, 0)}
          endMonth={new Date(2100, 11)}
          onSelect={(date) => {
            if (!date) return;
            onChange(format(date, DATE_FORMAT, { locale: es }));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
