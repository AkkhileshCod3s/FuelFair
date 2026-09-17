import { Member, DailyAttendance, DailyTotals, DaySplitResult, WeekSummaryData, MemberWeekBreakdown } from "./types";
import { getWeekDays } from "./dateUtils";

export const DAILY_FUEL_COST = 250;

export function calculateDaySplit(
  date: string,
  members: Member[],
  attendanceState: Record<string, boolean>
): DaySplitResult {
  const activeMembers = members.filter((m) => m.is_active);
  const presentMemberIds = activeMembers.filter((m) => attendanceState[m.id] === true);
  const presentCount = presentMemberIds.length;

  if (presentCount === 0) {
    const attendanceMap: Record<string, { is_present: boolean; cost_share: number }> = {};
    for (const m of activeMembers) {
      attendanceMap[m.id] = { is_present: false, cost_share: 0 };
    }
    return {
      date,
      total_cost: 0,
      present_count: 0,
      is_holiday: true,
      cost_per_person: 0,
      attendanceMap,
    };
  }

  const costPerPerson = Number((DAILY_FUEL_COST / presentCount).toFixed(2));
  const attendanceMap: Record<string, { is_present: boolean; cost_share: number }> = {};

  for (const m of activeMembers) {
    const isPresent = attendanceState[m.id] === true;
    attendanceMap[m.id] = {
      is_present: isPresent,
      cost_share: isPresent ? costPerPerson : 0,
    };
  }

  return {
    date,
    total_cost: DAILY_FUEL_COST,
    present_count: presentCount,
    is_holiday: false,
    cost_per_person: costPerPerson,
    attendanceMap,
  };
}

export function compileWeekSummary(
  mondayStr: string,
  members: Member[],
  attendances: DailyAttendance[],
  dayTotalsMap: Record<string, DailyTotals>
): WeekSummaryData {
  const days = getWeekDays(mondayStr);
  const fridayStr = days[4];
  const carOwner = members.find((m) => m.is_car_owner) || null;

  const attendanceLookup: Record<string, Record<string, number>> = {};
  for (const att of attendances) {
    if (!attendanceLookup[att.member_id]) {
      attendanceLookup[att.member_id] = {};
    }
    attendanceLookup[att.member_id][att.date] = Number(att.cost_share);
  }

  let grandTotal = 0;
  for (const day of days) {
    const dayTotal = dayTotalsMap[day];
    if (dayTotal && !dayTotal.is_holiday) {
      grandTotal += Number(dayTotal.total_cost);
    }
  }

  const membersBreakdown: MemberWeekBreakdown[] = members.map((member) => {
    const dailyShares: Record<string, number> = {};
    let totalOwed = 0;

    for (const day of days) {
      const share = attendanceLookup[member.id]?.[day] ?? 0;
      dailyShares[day] = share;
      totalOwed += share;
    }

    totalOwed = Number(totalOwed.toFixed(2));
    const reimbursementToOwner = member.is_car_owner ? 0 : totalOwed;

    return {
      member,
      dailyShares,
      totalOwed,
      reimbursementToOwner,
    };
  });

  return {
    weekStart: mondayStr,
    weekEnd: fridayStr,
    days,
    dayTotals: dayTotalsMap,
    membersBreakdown,
    carOwner,
    grandTotal,
  };
}
