import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = '$clipUrl = (Get-Clipboard).Trim()  if ($clipUrl -notmatch '^https://[a-z0-9-]+\.supabase\.co/?$') { Write-Host "ERROR: クリップボードの中身がSupabaseのURLではありません -> [$clipUrl]" -ForegroundColor Red Write-Host "もう一度 Supabase 画面で https://xxxx.supabase.co の横の Copy ボタンを押してから実行してください。" -ForegroundColor Yellow return }  $clipUrl = $clipUrl.TrimEnd('/')  $supabaseCode = @" import AsyncStorage from '@react-native-async-storage/async-storage'; import { createClient } from '@supabase/supabase-js'; import { Platform } from 'react-native';  const supabaseUrl = '$clipUrl'; const supabaseAnonKey = 'sb_publishable_aMiQZh0SO27jN1rWr7lsNw_Yqv8Krhw';  export const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { storage: Platform.OS === 'web' ? undefined : AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, }, }); "@  [System.IO.File]::WriteAllText("$PWD\src\lib\supabase.ts", $supabaseCode, [System.Text.UTF8Encoding]::new($false)) Write-Host "SUCCESS! 保存されたURL: $clipUrl" -ForegroundColor Green';
const supabaseAnonKey = 'sb_publishable_aMiQZh0SO27jN1rWr7lsNw_Yqv8Krhw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});