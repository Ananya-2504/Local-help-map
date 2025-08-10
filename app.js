// Global variables
let map;
let userLocation = null;
let helpers = [];
let trafficIssues = [];
let currentView = 'helpers'; // 'helpers' or 'traffic'
let isLowBandwidthMode = false;
let helperMarkers = [];
let trafficMarkers = [];

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeMap();
    loadCachedData();
    requestLocationPermission();
}

// Event Listeners
function setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            switchTab(this.dataset.tab);
        });
    });

    // View toggle (Helpers/Traffic)
    document.getElementById('toggleView').addEventListener('click', toggleView);
    
    // Low bandwidth toggle
    document.getElementById('lowBandwidthToggle').addEventListener('click', toggleLowBandwidthMode);
    
    // Helper registration form
    document.getElementById('helperForm').addEventListener('submit', handleHelperRegistration);
    
    // Traffic report form
    document.getElementById('trafficForm').addEventListener('submit', handleTrafficReport);
    
    // Location detection buttons
    document.getElementById('detectLocation').addEventListener('click', () => detectLocation('helper'));
    document.getElementById('manualLocation').addEventListener('click', () => enableManualLocation('helper'));
    document.getElementById('detectTrafficLocation').addEventListener('click', () => detectLocation('traffic'));
    document.getElementById('manualTrafficLocation').addEventListener('click', () => enableManualLocation('traffic'));
    
    // Search functionality
    document.getElementById('searchHelpers').addEventListener('click', performSearch);
    
    // Map controls
    document.getElementById('categoryFilter').addEventListener('change', filterMarkers);
    document.getElementById('refreshMap').addEventListener('click', refreshMapData);
    
    // Photo preview
    document.getElementById('trafficPhoto').addEventListener('change', handlePhotoPreview);
}

// Tab Management
function switchTab(tabName) {
    // Update active tab
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // Update active content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    // Refresh map if switching to map tab
    if (tabName === 'map' && map) {
        setTimeout(() => map.invalidateSize(), 100);
    }
}

// View Toggle (Helpers/Traffic)
function toggleView() {
    currentView = currentView === 'helpers' ? 'traffic' : 'helpers';
    document.getElementById('toggleView').textContent = `View: ${currentView === 'helpers' ? 'Helpers' : 'Traffic'}`;
    updateMapMarkers();
}

// Low Bandwidth Mode
function toggleLowBandwidthMode() {
    isLowBandwidthMode = !isLowBandwidthMode;
    const button = document.getElementById('lowBandwidthToggle');
    const mapContainer = document.getElementById('map');
    const listView = document.getElementById('listView');
    
    if (isLowBandwidthMode) {
        button.textContent = '🗺️ Map View';
        mapContainer.classList.add('hidden');
        listView.classList.remove('hidden');
        updateListView();
    } else {
        button.textContent = '📱 Low Bandwidth';
        mapContainer.classList.remove('hidden');
        listView.classList.add('hidden');
        if (map) {
            setTimeout(() => map.invalidateSize(), 100);
        }
    }
}

// Map Initialization
function initializeMap() {
    map = L.map('map').setView([28.6139, 77.2090], 12); // Default to Delhi
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(map);
    
    // Add click handler for manual location setting
    map.on('click', handleMapClick);
    
    // Load initial data
    loadHelpers();
    loadTrafficIssues();
}

// Location Services
function requestLocationPermission() {
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                map.setView([userLocation.lat, userLocation.lng], 15);
                addUserLocationMarker();
            },
            (error) => {
                console.log('Location access denied:', error);
                showToast('Location access denied. You can set location manually.', 'warning');
            }
        );
    }
}

function detectLocation(type) {
    const statusElement = document.getElementById(type === 'helper' ? 'locationStatus' : 'trafficLocationStatus');
    statusElement.textContent = 'Detecting location...';
    statusElement.className = 'location-status loading';
    
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const location = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                
                statusElement.textContent = `Location detected: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;
                statusElement.className = 'location-status success';
                
                // Store location for form submission
                if (type === 'helper') {
                    window.helperLocation = location;
                } else {
                    window.trafficLocation = location;
                }
                
                // Show mini map
                showMiniMap(type, location);
            },
            (error) => {
                statusElement.textContent = 'Failed to detect location. Please try manual selection.';
                statusElement.className = 'location-status error';
            }
        );
    } else {
        statusElement.textContent = 'Geolocation not supported. Please set manually.';
        statusElement.className = 'location-status error';
    }
}

function enableManualLocation(type) {
    const mapElement = document.getElementById(type === 'helper' ? 'locationMap' : 'trafficLocationMap');
    const statusElement = document.getElementById(type === 'helper' ? 'locationStatus' : 'trafficLocationStatus');
    
    mapElement.classList.remove('hidden');
    statusElement.textContent = 'Click on the map to set your location';
    statusElement.className = 'location-status loading';
    
    // Initialize mini map
    const miniMap = L.map(mapElement).setView(userLocation || [28.6139, 77.2090], 15);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(miniMap);
    
    let marker;
    
    miniMap.on('click', function(e) {
        const location = {
            lat: e.latlng.lat,
            lng: e.latlng.lng
        };
        
        if (marker) {
            miniMap.removeLayer(marker);
        }
        
        marker = L.marker([location.lat, location.lng]).addTo(miniMap);
        
        statusElement.textContent = `Location set: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;
        statusElement.className = 'location-status success';
        
        // Store location for form submission
        if (type === 'helper') {
            window.helperLocation = location;
        } else {
            window.trafficLocation = location;
        }
    });
}

function showMiniMap(type, location) {
    const mapElement = document.getElementById(type === 'helper' ? 'locationMap' : 'trafficLocationMap');
    mapElement.classList.remove('hidden');
    
    const miniMap = L.map(mapElement).setView([location.lat, location.lng], 16);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(miniMap);
    
    L.marker([location.lat, location.lng]).addTo(miniMap);
}

function addUserLocationMarker() {
    if (userLocation) {
        const userIcon = L.divIcon({
            className: 'user-location-marker',
            html: '<div style="background: #2196F3; width: 12px; height: 12px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [18, 18],
            iconAnchor: [9, 9]
        });
        
        L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
            .addTo(map)
            .bindPopup('Your Location');
    }
}

// Helper Registration
async function handleHelperRegistration(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('helperName').value,
        category: document.getElementById('helperCategory').value,
        availabilityHours: document.getElementById('availabilityHours').value,
        contactInfo: document.getElementById('contactInfo').value,
        location: window.helperLocation || userLocation,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        active: true
    };
    
    if (!formData.location) {
        showToast('Please set your location first', 'error');
        return;
    }
    
    showLoading(true);
    
    try {
        await db.collection('helpers').add(formData);
        showToast('Helper registered successfully!', 'success');
        
        // Reset form
        document.getElementById('helperForm').reset();
        document.getElementById('locationStatus').textContent = '';
        document.getElementById('locationMap').classList.add('hidden');
        window.helperLocation = null;
        
        // Refresh map data
        loadHelpers();
        
    } catch (error) {
        console.error('Error registering helper:', error);
        showToast('Failed to register helper. Please try again.', 'error');
    }
    
    showLoading(false);
}

// Traffic Report
async function handleTrafficReport(e) {
    e.preventDefault();
    
    const formData = {
        type: document.getElementById('trafficType').value,
        severity: document.getElementById('severity').value,
        description: document.getElementById('description').value,
        location: window.trafficLocation || userLocation,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        resolved: false
    };
    
    if (!formData.location) {
        showToast('Please set the incident location first', 'error');
        return;
    }
    
    showLoading(true);
    
    try {
        // Handle photo upload if present
        const photoFile = document.getElementById('trafficPhoto').files[0];
        if (photoFile) {
            const photoRef = storage.ref().child(`traffic-photos/${Date.now()}_${photoFile.name}`);
            const uploadResult = await photoRef.put(photoFile);
            formData.photoURL = await uploadResult.ref.getDownloadURL();
        }
        
        await db.collection('traffic-issues').add(formData);
        showToast('Traffic issue reported successfully!', 'success');
        
        // Reset form
        document.getElementById('trafficForm').reset();
        document.getElementById('trafficLocationStatus').textContent = '';
        document.getElementById('trafficLocationMap').classList.add('hidden');
        document.getElementById('photoPreview').innerHTML = '';
        window.trafficLocation = null;
        
        // Refresh map data
        loadTrafficIssues();
        
    } catch (error) {
        console.error('Error reporting traffic issue:', error);
        showToast('Failed to report traffic issue. Please try again.', 'error');
    }
    
    showLoading(false);
}

// Photo Preview
function handlePhotoPreview(e) {
    const file = e.target.files[0];
    const preview = document.getElementById('photoPreview');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Photo preview">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
}

// Data Loading
async function loadHelpers() {
    try {
        const snapshot = await db.collection('helpers')
            .where('active', '==', true)
            .orderBy('timestamp', 'desc')
            .get();
        
        helpers = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // Cache data for offline use
        localStorage.setItem('cachedHelpers', JSON.stringify(helpers));
        
        if (currentView === 'helpers') {
            updateMapMarkers();
        }
        
        if (isLowBandwidthMode) {
            updateListView();
        }
        
    } catch (error) {
        console.error('Error loading helpers:', error);
        loadCachedData();
    }
}

async function loadTrafficIssues() {
    try {
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        
        const snapshot = await db.collection('traffic-issues')
            .where('resolved', '==', false)
            .where('timestamp', '>', twentyFourHoursAgo)
            .orderBy('timestamp', 'desc')
            .get();
        
        trafficIssues = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // Cache data for offline use
        localStorage.setItem('cachedTrafficIssues', JSON.stringify(trafficIssues));
        
        if (currentView === 'traffic') {
            updateMapMarkers();
        }
        
    } catch (error) {
        console.error('Error loading traffic issues:', error);
        loadCachedData();
    }
}

function loadCachedData() {
    const cachedHelpers = localStorage.getItem('cachedHelpers');
    const cachedTraffic = localStorage.getItem('cachedTrafficIssues');
    
    if (cachedHelpers) {
        helpers = JSON.parse(cachedHelpers);
    }
    
    if (cachedTraffic) {
        trafficIssues = JSON.parse(cachedTraffic);
    }
    
    updateMapMarkers();
    if (isLowBandwidthMode) {
        updateListView();
    }
}

// Map Markers
function updateMapMarkers() {
    clearMarkers();
    
    if (currentView === 'helpers') {
        addHelperMarkers();
    } else {
        addTrafficMarkers();
    }
}

function clearMarkers() {
    helperMarkers.forEach(marker => map.removeLayer(marker));
    trafficMarkers.forEach(marker => map.removeLayer(marker));
    helperMarkers = [];
    trafficMarkers = [];
}

function addHelperMarkers() {
    const categoryFilter = document.getElementById('categoryFilter').value;
    
    helpers.forEach(helper => {
        if (categoryFilter !== 'all' && helper.category !== categoryFilter) {
            return;
        }
        
        if (!helper.location) return;
        
        const icon = getHelperIcon(helper.category);
        const marker = L.marker([helper.location.lat, helper.location.lng], { icon })
            .addTo(map)
            .bindPopup(createHelperPopup(helper));
        
        helperMarkers.push(marker);
    });
}

function addTrafficMarkers() {
    trafficIssues.forEach(issue => {
        if (!issue.location) return;
        
        const icon = getTrafficIcon(issue.severity);
        const marker = L.marker([issue.location.lat, issue.location.lng], { icon })
            .addTo(map)
            .bindPopup(createTrafficPopup(issue));
        
        trafficMarkers.push(marker);
    });
}

function getHelperIcon(category) {
    const iconMap = {
        'First Aid / Medical': '🏥',
        'Mechanic / Electrician': '🔧',
        'Food / Shelter': '🍽️',
        'Water / Transport': '🚰',
        'Blood Donor': '🩸',
        'Phone Charging / Power Backup': '🔋',
        'Traffic Issue': '🚦'
    };
    
    const emoji = iconMap[category] || '🆘';
    
    return L.divIcon({
        className: 'helper-marker',
        html: `<div style="background: #2196F3; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${emoji}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });
}

function getTrafficIcon(severity) {
    const colorMap = {
        'low': '#4CAF50',
        'medium': '#FF9800',
        'high': '#f44336'
    };
    
    const color = colorMap[severity] || '#FF9800';
    
    return L.divIcon({
        className: 'traffic-marker',
        html: `<div style="background: ${color}; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">🚦</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });
}

function createHelperPopup(helper) {
    return `
        <div class="popup-content">
            <h4>${helper.name}</h4>
            <p><strong>Category:</strong> ${helper.category}</p>
            ${helper.availabilityHours ? `<p><strong>Available:</strong> ${helper.availabilityHours}</p>` : ''}
            ${helper.contactInfo ? `<p><strong>Contact:</strong> ${helper.contactInfo}</p>` : ''}
        </div>
    `;
}

function createTrafficPopup(issue) {
    const timeAgo = getTimeAgo(issue.timestamp);
    return `
        <div class="popup-content">
            <h4>${issue.type.charAt(0).toUpperCase() + issue.type.slice(1)}</h4>
            <p><strong>Severity:</strong> <span style="color: ${getSeverityColor(issue.severity)}">${issue.severity.toUpperCase()}</span></p>
            ${issue.description ? `<p><strong>Details:</strong> ${issue.description}</p>` : ''}
            <p><strong>Reported:</strong> ${timeAgo}</p>
            ${issue.photoURL ? `<img src="${issue.photoURL}" style="max-width: 200px; border-radius: 4px; margin-top: 8px;">` : ''}
        </div>
    `;
}

function getSeverityColor(severity) {
    const colorMap = {
        'low': '#4CAF50',
        'medium': '#FF9800',
        'high': '#f44336'
    };
    return colorMap[severity] || '#FF9800';
}

function getTimeAgo(timestamp) {
    if (!timestamp) return 'Unknown';
    
    const now = new Date();
    const time = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diffInMinutes = Math.floor((now - time) / (1000 * 60));
    
    if (diffInMinutes < 60) {
        return `${diffInMinutes} minutes ago`;
    } else if (diffInMinutes < 1440) {
        return `${Math.floor(diffInMinutes / 60)} hours ago`;
    } else {
        return `${Math.floor(diffInMinutes / 1440)} days ago`;
    }
}

// Search Functionality
async function performSearch() {
    const category = document.getElementById('searchCategory').value;
    const radius = parseFloat(document.getElementById('searchRadius').value);
    const resultsContainer = document.getElementById('searchResults');
    
    if (!userLocation) {
        showToast('Please allow location access to search nearby helpers', 'error');
        return;
    }
    
    showLoading(true);
    
    try {
        let filteredHelpers = helpers.filter(helper => {
            if (category !== 'all' && helper.category !== category) {
                return false;
            }
            
            const distance = calculateDistance(
                userLocation.lat, userLocation.lng,
                helper.location.lat, helper.location.lng
            );
            
            return distance <= radius;
        });
        
        // Sort by distance
        filteredHelpers = filteredHelpers.map(helper => ({
            ...helper,
            distance: calculateDistance(
                userLocation.lat, userLocation.lng,
                helper.location.lat, helper.location.lng
            )
        })).sort((a, b) => a.distance - b.distance);
        
        displaySearchResults(filteredHelpers);
        
    } catch (error) {
        console.error('Error performing search:', error);
        showToast('Search failed. Please try again.', 'error');
    }
    
    showLoading(false);
}

function displaySearchResults(results) {
    const container = document.getElementById('searchResults');
    
    if (results.length === 0) {
        container.innerHTML = '<div class="search-result"><p>No helpers found in the selected area and category.</p></div>';
        return;
    }
    
    container.innerHTML = results.map(helper => `
        <div class="search-result">
            <h4>${helper.name}</h4>
            <div class="meta">
                <span>${helper.category}</span>
                <span>${helper.distance.toFixed(1)} km away</span>
            </div>
            ${helper.availabilityHours ? `<p><strong>Available:</strong> ${helper.availabilityHours}</p>` : ''}
            ${helper.contactInfo ? `<div class="contact"><strong>Contact:</strong> ${helper.contactInfo}</div>` : ''}
        </div>
    `).join('');
}

// List View for Low Bandwidth
function updateListView() {
    const container = document.getElementById('helpList');
    const currentData = currentView === 'helpers' ? helpers : trafficIssues;
    
    if (currentData.length === 0) {
        container.innerHTML = '<div class="help-item"><p>No data available. Please check your connection and refresh.</p></div>';
        return;
    }
    
    container.innerHTML = currentData.slice(0, 20).map(item => {
        if (currentView === 'helpers') {
            const distance = userLocation ? 
                calculateDistance(userLocation.lat, userLocation.lng, item.location.lat, item.location.lng) : 
                null;
            
            return `
                <div class="help-item">
                    <h4>${item.name}</h4>
                    <div class="category">${item.category}</div>
                    ${item.contactInfo ? `<div class="contact">${item.contactInfo}</div>` : ''}
                    ${distance ? `<div class="distance">${distance.toFixed(1)} km away</div>` : ''}
                </div>
            `;
        } else {
            return `
                <div class="help-item">
                    <h4>${item.type.charAt(0).toUpperCase() + item.type.slice(1)}</h4>
                    <div class="category">Severity: ${item.severity.toUpperCase()}</div>
                    ${item.description ? `<div class="contact">${item.description}</div>` : ''}
                    <div class="distance">${getTimeAgo(item.timestamp)}</div>
                </div>
            `;
        }
    }).join('');
}

// Utility Functions
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function filterMarkers() {
    updateMapMarkers();
}

function refreshMapData() {
    showLoading(true);
    loadHelpers();
    loadTrafficIssues();
    setTimeout(() => showLoading(false), 1000);
}

function handleMapClick(e) {
    // This can be used for manual location setting in the future
    console.log('Map clicked at:', e.latlng);
}

// UI Helper Functions
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (show) {
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

