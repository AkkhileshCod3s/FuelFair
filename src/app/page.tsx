"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Navigation } from "../components/Navigation";
import { PWAInstaller } from "../components/PWAInstaller";
import {
  fetchMembers,
  fetchAttendanceForDate,
  saveAttendance,
  subscribeToRealtimeUpdates,
  fetchDailyTotals,
} from "../lib/store";
import { Member } from "../lib/types";
import {
  getTodayDateString,
  getEffectiveWorkingDate,
  isWeekday,
  formatDateDisplay,
  formatFullDate,
  isDateLocked,
  getWeekDays,
  getMondayOfWeek,
  formatDayName,
} from "../lib/dateUtils";
import { DAILY_FUEL_COST, calculateDaySplit } from "../lib/calculations";
import {
  Calendar,
  Lock,
  Unlock,
  AlertCircle,
  Car,
  Palmtree,
  Users,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";

export default function HomePage() {
  const [todayString] = useState<string>(getTodayDateString());
  const [selectedDate, setSelectedDate] = useState<string>(getEffectiveWorkingDate());
  const [members, setMembers] = useState<Member[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [forceUnlocked, setForceUnlocked] = useState<boolean>(false);

  const loadData = useCallback(async (dateToLoad: string) => {
    try {
      const [membersList, dateAttendance] = await Promise.all([
        fetchMembers(),
        fetchAttendanceForDate(dateToLoad),
        fetchDailyTotals([dateToLoad]),
      ]);

      const activeMembers = membersList.filter((m) => m.is_active);
      setMembers(membersList);

      const attendanceMap: Record<string, boolean> = {};
      if (dateAttendance.length > 0) {
        for (const record of dateAttendance) {
          attendanceMap[record.member_id] = record.is_present;
        }
      } else {
        for (const m of activeMembers) {
          attendanceMap[m.id] = true;
        }
      }

      setAttendance(attendanceMap);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData(selectedDate);
    }, 0);

    const unsubscribe = subscribeToRealtimeUpdates(() => {
      void loadData(selectedDate);
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [selectedDate, loadData]);

  const activeMembers = members.filter((m) => m.is_active);
  const isWeekendToday = !isWeekday(todayString);
  const isSelectedPast = isDateLocked(selectedDate, todayString);
  const isLocked = isSelectedPast && !forceUnlocked;

  const currentSplit = calculateDaySplit(selectedDate, activeMembers, attendance);
  const presentCount = currentSplit.present_count;
  const isHoliday = currentSplit.is_holiday;
  const costPerPerson = activeMembers.length === 0 ? 0 : currentSplit.cost_per_person;

  const handleToggleMember = async (memberId: string) => {
    if (isLocked) return;
    const nextAttendance = {
      ...attendance,
      [memberId]: !attendance[memberId],
    };
    setAttendance(nextAttendance);

    setSaving(true);
    try {
      await saveAttendance(selectedDate, activeMembers, nextAttendance);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAll = async (present: boolean) => {
    if (isLocked) return;
    const nextAttendance: Record<string, boolean> = {};
    for (const m of activeMembers) {
      nextAttendance[m.id] = present;
    }
    setAttendance(nextAttendance);

    setSaving(true);
    try {
      await saveAttendance(selectedDate, activeMembers, nextAttendance);
    } finally {
      setSaving(false);
    }
  };

  const monday = getMondayOfWeek(selectedDate);
  const weekDays = getWeekDays(monday);

  const changeWeek = (offsetWeeks: number) => {
    const currentMon = new Date(monday);
    currentMon.setDate(currentMon.getDate() + offsetWeeks * 7);
    const newMonStr = currentMon.toISOString().split("T")[0];
    setSelectedDate(newMonStr);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)]">
      <Navigation />
      <PWAInstaller />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 pb-24 md:pb-12 flex flex-col gap-5">
        {isWeekendToday && (
          <div className="p-3 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-start gap-3 text-xs">
            <AlertCircle className="w-4 h-4 text-[var(--accent-amber)] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-heading font-semibold text-[var(--text-main)]">Weekend Non-Travel Notice:</span>{" "}
              <span className="text-[var(--text-dim)]">
                Today is Saturday/Sunday. Fuel cost logic only applies to Monday–Friday. Currently viewing the most recent weekday ({formatDateDisplay(selectedDate)}).
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 p-3 rounded border border-[var(--border-dim)] bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => changeWeek(-1)}
              className="p-1.5 rounded border border-[var(--border-dim)] hover:border-[var(--border-strong)] text-[var(--text-dim)] hover:text-[var(--text-main)] transition-colors"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-center">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
              <span className="text-xs font-heading font-semibold text-[var(--text-main)]">
                {formatFullDate(selectedDate)}
              </span>
              {selectedDate === todayString && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-heading font-bold uppercase bg-[var(--accent-amber)] text-black">
                  Today
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => changeWeek(1)}
              className="p-1.5 rounded border border-[var(--border-dim)] hover:border-[var(--border-strong)] text-[var(--text-dim)] hover:text-[var(--text-main)] transition-colors"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-1.5 pt-1 border-t border-[var(--border-dim)]">
            {weekDays.map((dayStr) => {
              const isSelected = dayStr === selectedDate;
              const isToday = dayStr === todayString;
              const isPast = isDateLocked(dayStr, todayString);
              return (
                <button
                  key={dayStr}
                  type="button"
                  onClick={() => setSelectedDate(dayStr)}
                  className={`flex flex-col items-center py-2 px-1 rounded border text-center transition-all ${
                    isSelected
                      ? "border-[var(--accent-amber)] bg-[var(--bg-app)] shadow-sm text-[var(--text-main)] font-semibold"
                      : "border-[var(--border-dim)] bg-[var(--bg-surface-elevated)]/60 text-[var(--text-dim)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]"
                  }`}
                >
                  <span className="text-[10px] font-heading uppercase tracking-wide">
                    {formatDayName(dayStr, "short")}
                  </span>
                  <span className="text-xs font-num font-bold mt-0.5">
                    {dayStr.split("-")[2]}
                  </span>
                  <div className="flex items-center gap-0.5 mt-1">
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-amber)]" />
                    )}
                    {isPast && (
                      <Lock className="w-2.5 h-2.5 text-[var(--text-dim)] opacity-60" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[var(--border-dim)] pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading uppercase tracking-widest text-[var(--text-dim)]">
                Daily Split Readout
              </span>
              {activeMembers.length === 0 ? (
                <span className="px-2 py-0.5 rounded text-[11px] font-heading font-semibold bg-[var(--border-dim)] text-[var(--text-dim)]">
                  Awaiting Members
                </span>
              ) : isHoliday ? (
                <span className="px-2 py-0.5 rounded text-[11px] font-heading font-semibold bg-[var(--border-dim)] text-[var(--text-dim)] flex items-center gap-1">
                  <Palmtree className="w-3 h-3 text-[var(--accent-amber)]" /> Holiday / No Travel
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[11px] font-heading font-semibold bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center gap-1">
                  <Car className="w-3 h-3" /> In Transit
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--text-dim)] font-num">
              {isLocked ? (
                <button
                  type="button"
                  onClick={() => setForceUnlocked(true)}
                  className="flex items-center gap-1 text-[11px] font-heading font-medium text-[var(--text-dim)] hover:text-[var(--accent-amber)] transition-colors"
                >
                  <Lock className="w-3 h-3" /> Past Record (Unlock to Edit)
                </button>
              ) : forceUnlocked ? (
                <button
                  type="button"
                  onClick={() => setForceUnlocked(false)}
                  className="flex items-center gap-1 text-[11px] font-heading font-medium text-[var(--accent-amber)]"
                >
                  <Unlock className="w-3 h-3" /> Editing Past Record
                </button>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-heading text-[var(--accent-teal)]">
                  <Clock className="w-3 h-3" /> Active Today
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-heading tracking-wide uppercase text-[var(--text-dim)] mb-1">
                Cost Per Present Member
              </p>
              <div className="flex items-baseline gap-1 font-num text-[var(--text-main)]">
                <span className="text-2xl font-normal text-[var(--text-dim)]">₹</span>
                <span className="text-5xl sm:text-6xl font-extrabold tracking-tight">
                  {costPerPerson.toFixed(2)}
                </span>
                <span className="text-sm text-[var(--text-dim)] font-medium ml-1">
                  / person
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col justify-between sm:items-end gap-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-dim)]">
              <div className="text-left sm:text-right">
                <span className="text-[11px] text-[var(--text-dim)] uppercase font-heading">Total Fuel Cost</span>
                <p className="font-num text-lg font-bold text-[var(--text-main)]">
                  ₹{activeMembers.length === 0 || isHoliday ? "0.00" : `${DAILY_FUEL_COST}.00`}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-[var(--text-dim)] uppercase font-heading">Present</span>
                <p className="font-num text-sm font-semibold text-[var(--accent-teal)]">
                  {presentCount} of {activeMembers.length} {activeMembers.length === 1 ? "member" : "members"}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-dim)] flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-[var(--text-dim)]">
              {activeMembers.length === 0 && "No members in carpool yet. Add your group members below."}
              {activeMembers.length > 0 && presentCount === 0 && "Zero present members. Cost = ₹0 (nil) for everyone."}
              {activeMembers.length > 0 && presentCount === 1 && "Only 1 member present. That member absorbs the full ₹250 alone."}
              {activeMembers.length > 0 && presentCount > 1 && `₹${DAILY_FUEL_COST} split equally among ${presentCount} present carpoolers.`}
            </div>

            {!isLocked && activeMembers.length > 0 && (
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => handleMarkAll(true)}
                  className="px-2 py-1 text-xs font-heading font-medium rounded border border-[var(--border-dim)] hover:border-[var(--accent-teal)] hover:text-[var(--accent-teal)] transition-colors"
                >
                  All Present
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAll(false)}
                  className="px-2 py-1 text-xs font-heading font-medium rounded border border-[var(--border-dim)] hover:border-[var(--accent-red)] hover:text-[var(--accent-red)] transition-colors"
                >
                  Holiday (All Absent)
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-heading uppercase tracking-widest text-[var(--text-dim)] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
              Member Attendance ({formatDayName(selectedDate, "short")})
            </h2>
            {saving && (
              <span className="text-[11px] font-heading text-[var(--accent-amber)] animate-pulse">
                Saving sync...
              </span>
            )}
          </div>

          {loading ? (
            <div className="p-8 rounded border border-[var(--border-dim)] bg-[var(--bg-surface)] text-center text-xs text-[var(--text-dim)]">
              Loading members and attendance...
            </div>
          ) : activeMembers.length === 0 ? (
            <div className="p-8 rounded-xl border border-[var(--border-dim)] bg-[var(--bg-surface)] text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full border border-[var(--border-strong)] bg-[var(--bg-app)] flex items-center justify-center text-[var(--accent-amber)]">
                <Users className="w-6 h-6" />
              </div>
              <div className="max-w-xs">
                <h3 className="font-heading font-semibold text-sm text-[var(--text-main)]">
                  No carpool members added yet
                </h3>
                <p className="text-xs text-[var(--text-dim)] mt-1">
                  Add yourself and your carpool group members to start calculating the daily ₹250 fuel split.
                </p>
              </div>
              <Link
                href="/members"
                className="px-4 py-2 rounded text-xs font-heading font-semibold bg-[var(--accent-amber)] text-black hover:bg-[var(--accent-amber-hover)] transition-colors flex items-center gap-1.5 mt-1"
              >
                <UserPlus className="w-4 h-4" />
                Add Members
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {activeMembers.map((member) => {
                const isPresent = attendance[member.id] === true;
                const share = isHoliday ? 0 : isPresent ? costPerPerson : 0;

                return (
                  <div
                    key={member.id}
                    className={`flex items-center justify-between p-3.5 rounded-lg border transition-all ${
                      isPresent
                        ? "border-[var(--accent-teal)]/40 bg-[var(--bg-surface)]"
                        : "border-[var(--border-dim)] bg-[var(--bg-surface)]/60 opacity-80"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-heading font-bold text-sm shrink-0 border ${
                          isPresent
                            ? "bg-[var(--accent-teal-soft)] border-[var(--accent-teal)] text-[var(--accent-teal)]"
                            : "bg-[var(--accent-red-soft)] border-[var(--accent-red)] text-[var(--accent-red)]"
                        }`}
                      >
                        {member.name.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-heading font-semibold text-sm text-[var(--text-main)] truncate">
                            {member.name}
                          </p>
                          {member.is_car_owner && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-heading font-bold uppercase bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/30">
                              Owner
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-dim)] flex items-center gap-1 mt-0.5">
                          {isPresent ? (
                            <span className="text-[var(--accent-teal)] font-medium">Present in car</span>
                          ) : (
                            <span className="text-[var(--accent-red)] font-medium">Absent</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-heading text-[var(--text-dim)]">
                          Today&apos;s Share
                        </span>
                        <p className="font-num text-base font-bold text-[var(--text-main)]">
                          ₹{share.toFixed(2)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => handleToggleMember(member.id)}
                        aria-label={`Toggle attendance for ${member.name}`}
                        className={`w-14 h-8 rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none border ${
                          isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                        } ${
                          isPresent
                            ? "bg-[var(--accent-teal)] border-[var(--accent-teal)]"
                            : "bg-[var(--accent-red)] border-[var(--accent-red)]"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full bg-white flex items-center justify-center text-[10px] font-bold shadow-sm transition-transform duration-200 ease-in-out ${
                            isPresent ? "translate-x-6 text-[var(--accent-teal)]" : "translate-x-0 text-[var(--accent-red)]"
                          }`}
                        >
                          {isPresent ? "IN" : "OUT"}
                        </div>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
