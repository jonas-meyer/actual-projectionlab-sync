import { describe, expect, it } from 'vitest';
import { autoLinkByName, reconcile, sumBalancesByPlAccount } from './mapping';
import type { ActualAccount, PlAccountRef } from './types';

const actual = (id: string, name = id): ActualAccount => ({ id, name });
const pl = (id: string, name = id): PlAccountRef => ({
  id,
  name,
  kind: 'account',
  type: 'savings',
});

describe('reconcile', () => {
  it('keeps a link whose Actual and PL accounts both still exist', () => {
    const { valid } = reconcile({ a1: 'p1' }, [actual('a1')], [pl('p1')]);

    expect(valid).toEqual({ a1: 'p1' });
  });

  it('drops a link whose PL account is gone', () => {
    const { valid } = reconcile({ a1: 'p1' }, [actual('a1')], []);

    expect(valid).toEqual({});
  });

  it('drops a link whose Actual account is gone', () => {
    const { valid } = reconcile({ a1: 'p1' }, [], [pl('p1')]);

    expect(valid).toEqual({});
  });

  it('reports an Actual account as unmapped once its link is dropped', () => {
    const { unmappedActual } = reconcile({ a1: 'p1' }, [actual('a1')], []);

    expect(unmappedActual).toEqual([actual('a1')]);
  });

  it('reports a PL account as unmapped once its link is dropped', () => {
    const { unmappedPl } = reconcile({ a1: 'p1' }, [], [pl('p1')]);

    expect(unmappedPl).toEqual([pl('p1')]);
  });

  it('reports an Actual account that was never linked as unmapped', () => {
    const { unmappedActual } = reconcile({}, [actual('a1')], []);

    expect(unmappedActual).toEqual([actual('a1')]);
  });

  it('reports a PL account that was never linked as unmapped', () => {
    const { unmappedPl } = reconcile({}, [], [pl('p1')]);

    expect(unmappedPl).toEqual([pl('p1')]);
  });

  it('does not report linked accounts as unmapped', () => {
    const { unmappedActual, unmappedPl } = reconcile({ a1: 'p1' }, [actual('a1')], [pl('p1')]);

    expect(unmappedActual).toEqual([]);
    expect(unmappedPl).toEqual([]);
  });
});

describe('autoLinkByName', () => {
  it('links accounts with the same name', () => {
    const links = autoLinkByName([actual('a1', 'Cash')], [pl('p1', 'Cash')]);

    expect(links).toEqual({ a1: 'p1' });
  });

  it('ignores case when comparing names', () => {
    const links = autoLinkByName([actual('a1', 'CASH')], [pl('p1', 'cash')]);

    expect(links).toEqual({ a1: 'p1' });
  });

  it('ignores surrounding whitespace when comparing names', () => {
    const links = autoLinkByName([actual('a1', ' Cash ')], [pl('p1', 'Cash')]);

    expect(links).toEqual({ a1: 'p1' });
  });

  it('does not link a name shared by two PL accounts', () => {
    const links = autoLinkByName(
      [actual('a1', 'Savings')],
      [pl('p1', 'Savings'), pl('p2', 'Savings')],
    );

    expect(links).toEqual({});
  });

  it('does not link accounts with different names', () => {
    const links = autoLinkByName([actual('a1', 'Cash')], [pl('p1', 'Stock ISA')]);

    expect(links).toEqual({});
  });
});

describe('sumBalancesByPlAccount', () => {
  it('sums the Actual accounts mapped to the same PL account', () => {
    const balances = new Map([
      ['a1', 100],
      ['a2', 50],
    ]);

    const sums = sumBalancesByPlAccount({ a1: 'p1', a2: 'p1' }, balances);

    expect(sums).toEqual(new Map([['p1', 150]]));
  });

  it('keeps separate totals for separate PL accounts', () => {
    const balances = new Map([
      ['a1', 100],
      ['a2', 25],
    ]);

    const sums = sumBalancesByPlAccount({ a1: 'p1', a2: 'p2' }, balances);

    expect(sums).toEqual(
      new Map([
        ['p1', 100],
        ['p2', 25],
      ]),
    );
  });

  it('nets a credit card balance against the cash account it shares a PL account with', () => {
    const balances = new Map([
      ['cash', 1000],
      ['card', -250],
    ]);

    const sums = sumBalancesByPlAccount({ cash: 'p1', card: 'p1' }, balances);

    expect(sums).toEqual(new Map([['p1', 750]]));
  });

  it('leaves out a mapped Actual account that has no balance', () => {
    const balances = new Map([['a1', 100]]);

    const sums = sumBalancesByPlAccount({ a1: 'p1', a2: 'p1' }, balances);

    expect(sums).toEqual(new Map([['p1', 100]]));
  });

  it('returns nothing when no account is mapped', () => {
    const sums = sumBalancesByPlAccount({}, new Map([['a1', 100]]));

    expect(sums).toEqual(new Map());
  });
});
