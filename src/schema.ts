export class ValidationError extends Error {}

export function invalid(at: string, reason: string): never {
  throw new ValidationError(`${at}: ${reason}`);
}

type Parser<T> = (value: unknown, at: string) => T;
type Shape = Record<string, Parser<unknown>>;
type Fields<S extends Shape> = { [K in keyof S]: ReturnType<S[K]> };

export function text(value: unknown, at: string): string {
  if (typeof value !== 'string' || value.trim() === '') invalid(at, 'expected nonempty text');
  return value;
}

export function matching(pattern: RegExp): Parser<string> {
  return (value, at) => {
    const result = text(value, at);
    if (!pattern.test(result)) invalid(at, 'invalid format');
    return result;
  };
}

export function integer(value: unknown, at: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) invalid(at, 'expected safe integer');
  return value;
}

export function choice<const T extends readonly (string | number | null)[]>(...values: T): Parser<T[number]> {
  return (value, at) => {
    for (const candidate of values) if (value === candidate) return candidate;
    return invalid(at, `expected one of ${values.join(', ')}`);
  };
}

export function array<T>(parse: Parser<T>): Parser<T[]> {
  return (value, at) => {
    if (!Array.isArray(value)) invalid(at, 'expected array');
    return Array.from(value, (entry, i) => parse(entry, `${at}[${i}]`));
  };
}

function record(value: unknown, at: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid(at, 'expected object');
  return value as Record<string, unknown>;
}

export function object<R extends Shape, O extends Shape = Record<never, never>>(
  required: R, optional?: O,
): Parser<Fields<R> & Partial<Fields<O>>> {
  return (value, at) => {
    const input = record(value, at);
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(input)) {
      if (!Object.hasOwn(required, key) && !(optional && Object.hasOwn(optional, key))) {
        invalid(`${at}.${key}`, 'unknown field');
      }
    }
    for (const [key, parse] of Object.entries(required)) {
      if (!Object.hasOwn(input, key)) invalid(`${at}.${key}`, 'missing field');
      result[key] = parse(input[key], `${at}.${key}`);
    }
    for (const [key, parse] of Object.entries(optional ?? {})) {
      if (Object.hasOwn(input, key)) result[key] = parse(input[key], `${at}.${key}`);
    }
    return result as Fields<R> & Partial<Fields<O>>;
  };
}

export function tagged<S extends Shape>(key: string, variants: S): Parser<ReturnType<S[keyof S]>> {
  return (value, at) => {
    const tag = record(value, at)[key];
    if (typeof tag !== 'string' || !Object.hasOwn(variants, tag)) invalid(`${at}.${key}`, 'unknown variant');
    return variants[tag]!(value, at) as ReturnType<S[keyof S]>;
  };
}

export const nullable = <T>(parse: Parser<T>): Parser<T | null> =>
  (value, at) => value === null ? null : parse(value, at);
