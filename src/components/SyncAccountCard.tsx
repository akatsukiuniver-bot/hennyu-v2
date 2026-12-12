import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import {
  installAutoCloudSync,
  pullAllDataFromCloud,
  pushAllDataToCloud,
  subscribeSyncStatus,
} from '../lib/cloudSync';
import { supabase } from '../lib/supabase';

interface SyncAccountCardProps {
  onDataRestored?: () => void;
}

export function SyncAccountCard({ onDataRestored }: SyncAccountCardProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    syncing: boolean;
    lastSyncedAt: string | null;
    error: string | null;
  }>({ syncing: false, lastSyncedAt: null, error: null });

  useEffect(() => {
    installAutoCloudSync();
    const unsubStatus = subscribeSyncStatus(setSyncStatus);

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) {
        void pullAllDataFromCloud().then((res) => {
          if (res.ok && res.restoredCount > 0 && onDataRestored) {
            onDataRestored();
          }
        });
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      unsubStatus();
      authListener.subscription.unsubscribe();
    };
  }, [onDataRestored]);

  const notify = (title: string, msg: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n${msg}`);
    } else {
      Alert.alert(title, msg);
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      notify('入力エラー', 'メールアドレスとパスワードを入力してください。');
      return;
    }
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setAuthLoading(false);
    if (error) {
      notify('ログイン失敗', error.message);
      return;
    }
    const res = await pullAllDataFromCloud();
    if (res.ok) {
      if (res.restoredCount === 0) {
        await pushAllDataToCloud();
        notify('同期開始', '現在の端末データをクラウドに保存しました。');
      } else {
        notify('復元完了', `クラウドから ${res.restoredCount} 件のデータを同期しました。`);
        onDataRestored?.();
      }
    }
    setModalVisible(false);
  };

  const handleSignUp = async () => {
    if (!email.trim() || password.length < 6) {
      notify('入力エラー', 'メールアドレスと6文字以上のパスワードを入力してください。');
      return;
    }
    setAuthLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setAuthLoading(false);
    if (error) {
      notify('登録失敗', error.message);
      return;
    }
    if (data.session) {
      await pushAllDataToCloud();
      notify('登録完了', 'アカウントを作成し、全データをクラウドに同期しました。');
      setModalVisible(false);
    } else {
      notify('確認メール送信', 'メール内のリンクをクリック後、ログインしてください。');
    }
  };

  const handleManualPush = async () => {
    const res = await pushAllDataToCloud();
    if (res.ok) {
      notify('保存完了', '全データをクラウドへアップロードしました。');
    } else {
      notify('エラー', res.error ?? '保存に失敗しました。');
    }
  };

  const handleManualPull = async () => {
    const res = await pullAllDataFromCloud();
    if (res.ok) {
      notify('復元完了', `クラウドから ${res.restoredCount} 件のデータを反映しました。`);
      onDataRestored?.();
    } else {
      notify('エラー', res.error ?? '復元に失敗しました。');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setModalVisible(false);
  };

  const formatTime = (iso: string | null) => {
    if (!iso) return '未同期';
    const d = new Date(iso);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')} 同期済`;
  };

  return (
    <>
      <Pressable
        onPress={() => setModalVisible(true)}
        style={({ pressed }) => [
          styles.pillButton,
          session ? styles.pillConnected : styles.pillDisconnected,
          pressed && { opacity: 0.75 },
        ]}
      >
        <View style={[styles.dot, { backgroundColor: session ? '#10B981' : '#94A3B8' }]} />
        <Text style={styles.pillText} numberOfLines={1}>
          {session
            ? syncStatus.syncing
              ? '同期中...'
              : `クラウド同期 (${formatTime(syncStatus.lastSyncedAt)})`
            : 'PC・スマホ同期（未ログイン）'}
        </Text>
      </Pressable>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>全データクラウド同期</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Text style={styles.closeText}>閉じる</Text>
              </Pressable>
            </View>

            {session ? (
              <View style={styles.section}>
                <Text style={styles.accountText}>ログイン中: {session.user.email}</Text>
                <Text style={styles.statusSubText}>
                  状態: {syncStatus.syncing ? '同期中...' : formatTime(syncStatus.lastSyncedAt)}
                </Text>
                {syncStatus.error ? <Text style={styles.errorText}>{syncStatus.error}</Text> : null}

                <View style={styles.buttonRow}>
                  <Pressable style={styles.primaryBtn} onPress={handleManualPush} disabled={syncStatus.syncing}>
                    <Text style={styles.primaryBtnText}>今すぐ保存</Text>
                  </Pressable>
                  <Pressable style={styles.secondaryBtn} onPress={handleManualPull} disabled={syncStatus.syncing}>
                    <Text style={styles.secondaryBtnText}>クラウドから復元</Text>
                  </Pressable>
                </View>

                <Pressable style={styles.logoutBtn} onPress={handleLogout}>
                  <Text style={styles.logoutBtnText}>ログアウト</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.section}>
                <TextInput
                  style={styles.input}
                  placeholder="メールアドレス"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <TextInput
                  style={styles.input}
                  placeholder="パスワード（6文字以上）"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
                {authLoading ? (
                  <ActivityIndicator color="#0F766E" />
                ) : (
                  <View style={styles.buttonRow}>
                    <Pressable style={styles.primaryBtn} onPress={handleLogin}>
                      <Text style={styles.primaryBtnText}>ログイン</Text>
                    </Pressable>
                    <Pressable style={styles.secondaryBtn} onPress={handleSignUp}>
                      <Text style={styles.secondaryBtnText}>新規登録</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillConnected: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  pillDisconnected: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  section: {
    gap: 10,
  },
  accountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusSubText: {
    fontSize: 12,
    color: '#475569',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#0F766E',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
  },
  logoutBtn: {
    marginTop: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#DC2626',
    fontSize: 12.5,
    fontWeight: '700',
  },
});