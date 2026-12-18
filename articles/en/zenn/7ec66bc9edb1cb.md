---
title: A year-end detour into context engineering
excerpt: >-
  When should I use a subagent, a skill, or a slash command? And why not just
  put everything in CLAUDE.md? Context engineering helped me make sense of the
  choices.
date: '2025-12-15'
readTime: 10 min
---

# How I got here

I had no intention of learning about context engineering. I’d planned to write something along the lines of *A year-end check-in on Claude Code*. (I’ll probably still write that one. Probably…)

I was working my way through the official Claude Code docs, catching up on all the latest buzzwords.

- [Subagents](https://code.claude.com/docs/ja/sub-agents)
- [Agent Skills](https://code.claude.com/docs/ja/skills)
- [Slash commands](https://code.claude.com/docs/en/slash-commands)

After one pass through the docs, I still couldn’t tell when to reach for each one.

Whatever task I had in mind, a subagent seemed like a good fit. Then again, so did a slash command. And wouldn’t life be easier if I just put everything in `CLAUDE.md` where I could find it all in one place?

Things finally started to click when I got my head around **context engineering**. If you’ve been going around in the same circles, I hope this post gives you an “Oh, I get it now” moment, too.

# Context engineering

## Tokens and tokenization

Let’s start with tokens. If you use Claude Code, you’ve probably seen the token count in the bottom right corner.

![The token count in the corner of Claude Code](/images/zenn/7ec66bc9edb1cb/token.webp)

A token is **the smallest unit a large language model (LLM) processes**. To get a feel for what one token looks like, let’s try an online tokenizer.

https://platform.openai.com/tokenizer

I’m using OpenAI’s own tokenizer here.

![OpenAI’s tokenizer showing each token of a Japanese prompt in a different color](/images/zenn/7ec66bc9edb1cb/tokenizer-4o-jp.webp)

See the rainbow of colors in the text at the bottom? Each patch of color marks one token. The tokenizer splits my handle, `hashiiiii`, into three tokens (`hash`, `ii`, and `iii`).

I skipped over what a tokenizer actually is. It’s the part that breaks the text you give it into tokens. There are open source tokenizers, too.

https://github.com/google/sentencepiece

When you send text to Claude, for example, it uses a tokenizer as part of inference. I won’t go into that process here, but I found this explanation especially clear.

https://bentoml.com/llm/llm-inference-basics/how-does-llm-inference-work

Back to the screenshot and that observation about my handle.

> The tokenizer splits my handle, `hashiiiii`, into three tokens (`hash`, `ii`, and `iii`).

Looking at that split, I doubt there’s much point in **trying to pin down exactly how much text makes up one token**. Sometimes it’s **a word**, sometimes it’s **a single character**, and sometimes the tokenizer seems to **pick a chunk like `iii` and call it a token**.

Let’s try a different prompt and look at this from another angle.

### Patterns in tokenization

Compare these two examples.

**GPT-4o and GPT-4o mini with Japanese text**

Here’s the screenshot from earlier.

![Character and token counts for the Japanese text](/images/zenn/7ec66bc9edb1cb/tokenizer-4o-jp.webp)

**GPT-4o and GPT-4o mini with English text**

This time I translated the same passage into English and fed it to the tokenizer.

![Character and token counts for the English translation](/images/zenn/7ec66bc9edb1cb/tokenizer-4o-en.webp)

Two things stand out when you compare the results.

- The English version has more characters.
- The Japanese version has more tokens.

Why does it work out that way? The tokenizer has a lot to do with it.

https://towardsdatascience.com/why-openais-api-is-more-expensive-for-non-english-languages-553da4a1eecc/

This article does a fantastic job of explaining why. I’ll draw on it for the next couple of sections.

#### How many bytes does a character take?

![How ASCII characters and other Unicode characters are represented in bytes](/images/zenn/7ec66bc9edb1cb/ascii-unicode.webp)

`Unicode` covers all the characters we use in **Japanese** and **English**.

The difference in size shows up when we encode those Unicode characters as a sequence of bytes in `UTF-8`. A basic **English** letter takes one byte. A typical **Japanese** character takes three.

#### The tokenizer looks at sequences of bytes

Let’s compare how the tokenizer handles `Hello World` in Japanese and English. Here’s the Japanese version first.

![The bytes and token boundaries for the Japanese equivalent of Hello World](/images/zenn/7ec66bc9edb1cb/hello-world-ja.webp)

And here’s the English one.

![The bytes and token boundaries for Hello World in English](/images/zenn/7ec66bc9edb1cb/hello-world-en.webp)

What the tokenizer sees is a sequence of bytes. The words and characters we see on the screen don’t necessarily line up with the boundaries it picks. Many Japanese characters take three times as many bytes to represent as English letters do. That’s one reason **Japanese text tends to use more tokens overall**.

Take `世`. That’s a single character, but the tokenizer counts it as two tokens. When it takes three bytes to represent one character, a token boundary can fall right in the middle.

Now look at `こんにちは`. It takes 15 bytes, yet the whole thing fits into one token. Tokenizers are statistical models, and they’re constantly being refined to treat common words like this as a single token.

> Of course, different factors, such as the fact that GPT models are not trained equally on multilingual texts, influence tokenization.

As the article points out, the byte count is only part of the story. Other factors apparently include how much less training data the models get in languages other than English.

### Where Japanese is at a disadvantage

I’m only comparing Japanese with English here. As we’ve seen, it’s easy to run up a higher token count in Japanese.

Take the cost. If you’re using a metered API that charges by the token, that difference hits you directly.

https://platform.claude.com/docs/ja/about-claude/pricing

The thought of paying, say, twice as much just for writing in Japanese is pretty rough…

If I’m going to use the API, I’ll probably have to stick to English. A flat-rate service seems like a good option if I’d rather not have to think about it[^1].

https://docs.github.com/ja/copilot/concepts/billing/individual-plans#github-copilot-pro

Those extra tokens also put Japanese at a disadvantage when it comes to context engineering. We’ll get to why that is in a minute. For now, just keep the difference in token counts in mind.

## Context and the context window

It’s easier to explain context once you know what a context window is, so I’ll cover the two together.

https://platform.claude.com/docs/ja/build-with-claude/context-windows

The Claude docs explain this really well. If you have the time, I’d recommend reading that page. If you’re in a hurry, I’ll pull out the main points here.

The size of the context window is **the maximum number of tokens an LLM can take into account at once**. It varies by model. For Claude Sonnet 4.5, for example, it’s 200,000 tokens[^2].

I think the diagram from the docs makes this a lot easier to picture.

![The Claude documentation’s diagram of input and output tokens accumulating over three turns within a fixed context window](/images/zenn/7ec66bc9edb1cb/context-window.webp)

The space between the two dashed lines is the context window. So where in the diagram would you point if I asked you to show me the context?

Look at the Input and Output blocks in **Turn 1**. Input is the user’s prompt, including any images they attached. Output is what the LLM generated[^3].

The size of the context here is **the total number of tokens in the input and output**, shown by the orange and gray rectangles together.

Now look at **Turn 3**. See how the bottom gets cut off? That’s what happens when you keep talking to the model and the conversation outgrows the context window.

The model can’t keep going with all that context. Claude Code, for example, **automatically compacts the context** when this happens[^4].

## What happens as the context grows?

https://research.trychroma.com/context-rot

![How accurately different models reproduce a string of repeated words as the input gets longer](/images/zenn/7ec66bc9edb1cb/repeated-words-performance.webp)

For this experiment, the researchers repeated a word many times, slipped in a different word, and asked the LLM to reproduce the input exactly. The graph shows how the output compared with the original.

Imagine giving the model “apple apple apple **apples** apple apple …” and checking what came back.

The vertical axis shows the normalized Levenshtein distance. Here it tells us how closely the output matched the input. For a quick explanation, see the section titled **What is Levenshtein distance?** in the article below.

https://note.com/noa813/n/nb7ffd5a8f5e9

The horizontal axis shows the length of the input in tokens.

I’ll let the researchers sum up what they found.

> Through our experiments, we demonstrate that LLMs do not maintain consistent performance across input lengths. Even on tasks as simple as non-lexical retrieval or text replication, we see increasing non-uniformity in performance as input length grows.

In short, **an LLM’s performance varies with the length of the input**. You can also see a trend in the graph. As the context gets longer, performance tends to drop.

That brings me back to the question I wanted to answer.

## What is context engineering?

https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents

> Context engineering vs. prompt engineering

That section of the article nails it. I’d recommend reading at least that much for yourself, but here’s my take on it.

Context engineering means figuring out which tokens will best help the model with the task at hand, then revisiting that choice as the conversation goes on.

You’ve probably heard of prompt engineering, the practice of writing and structuring instructions to get the best possible result. As I see it, prompt engineering fits entirely within context engineering.

I think we used to focus on the prompt right in front of us. If I get one shot at this, how do I make it count?

Now we’re having conversations with LLMs that run for many turns over long stretches of time. Each prompt still matters, but we also have to ask how to manage the entire context so the conversation stays productive from one turn to the next.

![Prompt engineering focuses on the prompt, while context engineering also accounts for history, memory, tools, and other inputs](/images/zenn/7ec66bc9edb1cb/context-engineering.webp)

As the diagram shows, you get to shape that context through the prompt, the conversation history, memory files like Claude’s `CLAUDE.md`, and tools like MCP and subagents. All of it comes into play.

Given what we’ve covered, how would you write a memory file like `CLAUDE.md`?

I used to write mine in Japanese. I’m definitely switching to English. I also used to cram in every last detail for fear of leaving something out. Now I think I should keep that file as simple as I can and load the details into context only when the model needs them. Take another look at [subagents](https://code.claude.com/docs/ja/sub-agents) with that in mind. I think you’ll be itching to use them.

# What I took away

Here’s the short version.

- A **token** is the smallest unit an LLM processes. Japanese tends to take more tokens than English.
- The **context window** sets the upper limit on how many tokens the model can take into account at once. Go over it and compaction kicks in, which is a pain when you lose information you still need.
- As the **context** grows, the model’s performance tends to drop.
- **Context engineering** is about choosing the tokens the model needs and keeping that selection relevant as the conversation evolves.

That’s the distinction that finally clicked for me. With prompt engineering, I’m asking, “How do I make this one shot count?” With context engineering, I’m asking, “How do I keep getting good results over the whole conversation?”

If the mood strikes me, I’ll write a follow-up with concrete examples of how I’d put these ideas to work with the different features in Claude Code.

[^1]: I subscribe to both Claude Pro and GitHub Copilot Pro.
[^2]: Apparently, some of the biggest customers get a context window of one million tokens…
[^3]: Many recent models support extended thinking, which makes the actual picture a bit more complicated. I used this diagram to keep things simple. See the section on context windows with extended thinking in the original docs.
[^4]: As things stand, compaction often drops information I still need.
