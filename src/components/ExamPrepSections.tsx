import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type ThemeProps = {
  isDarkTheme: boolean;
};

type PrepPalette = {
  background: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentBackground: string;
  input: string;
};

const getPalette = (isDarkTheme: boolean): PrepPalette => isDarkTheme
  ? {
    background: '#0F172A',
    card: '#1E293B',
    border: '#334155',
    text: '#F8FAFC',
    muted: '#CBD5E1',
    accent: '#5EEAD4',
    accentBackground: '#134E4A',
    input: '#0F172A',
  }
  : {
    background: '#F4F7FA',
    card: '#FFFFFF',
    border: '#E2E8F0',
    text: '#0F172A',
    muted: '#475569',
    accent: '#0F766E',
    accentBackground: '#EAF4F2',
    input: '#F8FAFC',
  };

const INTERVIEW_CHECKLIST_KEY = '@exam_prep_interview_checklist_v1';
const ESSAY_CHECKLIST_KEY = '@exam_prep_essay_checklist_v1';
const INTERVIEW_NOTES_KEY = '@exam_prep_interview_notes_v1';

const interviewChecklistItems = [
  { id: 'outfit', label: '服装・髪型・靴を整え、清潔感を確認した' },
  { id: 'arrival', label: '会場と集合時刻を確認し、余裕をもって到着する計画を立てた' },
  { id: 'entry', label: 'ノック・入室・挨拶・着席・退室の流れを確認した' },
  { id: 'posture', label: '背筋を伸ばし、相手を見て、落ち着いた声で話す練習をした' },
  { id: 'speech', label: '自己紹介や志望理由を、約1分・300字を目安にまとめた' },
  { id: 'listen', label: '質問を最後まで聞き、分からないことを知ったふりしないと決めた' },
  { id: 'materials', label: '受験票・筆記用具・提出書類などの持ち物を確認した' },
];

const essayChecklistItems = [
  { id: 'prompt', label: '設問の要求（論じる対象・条件・立場）に正面から答えている' },
  { id: 'structure', label: '4段落の役割が分かれ、結論と理由が一貫している' },
  { id: 'evidence', label: '具体例や技術的根拠を示し、意見だけで終わっていない' },
  { id: 'style', label: '「だ・である」調など、文体を統一している' },
  { id: 'length', label: '指定文字数の8〜9割以上を満たし、上限を超えていない' },
  { id: 'logic', label: '主語と述語が対応し、段落間のつながりが自然である' },
  { id: 'proofread', label: '誤字脱字・単位・句読点・表記ゆれを見直した' },
];

type ChecklistItem = (typeof interviewChecklistItems)[number];

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function parseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    throw new Error('保存データの形式が正しくありません。');
  }
  const parsed: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      throw new Error('保存データの形式が正しくありません。');
    }
    parsed.push(item);
  }
  return [...new Set(parsed)];
}

function useSavedChecklist(storageKey: string, items: ChecklistItem[]) {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadChecklist = async () => {
      try {
        const storedValue = await AsyncStorage.getItem(storageKey);
        if (storedValue !== null) {
          const parsed = parseStringArray(JSON.parse(storedValue));
          const validIds = new Set(items.map((item) => item.id));
          if (isMounted) {
            setCheckedIds(parsed.filter((id) => validIds.has(id)));
          }
        }
      } catch (error) {
        Alert.alert(
          'チェックリストを読み込めません',
          getErrorMessage(error, '保存済みチェック項目を読み込めませんでした。'),
        );
      } finally {
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    };
    void loadChecklist();
    return () => {
      isMounted = false;
    };
  }, [items, storageKey]);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }
    void AsyncStorage.setItem(storageKey, JSON.stringify(checkedIds)).catch((error: unknown) => {
      Alert.alert(
        'チェックリストを保存できません',
        getErrorMessage(error, 'チェック状態を保存できませんでした。'),
      );
    });
  }, [checkedIds, isLoaded, storageKey]);

  const toggleItem = (id: string) => {
    setCheckedIds((current) => (
      current.includes(id)
        ? current.filter((checkedId) => checkedId !== id)
        : [...current, id]
    ));
  };

  return { checkedIds, isLoaded, toggleItem };
}

function PrepCard({
  isDarkTheme,
  title,
  children,
}: ThemeProps & { title: string; children: ReactNode }) {
  const palette = getPalette(isDarkTheme);
  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.cardTitle, { color: palette.text }]}>{title}</Text>
      {children}
    </View>
  );
}

function Checklist({
  isDarkTheme,
  items,
  storageKey,
  title,
  helper,
}: ThemeProps & {
  items: ChecklistItem[];
  storageKey: string;
  title: string;
  helper: string;
}) {
  const palette = getPalette(isDarkTheme);
  const { checkedIds, isLoaded, toggleItem } = useSavedChecklist(storageKey, items);
  return (
    <PrepCard isDarkTheme={isDarkTheme} title={title}>
      <Text style={[styles.helperText, { color: palette.muted }]}>
        {helper}{isLoaded ? `　確認済み ${checkedIds.length}/${items.length}項目` : ''}
      </Text>
      {items.map((item) => {
        const checked = checkedIds.includes(item.id);
        return (
          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled: !isLoaded }}
            disabled={!isLoaded}
            key={item.id}
            onPress={() => toggleItem(item.id)}
            style={[styles.checklistItem, { borderBottomColor: palette.border }]}
          >
            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: checked ? palette.accent : palette.card,
                  borderColor: checked ? palette.accent : palette.border,
                },
              ]}
            >
              {checked && <Text style={styles.checkboxCheck}>✓</Text>}
            </View>
            <Text style={[styles.checklistText, { color: palette.text }]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </PrepCard>
  );
}

function InfoLabel({
  label,
  children,
  isDarkTheme,
}: ThemeProps & { label: string; children: ReactNode }) {
  const palette = getPalette(isDarkTheme);
  return (
    <View style={styles.infoBlock}>
      <Text style={[styles.infoLabel, { color: palette.accent }]}>{label}</Text>
      {typeof children === 'string'
        ? <Text style={[styles.bodyText, { color: palette.text }]}>{children}</Text>
        : children}
    </View>
  );
}

type InterviewQuestion = {
  id: string;
  question: string;
  intent: string;
  framework: string[];
  ng: string;
  improvement: string;
};

const interviewQuestionGroups: { category: string; questions: InterviewQuestion[] }[] = [
  {
    category: '志望理由・キャリア',
    questions: [
      {
        id: 'why-transfer',
        question: 'なぜ高専から大学へ編入したいのですか？',
        intent: '編入の目的が明確で、大学での学びが必要な理由を自分の経験から説明できるかを見ています。',
        framework: ['結論：編入して深めたい分野', '根拠：高専での授業・研究から生まれた課題意識', '展望：大学で学び、将来どう生かすか'],
        ng: '「もっと勉強したい」「就職より大学の方がよさそう」だけで終える。',
        improvement: '高専で得た実践経験と、次に必要な理論・研究環境を具体的につなげます。',
      },
      {
        id: 'why-university',
        question: 'なぜ本学・本学科を志望したのですか？',
        intent: '大学・学科を調べた深さと、本人の関心・学びたい内容との一致を確認します。',
        framework: ['結論：志望する研究分野・教育内容', '根拠：授業・研究室・設備など固有の理由', '展望：入学後に取り組みたい学び'],
        ng: 'どの大学にも当てはまる理由や、大学案内の言い換えだけを述べる。',
        improvement: '公式サイト等で確認した授業・研究テーマを一つ挙げ、自分の経験と結び付けます。',
      },
      {
        id: 'career',
        question: '卒業後の進路や、研究したいテーマを教えてください。',
        intent: '進路を考える主体性と、大学での学びを将来へつなげる見通しを見ています。',
        framework: ['結論：現時点で関心のある進路', '根拠：関心を持った経験・社会課題', '展望：大学院や研究で深めたい問い'],
        ng: '研究テーマを決めつけすぎる、または「まだ何も考えていない」とだけ答える。',
        improvement: '現時点の仮説として伝え、入学後に基礎を学びながら発展させたい姿勢を添えます。',
      },
    ],
  },
  {
    category: '高専での学び・卒業研究',
    questions: [
      {
        id: 'research',
        question: '卒業研究や実験・実習の内容を、分かりやすく説明してください。',
        intent: '専門知識を整理して伝える力、自分の担当と工夫、結果から学ぶ力を確認します。',
        framework: ['背景・目的：何を解決したかったか', '方法・自分の役割：何をどう工夫したか', '結果・学び：結果と次に深めたい点'],
        ng: '専門用語を並べるだけで、目的や自分の貢献が伝わらない。',
        improvement: '専門外の人にも伝わる言葉に置き換え、数値や具体例を一つ添えます。',
      },
      {
        id: 'effort',
        question: '高専5年間で最も力を入れたことは何ですか？',
        intent: '目標に向けた行動、困難への対応、経験を振り返る力を見ています。',
        framework: ['結論：取り組みと目標', '行動：課題・工夫・継続したこと', '結果：得た力と大学での生かし方'],
        ng: '成果だけを強調し、過程や自分の行動が曖昧になる。',
        improvement: '自分が行った工夫を具体的に述べ、失敗や改善も学びとして説明します。',
      },
    ],
  },
  {
    category: '専門知識・口頭試問',
    questions: [
      {
        id: 'strong-subject',
        question: '得意な専門科目や数学の分野は何ですか？',
        intent: '基礎理解の深さと、学びを自分の言葉で説明する力を確認します。',
        framework: ['結論：科目・分野を一つ選ぶ', '根拠：理解できている概念や課題例', '展望：志望分野での活用'],
        ng: '科目名だけを答える、または理解が曖昧な高度な内容を誇張する。',
        improvement: '基本概念を短く説明し、授業・実験でどう使ったかを例にします。',
      },
      {
        id: 'oral-exam',
        question: '口頭試問で微分積分・線形代数や専門基礎を説明するときのコツは？',
        intent: '公式暗記だけでなく、定義・意味・適用条件を理解しているかを見ています。',
        framework: ['定義・前提を確認する', '図・式・具体例で意味を説明する', '結論と適用条件を述べ、必要なら考え方を口に出す'],
        ng: '公式だけを暗唱する、分からない部分を推測で断言する。',
        improvement: '分かる範囲を明確にし、前提から順に考えます。質問の意図が曖昧なら確認します。',
      },
    ],
  },
  {
    category: '逆質問・想定外の質問',
    questions: [
      {
        id: 'multiple-offers',
        question: '併願校と、複数合格した場合の優先順位を教えてください。',
        intent: '志望度の理由、進路選択の軸、誠実さを確認します。',
        framework: ['事実：併願状況を簡潔に伝える', '判断軸：学びたい内容・環境を説明する', '結論：本学を志望する理由を具体化する'],
        ng: '他校を批判する、質問を避けるために事実と異なることを言う。',
        improvement: '併願は率直に伝え、優先順位の根拠を学びたい内容に結び付けます。',
      },
      {
        id: 'weak-subject',
        question: '苦手な科目や成績が低かった科目を、どう補っていますか？',
        intent: '課題を認識し、改善のために行動できるかを見ています。',
        framework: ['課題：科目とつまずいた点', '行動：具体的な学習方法・継続状況', '変化：結果と今後の改善計画'],
        ng: '苦手の責任を環境や他人に求める、対策を答えない。',
        improvement: '現在実践している勉強法と、効果を確かめる方法を説明します。',
      },
    ],
  },
];

type InterviewNote = {
  motivation: string;
  research: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function InterviewPrepSection({
  isDarkTheme,
  targetUniversities,
  onOpenMyPage,
}: ThemeProps & {
  targetUniversities: string[];
  onOpenMyPage: () => void;
}) {
  const palette = getPalette(isDarkTheme);
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, InterviewNote>>({});
  const [isNotesLoaded, setIsNotesLoaded] = useState(false);
  const preferredUniversities = targetUniversities
    .map((university, index) => ({ university: university.trim(), rank: index + 1 }))
    .filter((item) => item.university.length > 0);

  useEffect(() => {
    let isMounted = true;
    const loadNotes = async () => {
      try {
        const storedValue = await AsyncStorage.getItem(INTERVIEW_NOTES_KEY);
        if (storedValue !== null) {
          const parsed: unknown = JSON.parse(storedValue);
          if (!isRecord(parsed)) {
            throw new Error('志望校メモの形式が正しくありません。');
          }
          const restored: Record<string, InterviewNote> = {};
          for (const [university, value] of Object.entries(parsed)) {
            if (
              !isRecord(value)
              || typeof value.motivation !== 'string'
              || typeof value.research !== 'string'
            ) {
              throw new Error('志望校メモの形式が正しくありません。');
            }
            restored[university] = {
              motivation: value.motivation,
              research: value.research,
            };
          }
          if (isMounted) {
            setNotes(restored);
          }
        }
      } catch (error) {
        Alert.alert(
          '志望校メモを読み込めません',
          getErrorMessage(error, '保存済みメモを読み込めませんでした。'),
        );
      } finally {
        if (isMounted) {
          setIsNotesLoaded(true);
        }
      }
    };
    void loadNotes();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isNotesLoaded) {
      return;
    }
    void AsyncStorage.setItem(INTERVIEW_NOTES_KEY, JSON.stringify(notes)).catch((error: unknown) => {
      Alert.alert(
        '志望校メモを保存できません',
        getErrorMessage(error, '志望校メモを保存できませんでした。'),
      );
    });
  }, [isNotesLoaded, notes]);

  const updateNote = (university: string, field: keyof InterviewNote, value: string) => {
    setNotes((current) => ({
      ...current,
      [university]: {
        motivation: current[university]?.motivation ?? '',
        research: current[university]?.research ?? '',
        [field]: value,
      },
    }));
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={[styles.scroll, { backgroundColor: palette.background }]}
    >

      <PrepCard isDarkTheme={isDarkTheme} title="頻出質問と回答の考え方">
        {interviewQuestionGroups.map((group) => (
          <View key={group.category} style={styles.questionGroup}>
            <Text style={[styles.groupTitle, { color: palette.accent }]}>{group.category}</Text>
            {group.questions.map((question) => {
              const isExpanded = expandedQuestion === question.id;
              return (
                <View
                  key={question.id}
                  style={[styles.questionCard, { borderColor: palette.border }]}
                >
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isExpanded }}
                    onPress={() => setExpandedQuestion(isExpanded ? null : question.id)}
                    style={styles.questionButton}
                  >
                    <Text style={[styles.questionText, { color: palette.text }]}>
                      {question.question}
                    </Text>
                    <Text style={[styles.expandMark, { color: palette.accent }]}>
                      {isExpanded ? '−' : '+'}
                    </Text>
                  </TouchableOpacity>
                  {isExpanded && (
                    <View style={[styles.questionDetails, { borderTopColor: palette.border }]}>
                      <InfoLabel isDarkTheme={isDarkTheme} label="面接官の意図">
                        {question.intent}
                      </InfoLabel>
                      <InfoLabel isDarkTheme={isDarkTheme} label="回答の組み立て">
                        <View style={styles.bulletList}>
                          {question.framework.map((step, index) => (
                            <Text
                              key={`${question.id}-step-${index}`}
                              style={[styles.bodyText, { color: palette.text }]}
                            >
                              {index + 1}. {step}
                            </Text>
                          ))}
                        </View>
                      </InfoLabel>
                      <InfoLabel isDarkTheme={isDarkTheme} label="避けたい回答">
                        {question.ng}
                      </InfoLabel>
                      <InfoLabel isDarkTheme={isDarkTheme} label="改善のポイント">
                        {question.improvement}
                      </InfoLabel>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </PrepCard>

      <PrepCard isDarkTheme={isDarkTheme} title="面接直前のマナーガイド">
        <View style={styles.mannerList}>
          {[
            '入室：ドアをノックし、返事を待ってから入室。挨拶と一礼をして、促されてから着席。',
            '姿勢・話し方：背筋を伸ばし、質問者を見て、結論から簡潔に話す。',
            '1分スピーチ：約300字を目安に練習し、丸暗記ではなく要点で話す。',
            '退室：お礼を伝えて一礼し、静かに退室する。最後まで落ち着いて行動。',
          ].map((tip) => (
            <Text key={tip} style={[styles.bodyText, { color: palette.text }]}>• {tip}</Text>
          ))}
        </View>
      </PrepCard>

      <Checklist
        helper="タップすると状態が保存され、次回も続きから確認できます。"
        isDarkTheme={isDarkTheme}
        items={interviewChecklistItems}
        storageKey={INTERVIEW_CHECKLIST_KEY}
        title="面接直前チェックリスト"
      />

      <PrepCard isDarkTheme={isDarkTheme} title="志望校ごとの準備メモ">
        <Text style={[styles.helperText, { color: palette.muted }]}>
          志望動機と、調べておきたい研究室・キーワードを端末内に保存します。
        </Text>
        {preferredUniversities.length === 0 ? (
          <View style={styles.emptyNotes}>
            <Text style={[styles.bodyText, { color: palette.muted }]}>
              マイページで志望校を登録すると、大学ごとのメモを作成できます。
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onOpenMyPage}
              style={[styles.actionButton, { backgroundColor: palette.accent }]}
            >
              <Text style={styles.actionButtonText}>マイページで志望校を登録</Text>
            </TouchableOpacity>
          </View>
        ) : preferredUniversities.map(({ university, rank }) => (
          <View
            key={`${rank}-${university}`}
            style={[styles.universityNoteCard, { borderColor: palette.border }]}
          >
            <Text style={[styles.noteUniversity, { color: palette.text }]}>
              第{rank}希望　{university}
            </Text>
            <Text style={[styles.inputLabel, { color: palette.muted }]}>志望動機メモ</Text>
            <TextInput
              accessibilityLabel={`${university}の志望動機メモ`}
              editable={isNotesLoaded}
              maxLength={600}
              multiline
              onChangeText={(value) => updateNote(university, 'motivation', value)}
              placeholder="高専での経験と、本学で学びたいことをつなげる"
              placeholderTextColor={isDarkTheme ? '#94A3B8' : '#94A3B8'}
              style={[
                styles.noteInput,
                { backgroundColor: palette.input, borderColor: palette.border, color: palette.text },
              ]}
              textAlignVertical="top"
              value={notes[university]?.motivation ?? ''}
            />
            <Text style={[styles.inputLabel, { color: palette.muted }]}>研究室・キーワード</Text>
            <TextInput
              accessibilityLabel={`${university}で研究したい内容のメモ`}
              editable={isNotesLoaded}
              maxLength={400}
              multiline
              onChangeText={(value) => updateNote(university, 'research', value)}
              placeholder="研究室名、教員名、興味のある技術・テーマなど"
              placeholderTextColor={isDarkTheme ? '#94A3B8' : '#94A3B8'}
              style={[
                styles.noteInput,
                { backgroundColor: palette.input, borderColor: palette.border, color: palette.text },
              ]}
              textAlignVertical="top"
              value={notes[university]?.research ?? ''}
            />
          </View>
        ))}
      </PrepCard>
    </ScrollView>
  );
}

type EssayTheme = {
  id: string;
  title: string;
  prompt: string;
  angles: string[];
  outline: string[];
  keyPoints: string[];
};

const essayThemes: EssayTheme[] = [
  {
    id: 'ai-dx',
    title: 'AI・データサイエンスとものづくり',
    prompt: '生成AIやDXの進展が、これからの工学技術者に求める役割とは何か。',
    angles: [
      'AIを活用できる領域と、人間の判断・現場知識が必要な領域を分ける。',
      'データの品質、説明可能性、知的財産や情報漏えいのリスクを考える。',
      '高専での製作・実験経験を、AIと人が協働する設計へどう生かすか。',
    ],
    outline: [
      '導入：AI・DXが製造や設計を変えている一方、技術者の判断が重要だと示す。',
      '分析：効率化・品質向上の利点と、データ偏りや安全面の課題を挙げる。',
      '提案：現場データを検証し、人が責任を持つ設計・運用の仕組みを述べる。',
      '結論：基礎工学と情報活用の両方を大学で学び、実装につなげる。',
    ],
    keyPoints: [
      'AI導入そのものを目的にせず、解決する課題と評価指標を先に定める。',
      'データの偏り・安全性・説明責任を含め、技術者の責任を論じる。',
      '自分の実験・製作経験から、大学で深めたい知識へつなげる。',
    ],
  },
  {
    id: 'energy',
    title: 'カーボンニュートラル・エネルギー・環境技術',
    prompt: '持続可能な社会の実現に向け、工学分野からどのようなアプローチができるか。',
    angles: [
      '発電時だけでなく、製造・輸送・廃棄まで含むライフサイクルで評価する。',
      '再生可能エネルギーの変動、蓄電、送配電などのシステム課題を考える。',
      '費用・資源・地域性を踏まえ、複数技術を組み合わせる視点を持つ。',
    ],
    outline: [
      '導入：脱炭素の必要性と、単一技術では解決しない課題を示す。',
      '分析：電源の変動性や資源制約など、現状の技術的課題を整理する。',
      '提案：蓄電・省エネ・需給制御を組み合わせ、効果を定量評価する。',
      '結論：材料・電気・制御などを横断して学び、現実的な技術を研究する。',
    ],
    keyPoints: [
      '温室効果ガス削減量やエネルギー効率など、評価軸を明示する。',
      '利点だけでなく、コスト・資源・安全性のトレードオフも扱う。',
      '社会実装には技術と制度・地域の合意が必要だと示す。',
    ],
  },
  {
    id: 'infrastructure',
    title: '少子高齢化・インフラ老朽化・防災技術',
    prompt: '社会課題の解決にテクノロジーを活用する際、技術者は何を重視すべきか。',
    angles: [
      '点検人員の減少に対し、センサー・ロボット・データ解析をどう使うか。',
      '災害時の強靭性、平時の維持管理、費用対効果を一体で考える。',
      'プライバシー・公平性・利用者への説明など、倫理面を検討する。',
    ],
    outline: [
      '導入：人口構造の変化と老朽化が安全・維持管理に与える影響を述べる。',
      '分析：点検の担い手不足と、技術導入時のデータ・費用面の課題を整理する。',
      '提案：センサー等で異常を早期検知し、人の点検と組み合わせる。',
      '結論：利用者の安全と公平性を軸に、現場で検証できる技術者を目指す。',
    ],
    keyPoints: [
      '課題の規模や対象者を具体化し、技術導入の目的をはっきりさせる。',
      '導入後の保守・誤検知・通信途絶など、運用時の条件も考える。',
      '利便性だけでなく、住民の安全・プライバシー・アクセス公平性を述べる。',
    ],
  },
  {
    id: 'kosen-research',
    title: '高専の実践力と大学の学術研究',
    prompt: '高専で培った学びを生かし、大学でどのような研究に取り組みたいか。',
    angles: [
      '高専の実験・製作・卒業研究で得た技術や問題発見の経験を振り返る。',
      '経験の中で残った疑問を、大学で学ぶ理論・研究手法と結び付ける。',
      '研究成果の評価方法や、社会・産業への応用可能性を考える。',
    ],
    outline: [
      '導入：高専で取り組んだテーマと、そこから得た問題意識を示す。',
      '分析：現在の方法の限界や、解決に必要な理論・データを説明する。',
      '提案：大学で学びたい専門分野・研究手法と、試したい方向性を述べる。',
      '結論：実践力と学術的な検証力を統合し、どの課題に貢献したいか示す。',
    ],
    keyPoints: [
      '高専での成果を列挙するだけでなく、自分が担当した内容を明確にする。',
      '研究テーマは断定しすぎず、大学で学びながら深める問いとして示す。',
      '入学後に必要な科目・研究環境と、その理由を具体的に述べる。',
    ],
  },
];

const paragraphLengthGuides = [
  { total: '600字', values: ['100字', '150字', '250字', '100字'] },
  { total: '800字', values: ['150字', '200字', '300字', '150字'] },
  { total: '1000字', values: ['200字', '250字', '400字', '150字'] },
];

const paragraphRoles = [
  '問題提起・結論',
  '背景・現状分析',
  '解決策・技術的アプローチ・自分の視点',
  'まとめ・大学での学びへの接続',
];

const openingPhrases = [
  '近年、＿＿の進展により、＿＿が重要な課題となっている。',
  '私は、＿＿を実現するには＿＿が必要だと考える。',
  'この課題の背景には、＿＿と＿＿の二つの要因がある。',
  '高専で＿＿に取り組んだ経験から、＿＿という問題意識を持った。',
  '以上を踏まえ、大学では＿＿を学び、＿＿に取り組みたい。',
];

const writingRules = [
  '「だ・である」調など、文体を全体で統一する。',
  '一文を長くしすぎず、主語と述語の対応を確認する。',
  '「便利」「重要」だけで終わらず、理由・根拠・具体例を書く。',
  '技術の利点と限界を示し、費用・安全・倫理の視点も加える。',
];

function EssayThemeCard({
  theme,
  isDarkTheme,
  expanded,
  onToggle,
}: ThemeProps & {
  theme: EssayTheme;
  expanded: boolean;
  onToggle: () => void;
}) {
  const palette = getPalette(isDarkTheme);
  return (
    <View style={[styles.questionCard, { borderColor: palette.border }]}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={styles.questionButton}
      >
        <Text style={[styles.questionText, { color: palette.text }]}>{theme.title}</Text>
        <Text style={[styles.expandMark, { color: palette.accent }]}>{expanded ? '−' : '+'}</Text>
      </TouchableOpacity>
      {expanded && (
        <View style={[styles.questionDetails, { borderTopColor: palette.border }]}>
          <InfoLabel isDarkTheme={isDarkTheme} label="設問例">{theme.prompt}</InfoLabel>
          <InfoLabel isDarkTheme={isDarkTheme} label="考える3つの切り口">
            <View style={styles.bulletList}>
              {theme.angles.map((angle, index) => (
                <Text key={`${theme.id}-angle-${index}`} style={[styles.bodyText, { color: palette.text }]}>
                  {index + 1}. {angle}
                </Text>
              ))}
            </View>
          </InfoLabel>
          <InfoLabel isDarkTheme={isDarkTheme} label="構成メモ例">
            <View style={styles.bulletList}>
              {theme.outline.map((paragraph, index) => (
                <Text key={`${theme.id}-outline-${index}`} style={[styles.bodyText, { color: palette.text }]}>
                  {paragraph}
                </Text>
              ))}
            </View>
          </InfoLabel>
          <InfoLabel isDarkTheme={isDarkTheme} label="模範解答で押さえる点">
            <View style={styles.bulletList}>
              {theme.keyPoints.map((point, index) => (
                <Text key={`${theme.id}-point-${index}`} style={[styles.bodyText, { color: palette.text }]}>
                  • {point}
                </Text>
              ))}
            </View>
          </InfoLabel>
          <InfoLabel isDarkTheme={isDarkTheme} label="減点を防ぐ理系文章のルール">
            <View style={styles.bulletList}>
              {writingRules.map((rule) => (
                <Text key={rule} style={[styles.bodyText, { color: palette.text }]}>• {rule}</Text>
              ))}
            </View>
          </InfoLabel>
        </View>
      )}
    </View>
  );
}

export function EssayPrepSection({ isDarkTheme }: ThemeProps) {
  const palette = getPalette(isDarkTheme);
  const [expandedTheme, setExpandedTheme] = useState<string | null>(null);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={[styles.scroll, { backgroundColor: palette.background }]}
    >

      <PrepCard isDarkTheme={isDarkTheme} title="4段落構成テンプレート">
        <Text style={[styles.helperText, { color: palette.muted }]}>
          文字数は目安です。設問の指示と指定文字数を最優先してください。
        </Text>
        {paragraphLengthGuides.map((guide) => (
          <View key={guide.total} style={[styles.lengthRow, { borderColor: palette.border }]}>
            <Text style={[styles.lengthTotal, { color: palette.accent }]}>{guide.total}</Text>
            <View style={styles.lengthDetails}>
              {paragraphRoles.map((role, index) => (
                <Text key={`${guide.total}-${role}`} style={[styles.lengthText, { color: palette.text }]}>
                  第{index + 1}段落　{guide.values[index]}　{role}
                </Text>
              ))}
            </View>
          </View>
        ))}
        <Text style={[styles.subheading, { color: palette.text }]}>書き出しフレーズ</Text>
        {openingPhrases.map((phrase) => (
          <Text key={phrase} style={[styles.bodyText, styles.phraseText, { color: palette.muted }]}>
            「{phrase}」
          </Text>
        ))}
      </PrepCard>

      <PrepCard isDarkTheme={isDarkTheme} title="頻出テーマ別の演習課題">
        <Text style={[styles.helperText, { color: palette.muted }]}>
          テーマを開き、論点を選んでから4段落の構成メモを作ってみましょう。
        </Text>
        {essayThemes.map((theme) => (
          <EssayThemeCard
            expanded={expandedTheme === theme.id}
            isDarkTheme={isDarkTheme}
            key={theme.id}
            onToggle={() => setExpandedTheme(expandedTheme === theme.id ? null : theme.id)}
            theme={theme}
          />
        ))}
      </PrepCard>

      <Checklist
        helper="タップすると状態が端末に保存されます。"
        isDarkTheme={isDarkTheme}
        items={essayChecklistItems}
        storageKey={ESSAY_CHECKLIST_KEY}
        title="小論文 提出前セルフチェック"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 36,
    gap: 14,
  },
  intro: {
    gap: 3,
  },
  card: {
    padding: 15,
    borderWidth: 1,
    borderRadius: 16,
  },
  cardTitle: {
    marginBottom: 9,
    fontSize: 16,
    fontWeight: '800',
  },
  helperText: {
    marginBottom: 10,
    fontSize: 12,
    lineHeight: 18,
  },
  groupTitle: {
    marginTop: 8,
    marginBottom: 7,
    fontSize: 13,
    fontWeight: '800',
  },
  questionGroup: {
    marginTop: 4,
  },
  questionCard: {
    overflow: 'hidden',
    marginBottom: 7,
    borderWidth: 1,
    borderRadius: 12,
  },
  questionButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  questionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  expandMark: {
    width: 22,
    fontSize: 20,
    fontWeight: '500',
    textAlign: 'center',
  },
  questionDetails: {
    gap: 10,
    padding: 12,
    borderTopWidth: 1,
  },
  infoBlock: {
    gap: 4,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  bodyText: {
    fontSize: 12,
    lineHeight: 19,
  },
  bulletList: {
    gap: 4,
  },
  mannerList: {
    gap: 9,
  },
  checklistItem: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  checkbox: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: 6,
  },
  checkboxCheck: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  checklistText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  emptyNotes: {
    gap: 10,
    alignItems: 'flex-start',
  },
  actionButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  universityNoteCard: {
    gap: 8,
    marginTop: 10,
    padding: 11,
    borderWidth: 1,
    borderRadius: 12,
  },
  noteUniversity: {
    fontSize: 13,
    fontWeight: '800',
  },
  inputLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
  },
  noteInput: {
    minHeight: 76,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderRadius: 9,
    fontSize: 12,
    lineHeight: 18,
  },
  lengthRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    padding: 10,
    borderWidth: 1,
    borderRadius: 11,
  },
  lengthTotal: {
    width: 54,
    paddingTop: 1,
    fontSize: 13,
    fontWeight: '900',
  },
  lengthDetails: {
    flex: 1,
    gap: 4,
  },
  lengthText: {
    fontSize: 11,
    lineHeight: 17,
  },
  subheading: {
    marginTop: 14,
    marginBottom: 6,
    fontSize: 13,
    fontWeight: '800',
  },
  phraseText: {
    marginBottom: 4,
  },
});
