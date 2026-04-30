/**
 * GeoPulse Application Logic
 */

const state = {
    lat: null,
    lon: null,
    favorites: JSON.parse(localStorage.getItem('geopulse_favs')) || []
};

const dom = {
    lat: document.getElementById('lat'),
    lon: document.getElementById('lon'),
    map: document.getElementById('mapFrame'),
    mapLoader: document.getElementById('mapLoader'),
    statusDot: document.getElementById('statusDot'),
    statusText: document.getElementById('statusText'),
    destInput: document.getElementById('destinationInput'),
    favList: document.getElementById('favList'),
    toast: document.getElementById('toast')
};

// --- Initialization ---
const init = () => {
    requestLocation();
    renderFavorites();
    bindEvents();
};

const requestLocation = () => {
    if (!navigator.geolocation) {
        notify("Geolocation not supported", "error");
        return;
    }

    dom.mapLoader.style.display = 'flex';
    
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            state.lat = pos.coords.latitude;
            state.lon = pos.coords.longitude;
            updateLocationUI();
        },
        (err) => {
            dom.mapLoader.style.display = 'none';
            dom.statusText.innerText = "Permission Denied";
            notify("Please enable location access", "error");
        },
        { enableHighAccuracy: true }
    );
};

const updateLocationUI = () => {
    dom.lat.innerText = state.lat.toFixed(6);
    dom.lon.innerText = state.lon.toFixed(6);
    dom.statusDot.classList.add('active');
    dom.statusText.innerText = "GPS Active";
    
    // Set Map Source
    dom.map.src = `https://maps.google.com/maps?q=${state.lat},${state.lon}&z=15&output=embed`;
    dom.map.onload = () => dom.mapLoader.style.display = 'none';
};

const notify = (msg, type = "success") => {
    dom.toast.innerText = msg;
    dom.toast.style.background = type === "error" ? "var(--error)" : "var(--primary)";
    dom.toast.classList.add('show');
    setTimeout(() => dom.toast.classList.remove('show'), 3000);
};

// --- Features ---
const getDirections = (query) => {
    const target = query || dom.destInput.value.trim();
    if (!state.lat || !target) return notify("Location or destination missing", "error");
    
    const url = `https://www.google.com/maps/dir/?api=1&origin=${state.lat},${state.lon}&destination=${encodeURIComponent(target)}`;
    window.open(url, '_blank');
};

const smartSearch = (query) => {
    if (!state.lat) return notify("Acquiring location...", "error");
    const url = `https://www.google.com/maps/search/${query}/@${state.lat},${state.lon},15z`;
    window.open(url, '_blank');
};

const saveCurrentPlace = () => {
    const name = dom.destInput.value.trim();
    if (!name) return notify("Enter a destination name to save", "error");
    
    state.favorites.push({ id: Date.now(), name });
    localStorage.setItem('geopulse_favs', JSON.stringify(state.favorites));
    dom.destInput.value = "";
    renderFavorites();
    notify("Destination saved!");
};

window.deleteFavorite = (id) => {
    state.favorites = state.favorites.filter(f => f.id !== id);
    localStorage.setItem('geopulse_favs', JSON.stringify(state.favorites));
    renderFavorites();
};

const renderFavorites = () => {
    if (state.favorites.length === 0) {
        dom.favList.innerHTML = `<li class="empty-state">No saved places yet</li>`;
        return;
    }

    dom.favList.innerHTML = state.favorites.map(fav => `
        <li class="fav-item">
            <a href="#" class="fav-link" onclick="event.preventDefault(); getDirections('${fav.name}')">📍 ${fav.name}</a>
            <button class="delete-btn" onclick="deleteFavorite(${fav.id})">Remove</button>
        </li>
    `).join('');
};

const shareLocation = (platform) => {
    if (!state.lat) return notify("Location not available", "error");
    
    const mapUrl = `https://www.google.com/maps?q=${state.lat},${state.lon}`;
    const shareText = `Check out my live location: ${mapUrl}`;

    const actions = {
        'copy': () => {
            const el = document.createElement('textarea');
            el.value = mapUrl;
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            document.body.removeChild(el);
            notify("Link copied!");
        },
        'whatsapp': () => window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`),
        'telegram': () => window.open(`https://t.me/share/url?url=${encodeURIComponent(mapUrl)}&text=${encodeURIComponent("My Location")}`),
        'sms': () => window.open(`sms:?body=${encodeURIComponent(shareText)}`)
    };

    if (actions[platform]) actions[platform]();
};

// --- Event Binding ---
const bindEvents = () => {
    document.getElementById('btnDirections').onclick = () => getDirections();
    document.getElementById('btnSave').onclick = saveCurrentPlace;
    
    document.getElementById('btnCopy').onclick = () => shareLocation('copy');
    document.getElementById('btnWhatsapp').onclick = () => shareLocation('whatsapp');
    document.getElementById('btnTelegram').onclick = () => shareLocation('telegram');
    document.getElementById('btnSMS').onclick = () => shareLocation('sms');

    document.getElementById('suggestions').onclick = (e) => {
        const chip = e.target.closest('.chip');
        if (chip) smartSearch(chip.dataset.query);
    };

    // Global helper for the favorite links
    window.getDirections = getDirections;
};

// Fire
window.onload = init;