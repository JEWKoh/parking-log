import { addDays, toLocalDate } from '@/shared/date';

describe('date helpers', () => {
  it('T-DATE-008: moving a day across the year end works both ways', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2026-12-31', 60)).toBe('2027-03-01');
    expect(addDays('2026-06-15', 0)).toBe('2026-06-15');
  });

  it('T-DATE-001: toLocalDate uses the local calendar day of a Date', () => {
    expect(toLocalDate(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31');
    expect(toLocalDate(new Date(2027, 0, 1, 0, 0, 1))).toBe('2027-01-01');
  });
});
