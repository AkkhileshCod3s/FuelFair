"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navigation } from "../../components/Navigation";
import { ScrollReveal } from "../../components/ScrollReveal";
import {
  fetchMembers,
  fetchAttendanceForRange,
  fetchDailyTotals,
} from "../../lib/store";
import { WeekSummaryData } from "../../lib/types";
import {
  getTodayDateString,
  getMondayOfWeek,
  getWeekDays,
  formatWeekLabel,
  parseDateString,
  toDateString,
} from "../../lib/dateUtils";
import { compileWeekSummary } from "../../lib/calculations";
import {
  History as HistoryIcon,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Fuel,
} from "lucide-react";

export default function HistoryPage() {
  const [weeksHistory, setWeeksHistory] = useState<WeekSummaryData[]>([]);
  const [expandedWeek, setExpandedWeek] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    async function loadAllHistory() {
      try {
        const membersList = await fetchMembers();
        const currentMonday = getMondayOfWeek(getTodayDateString());
        const mondays: string[] = [];

        for (let i = 0; i < 8; i++) {
          const d = parseDateString(currentMonday);
          d.setDate(d.getDate() - i * 7);
          mondays.push(toDateString(d));
        }

        const earliest = getWeekDays(mondays[mondays.length - 1])[0];
        const latest = getWeekDays(mondays[0])[4];

        const [attendances, totals] = await Promise.all([
          fetchAttendanceForRange(earliest, latest),
          fetchDailyTotals(),
        ]);

        const compiled: WeekSummaryData[] = mondays.map((mon) =>
          compileWeekSummary(mon, membersList, attendances, totals)
        );

        if (isMounted) {
          setWeeksHistory(compiled);
        }
      } catch {
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    const timer = setTimeout(() => {
      void loadAllHistory();
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  const toggleExpand = (weekStart: string) => {
    setExpandedWeek((prev) => (prev === weekStart ? null : weekStart));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)]">
      <Navigation />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-5 pb-24 md:pb-12 flex flex-col gap-5">
        <div className="flex items-center justify-between p-4 rounded-xl border border-[var(--border-dim)] bg-[var(--bg-surface)]">
          <div>
            <span className="text-xs font-heading uppercase tracking-widest text-[var(--text-dim)] flex items-center gap-1.5">
              <HistoryIcon className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
              Carpool Archives
            </span>
            <h1 className="text-lg font-heading font-bold text-[var(--text-main)] mt-0.5">
              Past Weeks History
            </h1>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-heading uppercase text-[var(--text-dim)]">Archived Logs</span>
            <p className="font-num text-sm font-bold text-[var(--text-main)]">8 Weeks</p>
          </div>
        </div>

        {loading ? (
          <div className="p-8 rounded border border-[var(--border-dim)] bg-[var(--bg-surface)] text-center text-xs text-[var(--text-dim)]">
            Loading past logs...
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {weeksHistory.map((week, idx) => {
              const isExpanded = expandedWeek === week.weekStart;
              const holidaysCount = week.days.filter((d) => week.dayTotals[d]?.is_holiday).length;
              const travelDaysCount = week.days.filter(
                (d) => week.dayTotals[d] && !week.dayTotals[d].is_holiday
              ).length;

              return (
                <ScrollReveal key={week.weekStart} delayMs={idx * 60}>
                  <div className="rounded-xl border border-[var(--border-dim)] bg-[var(--bg-surface)] overflow-hidden transition-all hover:border-[var(--border-strong)]">
                    <div
                      onClick={() => toggleExpand(week.weekStart)}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded border border-[var(--border-strong)] bg-[var(--bg-app)] flex items-center justify-center text-[var(--accent-amber)] shrink-0">
                          <Fuel className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="font-heading font-bold text-sm text-[var(--text-main)]">
                              {formatWeekLabel(week.weekStart, week.weekEnd)}
                            </h2>
                            {idx === 0 && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-dim)] mt-0.5">
                            {travelDaysCount} travel {travelDaysCount === 1 ? "day" : "days"} •{" "}
                            {holidaysCount} {holidaysCount === 1 ? "holiday" : "holidays"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-[var(--border-dim)]">
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] uppercase font-heading text-[var(--text-dim)]">
                            Week Total
                          </span>
                          <p className="font-num text-base font-bold text-[var(--text-main)]">
                            ₹{week.grandTotal.toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-heading text-[var(--text-dim)] hidden sm:inline">
                            {isExpanded ? "Collapse" : "Breakdown"}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[var(--text-dim)]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[var(--text-dim)]" />
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-[var(--border-dim)] p-4 bg-[var(--bg-app)]/50 flex flex-col gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {week.membersBreakdown.map((item) => (
                            <div
                              key={item.member.id}
                              className="p-2.5 rounded border border-[var(--border-dim)] bg-[var(--bg-surface)] flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="font-heading font-medium text-[var(--text-main)]">
                                  {item.member.name}
                                </span>
                                {item.member.is_car_owner && (
                                  <span className="text-[9px] font-bold uppercase px-1 rounded bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
                                    Owner
                                  </span>
                                )}
                              </div>
                              <div className="text-right">
                                {item.member.is_car_owner ? (
                                  <span className="font-num text-[var(--text-dim)]">
                                    ₹{item.totalOwed.toFixed(2)} absorbed
                                  </span>
                                ) : (
                                  <span className="font-num font-bold text-[var(--accent-amber)]">
                                    ₹{item.reimbursementToOwner.toFixed(2)} owed
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-end pt-1">
                          <Link
                            href={`/weekly`}
                            className="inline-flex items-center gap-1 text-xs font-heading font-semibold text-[var(--accent-amber)] hover:underline"
                          >
                            Open in Weekly Matrix
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
