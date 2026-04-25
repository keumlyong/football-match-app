import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { getGameDetail } from '@/utils/api';

interface Player {
  id: number;
  name: string;
  position: string;
  captain_id?: number;
  goals?: number;
  assists?: number;
}

interface GameDetail {
  id: number;
  title: string;
  game_date: string;
  location: string;
  status: string;
  score_a?: number;
  score_b?: number;
  team_a_players: Player[];
  team_b_players: Player[];
  teams?: any;
  record?: any;
}

export default function GameDetailScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const { id } = useSafeSearchParams<{ id: string }>();
  const [game, setGame] = useState<GameDetail | null>(null);
  const [loading, setLoading] = useState(true);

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
              <FontAwesome6 name="map-pin" size={14} color="rgba(255,255,255,0.8)" />
              <Text className="text-white/80 text-sm ml-2">{game.location}</Text>
            </View>
            <View className="flex-row items-center mt-1">
              <FontAwesome6 name="calendar" size={14} color="rgba(255,255,255,0.8)" />
              <Text className="text-white/80 text-sm ml-2">{game.game_date}</Text>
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
                  {game.score_a ?? '-'}
                </Text>
              </View>

              {/* VS */}
              <View className="items-center px-4">
                <Text className="text-gray-400 text-sm">VS</Text>
                <View className="mt-2">
                  {getResultBadge(game.status, game.score_a, game.score_b)}
                </View>
              </View>

              {/* Team B */}
              <View className="items-center flex-1">
                <View className="w-16 h-16 rounded-full bg-blue-500 items-center justify-center">
                  <Text className="text-white text-2xl font-bold">蓝</Text>
                </View>
                <Text className="text-gray-700 font-medium mt-2">蓝队</Text>
                <Text className="text-4xl font-bold text-blue-600 mt-1">
                  {game.score_b ?? '-'}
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
            </View>
            
            {game.team_a_players && game.team_a_players.length > 0 ? (
              <View className="space-y-2">
                {game.team_a_players.map((player, index) => (
                  <View
                    key={player.id}
                    className="flex-row items-center bg-gray-50 rounded-lg px-3 py-2"
                  >
                    <Text className="text-gray-400 w-6">{index + 1}.</Text>
                    <Text className="text-gray-700 flex-1">{player.name}</Text>
                    {player.captain_id === player.id && (
                      <View className="bg-red-100 px-2 py-0.5 rounded">
                        <Text className="text-red-600 text-xs font-medium">队长</Text>
                      </View>
                    )}
                    {player.goals !== undefined && player.goals > 0 && (
                      <View className="flex-row items-center ml-2">
                        <FontAwesome6 name="futbol" size={12} color="#059669" />
                        <Text className="text-emerald-600 text-xs ml-1">{player.goals}</Text>
                      </View>
                    )}
                    {player.assists !== undefined && player.assists > 0 && (
                      <View className="flex-row items-center ml-2">
                        <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                        <Text className="text-blue-600 text-xs ml-1">{player.assists}</Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-gray-400 text-center py-2">暂无球员</Text>
            )}
          </View>
        </View>

        {/* Team B Players */}
        <View className="px-5 mt-4">
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            <View className="flex-row items-center mb-3">
              <View className="w-3 h-3 rounded-full bg-blue-500 mr-2" />
              <Text className="text-gray-700 font-bold">蓝队阵容</Text>
            </View>
            
            {game.team_b_players && game.team_b_players.length > 0 ? (
              <View className="space-y-2">
                {game.team_b_players.map((player, index) => (
                  <View
                    key={player.id}
                    className="flex-row items-center bg-gray-50 rounded-lg px-3 py-2"
                  >
                    <Text className="text-gray-400 w-6">{index + 1}.</Text>
                    <Text className="text-gray-700 flex-1">{player.name}</Text>
                    {player.captain_id === player.id && (
                      <View className="bg-blue-100 px-2 py-0.5 rounded">
                        <Text className="text-blue-600 text-xs font-medium">队长</Text>
                      </View>
                    )}
                    {player.goals !== undefined && player.goals > 0 && (
                      <View className="flex-row items-center ml-2">
                        <FontAwesome6 name="futbol" size={12} color="#059669" />
                        <Text className="text-emerald-600 text-xs ml-1">{player.goals}</Text>
                      </View>
                    )}
                    {player.assists !== undefined && player.assists > 0 && (
                      <View className="flex-row items-center ml-2">
                        <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                        <Text className="text-blue-600 text-xs ml-1">{player.assists}</Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-gray-400 text-center py-2">暂无球员</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
