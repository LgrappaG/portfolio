import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outFile = path.join(rootDir, 'src', 'data', 'repos.generated.json');

const API_URL = 'https://api.github.com/users/LgrappaG/repos?per_page=100&sort=updated';

async function main() {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'lgrappag-portfolio-sync',
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const response = await fetch(API_URL, { headers });
    if (!response.ok) {
      throw new Error(`GitHub API responded with HTTP ${response.status}`);
    }

    const rawRepos = await response.json();
    if (!Array.isArray(rawRepos)) {
      throw new Error('Unexpected GitHub API payload shape');
    }

    const snapshots = rawRepos
      .filter((repo) => repo && typeof repo === 'object' && !repo.fork)
      .map((repo) => ({
        id: Number(repo.id),
        name: String(repo.name ?? ''),
        description: typeof repo.description === 'string' ? repo.description : '',
        htmlUrl: String(repo.html_url ?? ''),
        homepage: typeof repo.homepage === 'string' ? repo.homepage : '',
        language: typeof repo.language === 'string' ? repo.language : null,
        stargazersCount: Number(repo.stargazers_count ?? 0),
        forksCount: Number(repo.forks_count ?? 0),
        openIssuesCount: Number(repo.open_issues_count ?? 0),
        topics: Array.isArray(repo.topics)
          ? repo.topics.filter((topic) => typeof topic === 'string')
          : [],
        updatedAt: String(repo.updated_at ?? ''),
        pushedAt: String(repo.pushed_at ?? repo.updated_at ?? ''),
        archived: Boolean(repo.archived),
      }));

    fs.writeFileSync(outFile, `${JSON.stringify(snapshots, null, 2)}\n`, 'utf8');
    console.log(`Synced ${snapshots.length} GitHub repositories to src/data/repos.generated.json`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (fs.existsSync(outFile)) {
      console.warn(`GitHub sync skipped (${message}); keeping existing snapshot.`);
      process.exit(0);
    }
    console.warn(`GitHub sync failed (${message}); writing empty fallback snapshot.`);
    fs.writeFileSync(outFile, '[]\n', 'utf8');
  }
}

await main();
