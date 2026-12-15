// City centers come from a bundled dataset. Device coordinates are used only
// during this calculation and are never included in the returned chat metadata.
export function nearestChatLocality({ latitude, longitude }, places) {
  if (!validPosition(latitude, longitude)) return undefined;
  const radians = Math.PI / 180;
  const latitudeRadians = latitude * radians;
  let nearest;
  let shortestDistance = Infinity;

  for (const place of places) {
    const [, , , , placeLatitude, placeLongitude] = place;
    const latitudeDelta = (placeLatitude - latitude) * radians;
    const longitudeDelta = (placeLongitude - longitude) * radians;
    // The haversine term orders places by great-circle distance.
    const distance = Math.sin(latitudeDelta / 2) ** 2
      + Math.cos(latitudeRadians) * Math.cos(placeLatitude * radians)
      * Math.sin(longitudeDelta / 2) ** 2;
    if (distance < shortestDistance) {
      nearest = place;
      shortestDistance = distance;
    }
  }

  // Don't assign a distant settlement to an offshore or remote fix.
  if (!nearest || 2 * 6371 * Math.asin(Math.sqrt(shortestDistance)) > 50) return undefined;
  const [id, name, country, region] = nearest;
  return { id, name, region, country };
}

function validPosition(latitude, longitude) {
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
    && (latitude !== 0 || longitude !== 0);
}

// Only coordinate-derived records with a known GeoNames ID can supply a map point.
// These are public city centers, never device coordinates.
export function chatMapPoints(localities, places) {
  const counts = new Map();
  const seen = new Set();
  for (const { chat_id, geoname_id } of localities) {
    if (!chat_id || !Number.isInteger(geoname_id) || seen.has(chat_id)) continue;
    seen.add(chat_id);
    counts.set(geoname_id, (counts.get(geoname_id) || 0) + 1);
  }
  const points = [];
  for (const [id, name, country, region, latitude, longitude] of places) {
    if (counts.has(id) && validPosition(latitude, longitude)) {
      points.push({ id, name, country, region, latitude, longitude, count: counts.get(id) });
    }
  }
  return points;
}

let cityDataset;

export function loadCities() {
  cityDataset ??= fetch(new URL('./cities500.json', import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error('City dataset unavailable');
      return response.json().then(({ places }) => places);
    })
    .catch((error) => {
      cityDataset = undefined;
      throw error;
    });
  return cityDataset;
}

async function deviceLocality(isCurrent) {
  if (!isCurrent() || !window.isSecureContext || !navigator.geolocation) return undefined;
  const { coords } = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 0, timeout: 8000 });
  });
  if (!isCurrent() || !validPosition(coords.latitude, coords.longitude)
      || !Number.isFinite(coords.accuracy) || coords.accuracy < 0 || coords.accuracy > 10000) return undefined;
  const places = await loadCities();
  return isCurrent() ? nearestChatLocality(coords, places) : undefined;
}

// The caller supplies only visible, non-canceled events with a Going RSVP.
// Title autofill may start at midnight, but an event pin requires actual overlap.
export function matchingEventPosition(going, location, at) {
  const title = location?.trim().toLowerCase();
  if (!title || !Number.isFinite(at)) return;
  const matches = going.filter(event => event.start <= at && at < event.end
    && event.title.trim().toLowerCase() === title);
  if (matches.length !== 1) return;
  for (const value of [matches[0].location, matches[0].address]) {
    const pair = /^([+-]?\d{1,3}(?:\.\d+)?)\s*,\s*([+-]?\d{1,3}(?:\.\d+)?)$/.exec(value?.trim());
    if (!pair) continue;
    const latitude = Number(pair[1]), longitude = Number(pair[2]);
    if (validPosition(latitude, longitude)) return { latitude, longitude };
  }
}

export async function resolveChatLocality(isCurrent, fallback = () => undefined) {
  if (!isCurrent()) return;
  const device = await deviceLocality(isCurrent).catch(() => undefined);
  if (!isCurrent()) return;
  if (device) return { ...device, source: 'device' };
  const position = fallback();
  if (!position) return;
  const places = await loadCities();
  if (!isCurrent()) return;
  const city = nearestChatLocality(position, places);
  if (city) return { ...city, source: 'event' };
}
