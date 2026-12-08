using DTO.DataAccess;
using Microsoft.EntityFrameworkCore;

namespace DataAccess.Context;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<AppUserEntity> AppUsers => Set<AppUserEntity>();
    public DbSet<ProcessedMessageEntity> ProcessedMessages => Set<ProcessedMessageEntity>();
    public DbSet<TodoItemEntity> TodoItems => Set<TodoItemEntity>();
    public DbSet<PomodoroSettingsEntity> PomodoroSettings => Set<PomodoroSettingsEntity>();
    public DbSet<TimerStateEntity> TimerStates => Set<TimerStateEntity>();
    public DbSet<PlayerStateEntity> PlayerStates => Set<PlayerStateEntity>();
    public DbSet<MusicSourceEntity> MusicSources => Set<MusicSourceEntity>();
    public DbSet<FocusSessionEntity> FocusSessions => Set<FocusSessionEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasDefaultSchema("lockin");

        modelBuilder.Entity<AppUserEntity>(entity =>
        {
            entity.ToTable("AppUsers");
            entity.HasIndex(e => e.Email);
            entity.HasIndex(e => e.Username);
        });

        modelBuilder.Entity<ProcessedMessageEntity>(entity =>
        {
            entity.ToTable("processed_messages");
            entity.HasIndex(e => e.ProcessedAt);
        });

        modelBuilder.Entity<TodoItemEntity>(entity =>
        {
            entity.ToTable("TodoItems");
            entity.HasIndex(e => new { e.UserId, e.IsDone, e.SortOrder });
        });

        modelBuilder.Entity<PomodoroSettingsEntity>(entity =>
        {
            entity.ToTable("PomodoroSettings");
            entity.HasIndex(e => e.UserId).IsUnique();
        });

        modelBuilder.Entity<TimerStateEntity>(entity =>
        {
            entity.ToTable("TimerStates");
            entity.HasIndex(e => e.UserId).IsUnique();
            entity.HasIndex(e => new { e.Status, e.EndsAt });
            entity.HasOne<TodoItemEntity>()
                .WithMany()
                .HasForeignKey(e => e.ActiveTodoId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<PlayerStateEntity>(entity =>
        {
            entity.ToTable("PlayerStates");
            entity.HasIndex(e => e.UserId).IsUnique();
            entity.HasOne<MusicSourceEntity>()
                .WithMany()
                .HasForeignKey(e => e.CurrentSourceId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<MusicSourceEntity>(entity =>
        {
            entity.ToTable("MusicSources");
            entity.HasIndex(e => new { e.IsActive, e.SortOrder });
        });

        modelBuilder.Entity<FocusSessionEntity>(entity =>
        {
            entity.ToTable("FocusSessions");
            // A phase is logged once, even when a command and the expiry job finish it at the same time.
            entity.HasIndex(e => new { e.UserId, e.Phase, e.StartedAt }).IsUnique();
            entity.HasOne<TodoItemEntity>()
                .WithMany()
                .HasForeignKey(e => e.TodoItemId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
