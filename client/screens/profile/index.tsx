import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, TextInput, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Screen } from '@/components/Screen';
import { getPlayers, getTopScorers, createPlayer, getPlayerStats, getTopPoints, getTopAssists, exportStats } from '@/utils/api';
import { API_BASE } from '@/utils/api';

interface Player {
  id: number;
  name: string;
  phone: string;
  position: string;
  total_games: number;
  total_goals: number;
  total_assists?: number;
  total_points: number;
  games_played?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  captain_count?: number;
}

type TabType = 'points' | 'scorers' | 'assists' | 'players';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [players, setPlayers] = useState<Player[]>([]);
  const [topScorers, setTopScorers] = useState<Player[]>([]);
  const [topPoints, setTopPoints] = useState<Player[]>([]);
  const [topAssists, setTopAssists] = useState<Player[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerPhone, setNewPlayerPhone] = useState('');
  const [newPlayerPosition, setNewPlayerPosition] = useState('中场');
  const [activeTab, setActiveTab] = useState<TabType>('points');
  const [refreshing, setRefreshing] = useState(false);

  const positions = ['前锋', '中场', '后卫', '守门员'];

  const fetchData = async () => {
    try {
      const [playersData, scorersData, pointsData, assistsData] = await Promise.all([
        getPlayerStats(),
        getTopScorers(),
        getTopPoints(),
        getTopAssists(),
      ]);
      setPlayers(playersData);
      setTopScorers(scorersData);
      setTopPoints(pointsData);
      setTopAssists(assistsData);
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

  const handleExportStats = async () => {
    try {
      Alert.alert('提示', '正在导出统计数据，请稍候...');
      
      if (Platform.OS === 'web') {
        // Web 环境：直接下载
        const link = document.createElement('a');
        link.href = `${API_BASE}/api/v1/stats/export`;
        link.download = 'statistics.xlsx';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Native 环境：使用 expo-sharing
        const blob = await exportStats();
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const base64 = (reader.result as string).split(',')[1];
            const fileUri = `${FileSystem.cacheDirectory}statistics.xlsx`;
            await (FileSystem as any).writeAsStringAsync(fileUri, base64, {
              encoding: (FileSystem as any).EncodingType.Base64,
            });
            
            const isAvailable = await Sharing.isAvailableAsync();
            if (isAvailable) {
              await Sharing.shareAsync(fileUri, {
                mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                dialogTitle: '分享统计数据',
                UTI: 'com.microsoft.excel.xlsx',
              });
            } else {
              Alert.alert('提示', '文件已保存到: ' + fileUri);
            }
          } catch (err) {
            console.error('Error processing file:', err);
            Alert.alert('错误', '文件处理失败');
          }
        };
        reader.onerror = () => {
          Alert.alert('错误', '文件读取失败');
        };
        reader.readAsDataURL(blob);
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('错误', '导出失败，请重试');
    }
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
      case '前锋': return 'futbol';
      case '中场': return 'circle';
      case '后卫': return 'shield';
      case '守门员': return 'hand';
      default: return 'user';
    }
  };

  const getMedalColor = (index: number) => {
    switch (index) {
      case 0: return 'bg-yellow-100 text-yellow-600';
      case 1: return 'bg-gray-200 text-gray-500';
      case 2: return 'bg-orange-100 text-orange-600';
      default: return 'bg-gray-100 text-gray-400';
    }
  };

  const getPointsBadge = (points: number) => {
    if (points >= 50) return 'bg-purple-100 text-purple-700';
    if (points >= 30) return 'bg-emerald-100 text-emerald-700';
    if (points >= 10) return 'bg-blue-100 text-blue-700';
    return 'bg-gray-100 text-gray-600';
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'points':
        return (
          <View>
            {/* 表头 */}
            <View className="flex-row items-center bg-gray-100 py-3 px-2 rounded-t-xl">
              <Text className="w-6 text-center text-gray-500 text-xs font-medium">排</Text>
              <Text className="flex-1 text-gray-500 text-xs font-medium ml-2">球员</Text>
              <Text className="w-6 text-center text-gray-500 text-xs font-medium">场</Text>
              <Text className="w-8 text-center text-gray-500 text-xs font-medium">队长</Text>
              <Text className="w-14 text-center text-gray-500 text-xs font-medium">胜/平/负</Text>
              <Text className="w-10 text-center text-gray-500 text-xs font-medium">积分</Text>
            </View>
            {/* 数据行 */}
            <View className="bg-white rounded-b-xl overflow-hidden">
              {topPoints.map((player, index) => {
                const prevPoints = index > 0 ? topPoints[index - 1].total_points : null;
                const samePointsAsPrev = prevPoints !== null && player.total_points === prevPoints;
                return (
                  <View
                    key={player.id}
                    className={`flex-row items-center py-2.5 px-2 border-b border-gray-100 last:border-0 ${samePointsAsPrev ? 'bg-amber-50' : ''}`}
                  >
                    <View className="w-6 items-center">
                      <Text className="text-blue-600 font-bold text-sm">{index + 1}</Text>
                    </View>
                    <View className="flex-1 flex-row items-center ml-2">
                      <View className={`w-7 h-7 rounded-full items-center justify-center ${getPositionColor(player.position).split(' ')[0]}`}>
                        <FontAwesome6 name={getPositionIcon(player.position) as any} size={12} color="#FFF" />
                      </View>
                      <Text className="text-gray-900 font-medium ml-2 text-sm" numberOfLines={1}>{player.name}</Text>
                    </View>
                    <Text className="w-6 text-center text-gray-700 text-sm">{player.total_games}</Text>
                    <Text className="w-8 text-center text-amber-600 text-sm font-medium">{player.captain_count || 0}</Text>
                    <Text className="w-14 text-center text-gray-700 text-sm">
                      {player.wins || 0}/{player.draws || 0}/{player.losses || 0}
                    </Text>
                    <View className="w-10 items-center">
                      <Text className="text-gray-900 font-bold text-base">{player.total_points || 0}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        );

      case 'stats':
        return (
          <View>
            {/* 射手榜表头 */}
            <View className="flex-row items-center bg-amber-100 py-2.5 px-2 rounded-t-xl">
              <Text className="w-6 text-center text-amber-700 text-xs font-medium">排</Text>
              <Text className="flex-1 text-amber-700 text-xs font-medium ml-2">球员</Text>
              <Text className="w-10 text-center text-amber-700 text-xs font-medium">进球</Text>
            </View>
            {/* 射手榜数据 */}
            <View className="bg-white rounded-b-xl mb-4 overflow-hidden">
              {topScorers.map((player, index) => (
                <View
                  key={player.id}
                  className="flex-row items-center py-2.5 px-2 border-b border-gray-100 last:border-0"
                >
                  <View className="w-6 items-center">
                    <Text className="text-amber-600 font-bold text-sm">{index + 1}</Text>
                  </View>
                  <View className="flex-1 flex-row items-center ml-2">
                    <View className="w-7 h-7 rounded-full items-center justify-center bg-emerald-100">
                      <FontAwesome6 name="futbol" size={12} color="#059669" />
                    </View>
                    <Text className="text-gray-900 font-medium ml-2 text-sm" numberOfLines={1}>{player.name}</Text>
                  </View>
                  <View className="w-10 flex-row items-center justify-center">
                    <FontAwesome6 name="futbol" size={12} color="#F59E0B" />
                    <Text className="text-gray-900 font-bold text-sm ml-1">{player.total_goals}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* 助攻榜表头 */}
            <View className="flex-row items-center bg-blue-100 py-2.5 px-2 rounded-t-xl">
              <Text className="w-6 text-center text-blue-700 text-xs font-medium">排</Text>
              <Text className="flex-1 text-blue-700 text-xs font-medium ml-2">球员</Text>
              <Text className="w-10 text-center text-blue-700 text-xs font-medium">助攻</Text>
            </View>
            {/* 助攻榜数据 */}
            <View className="bg-white rounded-b-xl overflow-hidden">
              {topAssists.length === 0 ? (
                <View className="py-8 items-center">
                  <Text className="text-gray-400 text-sm">暂无助攻数据</Text>
                </View>
              ) : (
                topAssists.map((player, index) => (
                  <View
                    key={player.id}
                    className="flex-row items-center py-2.5 px-2 border-b border-gray-100 last:border-0"
                  >
                    <View className="w-6 items-center">
                      <Text className="text-blue-600 font-bold text-sm">{index + 1}</Text>
                    </View>
                    <View className="flex-1 flex-row items-center ml-2">
                      <View className="w-7 h-7 rounded-full items-center justify-center bg-blue-100">
                        <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                      </View>
                      <Text className="text-gray-900 font-medium ml-2 text-sm" numberOfLines={1}>{player.name}</Text>
                    </View>
                    <View className="w-10 flex-row items-center justify-center">
                      <FontAwesome6 name="people-arrows" size={12} color="#2563EB" />
                      <Text className="text-gray-900 font-bold text-sm ml-1">{player.total_assists || 0}</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        );

      case 'players':
        return (
          <View className="bg-white rounded-2xl overflow-hidden shadow-sm">
            {players.map((player, index) => (
              <View
                key={player.id}
                className="flex-row items-center p-4 border-b border-gray-100 last:border-0"
              >
                <View className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${index < 3 ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                  <Text className={`font-bold ${index < 3 ? 'text-emerald-700' : 'text-gray-500'}`}>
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
                  <Text className="text-gray-900 font-bold">{player.total_games}</Text>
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
        );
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

        {/* Tabs */}
        <View className="px-5 mt-6">
          <View className="flex-row bg-gray-100 rounded-xl p-1">
            <TouchableOpacity
              className={`flex-1 py-2.5 rounded-lg ${activeTab === 'points' ? 'bg-emerald-600' : ''}`}
              onPress={() => setActiveTab('points')}
            >
              <Text className={`text-center font-medium text-xs ${activeTab === 'points' ? 'text-white' : 'text-gray-600'}`}>
                积分榜
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={`flex-1 py-2.5 rounded-lg ${activeTab === 'stats' ? 'bg-emerald-600' : ''}`}
              onPress={() => setActiveTab('stats')}
            >
              <Text className={`text-center font-medium text-xs ${activeTab === 'stats' ? 'text-white' : 'text-gray-600'}`}>
                射手/助攻
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={`flex-1 py-2.5 rounded-lg ${activeTab === 'players' ? 'bg-emerald-600' : ''}`}
              onPress={() => setActiveTab('players')}
            >
              <Text className={`text-center font-medium text-xs ${activeTab === 'players' ? 'text-white' : 'text-gray-600'}`}>
                球员列表
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Content */}
        <View className="px-5 mt-4">
          {renderTabContent()}
        </View>

        {/* Download Button */}
        <View className="px-5 mt-4">
          <TouchableOpacity
            className="bg-emerald-600 rounded-xl p-4 flex-row items-center justify-center"
            onPress={handleExportStats}
          >
            <FontAwesome6 name="file-export" size={20} color="#FFFFFF" />
            <Text className="text-white font-bold text-lg ml-2">导出统计数据</Text>
          </TouchableOpacity>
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
