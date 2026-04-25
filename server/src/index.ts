import express from "express";
import cors from "cors";

const app = express();
const port = process.env.PORT || 9091;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ==================== 内存数据存储 ====================

// 球员数据 - 添加积分字段
const players: any[] = [
  { id: 1, name: '张三', phone: '13800138001', position: '前锋', total_games: 10, total_goals: 15, total_points: 30 },
  { id: 2, name: '李四', phone: '13800138002', position: '中场', total_games: 12, total_goals: 8, total_points: 36 },
  { id: 3, name: '王五', phone: '13800138003', position: '后卫', total_games: 11, total_goals: 3, total_points: 33 },
  { id: 4, name: '赵六', phone: '13800138004', position: '守门员', total_games: 10, total_goals: 0, total_points: 30 },
  { id: 5, name: '孙七', phone: '13800138005', position: '前锋', total_games: 9, total_goals: 12, total_points: 27 },
  { id: 6, name: '周八', phone: '13800138006', position: '中场', total_games: 11, total_goals: 6, total_points: 33 },
  { id: 7, name: '吴九', phone: '13800138007', position: '后卫', total_games: 10, total_goals: 2, total_points: 30 },
  { id: 8, name: '郑十', phone: '13800138008', position: '中场', total_games: 8, total_goals: 5, total_points: 24 },
  { id: 9, name: '陈一', phone: '13800138009', position: '前锋', total_games: 7, total_goals: 9, total_points: 21 },
  { id: 10, name: '刘二', phone: '13800138010', position: '后卫', total_games: 10, total_goals: 1, total_points: 30 },
  { id: 11, name: '杨明', phone: '13800138011', position: '守门员', total_games: 6, total_goals: 0, total_points: 18 },
  { id: 12, name: '林海', phone: '13800138012', position: '中场', total_games: 8, total_goals: 4, total_points: 24 },
  { id: 13, name: '黄强', phone: '13800138013', position: '前锋', total_games: 9, total_goals: 11, total_points: 27 },
  { id: 14, name: '周杰', phone: '13800138014', position: '后卫', total_games: 7, total_goals: 2, total_points: 21 },
  { id: 15, name: '吴涛', phone: '13800138015', position: '中场', total_games: 8, total_goals: 3, total_points: 24 },
];

// 比赛数据
const games: any[] = [
  { 
    id: 1, 
    title: '本周例行赛', 
    game_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), 
    location: '中心足球场', 
    status: 'upcoming',
    total_slots: 22,
    registered_count: 12
  },
  { 
    id: 2, 
    title: '上周友谊赛', 
    game_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), 
    location: '东区体育场', 
    status: 'finished',
    total_slots: 22,
    registered_count: 18
  },
  { 
    id: 3, 
    title: '友谊赛', 
    game_date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), 
    location: '西区球场', 
    status: 'finished',
    total_slots: 22,
    registered_count: 16
  },
];

// 报名数据
const registrations: any[] = [
  { id: 1, game_id: 1, player_id: 1, status: 'registered', player_name: '张三', position: '前锋' },
  { id: 2, game_id: 1, player_id: 2, status: 'registered', player_name: '李四', position: '中场' },
  { id: 3, game_id: 1, player_id: 3, status: 'registered', player_name: '王五', position: '后卫' },
  { id: 4, game_id: 1, player_id: 4, status: 'registered', player_name: '赵六', position: '守门员' },
  { id: 5, game_id: 1, player_id: 5, status: 'registered', player_name: '孙七', position: '前锋' },
  { id: 6, game_id: 1, player_id: 6, status: 'registered', player_name: '周八', position: '中场' },
  { id: 7, game_id: 1, player_id: 7, status: 'registered', player_name: '吴九', position: '后卫' },
  { id: 8, game_id: 1, player_id: 8, status: 'registered', player_name: '郑十', position: '中场' },
  { id: 9, game_id: 1, player_id: 9, status: 'registered', player_name: '陈一', position: '前锋' },
  { id: 10, game_id: 1, player_id: 10, status: 'registered', player_name: '刘二', position: '后卫' },
  { id: 11, game_id: 1, player_id: 11, status: 'registered', player_name: '杨明', position: '守门员' },
  { id: 12, game_id: 1, player_id: 12, status: 'registered', player_name: '林海', position: '中场' },
];

// 队伍数据 - 添加 captain_id
const teams: any[] = [
  { id: 1, game_id: 2, team_name: '红队', score: 3, player_ids: [1, 3, 5, 7, 9, 11, 13, 15, 2], captain_id: 1 },
  { id: 2, game_id: 2, team_name: '蓝队', score: 2, player_ids: [2, 4, 6, 8, 10, 12, 14], captain_id: 2 },
  { id: 3, game_id: 3, team_name: '红队', score: 1, player_ids: [1, 3, 5, 7, 9, 11, 13, 2], captain_id: 1 },
  { id: 4, game_id: 3, team_name: '蓝队', score: 4, player_ids: [2, 4, 6, 8, 10, 12, 14, 15], captain_id: 2 },
];

// 比赛记录 - 记录每场比赛的积分明细
const gameRecords: any[] = [
  { 
    id: 1, 
    game_id: 2, 
    team_a_score: 3, 
    team_b_score: 2,
    team_a_players: [
      { player_id: 1, points: 4, is_captain: true },  // 胜队+3 + 队长+1 = 4
      { player_id: 3, points: 3 },
      { player_id: 5, points: 3 },
      { player_id: 7, points: 3 },
      { player_id: 9, points: 3 },
      { player_id: 11, points: 3 },
      { player_id: 13, points: 3 },
      { player_id: 15, points: 3 },
      { player_id: 2, points: 3 },
    ],
    team_b_players: [
      { player_id: 2, points: 1, is_captain: true },  // 败队+0 + 队长+1 = 1
      { player_id: 4, points: 0 },
      { player_id: 6, points: 0 },
      { player_id: 8, points: 0 },
      { player_id: 10, points: 0 },
      { player_id: 12, points: 0 },
      { player_id: 14, points: 0 },
    ]
  },
  { 
    id: 2, 
    game_id: 3, 
    team_a_score: 1, 
    team_b_score: 4,
    team_a_players: [
      { player_id: 1, points: 1, is_captain: true },  // 败队+0 + 队长+1 = 1
      { player_id: 3, points: 0 },
      { player_id: 5, points: 0 },
      { player_id: 7, points: 0 },
      { player_id: 9, points: 0 },
      { player_id: 11, points: 0 },
      { player_id: 13, points: 0 },
      { player_id: 2, points: 0 },
    ],
    team_b_players: [
      { player_id: 2, points: 4, is_captain: true },  // 胜队+3 + 队长+1 = 4
      { player_id: 4, points: 3 },
      { player_id: 6, points: 3 },
      { player_id: 8, points: 3 },
      { player_id: 10, points: 3 },
      { player_id: 12, points: 3 },
      { player_id: 14, points: 3 },
      { player_id: 15, points: 3 },
    ]
  }
];

// 健康检查
app.get('/api/v1/health', (req, res) => {
  console.log('Health check success');
  res.status(200).json({ status: 'ok' });
});

// ==================== 球员 API ====================

// 获取所有球员
app.get('/api/v1/players', (req, res) => {
  res.json(players);
});

// 获取单个球员
app.get('/api/v1/players/:id', (req, res) => {
  const player = players.find(p => p.id === parseInt(req.params.id));
  if (!player) {
    return res.status(404).json({ error: 'Player not found' });
  }
  res.json(player);
});

// 创建球员
app.post('/api/v1/players', (req, res) => {
  const { name, phone, position } = req.body;
  const newPlayer = {
    id: players.length + 1,
    name,
    phone,
    position,
    total_games: 0,
    total_goals: 0,
    total_points: 0
  };
  players.push(newPlayer);
  res.status(201).json(newPlayer);
});

// 更新球员
app.put('/api/v1/players/:id', (req, res) => {
  const index = players.findIndex(p => p.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Player not found' });
  }
  players[index] = { ...players[index], ...req.body };
  res.json(players[index]);
});

// 删除球员
app.delete('/api/v1/players/:id', (req, res) => {
  const index = players.findIndex(p => p.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Player not found' });
  }
  players.splice(index, 1);
  res.json({ message: 'Player deleted successfully' });
});

// ==================== 比赛 API ====================

// 获取所有比赛
app.get('/api/v1/games', (req, res) => {
  res.json(games.map(g => ({
    ...g,
    registered_count: registrations.filter(r => r.game_id === g.id).length
  })));
});

// 获取即将到来的比赛
app.get('/api/v1/games/upcoming', (req, res) => {
  const upcomingGames = games
    .filter(g => g.status === 'upcoming')
    .map(g => ({
      ...g,
      registered_count: registrations.filter(r => r.game_id === g.id).length
    }));
  res.json(upcomingGames);
});

// 获取已结束的比赛
app.get('/api/v1/games/finished', (req, res) => {
  const finishedGames = games.filter(g => g.status === 'finished');
  res.json(finishedGames.map(g => {
    const gameTeams = teams.filter(t => t.game_id === g.id);
    const teamA = gameTeams.find(t => t.team_name === '红队');
    const teamB = gameTeams.find(t => t.team_name === '蓝队');
    return {
      ...g,
      registered_count: registrations.filter(r => r.game_id === g.id).length,
      team_a_score: teamA?.score,
      team_b_score: teamB?.score,
      team_a_captain_id: teamA?.captain_id,
      team_b_captain_id: teamB?.captain_id
    };
  }));
});

// 获取单个比赛
app.get('/api/v1/games/:id', (req, res) => {
  const game = games.find(g => g.id === parseInt(req.params.id));
  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }
  const gameRegistrations = registrations
    .filter(r => r.game_id === game.id)
    .map(r => {
      const player = players.find(p => p.id === r.player_id);
      return { ...r, name: player?.name, position: player?.position };
    });
  const gameTeams = teams.filter(t => t.game_id === game.id);
  res.json({
    ...game,
    registrations: gameRegistrations,
    teams: gameTeams.map(t => ({
      ...t,
      players: t.player_ids.map((pid: number) => players.find(p => p.id === pid)).filter(Boolean)
    }))
  });
});

// 创建比赛
app.post('/api/v1/games', (req, res) => {
  const { title, game_date, location, total_slots } = req.body;
  const newGame = {
    id: games.length + 1,
    title,
    game_date,
    location,
    status: 'upcoming',
    total_slots: total_slots || 22,
    registered_count: 0
  };
  games.push(newGame);
  res.status(201).json(newGame);
});

// 更新比赛
app.put('/api/v1/games/:id', (req, res) => {
  const index = games.findIndex(g => g.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Game not found' });
  }
  games[index] = { ...games[index], ...req.body };
  res.json(games[index]);
});

// 删除比赛
app.delete('/api/v1/games/:id', (req, res) => {
  const index = games.findIndex(g => g.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Game not found' });
  }
  games.splice(index, 1);
  // 删除相关的报名和队伍
  const filteredRegs = registrations.filter(r => r.game_id !== parseInt(req.params.id));
  registrations.length = 0;
  registrations.push(...filteredRegs);
  const filteredTeams = teams.filter(t => t.game_id !== parseInt(req.params.id));
  teams.length = 0;
  teams.push(...filteredTeams);
  res.json({ message: 'Game deleted successfully' });
});

// ==================== 报名 API ====================

// 报名参加比赛
app.post('/api/v1/games/:id/register', (req, res) => {
  const { player_id } = req.body;
  const gameId = parseInt(req.params.id);
  const game = games.find(g => g.id === gameId);
  
  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }
  if (game.status !== 'upcoming') {
    return res.status(400).json({ error: 'Cannot register for this game' });
  }
  
  const existingReg = registrations.find(r => r.game_id === gameId && r.player_id === player_id);
  if (existingReg) {
    return res.status(400).json({ error: 'Already registered' });
  }
  
  const player = players.find(p => p.id === player_id);
  const newReg = {
    id: registrations.length + 1,
    game_id: gameId,
    player_id,
    status: 'registered',
    player_name: player?.name,
    position: player?.position
  };
  registrations.push(newReg);
  res.status(201).json(newReg);
});

// 取消报名
app.delete('/api/v1/games/:id/register/:playerId', (req, res) => {
  const gameId = parseInt(req.params.id);
  const playerId = parseInt(req.params.playerId);
  const index = registrations.findIndex(r => r.game_id === gameId && r.player_id === playerId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Registration not found' });
  }
  registrations.splice(index, 1);
  res.json({ message: 'Registration cancelled successfully' });
});

// 获取比赛报名列表
app.get('/api/v1/games/:id/registrations', (req, res) => {
  const gameId = parseInt(req.params.id);
  const gameRegistrations = registrations
    .filter(r => r.game_id === gameId)
    .map(r => {
      const player = players.find(p => p.id === r.player_id);
      return { ...r, name: player?.name, position: player?.position };
    });
  res.json(gameRegistrations);
});

// ==================== 分组 API ====================

// 创建分组（手动设置队长）
app.post('/api/v1/games/:id/groups', (req, res) => {
  const gameId = parseInt(req.params.id);
  const { team_a_players, team_b_players, team_a_captain, team_b_captain } = req.body;
  
  // 删除旧分组
  const filteredTeams = teams.filter(t => t.game_id !== gameId);
  teams.length = 0;
  teams.push(...filteredTeams);
  
  const teamA = {
    id: teams.length + 1,
    game_id: gameId,
    team_name: '红队',
    score: 0,
    player_ids: team_a_players || [],
    captain_id: team_a_captain || null
  };
  const teamB = {
    id: teams.length + 2,
    game_id: gameId,
    team_name: '蓝队',
    score: 0,
    player_ids: team_b_players || [],
    captain_id: team_b_captain || null
  };
  teams.push(teamA, teamB);
  
  res.json({
    team_a: { 
      ...teamA, 
      players: teamA.player_ids.map((pid: number) => {
        const p = players.find(pl => pl.id === pid);
        return p ? { ...p, is_captain: pid === team_a_captain } : null;
      }).filter(Boolean)
    },
    team_b: { 
      ...teamB, 
      players: teamB.player_ids.map((pid: number) => {
        const p = players.find(pl => pl.id === pid);
        return p ? { ...p, is_captain: pid === team_b_captain } : null;
      }).filter(Boolean)
    }
  });
});

// 自动随机分组（随机选择队长）
app.post('/api/v1/games/:id/auto-group', (req, res) => {
  const gameId = parseInt(req.params.id);
  const gameRegistrations = registrations.filter(r => r.game_id === gameId);
  const playerIds = gameRegistrations.map(r => r.player_id);
  
  if (playerIds.length < 2) {
    return res.status(400).json({ error: 'Not enough players to form teams' });
  }
  
  // 随机打乱
  const shuffled = [...playerIds].sort(() => Math.random() - 0.5);
  const mid = Math.floor(shuffled.length / 2);
  const team_a_players = shuffled.slice(0, mid);
  const team_b_players = shuffled.slice(mid);
  
  // 随机选择队长（每队第一个球员）
  const team_a_captain = team_a_players[0];
  const team_b_captain = team_b_players[0];
  
  // 删除旧分组
  const filteredTeams = teams.filter(t => t.game_id !== gameId);
  teams.length = 0;
  teams.push(...filteredTeams);
  
  const teamA = {
    id: teams.length + 1,
    game_id: gameId,
    team_name: '红队',
    score: 0,
    player_ids: team_a_players,
    captain_id: team_a_captain
  };
  const teamB = {
    id: teams.length + 2,
    game_id: gameId,
    team_name: '蓝队',
    score: 0,
    player_ids: team_b_players,
    captain_id: team_b_captain
  };
  teams.push(teamA, teamB);
  
  res.json({
    team_a: { 
      ...teamA, 
      players: teamA.player_ids.map((pid: number) => {
        const p = players.find(pl => pl.id === pid);
        return p ? { ...p, is_captain: pid === team_a_captain } : null;
      }).filter(Boolean)
    },
    team_b: { 
      ...teamB, 
      players: teamB.player_ids.map((pid: number) => {
        const p = players.find(pl => pl.id === pid);
        return p ? { ...p, is_captain: pid === team_b_captain } : null;
      }).filter(Boolean)
    }
  });
});

// 获取分组
app.get('/api/v1/games/:id/teams', (req, res) => {
  const gameId = parseInt(req.params.id);
  const gameTeams = teams.filter(t => t.game_id === gameId);
  
  const result: any = {};
  for (const t of gameTeams) {
    if (t.team_name === '红队') {
      result.team_a = {
        ...t,
        players: t.player_ids.map((pid: number) => {
          const p = players.find(pl => pl.id === pid);
          return p ? { ...p, is_captain: pid === t.captain_id } : null;
        }).filter(Boolean)
      };
    } else if (t.team_name === '蓝队') {
      result.team_b = {
        ...t,
        players: t.player_ids.map((pid: number) => {
          const p = players.find(pl => pl.id === pid);
          return p ? { ...p, is_captain: pid === t.captain_id } : null;
        }).filter(Boolean)
      };
    }
  }
  
  res.json(result);
});

// 设置队长
app.put('/api/v1/games/:id/teams/:teamName/captain', (req, res) => {
  const gameId = parseInt(req.params.id);
  const { teamName } = req.params;
  const { captain_id } = req.body;
  
  const team = teams.find(t => t.game_id === gameId && t.team_name === teamName);
  if (!team) {
    return res.status(404).json({ error: 'Team not found' });
  }
  
  // 验证 captain_id 是否在队伍中
  if (!team.player_ids.includes(captain_id)) {
    return res.status(400).json({ error: 'Captain must be a team member' });
  }
  
  team.captain_id = captain_id;
  res.json({ success: true, captain_id, team_name: teamName });
});

// ==================== 分数 API ====================

// 记录比分并计算积分
app.post('/api/v1/games/:id/scores', (req, res) => {
  const gameId = parseInt(req.params.id);
  const { team_a_score, team_b_score } = req.body;
  
  // 获取球队
  const gameTeams = teams.filter(t => t.game_id === gameId);
  const teamA = gameTeams.find(t => t.team_name === '红队');
  const teamB = gameTeams.find(t => t.team_name === '蓝队');
  
  if (!teamA || !teamB) {
    return res.status(400).json({ error: 'Teams not set up for this game' });
  }
  
  // 更新球队比分
  teamA.score = team_a_score;
  teamB.score = team_b_score;
  
  // 计算积分
  const WIN_POINTS = 3;    // 胜队积分
  const DRAW_POINTS = 1;   // 平局积分
  const CAPTAIN_BONUS = 1; // 队长额外积分
  
  const teamARecord: any[] = [];
  const teamBRecord: any[] = [];
  
  let aPoints = DRAW_POINTS;
  let bPoints = DRAW_POINTS;
  
  if (team_a_score > team_b_score) {
    // 红队胜
    aPoints = WIN_POINTS;
    bPoints = 0;
  } else if (team_b_score > team_a_score) {
    // 蓝队胜
    aPoints = 0;
    bPoints = WIN_POINTS;
  }
  // 平局保持 DRAW_POINTS
  
  // 计算红队积分
  for (const pid of teamA.player_ids) {
    let points = aPoints;
    if (pid === teamA.captain_id) {
      points += CAPTAIN_BONUS;
    }
    teamARecord.push({ player_id: pid, points, is_captain: pid === teamA.captain_id });
    
    // 更新球员总积分
    const player = players.find(p => p.id === pid);
    if (player) {
      player.total_points = (player.total_points || 0) + points;
      player.total_games = (player.total_games || 0) + 1;
    }
  }
  
  // 计算蓝队积分
  for (const pid of teamB.player_ids) {
    let points = bPoints;
    if (pid === teamB.captain_id) {
      points += CAPTAIN_BONUS;
    }
    teamBRecord.push({ player_id: pid, points, is_captain: pid === teamB.captain_id });
    
    // 更新球员总积分
    const player = players.find(p => p.id === pid);
    if (player) {
      player.total_points = (player.total_points || 0) + points;
      player.total_games = (player.total_games || 0) + 1;
    }
  }
  
  // 保存比赛记录
  const record = {
    id: gameRecords.length + 1,
    game_id: gameId,
    team_a_score,
    team_b_score,
    team_a_players: teamARecord,
    team_b_players: teamBRecord
  };
  gameRecords.push(record);
  
  // 更新比赛状态
  const game = games.find(g => g.id === gameId);
  if (game) {
    game.status = 'finished';
  }
  
  res.json({
    game_id: gameId,
    team_a: { ...teamA, players: teamARecord },
    team_b: { ...teamB, players: teamBRecord },
    status: 'finished'
  });
});

// 获取比赛比分
app.get('/api/v1/games/:id/scores', (req, res) => {
  const gameId = parseInt(req.params.id);
  const gameTeams = teams.filter(t => t.game_id === gameId);
  
  // 获取比赛记录
  const record = gameRecords.find(r => r.game_id === gameId);
  
  res.json({
    teams: gameTeams,
    record: record || null
  });
});

// 获取比赛积分明细
app.get('/api/v1/games/:id/points-detail', (req, res) => {
  const gameId = parseInt(req.params.id);
  const record = gameRecords.find(r => r.game_id === gameId);
  
  if (!record) {
    return res.status(404).json({ error: 'No record found for this game' });
  }
  
  // 获取球员详细信息
  const teamAPlayers = record.team_a_players.map((p: any) => {
    const player = players.find(pl => pl.id === p.player_id);
    return { ...player, points: p.points, is_captain: p.is_captain };
  });
  
  const teamBPlayers = record.team_b_players.map((p: any) => {
    const player = players.find(pl => pl.id === p.player_id);
    return { ...player, points: p.points, is_captain: p.is_captain };
  });
  
  res.json({
    game_id: gameId,
    team_a_score: record.team_a_score,
    team_b_score: record.team_b_score,
    team_a_players: teamAPlayers,
    team_b_players: teamBPlayers
  });
});

// ==================== 统计 API ====================

// 获取球员统计
app.get('/api/v1/stats/players', (req, res) => {
  const stats = players.map(p => ({
    ...p,
    games_played: registrations.filter(r => r.player_id === p.id).length +
                  teams.filter(t => t.player_ids.includes(p.id)).length
  }));
  res.json(stats);
});

// 获取射手榜
app.get('/api/v1/stats/top-scorers', (req, res) => {
  const topScorers = [...players]
    .sort((a, b) => b.total_goals - a.total_goals)
    .slice(0, 10);
  res.json(topScorers);
});

// 获取积分榜
app.get('/api/v1/stats/top-points', (req, res) => {
  const topPoints = [...players]
    .sort((a, b) => (b.total_points || 0) - (a.total_points || 0))
    .slice(0, 10);
  res.json(topPoints);
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}/`);
});
