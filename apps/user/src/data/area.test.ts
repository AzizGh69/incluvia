import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { inArea, sameArea, snapArea } from './area.ts';

describe('visible area of the map', () => {
  it('pushes the edges out to the next hundredth of a degree, so a small move asks for the same area', () => {
    const area = snapArea({ west: 10.1234, south: 36.7891, east: 10.2501, north: 36.8999 });
    assert.deepEqual(area, { west: 10.12, south: 36.78, east: 10.26, north: 36.9 });
    assert.ok(sameArea(area, snapArea({ west: 10.1251, south: 36.7805, east: 10.2555, north: 36.8901 })));
  });

  it('stays within the limits of the contract (longitude 180, latitude 90)', () => {
    assert.deepEqual(snapArea({ west: -200, south: -95, east: 190.5, north: 91 }), { west: -180, south: -90, east: 180, north: 90 });
  });

  it('counts a place on an edge as inside, like the API', () => {
    const area = { west: 10, south: 36, east: 11, north: 37 };
    assert.ok(inArea({ longitude: 10, latitude: 36.5 }, area));
    assert.ok(!inArea({ longitude: 11.01, latitude: 36.5 }, area));
  });
});
