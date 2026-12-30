// The page is one day in Isfahan. A sky is [top, bottom, ink]: ink is what is written on it.
export const SKY = {
  night: ['#04121B', '#12394A', '#F6F0E4'],
  early: ['#08283A', '#2E7F88', '#F6F0E4'],
  blush: ['#8A3B4C', '#F29A66', '#F6F0E4'],
  dawn: ['#F4A583', '#FFE0B0', '#17130F'],
  morning: ['#A9DBE6', '#F3F3E2', '#17130F'],
  noon: ['#4FB4DE', '#C9ECF2', '#17130F'],
  haze: ['#CBE3DC', '#FFF0C4', '#17130F'],
  gold: ['#FFB52E', '#FFE6A6', '#17130F'],
  dusk: ['#F0532D', '#FFB877', '#17130F'],
  late: ['#5A1F2E', '#E0603A', '#F6F0E4'],
};
export const INK = '#17130F', IVORY = '#F6F0E4', EMBER = '#F0532D';
/** The sky over Isfahan at an hour of the day. */
export const skyAt = h => (h < 4 ? 'night' : h < 6 ? 'early' : h < 8 ? 'dawn' : h < 11 ? 'morning' : h < 15 ? 'noon' : h < 17 ? 'gold' : h < 18.5 ? 'dusk' : h < 20 ? 'late' : 'night');
export const ground = (id, sky) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${SKY[sky][0]}"/><stop offset="1" stop-color="${SKY[sky][1]}"/></linearGradient>`;
