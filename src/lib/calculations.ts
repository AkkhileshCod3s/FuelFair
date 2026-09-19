import { Member, DailyAttendance, DailyTotals, DaySplitResult, WeekSummaryData, MemberWeekBreakdown } from "./types";
import { getWeekDays } from "./dateUtils";

export const DEFAULT_DISTANCE_KM = 40;
export const DEFAULT_MILEAGE_KMPL = 16;
export const DEFAULT_PETROL_PRICE = 100;
export const DEFAULT_FUEL_COST = 250;

export function calculateFuelExpense(
  distanceKm: number,
  mileageKmpl: number,
  petrolPrice: number
): number {
  if (distanceKm <= 0 || mileageKmpl <= 0 || petrolPrice <= 0) {
    return 0;
  }
  const litres = distanceKm / mileageKmpl;
  const cost = litres * petrolPrice;
  return Number(cost.toFixed(2));
}

export function calculateDaySplit(
  date: string,
  members: Member[],
  attendanceState: Record<string, boolean>,
  fuelCost: number = DEFAULT_FUEL_COST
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

  const normalizedCost = fuelCost > 0 ? fuelCost : DEFAULT_FUEL_COST;
  const costPerPerson = Number((normalizedCost / presentCount).toFixed(2));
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
    total_cost: normalizedCost,
    present_count: presentCount,
    is_holiday: false,
    cost_per_person: costPerPerson,
    attendanceMap,
  };
}

export interface AggregatedMemberShare {
  memberId: string;
  memberName: string;
  isCarOwner: boolean;
  totalOwed: number;
  reimbursementToOwner: number;
}

export interface AggregatedWeekResult {
  weekStart: string;
  weekEnd: string;
  days: string[];
  grandTotal: number;
  members: AggregatedMemberShare[];
}

export function aggregateWeekAttendance(
  mondayStr: string,
  members: Member[],
  attendances: DailyAttendance[],
  dayTotalsMap: Record<string, DailyTotals> = {}
): AggregatedWeekResult {
  const days = getWeekDays(mondayStr);
  const sundayStr = days[days.length - 1];

  const activeMembers = members.filter((m) => m.is_active);
  const uniqueActiveMembers: Member[] = [];
  const seenNames = new Set<string>();

  for (const m of activeMembers) {
    const key = m.name.trim().toLowerCase();
    if (!seenNames.has(key)) {
      seenNames.add(key);
      uniqueActiveMembers.push(m);
    }
  }

  const nameToCanonicalId: Record<string, string> = {};
  for (const m of uniqueActiveMembers) {
    nameToCanonicalId[m.name.trim().toLowerCase()] = m.id;
  }

  const idToCanonicalId: Record<string, string> = {};
  for (const m of members) {
    const key = m.name.trim().toLowerCase();
    if (nameToCanonicalId[key]) {
      idToCanonicalId[m.id] = nameToCanonicalId[key];
    } else {
      idToCanonicalId[m.id] = m.id;
    }
  }

  const attendanceLookup: Record<string, number> = {};
  for (const att of attendances) {
    if (days.includes(att.date) && att.is_present) {
      const canonicalId = idToCanonicalId[att.member_id] || att.member_id;
      const share = Number(att.cost_share) || 0;
      attendanceLookup[canonicalId] = (attendanceLookup[canonicalId] || 0) + share;
    }
  }

  let grandTotal = 0;
  for (const day of days) {
    const dayTotal = dayTotalsMap[day];
    if (dayTotal && !dayTotal.is_holiday) {
      grandTotal += Number(dayTotal.total_cost);
    }
  }

  const aggregatedMembers: AggregatedMemberShare[] = uniqueActiveMembers.map((member) => {
    const totalOwed = Number((attendanceLookup[member.id] || 0).toFixed(2));
    const reimbursementToOwner = member.is_car_owner ? 0 : totalOwed;
    return {
      memberId: member.id,
      memberName: member.name,
      isCarOwner: member.is_car_owner,
      totalOwed,
      reimbursementToOwner,
    };
  });

  const sumOwed = aggregatedMembers.reduce((sum, m) => sum + m.totalOwed, 0);
  if (grandTotal === 0 && sumOwed > 0) {
    grandTotal = Number(sumOwed.toFixed(2));
  } else {
    grandTotal = Number(grandTotal.toFixed(2));
  }

  return {
    weekStart: mondayStr,
    weekEnd: sundayStr,
    days,
    grandTotal,
    members: aggregatedMembers,
  };
}

export function compileWeekSummary(
  mondayStr: string,
  members: Member[],
  attendances: DailyAttendance[],
  dayTotalsMap: Record<string, DailyTotals>
): WeekSummaryData {
  const agg = aggregateWeekAttendance(mondayStr, members, attendances, dayTotalsMap);
  const carOwner = members.find((m) => m.is_car_owner && m.is_active) || null;

  const activeMembers = members.filter((m) => m.is_active);
  const uniqueActiveMembers: Member[] = [];
  const seenNames = new Set<string>();
  for (const m of activeMembers) {
    const key = m.name.trim().toLowerCase();
    if (!seenNames.has(key)) {
      seenNames.add(key);
      uniqueActiveMembers.push(m);
    }
  }

  const idToMember = Object.fromEntries(uniqueActiveMembers.map((m) => [m.id, m]));

  const membersBreakdown: MemberWeekBreakdown[] = agg.members.map((item) => {
    const mem = idToMember[item.memberId] || {
      id: item.memberId,
      name: item.memberName,
      is_car_owner: item.isCarOwner,
      is_active: true,
    };

    return {
      member: mem,
      dailyShares: {},
      totalOwed: item.totalOwed,
      reimbursementToOwner: item.reimbursementToOwner,
    };
  });

  return {
    weekStart: agg.weekStart,
    weekEnd: agg.weekEnd,
    days: agg.days,
    dayTotals: dayTotalsMap,
    membersBreakdown,
    carOwner,
    grandTotal: agg.grandTotal,
  };
}
