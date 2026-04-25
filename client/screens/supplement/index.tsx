import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { getNeedSupplementGames, getGameRegistrations, createGroups, recordScore, getPlayers, registerForGame, getGameTeams } from '@/utils/api';

interface Game {
  id: number;
  title: string;
  game_date: string;
  location: string;
  registered_count: number;
  has_teams: boolean;
  enable_stats?: boolean; // 是否启用个人进球助攻统计
}

interface Player {
  id: number;
  name: string;
  phone: string;
  position: string;
}

interface Registration {
  id: number;
  player_id: number;
  player_name: string;
  position: string;
  status: string;
}

interface PlayerAssignment {
  player_id: number;
  player_name: string;
  position: string;
  goals: string;
  assists: string;
  is_captain: boolean; // 是否为队长
}

export default function SupplementScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [unassigned, setUnassigned] = useState<PlayerAssignment[]>([]);
  const [teamA, setTeamA] = useState<PlayerAssignment[]>([]);
  const [teamB, setTeamB] = useState<PlayerAssignment[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [scoreModalVisible, setScoreModalVisible] = useState(false);
  const [playerPickerVisible, setPlayerPickerVisible] = useState(false);
  const [teamAScore, setTeamAScore] = useState('');
  const [teamBScore, setTeamBScore] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const gamesData = await getNeedSupplementGames();
      setGames(gamesData);
    } catch (error) {
      console.error('Failed to fetch games:', error);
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
    setTeamAScore('');
    setTeamBScore('');
    
    try {
      // 获取已报名球员
      const regs = await getGameRegistrations(game.id);
      setRegistrations(regs);
      
      // 检查比赛是否已有分组
      const teamsData = await getGameTeams(game.id);
      const hasExistingTeams = teamsData.team_a && teamsData.team_a.player_ids && teamsData.team_a.player_ids.length > 0;
      
      if (hasExistingTeams) {
        // 已有分组，加载已有的分组数据
        const teamAData = teamsData.team_a.players.map((p: any) => ({
          player_id: p.id,
          player_name: p.name,
          position: p.position || '中场',
          goals: '',
          assists: '',
          is_captain: p.is_captain || false,
        }));
        const teamBData = teamsData.team_b.players.map((p: any) => ({
          player_id: p.id,
          player_name: p.name,
          position: p.position || '中场',
          goals: '',
          assists: '',
          is_captain: p.is_captain || false,
        }));
        setTeamA(teamAData);
        setTeamB(teamBData);
        setUnassigned([]);
      } else {
        // 没有已有分组，初始化未分配球员
        if (regs.length > 0) {
          // 有报名球员，使用报名列表
          const initialUnassigned = regs.map((r: Registration) => ({
            player_id: r.player_id,
            player_name: r.player_name,
            position: r.position,
            goals: '',
            assists: '',
            is_captain: false,
          }));
          setUnassigned(initialUnassigned);
        } else {
          // 没有报名球员，从全局球员列表获取
          const allPlayers = await getPlayers();
          const initialUnassigned = allPlayers.map((p: Player) => ({
            player_id: p.id,
            player_name: p.name,
            position: p.position || '中场',
            goals: '',
            assists: '',
            is_captain: false,
          }));
          setUnassigned(initialUnassigned);
          setAllPlayers(allPlayers);
        }
        setTeamA([]);
        setTeamB([]);
      }
      
      setModalVisible(true);
    } catch (error) {
      console.error('Failed to fetch registrations:', error);
      Alert.alert('错误', '获取参赛球员失败');
    }
  };

  // 打开球员选择器
  const openPlayerPicker = async () => {
    try {
      const players = await getPlayers();
      setAllPlayers(players);
      setPlayerPickerVisible(true);
    } catch (error) {
      console.error('Failed to fetch players:', error);
      Alert.alert('错误', '获取球员列表失败');
    }
  };

  // 添加选中的球员到未分配列表
  const handleAddPlayers = (selectedPlayerIds: number[]) => {
    const newPlayers = allPlayers
      .filter(p => selectedPlayerIds.includes(p.id))
      .map(p => ({
        player_id: p.id,
        player_name: p.name,
        position: p.position || '中场',
        goals: '',
        assists: '',
        is_captain: false,
      }));
    
    // 合并到未分配列表（避免重复）
    setUnassigned(prev => {
      const existingIds = new Set(prev.map(p => p.player_id));
      const uniqueNewPlayers = newPlayers.filter(p => !existingIds.has(p.player_id));
      return [...prev, ...uniqueNewPlayers];
    });
    
    setPlayerPickerVisible(false);
  };

  const movePlayerToTeam = (player: PlayerAssignment, from: 'A' | 'B' | 'U', to: 'A' | 'B' | 'U') => {
    const removeFrom = from === 'A' ? teamA : from === 'B' ? teamB : unassigned;
    const addTo = to === 'A' ? teamA : to === 'B' ? teamB : unassigned;
    
    const newRemoveFrom = removeFrom.filter(p => p.player_id !== player.player_id);
    const newAddTo = [...addTo, player];
    
    if (from === 'A') setTeamA(newRemoveFrom);
    else if (from === 'B') setTeamB(newRemoveFrom);
    else setUnassigned(newRemoveFrom);
    
    if (to === 'A') setTeamA(newAddTo);
    else if (to === 'B') setTeamB(newAddTo);
    else setUnassigned(newAddTo);
  };

  const toggleCaptain = (team: 'A' | 'B', playerId: number) => {
    const targetTeam = team === 'A' ? teamA : teamB;
    const setter = team === 'A' ? setTeamA : setTeamB;
    
    // 先将该队所有球员的队长状态设为 false
    const updated = targetTeam.map(p => ({
      ...p,
      is_captain: p.player_id === playerId ? !p.is_captain : false
    }));
    setter(updated);
  };

  const handleInputChange = (team: 'A' | 'B' | 'U', playerId: number, type: 'goals' | 'assists', value: string) => {
    const targetTeam = team === 'A' ? teamA : team === 'B' ? teamB : unassigned;
    const setter = team === 'A' ? setTeamA : team === 'B' ? setTeamB : setUnassigned;
    
    setter(targetTeam.map(p => 
      p.player_id === playerId 
        ? { ...p, [type]: value }
        : p
    ));
  };

  const handleSaveTeams = async () => {
    if (!selectedGame) return;
    
    if (teamA.length === 0 || teamB.length === 0) {
      Alert.alert('错误', '两队都需要至少一名球员');
      return;
    }

    const teamACaptain = teamA.find(p => p.is_captain)?.player_id;
    const teamBCaptain = teamB.find(p => p.is_captain)?.player_id;

    try {
      await createGroups(
        selectedGame.id,
        teamA.map(p => p.player_id),
        teamB.map(p => p.player_id),
        teamACaptain,
        teamBCaptain
      );
      Alert.alert('成功', '分组已保存');
    } catch (error) {
      console.error('Failed to save teams:', error);
      Alert.alert('错误', '保存分组失败');
    }
  };

  const openScoreModal = () => {
    if (teamA.length === 0 || teamB.length === 0) {
      Alert.alert('错误', '请先完成分组');
      return;
    }
    setScoreModalVisible(true);
  };

  const handleRecordScore = async () => {
    if (!selectedGame) return;
    
    const scoreA = parseInt(teamAScore) || 0;
    const scoreB = parseInt(teamBScore) || 0;
    
    // 只有开启个人进球助攻统计时，才验证进球总数
    if (selectedGame.enable_stats) {
      const teamATotalGoals = teamA.reduce((sum, p) => sum + (parseInt(p.goals) || 0), 0);
      const teamBTotalGoals = teamB.reduce((sum, p) => sum + (parseInt(p.goals) || 0), 0);
      
      if (teamATotalGoals !== scoreA) {
        Alert.alert('错误', `红队进球数验证失败：\n红队得分 ${scoreA} 个，但球员进球总数为 ${teamATotalGoals} 个\n两者必须一致！`);
        return;
      }
      
      if (teamBTotalGoals !== scoreB) {
        Alert.alert('错误', `蓝队进球数验证失败：\n蓝队得分 ${scoreB} 个，但球员进球总数为 ${teamBTotalGoals} 个\n两者必须一致！`);
        return;
      }
    }
    
    // 构建进球和助攻数据（仅当开启个人统计时）
    const teamAGoals: Record<number, number> = {};
    const teamBGoals: Record<number, number> = {};
    const teamAAssists: Record<number, number> = {};
    const teamBAssists: Record<number, number> = {};
    
    if (selectedGame.enable_stats) {
      teamA.forEach(p => {
        teamAGoals[p.player_id] = parseInt(p.goals) || 0;
        teamAAssists[p.player_id] = parseInt(p.assists) || 0;
      });
      
      teamB.forEach(p => {
        teamBGoals[p.player_id] = parseInt(p.goals) || 0;
        teamBAssists[p.player_id] = parseInt(p.assists) || 0;
      });
    }
    
    try {
      await recordScore(selectedGame.id, scoreA, scoreB, teamAGoals, teamBGoals, teamAAssists, teamBAssists);
      Alert.alert('成功', `补录完成！\n红队 ${scoreA} : ${scoreB} 蓝队`);
      setScoreModalVisible(false);
      setModalVisible(false);
      setTeamAScore('');
      setTeamBScore('');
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

  const renderPlayerCard = (player: PlayerAssignment, sourceTeam: 'A' | 'B' | 'U', showStats: boolean = false, enableStats: boolean = false) => (
    <View key={`${sourceTeam}-${player.player_id}`} className="bg-white rounded-xl p-3 mb-2 shadow-sm">
      {/* 第一行：头像 + 名字 + 位置 + 队长 */}
      <View className="flex-row items-center">
        <View className={`w-10 h-10 rounded-full items-center justify-center ${sourceTeam === 'A' ? 'bg-red-100' : sourceTeam === 'B' ? 'bg-blue-100' : 'bg-gray-100'}`}>
          <Text className={`font-bold text-base ${sourceTeam === 'A' ? 'text-red-700' : sourceTeam === 'B' ? 'text-blue-700' : 'text-gray-700'}`}>
            {player.player_name?.[0]}
          </Text>
        </View>
        <View className="ml-3 flex-row items-center flex-1">
          <Text className="text-gray-900 text-sm font-medium" numberOfLines={1}>{player.player_name}</Text>
          <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded ml-2`}>{player.position}</Text>
          {player.is_captain && (
            <View className="bg-amber-500 px-1.5 py-0.5 rounded ml-2">
              <Text className="text-white text-xs font-bold">队长</Text>
            </View>
          )}
        </View>
      </View>

      {/* 第二行：操作按钮 */}
      <View className="flex-row justify-end mt-2">
        {sourceTeam === 'U' && (
          <>
            <TouchableOpacity 
              className="w-8 h-8 bg-red-100 rounded-lg items-center justify-center mr-1"
              onPress={() => movePlayerToTeam(player, sourceTeam, 'A')}
            >
              <FontAwesome6 name="chevron-left" size={16} color="#DC2626" />
            </TouchableOpacity>
            <TouchableOpacity 
              className="w-8 h-8 bg-blue-100 rounded-lg items-center justify-center"
              onPress={() => movePlayerToTeam(player, sourceTeam, 'B')}
            >
              <FontAwesome6 name="chevron-right" size={16} color="#2563EB" />
            </TouchableOpacity>
          </>
        )}
        {sourceTeam === 'A' && (
          <>
            <TouchableOpacity 
              className="w-8 h-8 bg-blue-100 rounded-lg items-center justify-center mr-1"
              onPress={() => movePlayerToTeam(player, sourceTeam, 'B')}
            >
              <FontAwesome6 name="chevron-right" size={16} color="#2563EB" />
            </TouchableOpacity>
            <TouchableOpacity 
              className="w-8 h-8 bg-gray-100 rounded-lg items-center justify-center mr-1"
              onPress={() => movePlayerToTeam(player, sourceTeam, 'U')}
            >
              <FontAwesome6 name="ban" size={14} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity 
              className={`w-8 h-8 rounded-lg items-center justify-center ${player.is_captain ? 'bg-amber-500' : 'bg-amber-100'}`}
              onPress={() => toggleCaptain(sourceTeam, player.player_id)}
            >
              <Text className={`font-bold text-sm ${player.is_captain ? 'text-white' : 'text-amber-600'}`}>C</Text>
            </TouchableOpacity>
          </>
        )}
        {sourceTeam === 'B' && (
          <>
            <TouchableOpacity 
              className="w-8 h-8 bg-red-100 rounded-lg items-center justify-center mr-1"
              onPress={() => movePlayerToTeam(player, sourceTeam, 'A')}
            >
              <FontAwesome6 name="chevron-left" size={16} color="#DC2626" />
            </TouchableOpacity>
            <TouchableOpacity 
              className="w-8 h-8 bg-gray-100 rounded-lg items-center justify-center mr-1"
              onPress={() => movePlayerToTeam(player, sourceTeam, 'U')}
            >
              <FontAwesome6 name="ban" size={14} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity 
              className={`w-8 h-8 rounded-lg items-center justify-center ${player.is_captain ? 'bg-amber-500' : 'bg-amber-100'}`}
              onPress={() => toggleCaptain(sourceTeam, player.player_id)}
            >
              <Text className={`font-bold text-sm ${player.is_captain ? 'text-white' : 'text-amber-600'}`}>C</Text>
            </TouchableOpacity>
          </>
        )}
        
        {showStats && enableStats && (
          <View className="flex-row items-center ml-2">
            <FontAwesome6 name="futbol" size={12} color="#F59E0B" />
            <TextInput
              className="w-10 h-8 bg-gray-100 rounded text-center text-sm mx-1"
              keyboardType="number-pad"
              value={player.goals}
              onChangeText={(v) => handleInputChange(sourceTeam, player.player_id, 'goals', v)}
              placeholder="0"
              placeholderTextColor="#9CA3AF"
            />
            <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
            <TextInput
              className="w-10 h-8 bg-gray-100 rounded text-center text-sm mx-1"
              keyboardType="number-pad"
              value={player.assists}
              onChangeText={(v) => handleInputChange(sourceTeam, player.player_id, 'assists', v)}
              placeholder="0"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        )}
      </View>
    </View>
  );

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
                      <FontAwesome6 name="users" size={12} color="#9CA3AF" />
                      <Text className="text-gray-500 text-sm ml-1">{game.registered_count}人报名</Text>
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
            <Text className="text-gray-500 text-sm mb-1">2. 从右侧选择球员加入红队/蓝队</Text>
            <Text className="text-gray-500 text-sm mb-1">3. 保存分组后记录比分和进球/助攻</Text>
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
              <Text className="text-lg font-bold text-gray-900">{selectedGame?.title}</Text>
              {(teamA.length > 0 && teamB.length > 0) ? (
                <TouchableOpacity onPress={openScoreModal}>
                  <Text className="text-emerald-600 font-medium">记分</Text>
                </TouchableOpacity>
              ) : (
                <Text className="text-gray-400 text-sm">待分组</Text>
              )}
            </View>
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ padding: 16 }}>
            {/* Instructions */}
            <View className={`rounded-xl p-3 mb-4 ${teamA.length > 0 || teamB.length > 0 ? 'bg-green-50' : 'bg-amber-50'}`}>
              <Text className={`text-sm font-medium ${teamA.length > 0 || teamB.length > 0 ? 'text-green-800' : 'text-amber-800'}`}>
                {teamA.length > 0 || teamB.length > 0 ? '分组已保存 ✓' : '操作提示'}
              </Text>
              <Text className={`text-xs mt-1 ${teamA.length > 0 || teamB.length > 0 ? 'text-green-700' : 'text-amber-700'}`}>
                {teamA.length > 0 || teamB.length > 0 
                  ? '点击记分按钮开始记录比分和进球/助攻' 
                  : '点击球员卡片右侧按钮，将其分配到对应队伍'}
              </Text>
            </View>

            {/* Teams and Unassigned */}
            <View className="flex-row -mx-2">
              {/* Red Team */}
              <View className="flex-1 px-2">
                <View className="bg-red-50 rounded-2xl p-3 mb-3">
                  <View className="flex-row items-center justify-center mb-2">
                    <View className="w-3 h-3 rounded-full bg-red-500 mr-2" />
                    <Text className="text-red-700 font-bold">红队</Text>
                    <View className="ml-2 bg-red-200 px-2 py-0.5 rounded-full">
                      <Text className="text-red-700 text-xs">{teamA.length}人</Text>
                    </View>
                  </View>
                </View>
                
                {teamA.length > 0 ? (
                  teamA.map(p => renderPlayerCard(p, 'A', false))
                ) : (
                  <View className="bg-white rounded-xl p-4 items-center shadow-sm">
                    <Text className="text-gray-400 text-sm">点击右侧按钮添加球员</Text>
                  </View>
                )}
              </View>

              {/* Blue Team */}
              <View className="flex-1 px-2">
                <View className="bg-blue-50 rounded-2xl p-3 mb-3">
                  <View className="flex-row items-center justify-center mb-2">
                    <View className="w-3 h-3 rounded-full bg-blue-500 mr-2" />
                    <Text className="text-blue-700 font-bold">蓝队</Text>
                    <View className="ml-2 bg-blue-200 px-2 py-0.5 rounded-full">
                      <Text className="text-blue-700 text-xs">{teamB.length}人</Text>
                    </View>
                  </View>
                </View>
                
                {teamB.length > 0 ? (
                  teamB.map(p => renderPlayerCard(p, 'B', false))
                ) : (
                  <View className="bg-white rounded-xl p-4 items-center shadow-sm">
                    <Text className="text-gray-400 text-sm">点击左侧按钮添加球员</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Unassigned Players */}
            <View className="mt-4">
              <View className="bg-gray-100 rounded-xl p-3 mb-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <FontAwesome6 name="users" size={14} color="#6B7280" />
                    <Text className="text-gray-600 font-medium ml-2">待分配球员</Text>
                    <View className="ml-2 bg-gray-200 px-2 py-0.5 rounded-full">
                      <Text className="text-gray-600 text-xs">{unassigned.length}人</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    className="bg-emerald-100 px-3 py-1.5 rounded-lg flex-row items-center"
                    onPress={openPlayerPicker}
                  >
                    <FontAwesome6 name="plus" size={12} color="#059669" />
                    <Text className="text-emerald-700 text-xs font-medium ml-1">添加球员</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {unassigned.length > 0 ? (
                <View className="flex-row flex-wrap -mx-1">
                  {unassigned.map(p => (
                    <View key={`u-${p.player_id}`} className="w-1/2 px-1 mb-2">
                      <View className="bg-white rounded-xl p-3 shadow-sm">
                        <View className="flex-row items-center justify-between">
                          <View className="flex-row items-center flex-1">
                            <View className="w-8 h-8 bg-gray-100 rounded-full items-center justify-center">
                              <Text className="text-gray-700 font-bold text-sm">{p.player_name?.[0]}</Text>
                            </View>
                            <View className="ml-2 flex-1">
                              <Text className="text-gray-900 text-sm font-medium">{p.player_name}</Text>
                              <Text className={`text-xs ${getPositionColor(p.position)} px-1.5 py-0.5 rounded w-fit`}>{p.position}</Text>
                            </View>
                          </View>
                          <View className="flex-row">
                            <TouchableOpacity 
                              className="w-8 h-8 bg-red-100 rounded-lg items-center justify-center mr-1"
                              onPress={() => movePlayerToTeam(p, 'U', 'A')}
                            >
                              <Text className="text-red-600 text-xs font-bold">红</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                              className="w-8 h-8 bg-blue-100 rounded-lg items-center justify-center"
                              onPress={() => movePlayerToTeam(p, 'U', 'B')}
                            >
                              <Text className="text-blue-600 text-xs font-bold">蓝</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="bg-white rounded-xl p-6 items-center shadow-sm">
                  <FontAwesome6 name="circle-check" size={32} color="#10B981" />
                  <Text className="text-gray-500 mt-2">所有球员已分配完成</Text>
                </View>
              )}
            </View>

            {/* Save Button */}
            {teamA.length > 0 && teamB.length > 0 && (
              <TouchableOpacity
                className="bg-emerald-600 rounded-2xl p-4 mt-4 items-center"
                onPress={handleSaveTeams}
              >
                <Text className="text-white font-bold">保存分组</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Player Picker Modal */}
      <Modal
        visible={playerPickerVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPlayerPickerVisible(false)}
      >
        <View className="flex-1 bg-gray-50">
          <View className="bg-white px-5 py-4 border-b border-gray-200">
            <View className="flex-row items-center justify-between">
              <TouchableOpacity onPress={() => setPlayerPickerVisible(false)}>
                <FontAwesome6 name="xmark" size={20} color="#374151" />
              </TouchableOpacity>
              <Text className="text-lg font-bold text-gray-900">选择球员</Text>
              <View className="w-6" />
            </View>
          </View>
          
          <ScrollView className="flex-1 p-4">
            {allPlayers.length === 0 ? (
              <View className="py-12 items-center">
                <FontAwesome6 name="users-slash" size={48} color="#D1D5DB" />
                <Text className="text-gray-400 mt-4">暂无球员</Text>
                <Text className="text-gray-400 text-sm mt-1">请先在「我的」页面添加球员</Text>
              </View>
            ) : (
              allPlayers.map((player) => (
                <TouchableOpacity
                  key={player.id}
                  className="bg-white rounded-xl p-4 mb-3 shadow-sm flex-row items-center"
                  onPress={() => {
                    // 检查是否已添加
                    const isAdded = unassigned.some(p => p.player_id === player.id) ||
                                   teamA.some(p => p.player_id === player.id) ||
                                   teamB.some(p => p.player_id === player.id);
                    
                    if (!isAdded) {
                      const newPlayer: PlayerAssignment = {
                        player_id: player.id,
                        player_name: player.name,
                        position: player.position || '中场',
                        goals: '',
                        assists: '',
                        is_captain: false,
                      };
                      setUnassigned(prev => [...prev, newPlayer]);
                      setPlayerPickerVisible(false);
                    } else {
                      Alert.alert('提示', '该球员已在阵容中');
                    }
                  }}
                >
                  <View className="w-12 h-12 bg-emerald-100 rounded-full items-center justify-center">
                    <Text className="text-emerald-700 font-bold text-lg">{player.name[0]}</Text>
                  </View>
                  <View className="flex-1 ml-3">
                    <Text className="text-gray-900 font-medium">{player.name}</Text>
                    <Text className="text-gray-500 text-sm mt-1">{player.position || '中场'}</Text>
                  </View>
                  <FontAwesome6 name="circle-plus" size={24} color="#059669" />
                </TouchableOpacity>
              ))
            )}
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

            {/* Player Stats Section - Only show if enable_stats is true */}
            {selectedGame?.enable_stats ? (
            <ScrollView className="max-h-80">
              {/* Red Team Stats */}
              <Text className="text-red-700 font-bold mb-2">红队球员统计</Text>
              <View className="bg-red-50 rounded-xl p-3 mb-4">
                {teamA.map((player) => (
                  <View key={`stat-ta-${player.player_id}`} className="flex-row items-center justify-between py-2 border-b border-red-100 last:border-0">
                    <View className="flex-row items-center flex-1">
                      <Text className="text-gray-900 text-sm">{player.player_name}</Text>
                    </View>
                    <View className="flex-row items-center">
                      <FontAwesome6 name="futbol" size={12} color="#F59E0B" />
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm mx-1"
                        keyboardType="number-pad"
                        value={player.goals}
                        onChangeText={(v) => handleInputChange('A', player.player_id, 'goals', v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                      <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm mx-1"
                        keyboardType="number-pad"
                        value={player.assists}
                        onChangeText={(v) => handleInputChange('A', player.player_id, 'assists', v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                  </View>
                ))}
              </View>

              {/* Blue Team Stats */}
              <Text className="text-blue-700 font-bold mb-2">蓝队球员统计</Text>
              <View className="bg-blue-50 rounded-xl p-3">
                {teamB.map((player) => (
                  <View key={`stat-tb-${player.player_id}`} className="flex-row items-center justify-between py-2 border-b border-blue-100 last:border-0">
                    <View className="flex-row items-center flex-1">
                      <Text className="text-gray-900 text-sm">{player.player_name}</Text>
                    </View>
                    <View className="flex-row items-center">
                      <FontAwesome6 name="futbol" size={12} color="#F59E0B" />
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm mx-1"
                        keyboardType="number-pad"
                        value={player.goals}
                        onChangeText={(v) => handleInputChange('B', player.player_id, 'goals', v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                      <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                      <TextInput
                        className="w-12 h-8 bg-white rounded text-center text-sm mx-1"
                        keyboardType="number-pad"
                        value={player.assists}
                        onChangeText={(v) => handleInputChange('B', player.player_id, 'assists', v)}
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                      />
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
            ) : (
              <View className="bg-gray-100 rounded-xl p-4 mb-4 items-center">
                <Text className="text-gray-500 text-sm">本比赛未开启个人进球助攻统计</Text>
              </View>
            )}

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
