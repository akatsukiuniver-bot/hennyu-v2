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
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  installAutoCloudSync,
  pullAllDataFromCloud,
  pushAllDataToCloud,
  subscribeSyncStatus,
} from '../lib/cloudSync';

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
    installAutoCloudSync(onDataRestored);
    const unsubStatus = subscribeSyncStatus(setSyncStatus);

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      unsubStatus();
      authSub.subscription.unsubscribe();
    };
  }, []);

  const notify = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(title + '\n' + message);
    } else {
      Alert.alert(title, message);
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
        notify('同期完了', 'この端末のデータをクラウドに保存しました。');
      } else {
        notify('復元完了', 'クラウドから ' + res.restoredCount + ' 件のデータを同期しました。');
        onDataRestored?.();
      }
      setModalVisible(false);
    }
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
      notify('新規登録失敗', error.message);
      return;
    }
    if (data.session) {
      await pushAllDataToCloud();
      notify('登録完了', 'アカウントを作成し、現在のデータをクラウドに保存しました。');
      setModalVisible(false);
    } else {
      notify('確認メール送信', '確認メールを送信しました。メール内のリンクを開いてからログインしてください。');
    }
  };

  const handleManualPush = async () => {
    const res = await pushAllDataToCloud();
    if (res.ok) {
      notify('保存完了', '現在の全データをクラウドに保存しました。');
    }
  };

  const handleManualPull = async () => {
    const res = await pullAllDataFromCloud();
    if (res.ok) {
      notify('復元完了', 'クラウドから ' + res.restoredCount + ' 件のデータを反映しました。');
      onDataRestored?.();
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setModalVisible(false);
  };

  const formatTime = (iso: string | null) => {
    if (!iso) return '未同期';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '同期済';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' 同期済';
  };

  const isLoggedIn = Boolean(session?.user);

  return (
    <>
      <Pressable style={styles.pill} onPress={() => setModalVisible(true)}>
        <View style={[styles.dot, isLoggedIn ? styles.dotOn : styles.dotOff]} />
        <Text style={styles.pillText} numberOfLines={1}>
          {isLoggedIn
            ? syncStatus.syncing
              ? '同期中...'
              : 'クラウド同期 (' + formatTime(syncStatus.lastSyncedAt) + ')'
            : 'PC・スマホ同期 (未ログイン)'}
        </Text>
      </Pressable>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.title}>全データクラウド同期</Text>
              <Pressable onPress={() => setModalVisible(false)} hitSlop={8}>
                <Text style={styles.closeText}>閉じる</Text>
              </Pressable>
            </View>

            {isLoggedIn ? (
              <View style={styles.section}>
                <Text style={styles.subText}>ログイン中: {session?.user?.email}</Text>
                <Text style={styles.subText}>
                  状態: {syncStatus.syncing ? '同期中...' : formatTime(syncStatus.lastSyncedAt)}
                </Text>
                {syncStatus.error ? <Text style={styles.errorText}>{syncStatus.error}</Text> : null}

                <View style={styles.btnRow}>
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
                <Text style={styles.subText}>
                  同じメールアドレスでログインすると、スマホとPCの全データが自動同期されます。
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="メールアドレス"
                  placeholderTextColor="#8892A0"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <TextInput
                  style={styles.input}
                  placeholder="パスワード (6文字以上)"
                  placeholderTextColor="#8892A0"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />

                {authLoading ? (
                  <ActivityIndicator color="#0F766E" style={{ marginVertical: 12 }} />
                ) : (
                  <View style={styles.btnRow}>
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
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 6,
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotOn: {
    backgroundColor: '#10B981',
  },
  dotOff: {
    backgroundColor: '#64748B',
  },
  pillText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '600',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  section: {
    gap: 10,
  },
  subText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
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
    backgroundColor: '#F8FAFC',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#0F766E',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '600',
  },
  logoutBtn: {
    marginTop: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
});