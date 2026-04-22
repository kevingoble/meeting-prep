import { Octokit } from "@octokit/rest";

export interface AttendeeProfile {
  email: string;
  name: string | null;
  githubLogin: string | null;
  githubBio: string | null;
  githubCompany: string | null;
  githubLocation: string | null;
  publicRepos: number;
  topRepos: string[];
  topLanguages: string[];
  followers: number;
  profileUrl: string | null;
}

async function findGitHubUser(
  octokit: Octokit,
  email: string,
  name: string | null
): Promise<{ login: string } | null> {
  // Search by email first, then by name
  const queries = [
    email,
    ...(name ? [name] : []),
  ];

  for (const q of queries) {
    try {
      const { data } = await octokit.search.users({ q, per_page: 1 });
      if (data.items.length > 0) return data.items[0];
    } catch {
      // rate limit or not found
    }
  }
  return null;
}

export async function researchAttendee(
  octokit: Octokit,
  email: string,
  name: string | null
): Promise<AttendeeProfile> {
  const base: AttendeeProfile = {
    email,
    name,
    githubLogin: null,
    githubBio: null,
    githubCompany: null,
    githubLocation: null,
    publicRepos: 0,
    topRepos: [],
    topLanguages: [],
    followers: 0,
    profileUrl: null,
  };

  const found = await findGitHubUser(octokit, email, name);
  if (!found) return base;

  try {
    const { data: user } = await octokit.users.getByUsername({
      username: found.login,
    });

    const { data: repos } = await octokit.repos.listForUser({
      username: found.login,
      sort: "updated",
      per_page: 10,
      type: "owner",
    });

    const langCounts: Record<string, number> = {};
    for (const repo of repos) {
      if (repo.language) {
        langCounts[repo.language] = (langCounts[repo.language] ?? 0) + 1;
      }
    }
    const topLanguages = Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([lang]) => lang);

    return {
      email,
      name: user.name ?? name,
      githubLogin: user.login,
      githubBio: user.bio ?? null,
      githubCompany: user.company?.replace(/^@/, "") ?? null,
      githubLocation: user.location ?? null,
      publicRepos: user.public_repos,
      topRepos: repos
        .filter((r) => !r.fork)
        .slice(0, 3)
        .map((r) => `${r.name} (⭐${r.stargazers_count})`),
      topLanguages,
      followers: user.followers,
      profileUrl: user.html_url,
    };
  } catch {
    return { ...base, githubLogin: found.login };
  }
}

export async function researchAttendees(
  token: string,
  attendees: { email: string; name: string | null }[]
): Promise<AttendeeProfile[]> {
  const octokit = new Octokit({ auth: token });
  // Research up to 5 attendees to stay within rate limits
  const targets = attendees.slice(0, 5);
  return Promise.all(
    targets.map((a) => researchAttendee(octokit, a.email, a.name))
  );
}
