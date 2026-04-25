import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createGame } from '@/utils/api';

export default function CreateGameScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [totalSlots, setTotalSlots] = useState('22');
  const [gameDate, setGameDate] = useState('');
  const [gameTime, setGameTime] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('错误', '请输入比赛名称');
      return;
    }
    if (!location.trim()) {
      Alert.alert('错误', '请输入比赛地点');
      return;
    }
    
    let gameDateTime = '';
    if (gameDate && gameTime) {
      gameDateTime = `${gameDate} ${gameTime}:00`;
    } else if (gameDate) {
      gameDateTime = `${gameDate} 09:00:00`;
    } else {
      // 默认明天上午9点
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      gameDateTime = `${tomorrow.toISOString().split('T')[0]} 09:00:00`;
    }

    setLoading(true);
    try {
      await createGame({
        title: title.trim(),
        game_date: gameDateTime,
        location: location.trim(),
        total_slots: parseInt(totalSlots) || 22,
      });
      Alert.alert('成功', '比赛创建成功', [
        { text: '确定', onPress: () => router.back() }
      ]);
    } catch (error) {
      console.error('Failed to create game:', error);
      Alert.alert('错误', '创建比赛失败');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
      >
        {/* Header */}
        <View className="px-5 pt-4 pb-6 bg-emerald-600">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => router.back()} className="mr-3">
              <FontAwesome6 name="arrow-left" size={20} color="white" />
            </TouchableOpacity>
            <View>
              <Text className="text-white text-2xl font-bold">创建比赛</Text>
              <Text className="text-emerald-100 text-sm mt-1">安排新的足球比赛</Text>
            </View>
          </View>
        </View>

        {/* Form */}
        <View className="px-5 -mt-4">
          <View className="bg-white rounded-2xl p-5 shadow-lg">
            {/* Title */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">比赛名称 *</Text>
              <TextInput
                className="bg-gray-100 rounded-xl px-4 py-3 text-gray-900"
                placeholder="例如：本周例行赛"
                placeholderTextColor="#9CA3AF"
                value={title}
                onChangeText={setTitle}
              />
            </View>

            {/* Location */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">比赛地点 *</Text>
              <TextInput
                className="bg-gray-100 rounded-xl px-4 py-3 text-gray-900"
                placeholder="例如：中心足球场"
                placeholderTextColor="#9CA3AF"
                value={location}
                onChangeText={setLocation}
              />
            </View>

            {/* Date */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">比赛日期</Text>
              <View className="flex-row items-center">
                <TextInput
                  className="flex-1 bg-gray-100 rounded-xl px-4 py-3 text-gray-900"
                  placeholder={`例如：${getCurrentDate()}`}
                  placeholderTextColor="#9CA3AF"
                  value={gameDate}
                  onChangeText={setGameDate}
                />
                <View className="ml-3">
                  <FontAwesome6 name="calendar" size={20} color="#9CA3AF" />
                </View>
              </View>
              <Text className="text-gray-400 text-xs mt-1">格式：YYYY-MM-DD</Text>
            </View>

            {/* Time */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">比赛时间</Text>
              <View className="flex-row items-center">
                <TextInput
                  className="flex-1 bg-gray-100 rounded-xl px-4 py-3 text-gray-900"
                  placeholder="例如：09:00"
                  placeholderTextColor="#9CA3AF"
                  value={gameTime}
                  onChangeText={setGameTime}
                />
                <View className="ml-3">
                  <FontAwesome6 name="clock" size={20} color="#9CA3AF" />
                </View>
              </View>
              <Text className="text-gray-400 text-xs mt-1">格式：HH:MM</Text>
            </View>

            {/* Total Slots */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">参赛人数上限</Text>
              <TextInput
                className="bg-gray-100 rounded-xl px-4 py-3 text-gray-900"
                placeholder="22"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={totalSlots}
                onChangeText={setTotalSlots}
              />
              <Text className="text-gray-400 text-xs mt-1">默认22人（两队各11人）</Text>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              className={`rounded-xl py-4 ${loading ? 'bg-gray-300' : 'bg-emerald-600'}`}
              onPress={handleCreate}
              disabled={loading}
            >
              <Text className="text-white text-center font-bold text-lg">
                {loading ? '创建中...' : '创建比赛'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
