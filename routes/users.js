const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getAsync, allAsync, runAsync } = require('../database/db');
const { getUserProgress } = require('../utils/gamification');

// Get user profile
router.get('/:userId', async (req, res) => {
  try {
    const user = await getAsync(
      'SELECT id, username, display_name, avatar_url, bio, total_points, level, created_at FROM users WHERE id = ?',
      [req.params.userId]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user achievements
    const achievements = await allAsync(`
      SELECT a.*, ua.earned_at
      FROM user_achievements ua
      JOIN achievements a ON ua.achievement_id = a.id
      WHERE ua.user_id = ?
      ORDER BY ua.earned_at DESC
    `, [req.params.userId]);

    // Get completed challenges count
    const challengeStats = await getAsync(
      'SELECT COUNT(*) as completed FROM user_challenges WHERE user_id = ? AND completed = 1',
      [req.params.userId]
    );

    // Get recent activity
    const recentActivity = await allAsync(
      'SELECT * FROM activity_log WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      [req.params.userId]
    );

    // Get progress
    const progress = await getUserProgress(req.params.userId);

    res.json({
      success: true,
      user,
      achievements,
      stats: {
        challengesCompleted: challengeStats.completed,
        achievementsUnlocked: achievements.length
      },
      progress,
      recentActivity
    });
  } catch (err) {
    console.error('Error fetching user profile:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile',
      error: err.message
    });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { displayName, bio, avatarUrl } = req.body;
    const userId = req.user.id;

    await runAsync(
      'UPDATE users SET display_name = ?, bio = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [displayName, bio, avatarUrl, userId]
    );

    const updatedUser = await getAsync(
      'SELECT id, username, display_name, avatar_url, bio, total_points, level FROM users WHERE id = ?',
      [userId]
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (err) {
    console.error('Error updating profile:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: err.message
    });
  }
});

// Get user's points history
router.get('/:userId/points-history', async (req, res) => {
  try {
    const history = await allAsync(
      'SELECT * FROM points_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.params.userId]
    );

    res.json({
      success: true,
      history
    });
  } catch (err) {
    console.error('Error fetching points history:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch points history',
      error: err.message
    });
  }
});

// Get user's achievements
router.get('/:userId/achievements', async (req, res) => {
  try {
    const achievements = await allAsync(`
      SELECT a.*, ua.earned_at,
        CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END as unlocked
      FROM achievements a
      LEFT JOIN user_achievements ua ON a.id = ua.achievement_id AND ua.user_id = ?
      ORDER BY unlocked DESC, a.points_required ASC
    `, [req.params.userId]);

    res.json({
      success: true,
      achievements
    });
  } catch (err) {
    console.error('Error fetching achievements:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch achievements',
      error: err.message
    });
  }
});

module.exports = router;
