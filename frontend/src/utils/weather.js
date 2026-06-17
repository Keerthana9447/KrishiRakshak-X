/**
 * KrishiRakshak X — Real Weather Client (Browser-side)
 * =====================================================
 * Calls Open-Meteo and Nominatim DIRECTLY from the browser.
 * No backend required. No API key. Completely free.
 * Works everywhere including localhost and production.
 */

// WMO weather code → { label, icon }
function wmoCondition(code) {
  if (code === 0)                       return { label: 'Clear Sky',           icon: 'sun'   }
  if (code <= 2)                        return { label: 'Partly Cloudy',       icon: 'cloud' }
  if (code === 3)                       return { label: 'Overcast',            icon: 'cloud' }
  if (code <= 48)                       return { label: 'Foggy',               icon: 'cloud' }
  if (code <= 55)                       return { label: 'Drizzle',             icon: 'rain'  }
  if (code <= 65)                       return { label: 'Rain',                icon: 'rain'  }
  if (code <= 67)                       return { label: 'Freezing Rain',       icon: 'rain'  }
  if (code <= 77)                       return { label: 'Snow',                icon: 'snow'  }
  if (code <= 82)                       return { label: 'Rain Showers',        icon: 'rain'  }
  if (code <= 86)                       return { label: 'Snow Showers',        icon: 'snow'  }
  if (code === 95)                      return { label: 'Thunderstorm',        icon: 'storm' }
  if (code <= 99)                       return { label: 'Thunderstorm w/Hail', icon: 'storm' }
  return { label: 'Cloudy', icon: 'cloud' }
}

/** Reverse geocode lat/lon → city name using Nominatim (free, no key) */
async function getCityName(lat, lon) {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { 'User-Agent': 'KrishiRakshak-X/1.0' } }
    )
    if (!resp.ok) throw new Error('Nominatim error')
    const d    = await resp.json()
    const addr = d.address || {}
    const city = addr.city || addr.town || addr.village || addr.county || addr.state_district || ''
    const state= addr.state || ''
    if (city && state) return `${city}, ${state}`
    if (city)          return city
    if (state)         return state
    return `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E`
  } catch {
    return `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E`
  }
}

/** Compute farming advice from weather conditions */
function farmingAdvice(temp, humidity, wind, rain) {
  const sprayOk = temp < 35 && wind < 20 && humidity < 85 && rain < 40
  const irrSkip = rain > 50
  const harvOk  = humidity < 70 && rain < 30

  let risk = 'LOW'
  if (humidity > 80 && temp > 25)   risk = 'VERY_HIGH'
  else if (humidity > 70 && temp > 20) risk = 'HIGH'
  else if (humidity > 60)           risk = 'MODERATE'

  const riskMsg = {
    VERY_HIGH: `🔴 CRITICAL: Humidity ${humidity}% + ${temp.toFixed(0)}°C — ideal pathogen conditions. Apply preventive fungicide NOW.`,
    HIGH:      `🟠 HIGH: Humidity ${humidity}% elevated. Monitor crops daily. Consider preventive spray.`,
    MODERATE:  `🟡 MODERATE: Humidity ${humidity}%. Inspect crops every 2–3 days.`,
    LOW:       `🟢 LOW: Conditions unfavorable for pathogens. Normal farming operations.`,
  }

  return {
    spray_window: {
      ok: sprayOk,
      reason: sprayOk
        ? '✅ Good spray window: 6–9 AM, low wind, no rain forecast.'
        : '❌ Avoid spraying — ' + (rain >= 40 ? 'rain expected.' : wind >= 20 ? 'wind too high.' : 'humidity too high.'),
    },
    irrigation: {
      ok: !irrSkip,
      reason: irrSkip
        ? '⏸️ Skip irrigation — rain expected today. Save water.'
        : '💧 Proceed with normal irrigation. No rain forecast.',
    },
    harvest: {
      ok: harvOk,
      reason: harvOk
        ? '✅ Good harvest conditions — low humidity, no rain.'
        : '❌ Delay harvest — high humidity/rain will damage crop.',
    },
    disease_risk:   risk,
    disease_reason: riskMsg[risk],
  }
}

function getSeason(month) {
  if ([12,1,2].includes(month))   return 'Winter'
  if ([3,4,5].includes(month))    return 'Summer'
  if ([6,7,8,9].includes(month))  return 'Monsoon'
  return 'Post-Monsoon'
}

/**
 * Fetch complete real weather for given GPS coordinates.
 * Calls Open-Meteo + Nominatim directly from the browser.
 *
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {Promise<object>} Full weather object
 */
export async function fetchRealWeather(lat, lon) {
  // 1. City name (parallel with weather fetch)
  const cityPromise = getCityName(lat, lon)

  // 2. Open-Meteo — real weather
  const params = new URLSearchParams({
    latitude:   lat,
    longitude:  lon,
    current:    [
      'temperature_2m','relative_humidity_2m','apparent_temperature',
      'weather_code','wind_speed_10m','surface_pressure',
      'precipitation_probability','visibility','dew_point_2m',
    ].join(','),
    hourly:     ['temperature_2m','precipitation_probability','weather_code'].join(','),
    daily:      ['weather_code','temperature_2m_max','temperature_2m_min','precipitation_probability_max'].join(','),
    wind_speed_unit: 'kmh',
    timezone:        'auto',
    forecast_days:   '7',
  })

  const resp = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!resp.ok) throw new Error(`Open-Meteo ${resp.status}: ${resp.statusText}`)
  const d = await resp.json()

  const cur        = d.current
  const temp       = Math.round(cur.temperature_2m * 10) / 10
  const feelsLike  = Math.round(cur.apparent_temperature * 10) / 10
  const humidity   = Math.round(cur.relative_humidity_2m)
  const wind       = Math.round(cur.wind_speed_10m * 10) / 10
  const pressure   = Math.round(cur.surface_pressure || 1013)
  const dewPoint   = Math.round(cur.dew_point_2m * 10) / 10
  const rainChance = Math.round(cur.precipitation_probability || 0)
  const visibility = Math.round((cur.visibility || 10000) / 100) / 10
  const wmo        = Math.round(cur.weather_code || 0)
  const { label: condition } = wmoCondition(wmo)
  const uvIndex    = Math.max(1, Math.min(11, Math.round(Math.max(0, temp - 10) / 3)))

  // Hourly — 6 fixed time slots for today
  const hTimes = d.hourly.time
  const hTemps = d.hourly.temperature_2m
  const hRain  = d.hourly.precipitation_probability
  const hCodes = d.hourly.weather_code
  const today  = (cur.time || '').slice(0, 10)

  const hourly = []
  for (const [label, hr] of [
    ['6 AM',6],['9 AM',9],['12 PM',12],['3 PM',15],['6 PM',18],['9 PM',21]
  ]) {
    const target = `${today}T${String(hr).padStart(2,'0')}:00`
    const idx    = hTimes.indexOf(target)
    if (idx !== -1) {
      const { icon } = wmoCondition(hCodes[idx] || 0)
      hourly.push({
        time: label,
        temp: Math.round(hTemps[idx]),
        rain: Math.round(hRain[idx] || 0),
        icon,
      })
    }
  }

  // 7-day daily
  const DAYS   = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
  const weekly = d.daily.time.slice(0, 7).map((dateStr, i) => {
    const { icon } = wmoCondition(d.daily.weather_code[i] || 0)
    const dt       = new Date(dateStr)
    return {
      day:  i === 0 ? 'Today' : DAYS[dt.getDay() === 0 ? 6 : dt.getDay() - 1],
      high: Math.round(d.daily.temperature_2m_max[i]),
      low:  Math.round(d.daily.temperature_2m_min[i]),
      rain: Math.round(d.daily.precipitation_probability_max[i] || 0),
      icon,
    }
  })

  const city   = await cityPromise
  const season = getSeason(new Date().getMonth() + 1)

  return {
    city,
    lat, lon, season,
    temp, feels_like: feelsLike,
    humidity, wind_speed: wind,
    pressure, dew_point: dewPoint,
    rain_chance: rainChance,
    visibility, condition,
    uv_index: uvIndex,
    hourly, weekly,
    farming_advice: farmingAdvice(temp, humidity, wind, rainChance),
    source: 'open-meteo',
  }
}

/**
 * Request GPS from browser with clear error messages.
 * Returns { lat, lon } or throws Error with user-friendly message.
 */
export function requestGPS() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      err => {
        const msgs = {
          1: 'Location permission denied.\n\nTo fix: click the 🔒 lock icon in your browser address bar → Allow Location → refresh the page.',
          2: 'Location unavailable. Please check your device GPS or network settings.',
          3: 'Location request timed out. Please try again.',
        }
        reject(new Error(msgs[err.code] || 'Could not get your location.'))
      },
      { timeout: 12000, enableHighAccuracy: false, maximumAge: 300000 }
    )
  })
}
