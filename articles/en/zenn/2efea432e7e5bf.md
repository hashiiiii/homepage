---
title: I built PrefabLens to review UnityYAML assets on GitHub
excerpt: >-
  I made three open source tools that show what changed in a Unity asset, down
  to individual components, fields, and object references.
date: '2026-07-18'
readTime: 9 min
---

# PrefabLens is available as a prerelease

:::message
I’m building PrefabLens for engineers and for designers who work in Unity. I suspect most people reading Zenn are engineers, so if you think this looks useful, I’d love it if you’d pass it along to the designers you work with.
:::

https://github.com/hashiiiii/PrefabLens

It’s quicker to show you. Here’s a demo of each tool.

**Chrome extension**

![Reviewing a Unity asset diff in GitHub’s Files changed tab with the PrefabLens Chrome extension](/images/zenn/2efea432e7e5bf/extension-01.webp)

**Unity plugin**

![Selecting an asset and inspecting its changes inside the Unity Editor](/images/zenn/2efea432e7e5bf/editor-01.webp)

**CLI**

![The PrefabLens command-line tool displaying changes in a tree](/images/zenn/2efea432e7e5bf/cli-01.webp)

Unity stores many of its assets, including prefabs, in `UnityYAML`, a subset of YAML. PrefabLens is a set of tools that make the diffs readable. The name might suggest it’s just for `.prefab` files, but you can use it with any UnityYAML asset.

One feature I’m particularly happy with is how PrefabLens handles object references. UnityYAML stores them as `fileID` and `guid` values. PrefabLens can look them up using the [GitHub Trees API](https://docs.github.com/en/rest/git/trees?apiVersion=2026-03-10#get-a-tree), the [GitHub GraphQL API](https://docs.github.com/en/graphql), and other sources, so you can see what they point to right in the diff.

There’s also an [interactive demo](https://hashiiiii.github.io/PrefabLens/) if you’d like to try it out.

The full release is still a little way off. I pushed a lot of code out in a hurry during the Fable 5 frenzy, so I want to refactor parts of the design and tune performance before I ship it. One of the bigger items still on my list is support for GitHub Enterprise Server (GHES). For now, PrefabLens only supports `github.com`.

:::message
If you run into a bug, I’d appreciate a report on GitHub Issues.
:::

# Why I built it

## Reviewing `.prefab` and `.unity` files is painful

Ever opened the Files changed tab on GitHub, caught a glimpse of UnityYAML, and quietly closed it again?

![Scrolling through a raw UnityYAML diff in GitHub’s Files changed tab](/images/zenn/2efea432e7e5bf/github-diff.webp)

GitHub shows the raw UnityYAML diff, which takes a lot of work to review. Other important files, including those with the `.asset` extension, have the same problem. I bet plenty of us have missed a change in one of those and regretted it later.

Every reference from one object to another uses a `fileID` and a `guid`. To follow a reference by hand, you have to go looking through `.meta` files. Often the target hasn’t changed at all, so it won’t even appear in Files changed. That makes it hard to do a proper review in that tab alone. You usually end up doing something like this.

- Fetch the feature branch.
- Check it out with `git switch` or `git checkout`.
- Open the Unity Editor.
- Look through the Hierarchy and Inspector.

That’s a lot of trouble to go to when **all you get to see is HEAD, with no diff against the base branch**. It’s tempting to take a quick look, decide it seems about right, and call that a review.

Here’s the same diff in PrefabLens.

![PrefabLens showing the changed objects, components, and fields for the same diff](/images/zenn/2efea432e7e5bf/prefablens-diff.webp)

## It’s easy to break `.prefab` and `.unity` files

As far as I know, Unity has no built-in way to see a semantic diff of a prefab or scene. A stray click in the editor can detach a component or flip a field from true to false. I suspect some teams still do things the hard way, keeping a copy of `Foo.prefab` called `Foo-old.prefab` and comparing the two by eye after each edit to catch unintended changes.

### Engineers and designers both edit `.prefab` and `.unity` files

On a lot of projects, designers build the prefabs and scenes, and engineers come along later to make small adjustments. When the two groups don’t know enough about each other’s work, it’s easy to end up with surprises.

- A component someone attached on purpose has disappeared.
- RaycastTarget has flipped from true to false or vice versa.
- Something’s gone wrong somewhere around a LayoutGroup.

Mistakes like these can cause friction between designers and engineers.

## What might help?

I started kicking around three ideas.

- Could I make UnityYAML diffs a little easier for humans to read?
- Could anyone on the team check their changes right in the Unity Editor?
- And since it’s the age of AI, could I get a model to spot changes that look like trouble?

# What I built

Those three ideas became the Chrome extension, the Unity plugin, and the CLI, respectively.

All three share a single diff engine I wrote in Zig. The CLI runs as a native binary, the Chrome extension runs the engine as WebAssembly (WASM), and the Unity plugin launches the CLI as a child process. That’s why all three give you the same diff.

## Chrome extension

I spent a lot of time making the diff look familiar to Unity users. I stuck as closely as I could to the `Hierarchy × Inspector` layout so you can see the object tree, the components attached to each object, and changes to individual fields at a glance.

Install the extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/dlhnalbfkikchkfedfneiimadommcnip), then sign in to GitHub from a page like Files changed. It uses GitHub’s [device flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow), so you can skip generating and pasting in a personal access token.

Click **Sign in with GitHub**.

![The Sign in with GitHub button in PrefabLens](/images/zenn/2efea432e7e5bf/device-flow-01.webp)

Click **Continue**.

![GitHub asking you to confirm the account to use](/images/zenn/2efea432e7e5bf/device-flow-03.webp)

The eight-character code should already be filled in. Click **Continue** again. If the field is empty, you’ll find the code back on the page where you clicked **Sign in with GitHub**.

![The device verification form with the code filled in](/images/zenn/2efea432e7e5bf/device-flow-02.webp)

Click **Authorize** and you’re done.

![GitHub asking for authorization](/images/zenn/2efea432e7e5bf/device-flow-04.webp)

![GitHub confirming that the device is connected](/images/zenn/2efea432e7e5bf/device-flow-05.webp)

I chose the device flow because I wanted people outside engineering to use PrefabLens, too. I didn’t want anyone to give up halfway through setup.

As I mentioned earlier, the diff engine runs as WASM. All the processing happens in your browser. I don’t run a server for the extension. It only talks to `github.com` and `api.github.com`, and it stores the OAuth access token only in `chrome.storage.local`. I wanted people to feel comfortable using the extension at work.

## Unity plugin

Open `Window > PrefabLens`. On the left, you’ll see the UnityYAML assets that differ from the ref you chose as the base. Select an asset to see its semantic diff on the right.

![The asset list and the selected asset’s semantic diff in the PrefabLens window](/images/zenn/2efea432e7e5bf/editor-01.webp)

The part I cared most about was letting you use any ref as the base, whether it’s a branch, a tag, or a commit. Remember the problem of staring at HEAD and trying to guess what changed? Now you can leave your feature branch checked out and compare it with the base branch inside Unity. You can retire `Foo-old.prefab`, too.

Install the plugin via OpenUPM or add its Git URL in Package Manager, then open the PrefabLens window. The list refreshes whenever the window regains focus, so after editing a prefab, just click back into the window. The plugin resolves references through the local `AssetDatabase` and displays paths relative to the project, just like the Chrome extension.

I designed the plugin for a quick check before you commit. It’s easy to change something by accident in the editor. Before sending a change out for review, I want to be able to ask myself, “Did I accidentally remove a component? Did I change RaycastTarget?” I think one of the easiest ways to avoid friction between designers and engineers is to give whoever made the change a chance to catch mistakes before a reviewer does.

## CLI

The CLI is a single binary written in Zig. You can install it with Homebrew, Scoop, or mise.

```sh
brew install hashiiiii/tap/prefablens
```

I put a fair bit of thought into the command-line arguments. You can just type `prefablens`[^1] and get a tree showing every change between HEAD and your working tree. I also tried to make it easy to mix and match refs and paths.

```sh
prefablens                                # HEAD vs working tree (全変更ファイル)
prefablens main                           # main vs working tree
prefablens HEAD~1 HEAD Assets/Foo.prefab  # ref 同士で 1 ファイルだけ
prefablens before.prefab after.prefab     # 2 ファイル比較
```

In addition to the tree view for human readers, the CLI supports `--json` and `--html`. I added those options so you can feed the diff into an AI review pipeline or automate checks in a pre-commit hook or CI job.

```sh
prefablens --json main | claude -p "意図しない変更が混ざっていないか確認して"
```

Honestly, I haven’t measured how well this works for AI reviews. But since PrefabLens can return the diff with object references already resolved, it should waste fewer tokens than having a model chase down `.meta` files or feeding it raw UnityYAML.

I’ve documented the exit codes so scripts can rely on them. You get 0 on success, 1 for a runtime error, and 2 for a usage error.

Add `--open` to generate a self-contained HTML report and open it in your browser.

![Generating and opening a PrefabLens HTML report from the terminal](/images/zenn/2efea432e7e5bf/open.gif)

The whole report fits in a single file with no external assets. You can save it as a CI artifact or send it straight to someone else.

![Opening the standalone report after sharing it](/images/zenn/2efea432e7e5bf/pass.gif)

# Wrapping up

That’s how the pain of reviewing UnityYAML led me to build a Chrome extension, a Unity plugin, and a CLI.

I’m planning to write a separate post about the technical details.

This is still a prerelease, so expect a few rough edges. If you’ve been struggling to review Unity assets, I’d love for you to give PrefabLens a try. Feedback and GitHub issues are welcome.

[^1]: I considered shorter names like `pls`, but I figured anyone who wanted a shortcut could set up an alias. I went with the more self-explanatory name.
