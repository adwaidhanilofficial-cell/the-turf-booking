import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
export function mountVenueMap(venue) {
  const node = document.querySelector('#venue-map');
  if (
    !node ||
    !Number.isFinite(Number(venue.latitude)) ||
    !Number.isFinite(Number(venue.longitude))
  )
    return;
  const point = [Number(venue.latitude), Number(venue.longitude)];
  const map = L.map(node, {
    zoomControl: false,
    scrollWheelZoom: false,
    dragging: false,
    attributionControl: true,
  }).setView(point, 14);
  L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Tiles © Esri', maxZoom: 16 },
  ).addTo(map);
  L.circleMarker(point, {
    radius: 7,
    color: '#fff',
    weight: 2,
    fillColor: '#ef3545',
    fillOpacity: 1,
  }).addTo(map);
}
