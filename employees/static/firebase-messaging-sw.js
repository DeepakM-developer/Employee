// Enhanced Firebase Service Worker with sound support for all tabs
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDi9o3o_14WDog9CKWWzEm0t6WU4WAKFkw",
    authDomain: "new-test-notification-9d14c.firebaseapp.com",
    projectId: "new-test-notification-9d14c",
    storageBucket: "new-test-notification-9d14c.firebasestorage.app",
    messagingSenderId: "855989942261",
    appId: "1:855989942261:web:f7491fad6530d9104d52bc",
    measurementId: "G-GE20TC6PYV"
};

// Multiple CDN sources with different providers
const CDN_SOURCES = [
    // Primary: gstatic
    {
        app: 'https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js',
        messaging: 'https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js'
    },
    // Fallback 1: jsDelivr
    {
        app: 'https://cdn.jsdelivr.net/npm/firebase@9.22.0/compat/app/dist/index.cjs.js',
        messaging: 'https://cdn.jsdelivr.net/npm/firebase@9.22.0/compat/messaging/dist/index.cjs.js'
    },
    // Fallback 2: unpkg
    {
        app: 'https://unpkg.com/firebase@9.22.0/compat/app/dist/index.cjs.js',
        messaging: 'https://unpkg.com/firebase@9.22.0/compat/messaging/dist/index.cjs.js'
    },
    // Fallback 3: cdnjs
    {
        app: 'https://cdnjs.cloudflare.com/ajax/libs/firebase-js/9.22.0/firebase-app-compat.min.js',
        messaging: 'https://cdnjs.cloudflare.com/ajax/libs/firebase-js/9.22.0/firebase-messaging-compat.min.js'
    }
];

let firebaseInitialized = false;

function loadFirebaseFromCDN(index) {
    if (index >= CDN_SOURCES.length) {
        console.warn('All Firebase CDN sources failed - running in fallback mode');
        initializeFallbackServiceWorker();
        return;
    }

    const source = CDN_SOURCES[index];
    
    // Create a promise-based import
    Promise.all([
        new Promise((resolve, reject) => {
            try {
                importScripts(source.app);
                resolve();
            } catch (error) {
                reject(error);
            }
        }),
        new Promise((resolve, reject) => {
            try {
                importScripts(source.messaging);
                resolve();
            } catch (error) {
                reject(error);
            }
        })
    ]).then(() => {
        initializeFirebase();
    }).catch((error) => {
        console.warn(`CDN source ${index + 1} failed:`, error);
        // Try next CDN
        setTimeout(() => loadFirebaseFromCDN(index + 1), 100);
    });
}

function initializeFirebase() {
    if (firebaseInitialized || typeof firebase === 'undefined') {
        return;
    }

    try {
        // Initialize Firebase app
        const app = firebase.initializeApp(FIREBASE_CONFIG);
        const messaging = firebase.messaging();

        // Handle background messages
        messaging.onBackgroundMessage((payload) => {
            
            const notificationTitle = payload.data?.title || 'New Message';
            const notificationOptions = {
                body: payload.data?.body || 'You have a new message',
                icon: getAbsoluteUrl(payload.data?.sender_photo || '/static/images/default_user.png'),
                data: {
                    url: payload.data?.url || '/profile/',
                    message_id: payload.data?.message_id,
                    sender_name: payload.data?.sender_name,
                },
                tag: payload.data?.message_id || 'chat-message',
                requireInteraction: true,
                vibrate: [200, 100, 200],
                sound: getAbsoluteUrl('/static/mixkit-doorbell-tone-2864.wav'),
                badge: getAbsoluteUrl('/static/images/notification-badge.png')
            };

            // Show notification and ALWAYS play sound
            self.registration.showNotification(notificationTitle, notificationOptions)
                .then(() => {
                    // ALWAYS play sound regardless of tab state
                    playNotificationSound();
                })
                .catch(error => {
                    console.error('Error showing notification:', error);
                });
        });

        firebaseInitialized = true;
        
    } catch (error) {
        console.error('Firebase initialization failed in service worker:', error);
    }
}

// Function to play notification sound in service worker - ALWAYS plays
async function playNotificationSound() {
    
    try {
        // Method 1: Using AudioContext (works in service workers even when tab is inactive)
        const audioContext = new AudioContext();
        
        // Fetch the audio file
        const soundUrl = getAbsoluteUrl('/static/mixkit-doorbell-tone-2864.wav');
        
        const response = await fetch(soundUrl);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        // Create and play the sound
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
        
        // Clean up
        source.onended = () => {
            audioContext.close();
        };
        
    } catch (error) {
        console.warn('AudioContext method failed, trying alternative methods:', error);
        
        // Method 2: Broadcast to ALL clients to play sound
        try {
            const clients = await self.clients.matchAll({includeUncontrolled: true});
            
            if (clients.length > 0) {
                clients.forEach(client => {
                    client.postMessage({
                        type: 'PLAY_NOTIFICATION_SOUND',
                        soundUrl: getAbsoluteUrl('/static/mixkit-doorbell-tone-2864.wav'),
                        forcePlay: true // Force play even if tab is inactive
                    });
                });
            } else {
                console.warn('No clients available to play sound');
            }
        } catch (clientError) {
            console.warn('Could not broadcast sound to clients:', clientError);
        }
    }
}

// Helper function to convert relative URLs to absolute
function getAbsoluteUrl(url) {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    if (url.startsWith('/')) return self.location.origin + url;
    return self.location.origin + '/static/' + url;
}

// Service Worker Lifecycle Events
self.addEventListener('install', (event) => {
    self.skipWaiting(); // Activate immediately
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim()); // Take control of all clients
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const urlToOpen = event.notification.data?.url || '/chat/';
    
    event.waitUntil(
        clients.matchAll({type: 'window', includeUncontrolled: true})
            .then((windowClients) => {
                // Check if there's already a window/tab open with the target URL
                for (const client of windowClients) {
                    if (client.url.includes('/profile/') && 'focus' in client) {
                        return client.focus();
                    }
                }
                
                // If no window exists, open a new one
                if (clients.openWindow) {
                    return clients.openWindow(urlToOpen);
                }
            })
    );
});

// Message handler for communication with main thread
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

// Start Firebase initialization
loadFirebaseFromCDN(0);