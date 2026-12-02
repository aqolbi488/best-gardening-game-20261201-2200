// Season calendar: four seasons of seven days each, cycling forever.
// The season drives weather, growth speed and market prices.

export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌸', note: 'Spring: beans & peas race ahead; gentle rain is common.' },
  { id: 'summer', name: 'Summer', icon: '☀️', note: 'Summer: peppers & melons ripen fast — but soil dries quickly.' },
  { id: 'autumn', name: 'Autumn', icon: '🍂', note: 'Autumn: dewberries sweeten; prices for berries peak.' },
  { id: 'winter', name: 'Winter', icon: '❄️', note: 'Winter: only hardy crops grow; frostleaf sells at a premium.' },
];
export const DAYS_PER_SEASON = 7;

export function createCalendar() {
  return { seasonIndex: 0, dayInSeason: 1, totalDays: 1, weather: 'sunny' };
}

export function seasonOf(cal) {
  return SEASONS[cal.seasonIndex];
}

// Deterministic weather from a seeded rng so screenshot scenes are stable.
export function rollWeather(cal, rng) {
  const r = rng();
  const s = seasonOf(cal).id;
  if (s === 'winter') return r < 0.45 ? 'snow' : r < 0.7 ? 'cloudy' : 'sunny';
  if (s === 'spring') return r < 0.35 ? 'rain' : r < 0.6 ? 'cloudy' : 'sunny';
  if (s === 'summer') return r < 0.12 ? 'rain' : r < 0.3 ? 'cloudy' : 'sunny';
  return r < 0.25 ? 'rain' : r < 0.55 ? 'cloudy' : 'sunny'; // autumn
}

export const WEATHER_LABEL = {
  sunny: '☀ Sunny', cloudy: '☁ Cloudy', rain: '🌧 Rain — beds watered', snow: '❄ Snowfall',
};

// Soil drying per night, by weather.
export function dryingFor(weather) {
  if (weather === 'sunny') return 30;
  if (weather === 'cloudy') return 15;
  if (weather === 'snow') return 5;
  return 0; // rain adds moisture instead
}

// Advance one day; returns true when a new season begins.
export function advanceDay(cal, rng) {
  cal.totalDays += 1;
  cal.dayInSeason += 1;
  let newSeason = false;
  if (cal.dayInSeason > DAYS_PER_SEASON) {
    cal.dayInSeason = 1;
    cal.seasonIndex = (cal.seasonIndex + 1) % SEASONS.length;
    newSeason = true;
  }
  cal.weather = rollWeather(cal, rng);
  return newSeason;
}

// Growth gained overnight for one watered crop.
export function growthGain(crop, seasonId) {
  if (seasonId === 'winter' && !crop.hardy) return 0;
  return crop.bestSeason === seasonId ? 1.5 : 1;
}

// Market multiplier: in-season crops fetch 1.5x, out-of-season 0.8x.
export function priceMultiplier(crop, seasonId) {
  if (crop.bestSeason === seasonId) return 1.5;
  if (seasonId === 'winter' && !crop.hardy) return 0.8;
  return 1;
}
