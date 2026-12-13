# Using short links in your own app

Call the API from your server, not from a browser page. The API allows cross-origin calls only from the origins in its `ShortLinks:WebOrigins` setting. The public deployment lists just its own two web app addresses, so a browser on any other site is refused.

Keep each link's `creatorToken` next to the link in your own store, as you would a secret. It is the only way to approve or reject the link later.

## Node or TypeScript

The skill's script is also a module. Copy `scripts/shortlink.mjs` into your project and import it. It has no dependencies.

```ts
import { createClient } from './shortlink.mjs';

const links = createClient({ baseUrl: process.env.SHORTLINK_API_URL });

const link = await links.create('https://example.org/spring-gala', { review: true });
if (link.status === 'pending') {
  const run = await links.review(link.code);
  // Show run.verdict and run.reason to a person and let them choose.
  // Call links.decide(link.code, link.creatorToken, true) only after they approve.
}
```

## C# and .NET

A typed `HttpClient` is enough. Register it with `services.AddHttpClient<ShortLinks>(c => c.BaseAddress = new Uri(config["ShortLinks:ApiUrl"]!))`.

```csharp
using System.Net.Http.Json;

public sealed record CreateLink(string Url, bool Review);
public sealed record ReviewSummary(string Verdict, string Reason, string? SuggestedAlias, IReadOnlyList<string> Flags);
public sealed record CreatedLink(string Code, Uri ShortUrl, string Status, string CreatorToken, DateTimeOffset? ExpiresAt, ReviewSummary? Review, string? Notice);

public sealed class ShortLinks(HttpClient http)
{
    public async Task<CreatedLink> CreateAsync(string url, bool review, CancellationToken cancellationToken)
    {
        using var response = await http.PostAsJsonAsync("/links", new CreateLink(url, review), cancellationToken);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CreatedLink>(cancellationToken))!;
    }

    /// <summary>Call only after a person approved this link.</summary>
    public async Task ApproveAsync(string code, string creatorToken, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, $"/links/{Uri.EscapeDataString(code)}/approve");
        request.Headers.Add("X-Creator-Token", creatorToken);
        using var response = await http.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
    }
}
```

## In an agent

Install the skill folder where your agent loads skills:

- Claude Code, for one project: copy `skills/shortlink` to `.claude/skills/shortlink` in that project.
- Claude Code, for every project: copy it to `~/.claude/skills/shortlink`.
- The Claude API or Agent SDK: upload the folder as a custom skill, or ship it with your agent's skills.

The agent reads `SKILL.md` when a request matches its description, then runs the script. The rules in `SKILL.md` keep a person in charge of every pending link.
