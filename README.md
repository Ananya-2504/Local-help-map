# Local Help Map + Traffic MVP

A Progressive Web App for finding local helpers and reporting traffic issues in emergency situations.

## Features

### Core Features
- **Helper Registration**: Register as a helper in various categories (First Aid, Mechanic, Food/Shelter, etc.)
- **Traffic Reporting**: Report traffic issues with photos and severity levels
- **Interactive Map**: View helpers and traffic issues on a map with Leaflet.js
- **Search & Filter**: Find helpers by category and location
- **Low Bandwidth Mode**: List view for areas with poor internet connectivity
- **PWA Support**: Installable on mobile devices with offline capabilities

### Categories
- 🏥 First Aid / Medical
- 🔧 Mechanic / Electrician
- 🍽️ Food / Shelter
- 🚰 Water / Transport
- 🩸 Blood Donor
- 🔋 Phone Charging / Power Backup
- 🚦 Traffic Issue

## Setup Instructions

### 1. Firebase Setup
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable Firestore Database
4. Enable Storage
5. Copy your config and update `firebase-config.js`:

```javascript
const firebaseConfig = {
  apiKey: "your-api-key-here",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id"
};
```

### 2. Firestore Rules
Set up these security rules in Firestore:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /helpers/{document} {
      allow read, write: if true;
    }
    match /traffic-issues/{document} {
      allow read, write: if true;
    }
  }
}
```

### 3. Storage Rules
Set up these rules for Firebase Storage:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /traffic-photos/{allPaths=**} {
      allow read, write: if true;
    }
  }
}
```

### 4. Icons
Generate PWA icons using a tool like [PWA Asset Generator](https://github.com/onderceylan/pwa-asset-generator):

```bash
npx pwa-asset-generator logo.png icons --manifest manifest.json
```

Or manually create these icon sizes:
- 72x72, 96x96, 128x128, 144x144, 152x152, 192x192, 384x384, 512x512

### 5. Deployment

#### Option 1: Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

#### Option 2: Local Development
Simply serve the files using any web server:
```bash
# Using Python
python -m http.server 8000

# Using Node.js http-server
npx http-server

# Using PHP
php -S localhost:8000
```

## Usage

### For Helpers
1. Click "Register Helper" tab
2. Fill in your details and select category
3. Allow location access or set manually
4. Submit registration

### For Reporting Traffic
1. Click "Report Traffic" tab
2. Select issue type and severity
3. Add description and photo (optional)
4. Set location and submit

### For Finding Help
1. Use the map view to see nearby helpers
2. Use search tab for filtered results
3. Toggle between helpers and traffic views
4. Enable low bandwidth mode for poor connections

## Technical Details

- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Backend**: Firebase Firestore
- **Maps**: Leaflet.js (OpenStreetMap)
- **Storage**: Firebase Storage for photos
- **PWA**: Service Worker for offline support

## Browser Support

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support (with minor PWA limitations)
- Mobile browsers: Optimized for mobile use

## Offline Features

- View cached helpers and traffic reports
- Low bandwidth list view
- Basic map functionality
- Form data persistence (pending sync when online)

## Future Enhancements

- SMS-based search functionality
- Multi-language support (Hindi + English)
- Push notifications for nearby emergencies
- User authentication and profiles
- Helper verification system
- Advanced filtering and sorting
- Route optimization for helpers

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use and modify for your needs.

## Support

For issues or questions, please create an issue in the repository or contact the development team.

