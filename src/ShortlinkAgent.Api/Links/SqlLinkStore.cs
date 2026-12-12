using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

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
            entry.State = EntityState.Detached;
            return false;
        }
    }

    public Task<Link?> FindAsync(string code, CancellationToken cancellationToken) =>
        _db.Links.AsNoTracking().SingleOrDefaultAsync(link => link.Code == code, cancellationToken);
}
