import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { nearestChatLocality, chatMapPoints, resolveChatLocality, matchingEventPosition } from '../chat-locality.mjs';

const { places } = JSON.parse(await readFile(new URL('../cities500.json', import.meta.url)));
const position = { latitude: 42.529, longitude: -83.78, accuracy: 30 };
const city = { id: 4986994, name: 'Brighton', country: 'US', region: 'MI' };

test('nearest city result excludes device coordinates', () => {
  assert.deepEqual(nearestChatLocality(position, places), city);
  for (const invalid of [{}, {latitude:0,longitude:0}, {latitude:99,longitude:1}, {latitude:0,longitude:-30}]) {
    assert.equal(nearestChatLocality(invalid, places), undefined);
  }
});

test('only confirmed city IDs count once per chat at public city centers', () => {
  const rows = [{chat_id:'a',location:'Brighton'}, {chat_id:'b',geoname_id:null},
    {chat_id:'c',geoname_id:-1}, {chat_id:'d',address:'Park'}];
  assert.deepEqual(chatMapPoints(rows, places), []);
  for (const chat_id of ['e','e','f']) rows.push({chat_id,geoname_id:city.id});
  assert.deepEqual(chatMapPoints(rows, places), [{...city,latitude:42.52948,longitude:-83.78022,count:2}]);
});

test('cancelled sessions, denial and poor accuracy cannot produce a city', async () => {
  globalThis.window = { isSecureContext:true };
  const gps = {};
  Object.defineProperty(globalThis, 'navigator', {value:{geolocation:gps}, configurable:true});
  let downloads = 0;
  globalThis.fetch = async () => { downloads++; return {ok:true,json:async()=>({places})}; };
  gps.getCurrentPosition = (_,fail) => fail({code:1});
  assert.equal(await resolveChatLocality(()=>false), undefined);
  assert.equal(await resolveChatLocality(()=>true), undefined);
  gps.getCurrentPosition = ok => ok({coords:{...position,accuracy:50000}});
  assert.equal(await resolveChatLocality(()=>true), undefined);
  assert.equal(downloads,0);
  gps.getCurrentPosition = ok => ok({coords:position});
  assert.deepEqual(await resolveChatLocality(()=>true,()=>assert.fail('GPS has priority')), {...city,source:'device'});
  gps.getCurrentPosition = (_,fail) => fail({code:1});
  assert.deepEqual(await resolveChatLocality(()=>true,()=>position),{...city,source:'event'});
  assert.equal(downloads,1);
});

test('event fallback needs one matching title, actual time overlap and a coordinate pair', () => {
  const event = {title:'Park',start:10,end:30,location:'42.529, -83.78'};
  const match = (list, at=12, title='park') => matchingEventPosition(list,title,at);
  assert.deepEqual(match([event]),{latitude:42.529,longitude:-83.78});
  assert.deepEqual(match([{...event,location:'Park',address:event.location}]),match([event]));
  for (const value of ['','Main Street','0,0','92,10','1,181']) {
    assert.equal(match([{...event,location:value}]),undefined);
  }
  assert.equal(match([event,event]),undefined);
  assert.equal(match([]),undefined);
  assert.equal(match([event],9),undefined);
  assert.equal(match([event],30),undefined);
  assert.equal(match([event],10,'Another place'),undefined);
});
