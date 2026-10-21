import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { suggestPlaces, placeData, pinError } from '../src/lib/kerala-location.js';
const places = JSON.parse(readFileSync('public/data/kerala-places.json', 'utf8'));
test('Kerala search tolerates Koannamkulam and returns its postal area and PIN', () => {
  const result = placeData(suggestPlaces('Koannamkulam', places)[0]);
  assert.equal(result.location_name, 'Kunnamkulam');
  assert.equal(result.district, 'Thrissur');
  assert.equal(result.state, 'Kerala');
  assert.equal(result.pincode, '680503');
});
test('PIN accepts six digits, rejects malformed and mismatched values', () => {
  const place = { pincode: '680503' };
  assert.equal(pinError('680503', place), '');
  for (const value of ['68050', '6805031', '68O503', '680-03', '682001']) assert.ok(pinError(value, place));
});
