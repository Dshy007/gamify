// State management
let currentUser = null;
let currentView = 'dashboard';
let challenges = [];
let achievements = [];
let leaderboard = [];

// API Base URL
const API_URL = '/api';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
});

// Initialize application
async function initializeApp() {
    try {
        await checkAuth();
        if (currentUser) {
            showView('dashboard');
            await loadDashboard();
        } else {
            showView('challenges');
            await loadChallenges();
        }
    } catch (error) {
        console.error('Error initializing app:', error);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const view = e.target.dataset.view;
            showView(view);
        });
    });

    // Auth buttons
    document.getElementById('loginBtn')?.addEventListener('click', () => openModal('login'));
    document.getElementById('registerBtn')?.addEventListener('click', () => openModal('register'));
    document.getElementById('logoutBtn')?.addEventListener('click', logout);

    // Modal controls
    document.getElementById('closeLogin')?.addEventListener('click', () => closeModal('login'));
    document.getElementById('closeRegister')?.addEventListener('click', () => closeModal('register'));
    document.getElementById('switchToRegister')?.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal('login');
        openModal('register');
    });
    document.getElementById('switchToLogin')?.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal('register');
        openModal('login');
    });

    // Forms
    document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
    document.getElementById('registerForm')?.addEventListener('submit', handleRegister);

    // Filters
    document.getElementById('categoryFilter')?.addEventListener('change', loadChallenges);
    document.getElementById('difficultyFilter')?.addEventListener('change', loadChallenges);
    document.getElementById('rarityFilter')?.addEventListener('change', loadAchievements);

    // Leaderboard tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            const period = e.target.dataset.period;
            loadLeaderboard(period);
        });
    });
}

// Check authentication status
async function checkAuth() {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            credentials: 'include'
        });

        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            updateUIForLoggedInUser();
            return true;
        } else {
            currentUser = null;
            updateUIForLoggedOutUser();
            return false;
        }
    } catch (error) {
        console.error('Error checking auth:', error);
        return false;
    }
}

// Update UI for logged in user
function updateUIForLoggedInUser() {
    document.getElementById('loggedOutActions').style.display = 'none';
    document.getElementById('loggedInActions').style.display = 'flex';
    document.getElementById('userPoints').textContent = `${currentUser.total_points} pts`;
    document.getElementById('userLevel').textContent = `Lvl ${currentUser.level}`;
    document.getElementById('welcomeUsername').textContent = currentUser.display_name || currentUser.username;
}

// Update UI for logged out user
function updateUIForLoggedOutUser() {
    document.getElementById('loggedOutActions').style.display = 'flex';
    document.getElementById('loggedInActions').style.display = 'none';
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            closeModal('login');
            updateUIForLoggedInUser();
            showToast('Login successful! Welcome back!', 'success');
            showView('dashboard');
            await loadDashboard();
        } else {
            showError('loginError', data.message || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        showError('loginError', 'An error occurred during login');
    }
}

// Handle register
async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const displayName = document.getElementById('regDisplayName').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, email, password, displayName })
        });

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            closeModal('register');
            updateUIForLoggedInUser();
            showToast('Account created successfully! Welcome to Gamify!', 'success');
            showView('dashboard');
            await loadDashboard();
        } else {
            showError('registerError', data.message || 'Registration failed');
        }
    } catch (error) {
        console.error('Register error:', error);
        showError('registerError', 'An error occurred during registration');
    }
}

// Logout
async function logout() {
    try {
        await fetch(`${API_URL}/auth/logout`, {
            method: 'POST',
            credentials: 'include'
        });

        currentUser = null;
        updateUIForLoggedOutUser();
        showToast('Logged out successfully', 'success');
        showView('challenges');
        await loadChallenges();
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// Show view
function showView(viewName) {
    currentView = viewName;

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.view === viewName) {
            link.classList.add('active');
        }
    });

    // Show view
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });

    const targetView = document.getElementById(`${viewName}View`);
    if (targetView) {
        targetView.classList.add('active');
    }

    // Load view data
    switch (viewName) {
        case 'dashboard':
            if (currentUser) loadDashboard();
            break;
        case 'challenges':
            loadChallenges();
            break;
        case 'leaderboard':
            loadLeaderboard('all');
            break;
        case 'achievements':
            loadAchievements();
            break;
    }
}

// Load dashboard
async function loadDashboard() {
    if (!currentUser) return;

    try {
        // Load user profile
        const profileResponse = await fetch(`${API_URL}/users/${currentUser.id}`);
        const profileData = await profileResponse.json();

        if (profileData.success) {
            // Update stats
            document.getElementById('dashTotalPoints').textContent = profileData.user.total_points;
            document.getElementById('dashLevel').textContent = profileData.user.level;
            document.getElementById('dashAchievements').textContent = profileData.achievements.length;

            // Update progress
            updateProgressBar(profileData.progress);

            // Load rank
            const rankResponse = await fetch(`${API_URL}/leaderboard/rank/${currentUser.id}`);
            const rankData = await rankResponse.json();
            if (rankData.success) {
                document.getElementById('dashRank').textContent = `#${rankData.rank}`;
            }

            // Display recent activity
            displayRecentActivity(profileData.recentActivity);
        }

        // Load quick challenges
        await loadQuickChallenges();
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Update progress bar
function updateProgressBar(progress) {
    document.getElementById('currentLevel').textContent = progress.level;
    document.getElementById('progressText').textContent =
        `${progress.experienceInLevel} / ${progress.experienceNeeded} XP`;
    document.getElementById('progressFill').style.width = `${progress.progressPercent}%`;
}

// Display recent activity
function displayRecentActivity(activities) {
    const container = document.getElementById('recentActivity');

    if (!activities || activities.length === 0) {
        container.innerHTML = '<p class="empty-state">No recent activity</p>';
        return;
    }

    container.innerHTML = activities.slice(0, 5).map(activity => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas fa-${getActivityIcon(activity.action_type)}"></i>
            </div>
            <div class="activity-info">
                <p>${activity.description}</p>
                <small>${formatDate(activity.created_at)}</small>
            </div>
        </div>
    `).join('');
}

// Get activity icon
function getActivityIcon(type) {
    const icons = {
        'POINTS_EARNED': 'trophy',
        'LEVEL_UP': 'arrow-up',
        'ACHIEVEMENT_UNLOCKED': 'medal',
        'CHALLENGE_COMPLETED': 'check-circle'
    };
    return icons[type] || 'star';
}

// Load quick challenges
async function loadQuickChallenges() {
    try {
        const response = await fetch(`${API_URL}/challenges/user/my-challenges`, {
            credentials: 'include'
        });
        const data = await response.json();

        if (data.success) {
            const container = document.getElementById('quickChallenges');
            const availableChallenges = data.challenges.available.slice(0, 5);

            if (availableChallenges.length === 0) {
                container.innerHTML = '<p class="empty-state">No available challenges</p>';
                return;
            }

            container.innerHTML = availableChallenges.map(challenge => `
                <div class="challenge-quick-item">
                    <div class="challenge-quick-info">
                        <h4>${challenge.title}</h4>
                        <p>${challenge.points} points</p>
                    </div>
                    <button class="btn btn-primary" onclick="completeChallenge(${challenge.id})">
                        Complete
                    </button>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading quick challenges:', error);
    }
}

// Load challenges
async function loadChallenges() {
    try {
        const category = document.getElementById('categoryFilter')?.value || '';
        const difficulty = document.getElementById('difficultyFilter')?.value || '';

        const params = new URLSearchParams();
        if (category) params.append('category', category);
        if (difficulty) params.append('difficulty', difficulty);

        const response = await fetch(`${API_URL}/challenges?${params}`, {
            credentials: 'include'
        });
        const data = await response.json();

        if (data.success) {
            challenges = data.challenges;
            displayChallenges();

            // Load categories for filter
            await loadCategories();
        }
    } catch (error) {
        console.error('Error loading challenges:', error);
    }
}

// Display challenges
function displayChallenges() {
    const container = document.getElementById('challengesList');

    if (challenges.length === 0) {
        container.innerHTML = '<p class="empty-state">No challenges found</p>';
        return;
    }

    container.innerHTML = challenges.map(challenge => `
        <div class="challenge-card ${challenge.completed ? 'completed' : ''}">
            <div class="challenge-header">
                <div>
                    <h3 class="challenge-title">${challenge.title}</h3>
                    <span class="difficulty-badge ${challenge.difficulty}">${challenge.difficulty}</span>
                </div>
            </div>
            <p class="challenge-description">${challenge.description}</p>
            <div class="challenge-footer">
                <span class="challenge-points">${challenge.points} points</span>
                ${!challenge.completed && currentUser ?
                    `<button class="btn btn-success" onclick="completeChallenge(${challenge.id})">Complete</button>` :
                    ''
                }
            </div>
        </div>
    `).join('');
}

// Load categories
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/challenges/meta/categories`);
        const data = await response.json();

        if (data.success) {
            const select = document.getElementById('categoryFilter');
            if (select && select.options.length === 1) { // Only default option
                data.categories.forEach(cat => {
                    const option = document.createElement('option');
                    option.value = cat.category;
                    option.textContent = `${cat.category} (${cat.count})`;
                    select.appendChild(option);
                });
            }
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Complete challenge
async function completeChallenge(challengeId) {
    if (!currentUser) {
        showToast('Please login to complete challenges', 'error');
        openModal('login');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/challenges/${challengeId}/complete`, {
            method: 'POST',
            credentials: 'include'
        });
        const data = await response.json();

        if (data.success) {
            showToast(data.message, 'success');

            if (data.leveledUp) {
                showToast(`🎉 Level Up! You're now level ${data.level}!`, 'success');
            }

            // Reload current view
            if (currentView === 'dashboard') {
                await loadDashboard();
            } else {
                await loadChallenges();
            }

            // Update user info in navbar
            await checkAuth();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Error completing challenge:', error);
        showToast('Failed to complete challenge', 'error');
    }
}

// Load leaderboard
async function loadLeaderboard(period = 'all') {
    try {
        const endpoint = period === 'weekly' ? '/leaderboard/weekly' : '/leaderboard';
        const response = await fetch(`${API_URL}${endpoint}`);
        const data = await response.json();

        if (data.success) {
            leaderboard = data.leaderboard;
            displayLeaderboard();
        }
    } catch (error) {
        console.error('Error loading leaderboard:', error);
    }
}

// Display leaderboard
function displayLeaderboard() {
    const container = document.getElementById('leaderboardList');

    if (leaderboard.length === 0) {
        container.innerHTML = '<p class="empty-state">No leaderboard data</p>';
        return;
    }

    container.innerHTML = leaderboard.map(user => `
        <div class="leaderboard-item">
            <div class="rank ${user.rank <= 3 ? 'top3' : ''}">
                ${user.rank <= 3 ? ['🥇', '🥈', '🥉'][user.rank - 1] : user.rank}
            </div>
            <div class="leaderboard-avatar">
                <img src="${user.avatar_url || '/assets/default-avatar.png'}" alt="${user.display_name}">
            </div>
            <div class="leaderboard-info">
                <h4>${user.display_name || user.username}</h4>
                <p>Level ${user.level} • ${user.challenges_completed || 0} challenges</p>
            </div>
            <div class="leaderboard-stats">
                <div class="leaderboard-points">${user.total_points || user.weekly_points}</div>
                <div class="leaderboard-level">points</div>
            </div>
        </div>
    `).join('');
}

// Load achievements
async function loadAchievements() {
    try {
        const rarity = document.getElementById('rarityFilter')?.value || '';
        const params = new URLSearchParams();
        if (rarity) params.append('rarity', rarity);

        const response = await fetch(`${API_URL}/achievements?${params}`, {
            credentials: 'include'
        });
        const data = await response.json();

        if (data.success) {
            achievements = data.achievements;
            displayAchievements();
        }
    } catch (error) {
        console.error('Error loading achievements:', error);
    }
}

// Display achievements
function displayAchievements() {
    const container = document.getElementById('achievementsList');

    if (achievements.length === 0) {
        container.innerHTML = '<p class="empty-state">No achievements found</p>';
        return;
    }

    container.innerHTML = achievements.map(achievement => `
        <div class="achievement-card ${!achievement.unlocked ? 'locked' : ''}">
            <div class="achievement-icon">${achievement.icon}</div>
            <h3 class="achievement-name">${achievement.name}</h3>
            <p class="achievement-description">${achievement.description}</p>
            <span class="rarity-badge ${achievement.rarity}">${achievement.rarity}</span>
            ${achievement.unlocked ?
                `<p style="margin-top: 0.5rem; color: var(--success); font-weight: 600;">✓ Unlocked</p>` :
                `<p style="margin-top: 0.5rem; color: var(--gray);">🔒 Locked</p>`
            }
        </div>
    `).join('');
}

// Modal functions
function openModal(modalName) {
    const modal = document.getElementById(`${modalName}Modal`);
    if (modal) {
        modal.classList.add('active');
    }
}

function closeModal(modalName) {
    const modal = document.getElementById(`${modalName}Modal`);
    if (modal) {
        modal.classList.remove('active');
        // Clear error messages
        const errorEl = modal.querySelector('.error-message');
        if (errorEl) errorEl.classList.remove('active');
    }
}

// Show error
function showError(elementId, message) {
    const errorEl = document.getElementById(elementId);
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('active');
    }
}

// Show toast
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} active`;

    setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
}
