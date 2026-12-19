// Only a leading, standalone pair of --- lines delimits an article's YAML.
export async function readMarkdown(path: string): Promise<{ data: Record<string, unknown>; content: string }> {
  const source = (await Bun.file(path).text()).replace(/^\uFEFF/, "");
  const start = /^---[ \t]*\r?\n/.exec(source);
  if (!start) return { data: {}, content: source };

  const rest = source.slice(start[0].length);
  const end = /^---[ \t]*(?:\r?\n|$)/m.exec(rest);
  if (!end) throw new Error(`${path}: missing closing --- for YAML front matter`);

  let data: unknown;
  try {
    data = Bun.YAML.parse(rest.slice(0, end.index)) ?? {};
  } catch (cause) {
    throw new Error(`${path}: invalid YAML front matter`, { cause });
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error(`${path}: front matter must be a YAML mapping`);
  }
  if ("published" in data && typeof data.published !== "boolean") {
    throw new Error(`${path}: published must be true or false`);
  }
  return { data: data as Record<string, unknown>, content: rest.slice(end.index + end[0].length) };
}
