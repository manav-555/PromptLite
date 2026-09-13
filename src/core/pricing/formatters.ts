/**
 * Formats numeric currency values into magnitude-appropriate representations,
 * preventing false precision or misleading "$0.00" on micro-cent amounts.
 */
export function formatCurrency(
  value: number,
  options?: {
    showSign?: boolean;
    currencySymbol?: string;
  }
): string {
  if (isNaN(value) || !isFinite(value)) {
    return '$0.00';
  }

  const symbol = options?.currencySymbol ?? '$';
  const isNegative = value < 0;
  const abs = Math.abs(value);
  const signPrefix = isNegative ? '-' : options?.showSign && value > 0 ? '+' : '';

  if (abs === 0) {
    return `${symbol}0.00`;
  }

  let formattedNumber: string;

  if (abs < 0.001) {
    // Micro-cents and sub-millicents: display up to 5 or 6 decimals (e.g. $0.00018, $0.000008)
    formattedNumber = abs.toFixed(abs < 0.0001 ? 6 : 5);
  } else if (abs < 0.01) {
    // Sub-cent amounts: display 4 decimal places (e.g. $0.0089)
    formattedNumber = abs.toFixed(4);
  } else if (abs < 1.0) {
    // Amounts below $1: display 3 or 4 decimals if needed, or standard 3 decimals (e.g. $0.089)
    formattedNumber = abs.toFixed(abs * 100 === Math.round(abs * 100) ? 2 : 4);
    // Trim unnecessary trailing zeros if 2 decimal precision is clean
    if (formattedNumber.endsWith('00')) {
      formattedNumber = abs.toFixed(2);
    }
  } else {
    // Standard amounts >= $1.00: display standard 2 decimal places with comma separation
    formattedNumber = abs.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return `${signPrefix}${symbol}${formattedNumber}`;
}

export function formatTokens(tokens: number): string {
  if (isNaN(tokens) || !isFinite(tokens)) return '0';
  return Math.round(tokens).toLocaleString('en-US');
}

export function formatPercent(percent: number): string {
  if (isNaN(percent) || !isFinite(percent)) return '0.0%';
  const rounded = Math.round(percent * 10) / 10;
  return `${rounded > 0 ? '' : ''}${rounded.toFixed(1)}%`;
}
