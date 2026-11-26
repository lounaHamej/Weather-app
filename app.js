const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const resultDiv = document.getElementById("result");

// Traduzione dei principali codici meteo (WMO) in italiano
function getWeatherInfo(code) {
  if (code === 0) return { text: "Sereno", icon: "☀️" };
  if ([1, 2].includes(code)) return { text: "Parzialmente nuvoloso", icon: "⛅" };
  if (code === 3) return { text: "Nuvoloso", icon: "☁️" };
  if ([45, 48].includes(code)) return { text: "Nebbia", icon: "🌫️" };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { text: "Pioggia", icon: "🌧️" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { text: "Neve", icon: "❄️" };
  if ([95, 96, 99].includes(code)) return { text: "Temporale", icon: "⛈️" };
  return { text: "Variabile", icon: "🌡️" };
}

async function getWeather(cityName) {
  const city = (cityName ?? cityInput.value).trim();

  if (!city) {
    resultDiv.innerHTML = "Inserisci prima il nome di una città.";
    return;
  }

  resultDiv.innerHTML = `Ricerca meteo per ${city}...`;

  try {
    // 1. Coordinate della città
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=it`;
    const geoResponse = await fetch(geoUrl);
    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      resultDiv.innerHTML = "Città non trovata. Prova con un altro nome.";
      return;
    }

    const { name, country, latitude, longitude } = geoData.results[0];

    // 2. Meteo attuale + previsioni orarie
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,wind_speed_10m,weather_code` +
      `&hourly=temperature_2m,weather_code` +
      `&timezone=auto`;

    const weatherResponse = await fetch(weatherUrl);
    const weatherData = await weatherResponse.json();

    const currentTemp = Math.round(weatherData.current.temperature_2m);
    const currentWind = weatherData.current.wind_speed_10m;
    const currentInfo = getWeatherInfo(weatherData.current.weather_code);

    // 3. Prendi le prossime 6 ore a partire dall'ora attuale
    const currentTimeStr = weatherData.current.time.slice(0, 13); // es. "2026-11-23T13"
    const times = weatherData.hourly.time;
    const temps = weatherData.hourly.temperature_2m;
    const codes = weatherData.hourly.weather_code;

    let startIndex = times.findIndex((t) => t.startsWith(currentTimeStr));
    if (startIndex === -1) startIndex = 0;

    const nextHours = [];
    for (let i = startIndex + 1; i <= startIndex + 6 && i < times.length; i++) {
      const hourLabel = times[i].slice(11, 16); // es. "14:00"
      const hourTemp = Math.round(temps[i]);
      const hourInfo = getWeatherInfo(codes[i]);
      nextHours.push(`
        <div class="hour-item">
          <div>${hourLabel}</div>
          <div style="font-size: 18px; margin: 4px 0;">${hourInfo.icon}</div>
          <div><strong>${hourTemp}°</strong></div>
        </div>
      `);
    }

    // 4. Mostra tutto nella card
    resultDiv.innerHTML = `
      <div><strong>${name}</strong> (${country || ""})</div>
      <div class="current-temp">${currentInfo.icon} ${currentTemp}°C</div>
      <div>${currentInfo.text}</div>
      <div style="margin-top: 4px; opacity: 0.9;">Vento: ${currentWind} km/h</div>

      <div class="hourly-title">Prossime ore</div>
      <div class="hourly-list">
        ${nextHours.join("")}
      </div>
    `;
  } catch (error) {
    resultDiv.innerHTML = "Errore durante il caricamento dei dati. Controlla la connessione.";
    console.error(error);
  }
}

searchBtn.addEventListener("click", () => getWeather());

// Permette anche di premere Invio (Enter) dentro l'input
cityInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    getWeather();
  }
});

// Carica Bergamo all'apertura
getWeather("Bergamo");