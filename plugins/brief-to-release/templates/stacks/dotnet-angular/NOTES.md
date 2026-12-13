# .NET and Angular in Nx

## CLAUDE.md stack rules
- This is an Nx monorepo. Use `npx nx affected -t build lint test` (or `run-many` for everything). Generate Angular code with Nx generators.
- Nullable on, warnings are errors, analyzers on (Directory.Build.props).
- Features live in features/, .NET unit tests in tests/, Angular specs next to the code in apps/.
- Style rules tools can check live in .editorconfig, and the build fails when they are broken.

## Golden example
```csharp
public sealed record CreateItemRequest(string Name);

public interface IItemService
{
    Task<Result<Item>> CreateAsync(CreateItemRequest request, CancellationToken cancellationToken);
}

public sealed class ItemService : IItemService
{
    private readonly IItemStore _store;
    private readonly ILogger<ItemService> _logger;

    public ItemService(IItemStore store, ILogger<ItemService> logger)
    {
        _store = store;
        _logger = logger;
    }

    public async Task<Result<Item>> CreateAsync(CreateItemRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return Result.Failure<Item>("Name is required.");
        }

        var item = await _store.AddAsync(request.Name, cancellationToken);
        _logger.LogInformation("Created item {ItemId}", item.Id);
        return Result.Success(item);
    }
}
```
