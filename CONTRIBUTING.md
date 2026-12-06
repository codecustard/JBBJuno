# Contributing to jbbjuno

Thank you for your interest in contributing to **jbbjuno**, an unofficial, best-effort community fork of [Juno](https://github.com/junobuild/juno). Upstream is deprecated and no longer maintained, so fixes land here.

What helps most: bug reports, dependency bumps, fixes, and documentation that helps the next person. New features and anything that needs a team are out of scope.

## How to Start?

If you’re unsure where to begin:

- Look through the [open issues](https://github.com/codecustard/jbbjuno/issues).
- Open an issue and describe what you want to do. Replies are best effort.

---

## 🚀 How to Contribute

### 1. **Report Bugs or Suggest Fixes**

- Search [existing issues](https://github.com/codecustard/jbbjuno/issues) to avoid duplicates.
- Open an **Issue** for bugs or ideas.

### 2. **Set Up Your Environment**

Follow [HACKING.md](HACKING.md) for setup instructions.

### 3. **Make Your Changes**

#### 🔹 **Git Commands for Branch Workflow**

```bash
# Step 1: Sync your local main branch
git checkout main
git pull upstream main  # Assuming 'upstream' points to codecustard/jbbjuno

# Step 2: Create a new branch (use descriptive names)
git checkout -b fix/login-bug      # For bug fixes
git checkout -b build/bump-deps    # For dependency bumps

# Step 3: Make changes, then commit
git add .
git commit -m "fix: resolve login timeout issue"

# Step 4: Push to your fork (replace 'origin' with your fork)
git push -u origin fix/login-bug
```

### 4. **Test Your Changes**

- Run tests locally (see `HACKING.md`).
- Verify functionality.

### 5. **Run Checks**

Before pushing your branch and creating a PR, ensure your code passes
formatting, linting, and type checks by running:

```bash
npm run check:all
```

The command-line wrappers in `packages/` have their own tests:

```bash
npm test --prefix packages/jbbjuno
```

### 6. **Submit a Pull Request (PR)**

1. Go to [jbbjuno’s Pull Requests](https://github.com/codecustard/jbbjuno/pulls) and click "New PR".
2. Select **your fork/branch** as the source.
3. Follow the PR template (if any) and:
   - Link related issues (e.g., `Closes #123`).
   - Add screenshots for UI changes.

---

## ❓ Need Help?

Open an [issue](https://github.com/codecustard/jbbjuno/issues). There is no chat, support line or email for this fork.

For how Juno itself works, the upstream [documentation](https://juno.build) is still the best reference.
