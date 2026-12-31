import { computeNets, rupeesToCents, simplifyBalances, splitCents } from './money.util';

describe('money.util', () => {
  it('parses valid rupee amounts to cents and rejects invalid ones', () => {
    expect(rupeesToCents('125.50')).toBe(12550);
    expect(rupeesToCents('100')).toBe(10000);
    expect(rupeesToCents('0')).toBeNull();
    expect(rupeesToCents('-5')).toBeNull();
    expect(rupeesToCents('12.345')).toBeNull();
  });

  it('splits cents fairly with remainder distributed to first participants', () => {
    expect(splitCents(100, 3)).toEqual([34, 33, 33]);
    expect(splitCents(300, 3)).toEqual([100, 100, 100]);
  });

  it('computes net balances and simplifies transfers', () => {
    const members = [
      { id: 'm1', name: 'Alice' },
      { id: 'm2', name: 'Bob' },
    ];
    const expenses = [
      { amountCents: 1000, paidBy: 'm1', participantIds: ['m1', 'm2'] },
    ];
    const settlements = [
      { amountCents: 200, fromId: 'm2', toId: 'm1', status: 'completed' },
      { amountCents: 300, fromId: 'm2', toId: 'm1', status: 'pending' },
    ];

    const nets = computeNets(['m1', 'm2'], expenses, settlements);
    expect(nets).toEqual({ m1: 300, m2: -300 });

    const summary = simplifyBalances(members, expenses, settlements);
    expect(summary.totalCents).toBe(1000);
    expect(summary.transfers).toEqual([
      {
        fromId: 'm2',
        fromName: 'Bob',
        toId: 'm1',
        toName: 'Alice',
        amountCents: 300,
      },
    ]);
  });
});
