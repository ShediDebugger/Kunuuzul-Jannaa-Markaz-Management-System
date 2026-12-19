/**
 * Single currency formatter for the whole client.
 * Amounts are stored as decimal numbers; ETB is the only currency.
 *
 * @param {number|string|null|undefined} value
 * @param {string} [locale='en'] BCP-47 locale used for digit grouping
 * @returns {string} e.g. "1,250.00 ETB", or an em dash when the value is missing
 */
export const formatCurrency = (value, locale = 'en') => {
  if (value === null || value === undefined || value === '') return '—';
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `${formatted} ETB`;
};

export default formatCurrency;
