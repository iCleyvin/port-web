/** Other people's apps we link to must still be the same files: GitHub lets an author replace one without notice. */

import { GAMES } from '../src/games.ts';

async function digestOf(url: string): Promise<string | undefined> {
  const [, owner, repo, , , tag, name] = new URL(url).pathname.split('/');
  const answer = await fetch(`https://api.github.com/repos/${owner}/${repo}/releases/tags/${tag}`);
  if (!answer.ok) throw new Error(`GitHub answered ${answer.status} about ${owner}/${repo} ${tag}`);
  const release = (await answer.json()) as { assets: { name: string; digest?: string }[] };
  return release.assets.find((asset) => asset.name === name)?.digest;
}

for (const { title, app } of GAMES) {
  if (!app?.author) continue;
  const digest = await digestOf(app.url);
  if (digest !== `sha256:${app.author.sha256}`)
    throw new Error(
      `The app for ${title} changed: it is now ${digest ?? 'missing'}. Look at it before linking to it again.`,
    );
  console.log(`${title}: same app`);
}
