// Background Service Worker for Music Dashboard Extension

// Store scheduled alarms
const scheduledAlarms = new Map();

// Listen for tab updates to detect audio changes
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.audible !== undefined) {
        chrome.runtime.sendMessage({
            type: 'MUSIC_STATE_CHANGED',
            tabId: tabId,
            audible: changeInfo.audible
        }).catch(() => {
            // Popup might not be open, ignore error
        });
    }
});

// Listen for tab removal
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
    chrome.runtime.sendMessage({
        type: 'MUSIC_STATE_CHANGED',
        tabId: tabId,
        audible: false
    }).catch(() => {
        // Popup might not be open, ignore error
    });
});

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SCHEDULE_NOTIFICATION') {
        scheduleTaskNotification(message.task, message.delay);
    }
});

// Schedule task notification
function scheduleTaskNotification(task, delay) {
    const alarmName = `task_${task.id}`;

    // Create alarm for the task
    chrome.alarms.create(alarmName, {
        when: Date.now() + delay
    });

    // Store task info
    scheduledAlarms.set(alarmName, task);
}

// Listen for alarms
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name.startsWith('task_')) {
        const task = scheduledAlarms.get(alarm.name);

        if (task) {
            // Show notification
            chrome.notifications.create({
                type: 'basic',
                iconUrl: 'icons/icon128.png',
                title: '🔔 Task Reminder',
                message: task.text,
                priority: 2,
                requireInteraction: false
            });

            // Clean up
            scheduledAlarms.delete(alarm.name);
        }
    }
});

// Handle notification clicks
chrome.notifications.onClicked.addListener((notificationId) => {
    // Open extension popup when notification is clicked
    chrome.action.openPopup();
});

// Keep service worker alive
chrome.runtime.onInstalled.addListener(() => {
    console.log('Music Dashboard Extension installed!');
});
