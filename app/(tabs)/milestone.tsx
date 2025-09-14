import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

interface MilestoneItem {
  id: string;
  name: string;
  target: number;
  currentCount: number;
  lastClickDate: string;
  completed: boolean;
  rewards: string[];
}

export default function MilestoneApp() {
  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newMilestoneName, setNewMilestoneName] = useState('');
  const [newMilestoneTarget, setNewMilestoneTarget] = useState('');
  const [newMilestoneReward, setNewMilestoneReward] = useState('');

  useEffect(() => {
    loadMilestones();
  }, []);

  const loadMilestones = async () => {
    try {
      const stored = await AsyncStorage.getItem('milestones');
      if (stored) {
        setMilestones(JSON.parse(stored));
      }
    } catch (error) {
      console.error('加载 milestones 失败:', error);
    }
  };

  const saveMilestones = async (newMilestones: MilestoneItem[]) => {
    try {
      await AsyncStorage.setItem('milestones', JSON.stringify(newMilestones));
      setMilestones(newMilestones);
    } catch (error) {
      console.error('保存 milestones 失败:', error);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  const addMilestone = () => {
    if (!newMilestoneName.trim() || !newMilestoneTarget.trim()) {
      Alert.alert('错误', '请填写完整信息');
      return;
    }

    const target = parseInt(newMilestoneTarget);
    if (isNaN(target) || target <= 0) {
      Alert.alert('错误', '目标天数必须是正整数');
      return;
    }

    const newMilestone: MilestoneItem = {
      id: Date.now().toString(),
      name: newMilestoneName.trim(),
      target,
      currentCount: 0,
      lastClickDate: '',
      completed: false,
      rewards: newMilestoneReward.trim() ? [newMilestoneReward.trim()] : [],
    };

    const updatedMilestones = [...milestones, newMilestone];
    saveMilestones(updatedMilestones);
    
    setNewMilestoneName('');
    setNewMilestoneTarget('');
    setNewMilestoneReward('');
    setModalVisible(false);
  };

  const clickMilestone = async (milestoneId: string) => {
    const milestone = milestones.find(m => m.id === milestoneId);
    if (!milestone) return;

    if (milestone.lastClickDate === today) {
      Alert.alert('提示', '今天已经打卡过了！');
      return;
    }

    if (milestone.completed) {
      Alert.alert('提示', '此目标已完成！');
      return;
    }

    const newCount = milestone.currentCount + 1;
    const isCompleted = newCount >= milestone.target;

    const updatedMilestones = milestones.map(m => 
      m.id === milestoneId 
        ? { 
            ...m, 
            currentCount: newCount, 
            lastClickDate: today,
            completed: isCompleted 
          }
        : m
    );

    saveMilestones(updatedMilestones);

    if (isCompleted) {
      const rewardText = milestone.rewards.length > 0 
        ? `奖励：${milestone.rewards.join(', ')}` 
        : '恭喜完成！';
      Alert.alert('🎉 恭喜完成！', `${milestone.name} 已达成！\n${rewardText}`);
    }
  };

  const deleteMilestone = (milestoneId: string) => {
    Alert.alert(
      '确认删除',
      '确定要删除这个目标吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            const updatedMilestones = milestones.filter(m => m.id !== milestoneId);
            saveMilestones(updatedMilestones);
          },
        },
      ]
    );
  };

  const renderMilestoneItem = ({ item }: { item: MilestoneItem }) => {
    const progress = (item.currentCount / item.target) * 100;
    const canClick = item.lastClickDate !== today && !item.completed;

    return (
      <View style={styles.milestoneCard}>
        <View style={styles.milestoneHeader}>
          <Text style={styles.milestoneName}>{item.name}</Text>
          <TouchableOpacity onPress={() => deleteMilestone(item.id)}>
            <Text style={styles.deleteButton}>🗑️</Text>
          </TouchableOpacity>
        </View>
        
        <Text style={styles.milestoneProgress}>
          进度: {item.currentCount} / {item.target} 天 ({progress.toFixed(1)}%)
        </Text>
        
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${Math.min(progress, 100)}%` }]} />
        </View>
        
        {item.rewards.length > 0 && (
          <Text style={styles.rewards}>奖励: {item.rewards.join(', ')}</Text>
        )}
        
        <TouchableOpacity 
          style={[styles.clickButton, !canClick && styles.disabledButton]} 
          onPress={() => clickMilestone(item.id)}
          disabled={!canClick}
        >
          <Text style={styles.clickButtonText}>
            {item.completed ? '已完成 ✅' : canClick ? '打卡 📅' : '今日已打卡 ✓'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Milestone 管理</Text>
      
      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
        <Text style={styles.addButtonText}>+ 添加新目标</Text>
      </TouchableOpacity>

      <FlatList
        data={milestones}
        keyExtractor={(item) => item.id}
        renderItem={renderMilestoneItem}
        showsVerticalScrollIndicator={false}
        style={styles.list}
      />

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>添加新目标</Text>
            
            <TextInput
              style={styles.input}
              placeholder="目标名称 (如: 早起打卡)"
              value={newMilestoneName}
              onChangeText={setNewMilestoneName}
            />
            
            <TextInput
              style={styles.input}
              placeholder="目标天数"
              value={newMilestoneTarget}
              onChangeText={setNewMilestoneTarget}
              keyboardType="numeric"
            />
            
            <TextInput
              style={styles.input}
              placeholder="奖励 (可选)"
              value={newMilestoneReward}
              onChangeText={setNewMilestoneReward}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButtonText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmButton} onPress={addMilestone}>
                <Text style={styles.confirmButtonText}>确定</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  list: {
    flex: 1,
  },
  milestoneCard: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  milestoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  milestoneName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  deleteButton: {
    fontSize: 20,
    padding: 4,
  },
  milestoneProgress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  rewards: {
    fontSize: 14,
    color: '#FF9800',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  clickButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#9E9E9E',
  },
  clickButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    width: '90%',
    maxWidth: 400,
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 8,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: 'bold',
  },
  confirmButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});
