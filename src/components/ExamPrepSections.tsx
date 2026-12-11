import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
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
const INTERVIEW_ANSWERS_KEY = '@exam_prep_interview_answers_v2';
const INTERVIEW_CUSTOM_QUESTIONS_KEY = '@exam_prep_custom_questions_v1';
const INTERVIEW_QUESTION_ORDER_KEY = '@exam_prep_question_order_v1';
const INTERVIEW_FOLLOWUPS_KEY = '@exam_prep_followups_v1';

type CustomInterviewQuestion = { id: string; question: string; };
type FollowUpItem = { id: string; question: string; answer: string; };
const ORAL_DRILL_CHECKED_KEY = '@exam_prep_oral_drill_checked_v1';

type OralDrillItem = {
  id: string;
  subject: string;
  prompt: string;
  keyPoints: string[];
  ngPoint: string;
};

const oralDrillItems: OralDrillItem[] = [
  {
    id: 'eigenvalue',
    subject: '線形代数',
    prompt: '固有値・固有ベクトルとは何か、図形的な意味も含めて説明してください。',
    keyPoints: [
      '定義式 Av = λv（零ベクトルでない v に対し、行列 A を掛けても向きが変わらず長さだけが λ 倍になるベクトル）。',
      '図形的意味：線形変換によって方向が保たれる軸が固有ベクトル、その伸縮率が固有値。',
      '応用例：主成分分析（PCA）、振動解析の固有振動数、対角化による行列のべき乗計算。',
    ],
    ngPoint: '「det(A - λI) = 0 を解いて出る値です」と計算手順だけを答えて意味を言えない。',
  },
  {
    id: 'taylor',
    subject: '微分積分',
    prompt: 'テイラー展開とは何か、なぜ工学で重要なのか説明してください。',
    keyPoints: [
      '滑らかな関数を、ある点の周りの多項式（べき級数）で近似する手法。',
      'f(x) = f(a) + f\'(a)(x-a) + f\'\'(a)/2!(x-a)^2 + ... の形で、高次項を切ることで線形近似や2次近似ができる。',
      '工学的意義：非線形な運動方程式や回路方程式を微小変位の周りで線形化し、解析しやすくする。',
    ],
    ngPoint: '式の暗唱だけで「なぜ多項式に直すのか（線形化・数値計算の利点）」に触れない。',
  },
  {
    id: 'total-derivative',
    subject: '微分積分',
    prompt: '偏微分と全微分の違いを分かりやすく説明してください。',
    keyPoints: [
      '偏微分：多変数関数で「他の変数をすべて定数とみなして」1つの変数だけで微分すること（座標軸方向の変化率）。',
      '全微分：すべての変数が同時に微小変化したときの、関数全体の変化量の一次近似（dz = (∂z/∂x)dx + (∂z/∂y)dy）。',
      '幾何学的には、曲面上の点における接平面の傾きを表す。',
    ],
    ngPoint: '「∂ を使うか d を使うかの違い」と記号の話だけで終わる。',
  },
  {
    id: 'laplace',
    subject: '応用数学・制御',
    prompt: 'ラプラス変換を使うメリットは何ですか？',
    keyPoints: [
      '時間領域の複雑な微分方程式を、s領域（複素周波数領域）の単純な代数方程式（四則演算）に変換できること。',
      '初期値（t=0 の状態）を変換の過程で自然に組み込める点（フーリエ変換との違い）。',
      '伝達関数 G(s) を定義でき、システムの安定性や過渡応答を解析しやすくなる。',
    ],
    ngPoint: '定義積分の式だけを書き、微分が掛け算になる便利さを説明できない。',
  },
  {
    id: 'thermo-laws',
    subject: '物理・熱力学',
    prompt: '熱力学第一法則と第二法則の違いを説明してください。',
    keyPoints: [
      '第一法則（エネルギー保存則）：内部エネルギーの変化 ΔU = Q - W で、熱と仕事を含む総エネルギーは保存される。',
      '第二法則（不可逆性・エントロピー増大則）：熱は高温から低温へ自発的に移動し、熱を100%仕事に変える機関は作れない。',
      '第一法則は「量の保存」、第二法則は「変化の方向と質の劣化」を規定している。',
    ],
    ngPoint: '第一法則の式だけ述べて、なぜ第二法則が必要なのか（不可逆性）を言えない。',
  },
  {
    id: 'gradient-div',
    subject: 'ベクトル解析・電磁気',
    prompt: '勾配（grad）・発散（div）・回転（rot）の物理的イメージを説明してください。',
    keyPoints: [
      '勾配 grad φ：スカラー場が最も急激に増加する方向と傾きを表すベクトル（例：電位から電場を求める E = -grad V）。',
      '発散 div E：微小領域からベクトル場がどれだけ湧き出し・吸い込んでいるかを表すスカラー（例：ガウスの法則）。',
      '回転 rot B：その点でのベクトル場の渦の強さと回転軸の向きを表すベクトル（例：アンペールの法則）。',
    ],
    ngPoint: '偏微分の成分式を並べるだけで、「スカラーかベクトルか」「湧き出し・渦のイメージ」がない。',
  },
];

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
        id: 'why-university',
        question: '志望動機を教えてください。',
        intent: '大学・学科を調べた深さと、本人の関心・学びたい内容との一致を確認します。',
        framework: ['結論：志望する研究分野・教育内容', '根拠：授業・研究室・設備など固有の理由', '展望：入学後に取り組みたい学び'],
        ng: 'どの大学にも当てはまる理由や、大学案内の言い換えだけを述べる。',
        improvement: '公式サイト等で確認した授業・研究テーマを一つ挙げ、自分の経験と結び付けます。',
      },
      {
        id: 'research-theme',
        question: '大学でやりたい研究テーマを教えてください。',
        intent: '高専での学びや卒業研究と、志望研究室の専門テーマが論理的につながっているかを見ています。',
        framework: ['結論：取り組みたい研究分野・テーマ', '根拠：高専での卒業研究や授業で抱いた問題意識', '展望：志望研究室の技術・設備をどう活かしたいか'],
        ng: '「まだ決まっていません」と答える、または研究室のテーマと全く無関係な内容を挙げる。',
        improvement: '高専の卒業研究で見えた課題を起点に、志望研究室で深めたい具体的なアプローチを伝えます。',
      },
      {
        id: 'post-graduation-career',
        question: '大学卒業後の進路（大学院進学・就職など）を教えてください。',
        intent: '2年間の学部生活の先まで見据えた学習意欲・研究計画があるかを確認しています。',
        framework: ['結論：大学院進学か就職かの希望', '根拠：なぜその進路を選ぶのか（研究の継続・専門性の深化など）', '展望：将来社会でどのように貢献したいか'],
        ng: '「とりあえず就職したい」「特に考えていません」と受け身で答える。',
        improvement: '大学院への進学意欲や、専門知識を活かして目指すエンジニア像を明確に語ります。',
      },
    ],
  },
  {
    category: '高専での学び・卒業研究',
    questions: [
      {
        id: 'research',
        question: '卒業研究の内容を、分かりやすく説明してください。',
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
    category: '高専生特有の定番質問',
    questions: [
      {
        id: 'why-not-advanced-course',
        question: '高専の専攻科ではなく、なぜ大学へ編入するのですか？',
        intent: '専攻科との違いを理解したうえで、大学の学部3年次に入る必然性を自分の言葉で語れるかを見ています。',
        framework: ['結論：大学でしか得られない研究環境・カリキュラム', '根拠：専攻科との比較（専門の深さ・他分野との融合・研究室規模）', '展望：大学での学びを活かした卒業研究・大学院進学'],
        ng: '「専攻科より大学の方が就職に有利だから」「周りがみんな編入するから」と答える。',
        improvement: '高専の5年間で身につけた実験・実装力を土台に、大学の体系的な理論と特定の研究室の知見が必要だと伝えます。',
      },
      {
        id: 'strong-subject',
        question: '高専で最も得意だった専門科目は何ですか？',
        intent: '基礎理解の深さと、学びを自分の言葉で分かりやすく伝える力を確認します。',
        framework: ['結論：科目・テーマを一つ選ぶ', '根拠：理解できている概念や工夫した経験', '展望：志望分野・研究での活用'],
        ng: '科目名だけを答える、または理解が曖昧な難しい用語を並べる。',
        improvement: '基本概念を短く説明し、実験や製作でどう役立ったかを具体例とともに話します。',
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
  const baseQuestions = interviewQuestionGroups.flatMap((group) =>
    group.questions.map((q) => ({ ...q, category: group.category, isCustom: false as const }))
  );

  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, InterviewNote>>({});
  const [isNotesLoaded, setIsNotesLoaded] = useState(false);

  const [answersByUniv, setAnswersByUniv] = useState<Record<string, Record<string, string>>>({});
  const [selectedUnivIndex, setSelectedUnivIndex] = useState(0);
  const [isAnswersLoaded, setIsAnswersLoaded] = useState(false);

  const [customQuestions, setCustomQuestions] = useState<CustomInterviewQuestion[]>([]);
  const [questionOrder, setQuestionOrder] = useState<string[]>([]);
  const [followUpsByUniv, setFollowUpsByUniv] = useState<Record<string, Record<string, FollowUpItem[]>>>({});
  const [isCustomLoaded, setIsCustomLoaded] = useState(false);

  const [isReorderMode, setIsReorderMode] = useState(false);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState('');

  const [addingFollowUpForId, setAddingFollowUpForId] = useState<string | null>(null);
  const [newFollowUpQ, setNewFollowUpQ] = useState('');
  const [newFollowUpA, setNewFollowUpA] = useState('');

  const [mockIndex, setMockIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [showMockHint, setShowMockHint] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const preferredUniversities = targetUniversities
    .map((university, index) => ({ university: university.trim(), rank: index + 1 }))
    .filter((item) => item.university.length > 0);

  const allQuestions = (() => {
    const merged = [
      ...baseQuestions,
      ...customQuestions.map((cq) => ({
        id: cq.id,
        question: cq.question,
        category: '追加した質問',
        intent: '自分で追加した想定質問です。結論ファーストで簡潔に答える練習をしましょう。',
        framework: ['結論を最初に一言で述べる', '具体的な根拠・エピソードを添える', '志望大学での学び・研究につなげる'],
        ng: '前置きが長くなり、質問の答えが最後になってしまう。',
        improvement: '1分（約300字）以内で要点をまとめて話せるように整理しましょう。',
        isCustom: true as const,
      })),
    ];
    if (questionOrder.length === 0) return merged;
    const orderMap = new Map(questionOrder.map((id, idx) => [id, idx]));
    return [...merged].sort((a, b) => {
      const idxA = orderMap.has(a.id) ? orderMap.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const idxB = orderMap.has(b.id) ? orderMap.get(b.id)! : Number.MAX_SAFE_INTEGER;
      return idxA - idxB;
    });
  })();

  useEffect(() => {
    if (!isTimerRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning]);

  useEffect(() => {
    let isMounted = true;
    const loadAllData = async () => {
      try {
        const [storedNotes, storedAnswers, storedCustom, storedOrder, storedFollowUps] = await Promise.all([
          AsyncStorage.getItem(INTERVIEW_NOTES_KEY),
          AsyncStorage.getItem(INTERVIEW_ANSWERS_KEY),
          AsyncStorage.getItem(INTERVIEW_CUSTOM_QUESTIONS_KEY),
          AsyncStorage.getItem(INTERVIEW_QUESTION_ORDER_KEY),
          AsyncStorage.getItem(INTERVIEW_FOLLOWUPS_KEY),
        ]);

        if (storedNotes !== null && isMounted) {
          const parsed: unknown = JSON.parse(storedNotes);
          if (isRecord(parsed)) {
            const restored: Record<string, InterviewNote> = {};
            for (const [university, value] of Object.entries(parsed)) {
              if (isRecord(value) && typeof value.motivation === 'string' && typeof value.research === 'string') {
                restored[university] = { motivation: value.motivation, research: value.research };
              }
            }
            setNotes(restored);
          }
        }

        if (storedAnswers !== null && isMounted) {
          const parsedAns: unknown = JSON.parse(storedAnswers);
          if (isRecord(parsedAns)) {
            const restoredMap: Record<string, Record<string, string>> = {};
            for (const [k, v] of Object.entries(parsedAns)) {
              if (isRecord(v)) {
                const inner: Record<string, string> = {};
                for (const [qid, text] of Object.entries(v)) {
                  if (typeof text === 'string') inner[qid] = text;
                }
                restoredMap[k] = inner;
              }
            }
            setAnswersByUniv(restoredMap);
          }
        }

        if (storedCustom !== null && isMounted) {
          const parsedCustom: unknown = JSON.parse(storedCustom);
          if (Array.isArray(parsedCustom)) {
            setCustomQuestions(
              parsedCustom.filter(
                (item): item is CustomInterviewQuestion =>
                  isRecord(item) && typeof item.id === 'string' && typeof item.question === 'string'
              )
            );
          }
        }

        if (storedOrder !== null && isMounted) {
          setQuestionOrder(parseStringArray(JSON.parse(storedOrder)));
        }

        if (storedFollowUps !== null && isMounted) {
          const parsedFu: unknown = JSON.parse(storedFollowUps);
          if (isRecord(parsedFu)) {
            const restoredFu: Record<string, Record<string, FollowUpItem[]>> = {};
            for (const [uKey, qMap] of Object.entries(parsedFu)) {
              if (isRecord(qMap)) {
                restoredFu[uKey] = {};
                for (const [qId, list] of Object.entries(qMap)) {
                  if (Array.isArray(list)) {
                    restoredFu[uKey][qId] = list.filter(
                      (f): f is FollowUpItem =>
                        isRecord(f) &&
                        typeof f.id === 'string' &&
                        typeof f.question === 'string' &&
                        typeof f.answer === 'string'
                    );
                  }
                }
              }
            }
            setFollowUpsByUniv(restoredFu);
          }
        }
      } catch (error) {
        Alert.alert('読み込みエラー', getErrorMessage(error, '保存済みデータを読み込めませんでした。'));
      } finally {
        if (isMounted) {
          setIsNotesLoaded(true);
          setIsAnswersLoaded(true);
          setIsCustomLoaded(true);
        }
      }
    };
    void loadAllData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isNotesLoaded) return;
    void AsyncStorage.setItem(INTERVIEW_NOTES_KEY, JSON.stringify(notes));
  }, [isNotesLoaded, notes]);

  useEffect(() => {
    if (!isAnswersLoaded) return;
    void AsyncStorage.setItem(INTERVIEW_ANSWERS_KEY, JSON.stringify(answersByUniv));
  }, [isAnswersLoaded, answersByUniv]);

  useEffect(() => {
    if (!isCustomLoaded) return;
    void AsyncStorage.setItem(INTERVIEW_CUSTOM_QUESTIONS_KEY, JSON.stringify(customQuestions));
  }, [isCustomLoaded, customQuestions]);

  useEffect(() => {
    if (!isCustomLoaded) return;
    void AsyncStorage.setItem(INTERVIEW_QUESTION_ORDER_KEY, JSON.stringify(questionOrder));
  }, [isCustomLoaded, questionOrder]);

  useEffect(() => {
    if (!isCustomLoaded) return;
    void AsyncStorage.setItem(INTERVIEW_FOLLOWUPS_KEY, JSON.stringify(followUpsByUniv));
  }, [isCustomLoaded, followUpsByUniv]);

  const safeUnivIdx = preferredUniversities.length > 0 ? Math.min(selectedUnivIndex, preferredUniversities.length - 1) : 0;
  const activeUniversity = preferredUniversities[safeUnivIdx]?.university ?? '';
  const activeUnivKey = activeUniversity || '__default__';
  const answers = answersByUniv[activeUnivKey] ?? {};
  const activeFollowUpsMap = followUpsByUniv[activeUnivKey] ?? {};

  const answeredCount = allQuestions.filter((q) => (answers[q.id] ?? '').trim().length > 0).length;
  const progressRatio = allQuestions.length > 0 ? Math.round((answeredCount / allQuestions.length) * 100) : 0;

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

  const updateAnswer = (questionId: string, value: string) => {
    setAnswersByUniv((current) => ({
      ...current,
      [activeUnivKey]: {
        ...(current[activeUnivKey] ?? {}),
        [questionId]: value,
      },
    }));
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= allQuestions.length) return;
    const currentIds = allQuestions.map((q) => q.id);
    const [moved] = currentIds.splice(index, 1);
    currentIds.splice(targetIndex, 0, moved);
    setQuestionOrder(currentIds);
  };

  const handleAddCustomQuestion = () => {
    const trimmed = newQuestionText.trim();
    if (!trimmed) return;
    const newId = 'custom_' + Date.now();
    setCustomQuestions((prev) => [...prev, { id: newId, question: trimmed }]);
    setQuestionOrder([...allQuestions.map((q) => q.id), newId]);
    setNewQuestionText('');
    setIsAddingQuestion(false);
    setExpandedQuestion(newId);
  };

  const handleDeleteCustomQuestion = (id: string) => {
    setCustomQuestions((prev) => prev.filter((item) => item.id !== id));
    setQuestionOrder((prev) => prev.filter((qid) => qid !== id));
    if (expandedQuestion === id) setExpandedQuestion(null);
  };

  const handleAddFollowUp = (parentId: string) => {
    const qTrim = newFollowUpQ.trim();
    if (!qTrim) return;
    const newItem: FollowUpItem = {
      id: 'fu_' + Date.now(),
      question: qTrim,
      answer: newFollowUpA.trim(),
    };
    setFollowUpsByUniv((prev) => {
      const univMap = prev[activeUnivKey] ?? {};
      const existing = univMap[parentId] ?? [];
      return {
        ...prev,
        [activeUnivKey]: {
          ...univMap,
          [parentId]: [...existing, newItem],
        },
      };
    });
    setNewFollowUpQ('');
    setNewFollowUpA('');
    setAddingFollowUpForId(null);
  };

  const handleUpdateFollowUpAnswer = (parentId: string, fuId: string, text: string) => {
    setFollowUpsByUniv((prev) => {
      const univMap = prev[activeUnivKey] ?? {};
      const list = univMap[parentId] ?? [];
      return {
        ...prev,
        [activeUnivKey]: {
          ...univMap,
          [parentId]: list.map((item) => (item.id === fuId ? { ...item, answer: text } : item)),
        },
      };
    });
  };

  const handleDeleteFollowUp = (parentId: string, fuId: string) => {
    setFollowUpsByUniv((prev) => {
      const univMap = prev[activeUnivKey] ?? {};
      const list = univMap[parentId] ?? [];
      return {
        ...prev,
        [activeUnivKey]: {
          ...univMap,
          [parentId]: list.filter((item) => item.id !== fuId),
        },
      };
    });
  };

  const nextRandomMockQuestion = () => {
    setIsTimerRunning(false);
    setSecondsLeft(60);
    setShowMockHint(false);
    if (allQuestions.length <= 1) return;
    let next = Math.floor(Math.random() * allQuestions.length);
    if (next === mockIndex) next = (mockIndex + 1) % allQuestions.length;
    setMockIndex(next);
  };

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '<br/>');

  const handlePrintSheet = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      const todayStr = new Date().toLocaleDateString('ja-JP');
      const univHeading = activeUniversity ? escapeHtml(activeUniversity) : '志望大学（未設定）';

      const qaHtml = allQuestions
        .map((q, idx) => {
          const numStr = String(idx + 1).padStart(2, '0');
          const userAns = (answers[q.id] || '').trim();
          const answerBlock = userAns
            ? '<div class="ans-area filled">' + escapeHtml(userAns) + '</div>'
            : '<div class="ans-area empty"><div class="ruled-line"></div><div class="ruled-line"></div></div>';

          const fuList = activeFollowUpsMap[q.id] ?? [];
          const fuHtml = fuList
            .map((fu) => {
              const fuAns = fu.answer.trim()
                ? '<div class="fu-ans">' + escapeHtml(fu.answer.trim()) + '</div>'
                : '<div class="fu-ans empty"><div class="ruled-line"></div></div>';
              return (
                '<div class="fu-block">' +
                  '<div class="fu-head"><span class="fu-badge">深掘り</span><span class="fu-title">' + escapeHtml(fu.question) + '</span></div>' +
                  fuAns +
                '</div>'
              );
            })
            .join('');

          return (
            '<div class="q-block">' +
              '<div class="q-head">' +
                '<span class="q-badge">Q' + numStr + '</span>' +
                '<span class="q-title">' + escapeHtml(q.question) + '</span>' +
              '</div>' +
              answerBlock +
              fuHtml +
            '</div>'
          );
        })
        .join('');

      const html =
        '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8" /><style>' +
        '* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }' +
        '@page { size: A4; margin: 10mm 11mm; }' +
        'body { font-family: "Hiragino Maru Gothic ProN", "Hiragino Sans", -apple-system, sans-serif; color: #334155; margin: 0; padding: 0; font-size: 10.5px; line-height: 1.55; background: #ffffff; }' +
        '.sheet { position: relative; border: 1px solid #dbe5e3; border-radius: 10px; background: #fdfefe; padding: 14px 18px 14px 36px; }' +
        '.margin-line { position: absolute; top: 0; bottom: 0; left: 24px; width: 1px; background: #e8d5d8; }' +
        '.holes { position: absolute; top: 36px; bottom: 36px; left: 7px; display: flex; flex-direction: column; justify-content: space-between; }' +
        '.hole { width: 10px; height: 10px; border-radius: 50%; background: #f1f5f9; border: 1px solid #cbd5e1; }' +
        '.header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1.5px solid #a7ccc5; padding-bottom: 8px; margin-bottom: 10px; }' +
        '.univ-label { font-size: 8.5px; font-weight: 700; letter-spacing: 0.14em; color: #6b9e95; margin-bottom: 2px; }' +
        '.univ-name { font-size: 18px; font-weight: 800; color: #1e293b; margin: 0; letter-spacing: 0.04em; }' +
        '.date-pill { font-size: 9px; font-weight: 600; color: #64748b; background: #f4f8f7; border: 1px solid #dce8e6; padding: 2px 9px; border-radius: 999px; }' +
        '.q-block { padding: 6px 2px 7px; border-bottom: 1px solid #edf2f2; page-break-inside: avoid; }' +
        '.q-block:last-child { border-bottom: none; padding-bottom: 0; }' +
        '.q-head { display: flex; align-items: center; gap: 7px; margin-bottom: 4px; }' +
        '.q-badge { display: inline-block; background: #eaf3f1; color: #467a71; border: 1px solid #c6ded9; font-size: 8.5px; font-weight: 800; padding: 1px 6px; border-radius: 999px; letter-spacing: 0.04em; flex-shrink: 0; }' +
        '.q-title { font-size: 11px; font-weight: 700; color: #1e293b; }' +
        '.ans-area { margin-left: 6px; padding: 4px 10px; border-left: 2px solid #cbe0dc; background: #f9fbfb; border-radius: 0 6px 6px 0; font-size: 10.5px; line-height: 1.65; color: #334155; }' +
        '.ans-area.empty { padding: 3px 10px; }' +
        '.fu-block { margin-left: 18px; margin-top: 5px; padding-left: 8px; border-left: 1.5px dashed #cbd5e1; }' +
        '.fu-head { display: flex; align-items: center; gap: 5px; margin-bottom: 2px; }' +
        '.fu-badge { font-size: 8px; font-weight: 700; color: #64748b; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 0px 5px; border-radius: 4px; flex-shrink: 0; }' +
        '.fu-title { font-size: 10px; font-weight: 700; color: #475569; }' +
        '.fu-ans { font-size: 10px; color: #334155; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 5px; padding: 3px 8px; }' +
        '.fu-ans.empty { padding: 2px 8px; }' +
        '.ruled-line { height: 16px; border-bottom: 1px dashed #dce6e5; }' +
        '.ruled-line:last-child { border-bottom: none; }' +
        '</style></head><body>' +
        '<div class="sheet">' +
          '<div class="margin-line"></div>' +
          '<div class="holes"><div class="hole"></div><div class="hole"></div><div class="hole"></div></div>' +
          '<div class="header">' +
            '<div><div class="univ-label">INTERVIEW NOTE</div><h1 class="univ-name">' + univHeading + '</h1></div>' +
            '<span class="date-pill">' + todayStr + '</span>' +
          '</div>' +
          qaHtml +
        '</div>' +
        '</body></html>';

      await Print.printAsync({ html });
    } catch (error) {
      Alert.alert('印刷できませんでした', getErrorMessage(error, '印刷プレビューを開けませんでした。'));
    } finally {
      setIsPrinting(false);
    }
  };

  const currentMock = allQuestions[mockIndex] ?? allQuestions[0];
  const currentMockAnswer = currentMock ? (answers[currentMock.id] || '').trim() : '';
  const currentMockFollowUps = currentMock ? (activeFollowUpsMap[currentMock.id] ?? []) : [];
  const isTimerDanger = secondsLeft <= 15;
  const timerColor = secondsLeft === 0 ? '#E11D48' : isTimerDanger ? '#D97706' : palette.accent;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={[styles.scroll, { backgroundColor: palette.background }]}
    >
      <PrepCard isDarkTheme={isDarkTheme} title="1問ランダム模擬面接（60秒タイマー）">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: palette.accentBackground }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: palette.accent }}>{currentMock?.category}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="timer-outline" size={18} color={timerColor} />
            <Text style={{ fontSize: 20, fontWeight: '800', color: timerColor, fontVariant: ['tabular-nums'] }}>
              {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}
            </Text>
          </View>
        </View>
        <View style={{ padding: 14, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.input, marginBottom: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', lineHeight: 22, color: palette.text }}>「{currentMock?.question}」</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => { if (secondsLeft === 0) setSecondsLeft(60); setIsTimerRunning((prev) => !prev); }}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 10, backgroundColor: isTimerRunning ? '#D97706' : '#2C6E6B' }}
          >
            <Ionicons name={isTimerRunning ? 'pause' : 'play'} size={16} color="#FFFFFF" />
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
              {isTimerRunning ? '一時停止' : secondsLeft === 0 ? 'もう一度60秒' : 'タイマー開始'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => { setIsTimerRunning(false); setSecondsLeft(60); }}
            style={{ paddingHorizontal: 14, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.input, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: palette.muted }}>リセット</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={nextRandomMockQuestion}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: palette.accent, backgroundColor: palette.accentBackground }}
          >
            <Ionicons name="shuffle" size={16} color={palette.accent} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: palette.accent }}>次の質問</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setShowMockHint((prev) => !prev)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 6 }}
        >
          <Ionicons name={showMockHint ? 'eye-off-outline' : 'eye-outline'} size={15} color={palette.accent} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: palette.accent }}>
            {showMockHint ? 'カンペ・深掘り質問を隠す' : '自分の回答メモ・深掘り質問を見る'}
          </Text>
        </TouchableOpacity>
        {showMockHint && currentMock && (
          <View style={{ marginTop: 8, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.input, gap: 8 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: palette.accent }}>
              自分の回答メモ{activeUniversity ? `（${activeUniversity}）` : ''}：
            </Text>
            <Text style={{ fontSize: 13, lineHeight: 19, color: palette.text }}>
              {currentMockAnswer || '（まだ下の質問欄に回答が入力されていません）'}
            </Text>
            {currentMockFollowUps.length > 0 && (
              <View style={{ marginTop: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: palette.border, gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: palette.accent }}>想定される深掘り質問：</Text>
                {currentMockFollowUps.map((fu) => (
                  <View key={fu.id} style={{ paddingLeft: 8, borderLeftWidth: 2, borderLeftColor: palette.accent }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.text }}>・{fu.question}</Text>
                    {fu.answer.trim().length > 0 && (
                      <Text style={{ fontSize: 12, color: palette.muted, marginTop: 2 }}>→ {fu.answer}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </PrepCard>

      <PrepCard isDarkTheme={isDarkTheme} title="面接質問ノート＆回答作成">
        {/* 志望大学タブ */}
        {preferredUniversities.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6, marginBottom: 12 }}
          >
            {preferredUniversities.map(({ university, rank }, idx) => {
              const isSelected = idx === safeUnivIdx;
              return (
                <TouchableOpacity
                  key={rank + '-' + university}
                  accessibilityRole="button"
                  onPress={() => setSelectedUnivIndex(idx)}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: isSelected ? palette.accent : palette.border,
                    backgroundColor: isSelected ? palette.accentBackground : palette.input,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: isSelected ? palette.accent : palette.muted }}>
                    第{rank}希望：{university}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* 進捗サマリーバー */}
        <View
          style={{
            padding: 11,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: palette.border,
            backgroundColor: palette.input,
            marginBottom: 12,
            gap: 7,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: palette.text }}>
              回答作成の進捗：{answeredCount} / {allQuestions.length} 問
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '800', color: palette.accent }}>{progressRatio}%</Text>
          </View>
          <View style={{ height: 6, borderRadius: 999, backgroundColor: palette.border, overflow: 'hidden' }}>
            <View
              style={{
                width: `${progressRatio}%`,
                height: '100%',
                borderRadius: 999,
                backgroundColor: '#2C6E6B',
              }}
            />
          </View>
        </View>

        {/* 操作ツールバー（質問追加・並び替え・印刷） */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              setIsReorderMode(false);
              setIsAddingQuestion((prev) => !prev);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 8,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: isAddingQuestion ? palette.accent : palette.border,
              backgroundColor: isAddingQuestion ? palette.accentBackground : palette.input,
            }}
          >
            <Ionicons name="add-circle-outline" size={15} color={palette.accent} />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: palette.accent }}>質問追加</Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              setIsAddingQuestion(false);
              setExpandedQuestion(null);
              setIsReorderMode((prev) => !prev);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 8,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: isReorderMode ? '#D97706' : palette.border,
              backgroundColor: isReorderMode ? 'rgba(217, 119, 6, 0.14)' : palette.input,
            }}
          >
            <Ionicons name="swap-vertical-outline" size={15} color={isReorderMode ? '#F59E0B' : palette.muted} />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: isReorderMode ? '#F59E0B' : palette.muted }}>
              {isReorderMode ? '並び替え完了' : '順番変更'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            disabled={isPrinting}
            onPress={() => void handlePrintSheet()}
            style={{
              marginLeft: 'auto',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: '#2C6E6B',
            }}
          >
            <Ionicons name="print-outline" size={15} color="#FFFFFF" />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' }}>
              {isPrinting ? '準備中...' : '印刷ノート'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* オリジナル質問の追加フォーム（上部にも即座に表示） */}
        {isAddingQuestion && (
          <View
            style={{
              marginBottom: 12,
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: palette.accent,
              backgroundColor: palette.input,
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.accent }}>
              オリジナル質問を追加
            </Text>
            <TextInput
              autoFocus
              maxLength={200}
              onChangeText={setNewQuestionText}
              placeholder="例：サークルや部活動で学んだことは何ですか？"
              placeholderTextColor="#94A3B8"
              style={[
                styles.noteInput,
                { backgroundColor: palette.background, borderColor: palette.border, color: palette.text, minHeight: 44 },
              ]}
              value={newQuestionText}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setIsAddingQuestion(false);
                  setNewQuestionText('');
                }}
                style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
              >
                <Text style={{ fontSize: 12, color: palette.muted }}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={handleAddCustomQuestion}
                style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8, backgroundColor: '#2C6E6B' }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>追加する</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {isReorderMode && (
          <View
            style={{
              marginBottom: 10,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: 'rgba(217, 119, 6, 0.12)',
              borderWidth: 1,
              borderColor: 'rgba(217, 119, 6, 0.35)',
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#F59E0B' }}>
              右側の ↑ ↓ ボタンで質問の順番を入れ替えられます。終わったら「並び替え完了」を押してください。
            </Text>
          </View>
        )}

        {/* 質問リスト */}
        <View style={{ gap: 10 }}>
          {allQuestions.map((question, qIndex) => {
            const isExpanded = !isReorderMode && expandedQuestion === question.id;
            const savedAnswer = answers[question.id] ?? '';
            const charCount = savedAnswer.trim().length;
            const estSeconds = Math.round(charCount / 5);
            const followUps = activeFollowUpsMap[question.id] ?? [];
            const hasContent = charCount > 0 || followUps.length > 0;

            return (
              <View
                key={question.id}
                style={[
                  styles.questionCard,
                  {
                    borderColor: isExpanded ? palette.accent : hasContent ? 'rgba(45, 212, 191, 0.35)' : palette.border,
                    backgroundColor: palette.input,
                  },
                ]}
              >
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                  activeOpacity={isReorderMode ? 1 : 0.7}
                  onPress={() => {
                    if (isReorderMode) return;
                    setExpandedQuestion(isExpanded ? null : question.id);
                  }}
                  style={[styles.questionButton, { paddingVertical: 13, paddingHorizontal: 14 }]}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    {/* 上段：Q番号バッジ + カテゴリ */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 5 }}>
                      <View
                        style={{
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          borderRadius: 6,
                          backgroundColor: hasContent ? '#2C6E6B' : palette.accentBackground,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '800',
                            color: hasContent ? '#FFFFFF' : palette.accent,
                          }}
                        >
                          Q{String(qIndex + 1).padStart(2, '0')}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: palette.muted }}>
                        {question.category}
                      </Text>
                    </View>

                    {/* 中段：質問文（広々と読みやすく表示） */}
                    <Text style={[styles.questionText, { color: palette.text, fontSize: 14.5, lineHeight: 21 }]}>
                      {question.question}
                    </Text>

                    {/* 下段：ステータスバッジ（回答済・深掘り件数） */}
                    {hasContent && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
                        {charCount > 0 && (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 3,
                              paddingHorizontal: 8,
                              paddingVertical: 2.5,
                              borderRadius: 999,
                              backgroundColor: palette.accentBackground,
                            }}
                          >
                            <Ionicons name="checkmark-circle" size={12} color={palette.accent} />
                            <Text style={{ fontSize: 10.5, fontWeight: '700', color: palette.accent }}>
                              回答済（{charCount}字・約{estSeconds}秒）
                            </Text>
                          </View>
                        )}
                        {followUps.length > 0 && (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 3,
                              paddingHorizontal: 8,
                              paddingVertical: 2.5,
                              borderRadius: 999,
                              backgroundColor: 'rgba(148, 163, 184, 0.14)',
                            }}
                          >
                            <Ionicons name="git-branch-outline" size={11} color={palette.muted} />
                            <Text style={{ fontSize: 10.5, fontWeight: '700', color: palette.muted }}>
                              深掘り {followUps.length}問
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </View>

                  {/* 右端：通常時は開閉アイコン、並び替えモード時のみ ↑↓ ボタン */}
                  {isReorderMode ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={qIndex === 0}
                        onPress={() => moveQuestion(qIndex, -1)}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: palette.border,
                          backgroundColor: palette.background,
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: qIndex === 0 ? 0.25 : 1,
                        }}
                      >
                        <Ionicons name="chevron-up" size={18} color={palette.text} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={qIndex === allQuestions.length - 1}
                        onPress={() => moveQuestion(qIndex, 1)}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: palette.border,
                          backgroundColor: palette.background,
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: qIndex === allQuestions.length - 1 ? 0.25 : 1,
                        }}
                      >
                        <Ionicons name="chevron-down" size={18} color={palette.text} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 999,
                        backgroundColor: isExpanded ? palette.accentBackground : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={isExpanded ? palette.accent : palette.muted}
                      />
                    </View>
                  )}
                </TouchableOpacity>

                {/* アコーディオン展開時の詳細エリア */}
                {isExpanded && (
                  <View style={[styles.questionDetails, { borderTopColor: palette.border, backgroundColor: palette.background }]}>
                    {/* 1. 自分の回答入力 */}
                    <InfoLabel isDarkTheme={isDarkTheme} label="1. 自分の回答メモ（印刷ノートに反映）">
                      <TextInput
                        editable={isAnswersLoaded}
                        maxLength={800}
                        multiline
                        onChangeText={(val) => updateAnswer(question.id, val)}
                        placeholder="結論ファーストで本番話す内容をメモ（約300字＝1分目安）"
                        placeholderTextColor="#94A3B8"
                        style={[
                          styles.noteInput,
                          { backgroundColor: palette.input, borderColor: palette.border, color: palette.text, minHeight: 96 },
                        ]}
                        textAlignVertical="top"
                        value={savedAnswer}
                      />
                      <Text style={{ fontSize: 11, color: palette.muted, textAlign: 'right', marginTop: 4 }}>
                        現在 {charCount}字（話す目安：約{estSeconds}秒）
                      </Text>
                    </InfoLabel>

                    {/* 2. 深掘り質問セクション */}
                    <View style={{ marginTop: 4, paddingTop: 12, borderTopWidth: 1, borderTopColor: palette.border }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <View>
                          <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.accent }}>
                            2. 深掘り質問（面接官の追加質問対策）
                          </Text>
                          <Text style={{ fontSize: 10.5, color: palette.muted, marginTop: 1 }}>
                            「なぜ？」「具体的には？」など続けて聞かれそうな質問を登録
                          </Text>
                        </View>
                        <TouchableOpacity
                          accessibilityRole="button"
                          onPress={() => {
                            if (addingFollowUpForId === question.id) {
                              setAddingFollowUpForId(null);
                            } else {
                              setAddingFollowUpForId(question.id);
                              setNewFollowUpQ('');
                              setNewFollowUpA('');
                            }
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 3,
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            backgroundColor: '#2C6E6B',
                          }}
                        >
                          <Ionicons name="add" size={14} color="#FFFFFF" />
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' }}>追加</Text>
                        </TouchableOpacity>
                      </View>

                      {addingFollowUpForId === question.id && (
                        <View
                          style={{
                            padding: 11,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: palette.accent,
                            backgroundColor: palette.input,
                            marginBottom: 10,
                            gap: 8,
                          }}
                        >
                          <TextInput
                            autoFocus
                            maxLength={200}
                            onChangeText={setNewFollowUpQ}
                            placeholder="深掘り質問（例：なぜそのテーマに興味を持ったのですか？）"
                            placeholderTextColor="#94A3B8"
                            style={[
                              styles.noteInput,
                              { backgroundColor: palette.background, borderColor: palette.border, color: palette.text, minHeight: 42 },
                            ]}
                            value={newFollowUpQ}
                          />
                          <TextInput
                            maxLength={500}
                            multiline
                            onChangeText={setNewFollowUpA}
                            placeholder="深掘りに対する回答メモ（あとから入力でもOK）"
                            placeholderTextColor="#94A3B8"
                            style={[
                              styles.noteInput,
                              { backgroundColor: palette.background, borderColor: palette.border, color: palette.text, minHeight: 64 },
                            ]}
                            textAlignVertical="top"
                            value={newFollowUpA}
                          />
                          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                            <TouchableOpacity
                              accessibilityRole="button"
                              onPress={() => setAddingFollowUpForId(null)}
                              style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
                            >
                              <Text style={{ fontSize: 12, color: palette.muted }}>キャンセル</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              accessibilityRole="button"
                              onPress={() => handleAddFollowUp(question.id)}
                              style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: '#2C6E6B' }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>保存する</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}

                      {followUps.length === 0 && addingFollowUpForId !== question.id && (
                        <Text style={{ fontSize: 11.5, color: palette.muted, fontStyle: 'italic', marginBottom: 4 }}>
                          まだ深掘り質問は登録されていません。
                        </Text>
                      )}

                      {followUps.map((fu, fuIdx) => (
                        <View
                          key={fu.id}
                          style={{
                            marginBottom: 8,
                            padding: 10,
                            borderRadius: 10,
                            borderLeftWidth: 3,
                            borderLeftColor: palette.accent,
                            borderWidth: 1,
                            borderColor: palette.border,
                            backgroundColor: palette.input,
                            gap: 6,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.text, flex: 1 }}>
                              深掘り{fuIdx + 1}：{fu.question}
                            </Text>
                            <TouchableOpacity
                              accessibilityRole="button"
                              onPress={() => handleDeleteFollowUp(question.id, fu.id)}
                              style={{ padding: 4 }}
                            >
                              <Ionicons name="trash-outline" size={15} color="#E11D48" />
                            </TouchableOpacity>
                          </View>
                          <TextInput
                            maxLength={500}
                            multiline
                            onChangeText={(text) => handleUpdateFollowUpAnswer(question.id, fu.id, text)}
                            placeholder="この深掘り質問への回答を入力"
                            placeholderTextColor="#94A3B8"
                            style={[
                              styles.noteInput,
                              { backgroundColor: palette.background, borderColor: palette.border, color: palette.text, minHeight: 56 },
                            ]}
                            textAlignVertical="top"
                            value={fu.answer}
                          />
                        </View>
                      ))}
                    </View>

                    {/* 3. 回答のヒント・構成ガイド */}
                    <View
                      style={{
                        marginTop: 6,
                        padding: 11,
                        borderRadius: 10,
                        backgroundColor: palette.input,
                        borderWidth: 1,
                        borderColor: palette.border,
                        gap: 8,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: palette.accent }}>
                        回答の組み立てヒント
                      </Text>
                      <Text style={[styles.bodyText, { color: palette.muted, fontSize: 12 }]}>
                        狙い：{question.intent}
                      </Text>
                      <View style={styles.bulletList}>
                        {question.framework.map((step, index) => (
                          <Text key={question.id + '-step-' + index} style={[styles.bodyText, { color: palette.text, fontSize: 12.5 }]}>
                            {index + 1}. {step}
                          </Text>
                        ))}
                      </View>
                      <Text style={[styles.bodyText, { color: '#F87171', fontSize: 12 }]}>
                        NG例：{question.ng}
                      </Text>
                    </View>

                    {question.isCustom && (
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => handleDeleteCustomQuestion(question.id)}
                        style={{
                          marginTop: 8,
                          paddingVertical: 9,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: '#E11D48',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#E11D48' }}>
                          このオリジナル質問を削除する
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </PrepCard>

      <PrepCard isDarkTheme={isDarkTheme} title="志望校ごとの準備メモ">
        <Text style={[styles.helperText, { color: palette.muted }]}>
          志望動機と研究室キーワードを端末内に保存します。
        </Text>
        {preferredUniversities.length === 0 ? (
          <View style={styles.emptyNotes}>
            <Text style={[styles.bodyText, { color: palette.muted }]}>マイページで志望校を登録すると、大学ごとのメモを作成できます。</Text>
            <TouchableOpacity accessibilityRole="button" onPress={onOpenMyPage} style={[styles.actionButton, { backgroundColor: palette.accent }]}>
              <Text style={styles.actionButtonText}>マイページで志望校を登録</Text>
            </TouchableOpacity>
          </View>
        ) : preferredUniversities.map(({ university, rank }) => (
          <View key={rank + '-' + university} style={[styles.universityNoteCard, { borderColor: palette.border }]}>
            <Text style={[styles.noteUniversity, { color: palette.text }]}>第{rank}希望 {university}</Text>
            <Text style={[styles.inputLabel, { color: palette.muted }]}>志望動機メモ</Text>
            <TextInput
              accessibilityLabel={university + 'の志望動機メモ'}
              editable={isNotesLoaded}
              maxLength={600}
              multiline
              onChangeText={(value) => updateNote(university, 'motivation', value)}
              placeholder="高専での経験と、本学で学びたいことをつなげる"
              placeholderTextColor="#94A3B8"
              style={[styles.noteInput, { backgroundColor: palette.input, borderColor: palette.border, color: palette.text }]}
              textAlignVertical="top"
              value={notes[university]?.motivation ?? ''}
            />
            <Text style={[styles.inputLabel, { color: palette.muted }]}>研究室・キーワード</Text>
            <TextInput
              accessibilityLabel={university + 'で研究したい内容のメモ'}
              editable={isNotesLoaded}
              maxLength={400}
              multiline
              onChangeText={(value) => updateNote(university, 'research', value)}
              placeholder="研究室名、教員名、興味のある技術・テーマなど"
              placeholderTextColor="#94A3B8"
              style={[styles.noteInput, { backgroundColor: palette.input, borderColor: palette.border, color: palette.text }]}
              textAlignVertical="top"
              value={notes[university]?.research ?? ''}
            />
          </View>
        ))}
      </PrepCard>

      <Checklist
        helper="入室ノック・1分300字スピーチ・持ち物など本番直前の最終確認です。"
        isDarkTheme={isDarkTheme}
        items={interviewChecklistItems}
        storageKey={INTERVIEW_CHECKLIST_KEY}
        title="面接直前チェックリスト"
      />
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
