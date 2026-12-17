---
title: 'Introducing RectPop, an Open Source Floating UI Library for Unity'
excerpt: 'How RectPop uses a RectTransform and a Canvas to position reusable tooltips, popovers, and context menus in Unity.'
date: '2025-01-05'
readTime: '4 min'
---

# RectPop

https://github.com/hashiiiii/RectPop

See the README for the details. I’ve also put together a [Japanese version of the documentation](https://github.com/hashiiiii/RectPop/blob/main/README_JA.md).

# Update: February 10, 2025

As of v2.0.0, I’ve removed the built-in implementations for **R3** and **UniRx**. I didn’t like the idea of making people take on other open source dependencies just to use RectPop. I’ve kept the integration examples for both libraries, so you can use those as a starting point if you want to integrate either one yourself.

# Update: January 20, 2025

Version 1.1.0 added support for **R3** and **UniRx**. Previously, the only way to handle events was to register callbacks with C# events. With this release, you could write this instead:

```csharp
FooObservable.Subscribe(DoSomething).AddTo(disposable);
```

An editor extension enabled the R3 and UniRx features dynamically. When it detected either library in the project, it resolved the assembly references and set the appropriate scripting define symbols. There was nothing extra for the user to configure.

# Why I built it

At some point in game development, you’re bound to need a tooltip, popover, or context menu. Think of the tooltips in Minecraft, for example.

https://minecraft.wiki/w/Tooltip

Here’s a situation I run into a lot: **the exact UI I want already exists, but it’s tied so closely to one screen that I can’t reuse it anywhere else.** Turning an existing GameObject into a Prefab in the Unity Editor is easy. Things get a little trickier when you want to:

- Reuse a single instance.
- Keep the implementation loosely coupled.
- Support multiple screen resolutions.

One of the first Unity APIs that comes to mind is [Transform.SetParent](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Transform.SetParent.html). But if you build around that, each object still needs a reference to the floating UI. That doesn’t quite meet the requirements. In my experience, sooner or later someone gets fed up and writes a loosely coupled, event-driven solution.

I decided to tackle that problem by releasing a reusable implementation as an open source library called **RectPop**.

# How it works

Pass in an object with a `RectTransform` and the `Canvas` it sits on. RectPop returns the settings you need to display the floating UI.

That’s really the whole job: **take a `RectTransform` and a `Canvas` and work out how to position the floating UI**. As I mentioned earlier, building the tooltip or popover itself in the Unity Editor is straightforward, so I left that part out of the library.

Apply the result to your Prefab and the floating UI appears in the right position and orientation. There are a few different placement modes, which I’ll get to in a moment.

![RectPop positioning floating UI next to different target objects](/images/zenn/bc7a0e34eaef86/positions.gif)

You can find the [example project on GitHub](https://github.com/hashiiiii/RectPop/tree/main/Assets/RectPop/Examples). Clone the repository and give it a try.

# Features

## Reuse floating UI across screens

The quickest way to see how this works is to look at the two scripts behind the demo:

https://github.com/hashiiiii/RectPop/blob/main/Assets/RectPop/Examples/Sources/Example02Request.cs

https://github.com/hashiiiii/RectPop/blob/main/Assets/RectPop/Examples/Sources/Example02Result.cs

## Keep the UI inside the visible area

Applying the calculated result keeps the floating UI on screen in most cases. RectPop also provides a method to apply the result:

https://github.com/hashiiiii/RectPop/blob/d3b9677035305370e21ac6dfa50156307ed45192/Assets/RectPop/Sources/Runtime/PopHandler.cs#L48

## Use any Canvas render mode

RectPop supports all three values of `Canvas.RenderMode`: `ScreenSpaceOverlay`, `ScreenSpaceCamera`, and `WorldSpace`.

## Choose how the UI floats

You can choose from three placement modes.

https://github.com/hashiiiii/RectPop/blob/main/README.md#mode

You can also specify an offset from the reference point.

## Support multiple resolutions

Here’s the GIF from the top of the README.

![The same floating UI staying aligned with different objects as the screen resolution changes](/images/zenn/bc7a0e34eaef86/resolutions.gif)

This example displays a single floating UI over a variety of base objects. RectPop converts between coordinate systems as part of the calculation, so the UI stays in place even when the resolution changes.

# Wrapping up

That’s it!

I’d start by cloning the repository, running the examples, and following along in the source. It’s a small module, so it should be pretty easy to trace. (I’m glad I just barely met my goal of getting this out before the first day back at work. It’s 11:28 p.m. on January 5, 2025.)

It’d be a little lonely if nobody saw it… If it catches your interest, a star on [GitHub](https://github.com/hashiiiii/RectPop) would make my day.
