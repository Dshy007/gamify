const express = require('express');
const router = express.Router();
const { allAsync, getAsync } = require('../database/db');

// Get global leaderboard
router.get('/', async (req, res) => {
  try {
    const { limit = 100, offset = 0 } = req.query;

    const leaderboard = await allAsync(`
      SELECT
        id,
        username,
        display_name,
        avatar_url,
        total_points,
        level,
        (SELECT COUNT(*) FROM user_challenges WHERE user_id = users.id AND completed = 1) as challenges_completed,
        (SELECT COUNT(*) FROM user_achievements WHERE user_id = users.id) as achievements_count
      FROM users
      ORDER BY total_points DESC, level DESC
      LIMIT ? OFFSET ?
    `, [parseInt(limit), parseInt(offset)]);

    // Add rank to each user
    leaderboard.forEach((user, index) => {
      user.rank = parseInt(offset) + index + 1;
    });

    // Get total user count
    const totalUsers = await getAsync('SELECT COUNT(*) as count FROM users');

    res.json({
      success: true,
      leaderboard,
      pagination: {
        total: totalUsers.count,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (err) {
    console.error('Error fetching leaderboard:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaderboard',
      error: err.message
    });
  }
});

// Get user's rank
router.get('/rank/:userId', async (req, res) => {
  try {
    const user = await getAsync('SELECT total_points FROM users WHERE id = ?', [req.params.userId]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const rankInfo = await getAsync(`
      SELECT COUNT(*) + 1 as rank
      FROM users
      WHERE total_points > ?
    `, [user.total_points]);

    const totalUsers = await getAsync('SELECT COUNT(*) as count FROM users');

    res.json({
      success: true,
      rank: rankInfo.rank,
      totalUsers: totalUsers.count,
      percentile: Math.round((1 - (rankInfo.rank / totalUsers.count)) * 100)
    });
  } catch (err) {
    console.error('Error fetching user rank:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user rank',
      error: err.message
    });
  }
});

// Get leaderboard by category
router.get('/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { limit = 50 } = req.query;

    // Get top performers in specific category
    const leaderboard = await allAsync(`
      SELECT
        u.id,
        u.username,
        u.display_name,
        u.avatar_url,
        u.level,
        COUNT(DISTINCT uc.challenge_id) as category_challenges_completed,
        SUM(uc.points_earned) as category_points
      FROM users u
      JOIN user_challenges uc ON u.id = uc.user_id
      JOIN challenges c ON uc.challenge_id = c.id
      WHERE c.category = ? AND uc.completed = 1
      GROUP BY u.id
      ORDER BY category_points DESC, category_challenges_completed DESC
      LIMIT ?
    `, [category, parseInt(limit)]);

    // Add rank
    leaderboard.forEach((user, index) => {
      user.rank = index + 1;
    });

    res.json({
      success: true,
      category,
      leaderboard
    });
  } catch (err) {
    console.error('Error fetching category leaderboard:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category leaderboard',
      error: err.message
    });
  }
});

// Get weekly leaderboard
router.get('/weekly', async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const weeklyLeaderboard = await allAsync(`
      SELECT
        u.id,
        u.username,
        u.display_name,
        u.avatar_url,
        u.level,
        SUM(ph.points) as weekly_points
      FROM users u
      JOIN points_history ph ON u.id = ph.user_id
      WHERE ph.created_at >= datetime('now', '-7 days')
      GROUP BY u.id
      ORDER BY weekly_points DESC
      LIMIT ?
    `, [parseInt(limit)]);

    // Add rank
    weeklyLeaderboard.forEach((user, index) => {
      user.rank = index + 1;
    });

    res.json({
      success: true,
      period: 'weekly',
      leaderboard: weeklyLeaderboard
    });
  } catch (err) {
    console.error('Error fetching weekly leaderboard:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch weekly leaderboard',
      error: err.message
    });
  }
});

module.exports = router;
