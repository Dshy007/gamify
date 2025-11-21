# 🎮 Gamify - Level Up Your Life

A comprehensive gamification platform featuring points, badges, leaderboards, challenges, and user progression. Built with Node.js, Express, and SQLite.

This project uses a git sync workflow from Claude Code → Git → Replit.

## 🔄 Git Sync Workflow

```
Claude Code → Git Repository → Replit
```

### How it Works

1. **Claude Code** makes changes and commits to git branches
2. **Git Repository** stores the code (GitHub/GitLab)
3. **Replit** automatically syncs from git to run the application

## 🚀 Setting Up Replit Git Sync

### Step 1: Connect Your Replit to This Repository

1. Go to [Replit](https://replit.com)
2. Click **"Create Repl"**
3. Select **"Import from GitHub"**
4. Enter your repository URL: `Dshy007/gamify`
5. Click **"Import from GitHub"**

### Step 2: Configure Auto-Sync in Replit

1. In your Replit project, click on **Tools** (left sidebar)
2. Click on **Git**
3. Ensure your branch is set to `claude/setup-git-sync-replit-01HzE5LgG1avRWKuyBbn7DAC` (or main branch)
4. Enable **"Auto-pull"** to automatically sync changes from git

### Step 3: Manual Git Pull in Replit

To manually pull changes from git in Replit:

1. Open the Shell in Replit
2. Run: `git pull origin <branch-name>`
3. Your Replit will now have the latest changes

## 📝 Development Workflow

### From Claude Code Side:

```bash
# 1. Make changes in Claude Code
# 2. Claude commits changes
git add .
git commit -m "Your commit message"

# 3. Push to git
git push -u origin claude/setup-git-sync-replit-01HzE5LgG1avRWKuyBbn7DAC
```

### From Replit Side:

```bash
# Pull latest changes
git pull origin claude/setup-git-sync-replit-01HzE5LgG1avRWKuyBbn7DAC

# Or if you've configured auto-pull, it happens automatically!
```

## ✨ Features

### User Management
- User registration and authentication with JWT
- User profiles with avatars and bios
- Experience points and leveling system
- Personal statistics dashboard

### Gamification Elements
- **Points System**: Earn points by completing challenges
- **Levels**: Progress through levels based on experience
- **Achievements**: Unlock badges by reaching milestones
- **Challenges**: Complete various tasks across different categories
- **Leaderboards**: Compete globally or by category

### Technical Features
- RESTful API architecture
- SQLite database with comprehensive schema
- Responsive single-page application
- Real-time progress tracking
- Beautiful gradient UI with animations

## 🏗️ Project Structure

```
gamify/
├── server.js                 # Express server entry point
├── package.json              # Dependencies
├── database/
│   ├── db.js                # Database setup and initialization
│   └── gamify.db            # SQLite database (auto-generated)
├── routes/
│   ├── auth.js              # Authentication endpoints
│   ├── users.js             # User management
│   ├── challenges.js        # Challenge management
│   ├── leaderboard.js       # Leaderboard endpoints
│   └── achievements.js      # Achievement management
├── middleware/
│   └── auth.js              # JWT authentication middleware
├── utils/
│   └── gamification.js      # Gamification logic (points, levels, etc.)
└── public/
    ├── index.html           # Main application
    ├── css/
    │   └── styles.css       # Application styles
    ├── js/
    │   └── app.js           # Frontend JavaScript
    └── assets/              # Static assets
```

## 🚀 Getting Started

### Local Development

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Open your browser and navigate to:
```
http://localhost:3000
```

### Environment Variables

Create a `.env` file (optional, defaults are provided):

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-secret-key-change-this
DATABASE_PATH=./database/gamify.db
```

## 🔧 Replit Configuration

This project includes a `.replit` configuration file that automatically:
- Installs dependencies
- Starts the server
- Configures the environment

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/:userId` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/:userId/points-history` - Get points history
- `GET /api/users/:userId/achievements` - Get user achievements

### Challenges
- `GET /api/challenges` - Get all challenges
- `GET /api/challenges/:id` - Get single challenge
- `POST /api/challenges/:id/complete` - Complete a challenge
- `GET /api/challenges/user/my-challenges` - Get user's challenges
- `GET /api/challenges/meta/categories` - Get challenge categories

### Leaderboard
- `GET /api/leaderboard` - Get global leaderboard
- `GET /api/leaderboard/rank/:userId` - Get user's rank
- `GET /api/leaderboard/weekly` - Get weekly leaderboard
- `GET /api/leaderboard/category/:category` - Get category leaderboard

### Achievements
- `GET /api/achievements` - Get all achievements
- `GET /api/achievements/rarities` - Get achievement rarities
- `GET /api/achievements/recent` - Get recently unlocked achievements

## 🎮 Default Content

The application comes pre-loaded with:
- **10 Challenges** across various categories (Getting Started, Engagement, Progress, etc.)
- **10 Achievements** with different rarity levels (Common to Legendary)
- **Progressive leveling system** with exponential XP requirements

## 📚 Additional Resources

- [Replit Git Documentation](https://docs.replit.com/programming-ide/using-git-on-replit)
- [GitHub Sync with Replit](https://docs.replit.com/programming-ide/using-git-on-replit/using-github-with-replit)

## 🎯 Quick Start for Replit

1. Import this repository to Replit
2. Click "Run" - dependencies will install automatically
3. Open the application in the Replit webview
4. Register a new account and start earning points!

## 🔄 Development Workflow with Git Sync

1. Make changes in Claude Code
2. Claude commits and pushes to git branch
3. Pull changes in Replit (or enable auto-sync)
4. Application restarts automatically

---

**Note**: Make sure you've connected your GitHub/Git account to Replit for seamless integration.

## 📝 License

MIT License - Feel free to use this project for learning and development!
