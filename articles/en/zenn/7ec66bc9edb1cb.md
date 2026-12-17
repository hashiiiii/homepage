---
title: 'What I Learned About Context Engineering at Year’s End'
excerpt: 'Why not put everything in CLAUDE.md? A closer look at tokens, context windows, and what happens to a model’s performance as a conversation grows.'
date: '2025-12-15'
readTime: '8 min'
---

# How I got here

I didn’t set out to learn about context engineering. I was going to write something along the lines of *A Year-End Check-In on Claude Code*. (I’ll probably still write that one. Probably…)

I was working my way through the official Claude Code docs, trying to catch up on a few terms that seemed to be everywhere:

- [Subagents](https://code.claude.com/docs/en/sub-agents)
- [Agent Skills](https://code.claude.com/docs/en/skills)
- [Slash commands](https://code.claude.com/docs/en/slash-commands)

After my first pass, I still couldn’t quite explain when I’d reach for one over the others.

Give me a task and I could make a case for using a subagent. Then again, a slash command might work just as well. Come to think of it, wouldn’t life be easier if I just put everything in `CLAUDE.md` and kept it all in one place?

What finally cleared that up for me was understanding the idea behind **context engineering**. If you’ve been going around in the same circles, I hope something here clicks for you too.

# Context engineering

## Tokens and tokenization

Let’s start with tokens. In Claude Code, for example, you’ll see a count down near the bottom right:

![The token count in the corner of Claude Code](/images/zenn/7ec66bc9edb1cb/token.webp)

A token is **the smallest unit an LLM processes**. To get a feel for what one token looks like, let’s try OpenAI’s tokenizer in the browser.

https://platform.openai.com/tokenizer

![OpenAI’s tokenizer showing each token of a Japanese prompt in a different color](/images/zenn/7ec66bc9edb1cb/tokenizer-4o-jp.webp)

See the rainbow of colors across the text near the bottom? Each colored segment is a token. My handle, `hashiiiii`, for example, comes out to three tokens: `hash`, `ii`, and `iii`.

I slipped the word *tokenizer* in there without defining it. It’s the thing that breaks the text you give it into tokens. There are open source ones too, like Google’s SentencePiece.

https://github.com/google/sentencepiece

When you send Claude a prompt, a tokenizer is part of the inference process. I won’t get into the rest of that process here, but I found this explanation of LLM inference particularly helpful:

https://bentoml.com/llm/llm-inference-basics/how-does-llm-inference-work

Back to the screenshot:

> My handle, `hashiiiii`, for example, comes out to three tokens: `hash`, `ii`, and `iii`.

Looking at that result, I don’t think there’s much point trying to pin down **exactly how much text one token represents**. Sometimes it’s a word. Sometimes it’s a single character. And sometimes the tokenizer seems to look at a group of characters like `iii` and go, “Sure, let’s call that one token.”

Let’s try a different prompt and look for a pattern instead.

### Patterns in tokenization

Compare these two examples.

**GPT-4o and GPT-4o mini, Japanese**

Here’s the screenshot from earlier.

![Character and token counts for the Japanese text](/images/zenn/7ec66bc9edb1cb/tokenizer-4o-jp.webp)

**GPT-4o and GPT-4o mini, English**

This time I fed the tokenizer an English translation of the same text.

![Character and token counts for the English translation](/images/zenn/7ec66bc9edb1cb/tokenizer-4o-en.webp)

Compare the two results:

- The English version has more **characters**.
- The Japanese version has more **tokens**.

Why does that happen? The tokenizer has a lot to do with it. This article explains it particularly well, and I’ll draw on it for the next few examples.

https://towardsdatascience.com/why-openais-api-is-more-expensive-for-non-english-languages-553da4a1eecc/

#### Character encodings and byte counts

![How ASCII characters and other Unicode characters are represented in bytes](/images/zenn/7ec66bc9edb1cb/ascii-unicode.webp)

`Unicode` can represent all the characters we use in both Japanese and English.

The size difference shows up when we encode those characters as a sequence of bytes in `UTF-8`. An ordinary English letter takes one byte, for example, while most Japanese characters take three.

#### A byte-level tokenizer sees sequences of bytes

Let’s compare how the tokenizer handles “Hello World” in the two languages. First, Japanese:

![The bytes and token boundaries for the Japanese equivalent of Hello World](/images/zenn/7ec66bc9edb1cb/hello-world-ja.webp)

Now English:

![The bytes and token boundaries for Hello World in English](/images/zenn/7ec66bc9edb1cb/hello-world-en.webp)

The tokenizer in this example works with sequences of bytes rather than whole words or characters. A typical Japanese character takes three times as many bytes to represent as an English letter. That’s one reason **Japanese text tends to use more tokens**.

Look at the character `世` in the Japanese example. It’s a single character, but it counts as two tokens here. When one character takes three bytes to represent, a token boundary can fall somewhere in the middle.

Now look at `こんにちは` (“hello”). That one word takes 15 bytes, yet the tokenizer treats it as **one token**. Tokenizers learn from statistics, and common sequences like this can get their own entries in the vocabulary.

> Of course, different factors, such as the fact that GPT models are not trained equally on multilingual texts, influence tokenization.

As the article points out, byte counts aren’t the whole story. The amount of training text available in each language is another factor.

### Where Japanese is at a disadvantage

I’m only comparing Japanese with English here. As we’ve seen, the token count tends to be higher in Japanese.

The most obvious place that hurts is cost. If an API charges by the token, you pay for that difference directly.

https://platform.claude.com/docs/en/about-claude/pricing

The thought of paying, say, twice as much just for writing in Japanese is pretty rough…

For my own API use, that makes English feel almost essential. If I don’t want to think about the cost of each request, I’d rather go with a subscription plan.[^1]

https://docs.github.com/en/copilot/concepts/billing/individual-plans#github-copilot-pro

[^1]: For what it’s worth, I subscribe to both Claude Pro and GitHub Copilot Pro.

That extra token count also matters for context engineering. We’ll see why in a moment. For now, just keep the difference in mind.

## Context and the context window

To explain *context*, it helps to look at the *context window* at the same time.

https://platform.claude.com/docs/en/build-with-claude/context-windows

The Claude documentation on context windows explains this really well. Give it a read if you have time. If not, I’ll pull out the main points here.

The **context window is the maximum number of tokens a model can take into account at once**. The size varies by model. For example, Claude Sonnet 4.5 has a 200,000-token context window.[^2]

[^2]: Apparently there’s also a one-million-token window available to some especially favored customers…

Here’s a diagram from the documentation. I found this much easier to understand visually.

![The Claude documentation’s diagram of input and output tokens accumulating over three turns within a fixed context window](/images/zenn/7ec66bc9edb1cb/context-window.webp)

The space between the dashed lines at the top and bottom is the context window. So which part is the context itself?

Look at **Turn 1**. There’s a block labeled *Input* and another labeled *Output*. The input is the user’s prompt, including any attached images and other material. The output is the response the LLM generates.[^3]

In this diagram, the context occupies **the sum of the input and output tokens**: the orange and gray rectangles together.

[^3]: Many recent models support extended thinking, which makes the full picture a little more complicated. I chose this diagram for simplicity. See the section on context windows with extended thinking in the original documentation.

Now look at **Turn 3**. The bottom is cut off. That’s what happens when you keep a conversation going long enough that it would overflow the context window.

The model can’t keep processing the entire conversation once it no longer fits. Claude Code, for example, deals with this by **automatically compacting the context**.[^4]

[^4]: In my experience, compaction still tends to drop information I actually need.

## What happens as the context grows?

Here’s a graph from Chroma’s *Context Rot* study.

https://research.trychroma.com/context-rot

![How accurately different models reproduce a string of repeated words as the input gets longer](/images/zenn/7ec66bc9edb1cb/repeated-words-performance.webp)

The researchers took a sequence of the same word repeated over and over, slipped in a different word, and gave the whole thing to a model. They asked it to reproduce the input exactly, then compared what went in with what came out.

So the input might look like “apple apple apple **apples** apple apple …” and they’d check the model’s output against that.

The vertical axis shows normalized Levenshtein distance. Here it measures how closely the output matches the input. The section on Levenshtein distance in this introduction (in Japanese) gives you the general idea.

https://note.com/noa813/n/nb7ffd5a8f5e9

The horizontal axis is input length in tokens.

Here’s the researchers’ conclusion in their own words:

> Through our experiments, we demonstrate that LLMs do not maintain consistent performance across input lengths. Even on tasks as simple as non-lexical retrieval or text replication, we see increasing non-uniformity in performance as input length grows.

In other words, **LLM performance isn’t consistent across input lengths**. You can see the tendency in the graph: as the context grows, performance often gets worse.

With that in mind, let’s get back to the topic I came here to write about.

## What is context engineering?

https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents

Anthropic’s *Effective context engineering for AI agents* has a great answer. Even if you read just one section, I’d recommend **Context engineering vs. prompt engineering**. Here’s my take on it.

Context engineering is the practice of choosing the most useful set of tokens for the model to work with during inference, then keeping that context useful as the conversation evolves.

You’ve probably heard of *prompt engineering*: how to write and structure instructions to get the best result. I think of that as one part of context engineering.

With prompt engineering, the focus used to be on getting the most out of the prompt right in front of us. How much could we improve that one shot?

But once conversations span many turns and stretch over longer periods, there’s another question to answer. The prompt still matters, but how do we manage everything else in the context so the session stays productive from start to finish?

![Prompt engineering focuses on the prompt, while context engineering also accounts for history, memory, tools, and other inputs](/images/zenn/7ec66bc9edb1cb/context-engineering.webp)

As the diagram shows, we have more to work with than the prompt alone. There’s the conversation history, memory files like Claude’s `CLAUDE.md`, and tools and features like MCP and subagents. We can use all of them to shape what the model sees at any given moment.

Think about how you’d write a memory file like `CLAUDE.md` now.

I used to write mine in Japanese. After looking into this, I’m definitely switching to English. I also used to cram it full of details for fear of leaving something out. Now I’d keep it as simple as possible and arrange for the extra information to enter the context only when it’s needed. Go back and look at [subagents](https://code.claude.com/docs/en/sub-agents) with that in mind. Suddenly they sound like something you really want to use.

# What I took away

- A **token** is the smallest unit an LLM processes. Japanese text tends to use more tokens than its English equivalent.
- The **context window** limits how many tokens a model can consider at once. When the conversation grows past that limit, compaction can cost you information you needed.
- As the **context** grows, model performance tends to decline.
- **Context engineering** is about choosing the right set of tokens and keeping that set useful over time.

The distinction that helped me most was the change in scope. Prompt engineering asks, “How can I improve this one shot?” Context engineering asks, “How can I keep the whole conversation working well?”

If the mood strikes, I’d like to write a follow-up with concrete examples of how I’d put these ideas to work with the different features in Claude Code.
