/** Mock weather feed — replace with Open-Meteo / NWS when API key is available. */

export type WeatherDay = {
  date: string
  label: string
  highF: number
  lowF: number
  precipPct: number
  windMph: number
  condition: 'clear' | 'partly' | 'cloudy' | 'rain' | 'storm'
  sprayOk: boolean
  sprayNote: string
}

export type WeatherSnapshot = {
  location: string
  updated: string
  current: {
    tempF: number
    humidity: number
    windMph: number
    condition: WeatherDay['condition']
    uv: number
    dewPointF: number
  }
  alerts: { level: 'watch' | 'advisory'; title: string; body: string }[]
  forecast: WeatherDay[]
  fieldNotes: string[]
}

export const DEMO_WEATHER: WeatherSnapshot = {
  location: 'Sunridge Plot · Central Valley, CA',
  updated: '09:35 local',
  current: {
    tempF: 78,
    humidity: 42,
    windMph: 8,
    condition: 'partly',
    uv: 7,
    dewPointF: 52,
  },
  alerts: [
    {
      level: 'watch',
      title: 'Afternoon wind gusts',
      body: 'SW winds 15–22 mph after 2 PM. Hold foliar sprays until tomorrow morning.',
    },
  ],
  forecast: [
    {
      date: '2026-06-21',
      label: 'Today',
      highF: 84,
      lowF: 58,
      precipPct: 5,
      windMph: 18,
      condition: 'partly',
      sprayOk: false,
      sprayNote: 'Wind picks up after 2 PM',
    },
    {
      date: '2026-06-22',
      label: 'Mon',
      highF: 81,
      lowF: 56,
      precipPct: 0,
      windMph: 6,
      condition: 'clear',
      sprayOk: true,
      sprayNote: 'Ideal spray window 6–10 AM',
    },
    {
      date: '2026-06-23',
      label: 'Tue',
      highF: 79,
      lowF: 55,
      precipPct: 15,
      windMph: 9,
      condition: 'cloudy',
      sprayOk: true,
      sprayNote: 'Light overcast — good coverage',
    },
    {
      date: '2026-06-24',
      label: 'Wed',
      highF: 76,
      lowF: 54,
      precipPct: 60,
      windMph: 12,
      condition: 'rain',
      sprayOk: false,
      sprayNote: 'Rain expected — reschedule treatments',
    },
    {
      date: '2026-06-25',
      label: 'Thu',
      highF: 80,
      lowF: 57,
      precipPct: 10,
      windMph: 7,
      condition: 'partly',
      sprayOk: true,
      sprayNote: 'Post-rain recovery day',
    },
  ],
  fieldNotes: [
    'Humidity below 50% — blight risk moderate in Z3 tomato rows.',
    'UV index high today; schedule scouting before noon.',
    'Tomorrow morning is the best spray window for Z2 bindweed spot-treat.',
  ],
}

export function conditionLabel(c: WeatherDay['condition']) {
  switch (c) {
    case 'clear':
      return 'Clear'
    case 'partly':
      return 'Partly cloudy'
    case 'cloudy':
      return 'Overcast'
    case 'rain':
      return 'Rain likely'
    case 'storm':
      return 'Storms'
  }
}
