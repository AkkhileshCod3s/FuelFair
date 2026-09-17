export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function getTodayDateString(): string {
  return toDateString(new Date());
}

export function isWeekday(dateStr: string): boolean {
  const date = parseDateString(dateStr);
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

export function getEffectiveWorkingDate(dateStr?: string): string {
  const base = dateStr ? parseDateString(dateStr) : new Date();
  const day = base.getDay();
  if (day === 0) {
    base.setDate(base.getDate() - 2);
  } else if (day === 6) {
    base.setDate(base.getDate() - 1);
  }
  return toDateString(base);
}

export function getMondayOfWeek(dateStr: string): string {
  const date = parseDateString(dateStr);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return toDateString(date);
}

export function getWeekDays(mondayStr: string): string[] {
  const monday = parseDateString(mondayStr);
  const days: string[] = [];
  for (let i = 0; i < 5; i++) {
    const current = new Date(monday);
    current.setDate(monday.getDate() + i);
    days.push(toDateString(current));
  }
  return days;
}

export function formatDayName(dateStr: string, format: "short" | "long" = "short"): string {
  const date = parseDateString(dateStr);
  return date.toLocaleDateString("en-US", { weekday: format });
}

export function formatDateDisplay(dateStr: string): string {
  const date = parseDateString(dateStr);
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatFullDate(dateStr: string): string {
  const date = parseDateString(dateStr);
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatWeekLabel(mondayStr: string, fridayStr: string): string {
  const mon = parseDateString(mondayStr);
  const fri = parseDateString(fridayStr);
  const monPart = mon.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const friPart = fri.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return `${monPart} – ${friPart}`;
}

export function isDateLocked(targetDate: string, todayDate: string = getTodayDateString()): boolean {
  return targetDate < todayDate;
}
