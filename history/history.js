import { firebaseConfig } from '../utils/firebase-config.js';

let allHistory = [];

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    console.log('History Page Loaded');
    loadHistory();

    document.getElementById('back-btn').addEventListener('click', () => {
        window.close();
    });

    document.getElementById('clear-history-btn').addEventListener('click', clearHistory);
    document.getElementById('search-input').addEventListener('input', filterHistory);
    document.getElementById('sort-select').addEventListener('change', filterHistory);
});

async function loadHistory() {
    const historyList = document.getElementById('history-list');
    const emptyState = document.getElementById('empty-state');

    try {
        // PLACEHOLDER: Fetch from Chrome Storage for now until Firebase SDK is added
        const result = await chrome.storage.local.get(['taskHistory']);
        allHistory = result.taskHistory || [];

        updateStats();
        renderHistory(allHistory);

        if (allHistory.length === 0) {
            historyList.style.display = 'none';
            emptyState.classList.add('show');
        } else {
            historyList.style.display = 'grid';
            emptyState.classList.remove('show');
        }
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

function updateStats() {
    const total = allHistory.length;
    document.getElementById('total-completed').textContent = total;

    // Calculate this week
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const thisWeek = allHistory.filter(t => new Date(t.completedAt) > weekAgo).length;
    document.getElementById('this-week').textContent = thisWeek;

    // Calculate streak (simplified: consecutive days with completions)
    const streak = calculateStreak();
    document.getElementById('streak').textContent = streak;
}

function calculateStreak() {
    if (allHistory.length === 0) return 0;

    const sortedDates = allHistory
        .map(t => new Date(t.completedAt).toDateString())
        .filter((v, i, a) => a.indexOf(v) === i)
        .sort((a, b) => new Date(b) - new Date(a));

    let streak = 1;
    const today = new Date().toDateString();

    if (sortedDates[0] !== today) return 0;

    for (let i = 1; i < sortedDates.length; i++) {
        const diff = (new Date(sortedDates[i - 1]) - new Date(sortedDates[i])) / (1000 * 60 * 60 * 24);
        if (Math.abs(diff - 1) < 0.5) {
            streak++;
        } else {
            break;
        }
    }

    return streak;
}

function renderHistory(tasks) {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '';

    if (tasks.length === 0) return;

    tasks.forEach((task, index) => {
        const date = new Date(task.completedAt);
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

        const card = document.createElement('div');
        card.className = 'history-card';
        card.style.animationDelay = `${index * 0.05}s`;
        card.innerHTML = `
      <div class="history-card-header">
        <div class="history-task-text">${task.text}</div>
        <div class="history-check">✅</div>
      </div>
      <div class="history-meta">
        <div class="meta-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
          </svg>
          ${timeStr}
        </div>
        <div class="meta-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          ${dateStr}
        </div>
      </div>
    `;
        historyList.appendChild(card);
    });
}

function filterHistory() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const sortOrder = document.getElementById('sort-select').value;

    let filtered = allHistory.filter(task =>
        task.text.toLowerCase().includes(searchTerm)
    );

    filtered.sort((a, b) => {
        const dateA = new Date(a.completedAt);
        const dateB = new Date(b.completedAt);
        return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    renderHistory(filtered);
}

async function clearHistory() {
    if (confirm('Are you sure you want to clear all history? This cannot be undone.')) {
        await chrome.storage.local.set({ taskHistory: [] });
        allHistory = [];
        updateStats();
        renderHistory([]);
        document.getElementById('history-list').style.display = 'none';
        document.getElementById('empty-state').classList.add('show');
    }
}
