---
title: I built RectPop to make floating UI easier in Unity
excerpt: >-
  My new open source library handles positioning for tooltips, popovers, and
  context menus across different screen resolutions.
date: '2025-01-05'
readTime: 4 min
---

# RectPop

https://github.com/hashiiiii/RectPop

The README covers the details. I’ve also put together [a Japanese version](https://github.com/hashiiiii/RectPop/blob/main/README_JA.md) if you’d prefer to read that.

# Update, February 10, 2025

I removed built-in support for **R3** and **UniRx** in v2.0.0. I felt that having to pull in other open source libraries just to use RectPop made it harder to get started. I left the examples in place to show you how to integrate either library yourself.

# Update, January 20, 2025

With v1.1.0, you can now use RectPop with **R3** and **UniRx**.

Previously you had to use callbacks for C# events. Now you can also write code like this.

```cs
FooObservable.Subscribe(DoSomething).AddTo(disposable);
```

An editor extension enables the R3 and UniRx features on demand. When it finds either library in your project, it resolves the assembly references and sets the scripting define symbols for you. There’s nothing to configure by hand.

# Why I built it

If you make games, sooner or later you’ll need a tooltip, a popover, or a context menu. Here’s what I mean, using Minecraft as an example.

https://ja.minecraft.wiki/w/%E3%83%84%E3%83%BC%E3%83%AB%E3%83%81%E3%83%83%E3%83%97

Here’s a familiar problem. **Someone’s already built exactly the tooltip you want, but it’s so tightly coupled to another part of the UI that you can’t reuse it.** Turning an existing GameObject into a prefab is easy in the Unity Editor. Sharing it across the game gets trickier once you factor in a few common requirements.

- Reuse a single instance.
- Keep the pieces loosely coupled.
- Support multiple screen resolutions.

You might think of reaching for Unity’s [Transform.SetParent](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Transform.SetParent.html). The trouble is that each object would still need a reference to the floating UI. That only gets us partway there. In my experience, sooner or later someone loses patience and writes a loosely coupled, event-driven version.

I wanted a reusable solution, so I built **RectPop** and released it as open source.

# How it works

Pass RectPop any object with a `RectTransform` along with the `Canvas` it’s on. RectPop returns the settings you need to display the floating UI.

That’s all RectPop does with the `RectTransform` and `Canvas`. It works out the placement. Building the tooltip or popover itself is easy enough in the Unity Editor, so I left that part up to you.

Apply the result to your prefab and the floating UI should pop up in the right place, facing the right way. There are a few display modes to choose from, which I’ll get to in a moment.

![RectPop positioning floating UI next to different target objects](/images/zenn/bc7a0e34eaef86/positions.webp)

You’ll find [the code for this demo here](https://github.com/hashiiiii/RectPop/tree/main/Assets/RectPop/Examples). Use `git clone` to grab a copy and try it out.

# Features

## Reuse the same floating UI

The quickest way to see how this works is to look at the code behind that demo.

https://github.com/hashiiiii/RectPop/blob/main/Assets/RectPop/Examples/Sources/Example02Request.cs

https://github.com/hashiiiii/RectPop/blob/main/Assets/RectPop/Examples/Sources/Example02Result.cs

## Keep the UI on screen

Applying the calculated settings to your floating UI keeps it on screen in most cases. RectPop also provides a method that applies them for you.

https://github.com/hashiiiii/RectPop/blob/d3b9677035305370e21ac6dfa50156307ed45192/Assets/RectPop/Sources/Runtime/PopHandler.cs#L48

## Support for every render mode

RectPop works with all three values of `Canvas.RenderMode` (`ScreenSpaceOverlay`, `ScreenSpaceCamera`, and `WorldSpace`).

## Positioning options

The README shows the three available modes.

https://github.com/hashiiiii/RectPop/blob/main/README_JA.md#%E3%83%A2%E3%83%BC%E3%83%89

You can also offset the floating UI from its anchor point.

## Support for multiple resolutions

Here’s the GIF from the top of the README.

![The same floating UI staying aligned with different objects as the screen resolution changes](/images/zenn/bc7a0e34eaef86/resolutions.webp)

Notice how the same floating UI appears over several different objects. RectPop converts the coordinates as part of the calculation, so the UI stays in place even as the resolution changes.

# Wrapping up

That’s about it.

I’d start by cloning the repository, running the examples, and following along in the source. It’s a small library, so it should be easy to trace what’s going on.

(I wanted to get this out before going back to work. Glad I made it, if only just. January 5, 2025, 23:28.)

I’d be a little sad if nobody ever saw this… So if it catches your interest, it’d make my day if you clicked `Star` on GitHub.
