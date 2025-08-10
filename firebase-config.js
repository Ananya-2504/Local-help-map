// Firebase Configuration
// Replace these with your actual Firebase project configuration
const firebaseConfig = {
    apiKey: "AIzaSyCzWQjBTAdDSxVUdHIJiKjttKc7m0obe_g",
    authDomain: "local-help-map.firebaseapp.com",
    projectId: "local-help-map",
    storageBucket: "local-help-map.firebasestorage.app",
    messagingSenderId: "181069151385",
    appId: "1:181069151385:web:6084bee331684c4f16cc08",
    measurementId: "G-ECSPP0YTLR"
  };

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firestore
const db = firebase.firestore();

// Initialize Storage
const storage = firebase.storage();

// Enable offline persistence
db.enablePersistence()
  .catch((err) => {
    if (err.code == 'failed-precondition') {
      console.log('Multiple tabs open, persistence can only be enabled in one tab at a a time.');
    } else if (err.code == 'unimplemented') {
      console.log('The current browser does not support all of the features required to enable persistence');
    }
  });

// Export for use in other files
window.db = db;
window.storage = storage;
