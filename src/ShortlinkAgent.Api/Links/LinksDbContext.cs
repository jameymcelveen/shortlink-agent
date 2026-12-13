using Microsoft.EntityFrameworkCore;

namespace ShortlinkAgent.Links;

public sealed class LinksDbContext : DbContext
{
    public LinksDbContext(DbContextOptions<LinksDbContext> options)
        : base(options)
    {
    }

    public DbSet<Link> Links => Set<Link>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var link = modelBuilder.Entity<Link>();
        link.Property<long>("Id").ValueGeneratedOnAdd();
        link.HasKey("Id");
        link.Property(l => l.Code).HasMaxLength(CodeRules.Length).IsUnicode(false).IsFixedLength();
        link.HasIndex(l => l.Code).IsUnique();
        link.Property(l => l.Url).HasMaxLength(Link.MaxUrlLength);
        link.Property(l => l.CreatedAt);
    }
}
