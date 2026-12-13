using Microsoft.Extensions.Options;

namespace ShortlinkAgent.Agent;

/// <summary>
/// Counts model calls per UTC day in memory. The API runs as one replica, so one counter is the whole service. A
/// restart resets the count; the Azure budget alert and the deployment's tokens-per-minute quota are the hard limits.
/// </summary>
public sealed class DailyModelCallBudget : IModelCallBudget
{
    private readonly Lock _lock = new();
    private readonly TimeProvider _time;
    private readonly int _cap;
    private DateOnly _day;
    private int _used;

    public DailyModelCallBudget(TimeProvider time, IOptions<AgentOptions> options)
    {
        _time = time;
        _cap = options.Value.DailyModelCallCap;
    }

    public int RemainingToday
    {
        get
        {
            lock (_lock)
            {
                RollOver();
                return _cap - _used;
            }
        }
    }

    public bool TryTake()
    {
        lock (_lock)
        {
            RollOver();
            if (_used >= _cap)
            {
                return false;
            }

            _used++;
            return true;
        }
    }

    private void RollOver()
    {
        var today = DateOnly.FromDateTime(_time.GetUtcNow().UtcDateTime);
        if (today != _day)
        {
            _day = today;
            _used = 0;
        }
    }
}
