using DTO.Web;

namespace Web.MVC.Models;

public class MusicSourceListViewModel
{
    public List<MusicSourceDto> Sources { get; init; } = [];
    public MusicSourceDto? DeleteTarget { get; init; }
    public bool CanCreate { get; init; }
    public bool CanUpdate { get; init; }
    public bool CanDelete { get; init; }
}
