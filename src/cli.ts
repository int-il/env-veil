import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import { redactText, type RedactOptions } from './redact.ts';

type Mode = 'auto' | 'env' | 'json';

function usage(): string {
  return [
    'Usage: redact <file|-> [--keys TOKEN,SECRET] [--placeholder TEXT] [--mode env|json]',
    '',
    'Reads a dotenv file or JSON document and prints a redacted copy.',
  ].join('\n');
}

function parseMode(value: unknown): Mode {
  return value === 'env' || value === 'json' ? value : 'auto';
}

function detectMode(text: string, file: string): 'env' | 'json' {
  if (file.endsWith('.json')) {
    return 'json';
  }
  const trimmed = text.trimStart();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return 'json';
  }
  return 'env';
}

export function main(argv: string[]): number {
  let parsed: { values: Record<string, string | boolean | undefined>; positionals: string[] };
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        keys: { type: 'string' },
        placeholder: { type: 'string' },
        mode: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    }) as { values: Record<string, string | boolean | undefined>; positionals: string[] };
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }

  const { values, positionals } = parsed;
  if (values.help) {
    console.log(usage());
    return 0;
  }

  const file = positionals[0];
  if (!file) {
    console.error(usage());
    return 2;
  }

  let text: string;
  try {
    text = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8');
  } catch (error) {
    console.error(`Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }

  const options: RedactOptions = {
    keys: typeof values.keys === 'string'
      ? values.keys.split(',').map((key) => key.trim()).filter(Boolean)
      : [],
    placeholder: typeof values.placeholder === 'string' ? values.placeholder : undefined,
  };

  const requested = parseMode(values.mode);
  const mode = requested === 'auto' ? detectMode(text, file === '-' ? '' : basename(file)) : requested;

  try {
    process.stdout.write(redactText(text, mode, options));
    return 0;
  } catch (error) {
    console.error(`Redaction failed: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main(process.argv.slice(2));
}
