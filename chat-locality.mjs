// City centers come from a bundled dataset. Device coordinates are used only
// during this calculation and are never included in the returned chat metadata.
export function nearestChatLocality({ latitude, longitude }, places) {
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

  if (!nearest) return undefined;
  const [id, name, country, region] = nearest;
  return { id, name, region, country };
}

let cityDataset;

function loadCities() {
  cityDataset ??= fetch(new URL('./data/cities500.json', import.meta.url))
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

export async function resolveChatLocality(isCurrent) {
  if (!isCurrent()) return undefined;
  const { coords } = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 0, timeout: 8000 });
  });
  if (!isCurrent()) return undefined;
  const places = await loadCities();
  return isCurrent() ? nearestChatLocality(coords, places) : undefined;
}
