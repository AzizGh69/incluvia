import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { assistantErrorKey } from '../../assistant/errorKey.ts';
import { ApiError } from '../../api/types.ts';
import { generalErrorKey } from './errorText.ts';

const error = (status: number, code: string) => new ApiError(status, { code, message: 'English, never shown', fields: [] });

describe('error texts, chosen from the code', () => {
  it('gives every form a text for the shared codes of the contract', () => {
    const cases: [ApiError | Error, string][] = [
      [error(0, 'offline'), 'errors.offline'],
      [error(0, 'network_error'), 'errors.network'],
      [error(429, 'too_many_requests'), 'errors.tooMany'],
      [error(404, 'not_found'), 'errors.notFound'],
      [error(501, 'not_built'), 'errors.notBuilt'],
      [error(503, 'service_unavailable'), 'errors.server'],
      [error(500, 'internal_error'), 'errors.server'],
      // A proxy (Render, a CDN) can answer 502 or 504 without the contract's body.
      [error(502, 'http_error'), 'errors.server'],
      [error(400, 'something_new'), 'errors.unknown'],
      [new Error('not from the API'), 'errors.unknown'],
    ];
    for (const [failure, key] of cases) assert.equal(generalErrorKey(failure), key, (failure as ApiError).code);
  });

  it('gives the assistant its own texts', () => {
    assert.equal(assistantErrorKey(error(503, 'ai_unavailable')), 'assistant.errors.unavailable');
    assert.equal(assistantErrorKey(error(501, 'not_built')), 'assistant.errors.unavailable');
    assert.equal(assistantErrorKey(error(413, 'file_too_large')), 'assistant.errors.fileTooLarge');
    assert.equal(assistantErrorKey(error(429, 'too_many_requests')), 'assistant.errors.tooMany');
    assert.equal(assistantErrorKey(error(0, 'network_error')), 'errors.network');
  });
});
