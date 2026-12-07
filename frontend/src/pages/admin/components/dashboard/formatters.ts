import i18n, { getNumberLocale } from '../../../../i18n';

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat(getNumberLocale(), {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(getNumberLocale()).format(value);
}

export function formatGrowthLabel(growthPercent: number | null): string {
  if (growthPercent === null) return i18n.t('adminDashboard:growth.new');
  const sign = growthPercent > 0 ? '+' : '';
  return `${sign}${growthPercent}%`;
}
