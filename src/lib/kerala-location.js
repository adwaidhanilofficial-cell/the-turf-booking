export const normalizePlace = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
function distance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    previous = next;
  }
  return previous[b.length];
}
export function suggestPlaces(query, places) {
  const q = normalizePlace(query.split(',')[0]);
  if (q.length < 2) return [];
  return places.map((place) => {
    const name = normalizePlace(place[0]);
    const score = name === q || place[2] === q ? 0 : name.startsWith(q) ? 0.05 : name.includes(q) ? 0.15 : distance(q, name) / Math.max(q.length, name.length);
    return { place, score };
  }).filter(({ score }) => score < 0.4).sort((a, b) => a.score - b.score || a.place[0].length - b.place[0].length).slice(0, 6).map(({ place }) => place);
}
export function placeData(row) {
  return { location_name: row[0], district: row[1], state: 'Kerala', country: 'India', pincode: row[2], latitude: row[3], longitude: row[4] };
}
export const placeLabel = (place) => `${place.location_name}, ${place.district}, Kerala`;
export function pinError(pin, selected) {
  if (!/^[1-9]\d{5}$/.test(pin || '')) return 'Enter a PIN code with exactly 6 digits, without letters or symbols.';
  if (selected?.pincode && pin !== selected.pincode) return "PIN code doesn't match the selected location. Please check it or choose the matching postal area.";
  return '';
}
