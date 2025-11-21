const { runAsync, getAsync, allAsync } = require('../database/db');

// Level calculation - experience needed for each level
const getExperienceForLevel = (level) => {
  return Math.floor(100 * Math.pow(1.5, level - 1));
};

// Calculate level from total experience
const calculateLevel = (experience) => {
  let level = 1;
  let expNeeded = 0;

  while (experience >= expNeeded) {
    level++;
    expNeeded += getExperienceForLevel(level);
  }

  return level - 1;
};

// Award points to a user
const awardPoints = async (userId, points, reason, challengeId = null) => {
  try {
    // Get current user data
    const user = await getAsync('SELECT * FROM users WHERE id = ?', [userId]);

    if (!user) {
      throw new Error('User not found');
    }

    const newTotalPoints = user.total_points + points;
    const newExperience = user.experience + points;
    const newLevel = calculateLevel(newExperience);

    // Update user points and level
    await runAsync(
      'UPDATE users SET total_points = ?, experience = ?, level = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newTotalPoints, newExperience, newLevel, userId]
    );

    // Log points in history
    await runAsync(
      'INSERT INTO points_history (user_id, points, reason, challenge_id) VALUES (?, ?, ?, ?)',
      [userId, points, reason, challengeId]
    );

    // Log activity
    await runAsync(
      'INSERT INTO activity_log (user_id, action_type, description, metadata) VALUES (?, ?, ?, ?)',
      [userId, 'POINTS_EARNED', reason, JSON.stringify({ points, challengeId })]
    );

    // Check if user leveled up
    const leveledUp = newLevel > user.level;

    if (leveledUp) {
      await runAsync(
        'INSERT INTO activity_log (user_id, action_type, description, metadata) VALUES (?, ?, ?, ?)',
        [userId, 'LEVEL_UP', `Reached level ${newLevel}!`, JSON.stringify({ level: newLevel })]
      );
    }

    // Check for new achievements
    await checkAndAwardAchievements(userId, newTotalPoints, newLevel);

    return {
      success: true,
      pointsAwarded: points,
      totalPoints: newTotalPoints,
      level: newLevel,
      leveledUp,
      previousLevel: user.level
    };
  } catch (err) {
    console.error('Error awarding points:', err);
    throw err;
  }
};

// Check and award achievements
const checkAndAwardAchievements = async (userId, totalPoints, level) => {
  try {
    // Get all achievements
    const achievements = await allAsync('SELECT * FROM achievements');

    // Get user's current achievements
    const userAchievements = await allAsync(
      'SELECT achievement_id FROM user_achievements WHERE user_id = ?',
      [userId]
    );

    const userAchievementIds = userAchievements.map(ua => ua.achievement_id);
    const newAchievements = [];

    for (const achievement of achievements) {
      // Skip if user already has this achievement
      if (userAchievementIds.includes(achievement.id)) {
        continue;
      }

      // Check if user qualifies for this achievement
      let qualifies = false;

      if (achievement.points_required <= totalPoints) {
        qualifies = true;
      }

      // Special achievement logic
      if (achievement.name === 'Newcomer' && !userAchievementIds.includes(achievement.id)) {
        qualifies = true;
      }

      if (achievement.name === 'First Victory') {
        const completedChallenges = await getAsync(
          'SELECT COUNT(*) as count FROM user_challenges WHERE user_id = ? AND completed = 1',
          [userId]
        );
        if (completedChallenges.count >= 1) qualifies = true;
      }

      if (achievement.name === 'Rising Star' && level >= 5) qualifies = true;
      if (achievement.name === 'Champion' && level >= 10) qualifies = true;
      if (achievement.name === 'Legend' && level >= 20) qualifies = true;

      if (qualifies) {
        // Award achievement
        await runAsync(
          'INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)',
          [userId, achievement.id]
        );

        newAchievements.push(achievement);

        // Log activity
        await runAsync(
          'INSERT INTO activity_log (user_id, action_type, description, metadata) VALUES (?, ?, ?, ?)',
          [userId, 'ACHIEVEMENT_UNLOCKED', `Unlocked achievement: ${achievement.name}`, JSON.stringify({ achievementId: achievement.id })]
        );
      }
    }

    return newAchievements;
  } catch (err) {
    console.error('Error checking achievements:', err);
    return [];
  }
};

// Get user progress
const getUserProgress = async (userId) => {
  try {
    const user = await getAsync('SELECT * FROM users WHERE id = ?', [userId]);

    if (!user) {
      throw new Error('User not found');
    }

    const currentLevel = user.level;
    const currentExp = user.experience;

    // Calculate experience for current level
    let expForCurrentLevel = 0;
    for (let i = 1; i < currentLevel; i++) {
      expForCurrentLevel += getExperienceForLevel(i);
    }

    const expInCurrentLevel = currentExp - expForCurrentLevel;
    const expNeededForNextLevel = getExperienceForLevel(currentLevel + 1);
    const progressPercent = (expInCurrentLevel / expNeededForNextLevel) * 100;

    return {
      level: currentLevel,
      totalExperience: currentExp,
      experienceInLevel: expInCurrentLevel,
      experienceNeeded: expNeededForNextLevel,
      progressPercent: Math.round(progressPercent),
      totalPoints: user.total_points
    };
  } catch (err) {
    console.error('Error getting user progress:', err);
    throw err;
  }
};

// Complete a challenge
const completeChallenge = async (userId, challengeId) => {
  try {
    // Check if challenge exists
    const challenge = await getAsync('SELECT * FROM challenges WHERE id = ? AND is_active = 1', [challengeId]);

    if (!challenge) {
      throw new Error('Challenge not found or inactive');
    }

    // Check if already completed
    const existing = await getAsync(
      'SELECT * FROM user_challenges WHERE user_id = ? AND challenge_id = ?',
      [userId, challengeId]
    );

    if (existing && existing.completed) {
      throw new Error('Challenge already completed');
    }

    // Mark as completed
    if (existing) {
      await runAsync(
        'UPDATE user_challenges SET completed = 1, completed_at = CURRENT_TIMESTAMP, points_earned = ? WHERE user_id = ? AND challenge_id = ?',
        [challenge.points, userId, challengeId]
      );
    } else {
      await runAsync(
        'INSERT INTO user_challenges (user_id, challenge_id, completed, completed_at, points_earned) VALUES (?, ?, 1, CURRENT_TIMESTAMP, ?)',
        [userId, challengeId, challenge.points]
      );
    }

    // Award points
    const result = await awardPoints(userId, challenge.points, `Completed challenge: ${challenge.title}`, challengeId);

    return {
      success: true,
      challenge,
      ...result
    };
  } catch (err) {
    console.error('Error completing challenge:', err);
    throw err;
  }
};

module.exports = {
  awardPoints,
  checkAndAwardAchievements,
  getUserProgress,
  completeChallenge,
  calculateLevel,
  getExperienceForLevel
};
