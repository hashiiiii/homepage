import { fetchZennPosts, loadLocalPosts } from "../../lib/blog.ts";

export default async function () {
  const [localPosts, zennPosts] = await Promise.all([loadLocalPosts(), fetchZennPosts()]);
  const posts = [...localPosts, ...zennPosts].sort((a, b) => b.date.localeCompare(a.date));

  return { localPosts, posts };
}
