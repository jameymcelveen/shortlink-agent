using Microsoft.EntityFrameworkCore;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Links;

public sealed class LinksDbContext : DbContext
{
    public LinksDbContext(DbContextOptions<LinksDbContext> options)
        : base(options)
    {
    }

    public DbSet<Link> Links => Set<Link>();

    public DbSet<AgentReviewRow> AgentReviews => Set<AgentReviewRow>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var link = modelBuilder.Entity<Link>();
        link.Property<long>("Id").ValueGeneratedOnAdd();
        link.HasKey("Id");
        link.Property(l => l.Code).HasMaxLength(CodeRules.Length).IsUnicode(false).IsFixedLength();
        link.HasIndex(l => l.Code).IsUnique();
        link.Property(l => l.Url).HasMaxLength(Link.MaxUrlLength);
        link.Property(l => l.CreatedAt);
        link.Property(l => l.Status).HasConversion<string>().HasMaxLength(16).IsUnicode(false).HasDefaultValue(LinkStatus.Live).HasSentinel((LinkStatus)(-1));
        link.Property(l => l.ExpiresAt);
        link.Property(l => l.CreatorTokenHash).HasMaxLength(64).IsUnicode(false);
        link.Property(l => l.DecidedAt);

        var review = modelBuilder.Entity<AgentReviewRow>();
        review.ToTable("AgentReviews");
        review.Property(r => r.Code).HasMaxLength(CodeRules.Length).IsUnicode(false).IsFixedLength();
        review.HasIndex(r => r.Code);
        review.Property(r => r.Verdict).HasConversion<string>().HasMaxLength(16).IsUnicode(false);
        review.Property(r => r.Reason).HasMaxLength(1000);
        review.Property(r => r.SuggestedAlias).HasMaxLength(64);
        review.Property(r => r.PromptVersion).HasMaxLength(32).IsUnicode(false);
        review.Property(r => r.Model).HasMaxLength(128).IsUnicode(false);
    }
}
