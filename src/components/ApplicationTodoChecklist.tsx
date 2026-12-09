import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const STORAGE_KEY = '@application_prep_todos_v1';

type TodoTask = {
  id: string;
  title: string;
  completed: boolean;
  targetRank: number | null;
  targetUniversity: string | null;
  dueDate: string;
};

type TodoTagOption = {
  key: string;
  rank: number | null;
  university: string | null;
  label: string;
};

const presetTitles = [
  '募集要項・出願期間の最終確認',
  'TOEIC 公式認定証の取り寄せ',
  '調査書・推薦書の発行依頼',
  '志望理由書の作成・添削',
  '受験票・証明写真・当日の持ち物準備',
];

const preferenceColors = [
  { lightBackground: '#DCFCE7', lightText: '#047857', darkBackground: '#183331', darkText: '#5EEAD4' },
  { lightBackground: '#DBEAFE', lightText: '#1D4ED8', darkBackground: '#172B3B', darkText: '#93C5FD' },
  { lightBackground: '#EDE9FE', lightText: '#6D28D9', darkBackground: '#2C2540', darkText: '#C4B5FD' },
  { lightBackground: '#FEF3C7', lightText: '#B45309', darkBackground: '#332719', darkText: '#FCD34D' },
  { lightBackground: '#FFE4E6', lightText: '#BE123C', darkBackground: '#361E2A', darkText: '#FDA4AF' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseTasks(value: unknown): TodoTask[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): TodoTask[] => {
    if (
      !isRecord(item)
      || typeof item.id !== 'string'
      || typeof item.title !== 'string'
      || typeof item.completed !== 'boolean'
    ) {
      return [];
    }
    return [{
      id: item.id,
      title: item.title,
      completed: item.completed,
      targetRank: typeof item.targetRank === 'number' ? item.targetRank : null,
      targetUniversity: typeof item.targetUniversity === 'string' ? item.targetUniversity : null,
      dueDate: typeof item.dueDate === 'string' ? item.dueDate : '',
    }];
  });
}

function createTaskId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getTagColors(rank: number | null, isDarkTheme: boolean) {
  if (rank === null || rank < 1 || rank > preferenceColors.length) {
    return isDarkTheme
      ? { backgroundColor: '#334155', color: '#CBD5E1' }
      : { backgroundColor: '#E2E8F0', color: '#475569' };
  }
  const colors = preferenceColors[rank - 1];
  return isDarkTheme
    ? { backgroundColor: colors.darkBackground, color: colors.darkText }
    : { backgroundColor: colors.lightBackground, color: colors.lightText };
}

export default function ApplicationTodoChecklist({
  isDarkTheme,
  targetUniversities,
  scopedRank = null,
  scopedUniversity = null,
  embedded = false,
  accentColor,
}: {
  isDarkTheme: boolean;
  targetUniversities: string[];
  scopedRank?: number | null;
  scopedUniversity?: string | null;
  embedded?: boolean;
  accentColor?: string;
}) {
  const [tasks, setTasks] = useState<TodoTask[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isExpanded, setIsExpanded] = useState(!embedded);
  const [editingTask, setEditingTask] = useState<TodoTask | null>(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDueDate, setDraftDueDate] = useState('');
  const [draftTagKey, setDraftTagKey] = useState('common');
  const isDark = isDarkTheme;
  const isScoped = scopedRank !== null && scopedUniversity !== null;

  const palette = isDark
    ? {
      card: '#17212B',
      surface: '#1E293B',
      border: '#334155',
      text: '#F8FAFC',
      muted: '#CBD5E1',
      subtle: '#94A3B8',
      accent: accentColor ?? '#5EEAD4',
      button: '#0F766E',
    }
    : {
      card: '#FFFFFF',
      surface: '#F8FAFC',
      border: '#E2E8F0',
      text: '#0F172A',
      muted: '#475569',
      subtle: '#64748B',
      accent: accentColor ?? '#0F766E',
      button: '#0F766E',
    };

  const tagOptions = useMemo<TodoTagOption[]>(() => [
    { key: 'common', rank: null, university: null, label: '共通' },
    ...targetUniversities.flatMap((university, index) => {
      const normalizedUniversity = university.trim();
      return normalizedUniversity
        ? [{
          key: `school:${index + 1}`,
          rank: index + 1,
          university: normalizedUniversity,
          label: `第${index + 1}希望 ${normalizedUniversity}`,
        }]
        : [];
    }),
  ], [targetUniversities]);

  const reloadFromStorage = async () => {
    try {
      const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
      setTasks(storedValue ? parseTasks(JSON.parse(storedValue)) : []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadTasks = async () => {
      try {
        const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
        const savedTasks = storedValue ? parseTasks(JSON.parse(storedValue)) : [];
        if (isMounted) setTasks(savedTasks);
      } finally {
        if (isMounted) setIsLoaded(true);
      }
    };
    void loadTasks();
    return () => { isMounted = false; };
  }, []);

  const persistTasks = async (nextTasks: TodoTask[]) => {
    setTasks(nextTasks);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextTasks)).catch(() => {});
  };

  const visibleTasks = useMemo(() => {
    if (!isScoped) return tasks;
    return tasks.filter(
      (t) => t.targetRank === scopedRank || (t.targetUniversity && t.targetUniversity === scopedUniversity),
    );
  }, [tasks, isScoped, scopedRank, scopedUniversity]);

  const completedCount = visibleTasks.filter((task) => task.completed).length;
  const modalVisible = isCreatingTask || editingTask !== null;

  const closeEditor = () => {
    setIsCreatingTask(false);
    setEditingTask(null);
  };

  const openNewTask = async () => {
    await reloadFromStorage();
    setDraftTitle('');
    setDraftDueDate('');
    setDraftTagKey(isScoped ? `school:${scopedRank}` : 'common');
    setEditingTask(null);
    setIsCreatingTask(true);
  };

  const openEditTask = async (task: TodoTask) => {
    await reloadFromStorage();
    setDraftTitle(task.title);
    setDraftDueDate(task.dueDate);
    setDraftTagKey(task.targetRank === null ? 'common' : `school:${task.targetRank}`);
    setIsCreatingTask(false);
    setEditingTask(task);
  };

  const addPresetTasks = async () => {
    const storedValue = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    const latestTasks = storedValue ? parseTasks(JSON.parse(storedValue)) : tasks;
    const existingTitles = new Set(
      latestTasks
        .filter((t) => (isScoped ? t.targetRank === scopedRank : t.targetRank === null))
        .map((t) => t.title),
    );
    const additions: TodoTask[] = presetTitles
      .filter((title) => !existingTitles.has(title))
      .map((title) => ({
        id: createTaskId(),
        title,
        completed: false,
        targetRank: isScoped ? scopedRank : null,
        targetUniversity: isScoped ? scopedUniversity : null,
        dueDate: '',
      }));
    if (additions.length === 0) {
      Alert.alert('追加済みです', '定型タスク5件はすでに登録されています。');
      return;
    }
    await persistTasks([...latestTasks, ...additions]);
  };

  const saveTask = async () => {
    const title = draftTitle.trim();
    if (!title) {
      Alert.alert('タスク名を入力してください', 'タスク名が空のままでは保存できません。');
      return;
    }
    const storedValue = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    const latestTasks = storedValue ? parseTasks(JSON.parse(storedValue)) : tasks;

    const selectedTag = isScoped
      ? { rank: scopedRank, university: scopedUniversity }
      : (tagOptions.find((option) => option.key === draftTagKey) ?? tagOptions[0]);

    const updatedTask: TodoTask = {
      id: editingTask?.id ?? createTaskId(),
      title,
      completed: editingTask?.completed ?? false,
      targetRank: selectedTag.rank,
      targetUniversity: selectedTag.university,
      dueDate: draftDueDate.trim(),
    };
    const nextTasks = editingTask
      ? latestTasks.map((task) => task.id === editingTask.id ? updatedTask : task)
      : [...latestTasks, updatedTask];
    await persistTasks(nextTasks);
    closeEditor();
  };

  const toggleTask = async (taskId: string) => {
    const storedValue = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    const latestTasks = storedValue ? parseTasks(JSON.parse(storedValue)) : tasks;
    const nextTasks = latestTasks.map((task) => (
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
    await persistTasks(nextTasks);
  };

  const deleteTask = async (taskId: string) => {
    const storedValue = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
    const latestTasks = storedValue ? parseTasks(JSON.parse(storedValue)) : tasks;
    const nextTasks = latestTasks.filter((task) => task.id !== taskId);
    await persistTasks(nextTasks);
  };

  return (
    <View
      style={[
        embedded ? styles.embeddedContainer : styles.card,
        embedded
          ? { borderTopColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.1)' }
          : { backgroundColor: palette.card, borderColor: palette.border },
      ]}
    >
      <TouchableOpacity
        accessibilityRole="button"
        activeOpacity={0.75}
        onPress={() => setIsExpanded((prev) => !prev)}
        style={styles.toggleHeader}
      >
        <View style={styles.headerTitleGroup}>
          <Text style={[styles.title, { color: palette.text }]}>
            {'出願・対策 ToDo'}
          </Text>
          <Text
            style={[
              styles.progressBadge,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)',
                color: palette.accent,
              },
            ]}
          >
            {isLoaded ? `${completedCount}/${visibleTasks.length}` : '...'}
          </Text>
        </View>
        <View style={styles.toggleRightGroup}>
          {isExpanded && (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={!isLoaded}
              hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
              onPress={(e) => {
                e.stopPropagation();
                void openNewTask();
              }}
              style={[styles.addButton, { backgroundColor: palette.button }]}
            >
              <Text style={styles.addButtonText}>{'+ 追加'}</Text>
            </TouchableOpacity>
          )}
          <View
            style={[
              styles.chevronPill,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)' },
            ]}
          >
            <Text style={[styles.chevronText, { color: palette.accent }]}>
              {isExpanded ? '▲ 閉じる' : '▼ 開く'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {isExpanded && (
        visibleTasks.length === 0 ? (
          <TouchableOpacity
            accessibilityRole="button"
            disabled={!isLoaded}
            onPress={() => void addPresetTasks()}
            style={[
              styles.presetBanner,
              {
                borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)',
                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.65)',
              },
            ]}
          >
            <Text style={[styles.presetBannerText, { color: palette.accent }]}>
              {'+ 定型タスク5件をまとめて追加'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.taskList}>
            {visibleTasks.map((task) => {
              const tagColors = getTagColors(task.targetRank, isDark);
              return (
                <View
                  key={task.id}
                  style={[
                    styles.taskRow,
                    { borderTopColor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.07)' },
                  ]}
                >
                  <TouchableOpacity
                    accessibilityLabel={`${task.title}を切り替え`}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: task.completed }}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    onPress={() => void toggleTask(task.id)}
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: task.completed ? palette.button : (isDark ? '#0F172A' : '#FFFFFF'),
                        borderColor: task.completed ? palette.button : palette.subtle,
                      },
                    ]}
                  >
                    {task.completed && <Text style={styles.checkboxCheck}>{'✓'}</Text>}
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityLabel={`${task.title}を編集`}
                    accessibilityRole="button"
                    onPress={() => void openEditTask(task)}
                    style={styles.taskMain}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.taskTitle,
                        {
                          color: task.completed ? palette.subtle : palette.text,
                          textDecorationLine: task.completed ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {task.title}
                    </Text>
                    {!isScoped && task.targetRank !== null && task.targetUniversity && (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.tagBadge,
                          { backgroundColor: tagColors.backgroundColor, color: tagColors.color },
                        ]}
                      >
                        {`第${task.targetRank}希望`}
                      </Text>
                    )}
                    {task.dueDate.length > 0 && (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.dueBadge,
                          {
                            backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.06)',
                            color: palette.muted,
                          },
                        ]}
                      >
                        {task.dueDate}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityLabel={`${task.title}を削除`}
                    accessibilityRole="button"
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                    onPress={() => void deleteTask(task.id)}
                    style={styles.deleteButton}
                  >
                    <Text style={[styles.deleteText, { color: palette.subtle }]}>{'×'}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )
      )}

      <Modal
        animationType="fade"
        onRequestClose={closeEditor}
        transparent
        visible={modalVisible}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalRoot}
        >
          <TouchableOpacity
            accessibilityLabel="編集を閉じる"
            activeOpacity={1}
            onPress={closeEditor}
            style={styles.modalBackdrop}
          />
          <View style={[styles.modalCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.modalTitle, { color: palette.text }]}>
              {editingTask
                ? 'タスクを編集'
                : (isScoped ? `${scopedUniversity}のタスク追加` : 'タスクを追加')}
            </Text>
            <Text style={[styles.fieldLabel, { color: palette.muted }]}>{'タスク名'}</Text>
            <TextInput
              accessibilityLabel="タスク名"
              maxLength={100}
              onChangeText={setDraftTitle}
              placeholder="例：募集要項を確認する"
              placeholderTextColor={palette.subtle}
              style={[
                styles.input,
                { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
              ]}
              value={draftTitle}
            />
            {!isScoped && (
              <>
                <Text style={[styles.fieldLabel, { color: palette.muted }]}>{'志望校タグ'}</Text>
                <ScrollView
                  contentContainerStyle={styles.tagOptions}
                  horizontal
                  keyboardShouldPersistTaps="handled"
                  showsHorizontalScrollIndicator={false}
                >
                  {tagOptions.map((option) => {
                    const selected = draftTagKey === option.key;
                    const colors = getTagColors(option.rank, isDark);
                    return (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={option.key}
                        onPress={() => setDraftTagKey(option.key)}
                        style={[
                          styles.tagOption,
                          {
                            backgroundColor: selected ? colors.backgroundColor : palette.surface,
                            borderColor: selected ? colors.color : palette.border,
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.tagOptionText,
                            { color: selected ? colors.color : palette.muted },
                          ]}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}
            <Text style={[styles.fieldLabel, { color: palette.muted }]}>{'締切（任意）'}</Text>
            <TextInput
              accessibilityLabel="タスクの締切"
              maxLength={40}
              onChangeText={setDraftDueDate}
              placeholder="例：4/30まで"
              placeholderTextColor={palette.subtle}
              style={[
                styles.input,
                { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
              ]}
              value={draftDueDate}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={closeEditor}
                style={[styles.cancelButton, { borderColor: palette.border }]}
              >
                <Text style={[styles.cancelText, { color: palette.muted }]}>{'キャンセル'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => void saveTask()}
                style={[styles.saveButton, { backgroundColor: palette.button }]}
              >
                <Text style={styles.saveText}>{'保存'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
    borderWidth: 1,
    borderRadius: 14,
  },
  embeddedContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    minHeight: 28,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  title: {
    fontSize: 12,
    fontWeight: '800',
  },
  progressBadge: {
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 10,
    fontWeight: '800',
  },
  toggleRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chevronPill: {
    height: 24,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  chevronText: {
    fontSize: 10,
    fontWeight: '800',
  },
  addButton: {
    height: 24,
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderRadius: 7,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  presetBanner: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  presetBannerText: {
    fontSize: 11,
    fontWeight: '800',
  },
  taskList: {
    marginTop: 6,
  },
  taskRow: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  checkbox: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: 5,
  },
  checkboxCheck: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  taskMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  taskTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  tagBadge: {
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 9,
    fontWeight: '800',
  },
  dueBadge: {
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 10,
    fontWeight: '700',
  },
  deleteButton: {
    width: 22,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    fontSize: 18,
    lineHeight: 20,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  modalCard: {
    gap: 7,
    padding: 16,
    borderWidth: 1,
    borderRadius: 16,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
  modalTitle: {
    marginBottom: 2,
    fontSize: 16,
    fontWeight: '800',
  },
  fieldLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '700',
  },
  input: {
    minHeight: 40,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderRadius: 10,
    fontSize: 13,
  },
  tagOptions: {
    alignItems: 'center',
    gap: 7,
    paddingVertical: 2,
  },
  tagOption: {
    maxWidth: 200,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderRadius: 999,
  },
  tagOptionText: {
    fontSize: 11,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
  },
  cancelButton: {
    minWidth: 88,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 10,
  },
  cancelText: {
    fontSize: 12,
    fontWeight: '700',
  },
  saveButton: {
    minWidth: 84,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
