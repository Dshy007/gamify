# Gamify Project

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

## 🔧 Replit Configuration

This project includes a `.replit` configuration file that tells Replit how to run your application.

## 📚 Additional Resources

- [Replit Git Documentation](https://docs.replit.com/programming-ide/using-git-on-replit)
- [GitHub Sync with Replit](https://docs.replit.com/programming-ide/using-git-on-replit/using-github-with-replit)

## 🎯 Quick Start

1. Make changes in Claude Code
2. Claude pushes to git branch
3. Pull changes in Replit (or auto-sync)
4. Run your application in Replit

---

**Note**: Make sure you've connected your GitHub/Git account to Replit for seamless integration.
