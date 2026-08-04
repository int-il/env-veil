export interface RedactOptions {
  keys?: string[];
  placeholder?: string;
}

const DEFAULT_SECRET_KEY =
  /(?:TOKEN|SECRET|PASSWORD|PASS|API[_-]?KEY|PRIVATE[_-]?KEY|AUTH|CREDENTIAL)/i;

const DEFAULT_PLACEHOLDER = '[REDACTED]';

export function isSecretKey(key: string, options: RedactOptions = {}): boolean {
  const extra = options.keys ?? [];
  if (extra.some((candidate) => candidate.toLowerCase() === key.toLowerCase())) {
    return true;
  }
  return DEFAULT_SECRET_KEY.test(key);
}

function placeholderFor(options: RedactOptions): string {
  return options.placeholder ?? DEFAULT_PLACEHOLDER;
}

function redactValue(value: unknown, options: RedactOptions): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, options));
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      out[key] = isSecretKey(key, options)
        ? placeholderFor(options)
        : redactValue(child, options);
    }
    return out;
  }
  return value;
}

export function redactJson(value: unknown, options: RedactOptions = {}): unknown {
  return redactValue(value, options);
}

export function redactEnv(text: string, options: RedactOptions = {}): string {
  return text
    .split('\n')
    .map((line) => redactEnvLine(line, options))
    .join('\n');
}

function redactEnvLine(line: string, options: RedactOptions): string {
  if (!line.includes('=') || line.trimStart().startsWith('#')) {
    return line;
  }
  const match = line.match(/^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_]*)(\s*=\s*)(.*)$/);
  if (!match) {
    return line;
  }
  const [, prefix, key, separator, rawValue] = match;
  if (!isSecretKey(key, options) || rawValue.length === 0) {
    return line;
  }
  return `${prefix}${key}${separator}${placeholderFor(options)}`;
}

export function redactText(text: string, mode: 'env' | 'json', options: RedactOptions = {}): string {
  if (mode === 'json') {
    const parsed: unknown = JSON.parse(text);
    return JSON.stringify(redactJson(parsed, options), null, 2) + '\n';
  }
  return redactEnv(text, options);
}
