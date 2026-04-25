// API 服务 - 足球队比赛管理

const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || 'http://localhost:9091';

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

export async function getGame(id: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${id}`);
  return response.json();
}

export async function createGame(data: { title: string; game_date: string; location?: string; total_slots?: number }) {
  const response = await fetch(`${API_BASE}/api/v1/games`, {
    method: 'POST',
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

// 分数相关
export async function recordScore(gameId: number, teamAScore: number, teamBScore: number) {
  const response = await fetch(`${API_BASE}/api/v1/games/${gameId}/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ team_a_score: teamAScore, team_b_score: teamBScore }),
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

export async function getPlayerStats() {
  const response = await fetch(`${API_BASE}/api/v1/stats/players`);
  return response.json();
}

export async function getTopPoints() {
  const response = await fetch(`${API_BASE}/api/v1/stats/top-points`);
  return response.json();
}
