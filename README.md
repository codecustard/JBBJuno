<h1 align="center">jbbjuno</h1>

<p align="center">
  <strong>Would you like to keep using Juno after its maintainers moved on?<br />Then you will love this fork, because that is exactly what it is for.</strong>
</p>

<p align="center">
  <a href="https://github.com/codecustard/jbbjuno"><img src="https://img.shields.io/github/last-commit/codecustard/jbbjuno/main?commit&style=flat-square" alt="Last Commit" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT License" /></a>
  <a href="https://github.com/junobuild/juno"><img src="https://img.shields.io/badge/fork%20of-junobuild%2Fjuno-lightgrey?style=flat-square" alt="Fork of junobuild/juno" /></a>
</p>

> [!IMPORTANT]
> **Please read this first. It will save you time.**
>
> - This is an **unofficial community fork** of [junobuild/juno](https://github.com/junobuild/juno). It is not affiliated with or endorsed by the Juno team.
> - Upstream has marked Juno **deprecated and no longer maintained**, and advises against new projects on it. For anything you cannot afford to lose, that advice still stands.
> - This fork is kept going on a **best-effort** basis: keep the code building, keep the README useful, fix what we can. No roadmap. No promises.
> - The hosted Console, the docs site, the npm packages and the Docker images all belong to upstream. This fork does not control them. See [What still works](#-what-still-works).

Thank you for being here. Whether you have a Juno project already running or you just want to learn how it works, everything below is written so you can get going today.

## ⭐️ What is Juno?

Juno is a platform for hosting static websites, building web applications, and running serverless functions, with the privacy and control of self-hosting.

Each project runs in its own WASM container (a "Satellite") that you own and control. Think **Vercel + Firebase + self-hosting** in one place.

What you get, with the upstream docs for each:

- 🔑 Authentication [[Docs](https://juno.build/docs/build/authentication)]
- 📦 Datastore [[Docs](https://juno.build/docs/build/datastore)]
- 📂 File Storage [[Docs](https://juno.build/docs/build/storage)]
- 🌐 Hosting [[Docs](https://juno.build/docs/build/hosting)]
- ⚙️ Serverless Functions [[Docs](https://juno.build/docs/build/functions)]
- 📊 Analytics [[Docs](https://juno.build/docs/build/analytics)]
- 👀 Monitoring [[Docs](https://juno.build/docs/management/monitoring)]
- 💾 Snapshots [[Docs](https://juno.build/docs/management/snapshots)]

<br />

![A screenshot of the Juno Console](./src/frontend/static/images/console_screenshot.png)

<br />

## 🎓 The complete "use Juno today" walkthrough

Five short steps. You can stop after any of them and still have learned something useful.

### 1. Scaffold a project

```bash
# with npm
npm create juno@latest
# with pnpm
pnpm create juno
# with yarn
yarn create juno
```

### 2. Run everything locally

You do not need an account to try Juno. The [emulator](https://github.com/junobuild/juno-docker) gives you a full production-like environment on your own machine, using Docker or Podman.

```bash
npm i -g @junobuild/cli
juno emulator start
```

More detail → [Local development docs](https://juno.build/docs/guides/local-development)

### 3. Store your first document

```typescript
// Initialize Juno
import { initSatellite } from '@junobuild/core';
await initSatellite();

// Store data
import { setDoc } from '@junobuild/core';
await setDoc({
	collection: 'posts',
	doc: {
		key: 'my-post',
		data: { title: 'Hello Juno!' }
	}
});
```

### 4. Write a serverless function

In TypeScript or Rust, deployed to your own container.

**TypeScript:**

```typescript
import { j } from '@junobuild/schema';
import { defineQuery } from '@junobuild/functions';

export const hello = defineQuery({
	args: j.strictObject({
		name: j.string()
	}),
	handler: ({ data }) => {
		return { message: `Hello, ${data.name}!` };
	}
});
```

**Rust:**

```rust
#[ic_cdk::query]
fn hello(name: String) -> String {
    format!("Hello, {}!", name)
}
```

### 5. Deploy

```bash
# Deploy your frontend
juno hosting deploy

# Deploy your serverless functions
juno functions publish
```

Or wire it into GitHub Actions → [CI/CD guide](https://juno.build/docs/guides/github-actions)

## 🧭 What still works

An honest map, so you know what you are standing on.

| Piece                                     | Who runs it | What that means for you                                                                                                    |
| ----------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| This repository (Console, modules, tests) | This fork   | Code stays here under MIT. You can read it, build it and run it locally.                                                   |
| Your existing Satellites                  | You         | They are your containers. Upstream going quiet does not hand them to anyone else.                                          |
| Docs at [juno.build](https://juno.build)  | Upstream    | Still the best reference. The source is in [junobuild/docs](https://github.com/junobuild/docs) if the site ever goes away. |
| Hosted Console                            | Upstream    | May change or close without notice. Do not assume new sign-ups keep working.                                               |
| `@junobuild/*` npm packages and CLI       | Upstream    | Published versions should stay installable. Do not count on new releases.                                                  |
| Emulator Docker images                    | Upstream    | Same story: existing images should keep working. Do not count on updates.                                                  |

If something in this table is out of date, please open an issue. That is one of the most helpful things you can do here.

## 🛠️ Run this repository locally

Would you like to see how the Console and the modules work under the hood? You need [Node.js](https://nodejs.org/en), [Rust and Cargo](https://doc.rust-lang.org/cargo/getting-started/installation.html), and Docker.

```bash
git clone https://github.com/codecustard/jbbjuno
cd jbbjuno
npm run bootstrap:ci
```

Then, in two terminals:

```bash
# 1. the local emulator
npm run emulator

# 2. the Console front-end
npm run dev
```

Both support live reload. Building the modules, the extra tools they need, and testing with a sample app are covered in [HACKING.md](HACKING.md).

## 🤝 How this fork is looked after

- **Goal:** the code keeps building and this page keeps telling the truth.
- **Welcome:** bug reports, dependency bumps, fixes, and docs that help the next person.
- **Not planned:** new features, a hosted service, or anything that needs a team.
- **Still active upstream?** If the original maintainers pick Juno back up, use theirs. This fork will say so at the top.

## 💁‍♂️ Links & resources

- [Guides & Examples](https://juno.build/docs/category/guides-and-examples) for step-by-step tutorials and sample code.
- [Documentation](https://juno.build) for everything in depth.
- [Showcase](https://juno.build/showcase) for live projects built with Juno.
- [HACKING.md](HACKING.md) for developing Juno itself.
- [Upstream repository](https://github.com/junobuild/juno) for history, issues and releases.

## 🙏 Credits & license

Juno was created by [David Dal Busco](https://github.com/peterpeterparker) and the Juno contributors. Every good idea in this codebase is theirs, and we are grateful for it.

Released under the [MIT License](./LICENSE), same as upstream. The original copyright notice stays in place.

Thank you for reading all the way to the end. You are awesome, and we hope this helps you build something today.
