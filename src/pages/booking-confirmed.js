// Original map, QR pass, cards, animations, and dialogs from 05-booking-confirmed.html.
import { getReceipt, saveReceipt } from '../lib/store.js';
import { managerPhone, VENUE } from '../lib/config.js';
import { timeSummary } from '../lib/booking.js';
import { navigate } from '../lib/navigation.js';

export function initConfirmation() {
  const receipt = getReceipt();
  const clock = (h) =>
    String(Math.floor(h)).padStart(2, '0') +
    ':' +
    String(Math.round((h % 1) * 60)).padStart(2, '0');
  window.TURF_BOOKING_DATA = {
    id: receipt.reference,
    type: 'One-time booking',
    date: receipt.date,
    startTime: clock(receipt.hours[0]),
    endTime: clock(receipt.hours.at(-1) + (receipt.slotDuration || 60) / 60),
    slots: receipt.hours.length,
    selectedHours: receipt.hours,
    slotDuration: receipt.slotDuration || 60,
    durationMinutes: receipt.durationMinutes || receipt.hours.length * 60,
    verificationId: receipt.id,
    totalAmount: receipt.amount,
    paymentLabel:
      'Pay at venue · ' +
      ({ paid: 'Paid', refunded: 'Refunded', not_paid: 'Not Paid' }[receipt.paymentStatus] ||
        'Not Paid'),
    managerPhone,
    verificationUrl: null,
    demo: receipt.demo,
    customer: {
      ...receipt.customer,
      address: receipt.customer.location || receipt.customer.address || '',
      coordinates: receipt.customer.coordinates || null,
    },
  };

  (() => {
    'use strict';
    const root = document.getElementById('turf-confirmation');
    if (!root) return;
    // The supplied map header otherwise follows arbitrary browser history,
    // which may include an admin page opened before the customer booking.
    root.addEventListener('turf:back', (event) => {
      event.preventDefault();
      navigate('home', true);
    });

    // This constant is deliberately outside booking/customer data. All destination
    // labels, marker positions, route requests and navigation URLs use it directly.
    const DESTINATION = Object.freeze({
      name: VENUE.live ? VENUE.name : 'Panchayath Ground',
      address: VENUE.address || 'Panchayath Ground, Kannambra, Kannambra-I, Keralam 678686',
      locality: VENUE.address || 'Kannambra, Keralam 678686',
      coordinates: Object.freeze(VENUE.coordinates || { lat: 10.6167335, lng: 76.4614601 }),
    });
    // Public demo services are suitable for this small preview. A deployed booking
    // system can supply its own providers without changing the UI or destination.
    const config = {
      // Enable only after the booking owner approves this address-processing
      // provider, or supply the application's own geocode callback instead.
      allowPublicGeocoding: import.meta.env.VITE_PUBLIC_MAP_LOOKUP === 'true',
      geocodeUrl: 'https://photon.komoot.io/api/',
      routeUrl: 'https://router.project-osrm.org/route/v1/driving/',
      tilesUrl:
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      ...window.TURF_MAP_CONFIG,
    };
    const initial = window.TURF_BOOKING_DATA;
    let booking = structuredClone(initial);
    let customerLocation = null,
      originMarker = null,
      roadLayer = null,
      routeUnderlay = null,
      pendingRoad = null;
    let revision = 0,
      routeAbort = null,
      lookupAbort = null,
      qrData = '',
      lastTrigger = null;
    const cache = new Map();
    const routeCache = new Map();
    const overlay = root.querySelector('.tc-overlay');
    const title = root.querySelector('#tc-dialog-title');
    const body = root.querySelector('.tc-dialog-body');
    const mapNote = root.querySelector('.tc-map-note');
    const escapeText = (text) =>
      String(text).replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
    const validPoint = (p) =>
      p &&
      Number.isFinite(Number(p.lat)) &&
      Number.isFinite(Number(p.lng)) &&
      Math.abs(Number(p.lat)) <= 90 &&
      Math.abs(Number(p.lng)) <= 180;
    const clone = (value) => JSON.parse(JSON.stringify(value));
    const normalized = (text) =>
      String(text || '')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
    const target = [DESTINATION.coordinates.lat, DESTINATION.coordinates.lng];

    const map = L.map(root.querySelector('#tc-live-map'), {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: true,
      zoomSnap: 0.1,
      zoomDelta: 0.5,
      fadeAnimation: false,
      zoomAnimation: false,
      keyboard: true,
      minZoom: 0,
      bounceAtZoomLimits: false,
      maxBoundsViscosity: 1,
      maxZoom: 18,
    }).setView(target, 14);
    const tiles = L.tileLayer(config.tilesUrl, {
      maxZoom: 18,
      maxNativeZoom: 16,
      crossOrigin: true,
      keepBuffer: 1,
    }).addTo(map);
    if (!window.TURF_MAP_CONFIG?.tilesUrl) {
      map.createPane('geographicLabels');
      map.getPane('geographicLabels').style.zIndex = 350;
      map.getPane('geographicLabels').style.pointerEvents = 'none';
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 16,
          maxZoom: 18,
          crossOrigin: true,
          pane: 'geographicLabels',
          keepBuffer: 1,
        },
      ).addTo(map);
    }
    const mapShell = root.querySelector('.tc-map');
    const journey = createJourneyEffects(mapShell, map, {
      header: root.querySelector('.tc-map-title'),
      fit: () => fitMap(),
      reveal: () => revealRoad(),
    });
    const confirmation = root.querySelector('.tc-confirm');
    function sizeMap() {
      const scale = root.querySelector('.tc-phone').clientWidth / 390;
      mapShell.style.height =
        confirmation.offsetTop + confirmation.offsetHeight + 18 * scale + 'px';
      root.querySelector('#tc-live-map').style.height = 330 * scale + 'px';
      map.invalidateSize({ pan: false });
      fitMap();
    }
    let tileErrors = 0;
    tiles.on('tileload', () => {
      root.dataset.tiles = 'loaded';
    });
    tiles.on('tileerror', () => {
      if (++tileErrors > 3 && root.dataset.tiles !== 'loaded')
        note('Map unavailable. Directions still opens in Google Maps.');
    });
    const iconSVG = (name) =>
      lucide.createElement(lucide.icons[name], { width: 20, height: 20, 'stroke-width': 2 })
        .outerHTML;
    function markerIcon(kind) {
      const destination = kind === 'destination';
      return L.divIcon({
        className:
          'tc-map-marker ' + (destination ? 'tc-marker-destination' : 'tc-marker-customer'),
        iconSize: [42, 48],
        iconAnchor: [21, 48],
        html: destination
          ? '<span class="tc-real-pin"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M8 3v4h8V3M8 21v-4h8v4"/><circle cx="12" cy="12" r="3"/></svg></span><span class="tc-real-label">Panchayath Ground</span>'
          : '<span class="tc-real-home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11 12 2 22 11H19V22H14V15H10V22H5V11Z"/></svg></span><span class="tc-real-label">Your place</span>',
      });
    }
    const destinationMarker = L.marker(target, {
      icon: markerIcon('destination'),
      draggable: false,
      keyboard: true,
      title: DESTINATION.address,
      zIndexOffset: 1000,
    }).addTo(map);
    function note(message = '') {
      mapNote.textContent = message;
      mapNote.hidden = !message;
    }
    function fitMap() {
      map.setMaxBounds(null);
      // Remove the previous route's limits before computing this route's view.
      map.setMinZoom(0);
      const width = root.querySelector('.tc-phone').clientWidth,
        scale = width / 390;
      const points = customerLocation
        ? [[customerLocation.lat, customerLocation.lng], target]
        : [target];
      if (pendingRoad) points.push(...pendingRoad);
      const routeBounds = L.latLngBounds(points);
      if (!customerLocation) {
        map.setView(target, 14);
      } else
        map.fitBounds(routeBounds, {
          paddingTopLeft: [90 * scale, 88 * scale],
          paddingBottomRight: [90 * scale, 64 * scale],
          maxZoom: 15,
          animate: false,
        });
      // The complete fitted route is the baseline, including for distant origins.
      // Padding the viewport also leaves room for labels on narrow/straight roads.
      const initialZoom = map.getZoom();
      // 0.2 zoom levels expands the visible distance by 2^0.2 (about 15%).
      map.setMinZoom(Math.max(0, initialZoom - 0.2));
      map.setMaxBounds(map.getBounds().pad(0.2));
      root.dataset.mapMinZoom = String(map.getMinZoom());
      root.dataset.mapInitialZoom = String(initialZoom);
      requestAnimationFrame(() => {
        const px = map.latLngToContainerPoint(target).x;
        destinationMarker.getElement()?.classList.toggle('tc-label-left', px > width * 0.52);
      });
    }
    const layoutObserver = new ResizeObserver(sizeMap);
    layoutObserver.observe(root.querySelector('.tc-phone'));
    layoutObserver.observe(confirmation);
    map.on('moveend', () => {
      const width = root.querySelector('.tc-phone').clientWidth;
      destinationMarker
        .getElement()
        ?.classList.toggle('tc-label-left', map.latLngToContainerPoint(target).x > width * 0.52);
    });

    async function fetchJSON(url, signal, timeout = 15000) {
      const timeoutController = new AbortController();
      const stop = () => timeoutController.abort();
      signal?.addEventListener('abort', stop, { once: true });
      const timer = setTimeout(stop, timeout);
      try {
        const response = await fetch(url, {
          signal: timeoutController.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error('Location service unavailable');
        return await response.json();
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', stop);
      }
    }
    async function geocode(address, signal) {
      const key = normalized(address);
      if (!key) throw new Error('Enter a starting address.');
      if (cache.has(key)) return clone(cache.get(key));
      if (typeof config.geocode === 'function') {
        const result = await config.geocode(address, { signal });
        if (!validPoint(result)) throw new Error('The address could not be located.');
        cache.set(key, result);
        return result;
      }
      if (!config.allowPublicGeocoding)
        throw new Error(
          'Address lookup is not connected yet. Your existing starting point has been kept.',
        );
      // Query the submitted address first. If only a town can be found, explicitly
      // describe the returned point as approximate instead of choosing a random POI.
      // Requests happen on submit, never on every keystroke.
      const queries = [{ q: address.replace(/\bKeralam\b/gi, 'Kerala') }];
      const parts = address
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      if (parts.length > 1) queries.push({ q: parts[0], layer: 'city' });
      for (const query of queries) {
        const url = new URL(config.geocodeUrl, location.href);
        Object.entries({
          ...query,
          limit: '6',
          lang: 'en',
          countrycode: 'IN',
          lat: String(target[0]),
          lon: String(target[1]),
        }).forEach(([k, v]) => url.searchParams.set(k, v));
        let data;
        try {
          data = await fetchJSON(url, signal, 8000);
        } catch (error) {
          if (signal?.aborted) throw error;
          continue;
        }
        const features = (data.features || []).filter(
          (f) => f.geometry?.type === 'Point' && f.geometry.coordinates?.length >= 2,
        );
        const postcode = address.match(/\b\d{6}\b/)?.[0];
        const withPostcode = postcode
          ? features.filter((f) => f.properties?.postcode === postcode)
          : [];
        const places = features.filter((f) => f.properties?.osm_key === 'place');
        const candidate = (withPostcode.length ? withPostcode : places)[0];
        if (candidate) {
          const [lng, lat] = candidate.geometry.coordinates;
          const result = {
            lat: Number(lat),
            lng: Number(lng),
            label: candidate.properties?.name || address,
            approximate: candidate.properties?.osm_key === 'place',
            source: 'Photon / OpenStreetMap',
          };
          if (!validPoint(result)) continue;
          cache.set(key, result);
          return clone(result);
        }
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      }
      throw new Error('We couldn’t locate that address. Try adding the town and PIN code.');
    }
    function clearRoad() {
      if (roadLayer) map.removeLayer(roadLayer);
      if (routeUnderlay) map.removeLayer(routeUnderlay);
      roadLayer = routeUnderlay = null;
    }
    function revealRoad() {
      // Never invent a direct connection while routing is loading or unavailable.
      if (!customerLocation || !pendingRoad || roadLayer) return;
      clearRoad();
      const points = pendingRoad;
      routeUnderlay = L.polyline(points, {
        color: '#fff',
        weight: 6,
        opacity: 0.6,
        lineCap: 'round',
        interactive: false,
        className: 'journey-route-base',
      }).addTo(map);
      roadLayer = L.polyline(points, {
        color: '#22252B',
        weight: 3.5,
        dashArray: '8 8',
        dashOffset: '0',
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        className: 'journey-final-route',
      }).addTo(map);
      root.dataset.route = 'road';
      root.querySelector('.tc-route-legend').hidden = true;
      fitMap();
      note();
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
        for (const layer of [routeUnderlay, roadLayer])
          layer.getElement()?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    }
    async function updateRoute(point, currentRevision) {
      routeAbort?.abort();
      routeAbort = new AbortController();
      const signal = routeAbort.signal;
      clearRoad();
      pendingRoad = null;
      root.dataset.route = 'analyzing';
      // Do not use the presentation helper's straight-line preview.
      root.querySelector('.tc-route-legend').hidden = true;
      fitMap();
      note('Loading road route…');
      const key = `${point.lng},${point.lat};${target[1]},${target[0]}`;
      try {
        let geometry = routeCache.get(key);
        if (!geometry) {
          let data;
          // Routing already-known coordinates is independent of address lookup.
          if (typeof config.route === 'function')
            data = await config.route(point, clone(DESTINATION.coordinates), { signal });
          else
            data = await fetchJSON(
              config.routeUrl + key + '?overview=full&geometries=geojson&steps=false',
              signal,
              20000,
            );
          geometry = data?.routes?.[0]?.geometry?.coordinates || data?.coordinates;
          if (
            !Array.isArray(geometry) ||
            geometry.length < 2 ||
            geometry.some(
              (p) =>
                !Array.isArray(p) ||
                !Number.isFinite(p[0]) ||
                !Number.isFinite(p[1]) ||
                Math.abs(p[0]) > 180 ||
                Math.abs(p[1]) > 90,
            )
          )
            throw new Error('No road route');
          routeCache.set(key, geometry);
        }
        if (currentRevision !== revision || signal.aborted) return;
        pendingRoad = geometry.map(([lng, lat]) => [lat, lng]);
        revealRoad();
      } catch (error) {
        if (currentRevision !== revision || signal.aborted) return;
        root.dataset.route = 'unavailable';
        fitMap();
        note('Road route unavailable. Use Get Directions to open navigation.');
      }
    }
    function setMarker(point) {
      customerLocation = {
        lat: Number(point.lat),
        lng: Number(point.lng),
        approximate: !!point.approximate,
      };
      booking.customer.coordinates = clone(customerLocation);
      if (originMarker) originMarker.setLatLng([point.lat, point.lng]);
      else
        originMarker = L.marker([point.lat, point.lng], {
          icon: markerIcon('customer'),
          title: 'Your place',
          draggable: false,
        }).addTo(map);
      const locationLabel =
        (point.approximate ? 'Approximate starting area: ' : '') + booking.customer.address;
      originMarker.unbindTooltip();
      originMarker.getElement()?.setAttribute('aria-label', 'Your place. ' + locationLabel);
      root.dataset.geocode = 'resolved';
      note();
      fitMap();
      updateRoute(customerLocation, revision);
    }
    const time = (value) => {
      const [h, m] = value.split(':').map(Number);
      return {
        text: `${h % 12 || 12}:${String(m).padStart(2, '0')}`,
        period: h >= 12 ? 'PM' : 'AM',
      };
    };
    function values() {
      const start = time(booking.startTime),
        end = time(booking.endTime);
      const minute = (t) => t.split(':').reduce((a, v, i) => a + Number(v) * (i ? 1 : 60), 0);
      const hours =
        booking.durationMinutes / 60 ||
        booking.selectedHours?.length ||
        ((minute(booking.endTime) - minute(booking.startTime) + 1440) % 1440) / 60;
      return {
        venueTitle: VENUE.live ? VENUE.name : 'The Turf, Kunnamkulam',
        venueName: VENUE.name,
        destinationName: DESTINATION.name,
        destinationLocality: DESTINATION.locality,
        type: booking.type,
        customerName: booking.customer.name,
        customerAddress: booking.customer.address || 'Not provided',
        startingLabel: booking.customer.address || 'Not provided',
        bookingId: booking.id,
        phoneDisplay: booking.customer.phone.replace(/^(\d{5})(\d{5})$/, '$1 $2'),
        email: booking.customer.email,
        players: booking.customer.players,
        dateDisplay: new Intl.DateTimeFormat('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
          .format(new Date(booking.date + 'T12:00:00'))
          .replace('Sept', 'Sep'),
        timeDisplay:
          booking.selectedHours &&
          !booking.selectedHours.every(
            (h, i, a) => i === 0 || h === a[i - 1] + booking.slotDuration / 60,
          )
            ? timeSummary({ hours: booking.selectedHours, slotDuration: booking.slotDuration })
            : `${start.text}${start.period === end.period ? '' : ' ' + start.period}–${end.text} ${end.period}`,
        durationDisplay: `${hours} ${hours === 1 ? 'hour' : 'hours'}`,
        slotSummary: `${booking.slots} selected ${booking.slots === 1 ? 'slot' : 'slots'}`,
        amountDisplay: new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(booking.totalAmount),
        paymentLabel: booking.paymentLabel,
      };
    }
    function navigationURL() {
      const url = new URL('https://www.google.com/maps/dir/');
      Object.entries({
        api: '1',
        ...(booking.customer.address ? { origin: booking.customer.address } : {}),
        destination: `${target[0]},${target[1]}`,
        travelmode: 'driving',
        dir_action: 'navigate',
      }).forEach(([k, v]) => url.searchParams.set(k, v));
      return url.toString();
    }
    function render() {
      const data = values();
      root
        .querySelectorAll('[data-booking]')
        .forEach((el) => (el.textContent = data[el.dataset.booking] ?? ''));
      const code = qrcode(0, 'M');
      code.addData(
        booking.verificationUrl ||
          JSON.stringify({ demo: !!booking.demo, bookingId: booking.verificationId || booking.id }),
      );
      code.make();
      qrData = code.createDataURL(5, 5);
      root.querySelector('[data-qr]').src = qrData;
      root.querySelector('.tc-directions').href = navigationURL();
      root.dataset.ready = 'true';
    }
    // Integration contract: pass the actual lead form result to setBooking().
    // Customer.address is the single source for both cards, geocoding and navigation.
    async function setBooking(next = {}) {
      const mine = ++revision;
      lookupAbort?.abort();
      routeAbort?.abort();
      pendingRoad = null;
      clearRoad();
      lookupAbort = new AbortController();
      mapShell.dataset.analyzing = 'false';
      const merged = clone(booking);
      for (const key of [
        'id',
        'type',
        'date',
        'startTime',
        'endTime',
        'slots',
        'totalAmount',
        'paymentLabel',
        'managerPhone',
        'verificationUrl',
      ])
        if (next[key] !== undefined) merged[key] = next[key];
      if (next.customer) merged.customer = { ...merged.customer, ...next.customer };
      const incoming = next.customer?.address ?? next.origin?.address;
      if (incoming !== undefined) merged.customer.address = String(incoming).trim();
      if (!merged.customer.address) {
        booking = merged;
        render();
        fitMap();
        root.dataset.geocode = 'unset';
        note('Use Edit starting point to add your address.');
        return true;
      }
      const changed = normalized(merged.customer.address) !== normalized(booking.customer.address);
      const supplied = next.customer?.coordinates ?? next.origin?.coordinates;
      let point = validPoint(supplied) ? supplied : !changed ? customerLocation : null;
      if (!point) {
        root.dataset.geocode = 'loading';
        try {
          point = await geocode(merged.customer.address, lookupAbort.signal);
        } catch (error) {
          if (mine !== revision) return false;
          booking = merged;
          customerLocation = null;
          clearRoad();
          if (originMarker) {
            map.removeLayer(originMarker);
            originMarker = null;
          }
          render();
          fitMap();
          root.dataset.geocode = 'unavailable';
          note('Starting point saved. Get Directions can use this address.');
          root.dispatchEvent(
            new CustomEvent('booking:changed', { detail: { booking: clone(booking) } }),
          );
          return true;
        }
      }
      if (mine !== revision) return false;
      booking = merged;
      render();
      setMarker(point);
      root.dispatchEvent(
        new CustomEvent('booking:changed', {
          detail: { booking: clone(booking), destination: clone(DESTINATION) },
        }),
      );
      return true;
    }
    root.setBooking = setBooking;
    root.addEventListener('booking:update', (event) =>
      setBooking(event.detail || {}).catch((error) => note(error.message)),
    );
    window.TurfBooking = Object.freeze({
      setBooking,
      getData: () => ({
        booking: clone(booking),
        destination: clone(DESTINATION),
        customerLocation: clone(customerLocation),
        route: root.dataset.route,
      }),
      getDirectionsURL: navigationURL,
      getMapState: () => ({
        zoom: map.getZoom(),
        minZoom: map.getMinZoom(),
        maxZoom: map.getMaxZoom(),
        center: map.getCenter(),
        bounds: map.options.maxBounds,
        routeVisible: map.getBounds().contains(target) && (!customerLocation || map.getBounds().contains([customerLocation.lat,customerLocation.lng])),
      }),
    });

    function closeDialog() {
      overlay.hidden = true;
      body.replaceChildren();
      lastTrigger?.focus();
    }
    function openDialog(label) {
      lastTrigger = document.activeElement;
      title.textContent = label;
      body.replaceChildren();
      overlay.hidden = false;
      requestAnimationFrame(() => root.querySelector('.tc-close').focus());
    }
    function paragraph(text) {
      const p = document.createElement('p');
      p.textContent = text;
      body.append(p);
      return p;
    }
    function action(label, handler) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tc-dialog-action';
      b.textContent = label;
      b.addEventListener('click', handler);
      body.append(b);
      return b;
    }
    function editOrigin() {
      openDialog('Edit starting point');
      const label = document.createElement('label');
      label.htmlFor = 'tc-start-address';
      label.textContent = 'Your starting address';
      const input = document.createElement('textarea');
      input.id = 'tc-start-address';
      input.value = booking.customer.address;
      input.rows = 3;
      input.autocomplete = 'street-address';
      const error = document.createElement('p');
      error.className = 'tc-form-message';
      error.setAttribute('role', 'status');
      body.append(label, input, error);
      const button = action('Update starting point', async () => {
        const address = input.value.trim();
        if (!address) {
          error.textContent = 'Enter your starting address.';
          input.focus();
          return;
        }
        button.disabled = true;
        button.textContent = 'Finding your location…';
        error.textContent = '';
        try {
          const ok = await setBooking({ customer: { address } });
          if (ok) closeDialog();
        } catch (e) {
          if (!overlay.hidden) {
            error.textContent =
              e.name === 'AbortError' ? 'The lookup timed out. Please try again.' : e.message;
            button.disabled = false;
            button.textContent = 'Update starting point';
          }
        }
      });
      paragraph('Destination: Panchayath Ground, Kannambra.').classList.add('tc-fixed-note');
      if (customerLocation?.approximate)
        paragraph('The map currently shows your town’s approximate center.').classList.add(
          'tc-fixed-note',
        );
    }
    async function downloadPass() {
      const canvas = document.createElement('canvas');
      canvas.width = 780;
      canvas.height = 1120;
      const c = canvas.getContext('2d'),
        v = values();
      c.fillStyle = '#f6f7f9';
      c.fillRect(0, 0, 780, 1120);
      c.fillStyle = '#fff';
      c.beginPath();
      c.roundRect(30, 30, 720, 1060, 30);
      c.fill();
      c.fillStyle = '#00965e';
      c.font = 'bold 38px TurfRoboto,Arial';
      c.fillText('Booking confirmed!', 70, 108);
      c.fillStyle = '#101820';
      c.font = 'bold 31px TurfRoboto,Arial';
      c.fillText(DESTINATION.name, 70, 162);
      c.font = '23px TurfRoboto,Arial';
      c.fillText(DESTINATION.locality, 70, 200);
      const qr = new Image();
      qr.src = qrData;
      await qr.decode();
      c.imageSmoothingEnabled = false;
      c.drawImage(qr, 210, 240, 360, 360);
      c.textAlign = 'center';
      c.font = 'bold 26px TurfRoboto,Arial';
      c.fillText(booking.id, 390, 649);
      c.textAlign = 'left';
      c.font = '25px TurfRoboto,Arial';
      c.fillText(`${v.dateDisplay} · ${v.timeDisplay}`, 70, 708);
      c.fillText(`${v.durationDisplay} · ${v.amountDisplay}`, 70, 752);
      c.fillText(booking.customer.name, 70, 796);
      c.fillStyle = '#727b8d';
      c.font = '22px TurfRoboto,Arial';
      c.fillText('Starting from', 70, 846);
      let line = '',
        y = 880;
      for (const word of booking.customer.address.split(/\s+/)) {
        if (c.measureText(line + word + ' ').width > 620) {
          c.fillText(line, 70, y);
          y += 29;
          line = '';
        }
        line += word + ' ';
      }
      c.fillText(line, 70, y);
      c.font = '20px TurfRoboto,Arial';
      c.fillText(
        booking.verificationUrl
          ? 'Show this pass at the turf.'
          : 'Design preview · QR is not a live entry pass.',
        70,
        1040,
      );
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = booking.id + '-booking-pass.png';
      a.click();
    }
    root.addEventListener('click', (event) => {
      const control = event.target.closest('[data-action]');
      if (!control) return;
      if (control.dataset.action === 'edit') editOrigin();
      if (control.dataset.action === 'close') closeDialog();
      if (control.dataset.action === 'call') {
        openDialog('Call Turf Manager');
        if (booking.managerPhone) {
          paragraph(booking.managerPhone);
          const a = document.createElement('a');
          a.className = 'tc-dialog-action';
          a.textContent = 'Call manager';
          a.href = 'tel:' + booking.managerPhone.replace(/[^+\d]/g, '');
          body.append(a);
        } else paragraph('The turf manager’s phone number has not been supplied.');
      }
      if (control.dataset.action === 'pass') {
        openDialog('Your booking pass');
        const img = document.createElement('img');
        img.className = 'tc-pass-large';
        img.src = qrData;
        img.alt = 'Booking QR code';
        body.append(img);
        paragraph(booking.id).className = 'tc-pass-caption';
        paragraph('Booking ID: ' + booking.verificationId).className = 'tc-pass-caption';
        action('Copy booking ID', () => navigator.clipboard.writeText(booking.verificationId));
        paragraph(DESTINATION.name).className = 'tc-pass-caption';
        if (booking.demo)
          paragraph('This demo QR is not a live entry pass.').className = 'tc-pass-caption';
        action('Download pass image', downloadPass);
      }
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeDialog();
    });
    document.addEventListener('keydown', (e) => {
      if (overlay.hidden) return;
      if (e.key === 'Escape') {
        closeDialog();
        return;
      }
      if (e.key === 'Tab') {
        const items = [...overlay.querySelectorAll('button:not(:disabled),input,textarea,a[href]')],
          first = items[0],
          last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
    render();
    lucide.createIcons();
    fitMap();
    note('Finding your starting point…');
    setBooking({ customer: booking.customer }).catch((error) => {
      root.dataset.geocode = 'error';
      note('Starting point unavailable. Use Edit starting point to try again.');
    });
  })();

  const root = document.querySelector('#turf-confirmation');
  root.querySelector('[data-confirmation-title]').textContent = receipt.demo
    ? 'Demo booking confirmed!'
    : receipt.status === 'cancelled'
      ? 'Booking cancelled'
      : receipt.status === 'completed'
        ? 'Booking completed'
        : 'Booking confirmed!';
  root.querySelector('.tc-pass p').textContent = receipt.demo ? 'Demo pass' : 'Booking reference';
  root.addEventListener('booking:changed', (event) => {
    const current = getReceipt();
    saveReceipt({
      ...current,
      customer: {
        ...current.customer,
        location: event.detail.booking.customer.address,
        address: event.detail.booking.customer.address,
        coordinates: event.detail.booking.customer.coordinates,
      },
    });
  });
}
