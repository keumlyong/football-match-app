import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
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
  
  // 日期时间状态
  const [gameDate, setGameDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  
  // 显示选择器状态
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  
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

    // 组合日期和时间
    const gameDateTime = new Date(gameDate);
    gameDateTime.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
    
    // 结束时间也用同样的日期
    const gameEndTime = new Date(gameDate);
    gameEndTime.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    setLoading(true);
    try {
      await createGame({
        title: title.trim(),
        game_date: gameDateTime.toISOString().replace('T', ' ').slice(0, 19),
        end_time: gameEndTime.toISOString().replace('T', ' ').slice(0, 19),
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

  const formatDate = (date: Date) => {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  };

  const formatTime = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setGameDate(selectedDate);
    }
  };

  const onStartTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    if (Platform.OS === 'android') {
      setShowStartTimePicker(false);
    }
    if (selectedTime) {
      setStartTime(selectedTime);
    }
  };

  const onEndTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    if (Platform.OS === 'android') {
      setShowEndTimePicker(false);
    }
    if (selectedTime) {
      setEndTime(selectedTime);
    }
  };

  // 初始化结束时间（开始时间+1.5小时）
  const initEndTime = () => {
    const newEnd = new Date(startTime);
    newEnd.setHours(newEnd.getHours() + 1);
    newEnd.setMinutes(30);
    setEndTime(newEnd);
  };

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        keyboardShouldPersistTaps="handled"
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
              <TouchableOpacity
                className="bg-gray-100 rounded-xl px-4 py-3 flex-row items-center justify-between"
                onPress={() => setShowDatePicker(true)}
              >
                <View className="flex-row items-center">
                  <FontAwesome6 name="calendar" size={18} color="#6B7280" />
                  <Text className="text-gray-900 ml-3">{formatDate(gameDate)}</Text>
                </View>
                <FontAwesome6 name="chevron-down" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Start Time */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">开始时间</Text>
              <TouchableOpacity
                className="bg-gray-100 rounded-xl px-4 py-3 flex-row items-center justify-between"
                onPress={() => setShowStartTimePicker(true)}
              >
                <View className="flex-row items-center">
                  <FontAwesome6 name="clock" size={18} color="#6B7280" />
                  <Text className="text-gray-900 ml-3">{formatTime(startTime)}</Text>
                </View>
                <FontAwesome6 name="chevron-down" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* End Time */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">结束时间</Text>
              <TouchableOpacity
                className="bg-gray-100 rounded-xl px-4 py-3 flex-row items-center justify-between"
                onPress={() => setShowEndTimePicker(true)}
              >
                <View className="flex-row items-center">
                  <FontAwesome6 name="clock" size={18} color="#6B7280" />
                  <Text className="text-gray-900 ml-3">{formatTime(endTime)}</Text>
                </View>
                <FontAwesome6 name="chevron-down" size={16} color="#9CA3AF" />
              </TouchableOpacity>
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

        {/* Date Picker Modal (iOS) */}
        {showDatePicker && Platform.OS === 'ios' && (
          <View className="px-5 -mt-2">
            <View className="bg-white rounded-2xl p-4 shadow-lg">
              <View className="flex-row justify-between items-center mb-2">
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text className="text-gray-500">取消</Text>
                </TouchableOpacity>
                <Text className="font-medium">选择日期</Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text className="text-emerald-600">完成</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={gameDate}
                mode="date"
                display="spinner"
                onChange={onDateChange}
                minimumDate={new Date()}
              />
            </View>
          </View>
        )}

        {/* Date Picker (Android) */}
        {showDatePicker && Platform.OS === 'android' && (
          <DateTimePicker
            value={gameDate}
            mode="date"
            display="default"
            onChange={onDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* Start Time Picker Modal (iOS) */}
        {showStartTimePicker && Platform.OS === 'ios' && (
          <View className="px-5 -mt-2">
            <View className="bg-white rounded-2xl p-4 shadow-lg">
              <View className="flex-row justify-between items-center mb-2">
                <TouchableOpacity onPress={() => setShowStartTimePicker(false)}>
                  <Text className="text-gray-500">取消</Text>
                </TouchableOpacity>
                <Text className="font-medium">选择开始时间</Text>
                <TouchableOpacity 
                  onPress={() => {
                    initEndTime();
                    setShowStartTimePicker(false);
                  }}
                >
                  <Text className="text-emerald-600">完成</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={startTime}
                mode="time"
                display="spinner"
                onChange={onStartTimeChange}
              />
            </View>
          </View>
        )}

        {/* Start Time Picker (Android) */}
        {showStartTimePicker && Platform.OS === 'android' && (
          <DateTimePicker
            value={startTime}
            mode="time"
            display="default"
            onChange={onStartTimeChange}
          />
        )}

        {/* End Time Picker Modal (iOS) */}
        {showEndTimePicker && Platform.OS === 'ios' && (
          <View className="px-5 -mt-2">
            <View className="bg-white rounded-2xl p-4 shadow-lg">
              <View className="flex-row justify-between items-center mb-2">
                <TouchableOpacity onPress={() => setShowEndTimePicker(false)}>
                  <Text className="text-gray-500">取消</Text>
                </TouchableOpacity>
                <Text className="font-medium">选择结束时间</Text>
                <TouchableOpacity onPress={() => setShowEndTimePicker(false)}>
                  <Text className="text-emerald-600">完成</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={endTime}
                mode="time"
                display="spinner"
                onChange={onEndTimeChange}
              />
            </View>
          </View>
        )}

        {/* End Time Picker (Android) */}
        {showEndTimePicker && Platform.OS === 'android' && (
          <DateTimePicker
            value={endTime}
            mode="time"
            display="default"
            onChange={onEndTimeChange}
          />
        )}
      </ScrollView>
    </Screen>
  );
}
