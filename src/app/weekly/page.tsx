"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Navigation } from "../../components/Navigation";
import { ScrollReveal } from "../../components/ScrollReveal";
import {
  fetchMembers,
  fetchAttendanceForRange,
  fetchDailyTotals,
  subscribeToRealtimeUpdates,
} from "../../lib/store";
import { Member, DailyAttendance, DailyTotals, WeekSummaryData } from "../../lib/types";
import {
  getTodayDateString,
  getEffectiveWorkingDate,
  getMondayOfWeek,
  getWeekDays,
  formatWeekLabel,
  formatDayName,
} from "../../lib/dateUtils";
import { compileWeekSummary } from "../../lib/calculations";
import {
  ChevronLeft,
  ChevronRight,
  Share2,
  Check,
  Calendar,
  Car,
  UserPlus,
} from "lucide-react";

export default function WeeklyPage() {
  const [mondayDate, setMondayDate] = useState<string>(() =>
    getMondayOfWeek(getEffectiveWorkingDate())
  );
  const [members, setMembers] = useState<Member[]>([]);
  const [attendances, setAttendances] = useState<DailyAttendance[]>([]);
  const [totalsMap, setTotalsMap] = useState<Record<string, DailyTotals>>({});
  const [copied, setCopied] = useState<boolean>(false);

  const loadData = useCallback(async (monday: string) => {
    try {
      const days = getWeekDays(monday);
      const start = days[0];
      const end = days[4];

      const [membersList, weekAtt, totals] = await Promise.all([
        fetchMembers(),
        fetchAttendanceForRange(start, end),
        fetchDailyTotals(days),
      ]);

      setMembers(membersList);
      setAttendances(weekAtt);
      setTotalsMap(totals);
    } catch {
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData(mondayDate);
    }, 0);

    const unsubscribe = subscribeToRealtimeUpdates(() => {
      void loadData(mondayDate);
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [mondayDate, loadData]);

  const summary: WeekSummaryData = compileWeekSummary(
    mondayDate,
    members,
    attendances,
    totalsMap
  );

  const changeWeek = (offset: number) => {
    const d = new Date(mondayDate);
    d.setDate(d.getDate() + offset * 7);
    const newMonStr = d.toISOString().split("T")[0];
    setMondayDate(newMonStr);
  };

  const carOwnerName = summary.carOwner ? summary.carOwner.name : "Car Owner";

  const handleShareSummary = () => {
    const lines: string[] = [
      `FuelFair Weekly Log: ${formatWeekLabel(summary.weekStart, summary.weekEnd)}`,
      `Fixed ₹250/day carpool split`,
      "",
    ];

    summary.membersBreakdown.forEach((item) => {
      if (item.member.is_car_owner) {
        lines.push(`• ${item.member.name} (Owner): ₹${item.totalOwed.toFixed(2)} (absorbed fuel share)`);
      } else {
        lines.push(`• ${item.member.name}: ₹${item.totalOwed.toFixed(2)} -> Owed to ${carOwnerName}`);
      }
    });

    lines.push("");
    lines.push(`Total Week Fuel Spent: ₹${summary.grandTotal.toFixed(2)}`);

    const text = lines.join("\n");
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const passengerMembers = summary.membersBreakdown.filter((item) => !item.member.is_car_owner);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)]">
      <Navigation />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-5 pb-24 md:pb-12 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[var(--border-dim)] bg-[var(--bg-surface)]">
          <div>
            <span className="text-xs font-heading uppercase tracking-widest text-[var(--text-dim)] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
              Weekly Summary
            </span>
            <h1 className="text-lg font-heading font-bold text-[var(--text-main)] mt-0.5">
              {formatWeekLabel(summary.weekStart, summary.weekEnd)}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded border border-[var(--border-dim)] bg-[var(--bg-app)]">
              <button
                type="button"
                onClick={() => changeWeek(-1)}
                className="p-1.5 hover:text-[var(--accent-amber)] text-[var(--text-dim)] transition-colors"
                aria-label="Previous week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMondayDate(getMondayOfWeek(getTodayDateString()))}
                className="px-2 py-1 text-xs font-heading font-medium border-x border-[var(--border-dim)] hover:text-[var(--text-main)] transition-colors"
              >
                Current Week
              </button>
              <button
                type="button"
                onClick={() => changeWeek(1)}
                className="p-1.5 hover:text-[var(--accent-amber)] text-[var(--text-dim)] transition-colors"
                aria-label="Next week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={summary.membersBreakdown.length === 0}
              onClick={handleShareSummary}
              className="px-3 py-1.5 rounded text-xs font-heading font-semibold bg-[var(--accent-amber)] text-black hover:bg-[var(--accent-amber-hover)] disabled:opacity-50 transition-colors flex items-center gap-1.5 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? "Copied!" : "Share"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ScrollReveal delayMs={40}>
            <div className="p-4 rounded-lg border border-[var(--border-dim)] bg-[var(--bg-surface)]">
              <span className="text-[11px] font-heading uppercase text-[var(--text-dim)]">Week Fuel Pool</span>
              <p className="font-num text-2xl font-bold text-[var(--text-main)] mt-1">
                ₹{summary.grandTotal.toFixed(2)}
              </p>
              <span className="text-[11px] text-[var(--text-dim)]">5 working days max ₹1,250</span>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={100}>
            <div className="p-4 rounded-lg border border-[var(--border-dim)] bg-[var(--bg-surface)]">
              <span className="text-[11px] font-heading uppercase text-[var(--text-dim)]">Car Owner</span>
              <p className="font-heading text-lg font-bold text-[var(--text-main)] mt-1 truncate">
                {summary.carOwner ? summary.carOwner.name : "Not designated"}
              </p>
              <span className="text-[11px] text-[var(--accent-teal)]">Receives fuel reimbursements</span>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={160}>
            <div className="p-4 rounded-lg border border-[var(--border-dim)] bg-[var(--bg-surface)]">
              <span className="text-[11px] font-heading uppercase text-[var(--text-dim)]">Active Carpoolers</span>
              <p className="font-num text-2xl font-bold text-[var(--text-main)] mt-1">
                {members.filter((m) => m.is_active).length}
              </p>
              <span className="text-[11px] text-[var(--text-dim)]">Auto-redistributes on absence</span>
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal delayMs={200}>
          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="p-4 border-b border-[var(--border-dim)] flex items-center justify-between">
              <h2 className="text-xs font-heading uppercase tracking-widest text-[var(--text-dim)]">
                Daily Contribution Matrix (Mon – Fri)
              </h2>
              <span className="text-[11px] font-num text-[var(--text-dim)]">
                Values in Indian Rupee (₹)
              </span>
            </div>

            {summary.membersBreakdown.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center gap-2">
                <p className="text-xs text-[var(--text-dim)]">No carpool members added yet.</p>
                <Link
                  href="/members"
                  className="inline-flex items-center gap-1.5 text-xs font-heading font-semibold text-[var(--accent-amber)] hover:underline"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Add members in Members tab
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-[var(--border-dim)] bg-[var(--bg-surface-elevated)]/40 text-[11px] font-heading uppercase text-[var(--text-dim)]">
                      <th className="py-2.5 px-3">Member</th>
                      {summary.days.map((day) => (
                        <th key={day} className="py-2.5 px-2 text-center">
                          <div>{formatDayName(day, "short")}</div>
                          <div className="text-[10px] opacity-70 font-num">{day.split("-")[2]}</div>
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-right">Week Total</th>
                      <th className="py-2.5 px-3 text-right">Owed to Owner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.membersBreakdown.map((item, idx) => {
                      const isEven = idx % 2 === 0;
                      return (
                        <tr
                          key={item.member.id}
                          className={`border-b border-[var(--border-dim)] text-xs transition-colors ${
                            isEven ? "bg-[var(--bg-surface)]" : "bg-[var(--bg-surface-elevated)]/20"
                          } hover:bg-[var(--bg-surface-elevated)]/40`}
                        >
                          <td className="py-3 px-3 font-heading font-medium">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[var(--text-main)]">{item.member.name}</span>
                              {item.member.is_car_owner && (
                                <span className="px-1 py-0.2 rounded text-[9px] font-bold uppercase bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
                                  Owner
                                </span>
                              )}
                            </div>
                          </td>

                          {summary.days.map((day) => {
                            const cost = item.dailyShares[day];
                            const dayTotal = summary.dayTotals[day];
                            const isHol = dayTotal?.is_holiday;

                            return (
                              <td key={day} className="py-3 px-2 text-center font-num">
                                {isHol ? (
                                  <span className="text-[10px] text-[var(--text-dim)] opacity-60">
                                    Holiday
                                  </span>
                                ) : cost > 0 ? (
                                  <span className="text-[var(--accent-teal)] font-semibold">
                                    ₹{cost.toFixed(1)}
                                  </span>
                                ) : (
                                  <span className="text-[var(--text-dim)] opacity-40">—</span>
                                )}
                              </td>
                            );
                          })}

                          <td className="py-3 px-3 text-right font-num font-bold text-sm text-[var(--text-main)]">
                            ₹{item.totalOwed.toFixed(2)}
                          </td>

                          <td className="py-3 px-3 text-right font-num font-bold text-sm">
                            {item.member.is_car_owner ? (
                              <span className="text-[var(--text-dim)] text-xs font-normal">
                                Self (absorbed)
                              </span>
                            ) : item.reimbursementToOwner > 0 ? (
                              <span className="text-[var(--accent-amber)]">
                                ₹{item.reimbursementToOwner.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-[var(--text-dim)] font-normal text-xs">
                                ₹0.00
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[var(--bg-surface-elevated)]/80 font-heading font-bold text-xs border-t-2 border-[var(--border-strong)]">
                      <td className="py-3 px-3 uppercase tracking-wider text-[var(--text-main)]">
                        Day Cost Total
                      </td>
                      {summary.days.map((day) => {
                        const total = summary.dayTotals[day];
                        return (
                          <td key={day} className="py-3 px-2 text-center font-num text-[var(--text-main)]">
                            {total?.is_holiday ? (
                              <span className="text-[10px] text-[var(--text-dim)]">₹0</span>
                            ) : (
                              `₹${total?.total_cost ?? 250}`
                            )}
                          </td>
                        );
                      })}
                      <td className="py-3 px-3 text-right font-num text-sm text-[var(--accent-amber)]">
                        ₹{summary.grandTotal.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-num text-sm text-[var(--accent-amber)]">
                        ₹
                        {summary.membersBreakdown
                          .reduce((sum, m) => sum + m.reimbursementToOwner, 0)
                          .toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </ScrollReveal>

        {passengerMembers.length > 0 && (
          <ScrollReveal delayMs={260}>
            <div className="p-4 rounded-xl border border-[var(--border-dim)] bg-[var(--bg-surface)] flex flex-col gap-3">
              <h3 className="text-xs font-heading uppercase tracking-widest text-[var(--text-dim)] flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                Settlement Ledger for {carOwnerName}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {passengerMembers.map((item) => (
                  <div
                    key={item.member.id}
                    className="p-3 rounded border border-[var(--border-dim)] bg-[var(--bg-app)] flex items-center justify-between"
                  >
                    <div>
                      <p className="font-heading font-semibold text-sm text-[var(--text-main)]">
                        {item.member.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-dim)]">
                        Reimbursement for week
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-num text-base font-bold text-[var(--accent-amber)]">
                        ₹{item.reimbursementToOwner.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        )}
      </main>
    </div>
  );
}
