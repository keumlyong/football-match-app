import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, Alert, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { getUpcomingGames, getGameTeams, autoGroup, recordScore, getPlayers, setCaptain, getGamePointsDetail } from '@/utils/api';

interface Game {
  id: number;
  title: string;
  game_date: string;
  location: string;
  status: string;
}

interface Player {
  id: number;
  name: string;
  position: string;
  is_captain?: boolean;
}

interface Team {
  team_name: string;
  player_ids: number[];
  players: Player[];
  score?: number;
  captain_id?: number;
}

interface GameTeams {
  team_a?: Team;
  team_b?: Team;
}

interface PointsDetail {
  team_a_score: number;
  team_b_score: number;
  team_a_players: any[];
  team_b_players: any[];
}

export default function GroupsScreen() {
  const insets = useSafeAreaInsets();
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [teams, setTeams] = useState<GameTeams>({});
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [scoreModalVisible, setScoreModalVisible] = useState(false);
  const [pointsModalVisible, setPointsModalVisible] = useState(false);
  const [pointsDetail, setPointsDetail] = useState<PointsDetail | null>(null);
  const [teamAScore, setTeamAScore] = useState('');
  const [teamBScore, setTeamBScore] = useState('');
  const [selectingCaptainFor, setSelectingCaptainFor] = useState<'team_a' | 'team_b' | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const gamesData = await getUpcomingGames();
      setGames(gamesData);
      const playersData = await getPlayers();
      setAllPlayers(playersData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const fetchTeams = async (gameId: number) => {
    try {
      const data = await getGameTeams(gameId);
      setTeams(data);
    } catch (error) {
      console.error('Failed to fetch teams:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const openGroupModal = async (game: Game) => {
    setSelectedGame(game);
    await fetchTeams(game.id);
    setModalVisible(true);
  };

  const handleAutoGroup = async () => {
    if (!selectedGame) return;
    try {
      const result = await autoGroup(selectedGame.id);
      setTeams(result);
    } catch (error) {
      console.error('Failed to auto group:', error);
    }
  };

  const handleSelectCaptain = async (playerId: number) => {
    if (!selectedGame || !selectingCaptainFor) return;
    
    try {
      const teamName = selectingCaptainFor === 'team_a' ? '红队' : '蓝队';
      await setCaptain(selectedGame.id, teamName, playerId);
      await fetchTeams(selectedGame.id);
      setSelectingCaptainFor(null);
    } catch (error) {
      console.error('Failed to set captain:', error);
      Alert.alert('错误', '设置队长失败');
    }
  };

  const openScoreModal = () => {
    setScoreModalVisible(true);
  };

  const handleRecordScore = async () => {
    if (!selectedGame) return;
    const scoreA = parseInt(teamAScore) || 0;
    const scoreB = parseInt(teamBScore) || 0;
    
    if (!teams.team_a || !teams.team_b) {
      Alert.alert('错误', '请先进行分组');
      return;
    }
    
    try {
      await recordScore(selectedGame.id, scoreA, scoreB);
      Alert.alert('成功', `比分已记录！\n红队 ${scoreA} : ${scoreB} 蓝队\n\n积分计算：\n胜队每人+3分\n队长额外+1分\n平局每队+1分`);
      setScoreModalVisible(false);
      setModalVisible(false);
      setTeamAScore('');
      setTeamBScore('');
      await fetchData();
    } catch (error) {
      console.error('Failed to record score:', error);
      Alert.alert('错误', '记录比分失败');
    }
  };

  const handleViewPoints = async () => {
    if (!selectedGame) return;
    try {
      const detail = await getGamePointsDetail(selectedGame.id);
      setPointsDetail(detail);
      setPointsModalVisible(true);
    } catch (error) {
      console.error('Failed to get points detail:', error);
      Alert.alert('错误', '获取积分详情失败');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  };

  const getPositionColor = (position: string) => {
    switch (position) {
      case '前锋': return 'bg-red-100 text-red-700';
      case '中场': return 'bg-yellow-100 text-yellow-700';
      case '后卫': return 'bg-blue-100 text-blue-700';
      case '守门员': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPlayerCount = (team: Team | undefined) => {
    if (!team || !team.players) return 0;
    return team.players.length;
  };

  const getTeamScore = (team: Team | undefined) => {
    return team?.score !== undefined ? team.score : '-';
  };

  const getCaptainName = (team: Team | undefined) => {
    if (!team || !team.captain_id) return '未设置';
    const captain = team.players?.find(p => p.id === team.captain_id);
    return captain?.name || '未设置';
  };

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View className="px-5 pt-4 pb-6 bg-emerald-600">
          <Text className="text-white text-2xl font-bold">分组管理</Text>
          <Text className="text-emerald-100 text-sm mt-1">管理比赛队伍分组与比分</Text>
        </View>

        {/* Points Rules */}
        <View className="px-5 mt-4">
          <View className="bg-amber-50 rounded-2xl p-4 border border-amber-200">
            <View className="flex-row items-center mb-2">
              <FontAwesome6 name="circle-info" size={16} color="#F59E0B" />
              <Text className="text-amber-800 font-bold ml-2">积分规则</Text>
            </View>
            <Text className="text-amber-700 text-sm">胜队每人+3分，败队不加分</Text>
            <Text className="text-amber-700 text-sm">平局每队+1分</Text>
            <Text className="text-amber-700 text-sm">队长额外+1分（无论输赢）</Text>
          </View>
        </View>

        {/* Games List */}
        <View className="px-5 mt-4">
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900">待分组比赛</Text>
              <FontAwesome6 name="shuffle" size={18} color="#059669" />
            </View>

            {games.length === 0 ? (
              <View className="py-8 items-center">
                <FontAwesome6 name="users-slash" size={40} color="#D1D5DB" />
                <Text className="text-gray-400 mt-3">暂无待分组的比赛</Text>
              </View>
            ) : (
              games.map((game) => (
                <TouchableOpacity
                  key={game.id}
                  className="flex-row items-center p-3 bg-gray-50 rounded-xl mb-3"
                  onPress={() => openGroupModal(game)}
                >
                  <View className="w-12 h-12 bg-emerald-100 rounded-xl items-center justify-center">
                    <FontAwesome6 name="people-group" size={24} color="#059669" />
                  </View>
                  <View className="flex-1 ml-3">
                    <Text className="font-semibold text-gray-900">{game.title}</Text>
                    <View className="flex-row items-center mt-1">
                      <FontAwesome6 name="clock" size={12} color="#9CA3AF" />
                      <Text className="text-gray-500 text-sm ml-1">{formatDate(game.game_date)}</Text>
                    </View>
                    <View className="flex-row items-center mt-1">
                      <FontAwesome6 name="location-dot" size={12} color="#9CA3AF" />
                      <Text className="text-gray-500 text-sm ml-1">{game.location}</Text>
                    </View>
                  </View>
                  <View className="flex-row items-center">
                    <FontAwesome6 name="chevron-right" size={16} color="#9CA3AF" />
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* Group Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-gray-50">
          {/* Modal Header */}
          <View className="bg-white px-5 py-4 border-b border-gray-200">
            <View className="flex-row items-center justify-between">
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <FontAwesome6 name="xmark" size={20} color="#374151" />
              </TouchableOpacity>
              <Text className="text-lg font-bold text-gray-900">{selectedGame?.title}</Text>
              <TouchableOpacity onPress={openScoreModal}>
                <Text className="text-emerald-600 font-medium">记分</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }}>
            {/* Auto Group Button */}
            <TouchableOpacity
              className="bg-emerald-600 rounded-2xl p-4 mb-4 flex-row items-center justify-center"
              onPress={handleAutoGroup}
            >
              <FontAwesome6 name="shuffle" size={18} color="white" />
              <Text className="text-white font-bold text-lg ml-2">随机分组（自动选队长）</Text>
            </TouchableOpacity>

            {/* Teams */}
            <View className="flex-row -mx-2">
              {/* Team A */}
              <View className="flex-1 px-2">
                <View className="bg-red-50 rounded-2xl p-3 mb-3">
                  <View className="flex-row items-center justify-center mb-2">
                    <View className="w-6 h-6 bg-red-100 rounded-full items-center justify-center mr-2">
                      <FontAwesome6 name="shirt" size={14} color="#DC2626" />
                    </View>
                    <Text className="text-red-700 font-bold">红队</Text>
                  </View>
                  <View className="bg-red-100 rounded-lg px-2 py-1 mb-2">
                    <Text className="text-red-700 text-sm text-center">队长: {getCaptainName(teams.team_a)}</Text>
                  </View>
                  <View className="flex-row justify-between items-center mb-2">
                    <Text className="text-gray-500 text-sm">{getPlayerCount(teams.team_a)}人</Text>
                    <Text className="text-red-700 font-bold">{getTeamScore(teams.team_a)}球</Text>
                  </View>
                </View>
                
                {teams.team_a?.players?.map((player) => (
                  <TouchableOpacity
                    key={`teamA-${player.id}`}
                    className={`bg-white rounded-xl p-3 mb-2 shadow-sm ${player.id === teams.team_a?.captain_id ? 'border-2 border-red-500' : ''}`}
                    onPress={() => setSelectingCaptainFor('team_a')}
                  >
                    <View className="flex-row items-center">
                      <View className={`w-8 h-8 rounded-full items-center justify-center ${player.id === teams.team_a?.captain_id ? 'bg-red-500' : 'bg-red-100'}`}>
                        <Text className={`font-bold text-sm ${player.id === teams.team_a?.captain_id ? 'text-white' : 'text-red-700'}`}>
                          {player.name?.[0]}
                        </Text>
                      </View>
                      <View className="ml-2 flex-1">
                        <View className="flex-row items-center">
                          <Text className="text-gray-900 text-sm font-medium">{player.name}</Text>
                          {player.id === teams.team_a?.captain_id && (
                            <View className="bg-red-500 px-1.5 py-0.5 rounded ml-1">
                              <Text className="text-white text-xs">队长</Text>
                            </View>
                          )}
                        </View>
                        <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded w-fit`}>{player.position}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}

                {(!teams.team_a?.players || teams.team_a.players.length === 0) && (
                  <View className="bg-white rounded-xl p-6 items-center shadow-sm">
                    <Text className="text-gray-400">暂无球员</Text>
                  </View>
                )}
              </View>

              {/* Team B */}
              <View className="flex-1 px-2">
                <View className="bg-blue-50 rounded-2xl p-3 mb-3">
                  <View className="flex-row items-center justify-center mb-2">
                    <View className="w-6 h-6 bg-blue-100 rounded-full items-center justify-center mr-2">
                      <FontAwesome6 name="shirt" size={14} color="#2563EB" />
                    </View>
                    <Text className="text-blue-700 font-bold">蓝队</Text>
                  </View>
                  <View className="bg-blue-100 rounded-lg px-2 py-1 mb-2">
                    <Text className="text-blue-700 text-sm text-center">队长: {getCaptainName(teams.team_b)}</Text>
                  </View>
                  <View className="flex-row justify-between items-center mb-2">
                    <Text className="text-gray-500 text-sm">{getPlayerCount(teams.team_b)}人</Text>
                    <Text className="text-blue-700 font-bold">{getTeamScore(teams.team_b)}球</Text>
                  </View>
                </View>
                
                {teams.team_b?.players?.map((player) => (
                  <TouchableOpacity
                    key={`teamB-${player.id}`}
                    className={`bg-white rounded-xl p-3 mb-2 shadow-sm ${player.id === teams.team_b?.captain_id ? 'border-2 border-blue-500' : ''}`}
                    onPress={() => setSelectingCaptainFor('team_b')}
                  >
                    <View className="flex-row items-center">
                      <View className={`w-8 h-8 rounded-full items-center justify-center ${player.id === teams.team_b?.captain_id ? 'bg-blue-500' : 'bg-blue-100'}`}>
                        <Text className={`font-bold text-sm ${player.id === teams.team_b?.captain_id ? 'text-white' : 'text-blue-700'}`}>
                          {player.name?.[0]}
                        </Text>
                      </View>
                      <View className="ml-2 flex-1">
                        <View className="flex-row items-center">
                          <Text className="text-gray-900 text-sm font-medium">{player.name}</Text>
                          {player.id === teams.team_b?.captain_id && (
                            <View className="bg-blue-500 px-1.5 py-0.5 rounded ml-1">
                              <Text className="text-white text-xs">队长</Text>
                            </View>
                          )}
                        </View>
                        <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded w-fit`}>{player.position}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}

                {(!teams.team_b?.players || teams.team_b.players.length === 0) && (
                  <View className="bg-white rounded-xl p-6 items-center shadow-sm">
                    <Text className="text-gray-400">暂无球员</Text>
                  </View>
                )}
              </View>
            </View>

            {/* View Points Button */}
            {selectedGame?.status === 'finished' && (
              <TouchableOpacity
                className="bg-amber-500 rounded-2xl p-4 mt-4 flex-row items-center justify-center"
                onPress={handleViewPoints}
              >
                <FontAwesome6 name="trophy" size={18} color="white" />
                <Text className="text-white font-bold text-lg ml-2">查看本场积分</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Score Modal */}
      <Modal
        visible={scoreModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setScoreModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <Text className="text-xl font-bold text-gray-900 text-center mb-4">记录比分</Text>
            
            {/* Rules Reminder */}
            <View className="bg-amber-50 rounded-xl p-3 mb-4">
              <Text className="text-amber-700 text-xs text-center">记分后自动计算积分</Text>
            </View>
            
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 items-center">
                <View className="w-12 h-12 bg-red-100 rounded-full items-center justify-center mb-2">
                  <FontAwesome6 name="shirt" size={24} color="#DC2626" />
                </View>
                <Text className="text-red-700 font-bold">红队</Text>
              </View>
              
              <View className="flex-row items-center px-2">
                <TextInput
                  className="w-14 h-14 bg-gray-100 rounded-xl text-center text-2xl font-bold mx-1"
                  keyboardType="number-pad"
                  value={teamAScore}
                  onChangeText={setTeamAScore}
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                />
                <Text className="text-gray-400 text-xl mx-1">-</Text>
                <TextInput
                  className="w-14 h-14 bg-gray-100 rounded-xl text-center text-2xl font-bold mx-1"
                  keyboardType="number-pad"
                  value={teamBScore}
                  onChangeText={setTeamBScore}
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              
              <View className="flex-1 items-center">
                <View className="w-12 h-12 bg-blue-100 rounded-full items-center justify-center mb-2">
                  <FontAwesome6 name="shirt" size={24} color="#2563EB" />
                </View>
                <Text className="text-blue-700 font-bold">蓝队</Text>
              </View>
            </View>

            <View className="flex-row mt-4">
              <TouchableOpacity
                className="flex-1 py-3 rounded-xl bg-gray-100 mr-2"
                onPress={() => setScoreModalVisible(false)}
              >
                <Text className="text-gray-600 text-center font-medium">取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 py-3 rounded-xl bg-emerald-600 ml-2"
                onPress={handleRecordScore}
              >
                <Text className="text-white text-center font-medium">确认并计算积分</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Captain Selection Modal */}
      <Modal
        visible={selectingCaptainFor !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectingCaptainFor(null)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm max-h-[70%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">
                选择{selectingCaptainFor === 'team_a' ? '红队' : '蓝队'}队长
              </Text>
              <TouchableOpacity onPress={() => setSelectingCaptainFor(null)}>
                <FontAwesome6 name="xmark" size={20} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView className="max-h-64">
              {(selectingCaptainFor === 'team_a' ? teams.team_a?.players : teams.team_b?.players)?.map((player) => (
                <TouchableOpacity
                  key={`captain-select-${player.id}`}
                  className="flex-row items-center p-3 border-b border-gray-100 last:border-0"
                  onPress={() => handleSelectCaptain(player.id)}
                >
                  <View className="w-10 h-10 bg-emerald-100 rounded-full items-center justify-center mr-3">
                    <Text className="text-emerald-700 font-bold">{player.name?.[0]}</Text>
                  </View>
                  <View>
                    <Text className="text-gray-900 font-medium">{player.name}</Text>
                    <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded w-fit`}>{player.position}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Points Detail Modal */}
      <Modal
        visible={pointsModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setPointsModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">本场积分</Text>
              <TouchableOpacity onPress={() => setPointsModalVisible(false)}>
                <FontAwesome6 name="xmark" size={20} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Score Display */}
            <View className="flex-row items-center justify-between bg-gray-50 rounded-xl p-4 mb-4">
              <View className="flex-1 items-center">
                <Text className="text-2xl font-bold text-red-600">{pointsDetail?.team_a_score || 0}</Text>
                <Text className="text-red-600 font-medium">红队</Text>
              </View>
              <Text className="text-gray-400 text-xl">:</Text>
              <View className="flex-1 items-center">
                <Text className="text-2xl font-bold text-blue-600">{pointsDetail?.team_b_score || 0}</Text>
                <Text className="text-blue-600 font-medium">蓝队</Text>
              </View>
            </View>

            <ScrollView className="max-h-96">
              {/* Team A Players */}
              <Text className="text-red-600 font-bold mb-2">红队</Text>
              <View className="bg-red-50 rounded-xl p-3 mb-4">
                {pointsDetail?.team_a_players?.map((player, index) => (
                  <View key={`ta-${index}`} className="flex-row items-center justify-between py-2 border-b border-red-100 last:border-0">
                    <View className="flex-row items-center">
                      <View className="w-8 h-8 bg-red-100 rounded-full items-center justify-center mr-2">
                        <Text className="text-red-700 font-bold text-sm">{player.name?.[0]}</Text>
                      </View>
                      <View>
                        <View className="flex-row items-center">
                          <Text className="text-gray-900">{player.name}</Text>
                          {player.is_captain && (
                            <View className="bg-red-500 px-1 py-0.5 rounded ml-1">
                              <Text className="text-white text-xs">队长</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                    <View className="flex-row items-center">
                      <Text className="text-emerald-600 font-bold">+{player.points}分</Text>
                    </View>
                  </View>
                ))}
              </View>

              {/* Team B Players */}
              <Text className="text-blue-600 font-bold mb-2">蓝队</Text>
              <View className="bg-blue-50 rounded-xl p-3">
                {pointsDetail?.team_b_players?.map((player, index) => (
                  <View key={`tb-${index}`} className="flex-row items-center justify-between py-2 border-b border-blue-100 last:border-0">
                    <View className="flex-row items-center">
                      <View className="w-8 h-8 bg-blue-100 rounded-full items-center justify-center mr-2">
                        <Text className="text-blue-700 font-bold text-sm">{player.name?.[0]}</Text>
                      </View>
                      <View>
                        <View className="flex-row items-center">
                          <Text className="text-gray-900">{player.name}</Text>
                          {player.is_captain && (
                            <View className="bg-blue-500 px-1 py-0.5 rounded ml-1">
                              <Text className="text-white text-xs">队长</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                    <View className="flex-row items-center">
                      <Text className="text-emerald-600 font-bold">+{player.points}分</Text>
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
