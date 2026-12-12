// Writes the TypeScript types of the API, from Aziz's contract in backend/openapi.json.
// Usage: node generate.mjs <output file, relative to the repo root>
//
// openapi-typescript is called through its Node API rather than its command, whose Windows shim
// fails on paths with spaces. It needs TypeScript 5, which is why this is a workspace of its own.
import { writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';

const root = new URL('../../', import.meta.url);
const output = process.argv[2];
if (!output) {
  console.error('Give the output file, for example: node generate.mjs apps/user/src/api/schema.ts');
  process.exit(1);
}

const ast = await openapiTS(new URL('backend/openapi.json', root));
const header = '// Generated from backend/openapi.json by tools/api-types. Do not edit: run `npm run api:types`.\n\n';
await writeFile(new URL(output, root), header + astToString(ast));
console.log(`API types written to ${output}`);
