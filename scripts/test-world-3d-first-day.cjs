const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const world = load('lib/isometric-world.ts');
const { newFirstDay, questProgress, questComplete } = load('lib/first-day.ts');
const { activitiesAt } = load('lib/city-activities.ts');
const { clothingQuote } = load('lib/clothing-shop.ts');
const { furnitureQuote } = load('lib/furniture-shop.ts');
const { venueForPlace } = load('lib/venues.ts');

for (const district of world.DISTRICTS) {
  const city = world.buildCity(district.id);
  const home = world.entrance(world.homePlace(district.id));
  const market = world.entrance(world.findPlace('sandaga-market').place);
  const fashion = world.entrance(world.findPlace('fashion').place);
  const furniture = world.entrance(world.findPlace('furniture').place);
  for (const [from, to, label] of [[home, market, 'Sandaga'], [market, fashion, 'Atelier Ndeye'], [fashion, furniture, 'Maison & Teranga'], [furniture, home, 'home']]) {
    const route = world.cityPath(city, from, to);
    assert.ok(route.length, `${district.id}: ${label} is reachable in the 3D map`);
    assert.deepEqual(route.at(-1), to);
  }
  assert.ok(activitiesAt('sandaga-market').length);
  assert.ok(venueForPlace('sandaga-market'));
  assert.ok(venueForPlace('fashion'));
  assert.ok(venueForPlace('furniture'));
  assert.ok(clothingQuote('iso-outfit-0', [], 10000).ok);
  assert.ok(furnitureQuote('iso-lamp', [], 10000).ok);
  const almadies = world.entrance(world.findPlace('beach-ngor').place);
  const ride = world.planRide(city, fashion, 'taxi', almadies);
  assert.ok(ride?.route.length, `${district.id}: taxi reaches Almadies`);
  assert.equal(world.districtAt(ride.dropoff).id, 'almadies');
}

let day = { ...newFirstDay(), introSeen: true };
for (const [event, expected] of [
  [{ type: 'ate', atHome: true }, 'reveil'],
  [{ type: 'went-outside' }, 'sortie'],
  [{ type: 'worked', placeId: 'sandaga-market' }, 'travail'],
  [{ type: 'bought-outfit' }, 'achat'],
  [{ type: 'ride-ended', hood: 'almadies' }, 'explore'],
  [{ type: 'greeted', name: 'Awa' }, null],
  [{ type: 'greeted', name: 'Fatou' }, null],
  [{ type: 'greeted', name: 'Moussa' }, 'rencontre'],
  [{ type: 'placed-furniture', count: 1 }, 'decore'],
]) {
  const progress = questProgress(day, event);
  assert.equal(progress.completed?.id ?? null, expected);
  day = progress.day;
}
assert.ok(questComplete(day), 'the 3D first-day event sequence reaches its summary');
console.log('Six-district Sandaga-to-home routes and first-day progression are connected.');
