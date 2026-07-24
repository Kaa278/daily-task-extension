// Music Dashboard Extension - Main Popup Script with Task Manager

// ============================================
// INITIALIZATION & DOM ELEMENTS
// ============================================
const loadingScreen = document.getElementById('loading-screen');
const mainDashboard = document.getElementById('main-dashboard');
const progressBar = document.getElementById('progress-bar');

// Music Player Elements
const musicActive = document.getElementById('music-active');
const musicInactive = document.getElementById('music-inactive');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');
const playPauseBtn = document.getElementById('play-pause-btn');
const playIcon = document.getElementById('play-icon');
const pauseIcon = document.getElementById('pause-icon');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const volumeSlider = document.getElementById('volume-slider');

// Theme Toggle
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.querySelector('.theme-icon');

// Task Manager Elements
const taskInput = document.getElementById('task-input');
const taskTime = document.getElementById('task-time');
const addTaskBtn = document.getElementById('add-task-btn');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');

// Status Elements (from new HTML structure)
const statusTasks = document.getElementById('status-tasks');

// ============================================
// TASK MANAGER SYSTEM
// ============================================
let tasks = [];

// Load tasks from storage
async function loadTasks() {
  const result = await chrome.storage.local.get(['tasks']);
  tasks = result.tasks || [];
  renderTasks();
  updateTaskCount();
}

// Save tasks to storage
async function saveTasks() {
  await chrome.storage.local.set({ tasks });
  updateTaskCount();
}

// Add new task
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const task = {
    id: Date.now(),
    text: text,
    time: taskTime.value || null,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(task);
  saveTasks();
  renderTasks();

  // Schedule notification if time is set
  if (task.time) {
    scheduleNotification(task);
  }

  // Clear inputs
  taskInput.value = '';
  taskTime.value = '';
  taskInput.focus();
}

// Toggle task completion
async function toggleTask(id) {
  const taskIndex = tasks.findIndex(t => t.id === id);
  if (taskIndex === -1) return;

  const task = tasks[taskIndex];
  task.completed = !task.completed;

  if (task.completed) {
    // Add completed timestamp
    task.completedAt = new Date().toISOString();

    // Move to History Storage (Simulating "Tomorrow" logic by just saving it to history array)
    const result = await chrome.storage.local.get(['taskHistory']);
    const history = result.taskHistory || [];
    history.push(task);
    await chrome.storage.local.set({ taskHistory: history });

    // Remove from active list after short delay for visual feedback? 
    // User said "tanggl besokny adia masuk ke bagian riwayat" -> So maybe keep it here for now?
    // But for "View History" to work, we can copy it there.
    // Let's keep it in active list as "completed" for today, but ALSO copy to history.
  } else {
    // Remove from history if unchecked? Complex syncing needed. 
    // For simplicity, we just mark uncompleted in active list.
    delete task.completedAt;
  }

  saveTasks();
  renderTasks();
}

// Delete task
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

// Render tasks
function renderTasks() {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    emptyState.classList.add('show');
    taskList.style.display = 'none';
  } else {
    emptyState.classList.remove('show');
    taskList.style.display = 'flex';

    tasks.forEach(task => {
      const taskItem = createTaskElement(task);
      taskList.appendChild(taskItem);
    });
  }
}

// Create task element
function createTaskElement(task) {
  const div = document.createElement('div');
  div.className = `task-item ${task.completed ? 'completed' : ''}`;
  div.dataset.id = task.id;

  const checkbox = document.createElement('div');
  checkbox.className = `task-checkbox ${task.completed ? 'checked' : ''}`;
  checkbox.onclick = () => toggleTask(task.id);

  // Wrapper for Text and Time to manage layout
  const contentWrapper = document.createElement('div');
  contentWrapper.className = 'task-content-wrapper';

  const text = document.createElement('div');
  text.className = 'task-text';
  text.textContent = task.text;
  text.title = task.text; // Tooltip for overflow text

  contentWrapper.appendChild(text);

  if (task.time) {
    const timeDisplay = document.createElement('div');
    timeDisplay.className = 'task-time-badge';
    timeDisplay.innerHTML = `⏰ ${task.time}`;
    contentWrapper.appendChild(timeDisplay);
  }

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'task-delete';
  deleteBtn.innerHTML = '🗑️';
  deleteBtn.onclick = (e) => {
    e.stopPropagation();
    deleteTask(task.id);
  };

  div.appendChild(checkbox);
  div.appendChild(contentWrapper);
  div.appendChild(deleteBtn);

  return div;
}

// Update task count
function updateTaskCount() {
  const activeCount = tasks.filter(t => !t.completed).length;
  if (statusTasks) {
    statusTasks.textContent = `${activeCount} Tasks`;
  }
}

// Schedule notification
function scheduleNotification(task) {
  if (!task.time) return;

  const now = new Date();
  const [hours, minutes] = task.time.split(':');
  const taskDate = new Date();
  taskDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

  // If time has passed today, schedule for tomorrow
  if (taskDate <= now) {
    taskDate.setDate(taskDate.getDate() + 1);
  }

  const delay = taskDate.getTime() - now.getTime();

  // Send message to background script to schedule notification
  chrome.runtime.sendMessage({
    type: 'SCHEDULE_NOTIFICATION',
    task: task,
    delay: delay
  });
}

// Event Listeners for Task Manager
addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addTask();
  }
});

// ============================================
// LOADING SCREEN
// ============================================
function initLoadingScreen() {
  setTimeout(() => {
    loadingScreen.classList.add('fade-out');
    setTimeout(() => {
      loadingScreen.style.display = 'none';
      mainDashboard.classList.remove('hidden');
    }, 500);
  }, 2500);
}

// ============================================
// THEME SYSTEM
// ============================================
function initTheme() {
  chrome.storage.local.get(['theme'], (result) => {
    const savedTheme = result.theme || 'dark';
    applyTheme(savedTheme);
  });
}

function applyTheme(theme) {
  if (theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    themeIcon.textContent = '☀️';
  } else {
    document.documentElement.removeAttribute('data-theme');
    themeIcon.textContent = '🌙';
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';

  applyTheme(newTheme);
  chrome.storage.local.set({ theme: newTheme });
}

themeToggle.addEventListener('click', toggleTheme);

// ============================================
// MUSIC DETECTION & CONTROL
// ============================================
let currentMusicTab = null;
let isPlaying = false;

async function detectMusic() {
  try {
    const tabs = await chrome.tabs.query({ audible: true });

    if (tabs.length > 0) {
      currentMusicTab = tabs[0];
      await updateMusicInfo(currentMusicTab);
      showMusicPlayer();
    } else {
      hideMusicPlayer();
    }
  } catch (error) {
    console.error('Error detecting music:', error);
    hideMusicPlayer();
  }
}

async function updateMusicInfo(tab) {
  let title = 'Unknown Track';
  let artist = 'Unknown Artist';

  if (tab.title) {
    if (tab.url.includes('youtube.com')) {
      const parts = tab.title.replace(' - YouTube', '').split(' - ');
      if (parts.length >= 2) {
        title = parts[0];
        artist = parts[1];
      } else {
        title = parts[0];
        artist = 'YouTube';
      }
    } else if (tab.url.includes('spotify.com')) {
      const cleaned = tab.title.replace(' - Spotify', '');
      const parts = cleaned.split(' • ');
      if (parts.length >= 2) {
        title = parts[0];
        artist = parts[1];
      } else {
        title = cleaned;
        artist = 'Spotify';
      }
    } else if (tab.url.includes('soundcloud.com')) {
      title = tab.title.replace(' - SoundCloud', '');
      artist = 'SoundCloud';
    } else {
      title = tab.title;
      artist = new URL(tab.url).hostname;
    }
  }

  trackTitle.textContent = title;
  trackArtist.textContent = artist;

  isPlaying = tab.audible;
  updatePlayPauseButton();
}

function showMusicPlayer() {
  musicActive.classList.remove('hidden');
  musicInactive.classList.add('hidden');
}

function hideMusicPlayer() {
  musicActive.classList.add('hidden');
  musicInactive.classList.remove('hidden');
  currentMusicTab = null;
}

function updatePlayPauseButton() {
  if (isPlaying) {
    playIcon.classList.add('hidden');
    pauseIcon.classList.remove('hidden');
  } else {
    playIcon.classList.remove('hidden');
    pauseIcon.classList.add('hidden');
  }
}

// ============================================
// MUSIC CONTROLS
// ============================================
async function togglePlayPause() {
  if (!currentMusicTab) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: currentMusicTab.id },
      func: () => {
        const playButtons = document.querySelectorAll('[aria-label*="Play"], [aria-label*="Pause"], .ytp-play-button, [data-testid="control-button-playpause"]');
        if (playButtons.length > 0) {
          playButtons[0].click();
        }
      }
    });

    isPlaying = !isPlaying;
    updatePlayPauseButton();
  } catch (error) {
    console.error('Error toggling play/pause:', error);
  }
}

async function previousTrack() {
  if (!currentMusicTab) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: currentMusicTab.id },
      func: () => {
        const prevButtons = document.querySelectorAll('[aria-label*="Previous"], .ytp-prev-button, [data-testid="control-button-skip-back"]');
        if (prevButtons.length > 0) {
          prevButtons[0].click();
        }
      }
    });
  } catch (error) {
    console.error('Error going to previous track:', error);
  }
}

async function nextTrack() {
  if (!currentMusicTab) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: currentMusicTab.id },
      func: () => {
        const nextButtons = document.querySelectorAll('[aria-label*="Next"], .ytp-next-button, [data-testid="control-button-skip-forward"]');
        if (nextButtons.length > 0) {
          nextButtons[0].click();
        }
      }
    });
  } catch (error) {
    console.error('Error going to next track:', error);
  }
}

async function changeVolume(value) {
  if (!currentMusicTab) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: currentMusicTab.id },
      args: [value],
      func: (volume) => {
        const mediaElements = document.querySelectorAll('video, audio');
        mediaElements.forEach(el => {
          el.volume = volume / 100;
        });
      }
    });
  } catch (error) {
    console.error('Error changing volume:', error);
  }
}

playPauseBtn.addEventListener('click', togglePlayPause);
prevBtn.addEventListener('click', previousTrack);
nextBtn.addEventListener('click', nextTrack);
volumeSlider.addEventListener('input', (e) => {
  changeVolume(e.target.value);
});

// ============================================
// PERIODIC UPDATES
// ============================================
function startMusicMonitoring() {
  setInterval(async () => {
    await detectMusic();
  }, 2000);
}

// ============================================
// DYNAMIC GREETING SYSTEM
// ============================================
function updateGreeting() {
  const greetingElement = document.querySelector('.greeting');
  const dateElement = document.querySelector('.date-display');

  if (!greetingElement || !dateElement) return;

  const now = new Date();
  const hours = now.getHours();
  let greetingText = 'Good Morning';
  let emoji = '🌅';

  if (hours >= 5 && hours < 12) {
    greetingText = 'Good Morning';
    emoji = '🌅';
  } else if (hours >= 12 && hours < 15) {
    greetingText = 'Good Afternoon';
    emoji = '☀️';
  } else if (hours >= 15 && hours < 19) {
    greetingText = 'Good Evening';
    emoji = '🌇';
  } else {
    greetingText = 'Good Night';
    emoji = '🌙';
  }

  greetingElement.textContent = `${greetingText}`;

  // Format Update Date
  const options = { weekday: 'long', month: 'long', day: 'numeric' };
  dateElement.textContent = `It is ${now.toLocaleDateString('en-US', options)}. Let's focus.`;
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  initLoadingScreen();
  initTheme();
  loadTasks();
  updateGreeting(); // Initialize dynamic greeting
  detectMusic();
  startMusicMonitoring();

  // History Navigation
  const historyBtn = document.getElementById('view-history-btn');
  if (historyBtn) {
    historyBtn.addEventListener('click', (e) => {
      e.preventDefault();
      // Open history page in new tab or same popup? 
      // Extensions usually prefer new tab for separate views, or we can replace body content.
      // Let's open in new tab for now as it's cleaner for "Folder" concept
      chrome.tabs.create({ url: 'history/history.html' });
    });
  }
});

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'MUSIC_STATE_CHANGED') {
    detectMusic();
  }
});
