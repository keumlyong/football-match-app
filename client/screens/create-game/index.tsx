import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Platform, Modal, TouchableWithoutFeedback } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createGame } from '@/utils/api';

// 30分钟为单位的时间选项
const TIME_OPTIONS = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30',
  '22:00', '22:30', '23:00', '23:30'
];

export default function CreateGameScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [totalSlots, setTotalSlots] = useState('22');
  
  // 日期时间状态
  const [gameDate, setGameDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('09:00');
  
  // 显示选择器状态
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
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
    const [hours, minutes] = selectedTime.split(':');
    const gameDateTime = new Date(gameDate);
    gameDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    setLoading(true);
    try {
      await createGame({
        title: title.trim(),
        game_date: gameDateTime.toISOString().replace('T', ' ').slice(0, 19),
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
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setGameDate(selectedDate);
    }
  };

  // 获取明天的日期（默认选择明天）
  const getDefaultDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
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

            {/* Time */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">比赛时间</Text>
              <TouchableOpacity
                className="bg-gray-100 rounded-xl px-4 py-3 flex-row items-center justify-between"
                onPress={() => setShowTimePicker(true)}
              >
                <View className="flex-row items-center">
                  <FontAwesome6 name="clock" size={18} color="#6B7280" />
                  <Text className="text-gray-900 ml-3">{selectedTime}</Text>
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
            <View className="bg-white rounded-2xl overflow-hidden shadow-lg">
              <View className="flex-row justify-between items-center p-4 border-b border-gray-100">
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text className="text-gray-500">取消</Text>
                </TouchableOpacity>
                <Text className="font-medium text-gray-900">选择日期</Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text className="text-emerald-600 font-medium">完成</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={gameDate}
                mode="date"
                display="spinner"
                onChange={onDateChange}
                minimumDate={new Date()}
                style={{ height: 200 }}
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

        {/* Time Picker Modal */}
        <Modal
          visible={showTimePicker}
          animationType="slide"
          transparent
          onRequestClose={() => setShowTimePicker(false)}
        >
          <TouchableWithoutFeedback onPress={() => setShowTimePicker(false)}>
            <View className="flex-1 bg-black/50 justify-end">
              <View className="bg-white rounded-t-3xl">
                <View className="flex-row justify-between items-center p-4 border-b border-gray-100">
                  <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                    <Text className="text-gray-500">取消</Text>
                  </TouchableOpacity>
                  <Text className="font-medium text-gray-900">选择时间</Text>
                  <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                    <Text className="text-emerald-600 font-medium">完成</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView className="max-h-64 p-4">
                  <View className="flex-row flex-wrap justify-between">
                    {TIME_OPTIONS.map((time) => (
                      <TouchableOpacity
                        key={time}
                        className={`w-[30%] m-[1.5%] rounded-xl py-3 items-center ${
                          selectedTime === time 
                            ? 'bg-emerald-600' 
                            : 'bg-gray-100'
                        }`}
                        onPress={() => {
                          setSelectedTime(time);
                          setShowTimePicker(false);
                        }}
                      >
                        <Text 
                          className={`font-medium ${
                            selectedTime === time 
                              ? 'text-white' 
                              : 'text-gray-700'
                          }`}
                        >
                          {time}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      </ScrollView>
    </Screen>
  );
}
