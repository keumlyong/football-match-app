import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { getNeedSupplementGames, getGameTeams, recordScore, autoGroup, getPlayers } from '@/utils/api';

interface Game {
  id: number;
  title: string;
  game_date: string;
  location: string;
  registered_count: number;
  has_teams: boolean;
}

interface Player {
  id: number;
  name: string;
  position: string;
}

interface Team {
  team_name: string;
  player_ids: number[];
  players: Player[];
  captain_id?: number;
}

interface GameTeams {
  team_a?: Team;
  team_b?: Team;
}

export default function SupplementScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [teams, setTeams] = useState<GameTeams>({});
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [scoreModalVisible, setScoreModalVisible] = useState(false);
  const [teamAScore, setTeamAScore] = useState('');
  const [teamBScore, setTeamBScore] = useState('');
  const [playerGoals, setPlayerGoals] = useState<Record<number, string>>({});
  const [playerAssists, setPlayerAssists] = useState<Record<number, string>>({});
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const gamesData = await getNeedSupplementGames();
      setGames(gamesData);
      const playersData = await getPlayers();
      setAllPlayers(playersData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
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

  const openGameModal = async (game: Game) => {
    setSelectedGame(game);
    await fetchTeams(game.id);
    setModalVisible(true);
  };

  const fetchTeams = async (gameId: number) => {
    try {
      const data = await getGameTeams(gameId);
      setTeams(data);
    } catch (error) {
      console.error('Failed to fetch teams:', error);
    }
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

  const openScoreModal = () => {
    if (!teams.team_a?.player_ids?.length || !teams.team_b?.player_ids?.length) {
      Alert.alert('错误', '请先进行分组');
      return;
    }
    setScoreModalVisible(true);
  };

  const handleInputChange = (type: 'goals' | 'assists', playerId: number, value: string) => {
    if (type === 'goals') {
      setPlayerGoals(prev => ({ ...prev, [playerId]: value }));
    } else {
      setPlayerAssists(prev => ({ ...prev, [playerId]: value }));
    }
  };

  const handleRecordScore = async () => {
    if (!selectedGame) return;
    const scoreA = parseInt(teamAScore) || 0;
    const scoreB = parseInt(teamBScore) || 0;
    
    // 构建进球和助攻数据
    const teamAGoals: Record<number, number> = {};
    const teamBGoals: Record<number, number> = {};
    const teamAAssists: Record<number, number> = {};
    const teamBAssists: Record<number, number> = {};
    
    teams.team_a?.player_ids.forEach(p => {
      teamAGoals[p] = parseInt(playerGoals[p] || '0') || 0;
      teamAAssists[p] = parseInt(playerAssists[p] || '0') || 0;
    });
    
    teams.team_b?.player_ids.forEach(p => {
      teamBGoals[p] = parseInt(playerGoals[p] || '0') || 0;
      teamBAssists[p] = parseInt(playerAssists[p] || '0') || 0;
    });
    
    try {
      await recordScore(selectedGame.id, scoreA, scoreB, teamAGoals, teamBGoals, teamAAssists, teamBAssists);
      Alert.alert('成功', `补录完成！\n红队 ${scoreA} : ${scoreB} 蓝队`);
      setScoreModalVisible(false);
      setModalVisible(false);
      setTeamAScore('');
      setTeamBScore('');
      setPlayerGoals({});
      setPlayerAssists({});
      await fetchData();
    } catch (error) {
      console.error('Failed to record score:', error);
      Alert.alert('错误', '补录失败');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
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
        <View className="px-5 pt-4 pb-6 bg-amber-500">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => router.back()} className="mr-3">
              <FontAwesome6 name="arrow-left" size={20} color="white" />
            </TouchableOpacity>
            <View>
              <Text className="text-white text-2xl font-bold">比赛补录</Text>
              <Text className="text-amber-100 text-sm mt-1">为已结束的比赛补录比分和统计</Text>
            </View>
          </View>
        </View>

        {/* Games List */}
        <View className="px-5 -mt-4">
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            {games.length === 0 ? (
              <View className="py-8 items-center">
                <FontAwesome6 name="circle-check" size={40} color="#10B981" />
                <Text className="text-gray-500 mt-3">所有比赛已补录完成</Text>
              </View>
            ) : (
              games.map((game) => (
                <TouchableOpacity
                  key={game.id}
                  className="flex-row items-center p-3 bg-gray-50 rounded-xl mb-3 last:mb-0"
                  onPress={() => openGameModal(game)}
                >
                  <View className="w-12 h-12 bg-amber-100 rounded-xl items-center justify-center">
                    <FontAwesome6 name="pen-to-square" size={24} color="#F59E0B" />
                  </View>
                  <View className="flex-1 ml-3">
                    <Text className="font-semibold text-gray-900">{game.title}</Text>
                    <View className="flex-row items-center mt-1">
                      <FontAwesome6 name="calendar" size={12} color="#9CA3AF" />
                      <Text className="text-gray-500 text-sm ml-1">{formatDate(game.game_date)}</Text>
                    </View>
                    <View className="flex-row items-center mt-1">
                      <FontAwesome6 name="location-dot" size={12} color="#9CA3AF" />
                      <Text className="text-gray-500 text-sm ml-1">{game.location}</Text>
                    </View>
                  </View>
                  <View className="items-end">
                    <View className={`px-2 py-1 rounded-full ${game.has_teams ? 'bg-green-100' : 'bg-gray-100'}`}>
                      <Text className={`text-xs font-medium ${game.has_teams ? 'text-green-700' : 'text-gray-600'}`}>
                        {game.has_teams ? '已分组' : '待分组'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        {/* Instructions */}
        <View className="px-5 mt-6">
          <View className="bg-gray-50 rounded-2xl p-4">
            <Text className="text-gray-700 font-medium mb-2">补录说明</Text>
            <Text className="text-gray-500 text-sm mb-1">1. 选择需要补录的比赛</Text>
            <Text className="text-gray-500 text-sm mb-1">2. 如果比赛没有分组，先进行分组</Text>
            <Text className="text-gray-500 text-sm mb-1">3. 记录双方比分和球员进球/助攻</Text>
            <Text className="text-gray-500 text-sm">4. 系统将自动计算积分</Text>
          </View>
        </View>
      </ScrollView>

      {/* Game Detail Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-gray-50">
          <View className="bg-white px-5 py-4 border-b border-gray-200">
            <View className="flex-row items-center justify-between">
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <FontAwesome6 name="xmark" size={20} color="#374151" />
              </TouchableOpacity>
              <Text className="text-lg font-bold text-gray-900">补录比赛</Text>
              <TouchableOpacity onPress={openScoreModal}>
                <Text className="text-emerald-600 font-medium">记分</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }}>
            {/* Auto Group */}
            {!selectedGame?.has_teams && (
              <TouchableOpacity
                className="bg-emerald-600 rounded-2xl p-4 mb-4 flex-row items-center justify-center"
                onPress={handleAutoGroup}
              >
                <FontAwesome6 name="shuffle" size={18} color="white" />
                <Text className="text-white font-bold text-lg ml-2">自动分组</Text>
              </TouchableOpacity>
            )}

            {/* Teams */}
            <View className="flex-row -mx-2">
              <View className="flex-1 px-2">
                <View className="bg-red-50 rounded-2xl p-3 mb-3">
                  <View className="flex-row items-center justify-center mb-2">
                    <Text className="text-red-700 font-bold">红队</Text>
                  </View>
                  <Text className="text-gray-500 text-sm text-center">{teams.team_a?.player_ids?.length || 0}人</Text>
                </View>
                
                {teams.team_a?.players?.map((player) => (
                  <View key={`ta-${player.id}`} className="bg-white rounded-xl p-3 mb-2 shadow-sm">
                    <View className="flex-row items-center">
                      <View className="w-8 h-8 bg-red-100 rounded-full items-center justify-center">
                        <Text className="text-red-700 font-bold text-sm">{player.name?.[0]}</Text>
                      </View>
                      <View className="ml-2 flex-1">
                        <Text className="text-gray-900 text-sm font-medium">{player.name}</Text>
                        <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded w-fit`}>{player.position}</Text>
                      </View>
                    </View>
                  </View>
                ))}

                {(!teams.team_a?.players || teams.team_a.players.length === 0) && (
                  <View className="bg-white rounded-xl p-6 items-center shadow-sm">
                    <Text className="text-gray-400">暂无球员</Text>
                  </View>
                )}
              </View>

              <View className="flex-1 px-2">
                <View className="bg-blue-50 rounded-2xl p-3 mb-3">
                  <View className="flex-row items-center justify-center mb-2">
                    <Text className="text-blue-700 font-bold">蓝队</Text>
                  </View>
                  <Text className="text-gray-500 text-sm text-center">{teams.team_b?.player_ids?.length || 0}人</Text>
                </View>
                
                {teams.team_b?.players?.map((player) => (
                  <View key={`tb-${player.id}`} className="bg-white rounded-xl p-3 mb-2 shadow-sm">
                    <View className="flex-row items-center">
                      <View className="w-8 h-8 bg-blue-100 rounded-full items-center justify-center">
                        <Text className="text-blue-700 font-bold text-sm">{player.name?.[0]}</Text>
                      </View>
                      <View className="ml-2 flex-1">
                        <Text className="text-gray-900 text-sm font-medium">{player.name}</Text>
                        <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded w-fit`}>{player.position}</Text>
                      </View>
                    </View>
                  </View>
                ))}

                {(!teams.team_b?.players || teams.team_b.players.length === 0) && (
                  <View className="bg-white rounded-xl p-6 items-center shadow-sm">
                    <Text className="text-gray-400">暂无球员</Text>
                  </View>
                )}
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Score Input Modal */}
      <Modal
        visible={scoreModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setScoreModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">记录比分与统计</Text>
              <TouchableOpacity onPress={() => setScoreModalVisible(false)}>
                <FontAwesome6 name="xmark" size={20} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Score Input */}
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 items-center">
                <Text className="text-red-700 font-bold mb-2">红队</Text>
              </View>
              <View className="flex-row items-center px-4">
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
                <Text className="text-blue-700 font-bold mb-2">蓝队</Text>
              </View>
            </View>

            <ScrollView className="max-h-80">
              {/* Red Team */}
              <Text className="text-red-700 font-bold mb-2">红队球员统计</Text>
              <View className="bg-red-50 rounded-xl p-3 mb-4">
                {teams.team_a?.players?.map((player) => (
                  <View key={`input-ta-${player.id}`} className="flex-row items-center justify-between py-2 border-b border-red-100 last:border-0">
                    <View className="flex-row items-center flex-1">
                      <Text className="text-gray-900 text-sm">{player.name}</Text>
                    </View>
                    <View className="flex-row items-center">
                      <Text className="text-gray-500 text-xs mr-2">进球</Text>
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm"
                        keyboardType="number-pad"
                        value={playerGoals[player.id] || ''}
                        onChangeText={(v) => handleInputChange('goals', player.id, v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text className="text-gray-500 text-xs mx-2">助攻</Text>
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm"
                        keyboardType="number-pad"
                        value={playerAssists[player.id] || ''}
                        onChangeText={(v) => handleInputChange('assists', player.id, v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                  </View>
                ))}
              </View>

              {/* Blue Team */}
              <Text className="text-blue-700 font-bold mb-2">蓝队球员统计</Text>
              <View className="bg-blue-50 rounded-xl p-3">
                {teams.team_b?.players?.map((player) => (
                  <View key={`input-tb-${player.id}`} className="flex-row items-center justify-between py-2 border-b border-blue-100 last:border-0">
                    <View className="flex-row items-center flex-1">
                      <Text className="text-gray-900 text-sm">{player.name}</Text>
                    </View>
                    <View className="flex-row items-center">
                      <Text className="text-gray-500 text-xs mr-2">进球</Text>
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm"
                        keyboardType="number-pad"
                        value={playerGoals[player.id] || ''}
                        onChangeText={(v) => handleInputChange('goals', player.id, v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                      <Text className="text-gray-500 text-xs mx-2">助攻</Text>
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm"
                        keyboardType="number-pad"
                        value={playerAssists[player.id] || ''}
                        onChangeText={(v) => handleInputChange('assists', player.id, v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>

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
                <Text className="text-white text-center font-medium">确认补录</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
