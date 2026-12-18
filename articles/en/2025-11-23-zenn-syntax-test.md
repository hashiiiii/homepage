---
title: Testing Zenn’s Markdown extensions
excerpt: >-
  This post checks how Zenn Editor renders message boxes, collapsible sections,
  embeds, and other Markdown extensions.
---

# Checking the Zenn Editor integration

I’m using this post to check that Zenn Editor’s Markdown extensions work as expected.

## Message boxes

### Standard message

:::message
This is a standard message box. Use it to draw attention to important information.
:::

### Warning

:::message alert
This is a warning box. Use it to flag something readers should watch out for.
:::

## Collapsible sections

:::details Click to expand
Here’s what you’ll see when you expand this section.

- Item 1
- Item 2
- Item 3

You can put a longer explanation or extra details here.
:::

## Nested containers

::::details Outer container
This is the outer container.

:::message
This message box sits inside it.
You can combine several containers this way.
:::

::::

## Code blocks

### TypeScript

```typescript
interface User {
  id: number;
  name: string;
  email: string;
}

function greet(user: User): string {
  return `Hello, ${user.name}!`;
}

const user: User = {
  id: 1,
  name: 'Taro',
  email: 'taro@example.com',
};

console.log(greet(user));
```

### Python

```python
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)

# The first ten terms of the Fibonacci sequence
for i in range(10):
    print(f"F({i}) = {fibonacci(i)}")
```

## Math

### Inline math

Einstein’s equation for mass–energy equivalence is $E = mc^2$.

### Display math

The Gaussian integral

$$
\int_{-\infty}^{\infty} e^{-x^2} dx = \sqrt{\pi}
$$

Euler’s identity

$$
e^{i\pi} + 1 = 0
$$

## Tables

| Language   | Difficulty | Uses                            |
| ---------- | ---------- | ------------------------------- |
| TypeScript | A          | Web development                 |
| Python     | B          | Data analysis, machine learning |
| Rust       | C          | Systems programming             |
| Go         | D          | Backend development             |

## Lists

### Unordered list

- Item 1
  - Subitem 1.1
  - Subitem 1.2
    - Nested item 1.2.1
- Item 2
- Item 3

### Ordered list

1. First step
2. Next step
3. Final step

### Task list

- [x] Completed task
- [x] Another completed task
- [ ] Unfinished task
- [ ] Another unfinished task

## Block quotes

> This is a block quote.
> It can span multiple lines.
>
> — Author’s name

## Horizontal rules

A horizontal rule should appear below this line.

---

## Mermaid diagrams

### Flowchart

```mermaid
graph TD
    A[開始] --> B{条件分岐}
    B -->|Yes| C[処理1]
    B -->|No| D[処理2]
    C --> E[終了]
    D --> E
```

### Sequence diagram

```mermaid
sequenceDiagram
    participant Client
    participant Server
    participant Database

    Client->>Server: リクエスト送信
    Server->>Database: データ取得
    Database-->>Server: データ返却
    Server-->>Client: レスポンス返却
```

## Links

[Zenn’s website](https://zenn.dev)

[GitHub](https://github.com)

## Images

### Standard image

![Sample Image](https://placehold.co/600x400/16161e/c0caf5?text=Sample+Image)

### Setting image dimensions with Zenn syntax

This image should be 250 pixels wide.

![](https://placehold.co/600x400/16161e/c0caf5?text=Width+250px =250x)

This one should be 200 pixels tall, with no width specified.

![](https://placehold.co/600x400/16161e/c0caf5?text=Height+200px =x200)

## Code blocks with filenames

### TypeScript with a filename

```typescript:sample.ts
interface User {
  id: number;
  name: string;
}

const user: User = { id: 1, name: 'John' };
```

### Python with a filename

```python:main.py
def hello(name: str) -> str:
    return f"Hello, {name}!"

print(hello("World"))
```

## Footnotes

Here’s a footnote[^1]. You can use more than one[^2].

[^1]: This is the first footnote.

[^2]: This is the second footnote. You can also put a longer explanation here.

## Embedded content

### YouTube video

https://www.youtube.com/watch?v=dQw4w9WgXcQ

### Twitter post

https://twitter.com/jack/status/20

### GitHub repository

https://github.com/zenn-dev/zenn-editor

### CodePen example

https://codepen.io/sosuke/pen/Pjoqqp

## Inline code

You can include code like `const greeting = 'Hello, World!';` in a sentence.

## Link cards

A URL on a line of its own should appear as a link card.

https://zenn.dev

## Summary

That covers the main Markdown extensions in Zenn Editor.

:::message
If everything above looks right, the Zenn Editor integration works!
:::
