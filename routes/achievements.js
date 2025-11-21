const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middleware/auth');
const { getAsync, allAsync } = require('../database/db');

// Get all achievements
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { rarity } = req.query;

    let query = 'SELECT * FROM achievements';
    const params = [];

    if (rarity) {
      query += ' WHERE rarity = ?';
      params.push(rarity);
    }

    query += ' ORDER BY points_required ASC';

    const achievements = await allAsync(query, params);

    // If user is logged in, mark which achievements they have
    if (req.user) {
      const userAchievements = await allAsync(
        'SELECT achievement_id, earned_at FROM user_achievements WHERE user_id = ?',
        [req.user.id]
      );

      const achievementMap = new Map(userAchievements.map(ua => [ua.achievement_id, ua]));

      achievements.forEach(achievement => {
        const userAchievement = achievementMap.get(achievement.id);
        achievement.unlocked = !!userAchievement;
        achievement.earned_at = userAchievement ? userAchievement.earned_at : null;
      });
    } else {
      achievements.forEach(achievement => {
        achievement.unlocked = false;
        achievement.earned_at = null;
      });
    }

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

// Get achievement rarities
router.get('/rarities', async (req, res) => {
  try {
    const rarities = await allAsync(`
      SELECT rarity, COUNT(*) as count
      FROM achievements
      GROUP BY rarity
      ORDER BY
        CASE rarity
          WHEN 'common' THEN 1
          WHEN 'uncommon' THEN 2
          WHEN 'rare' THEN 3
          WHEN 'epic' THEN 4
          WHEN 'legendary' THEN 5
        END
    `);

    res.json({
      success: true,
      rarities
    });
  } catch (err) {
    console.error('Error fetching rarities:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch rarities',
      error: err.message
    });
  }
});

// Get recent achievements unlocked globally
router.get('/recent', async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const recentAchievements = await allAsync(`
      SELECT
        ua.earned_at,
        u.username,
        u.display_name,
        u.avatar_url,
        a.name,
        a.description,
        a.icon,
        a.rarity
      FROM user_achievements ua
      JOIN users u ON ua.user_id = u.id
      JOIN achievements a ON ua.achievement_id = a.id
      ORDER BY ua.earned_at DESC
      LIMIT ?
    `, [parseInt(limit)]);

    res.json({
      success: true,
      recentAchievements
    });
  } catch (err) {
    console.error('Error fetching recent achievements:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent achievements',
      error: err.message
    });
  }
});

module.exports = router;
