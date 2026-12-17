---
title: 'Testing Zenn’s Extended Markdown Syntax'
excerpt: 'A rendering test for Zenn Editor’s Markdown extensions, including message boxes, collapsible sections, and embeds.'
---

# Testing Zenn’s Extended Markdown Syntax

This post checks whether Zenn Editor’s Markdown extensions work as expected.

## Message boxes

### Standard message

:::message
This is a standard message box. Use it to highlight important information.
:::

### Warning

:::message alert
This is a warning box. Use it for information that needs extra attention.
:::

## Collapsible sections

:::details Click to expand
The hidden content appears here.

- Item 1
- Item 2
- Item 3

You can put longer explanations or extra information here.
:::

## Nested containers

::::details Outer heading
This is the outer container.

:::message
This message box is nested inside it.
You can combine several kinds of containers.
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

Einstein’s mass–energy equivalence: $E = mc^2$

### Display math

The Gaussian integral:

$$
\int_{-\infty}^{\infty} e^{-x^2} dx = \sqrt{\pi}
$$

Euler’s identity:

$$
e^{i\pi} + 1 = 0
$$

## Tables

| Language   | Difficulty | Use case                        |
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

- [x] A completed task
- [x] Another completed task
- [ ] An unfinished task
- [ ] Another unfinished task

## Blockquotes

> This is a quotation.
> A quotation can span multiple lines.
>
> — Author

## Horizontal rules

Here’s a horizontal rule.

---

## Mermaid diagrams

### Flowchart

```mermaid
graph TD
    A[Start] --> B{Condition}
    B -->|Yes| C[Process 1]
    B -->|No| D[Process 2]
    C --> E[End]
    D --> E
```

### Sequence diagram

```mermaid
sequenceDiagram
    participant Client
    participant Server
    participant Database

    Client->>Server: Send request
    Server->>Database: Fetch data
    Database-->>Server: Return data
    Server-->>Client: Return response
```

## Links

[Zenn’s official website](https://zenn.dev)

[GitHub](https://github.com)

## Images

### Standard image

![Sample Image](https://placehold.co/600x400/16161e/c0caf5?text=Sample+Image)

### Setting image dimensions with Zenn syntax

Set the width to 250 px:

![](https://placehold.co/600x400/16161e/c0caf5?text=Width+250px =250x)

Set the height to 200 px without specifying a width:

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

## Testing footnotes

Here’s a footnote[^1]. You can also use more than one[^2].

[^1]: This is the first footnote.

[^2]: This is the second footnote. You can include a longer explanation here too.

## Embedded content

### YouTube video

https://www.youtube.com/watch?v=dQw4w9WgXcQ

### Tweet

https://twitter.com/jack/status/20

### GitHub repository

https://github.com/zenn-dev/zenn-editor

### CodePen

https://codepen.io/sosuke/pen/Pjoqqp

## Inline code

You can write code inline, like this: `const greeting = 'Hello, World!';`.

## Link cards

A URL on a line of its own appears as a link card:

https://zenn.dev

## Summary

This post tested the main Markdown extensions in Zenn Editor.

:::message
If everything displays correctly, the Zenn Editor integration is working!
:::
