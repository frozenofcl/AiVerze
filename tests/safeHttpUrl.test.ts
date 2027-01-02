import { expect, it } from 'vitest';
import { safeHttpUrl } from '../src/shared/lib/safeHttpUrl';

it.each(['javascript:void(0)', 'file:///tmp', 'data:text/html,x', '//example.org', null])(
  'rejects non-web links %s', value => expect(safeHttpUrl(value)).toBe(''),
);

it('normalizes web links before rendering', () => {
  expect(safeHttpUrl('https://example.org/a b')).toBe('https://example.org/a%20b');
});
