import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { getUpcomingGames, getFinishedGames } from '@/utils/api';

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
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [upcomingGames, setUpcomingGames] = useState<Game[]>([]);
  const [finishedGames, setFinishedGames] = useState<Game[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchGames = async () => {
    try {
      const [upcoming, finished] = await Promise.all([
        getUpcomingGames(),
        getFinishedGames(),
      ]);
      setUpcomingGames(upcoming);
      setFinishedGames(finished);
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

        {/* Upcoming Games Section */}
        <View className="px-5 -mt-4">
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900">即将到来的比赛</Text>
              <View className="bg-emerald-100 px-2 py-1 rounded-full">
                <Text className="text-emerald-700 text-xs font-medium">{upcomingGames.length}场</Text>
              </View>
            </View>

            {upcomingGames.length === 0 ? (
              <View className="py-8 items-center">
                <FontAwesome6 name="calendar-xmark" size={40} color="#D1D5DB" />
                <Text className="text-gray-400 mt-3">暂无即将到来的比赛</Text>
              </View>
            ) : (
              upcomingGames.map((game) => (
                <TouchableOpacity
                  key={game.id}
                  className="flex-row items-center p-3 bg-gray-50 rounded-xl mb-3"
                  style={{ marginBottom: game.id === upcomingGames[upcomingGames.length - 1].id ? 0 : 12 }}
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
              ))
            )}
          </View>
        </View>

        {/* Finished Games Section */}
        <View className="px-5 mt-6">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-bold text-gray-900">历史比赛</Text>
            <View className="bg-gray-100 px-2 py-1 rounded-full">
              <Text className="text-gray-600 text-xs font-medium">{finishedGames.length}场</Text>
            </View>
          </View>

          {finishedGames.length === 0 ? (
            <View className="bg-white rounded-2xl p-8 items-center shadow-sm">
              <FontAwesome6 name="clock-rotate-left" size={40} color="#D1D5DB" />
              <Text className="text-gray-400 mt-3">暂无历史比赛记录</Text>
            </View>
          ) : (
            finishedGames.map((game) => (
              <TouchableOpacity
                key={game.id}
                className="bg-white rounded-2xl p-4 mb-3 shadow-sm"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="font-semibold text-gray-900">{game.title}</Text>
                  <Text className="text-gray-400 text-sm">{formatDate(game.game_date)}</Text>
                </View>
                <View className="flex-row items-center justify-between bg-gray-50 rounded-xl p-4">
                  <View className="flex-1 items-center">
                    <View className="w-10 h-10 bg-red-100 rounded-full items-center justify-center mb-1">
                      <FontAwesome6 name="shirt" size={20} color="#DC2626" />
                    </View>
                    <Text className="text-sm text-gray-600">{game.team_a_score || 0}</Text>
                  </View>
                  <View className="px-4">
                    <Text className="text-2xl font-bold text-gray-400">VS</Text>
                  </View>
                  <View className="flex-1 items-center">
                    <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mb-1">
                      <FontAwesome6 name="shirt" size={20} color="#2563EB" />
                    </View>
                    <Text className="text-sm text-gray-600">{game.team_b_score || 0}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
