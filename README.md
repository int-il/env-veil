# env-veil

Small TypeScript CLI for sharing config dumps without leaking secrets. It reads dotenv files or JSON, replaces values under secret-looking keys, and prints the safe copy to stdout.

## Why this exists
- Debugging often means pasting `.env` or JSON into chat.
- That is risky even when the values look harmless.
- This tool keeps key names visible while hiding values.

## What it does
- Redacts keys matching TOKEN, SECRET, PASSWORD, PASS, API_KEY, PRIVATE_KEY, AUTH, CREDENTIAL by default.
- Accepts extra key names with `--keys TOKEN,SECRET`.
- Preserves comments, blank lines, and export prefixes in dotenv files.
- Walks nested JSON objects and arrays.
- Uses `[REDACTED]` unless `--placeholder` is set.

## Usage
```sh
node --experimental-strip-types src/cli.ts .env --keys TOKEN,SECRET
```

Example input:
```dotenv
API_TOKEN=abc123
DEBUG=true
```
Example output:
```dotenv
API_TOKEN=[REDACTED]
DEBUG=true
```

JSON works the same way:
```sh
node --experimental-strip-types src/cli.ts config.json
```

## Edge cases
- Only key names are checked, not the shape of the value.
- A secret key with an empty value is left empty.
- Invalid JSON exits with status 2.
- Lines without `=` are copied unchanged.

## Development
```sh
npm test
node --experimental-strip-types --check src/redact.ts
```
Tests use the built-in `node:test` runner.

## Limits
This is a small learning project. It is not a full secret scanner and should not replace reviewing a diff before sharing it.
