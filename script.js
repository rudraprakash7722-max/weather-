/* ===== ORIGINAL VARIABLE DECLARATIONS (unchanged) ===== */
let city = document.getElementById("city");
let searchBtn = document.getElementById("searchBtn");

let error = document.getElementById("error");

let cityName = document.getElementById("cityName");
let temperature = document.getElementById("temperature");
let description = document.getElementById("description");
let humidity = document.getElementById("humidity");
let windSpeed = document.getElementById("windSpeed");
let weatherIcon = document.getElementById("weatherIcon");

let history = document.getElementById("history");

// NEW FEATURE: References to new UI elements
let feelsLike     = document.getElementById("feelsLike");
let tempMin       = document.getElementById("tempMin");
let tempMax       = document.getElementById("tempMax");
let visibility    = document.getElementById("visibility");
let sunrise       = document.getElementById("sunrise");
let sunset        = document.getElementById("sunset");
let conditionBadge = document.getElementById("conditionBadge");
let forecastSection = document.getElementById("forecastSection");
let forecastCards = document.getElementById("forecastCards");
let historySection = document.getElementById("historySection");
let bgOverlay     = document.getElementById("bgOverlay");
let clearHistoryBtn = document.getElementById("clearHistoryBtn");
let geoBtn        = document.getElementById("geoBtn");
let unitBtn       = document.getElementById("unitBtn");
let unitBtnF      = document.getElementById("unitBtnF");

// NEW FEATURE: Track current unit and last searched city for unit toggling
let currentUnit   = "metric";
let lastCity      = "";

/* ===== ORIGINAL SEARCH EVENT LISTENER (unchanged) ===== */
searchBtn.addEventListener("click", async function () {
    let cityInput = city.value.trim();

    if (cityInput === "") {
        error.innerHTML = "Enter a city name";
        return;
    }

    await getWeather(cityInput);
});

// NEW FEATURE: Press Enter to search
city.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
        let cityInput = city.value.trim();
        if (cityInput === "") {
            error.innerHTML = "Enter a city name";
            return;
        }
        getWeather(cityInput);
    }
});

/* ===== ORIGINAL getWeather FUNCTION (core logic preserved, display enhanced) ===== */
async function getWeather(cityInput) {

    try {

        error.innerHTML = "";
        document.getElementById("loading").innerHTML = "Loading...";

        const url = `https://api.openweathermap.org/data/2.5/weather?q=${cityInput}&appid=01d839c244cb6802bff2f770e914944f&units=${currentUnit}`;

        let res = await fetch(url);

        if (res.status === 404) {
            error.innerHTML = "Invalid city name";
            document.getElementById("loading").innerHTML = "";
            return;
        }

        let data = await res.json();

        document.getElementById("loading").innerHTML = "";

        const iconCode = data.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

        weatherIcon.src = iconUrl;

        // NEW FEATURE: Country name beside city (data.sys.country)
        cityName.innerHTML = `${data.name}, ${data.sys.country}`;

        // Original temperature display — unit label changes with toggle
        const unitLabel = currentUnit === "metric" ? "°C" : "°F";
        const speedLabel = currentUnit === "metric" ? "km/h" : "mph";

        temperature.innerHTML = `${Math.round(data.main.temp)}${unitLabel}`;

        humidity.innerHTML = `${data.main.humidity}%`;

        description.innerHTML = `${data.weather[0].description}`;

        windSpeed.innerHTML = `${data.wind.speed} ${speedLabel}`;

        // NEW FEATURE: Feels Like temperature
        feelsLike.innerHTML = `Feels like ${Math.round(data.main.feels_like)}${unitLabel}`;

        // NEW FEATURE: Min/Max temperature
        tempMin.innerHTML = `&#8595; ${Math.round(data.main.temp_min)}${unitLabel}`;
        tempMax.innerHTML = `&#8593; ${Math.round(data.main.temp_max)}${unitLabel}`;

        // NEW FEATURE: Visibility (API returns metres, convert to km)
        const visKm = data.visibility ? (data.visibility / 1000).toFixed(1) + " km" : "N/A";
        visibility.innerHTML = visKm;

        // NEW FEATURE: Sunrise and Sunset (API returns Unix timestamp, convert to local time)
        const timezoneOffset = data.timezone;
        sunrise.innerHTML = formatUnixTime(data.sys.sunrise, timezoneOffset);
        sunset.innerHTML  = formatUnixTime(data.sys.sunset,  timezoneOffset);

        // NEW FEATURE: Weather condition badge
        conditionBadge.textContent = getBadgeLabel(data.weather[0].main);

        // NEW FEATURE: Dynamic background overlay based on weather condition
        applyWeatherBackground(data.weather[0].main, iconCode);

        // Show the weather card with animation
        let card = document.getElementById("weatherCard");
        card.classList.remove("hidden");
        card.classList.remove("show");
        void card.offsetWidth; // force reflow for animation replay
        card.classList.add("show");

        // Store last searched city for unit toggle re-fetch
        lastCity = cityInput;

        saveCities(cityInput);
        loadCities();

        // NEW FEATURE: Fetch 5-day forecast
        await getForecast(cityInput);

    }
    catch (err) {

        error.innerHTML = "Something went wrong";
        document.getElementById("loading").innerHTML = "";
        console.log(err);

    }
}

/* ===== ORIGINAL saveCities FUNCTION (unchanged) ===== */
function saveCities(cityName) {

    let cities =
        JSON.parse(localStorage.getItem("cities")) || [];

    if (!cities.includes(cityName)) {
        cities.push(cityName);
    }

    localStorage.setItem(
        "cities",
        JSON.stringify(cities)
    );
}

/* ===== ORIGINAL loadCities FUNCTION (enhanced with history section toggle) ===== */
function loadCities() {

    let cities =
        JSON.parse(localStorage.getItem("cities")) || [];

    history.innerHTML = "";

    // NEW FEATURE: Show/hide history section based on whether there are entries
    if (cities.length === 0) {
        historySection.classList.add("hidden");
        return;
    }
    historySection.classList.remove("hidden");

    cities.forEach(function (cityName) {

        let li = document.createElement("li");

        li.textContent = cityName;

        li.style.cursor = "pointer";

        li.addEventListener("click", function () {

            city.value = cityName;

            getWeather(cityName);

        });

        history.appendChild(li);

    });
}

// NEW FEATURE: 5-day forecast fetch and render
async function getForecast(cityInput) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/forecast?q=${cityInput}&appid=01d839c244cb6802bff2f770e914944f&units=${currentUnit}&cnt=40`;
        let res = await fetch(url);
        if (!res.ok) return;
        let data = await res.json();

        // Group by day: pick the noon reading (or first of the day)
        const days = {};
        data.list.forEach(item => {
            const date = new Date(item.dt * 1000);
            const dayKey = date.toLocaleDateString("en-US", { weekday: "short" });
            const hour = date.getHours();
            if (!days[dayKey] || Math.abs(hour - 12) < Math.abs(new Date(days[dayKey].dt * 1000).getHours() - 12)) {
                days[dayKey] = item;
            }
        });

        const unitLabel = currentUnit === "metric" ? "°C" : "°F";
        forecastCards.innerHTML = "";
        const entries = Object.entries(days).slice(0, 5);

        entries.forEach(([day, item]) => {
            const icon = `https://openweathermap.org/img/wn/${item.weather[0].icon}.png`;
            const card = document.createElement("div");
            card.className = "forecast-card";
            card.innerHTML = `
                <span class="fc-day">${day}</span>
                <img class="fc-icon" src="${icon}" alt="${item.weather[0].description}">
                <span class="fc-temp">${Math.round(item.main.temp)}${unitLabel}</span>
                <span class="fc-min">${Math.round(item.main.temp_min)}${unitLabel}</span>
            `;
            forecastCards.appendChild(card);
        });

        forecastSection.classList.remove("hidden");

    } catch (err) {
        console.log("Forecast error:", err);
    }
}

// NEW FEATURE: Clear search history
clearHistoryBtn.addEventListener("click", function () {
    localStorage.removeItem("cities");
    loadCities();
});

// NEW FEATURE: Geolocation — "Use My Location"
geoBtn.addEventListener("click", function () {
    if (!navigator.geolocation) {
        error.innerHTML = "Geolocation not supported by your browser";
        return;
    }
    document.getElementById("loading").innerHTML = "Detecting location...";
    error.innerHTML = "";

    navigator.geolocation.getCurrentPosition(
        async function (position) {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            try {
                const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=01d839c244cb6802bff2f770e914944f&units=${currentUnit}`;
                let res = await fetch(url);
                let data = await res.json();
                document.getElementById("loading").innerHTML = "";
                city.value = data.name;
                await getWeather(data.name);
            } catch (err) {
                error.innerHTML = "Could not fetch weather for your location";
                document.getElementById("loading").innerHTML = "";
            }
        },
        function () {
            error.innerHTML = "Location access denied";
            document.getElementById("loading").innerHTML = "";
        }
    );
});

// NEW FEATURE: Temperature unit toggle (°C / °F)
unitBtn.addEventListener("click", function () {
    if (currentUnit === "metric") return;
    currentUnit = "metric";
    unitBtn.classList.add("active-unit");
    unitBtnF.classList.remove("active-unit");
    if (lastCity) getWeather(lastCity);
});

unitBtnF.addEventListener("click", function () {
    if (currentUnit === "imperial") return;
    currentUnit = "imperial";
    unitBtnF.classList.add("active-unit");
    unitBtn.classList.remove("active-unit");
    if (lastCity) getWeather(lastCity);
});

// NEW FEATURE: Format Unix timestamp to local time string using city's timezone offset
function formatUnixTime(unixTimestamp, timezoneOffsetSeconds) {
    const utcMs = unixTimestamp * 1000;
    const localMs = utcMs + timezoneOffsetSeconds * 1000;
    const d = new Date(localMs);
    let hours = d.getUTCHours();
    const minutes = d.getUTCMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
}

// NEW FEATURE: Map weather condition to a human-readable badge label
function getBadgeLabel(condition) {
    const map = {
        Clear:        "Sunny",
        Clouds:       "Cloudy",
        Rain:         "Rainy",
        Drizzle:      "Drizzle",
        Thunderstorm: "Stormy",
        Snow:         "Snowy",
        Mist:         "Misty",
        Smoke:        "Smoky",
        Haze:         "Hazy",
        Dust:         "Dusty",
        Fog:          "Foggy",
        Sand:         "Sandy",
        Ash:          "Ashy",
        Squall:       "Squall",
        Tornado:      "Tornado"
    };
    return map[condition] || condition;
}

// NEW FEATURE: Dynamic background overlay based on weather + day/night icon
function applyWeatherBackground(condition, iconCode) {
    const isNight = iconCode && iconCode.endsWith("n");
    bgOverlay.className = "bg-overlay";

    if (isNight) {
        bgOverlay.classList.add("bg-night");
        return;
    }
    const map = {
        Clear:        "bg-sunny",
        Clouds:       "bg-cloudy",
        Rain:         "bg-rainy",
        Drizzle:      "bg-rainy",
        Thunderstorm: "bg-stormy",
        Snow:         "bg-snowy",
        Mist:         "bg-foggy",
        Fog:          "bg-foggy",
        Haze:         "bg-foggy",
        Smoke:        "bg-foggy",
        Dust:         "bg-foggy"
    };
    bgOverlay.classList.add(map[condition] || "bg-cloudy");
}

// NEW FEATURE: Live date and time clock
function updateDateTime() {
    const now = new Date();
    const opts = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
    const dateStr = now.toLocaleDateString("en-US", opts);
    const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    document.getElementById("dateTime").textContent = `${dateStr} · ${timeStr}`;
}
updateDateTime();
setInterval(updateDateTime, 1000);

/* ===== ORIGINAL INITIALIZATION (unchanged) ===== */
loadCities();
