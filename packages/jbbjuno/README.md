# jbbjuno (the command)

The `juno` CLI with a new sticker. Every real command, a few cheeky shortcuts, and a just-ask mode.

Not on npm yet. From a clone of [the repository](https://github.com/codecustard/jbbjuno):

```bash
npm install --prefix packages/jbbjuno
npm i -g ./packages/jbbjuno
```

## Three ways to use it

**1. The regular commands.** Anything `juno` understands is passed straight through.

```bash
jbbjuno emulator start
jbbjuno hosting deploy
```

**2. Shortcuts.** Fixed phrases. No AI. Each one is exactly one real command.

| Say this               | It runs                  |
| ---------------------- | ------------------------ |
| `jbbjuno make werk`    | `juno emulator start`    |
| `jbbjuno no more werk` | `juno emulator stop`     |
| `jbbjuno ship it`      | `juno hosting deploy`    |
| `jbbjuno ship brain`   | `juno functions publish` |
| `jbbjuno wat`          | `juno status`            |
| `jbbjuno who dis`      | `juno whoami`            |
| `jbbjuno let me in`    | `juno login`             |
| `jbbjuno open sesame`  | `juno open`              |
| `jbbjuno save game`    | `juno snapshot create`   |

`jbbjuno shortcuts` prints this list.

**3. Just ask.** Anything else goes to a model, which answers with one real command. You see it. You approve it. Then it runs.

```
$ jbbjuno pls put my site online
To the internet with it.

I would run:  jbbjuno hosting deploy
Because:      You want the site live.

This one changes or removes things. Type "yes" to run it:
```

## Plugging in the AI

Optional. Without it, layers 1 and 2 work exactly the same. Set one of:

| You have               | Set                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| An Anthropic API key   | `ANTHROPIC_API_KEY` (model: `JBBJUNO_MODEL`, default `claude-haiku-5-5`)                     |
| An OpenAI-style key    | `OPENAI_API_KEY` and `JBBJUNO_MODEL` (optional `OPENAI_BASE_URL`)                            |
| Ollama on your machine | Nothing. It is found at `OLLAMA_HOST` or `127.0.0.1:11434`. `JBBJUNO_MODEL` picks the model. |

`JBBJUNO_AI=off` turns the layer off. `JBBJUNO_AI=anthropic`, `openai` or `ollama` forces one.

## What the AI can and cannot do

- **It only suggests.** Nothing runs until you say so. Deploys, deletes, restores, upgrades and stops need the whole word `yes`.
- **It picks from a fixed list.** One real `juno` command and a short list of flags. `juno run` is never suggested, because it runs arbitrary scripts.
- **No keyboard, no run.** In CI or a pipe, the suggestion is printed and nothing else happens.
- **What is sent:** your sentence and the list of commands. No files, no config, no environment.
- **It can be wrong.** Read the command before you approve it.

## What stays the same

This wraps `@junobuild/cli` (pinned to the version the command list was taken from). Help text and messages still say "juno". The config file is still `juno.config.ts`.

Part of [jbbjuno](https://github.com/codecustard/jbbjuno), an unofficial community fork of [Juno](https://github.com/junobuild/juno). MIT.
