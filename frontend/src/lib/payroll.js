/* PayGenie payroll calculation engine */

export const calcPF  = (gross) => Math.round(gross * 0.12);
export const calcESI = (gross) => Math.round(gross * 0.0075);
export const calcTDS = (grossWithBonus) => Math.round(grossWithBonus * 0.10);
export const calcPT  = () => 200;

export function calcBreakdown(form) {
  const grossNum   = Number(form.gross || 0);
  const bonusNum   = Number(form.bonus || 0);
  const daysWorked = Number(form.daysWorked || 31);
  const totalDays  = Number(form.totalDays || 31);

  const gross   = grossNum + bonusNum;
  const basic   = Math.round(grossNum * 0.40);
  const hra     = Math.round(grossNum * 0.30);
  const special = Math.round(grossNum * 0.20);
  const other   = grossNum - basic - hra - special;
  const pf      = calcPF(grossNum);
  const esi     = calcESI(grossNum);
  const tds     = calcTDS(gross);
  const pt      = calcPT();
  const totalDed = pf + esi + tds + pt;
  const ratio   = daysWorked / (totalDays || 31);
  const net     = Math.round(gross * ratio - pf - esi - tds - pt);

  return { gross, basic, hra, special, other, pf, esi, tds, pt, totalDed, net };
}

export function calcHike(currentSalary, hikePercent) {
  const increment   = Math.round(currentSalary * (hikePercent / 100));
  const newSalary   = currentSalary + increment;
  const annualExtra = increment * 12;
  return { currentSalary, hikePercent, increment, newSalary, annualExtra };
}

export const PLAN_LIMITS = {
  starter:    { employees: 5,         bulkUpload: false, aiChat: false, watermark: true,  templates: ['corporate'] },
  pro:        { employees: 50,        bulkUpload: false, aiChat: true,  watermark: false, templates: ['corporate','minimal','glass','enterprise'] },
  business:   { employees: Infinity,  bulkUpload: true,  aiChat: true,  watermark: false, templates: ['corporate','minimal','glass','enterprise'] },
  enterprise: { employees: Infinity,  bulkUpload: true,  aiChat: true,  watermark: false, templates: ['corporate','minimal','glass','enterprise'] },
};

export function canAccess(plan, feature) {
  return PLAN_LIMITS[plan || 'starter']?.[feature] ?? false;
}
