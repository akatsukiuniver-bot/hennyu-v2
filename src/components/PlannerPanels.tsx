import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import { getProgramsForUniversity } from '../data/kosenTransferCatalog';
﻿import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EXAM_DATES_STORAGE_KEY = 'HENNYU_CUSTOM_EXAM_DATES_V1';

/**
 * 志望校カード内に表示する学部選択ピッカー（大学単位のTOEIC集計には影響しない）
 */
const calcDaysLeft = (targetDateStr: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDateStr.trim());
  if (!m) return null;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const TARGET_FACULTIES_KEY = 'HENNYU_TARGET_FACULTIES_V1';

export const FacultySelectorBadge: React.FC<{
  universityName: string;
  refreshKey?: number;
  onProgramChanged?: () => void;
}> = ({ universityName, refreshKey = 0, onProgramChanged }) => {
  const [selectedProgram, setSelectedProgram] = useState<string>('');
  const [modalVisible, setModalVisible] = useState(false);
  const [customText, setCustomText] = useState('');

  const programs = useMemo(() => getProgramsForUniversity(universityName), [universityName]);

  useEffect(() => {
    AsyncStorage.getItem(TARGET_FACULTIES_KEY).then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        setSelectedProgram(parsed[universityName] || '');
      } catch {}
    });
  }, [universityName, refreshKey]);

  const handleSelectProgram = async (programName: string) => {
    setSelectedProgram(programName);
    setModalVisible(false);
    try {
      const raw = await AsyncStorage.getItem(TARGET_FACULTIES_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      if (programName) {
        parsed[universityName] = programName;
      } else {
        delete parsed[universityName];
      }
      await AsyncStorage.setItem(TARGET_FACULTIES_KEY, JSON.stringify(parsed));
      if (onProgramChanged) onProgramChanged();
    } catch {}
  };

  return (
    <View style={{ flexShrink: 1, marginLeft: 8, marginRight: 6 }}>
      <TouchableOpacity
        style={styles.facultyChip}
        onPress={() => {
          setCustomText(selectedProgram);
          setModalVisible(true);
        }}
        activeOpacity={0.7}
      >
        <Text numberOfLines={1} style={styles.facultyChipText}>
          {selectedProgram ? `${selectedProgram} ▾` : '学部・コース選択 ▾'}
        </Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{universityName}</Text>
            <Text style={styles.modalSubtitle}>学部・学科・コースを選択してください（全{programs.length}件）</Text>

            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
              <TextInput
                value={customText}
                onChangeText={setCustomText}
                placeholder="自由入力（例：工学部 応用理工学科）"
                placeholderTextColor="#94A3B8"
                style={[styles.dateInput, { flex: 1, fontSize: 13, paddingVertical: 8 }]}
              />
              <TouchableOpacity
                style={[styles.saveBtn, { paddingHorizontal: 12, justifyContent: 'center' }]}
                onPress={() => handleSelectProgram(customText.trim())}
              >
                <Text style={styles.saveBtnText}>決定</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {selectedProgram ? (
                <TouchableOpacity
                  style={[styles.facultyOption, { backgroundColor: '#FEF2F2' }]}
                  onPress={() => handleSelectProgram('')}
                >
                  <Text style={[styles.facultyOptionText, { color: '#DC2626', fontWeight: '700' }]}>
                    選択を解除する
                  </Text>
                </TouchableOpacity>
              ) : null}

              {programs.map((prog) => {
                const isSelected = selectedProgram === prog;
                return (
                  <TouchableOpacity
                    key={prog}
                    style={[styles.facultyOption, isSelected && styles.facultyOptionSelected]}
                    onPress={() => handleSelectProgram(prog)}
                  >
                    <Text style={[styles.facultyOptionText, isSelected && styles.facultyOptionTextSelected]}>
                      {prog}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.modalCloseText}>閉じる</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export const MyPageDiagnosisAndCountdown: React.FC<{
  targetUniversities: string[];
}> = ({ targetUniversities }) => {
  const [examDates, setExamDates] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(EXAM_DATES_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setExamDates(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const updateDate = (univ: string, value: string) => {
    setExamDates((prev) => {
      const next = { ...prev, [univ]: value };
      AsyncStorage.setItem(EXAM_DATES_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const validUnivs = useMemo(
    () => targetUniversities.map((u) => u.trim()).filter(Boolean),
    [targetUniversities]
  );

  const configuredUnivs = useMemo(
    () => validUnivs.filter((u) => calcDaysLeft(examDates[u] || '') !== null),
    [validUnivs, examDates]
  );

  if (validUnivs.length === 0) return null;

  return (
    <View style={styles.sectionCard}>
      <TouchableOpacity
        style={styles.headerRow}
        activeOpacity={0.7}
        onPress={() => setIsEditing((prev) => !prev)}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.sectionTitle}>試験日カウントダウン</Text>
        </View>
        <View style={styles.toggleBtn}>
          <Text style={styles.toggleBtnText}>
            {isEditing ? '完了 ▲' : '日付を設定 ▾'}
          </Text>
        </View>
      </TouchableOpacity>

      {!isEditing && configuredUnivs.length > 0 && (
        <View style={{ marginTop: 12 }}>
          {configuredUnivs.map((univ) => {
            const rankIdx = validUnivs.indexOf(univ);
            const days = calcDaysLeft(examDates[univ] || '')!;
            return (
              <View key={univ} style={styles.summaryRow}>
                <View style={styles.priorityBadge}>
                  <Text style={styles.priorityText}>第{rankIdx + 1}志望</Text>
                </View>
                <Text style={styles.univName} numberOfLines={1}>
                  {univ}
                </Text>
                <View style={styles.daysBadge}>
                  <Text style={styles.daysText}>
                    {days > 0 ? `あと ${days} 日` : days === 0 ? '試験当日' : '終了'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {isEditing && (
        <View style={{ marginTop: 12 }}>
          {validUnivs.map((univ, idx) => {
            const inputVal = examDates[univ] || '';
            const days = calcDaysLeft(inputVal);

            return (
              <View key={idx} style={styles.itemBox}>
                <View style={styles.itemTopRow}>
                  <View style={styles.priorityBadge}>
                    <Text style={styles.priorityText}>第{idx + 1}志望</Text>
                  </View>
                  <Text style={styles.univName} numberOfLines={1}>
                    {univ}
                  </Text>
                  {days !== null && (
                    <View style={styles.daysBadge}>
                      <Text style={styles.daysText}>
                        {days > 0 ? `あと ${days} 日` : days === 0 ? '試験当日' : '終了'}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.dateInput}
                    placeholder="YYYY-MM-DD (例: 2027-07-04)"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                    value={inputVal}
                    onChangeText={(v) => updateDate(univ, v)}
                  />
                  {inputVal.length > 0 && (
                    <TouchableOpacity
                      style={styles.clearBtn}
                      onPress={() => updateDate(univ, '')}
                    >
                      <Text style={styles.clearBtnText}>解除</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  facultyOptionSelected: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#1E6F63' },
  facultyOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  facultyOptionTextSelected: {
    color: '#1E6F63',
    fontWeight: '800',
  },
  modalCloseBtn: {
    marginTop: 10,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },

  facultyChip: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  facultyChipSelected: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  facultyChipText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  facultyChipTextSelected: {
    color: '#1D4ED8',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  optionRow: {
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
    backgroundColor: '#FFFFFF',
  },
  optionRowActive: {
    backgroundColor: '#EFF6FF',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  optionTextActive: {
    color: '#1D4ED8',
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  customInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#1E293B',
  },
  customSaveBtn: {
    backgroundColor: '#1E6B5C',
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: 'center',
  },
  customSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  clearLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#DC2626',
  },
  closeLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  optionalTag: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 8,
  },
  toggleBtn: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E6B5C',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  itemBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  priorityBadge: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 8,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E6B5C',
  },
  univName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginRight: 8,
  },
  daysBadge: {
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  daysText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E6B5C',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    color: '#1E293B',
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  modalSubtitle: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 10 },
  saveBtn: { backgroundColor: '#1E6F63', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  facultyOption: { paddingVertical: 11, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#FFFFFF', marginBottom: 6 },
}));

