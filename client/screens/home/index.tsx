import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { getUpcomingGames, getFinishedGames, getNeedSupplementGames, deleteGame } from '@/utils/api';

interface Game {
  id: number;
  title: string;
  game_date: string;
  location: string;
  status: string;
  registered_count: number;
  total_slots: number;
  team_a_score?: number;
  team_b_score?: number;
  has_record?: boolean;
  has_teams?: boolean;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const [upcomingGames, setUpcomingGames] = useState<Game[]>([]);
  const [finishedGames, setFinishedGames] = useState<Game[]>([]);
  const [supplementGames, setSupplementGames] = useState<Game[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchGames = async () => {
    try {
      const [upcoming, finished, supplement] = await Promise.all([
        getUpcomingGames(),
        getFinishedGames(),
        getNeedSupplementGames(),
      ]);
      setUpcomingGames(upcoming);
      setFinishedGames(finished);
      setSupplementGames(supplement);
    } catch (error) {
      console.error('Failed to fetch games:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchGames();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchGames();
    setRefreshing(false);
  };

  const handleDeleteGame = (game: Game) => {
    Alert.alert(
      '删除比赛',
      `确定要删除"${game.title}"吗？此操作不可恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteGame(game.id);
              await fetchGames();
              Alert.alert('成功', '比赛已删除');
            } catch (error) {
              console.error('Delete failed:', error);
              Alert.alert('错误', '删除失败，请重试');
            }
          }
        }
      ]
    );
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  };

  const getDaysUntil = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return '今天';
    if (diff === 1) return '明天';
    if (diff < 0) return `${Math.abs(diff)}天前`;
    return `${diff}天后`;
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
          <Text className="text-white text-2xl font-bold">足球比赛</Text>
          <Text className="text-emerald-100 text-sm mt-1">每周精彩赛事，等你来战</Text>
        </View>

        {/* Supplement Games Alert */}
        {supplementGames.length > 0 && (
          <View className="px-5 -mt-4">
            <TouchableOpacity
              className="bg-amber-500 rounded-2xl p-4 shadow-lg flex-row items-center"
              onPress={() => router.push('/supplement')}
            >
              <View className="w-10 h-10 bg-white/20 rounded-xl items-center justify-center">
                <FontAwesome6 name="pen-to-square" size={20} color="white" />
              </View>
              <View className="flex-1 ml-3">
                <Text className="text-white font-bold">待补录比赛</Text>
                <Text className="text-white/80 text-sm">有{supplementGames.length}场比赛需要补录比分</Text>
              </View>
              <FontAwesome6 name="chevron-right" size={16} color="white" />
            </TouchableOpacity>
          </View>
        )}

        {/* Upcoming Games Section */}
        <View className="px-5 mt-5">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-bold text-gray-900">即将到来的比赛</Text>
            <TouchableOpacity onPress={() => router.push('/create-game')}>
              <View className="bg-emerald-100 px-3 py-1.5 rounded-full flex-row items-center">
                <FontAwesome6 name="plus" size={12} color="#059669" />
                <Text className="text-emerald-700 text-xs font-medium ml-1">创建比赛</Text>
              </View>
            </TouchableOpacity>
          </View>
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            {upcomingGames.length === 0 ? (
              <View className="py-8 items-center">
                <FontAwesome6 name="calendar-xmark" size={40} color="#D1D5DB" />
                <Text className="text-gray-400 mt-3">暂无即将到来的比赛</Text>
                <TouchableOpacity
                  className="mt-4 bg-emerald-600 px-4 py-2 rounded-xl"
                  onPress={() => router.push('/create-game')}
                >
                  <Text className="text-white font-medium">创建新比赛</Text>
                </TouchableOpacity>
              </View>
            ) : (
              upcomingGames.map((game) => (
                <View
                  key={game.id}
                  className="flex-row items-center p-3 bg-gray-50 rounded-xl mb-3 last:mb-0"
                >
                  <TouchableOpacity 
                    className="flex-row items-center flex-1"
                    onPress={() => router.push(`/game/${game.id}`)}
                  >
                    <View className="w-12 h-12 bg-emerald-100 rounded-xl items-center justify-center">
                      <FontAwesome6 name="football" size={24} color="#059669" />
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
                    <View className="items-end">
                      <View className="bg-orange-100 px-2 py-1 rounded-full">
                        <Text className="text-orange-600 text-xs font-medium">{getDaysUntil(game.game_date)}</Text>
                      </View>
                      <Text className="text-gray-400 text-xs mt-2">{game.registered_count}/{game.total_slots}人</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="w-12 h-12 items-center justify-center"
                    onPress={() => handleDeleteGame(game)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <FontAwesome6 name="trash" size={18} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Finished Games Section */}
        <View className="px-5 mt-6">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <Text className="text-lg font-bold text-gray-900">历史比赛</Text>
              <View className="bg-gray-100 px-2 py-1 rounded-full ml-2">
                <Text className="text-gray-600 text-xs font-medium">{finishedGames.length}场</Text>
              </View>
            </View>
          </View>

          {finishedGames.length === 0 ? (
            <View className="bg-white rounded-2xl p-8 items-center shadow-sm">
              <FontAwesome6 name="clock-rotate-left" size={40} color="#D1D5DB" />
              <Text className="text-gray-400 mt-3">暂无历史比赛记录</Text>
            </View>
          ) : (
            finishedGames.map((game) => (
              <View
                key={game.id}
                className="bg-white rounded-2xl p-4 mb-3 shadow-sm"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <TouchableOpacity 
                    className="flex-1"
                    onPress={() => router.push(`/game/${game.id}`)}
                  >
                    <View className="flex-row items-center">
                      <Text className="font-semibold text-gray-900">{game.title}</Text>
                      {game.has_teams && !game.has_record && (
                        <View className="bg-amber-100 px-2 py-0.5 rounded-full ml-2">
                          <Text className="text-amber-600 text-xs">待补录</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                  <View className="flex-row items-center">
                    <Text className="text-gray-400 text-sm mr-2">{formatDate(game.game_date)}</Text>
                    <TouchableOpacity
                      onPress={() => handleDeleteGame(game)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <FontAwesome6 name="trash" size={18} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity 
                  onPress={() => router.push(`/game/${game.id}`)}
                >
                  <View className="flex-row items-center justify-between bg-gray-50 rounded-xl p-4">
                    <View className="flex-1 items-center">
                      <View className="w-10 h-10 bg-red-100 rounded-full items-center justify-center mb-1">
                        <FontAwesome6 name="shirt" size={20} color="#DC2626" />
                      </View>
                      <Text className="text-sm text-gray-600">{game.team_a_score ?? '-'}</Text>
                    </View>
                    <View className="px-4">
                      <Text className="text-2xl font-bold text-gray-400">VS</Text>
                    </View>
                    <View className="flex-1 items-center">
                      <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mb-1">
                        <FontAwesome6 name="shirt" size={20} color="#2563EB" />
                      </View>
                      <Text className="text-sm text-gray-600">{game.team_b_score ?? '-'}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
