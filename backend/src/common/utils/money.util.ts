import { REGEX } from '../constants/regex.constants';

export function rupeesToCents(value: unknown): number | null {
  const text = String(value ?? '').trim();
  if (!REGEX.CURRENCY_AMOUNT.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 10_000_000_000) return null;
  return cents;
}

export function splitCents(totalCents: number, count: number): number[] {
  if (!count) return [];
  const base = Math.floor(totalCents / count);
  let remainder = totalCents - base * count;
  return Array.from({ length: count }, () => {
    const share = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    return share;
  });
}

export interface ExpenseLike {
  amountCents: number;
  paidBy: string;
  participantIds: string[];
}

export interface SettlementLike {
  amountCents: number;
  fromId: string;
  toId: string;
  status: string;
}

export function computeNets(
  memberIds: string[],
  expenses: ExpenseLike[],
  settlements: SettlementLike[],
): Record<string, number> {
  const nets: Record<string, number> = Object.fromEntries(memberIds.map((id) => [id, 0]));

  for (const expense of expenses) {
    const participants = expense.participantIds || [];
    if (!participants.length) continue;
    const shares = splitCents(expense.amountCents, participants.length);
    participants.forEach((id, index) => {
      if (nets[id] === undefined) nets[id] = 0;
      nets[id] -= shares[index];
    });
    if (nets[expense.paidBy] === undefined) nets[expense.paidBy] = 0;
    nets[expense.paidBy] += expense.amountCents;
  }

  for (const settlement of settlements) {
    if (settlement.status !== 'completed') continue;
    if (nets[settlement.fromId] === undefined) nets[settlement.fromId] = 0;
    if (nets[settlement.toId] === undefined) nets[settlement.toId] = 0;
    nets[settlement.fromId] += settlement.amountCents;
    nets[settlement.toId] -= settlement.amountCents;
  }

  return nets;
}

export interface BalanceEntry {
  memberId: string;
  name: string;
  netCents: number;
}

export interface SuggestedTransfer {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amountCents: number;
}

export function simplifyBalances(
  members: Array<{ id: string; name: string }>,
  expenses: ExpenseLike[],
  settlements: SettlementLike[],
): {
  totalCents: number;
  balances: BalanceEntry[];
  transfers: SuggestedTransfer[];
} {
  const nets = computeNets(
    members.map((m) => m.id),
    expenses,
    settlements,
  );
  const nameById = Object.fromEntries(members.map((m) => [m.id, m.name]));
  const totalCents = expenses.reduce((sum, e) => sum + e.amountCents, 0);

  const balances: BalanceEntry[] = members.map((m) => ({
    memberId: m.id,
    name: m.name,
    netCents: nets[m.id] || 0,
  }));

  const debtors = balances
    .filter((b) => b.netCents < 0)
    .map((b) => ({ id: b.memberId, amount: -b.netCents }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.netCents > 0)
    .map((b) => ({ id: b.memberId, amount: b.netCents }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SuggestedTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay > 0) {
      transfers.push({
        fromId: debtors[i].id,
        fromName: nameById[debtors[i].id] || 'Member',
        toId: creditors[j].id,
        toName: nameById[creditors[j].id] || 'Member',
        amountCents: pay,
      });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return { totalCents, balances, transfers };
}

export function weekStart(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  const day = date.getUTCDay();
  const diff = (day + 6) % 7;
  date.setUTCDate(date.getUTCDate() - diff);
  return date.toISOString().slice(0, 10);
}
