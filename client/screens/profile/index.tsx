import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { getPlayers, getTopScorers, createPlayer, getPlayerStats } from '@/utils/api';

interface Player {
  id: number;
  name: string;
  phone: string;
  position: string;
  total_games: number;
  total_goals: number;
  games_played?: number;
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [players, setPlayers] = useState<Player[]>([]);
  const [topScorers, setTopScorers] = useState<Player[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerPhone, setNewPlayerPhone] = useState('');
  const [newPlayerPosition, setNewPlayerPosition] = useState('中场');
  const [refreshing, setRefreshing] = useState(false);

  const positions = ['前锋', '中场', '后卫', '守门员'];

  const fetchData = async () => {
    try {
      const [playersData, scorersData] = await Promise.all([
        getPlayerStats(),
        getTopScorers(),
      ]);
      setPlayers(playersData);
      setTopScorers(scorersData);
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

  const handleAddPlayer = async () => {
    if (!newPlayerName.trim()) {
      Alert.alert('错误', '请输入球员姓名');
      return;
    }
    
    try {
      await createPlayer({
        name: newPlayerName.trim(),
        phone: newPlayerPhone.trim() || undefined,
        position: newPlayerPosition,
      });
      setModalVisible(false);
      setNewPlayerName('');
      setNewPlayerPhone('');
      setNewPlayerPosition('中场');
      await fetchData();
      Alert.alert('成功', '球员添加成功');
    } catch (error) {
      console.error('Failed to add player:', error);
      Alert.alert('错误', '添加球员失败');
    }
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

  const getPositionIcon = (position: string) => {
    switch (position) {
      case '前锋': return 'football';
      case '中场': return 'circle';
      case '后卫': return 'shield';
      case '守门员': return 'hand';
      default: return 'user';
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
        <View className="px-5 pt-4 pb-6 bg-emerald-600">
          <Text className="text-white text-2xl font-bold">球员管理</Text>
          <Text className="text-emerald-100 text-sm mt-1">管理球员信息与统计数据</Text>
        </View>

        {/* Add Player Button */}
        <View className="px-5 -mt-4">
          <TouchableOpacity
            className="bg-white rounded-2xl p-4 shadow-lg flex-row items-center justify-center"
            onPress={() => setModalVisible(true)}
          >
            <FontAwesome6 name="user-plus" size={20} color="#059669" />
            <Text className="text-emerald-600 font-bold text-lg ml-2">添加球员</Text>
          </TouchableOpacity>
        </View>

        {/* Top Scorers */}
        <View className="px-5 mt-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-bold text-gray-900">射手榜</Text>
            <FontAwesome6 name="trophy" size={18} color="#F59E0B" />
          </View>
          <View className="bg-white rounded-2xl p-4 shadow-sm">
            {topScorers.slice(0, 5).map((player, index) => (
              <View
                key={player.id}
                className="flex-row items-center py-3 border-b border-gray-100 last:border-0"
              >
                <View className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${
                  index === 0 ? 'bg-yellow-100' : index === 1 ? 'bg-gray-200' : index === 2 ? 'bg-orange-100' : 'bg-gray-100'
                }`}>
                  <Text className={`font-bold ${
                    index === 0 ? 'text-yellow-600' : index === 1 ? 'text-gray-600' : index === 2 ? 'text-orange-600' : 'text-gray-500'
                  }`}>
                    {index + 1}
                  </Text>
                </View>
                <View className="w-10 h-10 bg-emerald-100 rounded-full items-center justify-center mr-3">
                  <Text className="text-emerald-700 font-bold">{player.name?.[0]}</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-gray-900 font-medium">{player.name}</Text>
                  <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded w-fit`}>{player.position}</Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center">
                    <FontAwesome6 name="futbol" size={14} color="#F59E0B" />
                    <Text className="text-gray-900 font-bold ml-1">{player.total_goals}</Text>
                  </View>
                  <Text className="text-gray-400 text-xs">进球</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* All Players */}
        <View className="px-5 mt-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-bold text-gray-900">所有球员</Text>
            <View className="bg-emerald-100 px-2 py-1 rounded-full">
              <Text className="text-emerald-700 text-xs font-medium">{players.length}人</Text>
            </View>
          </View>
          <View className="bg-white rounded-2xl overflow-hidden shadow-sm">
            {players.map((player, index) => (
              <View
                key={player.id}
                className="flex-row items-center p-4 border-b border-gray-100 last:border-0"
              >
                <View className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${
                  index < 3 ? 'bg-emerald-100' : 'bg-gray-100'
                }`}>
                  <Text className={`font-bold ${
                    index < 3 ? 'text-emerald-700' : 'text-gray-500'
                  }`}>
                    {index + 1}
                  </Text>
                </View>
                <View className="w-10 h-10 bg-emerald-100 rounded-full items-center justify-center mr-3">
                  <Text className="text-emerald-700 font-bold">{player.name?.[0]}</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-gray-900 font-medium">{player.name}</Text>
                  <View className="flex-row items-center mt-1">
                    <FontAwesome6 name={getPositionIcon(player.position) as any} size={10} color="#9CA3AF" />
                    <Text className={`text-xs ${getPositionColor(player.position)} px-1.5 py-0.5 rounded ml-1`}>{player.position}</Text>
                  </View>
                </View>
                <View className="items-end mr-4">
                  <Text className="text-gray-900 font-bold">{player.games_played || player.total_games}</Text>
                  <Text className="text-gray-400 text-xs">出场</Text>
                </View>
                <View className="items-end">
                  <View className="flex-row items-center">
                    <FontAwesome6 name="futbol" size={12} color="#F59E0B" />
                    <Text className="text-gray-900 font-bold ml-1">{player.total_goals}</Text>
                  </View>
                  <Text className="text-gray-400 text-xs">进球</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Add Player Modal */}
      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-xl font-bold text-gray-900">添加球员</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <FontAwesome6 name="xmark" size={20} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Name */}
            <View className="mb-4">
              <Text className="text-gray-700 text-sm mb-2">姓名 *</Text>
              <TextInput
                className="bg-gray-100 rounded-xl px-4 py-3 text-gray-900"
                placeholder="请输入球员姓名"
                placeholderTextColor="#9CA3AF"
                value={newPlayerName}
                onChangeText={setNewPlayerName}
              />
            </View>

            {/* Phone */}
            <View className="mb-4">
              <Text className="text-gray-700 text-sm mb-2">电话</Text>
              <TextInput
                className="bg-gray-100 rounded-xl px-4 py-3 text-gray-900"
                placeholder="请输入联系电话"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                value={newPlayerPhone}
                onChangeText={setNewPlayerPhone}
              />
            </View>

            {/* Position */}
            <View className="mb-6">
              <Text className="text-gray-700 text-sm mb-2">位置</Text>
              <View className="flex-row flex-wrap">
                {positions.map((pos) => (
                  <TouchableOpacity
                    key={pos}
                    className={`px-4 py-2 rounded-full mr-2 mb-2 ${
                      newPlayerPosition === pos ? 'bg-emerald-600' : 'bg-gray-100'
                    }`}
                    onPress={() => setNewPlayerPosition(pos)}
                  >
                    <Text className={
                      newPlayerPosition === pos ? 'text-white' : 'text-gray-600'
                    }>
                      {pos}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              className="bg-emerald-600 rounded-xl py-3"
              onPress={handleAddPlayer}
            >
              <Text className="text-white text-center font-bold">确认添加</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
