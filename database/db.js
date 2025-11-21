const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'gamify.db');

// Ensure database directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('✓ Connected to SQLite database');
  }
});

// Promisify database operations
const runAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

const getAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const allAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Initialize database schema
const initialize = async () => {
  try {
    // Users table
    await runAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        display_name TEXT,
        avatar_url TEXT DEFAULT '/assets/default-avatar.png',
        bio TEXT,
        total_points INTEGER DEFAULT 0,
        level INTEGER DEFAULT 1,
        experience INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Challenges table
    await runAsync(`
      CREATE TABLE IF NOT EXISTS challenges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        points INTEGER DEFAULT 0,
        difficulty TEXT DEFAULT 'medium',
        category TEXT,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // User challenges (tracking completion)
    await runAsync(`
      CREATE TABLE IF NOT EXISTS user_challenges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        challenge_id INTEGER NOT NULL,
        completed BOOLEAN DEFAULT 0,
        completed_at DATETIME,
        points_earned INTEGER DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (challenge_id) REFERENCES challenges(id),
        UNIQUE(user_id, challenge_id)
      )
    `);

    // Achievements/Badges table
    await runAsync(`
      CREATE TABLE IF NOT EXISTS achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        description TEXT,
        icon TEXT,
        points_required INTEGER DEFAULT 0,
        rarity TEXT DEFAULT 'common',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // User achievements
    await runAsync(`
      CREATE TABLE IF NOT EXISTS user_achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        achievement_id INTEGER NOT NULL,
        earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (achievement_id) REFERENCES achievements(id),
        UNIQUE(user_id, achievement_id)
      )
    `);

    // Points history table
    await runAsync(`
      CREATE TABLE IF NOT EXISTS points_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        points INTEGER NOT NULL,
        reason TEXT,
        challenge_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (challenge_id) REFERENCES challenges(id)
      )
    `);

    // Activity log
    await runAsync(`
      CREATE TABLE IF NOT EXISTS activity_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        action_type TEXT NOT NULL,
        description TEXT,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    console.log('✓ Database schema initialized');

    // Seed initial data
    await seedInitialData();

    return true;
  } catch (err) {
    console.error('Error initializing database:', err);
    throw err;
  }
};

// Seed initial data
const seedInitialData = async () => {
  try {
    // Check if we already have data
    const challengeCount = await getAsync('SELECT COUNT(*) as count FROM challenges');

    if (challengeCount.count === 0) {
      console.log('Seeding initial challenges...');

      const challenges = [
        { title: 'First Steps', description: 'Complete your first challenge', points: 10, difficulty: 'easy', category: 'Getting Started' },
        { title: 'Daily Login', description: 'Log in for 7 consecutive days', points: 50, difficulty: 'easy', category: 'Engagement' },
        { title: 'Point Collector', description: 'Earn your first 100 points', points: 25, difficulty: 'medium', category: 'Progress' },
        { title: 'Achievement Hunter', description: 'Unlock 5 achievements', points: 75, difficulty: 'medium', category: 'Achievements' },
        { title: 'Level Up!', description: 'Reach level 5', points: 100, difficulty: 'medium', category: 'Progress' },
        { title: 'Social Butterfly', description: 'Connect with 10 other users', points: 50, difficulty: 'easy', category: 'Social' },
        { title: 'Challenge Master', description: 'Complete 20 challenges', points: 150, difficulty: 'hard', category: 'Challenges' },
        { title: 'Top Performer', description: 'Reach the top 10 on the leaderboard', points: 200, difficulty: 'hard', category: 'Competition' },
        { title: 'Streak Master', description: 'Maintain a 30-day streak', points: 250, difficulty: 'hard', category: 'Engagement' },
        { title: 'Explorer', description: 'Complete challenges in all categories', points: 125, difficulty: 'medium', category: 'Exploration' }
      ];

      for (const challenge of challenges) {
        await runAsync(
          'INSERT INTO challenges (title, description, points, difficulty, category) VALUES (?, ?, ?, ?, ?)',
          [challenge.title, challenge.description, challenge.points, challenge.difficulty, challenge.category]
        );
      }
    }

    const achievementCount = await getAsync('SELECT COUNT(*) as count FROM achievements');

    if (achievementCount.count === 0) {
      console.log('Seeding initial achievements...');

      const achievements = [
        { name: 'Newcomer', description: 'Join the platform', icon: '🎉', points_required: 0, rarity: 'common' },
        { name: 'Bronze Collector', description: 'Earn 100 points', icon: '🥉', points_required: 100, rarity: 'common' },
        { name: 'Silver Collector', description: 'Earn 500 points', icon: '🥈', points_required: 500, rarity: 'uncommon' },
        { name: 'Gold Collector', description: 'Earn 1000 points', icon: '🥇', points_required: 1000, rarity: 'rare' },
        { name: 'Platinum Collector', description: 'Earn 5000 points', icon: '💎', points_required: 5000, rarity: 'epic' },
        { name: 'First Victory', description: 'Complete your first challenge', icon: '⭐', points_required: 10, rarity: 'common' },
        { name: 'Rising Star', description: 'Reach level 5', icon: '🌟', points_required: 250, rarity: 'uncommon' },
        { name: 'Champion', description: 'Reach level 10', icon: '🏆', points_required: 1000, rarity: 'rare' },
        { name: 'Legend', description: 'Reach level 20', icon: '👑', points_required: 5000, rarity: 'legendary' },
        { name: 'Early Bird', description: 'Complete a challenge before 9 AM', icon: '🌅', points_required: 0, rarity: 'uncommon' }
      ];

      for (const achievement of achievements) {
        await runAsync(
          'INSERT INTO achievements (name, description, icon, points_required, rarity) VALUES (?, ?, ?, ?, ?)',
          [achievement.name, achievement.description, achievement.icon, achievement.points_required, achievement.rarity]
        );
      }
    }

    console.log('✓ Initial data seeded');
  } catch (err) {
    console.error('Error seeding data:', err);
  }
};

module.exports = {
  db,
  runAsync,
  getAsync,
  allAsync,
  initialize
};
