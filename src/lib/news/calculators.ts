/**
 * Amounts set by law for each year. Add a year when its budget law is signed.
 * 2027: law on the republican budget of 30 November 2026.
 */
export const YEARS = {
  2026: { mrp: 4_325, minWage: 85_000 },
  2027: { mrp: 4_693, minWage: 110_000 },
} as const;

export type Year = keyof typeof YEARS;

/** The year of this day (YYYY-MM-DD), or the last one known. */
export function yearOf(day: string): Year {
  const known = Object.keys(YEARS).map(Number) as Year[];
  return known.find((y) => y === Number(day.slice(0, 4))) ?? known[known.length - 1];
}

const PENSION = { rate: 0.1, capMinWages: 50 };
const HEALTH = { rate: 0.02, capMinWages: 20 };
/** Monthly deduction and the yearly income above which the higher rate applies, in MRP. */
const DEDUCTION_MRP = 30;
const HIGHER_RATE_FROM_MRP = 8_500;
const INCOME_TAX = 0.1;
const HIGHER_INCOME_TAX = 0.15;

export type Salary = { pension: number; health: number; tax: number; net: number; higherRateLater: boolean };

/**
 * Take-home pay of an employee, a resident without special benefits, for one
 * month. With `deduction` the employee has applied for the 30 MRP deduction.
 */
export function salary(gross: number, year: Year, deduction = true): Salary {
  const { mrp, minWage } = YEARS[year];
  const pension = Math.round(Math.min(gross, PENSION.capMinWages * minWage) * PENSION.rate);
  const health = Math.round(Math.min(gross, HEALTH.capMinWages * minWage) * HEALTH.rate);
  const taxable = Math.max(0, gross - pension - health - (deduction ? DEDUCTION_MRP * mrp : 0));
  const limit = HIGHER_RATE_FROM_MRP * mrp;
  // The first month of the year: the higher rate starts when the income since January passes the limit.
  const tax = Math.round(Math.min(taxable, limit) * INCOME_TAX + Math.max(0, taxable - limit) * HIGHER_INCOME_TAX);
  return { pension, health, tax, net: gross - pension - health - tax, higherRateLater: taxable * 12 > limit };
}

export type Loan = { payment: number; total: number; overpaid: number };

/** Equal monthly payments. `rate` is the nominal yearly rate in percent. */
export function loan(amount: number, rate: number, months: number): Loan {
  const r = rate / 1200;
  const payment = r === 0 ? amount / months : (amount * r) / (1 - (1 + r) ** -months);
  const total = payment * months;
  return { payment: Math.round(payment), total: Math.round(total), overpaid: Math.round(total - amount) };
}

export type Deposit = { total: number; paidIn: number; interest: number };

/** Interest is added every month; top-ups come at the end of each month but the last. */
export function deposit(amount: number, rate: number, months: number, monthly = 0): Deposit {
  let sum = amount;
  for (let m = 1; m <= months; m++) sum = sum * (1 + rate / 1200) + (m < months ? monthly : 0);
  const paidIn = amount + monthly * Math.max(0, months - 1);
  return { total: Math.round(sum), paidIn, interest: Math.round(sum - paidIn) };
}
