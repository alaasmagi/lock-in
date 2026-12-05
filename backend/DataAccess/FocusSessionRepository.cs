using Base.Contracts.DTO;
using Base.DataAccess.EF;
using Contracts.DataAccess;
using DataAccess.Context;
using Domain;
using DTO.DataAccess;

namespace DataAccess;

public class FocusSessionRepository : BaseRepository<FocusSession, FocusSessionEntity, IMapper<FocusSession, FocusSessionEntity>>, IFocusSessionRepository
{
    public FocusSessionRepository(AppDbContext repositoryDbContext, IMapper<FocusSession, FocusSessionEntity> repositoryMapper)
        : base(repositoryDbContext, repositoryMapper)
    {
    }
}
