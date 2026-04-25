// API 服务 - 足球队比赛管理

export const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || 'http://localhost:9091';

// 球员相关
export async function getPlayers() {
  const response = await fetch(`${API_BASE}/api/v1/players`);
  return response.json();
}

export async function getPlayer(id: number) {
  const response = await fetch(`${API_BASE}/api/v1/players/${id}`);
  return response.json();
}

export async function createPlayer(data: { name: string; phone?: string; position?: string }) {
  const response = await fetch(`${API_BASE}/api/v1/players`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

// 比赛相关
export async function getGames() {
  const response = await fetch(`${API_BASE}/api/v1/games`);
  return response.json();
}

export async function getUpcomingGames() {
  const response = await fetch(`${API_BASE}/api/v1/games/upcoming`);
  return response.json();
}

export async function getFinishedGames() {
  const response = await fetch(`${API_BASE}/api/v1/games/finished`);
  return response.json();
}

// 获取需要补录的比赛
export async function getNeedSupplementGames() {
  const response = await fetch(`${API_BASE}/api/v1/games/need-supplement`);
  return response.json();
}

export async function getGame(id: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${id}`);
  return response.json();
}

// 获取比赛详情（含分组和记录）
export async function getGameDetail(id: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${id}`);
  return response.json();
}

export async function createGame(data: { 
  title: string; 
  game_date: string;
  end_time?: string;
  location?: string; 
  total_slots?: number;
  status?: string;
  enable_stats?: boolean;
}) {
  const response = await fetch(`${API_BASE}/api/v1/games`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function updateGame(id: number, data: any) {
  const response = await fetch(`${API_BASE}/api/v1/games/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

// 报名相关
export async function registerForGame(gameId: number, playerId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player_id: playerId }),
  });
  return response.json();
}

export async function cancelRegistration(gameId: number, playerId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/register/${playerId}`, {
    method: 'DELETE',
  });
  return response.json();
}

export async function getGameRegistrations(gameId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/registrations`);
  return response.json();
}

// 删除比赛
export async function deleteGame(gameId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Delete failed');
  }
  return response.json();
}

// 标记比赛为已结束
export async function finishGame(id: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${id}/finish`, {
    method: 'PATCH',
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Finish failed');
  }
  return response.json();
}

// 分组相关
export async function autoGroup(gameId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/auto-group`, {
    method: 'POST',
  });
  return response.json();
}

export async function createGroups(gameId: number, teamA: number[], teamB: number[], teamACaptain?: number, teamBCaptain?: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      team_a_players: teamA, 
      team_b_players: teamB,
      team_a_captain: teamACaptain,
      team_b_captain: teamBCaptain
    }),
  });
  return response.json();
}

export async function getGameTeams(gameId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/teams`);
  return response.json();
}

export async function setCaptain(gameId: number, teamName: string, captainId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/teams/${teamName}/captain`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ captain_id: captainId }),
  });
  return response.json();
}

// 分数和积分相关
export async function recordScore(gameId: number, teamAScore: number, teamBScore: number, 
  teamAGoals?: Record<number, number>, teamBGoals?: Record<number, number>,
  teamAAssists?: Record<number, number>, teamBAssists?: Record<number, number>) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      team_a_score: teamAScore, 
      team_b_score: teamBScore,
      team_a_goals: teamAGoals || {},
      team_b_goals: teamBGoals || {},
      team_a_assists: teamAAssists || {},
      team_b_assists: teamBAssists || {},
    }),
  });
  return response.json();
}

export async function getGameScores(gameId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/scores`);
  return response.json();
}

export async function getGamePointsDetail(gameId: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/points-detail`);
  return response.json();
}

// 统计相关
export async function getTopScorers() {
  const response = await fetch(`${API_BASE}/api/v1/stats/top-scorers`);
  return response.json();
}

export async function getTopAssists() {
  const response = await fetch(`${API_BASE}/api/v1/stats/top-assists`);
  return response.json();
}

export async function getPlayerStats() {
  const response = await fetch(`${API_BASE}/api/v1/stats/players`);
  return response.json();
}

export async function getTopPoints() {
  const response = await fetch(`${API_BASE}/api/v1/stats/top-points`);
  return response.json();
}

// 导出统计数据为 xlsx
export async function exportStats() {
  const response = await fetch(`${API_BASE}/api/v1/stats/export`);
  if (!response.ok) {
    throw new Error('Export failed');
  }
  return response.blob();
}
