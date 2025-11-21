const express = require('express');
const router = express.Router();
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { getAsync, allAsync } = require('../database/db');
const { completeChallenge } = require('../utils/gamification');

// Get all challenges
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category, difficulty } = req.query;

    let query = 'SELECT * FROM challenges WHERE is_active = 1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (difficulty) {
      query += ' AND difficulty = ?';
      params.push(difficulty);
    }

    query += ' ORDER BY difficulty, points';

    const challenges = await allAsync(query, params);

    // If user is logged in, include completion status
    if (req.user) {
      const userChallenges = await allAsync(
        'SELECT challenge_id, completed, completed_at FROM user_challenges WHERE user_id = ?',
        [req.user.id]
      );

      const challengeMap = new Map(userChallenges.map(uc => [uc.challenge_id, uc]));

      challenges.forEach(challenge => {
        const userChallenge = challengeMap.get(challenge.id);
        challenge.completed = userChallenge ? userChallenge.completed : 0;
        challenge.completed_at = userChallenge ? userChallenge.completed_at : null;
      });
    }

    res.json({
      success: true,
      challenges
    });
  } catch (err) {
    console.error('Error fetching challenges:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch challenges',
      error: err.message
    });
  }
});

// Get single challenge
router.get('/:challengeId', optionalAuth, async (req, res) => {
  try {
    const challenge = await getAsync(
      'SELECT * FROM challenges WHERE id = ? AND is_active = 1',
      [req.params.challengeId]
    );

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: 'Challenge not found'
      });
    }

    // If user is logged in, include completion status
    if (req.user) {
      const userChallenge = await getAsync(
        'SELECT completed, completed_at FROM user_challenges WHERE user_id = ? AND challenge_id = ?',
        [req.user.id, req.params.challengeId]
      );

      challenge.completed = userChallenge ? userChallenge.completed : 0;
      challenge.completed_at = userChallenge ? userChallenge.completed_at : null;
    }

    res.json({
      success: true,
      challenge
    });
  } catch (err) {
    console.error('Error fetching challenge:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch challenge',
      error: err.message
    });
  }
});

// Complete a challenge
router.post('/:challengeId/complete', authenticateToken, async (req, res) => {
  try {
    const result = await completeChallenge(req.user.id, req.params.challengeId);

    res.json({
      success: true,
      message: `Challenge completed! You earned ${result.pointsAwarded} points!`,
      ...result
    });
  } catch (err) {
    console.error('Error completing challenge:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
});

// Get user's challenges
router.get('/user/my-challenges', authenticateToken, async (req, res) => {
  try {
    const challenges = await allAsync(`
      SELECT c.*, uc.completed, uc.completed_at, uc.points_earned
      FROM challenges c
      LEFT JOIN user_challenges uc ON c.id = uc.challenge_id AND uc.user_id = ?
      WHERE c.is_active = 1
      ORDER BY uc.completed ASC, c.difficulty, c.points
    `, [req.user.id]);

    const completed = challenges.filter(c => c.completed);
    const available = challenges.filter(c => !c.completed);

    res.json({
      success: true,
      challenges: {
        all: challenges,
        completed,
        available
      },
      stats: {
        total: challenges.length,
        completed: completed.length,
        available: available.length
      }
    });
  } catch (err) {
    console.error('Error fetching user challenges:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user challenges',
      error: err.message
    });
  }
});

// Get challenge categories
router.get('/meta/categories', async (req, res) => {
  try {
    const categories = await allAsync(
      'SELECT DISTINCT category, COUNT(*) as count FROM challenges WHERE is_active = 1 GROUP BY category'
    );

    res.json({
      success: true,
      categories
    });
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: err.message
    });
  }
});

module.exports = router;
