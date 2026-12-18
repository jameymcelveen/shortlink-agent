using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Azure.Core;

namespace ShortlinkAgent.Evals.Judging;

/// <summary>
/// A judge from a different model family: an Azure OpenAI deployment, signed in with Microsoft Entra ID (no key).
/// Use a deployment other than the agent's own, or the judge favors its own answers (self-preference).
/// </summary>
public sealed class AzureOpenAiJudge(string deployment, Uri endpoint, string tokenScope, TokenCredential credential, HttpClient http) : IJudge
{
    public const string ApiVersion = "2025-04-01-preview";

    public string Name => "azure-" + deployment;

    public async Task<JudgeScore> JudgeAsync(JudgeInput input, CancellationToken cancellationToken)
    {
        var token = await credential.GetTokenAsync(new TokenRequestContext([tokenScope]), cancellationToken);
        var url = new Uri(endpoint, $"openai/deployments/{Uri.EscapeDataString(deployment)}/chat/completions?api-version={ApiVersion}");
        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = JsonContent.Create(new
            {
                max_completion_tokens = 300,
                messages = new object[]
                {
                    new { role = "system", content = JudgeRubric.System },
                    new { role = "user", content = JudgeRubric.UserMessage(input) },
                },
            }),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token.Token);
        using var response = await http.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        return !response.IsSuccessStatusCode
            ? throw new HttpRequestException($"Judge {Name} got HTTP {(int)response.StatusCode} from Azure OpenAI: {(body.Length > 400 ? body[..400] : body)}")
            : ParseChat(Name, body);
    }

    public static JudgeScore ParseChat(string judge, string responseBody)
    {
        try
        {
            using var response = JsonDocument.Parse(responseBody);
            var text = response.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? string.Empty;
            return AnthropicJudge.ParseJudgeText(judge, text);
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException or ArgumentOutOfRangeException or IndexOutOfRangeException)
        {
            return new JudgeScore(judge, false, false, false, "Judge reply could not be read; counted as a failure for a person to check.");
        }
    }
}
