import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export interface TargetSchoolItem {
  id?: string;
  university: string;
  faculty?: string;
  department?: string;
}

export interface ExamScheduleEntry {
  examDate: string;      // YYYY-MM-DD
  deadlineDate?: string; // YYYY-MM-DD
}

export type ExamScheduleMap = Record<string, ExamScheduleEntry>;

export const EXAM_SCHEDULE_STORAGE_KEY = 'hennyu_exam_schedules_v1';

export function getExamScheduleKey(target: TargetSchoolItem, index: number): string {
  return `${target.university}_${target.faculty || ''}_${target.department || ''}_${index}`;
}

export function getExamScheduleEntry(
  schedules: ExamScheduleMap,
  target: TargetSchoolItem,
  index: number,
): ExamScheduleEntry | undefined {
  const exactKey = getExamScheduleKey(target, index);
  const legacyPrefix = `${target.university}_${target.faculty || ''}_${target.department || ''}_`;
  return schedules[exactKey]
    ?? schedules[target.university]
    ?? Object.entries(schedules).find(([key]) => key.startsWith(legacyPrefix))?.[1];
}

export function parseExamDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const m = dateStr.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(y, mo, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return null;
  return dt;
}

export function formatExamDate(dateStr?: string): string {
  const dt = parseExamDate(dateStr);
  if (!dt) return '未設定';
  const w = ['日', '月', '火', '水', '木', '金', '土'][dt.getDay()];
  return `${dt.getMonth() + 1}/${dt.getDate()}(${w})`;
}

export function getDaysUntil(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export const ExamSchedulePlanner: React.FC<{
  targets: TargetSchoolItem[];
  schedules: ExamScheduleMap;
  onSchedulesChange: (schedules: ExamScheduleMap) => void;
}> = ({ targets, schedules, onSchedulesChange }) => {
  const [today, setToday] = useState(() => new Date());
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState<string>('');
  const [examInput, setExamInput] = useState<string>('');
  const [deadlineInput, setDeadlineInput] = useState<string>('');

  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const persist = (next: ExamScheduleMap) => onSchedulesChange(next);

  const rows = useMemo(() => {
    const safeTargets = Array.isArray(targets) ? targets : [];
    const list = safeTargets.map((t, idx) => {
      const uniName = t.university || '志望校';
      const key = getExamScheduleKey(t, idx);
      const entry = getExamScheduleEntry(schedules, t, idx);
      const examDt = parseExamDate(entry?.examDate);
      const deadlineDt = parseExamDate(entry?.deadlineDate);
      return {
        key,
        rank: idx + 1,
        university: uniName,
        sub: [t.faculty, t.department].filter(Boolean).join(' '),
        examDate: entry?.examDate || '',
        deadlineDate: entry?.deadlineDate || '',
        examDt,
        deadlineDt,
        daysLeft: examDt ? getDaysUntil(today, examDt) : null,
        conflict: null as 'same' | 'tight' | null,
        conflictWith: '' as string,
      };
    });

    // 重複・連戦（1〜2日差）チェック
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (!a.examDt || !b.examDt) continue;
        const gap = Math.abs(getDaysUntil(a.examDt, b.examDt));
        if (gap === 0) {
          a.conflict = 'same';
          a.conflictWith = b.university;
          b.conflict = 'same';
          b.conflictWith = a.university;
        } else if (gap <= 2) {
          if (a.conflict !== 'same') {
            a.conflict = 'tight';
            a.conflictWith = b.university;
          }
          if (b.conflict !== 'same') {
            b.conflict = 'tight';
            b.conflictWith = a.university;
          }
        }
      }
    }

    return list;
  }, [targets, schedules, today]);

  const conflictSummary = useMemo(() => {
    const hasSame = rows.some((r) => r.conflict === 'same');
    const hasTight = rows.some((r) => r.conflict === 'tight');
    if (hasSame) return { type: 'same' as const, text: '試験日が同日で重複している志望校があります' };
    if (hasTight) return { type: 'tight' as const, text: '試験日が連続（中1〜2日）する日程があります' };
    return null;
  }, [rows]);

  const openEditor = (row: (typeof rows)[number]) => {
    setEditingKey(row.key);
    setEditingLabel(row.university);
    setExamInput(row.examDate || '2026-08-20');
    setDeadlineInput(row.deadlineDate || '');
  };

  const handleSave = () => {
    if (!editingKey) return;
    const trimmedExam = examInput.trim();
    const trimmedDead = deadlineInput.trim();
    if (trimmedExam && !parseExamDate(trimmedExam)) {
      Alert.alert('日付形式エラー', '試験日は 2026-08-20 の形式で入力してください');
      return;
    }
    if (trimmedDead && !parseExamDate(trimmedDead)) {
      Alert.alert('日付形式エラー', '出願締切は 2026-07-15 の形式で入力してください');
      return;
    }
    const next: ExamScheduleMap = { ...schedules };
    if (!trimmedExam && !trimmedDead) {
      delete next[editingKey];
    } else {
      next[editingKey] = {
        examDate: trimmedExam,
        deadlineDate: trimmedDead || undefined,
      };
    }
    persist(next);
    setEditingKey(null);
  };

  const handleClear = () => {
    if (!editingKey) return;
    const next = { ...schedules };
    delete next[editingKey];
    persist(next);
    setEditingKey(null);
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>試験日</Text>
        <Text style={styles.hintText}>日付をタップして設定</Text>
      </View>

      {conflictSummary && (
        <View
          style={[
            styles.alertBanner,
            conflictSummary.type === 'same' ? styles.alertDanger : styles.alertWarn,
          ]}
        >
          <Text
            style={[
              styles.alertText,
              conflictSummary.type === 'same' ? styles.alertDangerText : styles.alertWarnText,
            ]}
          >
            {conflictSummary.type === 'same' ? '⚠ 日程重複: ' : '⚡ 連戦注意: '}
            {conflictSummary.text}
          </Text>
        </View>
      )}

      {rows.length === 0 ? (
        <Text style={styles.emptyText}>上の「志望校」から大学を追加すると日程を管理できます</Text>
      ) : (
        <View style={styles.timelineList}>
          {rows.map((row) => (
            <Pressable
              key={row.key}
              style={({ pressed }) => [
                styles.timelineRow,
                row.conflict === 'same' && styles.rowDanger,
                row.conflict === 'tight' && styles.rowWarn,
                pressed && { opacity: 0.75 },
              ]}
              onPress={() => openEditor(row)}
            >
              <View style={styles.leftCol}>
                <View style={styles.uniLine}>
                  <Text style={styles.rankBadge}>第{row.rank}</Text>
                  <Text style={styles.uniName} numberOfLines={1}>
                    {row.university}
                  </Text>
                  {row.conflict === 'same' && (
                    <View style={styles.badgeSame}>
                      <Text style={styles.badgeSameText}>重複</Text>
                    </View>
                  )}
                  {row.conflict === 'tight' && (
                    <View style={styles.badgeTight}>
                      <Text style={styles.badgeTightText}>連戦</Text>
                    </View>
                  )}
                </View>
                {row.deadlineDate ? (
                  <Text style={styles.subMeta}>
                    出願締切 {formatExamDate(row.deadlineDate)}
                    {row.sub ? ` ・ ${row.sub}` : ''}
                  </Text>
                ) : row.sub ? (
                  <Text style={styles.subMeta} numberOfLines={1}>
                    {row.sub}
                  </Text>
                ) : null}
              </View>

              <View style={styles.rightCol}>
                {row.examDt ? (
                  <>
                    <Text style={styles.dateValue}>{formatExamDate(row.examDate)}</Text>
                    <Text style={styles.daysBadge}>
                      {row.daysLeft !== null && row.daysLeft >= 0
                        ? `あと${row.daysLeft}日`
                        : '終了'}
                    </Text>
                  </>
                ) : (
                  <View style={styles.setBtn}>
                    <Text style={styles.setBtnText}>日程設定 ▾</Text>
                  </View>
                )}
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <Modal visible={!!editingKey} transparent animationType="fade" onRequestClose={() => setEditingKey(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editingLabel} の日程設定</Text>

            <Text style={styles.inputLabel}>試験日（YYYY-MM-DD）</Text>
            <TextInput
              style={styles.input}
              value={examInput}
              onChangeText={setExamInput}
              placeholder="例: 2026-08-20"
              placeholderTextColor="#94A3B8"
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
            />

            <Text style={styles.inputLabel}>出願締切日（任意・YYYY-MM-DD）</Text>
            <TextInput
              style={styles.input}
              value={deadlineInput}
              onChangeText={setDeadlineInput}
              placeholder="例: 2026-07-15"
              placeholderTextColor="#94A3B8"
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
            />

            <View style={styles.modalActions}>
              <Pressable style={styles.clearBtn} onPress={handleClear}>
                <Text style={styles.clearBtnText}>クリア</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable style={styles.cancelBtn} onPress={() => setEditingKey(null)}>
                  <Text style={styles.cancelBtnText}>閉じる</Text>
                </Pressable>
                <Pressable style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveBtnText}>保存</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  hintText: {
    fontSize: 12,
    color: '#475569',
  },
  alertBanner: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    marginBottom: 10,
  },
  alertDanger: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  alertWarn: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  alertText: {
    fontSize: 12,
    fontWeight: '600',
  },
  alertDangerText: {
    color: '#B91C1C',
  },
  alertWarnText: {
    color: '#B45309',
  },
  emptyText: {
    fontSize: 12,
    color: '#475569',
    paddingVertical: 6,
  },
  timelineList: {
    gap: 8,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  rowDanger: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  rowWarn: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  leftCol: {
    flex: 1,
    paddingRight: 8,
  },
  uniLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rankBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  uniName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  badgeSame: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 5,
  },
  badgeSameText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  badgeTight: {
    backgroundColor: '#D97706',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 5,
  },
  badgeTightText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  subMeta: {
    fontSize: 11,
    color: '#475569',
    marginTop: 3,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  dateValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  daysBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0F766E',
    marginTop: 2,
  },
  setBtn: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  setBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F766E',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  clearBtnText: {
    fontSize: 13,
    color: '#DC2626',
    fontWeight: '600',
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#0F766E',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
}));

export default ExamSchedulePlanner;
