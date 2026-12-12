# Code patterns

How code is written here. Rules that a tool can check live in .editorconfig and the analyzers (they fail the build). This file covers what tools cannot check, with one golden example. When the AI writes a class, it copies this shape.

## Rules
1. One public type per file. File name equals type name.
2. Classes are `sealed` unless built for inheritance.
3. DTOs and events are `record` types. Domain services are classes with constructor injection.
4. Dependencies are interfaces, injected through the constructor. No static state, no service locator.
5. Every async method takes a `CancellationToken` and passes it on. Never block with `.Result` or `.Wait()`.
6. Return results, do not throw for expected failures (bad URL, blocked link). Throw only for bugs and broken infrastructure.
7. Validate at the edge (endpoint or service entry). Inside, trust the types.
8. No magic strings. Configuration is a typed options class bound from configuration.
9. Log with message templates and named values. Never log URLs with credentials or any secret.
10. Every public behavior has a test. Behaviors a person would describe in plain words get a Gherkin scenario.

## Golden example
```csharp
namespace ShortlinkAgent.Links;

public sealed record CreateLinkRequest(string Url, bool Review);

public sealed record CreateLinkResult(string Code, LinkStatus Status);

public interface ILinkService
{
    Task<Result<CreateLinkResult>> CreateAsync(CreateLinkRequest request, CancellationToken cancellationToken);
}

public sealed class LinkService : ILinkService
{
    private readonly ICodeGenerator _codes;
    private readonly IUrlGuard _guard;
    private readonly ILogger<LinkService> _logger;

    public LinkService(ICodeGenerator codes, IUrlGuard guard, ILogger<LinkService> logger)
    {
        _codes = codes;
        _guard = guard;
        _logger = logger;
    }

    public async Task<Result<CreateLinkResult>> CreateAsync(CreateLinkRequest request, CancellationToken cancellationToken)
    {
        var check = _guard.Check(request.Url);
        if (!check.IsAllowed)
        {
            return Result.Failure<CreateLinkResult>(check.Reason);
        }

        var code = await _codes.NextAsync(cancellationToken);
        _logger.LogInformation("Created link {Code} with review {Review}", code, request.Review);
        return Result.Success(new CreateLinkResult(code, request.Review ? LinkStatus.Pending : LinkStatus.Live));
    }
}
```
This is the shape, not final code. Names like Result and IUrlGuard are defined when slice 1 is built.
