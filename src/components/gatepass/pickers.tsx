"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarDays } from "lucide-react";
import type { Matcher } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** 2026-11-30 */
export function toDateString(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Reads 2026-11-30 as a local date, with no time zone shifting. */
export function parseDateString(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

/** Reads 2026-11-30T14:30 as a local date and time. Returns null when empty or invalid. */
export function parseLocalValue(value: string) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function blockedDays(minDate?: Date, maxDate?: Date): Matcher[] | undefined {
  const days: Matcher[] = [];

  if (minDate) days.push({ before: startOfDay(minDate) });
  if (maxDate) days.push({ after: startOfDay(maxDate) });

  return days.length ? days : undefined;
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function timeMinutes(value: string) {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function timeFromMinutes(value: number) {
  return `${pad(Math.floor(value / 60))}:${pad(value % 60)}`;
}

/** Hour, minute and AM / PM dropdowns. Optional bounds are inclusive. */
export function TimeSelect({
  value,
  onChange,
  minTime,
  maxTime,
}: {
  value: string;
  onChange: (value: string) => void;
  minTime?: string;
  maxTime?: string;
}) {
  const [hour24 = 9, minute = 0] = value.split(":").map(Number);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minBound = minTime ? timeMinutes(minTime) : 0;
  const maxBound = maxTime ? timeMinutes(maxTime) : 23 * 60 + 59;
  const hasBounds = Boolean(minTime || maxTime);

  const allowedHour24 = Array.from({ length: 24 }, (_, hour) => hour).filter((hour) =>
    hour * 60 <= maxBound && hour * 60 + 59 >= minBound
  );
  const allowedPeriods = Array.from(new Set(allowedHour24.map((hour) => (hour >= 12 ? "PM" : "AM"))));
  const allowedHours12 = Array.from(
    new Set(
      allowedHour24
        .filter((hour) => (hour >= 12 ? "PM" : "AM") === period)
        .map((hour) => (hour % 12 === 0 ? 12 : hour % 12))
    )
  );
  const selectedHour24 = period === "PM" ? (hour12 % 12) + 12 : hour12 % 12;
  const allowedMinutes = MINUTES.filter((min) => {
    const total = selectedHour24 * 60 + min;
    return total >= minBound && total <= maxBound;
  });

  const emit = (hour: number, min: number, per: string) => {
    const base = hour % 12;
    const nextHour24 = per === "PM" ? base + 12 : base;
    let total = nextHour24 * 60 + min;

    if (hasBounds) total = Math.max(minBound, Math.min(maxBound, total));
    onChange(timeFromMinutes(total));
  };

  return (
    <div className="flex items-center gap-2">
      <Select value={String(hour12)} onValueChange={(v) => emit(Number(v), minute, period)}>
        <SelectTrigger className="w-20">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(hasBounds ? allowedHours12 : HOURS).map((hour) => (
            <SelectItem key={hour} value={String(hour)}>
              {pad(hour)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <span className="text-muted-foreground">:</span>

      <Select value={String(minute)} onValueChange={(v) => emit(hour12, Number(v), period)}>
        <SelectTrigger className="w-20">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(hasBounds ? allowedMinutes : MINUTES).map((min) => (
            <SelectItem key={min} value={String(min)}>
              {pad(min)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={period} onValueChange={(v) => emit(hour12, minute, v)}>
        <SelectTrigger className="w-20">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(hasBounds ? allowedPeriods : ["AM", "PM"]).map((item) => (
            <SelectItem key={item} value={item}>
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface DatePickerProps {
  /** 2026-11-30, or empty */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  id?: string;
}

/** A date with the shadcn calendar. */
export function DatePicker({ value, onChange, placeholder = "Pick a date", minDate, maxDate, disabled, id }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseDateString(value) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" disabled={disabled} className={cn("w-full justify-start gap-2 font-normal", !selected && "text-muted-foreground")}>
          <CalendarDays className="size-4" />
          {selected ? format(selected, "dd MMM yyyy") : placeholder}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? minDate}
          disabled={blockedDays(minDate, maxDate)}
          onSelect={(date) => {
            if (!date) return;

            onChange(toDateString(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

interface DateTimePickerProps {
  /** 2026-11-30T14:30, or empty */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  id?: string;
  restrictGatepassHours?: boolean;
}

function gatepassWindowForDate(date: Date) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
  }).format(date);

  return weekday === "Sun"
    ? { start: "10:00", end: "17:00" }
    : { start: "14:00", end: "17:00" };
}

function clampTime(value: string, minTime: string, maxTime: string) {
  return timeFromMinutes(Math.max(timeMinutes(minTime), Math.min(timeMinutes(maxTime), timeMinutes(value))));
}

/** A date and a time, with the shadcn calendar and dropdowns. */
export function DateTimePicker({ value, onChange, placeholder = "Pick date and time", minDate, maxDate, disabled, id, restrictGatepassHours = false }: DateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseLocalValue(value);
  const activeDate = selected ?? minDate ?? new Date();
  const hours = gatepassWindowForDate(activeDate);
  const rawTime = selected ? `${pad(selected.getHours())}:${pad(selected.getMinutes())}` : "09:00";
  const time = restrictGatepassHours ? clampTime(rawTime, hours.start, hours.end) : rawTime;
  const displayDate = selected && restrictGatepassHours
    ? new Date(
        selected.getFullYear(),
        selected.getMonth(),
        selected.getDate(),
        Number(time.slice(0, 2)),
        Number(time.slice(3, 5)),
      )
    : selected;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" disabled={disabled} className={cn("w-full justify-start gap-2 font-normal", !selected && "text-muted-foreground")}>
          <CalendarDays className="size-4" />
          {displayDate ? format(displayDate, "dd MMM yyyy, hh:mm a") : placeholder}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected ?? undefined}
          defaultMonth={selected ?? minDate}
          disabled={blockedDays(minDate, maxDate)}
          onSelect={(date) => {
            if (!date) return;

            const dateHours = gatepassWindowForDate(date);
            const nextTime = restrictGatepassHours
              ? clampTime(time, dateHours.start, dateHours.end)
              : time;
            onChange(`${toDateString(date)}T${nextTime}`);
          }}
        />

        <div className="flex items-center justify-between gap-3 border-t p-3">
          <TimeSelect
            value={time}
            minTime={restrictGatepassHours ? hours.start : undefined}
            maxTime={restrictGatepassHours ? hours.end : undefined}
            onChange={(next) => onChange(`${toDateString(selected ?? minDate ?? new Date())}T${next}`)}
          />

          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** 2026-11-30T14:30 from a date */
export function toLocalValue(date: Date) {
  return `${toDateString(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
