import {clamp} from './timing';

export interface CountFormat {
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Thousands separator, e.g. ',' or '.'. Empty = none. */
  separator?: string;
}

export function formatNumber(value: number, format: CountFormat = {}): string {
  const {decimals = 0, prefix = '', suffix = '', separator = ''} = format;
  const fixed = Math.abs(value).toFixed(decimals);
  const [integer, fraction] = fixed.split('.');
  const grouped = separator ? integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : integer;
  const sign = value < 0 ? '-' : '';
  const tail = fraction ? `.${fraction}` : '';
  return `${sign}${prefix}${grouped}${tail}${suffix}`;
}

/** Animated counter text for progress t (0→1), e.g. "$10,273". */
export function countUp(from: number, to: number, t: number, format: CountFormat = {}): string {
  const value = from + (to - from) * clamp(t);
  const factor = 10 ** (format.decimals ?? 0);
  return formatNumber(Math.round(value * factor) / factor, format);
}
