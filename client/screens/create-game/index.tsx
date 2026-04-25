import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Modal, TouchableWithoutFeedback } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createGame } from '@/utils/api';

// 生成日期选项（过去90天 + 未来30天）
const generateDateOptions = () => {
  const dates = [];
  const today = new Date();
  // 过去90天
  for (let i = 90; i >= 1; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    dates.push(date);
  }
  // 今天
  dates.push(new Date(today));
  // 未来30天
  for (let i = 1; i <= 30; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    dates.push(date);
  }
  return dates;
};

// 30分钟为单位的时间选项
const TIME_OPTIONS = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30',
  '22:00', '22:30', '23:00', '23:30'
];

const DATE_OPTIONS = generateDateOptions();

export default function CreateGameScreen() {
  const insets = useSafeAreaInsets();
  const router = useSafeRouter();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [totalSlots, setTotalSlots] = useState('22');
  
  // 默认选择今天
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('09:00');
  const [enableStats, setEnableStats] = useState(false); // 默认关闭个人进球助攻统计
  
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
    const gameDateTime = new Date(selectedDate);
    gameDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    setLoading(true);
    try {
      await createGame({
        title: title.trim(),
        game_date: gameDateTime.toISOString().replace('T', ' ').slice(0, 19),
        location: location.trim(),
        total_slots: parseInt(totalSlots) || 22,
        enable_stats: enableStats,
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
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const weekDay = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()];
    if (isToday) {
      return `今天 ${month}月${day}日 ${weekDay}`;
    }
    return `${month}月${day}日 ${weekDay}`;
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
                className="bg-gray-100 rounded-xl px-4 py-4 flex-row items-center justify-between"
                onPress={() => setShowDatePicker(true)}
              >
                <View className="flex-row items-center">
                  <FontAwesome6 name="calendar" size={20} color="#6B7280" />
                  <Text className="text-gray-900 ml-3 text-lg">{formatDate(selectedDate)}</Text>
                </View>
                <FontAwesome6 name="chevron-down" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Time */}
            <View className="mb-5">
              <Text className="text-gray-700 font-medium mb-2">比赛时间</Text>
              <TouchableOpacity
                className="bg-gray-100 rounded-xl px-4 py-4 flex-row items-center justify-between"
                onPress={() => setShowTimePicker(true)}
              >
                <View className="flex-row items-center">
                  <FontAwesome6 name="clock" size={20} color="#6B7280" />
                  <Text className="text-gray-900 ml-3 text-lg">{selectedTime}</Text>
                </View>
                <FontAwesome6 name="chevron-down" size={18} color="#9CA3AF" />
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

            {/* Enable Stats Toggle */}
            <View className="mb-6">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-gray-700 font-medium">个人进球助攻统计</Text>
                  <Text className="text-gray-400 text-xs mt-1">开启后需录入球员进球助攻数据</Text>
                </View>
                <TouchableOpacity
                  className={`w-14 h-8 rounded-full p-1 ${enableStats ? 'bg-emerald-500' : 'bg-gray-300'}`}
                  onPress={() => setEnableStats(!enableStats)}
                >
                  <View className={`w-6 h-6 rounded-full bg-white shadow-sm ${enableStats ? 'ml-6' : 'ml-0'}`} />
                </TouchableOpacity>
              </View>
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

        {/* Date Picker Modal */}
        <Modal
          visible={showDatePicker}
          animationType="slide"
          transparent
          onRequestClose={() => setShowDatePicker(false)}
        >
          <TouchableWithoutFeedback onPress={() => setShowDatePicker(false)}>
            <View className="flex-1 bg-black/50 justify-end">
              <View className="bg-white rounded-t-3xl" onStartShouldSetResponder={() => true}>
                <View className="flex-row justify-between items-center p-4 border-b border-gray-100">
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text className="text-gray-500">取消</Text>
                  </TouchableOpacity>
                  <Text className="font-medium text-gray-900">选择日期</Text>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text className="text-emerald-600 font-medium">完成</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView className="max-h-80 p-4">
                  <View className="flex-row flex-wrap justify-between">
                    {DATE_OPTIONS.map((date) => (
                      <TouchableOpacity
                        key={date.toISOString()}
                        className={`w-[30%] m-[1.5%] rounded-xl py-4 items-center ${
                          selectedDate.toDateString() === date.toDateString()
                            ? 'bg-emerald-600'
                            : 'bg-gray-100'
                        }`}
                        onPress={() => {
                          setSelectedDate(date);
                          setShowDatePicker(false);
                        }}
                      >
                        <Text 
                          className={`font-medium text-sm ${
                            selectedDate.toDateString() === date.toDateString()
                              ? 'text-white'
                              : 'text-gray-700'
                          }`}
                        >
                          {formatDate(date)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

        {/* Time Picker Modal */}
        <Modal
          visible={showTimePicker}
          animationType="slide"
          transparent
          onRequestClose={() => setShowTimePicker(false)}
        >
          <TouchableWithoutFeedback onPress={() => setShowTimePicker(false)}>
            <View className="flex-1 bg-black/50 justify-end">
              <View className="bg-white rounded-t-3xl" onStartShouldSetResponder={() => true}>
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
