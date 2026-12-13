using System.ClientModel;
using System.ClientModel.Primitives;
using Azure.Core;
using Microsoft.Extensions.Options;
using OpenAI;
using OpenAI.Chat;

namespace ShortlinkAgent.Agent;

/// <summary>
/// Calls an Azure OpenAI deployment through its v1 endpoint with the official OpenAI client. Signs in with Microsoft
/// Entra ID unless a key is configured.
/// </summary>
public sealed class AzureOpenAIChatModel : IChatModel
{
    private readonly ChatClient _client;
    private readonly AgentOptions _options;

    public AzureOpenAIChatModel(IOptions<AgentOptions> options, TokenCredential credential)
    {
        _options = options.Value;
        if (!_options.IsConfigured)
        {
            throw new InvalidOperationException("AzureOpenAI:Endpoint and AzureOpenAI:Deployment must be set.");
        }

        var clientOptions = new OpenAIClientOptions
        {
            Endpoint = new Uri(_options.Endpoint!, "openai/v1/"),
            NetworkTimeout = _options.ModelTimeout,
        };
#pragma warning disable OPENAI001 // Entra ID sign-in through a bearer token policy is marked experimental.
        _client = string.IsNullOrWhiteSpace(_options.ApiKey)
            ? new ChatClient(_options.Deployment, new BearerTokenPolicy(credential, _options.TokenScope), clientOptions)
            : new ChatClient(_options.Deployment, new ApiKeyCredential(_options.ApiKey), clientOptions);
#pragma warning restore OPENAI001
    }

    public async Task<ModelReply> CompleteAsync(ChatRequest request, CancellationToken cancellationToken)
    {
        var options = new ChatCompletionOptions
        {
            Temperature = _options.Temperature,
            MaxOutputTokenCount = _options.MaxOutputTokens,
            ResponseFormat = ChatResponseFormat.CreateJsonSchemaFormat(
                request.AnswerSchemaName,
                BinaryData.FromString(request.AnswerSchema),
                jsonSchemaIsStrict: true),
        };
        foreach (var tool in request.Tools)
        {
            options.Tools.Add(ChatTool.CreateFunctionTool(
                tool.Name,
                tool.Description,
                BinaryData.FromString(tool.ParametersSchema),
                functionSchemaIsStrict: true));
        }

        if (request.Tools.Count > 0)
        {
            options.AllowParallelToolCalls = false;
        }

        ChatCompletion completion = await _client.CompleteChatAsync(
            [.. request.Conversation.Select(ToMessage)],
            options,
            cancellationToken);

        var calls = completion.ToolCalls
            .Select(call => new ToolCall(call.Id, call.FunctionName, call.FunctionArguments.ToString()))
            .ToList();
        var text = completion.Content.Count > 0 ? completion.Content[0].Text : null;
        return new ModelReply(
            text,
            calls,
            completion.Usage?.InputTokenCount ?? 0,
            completion.Usage?.OutputTokenCount ?? 0,
            completion.Model ?? _options.Deployment!);
    }

    private static ChatMessage ToMessage(ChatTurn turn) => turn.Role switch
    {
        ChatRole.System => new SystemChatMessage(turn.Text),
        ChatRole.User => new UserChatMessage(turn.Text),
        ChatRole.Assistant when turn.ToolCalls is { Count: > 0 } calls => new AssistantChatMessage(
            calls.Select(call => ChatToolCall.CreateFunctionToolCall(call.Id, call.Name, BinaryData.FromString(call.Arguments)))),
        ChatRole.Assistant => new AssistantChatMessage(turn.Text),
        ChatRole.Tool => new ToolChatMessage(turn.ToolCallId, turn.Text),
        _ => throw new ArgumentOutOfRangeException(nameof(turn), turn.Role, "Unknown role."),
    };
}
