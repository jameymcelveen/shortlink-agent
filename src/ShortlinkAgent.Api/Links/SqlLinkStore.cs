using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Links;

public sealed class SqlLinkStore : ILinkStore
{
    private const int _duplicateKeyInUniqueIndex = 2601;

    private readonly LinksDbContext _db;

    public SqlLinkStore(LinksDbContext db) => _db = db;

    public async Task<bool> TryAddAsync(Link link, CancellationToken cancellationToken)
    {
        var entry = _db.Links.Add(link);
        try
        {
            await _db.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is SqlException { Number: _duplicateKeyInUniqueIndex })
        {
            return false;
        }
        finally
        {
            // Links are read back untracked, so nothing here needs the entry after the save.
            entry.State = EntityState.Detached;
        }
    }

    public Task<Link?> FindAsync(string code, CancellationToken cancellationToken) =>
        _db.Links.AsNoTracking().SingleOrDefaultAsync(link => link.Code == code, cancellationToken);

    public async Task<bool> TryChangeStatusAsync(
        string code,
        LinkStatus expected,
        LinkStatus newStatus,
        DateTimeOffset? decidedAt,
        CancellationToken cancellationToken) =>
        await _db.Links
            .Where(link => link.Code == code && link.Status == expected)
            .ExecuteUpdateAsync(
                set => set.SetProperty(link => link.Status, newStatus).SetProperty(link => link.DecidedAt, decidedAt),
                cancellationToken) == 1;

    public async Task AddReviewAsync(AgentReview review, CancellationToken cancellationToken)
    {
        _db.AgentReviews.Add(AgentReviewRow.From(review));
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<AgentReview?> FindReviewAsync(string code, CancellationToken cancellationToken)
    {
        var row = await _db.AgentReviews
            .AsNoTracking()
            .Where(review => review.Code == code)
            .OrderByDescending(review => review.Id)
            .FirstOrDefaultAsync(cancellationToken);
        return row?.ToReview();
    }
}
