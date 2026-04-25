import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, TextInput, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { getUpcomingGames, getPlayers, getGameRegistrations, registerForGame, cancelRegistration } from '@/utils/api';

interface Game {
  id: number;
  title: string;
  game_date: string;
  location: string;
  status: string;
  registered_count: number;
  total_slots: number;
  registrations?: any[];
}

interface Player {
  id: number;
  name: string;
  position: string;
}

interface Registration {
  id: number;
  player_id: number;
  player_name: string;
  position: string;
}

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const [games, setGames] = useState<Game[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [gamesData, playersData] = await Promise.all([
        getUpcomingGames(),
        getPlayers(),
      ]);
      setGames(gamesData);
      setPlayers(playersData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const fetchRegistrations = async (gameId: number) => {
    try {
      const data = await getGameRegistrations(gameId);
      setRegistrations(data);
    } catch (error) {
      console.error('Failed to fetch registrations:', error);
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
    await fetchRegistrations(game.id);
    setModalVisible(true);
  };

  const handleRegister = async (playerId: number) => {
    if (!selectedGame) return;
    try {
      await registerForGame(selectedGame.id, playerId);
      await fetchRegistrations(selectedGame.id);
      const updatedGames = games.map(g => 
        g.id === selectedGame.id ? { ...g, registered_count: g.registered_count + 1 } : g
      );
      setGames(updatedGames);
      setSelectedGame({ ...selectedGame, registered_count: selectedGame.registered_count + 1 });
    } catch (error) {
      console.error('Failed to register:', error);
    }
  };

  const handleCancel = async (playerId: number) => {
    if (!selectedGame) return;
    try {
      await cancelRegistration(selectedGame.id, playerId);
      await fetchRegistrations(selectedGame.id);
      const updatedGames = games.map(g => 
        g.id === selectedGame.id ? { ...g, registered_count: Math.max(0, g.registered_count - 1) } : g
      );
      setGames(updatedGames);
      setSelectedGame({ ...selectedGame, registered_count: Math.max(0, selectedGame.registered_count - 1) });
    } catch (error) {
      console.error('Failed to cancel:', error);
    }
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

  const getPositionColor = (position: string) => {
    switch (position) {
      case '前锋': return 'bg-red-100 text-red-700';
      case '中场': return 'bg-yellow-100 text-yellow-700';
      case '后卫': return 'bg-blue-100 text-blue-700';
      case '守门员': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getAvailablePlayers = () => {
    const registeredIds = registrations.map(r => r.player_id);
    return players.filter(p => !registeredIds.includes(p.id));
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
          <Text className="text-white text-2xl font-bold">比赛报名</Text>
          <Text className="text-emerald-100 text-sm mt-1">选择比赛，报名参加</Text>
        </View>

        {/* Games List */}
        <View className="px-5 -mt-4">
          <View className="bg-white rounded-2xl p-4 shadow-lg">
            {games.length === 0 ? (
              <View className="py-8 items-center">
                <FontAwesome6 name="calendar-xmark" size={40} color="#D1D5DB" />
                <Text className="text-gray-400 mt-3">暂无可报名的比赛</Text>
              </View>
            ) : (
              games.map((game) => (
                <TouchableOpacity
                  key={game.id}
                  className="flex-row items-center p-4 border-b border-gray-100"
                  onPress={() => openGameModal(game)}
                >
                  <View className="flex-1">
                    <View className="flex-row items-center">
                      <Text className="font-semibold text-gray-900 text-base">{game.title}</Text>
                      <View className="ml-2 bg-emerald-100 px-2 py-0.5 rounded-full">
                        <Text className="text-emerald-700 text-xs">{getDaysUntil(game.game_date)}</Text>
                      </View>
                    </View>
                    <View className="flex-row items-center mt-2">
                      <FontAwesome6 name="clock" size={12} color="#9CA3AF" />
                      <Text className="text-gray-500 text-sm ml-1">{formatDate(game.game_date)}</Text>
                    </View>
                    <View className="flex-row items-center mt-1">
                      <FontAwesome6 name="location-dot" size={12} color="#9CA3AF" />
                      <Text className="text-gray-500 text-sm ml-1">{game.location}</Text>
                    </View>
                  </View>
                  <View className="items-end">
                    <View className="bg-gray-100 px-3 py-1 rounded-full">
                      <Text className="text-gray-700 text-sm font-medium">{game.registered_count}/{game.total_slots}</Text>
                    </View>
                    <View className="mt-2 flex-row items-center">
                      <FontAwesome6 name="chevron-right" size={14} color="#9CA3AF" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>

        {/* Registration Progress */}
        <View className="px-5 mt-6">
          <Text className="text-lg font-bold text-gray-900 mb-3">报名说明</Text>
          <View className="bg-white rounded-2xl p-4 shadow-sm">
            <View className="flex-row items-start mb-3">
              <View className="w-6 h-6 bg-emerald-100 rounded-full items-center justify-center mr-3">
                <Text className="text-emerald-700 text-xs font-bold">1</Text>
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 font-medium">选择比赛</Text>
                <Text className="text-gray-500 text-sm mt-0.5">点击上方比赛查看详情</Text>
              </View>
            </View>
            <View className="flex-row items-start mb-3">
              <View className="w-6 h-6 bg-emerald-100 rounded-full items-center justify-center mr-3">
                <Text className="text-emerald-700 text-xs font-bold">2</Text>
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 font-medium">选择球员</Text>
                <Text className="text-gray-500 text-sm mt-0.5">从球员列表中选择参赛球员</Text>
              </View>
            </View>
            <View className="flex-row items-start">
              <View className="w-6 h-6 bg-emerald-100 rounded-full items-center justify-center mr-3">
                <Text className="text-emerald-700 text-xs font-bold">3</Text>
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 font-medium">确认报名</Text>
                <Text className="text-gray-500 text-sm mt-0.5">点击报名按钮完成报名</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Registration Modal */}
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
              <View className="w-6" />
            </View>
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }}>
            {/* Game Info */}
            <View className="bg-white rounded-2xl p-4 mb-4">
              <View className="flex-row items-center mb-3">
                <FontAwesome6 name="clock" size={16} color="#059669" />
                <Text className="ml-2 text-gray-700">{selectedGame ? formatDate(selectedGame.game_date) : ''}</Text>
              </View>
              <View className="flex-row items-center">
                <FontAwesome6 name="location-dot" size={16} color="#059669" />
                <Text className="ml-2 text-gray-700">{selectedGame?.location}</Text>
              </View>
              <View className="mt-3 bg-gray-50 rounded-xl p-3">
                <Text className="text-gray-500 text-sm">报名人数</Text>
                <Text className="text-gray-900 font-bold text-lg">{selectedGame?.registered_count} / {selectedGame?.total_slots}</Text>
              </View>
            </View>

            {/* Registered Players */}
            <View className="mb-4">
              <Text className="text-lg font-bold text-gray-900 mb-3">已报名球员</Text>
              <View className="bg-white rounded-2xl p-4">
                {registrations.length === 0 ? (
                  <View className="items-center py-4">
                    <Text className="text-gray-400">暂无报名球员</Text>
                  </View>
                ) : (
                  registrations.map((reg) => (
                    <View key={reg.id} className="flex-row items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <View className="flex-row items-center">
                        <View className="w-8 h-8 bg-emerald-100 rounded-full items-center justify-center">
                          <Text className="text-emerald-700 font-bold text-sm">{reg.player_name?.[0]}</Text>
                        </View>
                        <View className="ml-3">
                          <Text className="text-gray-900 font-medium">{reg.player_name}</Text>
                          <Text className={`text-xs ${getPositionColor(reg.position)} px-1.5 py-0.5 rounded`}>{reg.position}</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        className="px-3 py-1.5 bg-red-50 rounded-full"
                        onPress={() => handleCancel(reg.player_id)}
                      >
                        <Text className="text-red-600 text-sm font-medium">取消</Text>
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            </View>

            {/* Available Players */}
            <View>
              <Text className="text-lg font-bold text-gray-900 mb-3">可报名球员</Text>
              <View className="bg-white rounded-2xl p-4">
                {getAvailablePlayers().length === 0 ? (
                  <View className="items-center py-4">
                    <Text className="text-gray-400">所有球员已报名</Text>
                  </View>
                ) : (
                  getAvailablePlayers().map((player) => (
                    <View key={player.id} className="flex-row items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <View className="flex-row items-center">
                        <View className="w-8 h-8 bg-gray-200 rounded-full items-center justify-center">
                          <Text className="text-gray-600 font-bold text-sm">{player.name?.[0]}</Text>
                        </View>
                        <View className="ml-3">
                          <Text className="text-gray-900 font-medium">{player.name}</Text>
                          <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded`}>{player.position}</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        className="px-3 py-1.5 bg-emerald-50 rounded-full"
                        onPress={() => handleRegister(player.id)}
                      >
                        <Text className="text-emerald-600 text-sm font-medium">报名</Text>
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}
