---
title: 'Building PrefabLens to Review UnityYAML Assets on GitHub'
excerpt: 'I built a Chrome extension, a Unity plugin, and a CLI that turn raw UnityYAML diffs into changes you can read in a Hierarchy and Inspector view.'
date: '2026-07-18'
readTime: '7 min'
---

# PrefabLens is out in prerelease

:::message
I’m building this for designers who work in Unity as much as for engineers. I suspect most people reading this on Zenn are engineers, so if it looks useful, I’d love it if you passed it along to the designers on your team.
:::

https://github.com/hashiiiii/PrefabLens

It’s easier to show you than to explain, so here’s a demo of each tool.

**Chrome extension**

![Reviewing a Unity asset diff in GitHub’s Files changed tab with the PrefabLens Chrome extension](/images/zenn/2efea432e7e5bf/extension-01.gif)

**Unity plugin**

![Selecting an asset and inspecting its changes inside the Unity Editor](/images/zenn/2efea432e7e5bf/editor-01.gif)

**CLI**

![The PrefabLens command-line tool displaying changes in a tree](/images/zenn/2efea432e7e5bf/cli-01.webp)

Unity stores many of its assets, including Prefabs, in `UnityYAML`, a subset of YAML. PrefabLens is a set of tools that makes diffs in that format readable. Despite the name, it works with UnityYAML assets in general, not just `.prefab` files.

One feature I’m particularly happy with is how it handles object references. UnityYAML identifies objects by `fileID` and `guid`. PrefabLens can resolve those references using the [GitHub Trees API](https://docs.github.com/en/rest/git/trees?apiVersion=2026-03-10#get-a-tree), the [GitHub GraphQL API](https://docs.github.com/en/graphql), and other sources before it displays the diff.

There’s also an [interactive demo](https://prefablens.hashiiiii.workers.dev/) if you want to play around with it.

The stable release is still a little way off. I got a lot done during the Fable 5 frenzy, and I want to go back and refactor parts of the design and tune performance before I call it stable. One of the bigger outstanding items is GitHub Enterprise Server (GHES) support. For now, the extension only works on `github.com`.

:::message
If you find a bug, I’d appreciate it if you [opened an issue on GitHub](https://github.com/hashiiiii/PrefabLens/issues).
:::

# Why I built this

## Reviewing .prefab and .unity files is painful

Have you ever opened the **Files changed** tab on GitHub, spotted a wall of UnityYAML, and quietly closed the tab again?

![Scrolling through a raw UnityYAML diff in GitHub’s Files changed tab](/images/zenn/2efea432e7e5bf/github-diff.gif)

That’s how GitHub presents the diff, and reviewing it takes a lot of work. The same goes for other important files like `.asset`. I suspect I’m not the only one who’s missed a change in there and regretted it later.

All the references between objects are `fileID` and `guid` values. Tracking one down by hand often means opening a `.meta` file. The referenced asset frequently hasn’t changed at all, so you can’t do much of a review from **Files changed** alone. In practice, I’d usually end up doing this:

- Fetch the feature branch.
- Switch to it (or check it out).
- Launch the Unity Editor.
- Look through the Hierarchy and Inspector.

That’s a lot of trouble to go to, and even then **you’re just looking at HEAD, not a diff against the base branch**. It’s easy to end up approving a change because everything *looks* about right.

Here’s the very same diff in PrefabLens:

![PrefabLens showing the changed objects, components, and fields for the same diff](/images/zenn/2efea432e7e5bf/prefablens-diff.webp)

## It’s easy to break .prefab and .unity files

As far as I know, Unity doesn’t have a built-in way to review changes to a Prefab or Scene in terms of the objects and components involved. When you’re working in a GUI, it’s surprisingly easy to remove a component or flip a Boolean field by accident. Some teams probably still make a copy of `Foo.prefab` called `Foo-old.prefab` and compare the two by eye afterward to see if anything else changed.

### Engineers aren’t the only ones editing these files

On many projects, designers build the Prefabs and Scenes, then engineers come in and make small adjustments. When the two groups don’t know much about each other’s work, accidents like these are common:

- A component someone attached for a reason has disappeared.
- `RaycastTarget` has flipped from true to false or vice versa.
- Something’s gone wrong somewhere around a `LayoutGroup`.

That can cause friction between people in different roles.

## A few ideas

I started wondering what it would take to make things better:

- Could we make UnityYAML diffs a little easier for humans to read?
- Could everyone, regardless of role, check their changes right in the Unity Editor?
- And since it’s the age of AI, could we get an AI to flag suspicious changes?

# What I made

Those three ideas became the Chrome extension, the Unity plugin, and the CLI, respectively.

There’s only one diff engine, a core written in Zig. The CLI runs it as a native binary, the Chrome extension runs it as WebAssembly, and the Unity plugin runs the CLI as a child process. That’s why you see the same diff no matter which tool you use.

## Chrome extension

I spent a lot of time making the interface feel familiar to Unity users. The layout is as close to **Hierarchy × Inspector** as I could make it, so you can see the object tree, the attached components, and the changes to each field at a glance.

To get started, install the extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/dlhnalbfkikchkfedfneiimadommcnip) and sign in to GitHub from a page like **Files changed**. I used GitHub’s [device flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow), so there’s no personal access token to generate and paste in.

Click **Sign in with GitHub**.

![The Sign in with GitHub button in PrefabLens](/images/zenn/2efea432e7e5bf/device-flow-01.webp)

Click **Continue**.

![GitHub asking you to confirm the account to use](/images/zenn/2efea432e7e5bf/device-flow-03.webp)

The eight-character code should be filled in automatically. Click **Continue** again. If the field is empty, you’ll find the code back on the page where you clicked **Sign in with GitHub**.

![The device verification form with the code filled in](/images/zenn/2efea432e7e5bf/device-flow-02.webp)

Click **Authorize** and you’re done.

![GitHub asking for authorization](/images/zenn/2efea432e7e5bf/device-flow-04.webp)
![GitHub confirming that the device is connected](/images/zenn/2efea432e7e5bf/device-flow-05.webp)

I chose the device flow because I wanted people who aren’t engineers to use the extension too. The fewer places to get stuck during setup, the better.

As I mentioned earlier, the diff engine runs as WebAssembly, so all the processing happens in the browser. I don’t run a server for the extension. It talks only to `github.com` and `api.github.com`, and the OAuth access token stays in `chrome.storage.local`. I made those choices with people who’d want to use it at work in mind.

## Unity plugin

Open `Window > PrefabLens`. On the left you’ll see the UnityYAML assets that differ from the base ref. On the right you’ll see the semantic diff for the asset you’ve selected.

![The asset list and the selected asset’s semantic diff in the PrefabLens window](/images/zenn/2efea432e7e5bf/editor-01.gif)

The feature I cared most about was letting you pick **any ref as the base**: a branch, a tag, or a commit. Remember the problem with just looking at HEAD? Now you can stay on the feature branch and compare it with the base branch right inside Unity. You can retire `Foo-old.prefab` too.

Install the plugin through OpenUPM or add its Git URL in Package Manager, then open the window. It refreshes automatically when it regains focus. Edit a Prefab, click back into the window, and the list is up to date. The plugin resolves references through the local `AssetDatabase` and shows project-relative paths, just like the Chrome extension.

I had a pre-commit self-check in mind when I built this. GUI edits often have side effects. Before you commit, take a look: did a component get removed? Did `RaycastTarget` change? I think the best way to avoid friction between roles is to give the person who made the change a chance to spot it before someone else has to point it out in review.

## CLI

The CLI is a single binary written in Zig. You can install it with Homebrew, Scoop, or mise.

```bash
brew install hashiiiii/tap/prefablens
```

I put a fair bit of thought into the arguments. Just type `prefablens`[^1] and you’ll get a tree of all the changes between HEAD and the working tree. I also wanted combinations of refs and paths to read naturally.

[^1]: I considered shorter command names like `pls`, but anyone can set up an alias, so I went with the more obvious name.

```bash
prefablens                                # HEAD vs. working tree, all changed files
prefablens main                           # main vs. working tree
prefablens HEAD~1 HEAD Assets/Foo.prefab  # One file between two refs
prefablens before.prefab after.prefab     # Compare two files
```

Besides the tree view for humans, there are `--json` and `--html` output options. I wanted to make it easy to feed the results into an AI review pipeline or run the tool automatically in a pre-commit hook or CI.

```bash
prefablens --json main | claude -p "Check the diff for unintended changes."
```

To be honest, I haven’t measured how well this works for AI review. But since PrefabLens can return the object references already resolved, it should waste fewer tokens than asking a model to follow `.meta` files or feeding it raw UnityYAML.

The CLI also has a documented exit code contract for scripts: `0` for success, `1` for a runtime error, and `2` for a usage error.

Pass `--open` to generate a self-contained HTML report and open it in your browser.

![Generating and opening a PrefabLens HTML report from the terminal](/images/zenn/2efea432e7e5bf/open.gif)

The whole report is one file with no external assets. You can save it as a CI artifact or just send it to someone.

![Opening the standalone report after sharing it](/images/zenn/2efea432e7e5bf/pass.gif)

# Wrapping up

Reviewing UnityYAML was painful enough that I built three tools for it: a Chrome extension, a Unity plugin, and a CLI.

I’m planning to write a separate post about the technical details.

It’s still a prerelease, so there are some rough edges. If you’ve been struggling to review Unity assets, I’d love for you to give it a try. Feedback and issues are very welcome.
