import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { getGameDetail, deleteGame, finishGame } from '@/utils/api';

interface PlayerRecord {
  player_id: number;
  goals: number;
  assists: number;
  points: number;
  is_captain: boolean;
}

interface Player {
  id: number;
  name: string;
  position: string;
}

interface Team {
  team_name: string;
  players: (Player & { is_captain?: boolean })[];
  captain_id?: number;
  player_ids: number[];
  score?: number;
}

interface GameDetail {
  id: number;
  title: string;
  game_date: string;
  location: string;
  status: string;
  score_a?: number;
  score_b?: number;
  teams?: Team[];
  record?: {
    team_a_players: PlayerRecord[];
    team_b_players: PlayerRecord[];
  };
}

export default function GameDetailScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const { id } = useSafeSearchParams<{ id: string }>();
  const [game, setGame] = useState<GameDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const fetchGameDetail = async () => {
    if (!id) return;
    try {
      const data = await getGameDetail(parseInt(id));
      setGame(data);
    } catch (error) {
      console.error('Failed to fetch game detail:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchGameDetail();
    }, [id])
  );

  const getResultBadge = (status: string, scoreA?: number, scoreB?: number) => {
    if (status === 'upcoming') {
      return <Text className="text-blue-600 font-medium">未开始</Text>;
    }
    if (status === 'in_progress') {
      return <Text className="text-yellow-600 font-medium">进行中</Text>;
    }
    if (scoreA !== undefined && scoreB !== undefined) {
      if (scoreA > scoreB) return <Text className="text-emerald-600 font-bold">红队胜</Text>;
      if (scoreA < scoreB) return <Text className="text-blue-600 font-bold">蓝队胜</Text>;
      return <Text className="text-gray-600 font-bold">平局</Text>;
    }
    return <Text className="text-gray-500">已完成</Text>;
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

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  };

  const getPlayerRecord = (playerId: number, team: 'A' | 'B'): PlayerRecord | undefined => {
    if (!game?.record) return undefined;
    const records = team === 'A' ? game.record.team_a_players : game.record.team_b_players;
    return records.find(r => r.player_id === playerId);
  };

  // 获取红队数据（teams[0]）
  const getTeamA = () => game?.teams?.[0];
  // 获取蓝队数据（teams[1]）
  const getTeamB = () => game?.teams?.[1];
  
  // 获取比分
  const getScoreA = () => getTeamA()?.score ?? '-';
  const getScoreB = () => getTeamB()?.score ?? '-';

  // 标记比赛结束
  const handleFinish = () => {
    if (game?.status === 'finished') return;
    
    Alert.alert(
      '标记比赛结束',
      '确定要将此比赛标记为已结束吗？标记后可以进入补录页面录入比分和统计。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              await finishGame(game!.id);
              Alert.alert('成功', '比赛已标记为结束', [
                { text: '确定', onPress: () => fetchGameDetail() }
              ]);
            } catch (error) {
              console.error('Failed to finish game:', error);
              Alert.alert('错误', '操作失败，请重试');
            }
          }
        }
      ]
    );
  };

  const handleDelete = () => {
    const gameId = game?.id;
    
    Alert.alert(
      '删除比赛',
      `确定要删除"${game?.title}"吗？此操作不可恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            if (!gameId) {
              Alert.alert('错误', '无法获取比赛信息');
              return;
            }
            setDeleting(true);
            try {
              await deleteGame(gameId);
              Alert.alert('成功', '比赛已删除', [
                { text: '确定', onPress: () => router.back() }
              ]);
            } catch (error) {
              console.error('Delete failed:', error);
              Alert.alert('错误', '删除失败，请重试');
            } finally {
              setDeleting(false);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <Text className="text-gray-500">加载中...</Text>
        </View>
      </Screen>
    );
  }

  if (!game) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <Text className="text-gray-500">未找到比赛信息</Text>
          <TouchableOpacity
            className="mt-4 px-6 py-2 bg-emerald-600 rounded-lg"
            onPress={() => router.back()}
          >
            <Text className="text-white">返回</Text>
          </TouchableOpacity>
        </View>
      </Screen>
    );
  }

  const hasRecord = game.record && game.record.team_a_players && game.record.team_a_players.length > 0;

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
      >
        {/* Header */}
        <View className="px-5 pt-4 pb-6 bg-emerald-600">
          <View className="flex-row items-center mb-4">
            <TouchableOpacity onPress={() => router.back()} className="mr-3">
              <FontAwesome6 name="arrow-left" size={20} color="white" />
            </TouchableOpacity>
            <Text className="text-white text-xl font-bold">比赛详情</Text>
          </View>
          
          <View className="bg-white/20 rounded-xl p-4">
            <Text className="text-white text-lg font-bold">{game.title}</Text>
            <View className="flex-row items-center mt-2">
              <FontAwesome6 name="calendar" size={14} color="rgba(255,255,255,0.8)" />
              <Text className="text-white/80 text-sm ml-2">{formatDate(game.game_date)}</Text>
            </View>
            <View className="flex-row items-center mt-1">
              <FontAwesome6 name="map-pin" size={14} color="rgba(255,255,255,0.8)" />
              <Text className="text-white/80 text-sm ml-2">{game.location}</Text>
            </View>
          </View>
        </View>

        {/* Score Section */}
        <View className="px-5 -mt-4">
          <View className="bg-white rounded-2xl p-5 shadow-lg">
            <View className="flex-row items-center justify-between">
              {/* Team A */}
              <View className="items-center flex-1">
                <View className="w-16 h-16 rounded-full bg-red-500 items-center justify-center">
                  <Text className="text-white text-2xl font-bold">红</Text>
                </View>
                <Text className="text-gray-700 font-medium mt-2">红队</Text>
                <Text className="text-4xl font-bold text-red-600 mt-1">
                  {getScoreA()}
                </Text>
              </View>

              {/* VS */}
              <View className="items-center px-4">
                <Text className="text-gray-400 text-sm">VS</Text>
                <View className="mt-2">
                  {getResultBadge(game.status, typeof getScoreA() === 'number' ? getScoreA() as number : undefined, typeof getScoreB() === 'number' ? getScoreB() as number : undefined)}
                </View>
              </View>

              {/* Team B */}
              <View className="items-center flex-1">
                <View className="w-16 h-16 rounded-full bg-blue-500 items-center justify-center">
                  <Text className="text-white text-2xl font-bold">蓝</Text>
                </View>
                <Text className="text-gray-700 font-medium mt-2">蓝队</Text>
                <Text className="text-4xl font-bold text-blue-600 mt-1">
                  {getScoreB()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Team A Players */}
        <View className="px-5 mt-4">
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            <View className="flex-row items-center mb-3">
              <View className="w-3 h-3 rounded-full bg-red-500 mr-2" />
              <Text className="text-gray-700 font-bold">红队阵容</Text>
              <View className="ml-2 bg-red-100 px-2 py-0.5 rounded-full">
                <Text className="text-red-700 text-xs">{getTeamA()?.players?.length || 0}人</Text>
              </View>
            </View>
            
            {getTeamA()?.players && getTeamA()!.players.length > 0 ? (
              <View className="space-y-2">
                {getTeamA()!.players.map((player) => {
                  const record = getPlayerRecord(player.id, 'A');
                  const isCaptain = player.id === getTeamA()?.captain_id;
                  return (
                    <View
                      key={player.id}
                      className="flex-row items-center bg-gray-50 rounded-xl px-3 py-2"
                    >
                      <View className="w-8 h-8 bg-red-100 rounded-full items-center justify-center mr-2">
                        <Text className="text-red-700 font-bold text-sm">{player.name?.[0]}</Text>
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center">
                          <Text className="text-gray-900 font-medium">{player.name}</Text>
                          {isCaptain && (
                            <View className="bg-red-500 px-2 py-0.5 rounded ml-2">
                              <Text className="text-white text-xs font-medium">队长</Text>
                            </View>
                          )}
                        </View>
                        <View className="flex-row items-center mt-0.5">
                          <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded`}>{player.position}</Text>
                          {hasRecord && record && (
                            <Text className="text-gray-400 text-xs ml-2">
                              {record.points > 0 ? `+${record.points}分` : '0分'}
                            </Text>
                          )}
                        </View>
                      </View>
                      {hasRecord && record && (
                        <View className="flex-row items-center">
                          {record.goals > 0 && (
                            <View className="flex-row items-center bg-amber-50 px-2 py-1 rounded-lg mr-1">
                              <FontAwesome6 name="futbol" size={12} color="#F59E0B" />
                              <Text className="text-amber-700 text-sm font-bold ml-1">{record.goals}</Text>
                            </View>
                          )}
                          {record.assists > 0 && (
                            <View className="flex-row items-center bg-blue-50 px-2 py-1 rounded-lg">
                              <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                              <Text className="text-blue-700 text-sm font-bold ml-1">{record.assists}</Text>
                            </View>
                          )}
                          {record.goals === 0 && record.assists === 0 && (
                            <Text className="text-gray-400 text-xs">无数据</Text>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : (
              <View className="py-4 items-center">
                <FontAwesome6 name="users" size={24} color="#D1D5DB" />
                <Text className="text-gray-400 text-sm mt-2">暂无阵容信息</Text>
              </View>
            )}
          </View>
        </View>

        {/* Team B Players */}
        <View className="px-5 mt-4">
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            <View className="flex-row items-center mb-3">
              <View className="w-3 h-3 rounded-full bg-blue-500 mr-2" />
              <Text className="text-gray-700 font-bold">蓝队阵容</Text>
              <View className="ml-2 bg-blue-100 px-2 py-0.5 rounded-full">
                <Text className="text-blue-700 text-xs">{getTeamB()?.players?.length || 0}人</Text>
              </View>
            </View>
            
            {getTeamB()?.players && getTeamB()!.players.length > 0 ? (
              <View className="space-y-2">
                {getTeamB()!.players.map((player) => {
                  const record = getPlayerRecord(player.id, 'B');
                  const isCaptain = player.id === getTeamB()?.captain_id;
                  return (
                    <View
                      key={player.id}
                      className="flex-row items-center bg-gray-50 rounded-xl px-3 py-2"
                    >
                      <View className="w-8 h-8 bg-blue-100 rounded-full items-center justify-center mr-2">
                        <Text className="text-blue-700 font-bold text-sm">{player.name?.[0]}</Text>
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center">
                          <Text className="text-gray-900 font-medium">{player.name}</Text>
                          {isCaptain && (
                            <View className="bg-blue-500 px-2 py-0.5 rounded ml-2">
                              <Text className="text-white text-xs font-medium">队长</Text>
                            </View>
                          )}
                        </View>
                        <View className="flex-row items-center mt-0.5">
                          <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded`}>{player.position}</Text>
                          {hasRecord && record && (
                            <Text className="text-gray-400 text-xs ml-2">
                              {record.points > 0 ? `+${record.points}分` : '0分'}
                            </Text>
                          )}
                        </View>
                      </View>
                      {hasRecord && record && (
                        <View className="flex-row items-center">
                          {record.goals > 0 && (
                            <View className="flex-row items-center bg-amber-50 px-2 py-1 rounded-lg mr-1">
                              <FontAwesome6 name="futbol" size={12} color="#F59E0B" />
                              <Text className="text-amber-700 text-sm font-bold ml-1">{record.goals}</Text>
                            </View>
                          )}
                          {record.assists > 0 && (
                            <View className="flex-row items-center bg-blue-50 px-2 py-1 rounded-lg">
                              <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                              <Text className="text-blue-700 text-sm font-bold ml-1">{record.assists}</Text>
                            </View>
                          )}
                          {record.goals === 0 && record.assists === 0 && (
                            <Text className="text-gray-400 text-xs">无数据</Text>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : (
              <View className="py-4 items-center">
                <FontAwesome6 name="users" size={24} color="#D1D5DB" />
                <Text className="text-gray-400 text-sm mt-2">暂无阵容信息</Text>
              </View>
            )}
          </View>
        </View>

        {/* Match Summary */}
        {hasRecord && (
          <View className="px-5 mt-4">
            <View className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-4 shadow-lg">
              <Text className="text-white font-bold text-lg mb-3">比赛总结</Text>
              <View className="flex-row justify-between">
                <View className="items-center flex-1">
                  <Text className="text-emerald-100 text-sm">红队</Text>
                  <View className="flex-row items-center mt-1">
                    <FontAwesome6 name="futbol" size={16} color="white" />
                    <Text className="text-white text-2xl font-bold ml-2">
                      {game.record?.team_a_players.reduce((sum, p) => sum + p.goals, 0) || 0}
                    </Text>
                  </View>
                  <Text className="text-emerald-200 text-xs mt-1">进球</Text>
                </View>
                <View className="w-px bg-white/30" />
                <View className="items-center flex-1">
                  <Text className="text-emerald-100 text-sm">蓝队</Text>
                  <View className="flex-row items-center mt-1">
                    <FontAwesome6 name="futbol" size={16} color="white" />
                    <Text className="text-white text-2xl font-bold ml-2">
                      {game.record?.team_b_players.reduce((sum, p) => sum + p.goals, 0) || 0}
                    </Text>
                  </View>
                  <Text className="text-emerald-200 text-xs mt-1">进球</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Mark as Finished Button */}
        {game?.status !== 'finished' && (
          <View className="px-5 mt-4 mb-2">
            <TouchableOpacity
              className="bg-amber-500 rounded-2xl p-4 items-center"
              onPress={handleFinish}
            >
              <View className="flex-row items-center">
                <FontAwesome6 name="flag-checkered" size={20} color="white" />
                <Text className="text-white font-bold text-lg ml-2">标记比赛结束</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Go to Supplement Button */}
        {game?.status === 'finished' && !hasRecord && (
          <View className="px-5 mt-4 mb-2">
            <TouchableOpacity
              className="bg-emerald-600 rounded-2xl p-4 items-center"
              onPress={() => router.push('/supplement')}
            >
              <View className="flex-row items-center">
                <FontAwesome6 name="pen-to-square" size={20} color="white" />
                <Text className="text-white font-bold text-lg ml-2">去补录比分</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Delete Button */}
        <View className="px-5 mt-4 mb-4">
          <TouchableOpacity
            className={`rounded-2xl p-4 items-center ${deleting ? 'bg-gray-100' : 'bg-red-50 border border-red-200'}`}
            onPress={handleDelete}
            disabled={deleting}
          >
            <View className="flex-row items-center">
              <FontAwesome6 name="trash" size={18} color={deleting ? '#9CA3AF' : '#DC2626'} />
              <Text className={`font-medium ml-2 ${deleting ? 'text-gray-400' : 'text-red-600'}`}>
                {deleting ? '删除中...' : '删除此比赛'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </Screen>
  );
}
