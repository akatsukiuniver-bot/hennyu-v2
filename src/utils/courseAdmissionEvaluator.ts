export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'E';
export type UniTier = 'S' | 'A_PLUS' | 'A' | 'B' | 'C';
export type EnglishPolicy =
  | 'TOEIC_REQUIRED'
  | 'WRITTEN_ENGLISH'
  | 'NEW_ORAL_SCREENING'
  | 'NO_ENGLISH_EXAM';

export interface CourseExamRule {
  university: string;
  courseKeyword: string;          // kosenTransferCatalog のプログラム名に部分一致するキー
  capacityInfo?: string;          // 募集要項に記載された公式の募集人員のみ記載
  difficultyOffset?: number;      // 合格ライン補正（+で難化, -で易化）
  englishPolicyOverride?: EnglishPolicy;
  toeicFullScoreCap?: number;     // 茨城700, 岐阜730, 室蘭500などの頭打ち満点ライン
  minToeicForA?: number;          // A判定に必要な最低TOEICライン
  toeflRequired?: boolean;        // 京大情報などTOEFL必須コース
  portfolioRequired?: boolean;    // 建築・デザイン系
  weightsOverride?: {
    toeic: number;
    rank: number;
    average: number;
    hours: number;
  };
  courseNote: string;
}

/** 公式募集要項の確定事実に基づくコース別ルール一覧 */
export const COURSE_SPECIFIC_RULES: CourseExamRule[] = [
    // ================= 第3弾：電通大・千葉大・大阪公立大・京都工芸繊維大 =================
  {
    university: '電気通信大学',
    courseKeyword: 'Ⅰ類',
    capacityInfo: '募集人員 9名（うち推薦半数程度）',
    difficultyOffset: 3.5,
    minToeicForA: 760,
    courseNote: '募集人員 9名（推薦半数程度）｜一般：TOEIC＋数学・理科／推薦：口頭試問',
  },
  {
    university: '電気通信大学',
    courseKeyword: 'Ⅱ類',
    capacityInfo: '募集人員 10名（うち推薦半数程度）',
    difficultyOffset: 2.0,
    minToeicForA: 730,
    courseNote: '募集人員 10名（推薦半数程度）｜一般：TOEIC＋数学・理科／推薦：口頭試問',
  },
  {
    university: '電気通信大学',
    courseKeyword: 'Ⅲ類',
    capacityInfo: '募集人員 10名（うち推薦半数程度）',
    difficultyOffset: 2.0,
    minToeicForA: 730,
    courseNote: '募集人員 10名（推薦半数程度）｜一般：TOEIC＋数学・理科／推薦：口頭試問',
  },
  {
    university: '千葉大学',
    courseKeyword: '工学部',
    capacityInfo: '募集人員 52名（8コース計）',
    difficultyOffset: 1.5,
    courseNote: '募集人員 52名（全コース合計）｜推薦(学校・自己)＋口頭試問・面接重視',
  },
  {
    university: '千葉大学',
    courseKeyword: '情報・データサイエンス学部',
    capacityInfo: '募集人員 8名',
    difficultyOffset: 3.5,
    courseNote: '募集人員 8名｜TOEIC等＋専門・面接',
  },
  {
    university: '大阪公立大学',
    courseKeyword: '建築学科',
    capacityInfo: '募集人員 1名（2年次編入）',
    difficultyOffset: 3.0,
    englishPolicyOverride: 'NO_ENGLISH_EXAM',
    portfolioRequired: true,
    weightsOverride: { toeic: 0.0, rank: 0.25, average: 0.25, hours: 0.50 },
    courseNote: '2年次編入・募集人員 1名｜小論文＋面接（英語外部試験提出不要）',
  },
  {
    university: '大阪公立大学',
    courseKeyword: '航空宇宙工学科',
    capacityInfo: '募集人員 1名',
    difficultyOffset: 3.5,
    courseNote: '募集人員 1名（狭き門）｜専門筆記＋TOEIC/TOEFL＋面接',
  },
  {
    university: '大阪公立大学',
    courseKeyword: '海洋システム工学科',
    capacityInfo: '募集人員 3名',
    difficultyOffset: 1.0,
    courseNote: '募集人員 3名｜専門筆記＋TOEIC/TOEFL＋面接',
  },
  {
    university: '大阪公立大学',
    courseKeyword: '機械工学科',
    capacityInfo: '募集人員 4名',
    difficultyOffset: 2.0,
    courseNote: '募集人員 4名｜専門筆記＋TOEIC/TOEFL＋面接',
  },
  {
    university: '大阪公立大学',
    courseKeyword: '工学部',
    capacityInfo: '11学科合計 39名',
    difficultyOffset: 1.5,
    courseNote: '工学部11学科合計 39名（建築2年次1名除く）｜専門筆記＋TOEIC/TOEFL＋面接',
  },
  {
    university: '京都工芸繊維大学',
    courseKeyword: '応用生物学課程',
    capacityInfo: '一般3名＋地域創生1名',
    difficultyOffset: 0.5,
    courseNote: '一般3名＋地域創生1名（推薦若干名）｜TOEIC(÷9.9)＋専門筆記',
  },
  {
    university: '京都工芸繊維大学',
    courseKeyword: '応用化学課程',
    capacityInfo: '一般12名＋地域創生1名',
    difficultyOffset: 1.0,
    courseNote: '一般12名＋地域創生1名（推薦若干名）｜TOEIC(÷9.9)＋専門筆記',
  },
  {
    university: '京都工芸繊維大学',
    courseKeyword: '電子システム工学課程',
    capacityInfo: '設計工学域3課程計 一般17名＋地域2名',
    difficultyOffset: 2.0,
    courseNote: '設計工学域3課程合計 一般17名＋地域2名｜TOEIC(÷9.9)＋数学・専門筆記',
  },
  {
    university: '京都工芸繊維大学',
    courseKeyword: '情報工学課程',
    capacityInfo: '設計工学域3課程計 一般17名＋地域2名',
    difficultyOffset: 3.0,
    courseNote: '設計工学域3課程合計 一般17名＋地域2名｜TOEIC(÷9.9)＋数学・専門筆記',
  },
  {
    university: '京都工芸繊維大学',
    courseKeyword: '機械工学課程',
    capacityInfo: '設計工学域3課程計 一般17名＋地域2名',
    difficultyOffset: 2.0,
    courseNote: '設計工学域3課程合計 一般17名＋地域2名｜TOEIC(÷9.9)＋数学・専門筆記',
  },
  {
    university: '京都工芸繊維大学',
    courseKeyword: 'デザイン・建築学課程',
    capacityInfo: '一般13名＋地域創生1名',
    difficultyOffset: 1.5,
    portfolioRequired: true,
    courseNote: '一般13名＋地域創生1名（推薦若干名）｜TOEIC(÷9.9)＋専門筆記',
  },
  
    // ================= 第5弾：豊橋技科大・横浜国立大・東京都立大 =================
  {
    university: '豊橋技術科学大学',
    courseKeyword: '情報・知能工学課程',
    capacityInfo: '推薦40名・学力40名（計80名）',
    difficultyOffset: -1.0,
    courseNote: '推薦40名・学力40名｜推薦：口頭試問中心／学力：英語・応用数学・専門',
  },
  {
    university: '豊橋技術科学大学',
    courseKeyword: '応用化学・生命工学課程',
    capacityInfo: '計25名（推薦・学力）',
    difficultyOffset: -2.0,
    courseNote: '募集人員25名｜推薦：口頭試問中心／学力：英語・応用数学・専門',
  },
  {
    university: '豊橋技術科学大学',
    courseKeyword: '工学部',
    capacityInfo: '全5課程計 360名（推薦179・学力181）',
    difficultyOffset: -1.5,
    courseNote: '全5課程計360名｜推薦：口頭試問中心／学力：英語・応用数学・専門',
  },
  {
    university: '横浜国立大学',
    courseKeyword: '建築学科',
    capacityInfo: '募集人員 2名（2年次編入）',
    difficultyOffset: 2.5,
    portfolioRequired: true,
    courseNote: '2年次編入・募集人員2名｜TOEIC等＋専門/実技・面接',
  },
  {
    university: '横浜国立大学',
    courseKeyword: '理工学部',
    capacityInfo: '各EP 若干名',
    difficultyOffset: 2.0,
    courseNote: '募集人員 各EP若干名｜TOEIC/TOEFL必須＋数学・物理/専門筆記',
  },
  {
    university: '東京都立大学',
    courseKeyword: '情報科学科',
    capacityInfo: '募集人員 2名',
    difficultyOffset: 3.0,
    courseNote: '募集人員 2名｜外部英語スコア提出のみ＋数学・専門筆記＋面接',
  },
  {
    university: '東京都立大学',
    courseKeyword: '電気電子工学科',
    capacityInfo: '募集人員 2名',
    difficultyOffset: 2.0,
    courseNote: '募集人員 2名｜外部英語スコア提出のみ＋数学・専門筆記＋面接',
  },
  {
    university: '東京都立大学',
    courseKeyword: '機械システム工学科',
    capacityInfo: '知能機械2名・生体機械2名',
    difficultyOffset: 2.0,
    courseNote: '知能機械2名・生体機械2名｜外部英語スコア提出のみ＋専門筆記＋面接',
  },
  {
    university: '東京都立大学',
    courseKeyword: 'システムデザイン学部',
    capacityInfo: '学科別 2名〜若干名',
    difficultyOffset: 1.5,
    courseNote: '外部英語スコア提出のみ（当日英語筆記なし）＋専門筆記＋面接',
  },
    // ================= 第6弾：信州大・新潟大・静岡大・三重大・熊本大・埼玉大 =================
  {
    university: '埼玉大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC公開テスト提出必須＋数学・専門筆記＋面接（定員は公式要項参照）',
  },
  {
    university: '三重大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC公開テスト提出必須＋数学・専門筆記＋面接（定員は公式要項参照）',
  },
  {
    university: '新潟大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.5,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：英語・数学・専門筆記＋面接型（定員は公式要項参照）',
  },
  {
    university: '静岡大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.5,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：英語・数学・専門筆記＋面接型（定員は公式要項参照）',
  },
  {
    university: '熊本大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.5,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：学科別英語・数学・専門筆記＋面接型（定員は公式要項参照）',
  },
    // ================= 第7弾：徳島大・香川大・愛媛大・高知大・宇都宮大・群馬大 =================
  {
    university: '徳島大学',
    courseKeyword: '理工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC公開テストスコア提出＋数学・専門筆記/口頭試問（定員は公式要項参照）',
  },
  {
    university: '香川大学',
    courseKeyword: '創造工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：推薦(口頭試問中心)／一般(TOEIC提出＋専門・面接)（定員は公式要項参照）',
  },
  {
    university: '愛媛大学',
    courseKeyword: '工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC公開テストスコア提出＋専門筆記・面接（定員は公式要項参照）',
  },
  {
    university: '高知大学',
    courseKeyword: '理工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：外部英語スコアまたは学科別筆記＋専門・面接（定員は公式要項参照）',
  },
  {
    university: '宇都宮大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC公開テストスコア提出＋数学・専門筆記・面接（定員は公式要項参照）',
  },
  {
    university: '群馬大学',
    courseKeyword: '理工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEICスコア提出＋専門筆記・面接（定員は公式要項参照）',
  },
    // ================= 第8弾：弘前大・岩手大・秋田大・山形大・福島大・富山大・福井大・山梨大 =================
  {
    university: '弘前大学',
    courseKeyword: '理工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：推薦(口頭試問中心)／一般(独自英語筆記＋数学・専門・面接)（定員は公式要項参照）',
  },
  {
    university: '岩手大学',
    courseKeyword: '理工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC公開テストスコア提出＋数学・専門筆記・面接（定員は公式要項参照）',
  },
  {
    university: '秋田大学',
    courseKeyword: '総合環境理工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC公開テストスコア提出＋専門筆記・面接（定員は公式要項参照）',
  },
  {
    university: '山形大学',
    courseKeyword: '工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：推薦(口頭試問中心)／一般(TOEIC提出＋専門筆記・面接)（定員は公式要項参照）',
  },
  {
    university: '福島大学',
    courseKeyword: '理工学群',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEICスコア提出＋専門筆記・面接（定員は公式要項参照）',
  },
  {
    university: '富山大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC(公開)/TOEFL提出＋数学・専門筆記・面接（定員は公式要項参照）',
  },
  {
    university: '福井大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：独自英語筆記＋数学・専門筆記・面接（定員は公式要項参照）',
  },
  {
    university: '山梨大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：独自英語筆記＋数学・専門筆記・面接（定員は公式要項参照）',
  },
    // ================= 第9弾：中国・九州国立大・お茶の水女子大・私立7校 =================
  {
    university: '山口大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：推薦(口頭試問中心)／一般(TOEIC提出＋数学・専門筆記・面接)（定員は公式要項参照）',
  },
  {
    university: '佐賀大学',
    courseKeyword: '理工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：推薦(面接・口頭試問中心)／一般(TOEIC等＋専門筆記・面接)（定員は公式要項参照）',
  },
  {
    university: '長崎大学',
    courseKeyword: '経済学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：外部英語スコア提出＋小論文・面接型（定員は公式要項参照）',
  },
  {
    university: '大分大学',
    courseKeyword: '理工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：推薦(面接・口頭試問中心)／一般(TOEIC等＋専門筆記・面接)（定員は公式要項参照）',
  },
  {
    university: '宮崎大学',
    courseKeyword: '工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：推薦(面接・口頭試問中心)／一般(TOEIC等＋専門筆記・面接)（定員は公式要項参照）',
  },
  {
    university: '鹿児島大学',
    courseKeyword: '工学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：プログラム別の英語要件・専門筆記＋面接型（定員は公式要項参照）',
  },
  {
    university: '琉球大学',
    courseKeyword: '工学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：推薦(面接・口頭試問中心)／一般(TOEIC等＋専門筆記・面接)（定員は公式要項参照）',
  },
  {
    university: 'お茶の水女子大学',
    courseKeyword: '',
    difficultyOffset: 2.5,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：独自英語筆記＋数学・専門筆記＋口述試験型（定員は公式要項参照）',
  },
  {
    university: '早稲田大学',
    courseKeyword: '',
    difficultyOffset: 4.5,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：独自英語筆記＋数学・理科専門筆記＋面接型（定員は公式要項参照）',
  },
  {
    university: '立命館大学',
    courseKeyword: '理工学部',
    difficultyOffset: 1.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：一般(独自英語筆記＋数学・専門)／高専推薦(書類・面接)（定員は公式要項参照）',
  },
  {
    university: '千葉工業大学',
    courseKeyword: '',
    difficultyOffset: -2.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '私立枠：高専推薦(書類・面接)／一般(基礎学力・面接)（定員は公式要項参照）',
  },
  {
    university: '東京都市大学',
    courseKeyword: '',
    difficultyOffset: -1.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '私立枠：高専推薦(書類・面接)／一般(基礎学力・面接)（定員は公式要項参照）',
  },
  {
    university: '金沢工業大学',
    courseKeyword: '',
    difficultyOffset: -2.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '私立枠：高専推薦(書類・面接)／一般(基礎学力・面接)（定員は公式要項参照）',
  },
  {
    university: '近畿大学',
    courseKeyword: '',
    difficultyOffset: -1.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '私立枠：高専推薦(書類・面接)／一般(基礎学力・面接)（定員は公式要項参照）',
  },
  // ================= 筑波大学（公式募集要項：1 募集人員に基づく） =================
  {
    university: '筑波大学',
    courseKeyword: '工学システム学類',
    capacityInfo: '募集人員 5名',
    difficultyOffset: 6.5,
    minToeicForA: 790,
    weightsOverride: { toeic: 0.28, rank: 0.18, average: 0.16, hours: 0.38 },
    courseNote: '募集人員 5名｜TOEIC＋数学・物理筆記のみ（面接なし）',
  },
  {
    university: '筑波大学',
    courseKeyword: '応用理工学類',
    capacityInfo: '募集人員 10名',
    difficultyOffset: 3.0,
    minToeicForA: 760,
    courseNote: '募集人員 10名｜TOEIC＋数学＋物理/化学選択（工学システム学類より枠あり）',
  },
  {
    university: '筑波大学',
    courseKeyword: '情報科学類',
    capacityInfo: '募集人員 14名',
    difficultyOffset: 5.5,
    minToeicForA: 800,
    courseNote: '募集人員 14名｜TOEIC＋数学・情報基礎筆記のみ（面接なし）',
  },
  {
    university: '筑波大学',
    courseKeyword: '情報メディア創成学類',
    capacityInfo: '募集人員 14名',
    difficultyOffset: 4.5,
    minToeicForA: 780,
    courseNote: '募集人員 14名｜TOEIC＋数学・情報基礎筆記のみ（面接なし）',
  },
  {
    university: '筑波大学',
    courseKeyword: '社会工学類',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 0.5,
    courseNote: '募集人員 若干名｜TOEIC＋数学/小論文型',
  },
  {
    university: '筑波大学',
    courseKeyword: '生物資源学類',
    capacityInfo: '募集人員 10名',
    difficultyOffset: 0.0,
    courseNote: '募集人員 10名｜TOEIC＋専門・面接',
  },
  {
    university: '筑波大学',
    courseKeyword: '数学類',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 3.5,
    courseNote: '募集人員 若干名｜TOEIC＋数学専門筆記重視',
  },
  {
    university: '筑波大学',
    courseKeyword: '物理学類',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 3.0,
    courseNote: '募集人員 若干名｜TOEIC＋数学・物理学専門筆記重視',
  },
  {
    university: '筑波大学',
    courseKeyword: '化学類',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 2.5,
    courseNote: '募集人員 若干名｜TOEIC＋化学専門筆記重視',
  },
  {
    university: '筑波大学',
    courseKeyword: '生物学類',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 2.0,
    courseNote: '募集人員 若干名｜TOEIC＋生物学専門筆記重視',
  },
  {
    university: '筑波大学',
    courseKeyword: '地球学類',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 1.5,
    courseNote: '募集人員 若干名｜TOEIC＋地球科学専門・面接重視',
  },

  // ================= 岡山大学（学科・系ごとに英語要件が異なる） =================
  {
    university: '岡山大学',
    courseKeyword: '機械システム系',
    difficultyOffset: 0.5,
    englishPolicyOverride: 'NO_ENGLISH_EXAM',
    weightsOverride: { toeic: 0.0, rank: 0.24, average: 0.22, hours: 0.54 },
    courseNote: '要項：TOEIC提出不要・英語試験なし（数学・物理・専門＋面接重視）',
  },
  {
    university: '岡山大学',
    courseKeyword: '環境・社会基盤系',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'NO_ENGLISH_EXAM',
    weightsOverride: { toeic: 0.0, rank: 0.26, average: 0.24, hours: 0.50 },
    courseNote: '要項：TOEIC提出不要・英語試験なし（数学・専門＋面接重視）',
  },
  {
    university: '岡山大学',
    courseKeyword: '情報・電気・数理・データサイエンス系',
    difficultyOffset: 2.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC/TOEFLスコア提出必須＋数学・専門筆記（当日英語筆記なし）',
  },
  {
    university: '岡山大学',
    courseKeyword: '化学・生命系',
    difficultyOffset: 1.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEIC/TOEFLスコア提出必須＋専門筆記（当日英語筆記なし）',
  },
  {
    university: '岡山大学',
    courseKeyword: '理学部',
    difficultyOffset: 1.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：理学部は当日英語筆記＋専門筆記・面接型',
  },

  // ================= 広島大学（類ごとに英語要件が異なる） =================
  {
    university: '広島大学',
    courseKeyword: '第一類',
    difficultyOffset: 0.5,
    englishPolicyOverride: 'NO_ENGLISH_EXAM',
    weightsOverride: { toeic: 0.0, rank: 0.24, average: 0.22, hours: 0.54 },
    courseNote: '要項：工学部第一類はTOEIC不要・英語試験なし（数学・物理・面接のみ）',
  },
  {
    university: '広島大学',
    courseKeyword: '第二類',
    difficultyOffset: 2.0,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：工学部第二類はTOEIC/TOEFL提出必須＋数学・専門筆記',
  },

  // ================= 信州大学（学科ごとに英語要件が異なる） =================
  {
    university: '信州大学',
    courseKeyword: '機械システム工学科',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'NO_ENGLISH_EXAM',
    weightsOverride: { toeic: 0.0, rank: 0.26, average: 0.24, hours: 0.50 },
    courseNote: '要項：TOEIC提出不要・英語筆記なし（数学・専門・面接型）',
  },
  {
    university: '信州大学',
    courseKeyword: '水環境・土木工学科',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'NO_ENGLISH_EXAM',
    weightsOverride: { toeic: 0.0, rank: 0.28, average: 0.24, hours: 0.48 },
    courseNote: '要項：TOEIC提出不要・英語筆記なし（数学・専門・面接型）',
  },
  {
    university: '信州大学',
    courseKeyword: '電子情報システム工学科',
    difficultyOffset: 1.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：TOEICスコア提出型＋数学・専門筆記',
  },

  // ================= 岐阜大学（学部ごとに英語要件が異なる） =================
  {
    university: '岐阜大学',
    courseKeyword: '応用生物科学部',
    difficultyOffset: -0.5,
    englishPolicyOverride: 'NO_ENGLISH_EXAM',
    weightsOverride: { toeic: 0.0, rank: 0.28, average: 0.24, hours: 0.48 },
    courseNote: '要項：応用生物科学部はTOEIC不要・英語筆記なし（専門・面接型）',
  },
  {
    university: '岐阜大学',
    courseKeyword: '地域科学部',
    difficultyOffset: 0.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '要項：地域科学部は独自英語筆記＋小論文・面接型',
  },
  {
    university: '岐阜大学',
    courseKeyword: '工学部',
    toeicFullScoreCap: 730,
    minToeicForA: 680,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '要項：工学部一般はTOEIC730点以上で英語満点換算（TOEIC÷7.3）',
  },

  // ================= 北海道大学・東北大学 =================
  {
    university: '北海道大学',
    courseKeyword: '情報エレクトロニクス学科',
    difficultyOffset: 4.0,
    minToeicForA: 790,
    courseNote: '傾斜配点（数学150・物理100・化学50）＋TOEIC(600点=80点基準/820点付近満点)＋調査書200',
  },
  {
    university: '北海道大学',
    courseKeyword: '機械知能工学科',
    difficultyOffset: 2.0,
    minToeicForA: 760,
    courseNote: '傾斜配点（数学120・物理120・化学60）＋TOEIC(600点=80点基準/820点付近満点)＋調査書200',
  },
  {
    university: '北海道大学',
    courseKeyword: '環境社会工学科',
    difficultyOffset: -1.5,
    courseNote: '数学・物理・化学＋TOEIC/TOEFL換算＋面接・調査書200',
  },
  {
    university: '東北大学',
    courseKeyword: '機械知能・航空工学科',
    difficultyOffset: 3.0,
    minToeicForA: 770,
    courseNote: '共通科目（数学・TOEIC/TOEFL）＋専門関連科目＋調査書・面接（基準点制）',
  },
  {
    university: '東北大学',
    courseKeyword: '電気情報物理工学科',
    difficultyOffset: 4.0,
    minToeicForA: 790,
    courseNote: '共通科目（数学・TOEIC/TOEFL）＋専門関連科目＋調査書・面接（基準点制）',
  },
  {
    university: '東北大学',
    courseKeyword: '化学・バイオ工学科',
    difficultyOffset: 1.5,
    weightsOverride: { toeic: 0.22, rank: 0.16, average: 0.16, hours: 0.46 },
    courseNote: '共通科目（数学・TOEIC/TOEFL）＋専門筆記（4分野から選択）＋面接',
  },

    {
    university: '北海道大学',
    courseKeyword: '',
    capacityInfo: '募集人員 各学科若干名',
    difficultyOffset: 1.5,
    courseNote: '募集人員 各学科若干名｜TOEIC(公開)/TOEFL＋数学・物理・化学＋面接・調査書',
  },
  {
    university: '東北大学',
    courseKeyword: '',
    capacityInfo: '募集人員 全5学科若干名',
    difficultyOffset: 2.0,
    courseNote: '募集人員 若干名｜共通(数学・TOEIC/TOEFL)＋専門関連科目＋調査書・面接',
  },
  {
    university: '名古屋大学',
    courseKeyword: '電気電子情報工学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 4.0,
    minToeicForA: 790,
    courseNote: '募集人員 若干名｜TOEIC(公開)/TOEFL＋数学・専門筆記＋口頭試問',
  },
  {
    university: '名古屋大学',
    courseKeyword: '機械・航空宇宙工学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 3.5,
    minToeicForA: 780,
    courseNote: '募集人員 若干名｜TOEIC(公開)/TOEFL＋数学・専門筆記＋口頭試問',
  },
  {
    university: '名古屋大学',
    courseKeyword: '',
    capacityInfo: '募集人員 全7学科若干名',
    difficultyOffset: 2.0,
    courseNote: '募集人員 各学科若干名｜TOEIC(公開)/TOEFL必須＋数学・専門筆記＋口頭試問',
  },
  {
    university: '九州大学',
    courseKeyword: '電気情報工学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 3.5,
    minToeicForA: 780,
    courseNote: '募集人員 若干名｜TOEIC/TOEFL必須＋数学・物理・化学・専門筆記＋面接',
  },
  {
    university: '九州大学',
    courseKeyword: '',
    capacityInfo: '募集人員 工学部全体で若干名',
    difficultyOffset: 2.0,
    courseNote: '募集人員 若干名｜TOEIC/TOEFL必須＋数学・理科・専門筆記＋面接',
  },
  {
    university: '神戸大学',
    courseKeyword: '情報知能工学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 3.5,
    minToeicForA: 780,
    courseNote: '募集人員 若干名｜TOEIC(公開)/TOEFL必須(開示上800点付近で頭打ち傾向)＋数学・専門筆記',
  },
  {
    university: '神戸大学',
    courseKeyword: '',
    capacityInfo: '募集人員 各学科若干名',
    difficultyOffset: 1.5,
    courseNote: '募集人員 各学科若干名｜TOEIC(公開)/TOEFL必須＋数学・物理/専門筆記',
  },
  // ================= 東大・東京科学大・農工大・女子大・一橋 =================
  {
    university: '東京大学',
    courseKeyword: '工学部',
    difficultyOffset: 5.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '独自英語筆記＋数学・物理・化学の筆記試験重視',
  },
  {
    university: '東京科学大学',
    courseKeyword: '情報工学系',
    difficultyOffset: 5.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '1次：数学・物理・化学筆記＋TOEIC/TOEFL／2次：面接（情報工学系）',
  },
  {
    university: '東京科学大学',
    courseKeyword: '建築学系',
    difficultyOffset: 3.0,
    portfolioRequired: true,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '1次：数学・物理・化学筆記＋TOEIC/TOEFL／2次：面接（建築学系）',
  },
  {
    university: '東京農工大学',
    courseKeyword: '工学部',
    difficultyOffset: 2.0,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '工学部一般はTOEIC提出不要・独自英語筆記＋数学＋物理/口述',
  },
  {
    university: '東京農工大学',
    courseKeyword: '農学部',
    difficultyOffset: 0.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '農学部はTOEIC公開テストまたはTOEFL iBT提出必須',
  },
  {
    university: '奈良女子大学',
    courseKeyword: '工学部',
    difficultyOffset: 1.5,
    englishPolicyOverride: 'TOEIC_REQUIRED',
    courseNote: '工学部はTOEIC/TOEFLスコア提出＋数学・専門/面接型（理・生活環境は英語筆記）',
  },
  {
    university: '一橋大学',
    courseKeyword: '経済学部',
    difficultyOffset: 5.5,
    englishPolicyOverride: 'WRITTEN_ENGLISH',
    courseNote: '経済学部は英語・数学・経済学の筆記試験＋口述試験型',
  },

  // ================= 京都大学・大阪大学 =================
  {
    university: '京都大学',
    courseKeyword: '情報学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 6.0,
    toeflRequired: true,
    minToeicForA: 860,
    courseNote: '募集人員 若干名｜TOEFL iBT必須＋数学・物理筆記のみ（化学・面接なし）',
  },
  {
    university: '京都大学',
    courseKeyword: '物理工学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 4.5,
    toeflRequired: true,
    courseNote: '募集人員 若干名｜TOEFL iBT必須＋数学・物理筆記のみ（化学・面接なし）',
  },
  {
    university: '京都大学',
    courseKeyword: '電気電子工学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 4.5,
    toeflRequired: true,
    courseNote: '募集人員 若干名｜TOEFL iBT必須＋数学・物理筆記のみ（化学・面接なし）',
  },
  {
    university: '京都大学',
    courseKeyword: '建築学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 2.5,
    toeflRequired: true,
    portfolioRequired: true,
    courseNote: '募集人員 若干名｜TOEFL iBT必須＋数学・物理筆記＋面接（口頭試問）',
  },
  {
    university: '京都大学',
    courseKeyword: '地球工学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 2.5,
    toeflRequired: true,
    courseNote: '募集人員 若干名｜TOEFL iBT必須＋数学・物理筆記＋面接（口頭試問）',
  },
  {
    university: '京都大学',
    courseKeyword: '理工化学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 2.5,
    toeflRequired: true,
    courseNote: '募集人員 若干名｜TOEFL iBT必須＋数学・化学筆記＋面接（物理なし）',
  },
  {
    university: '京都大学',
    courseKeyword: '工学部',
    capacityInfo: '全6学科 若干名',
    difficultyOffset: 3.5,
    toeflRequired: true,
    courseNote: '募集人員 若干名｜全6学科TOEFL iBT必須＋数学・物理(理工化学は化学)筆記',
  },
  {
    university: '大阪大学',
    courseKeyword: '電子情報工学科',
    difficultyOffset: 3.5,
    minToeicForA: 800,
    courseNote: 'TOEIC(公開)/TOEFL＋数学・物理・専門（電磁気/回路/情報）＋面接',
  },
  {
    university: '大阪大学',
    courseKeyword: 'システム科学科',
    capacityInfo: '募集人員 8名',
    difficultyOffset: 4.0,
    minToeicForA: 800,
    courseNote: '基礎工学部(8名)｜TOEIC(公開)/TOEFL＋数学・物理・専門筆記＋面接',
  },
  {
    university: '大阪大学',
    courseKeyword: '化学応用科学科',
    capacityInfo: '募集人員 若干名',
    difficultyOffset: 2.5,
    courseNote: '基礎工学部(若干名)｜TOEIC(公開)/TOEFL＋数学・化学・専門筆記＋面接',
  },
  {
    university: '大阪大学',
    courseKeyword: '基礎工学部',
    capacityInfo: 'システム科学科8名・他若干名',
    difficultyOffset: 3.0,
    minToeicForA: 790,
    courseNote: '基礎工学部｜TOEIC(公開)/TOEFL＋数学・理科(物理/化学)・専門＋面接',
  },

  // ================= TOEIC頭打ち上限校・私立 =================
  {
    university: '室蘭工業大学',
    courseKeyword: '理工学部',
    toeicFullScoreCap: 500,
    minToeicForA: 500,
    courseNote: '要項：TOEIC500点以上で英語満点(75/75点)換算（IP可）',
  },
  {
    university: '室蘭工業大学',
    courseKeyword: '工学部',
    toeicFullScoreCap: 500,
    minToeicForA: 500,
    courseNote: '要項：TOEIC500点以上で英語満点(75/75点)換算（IP可）',
  },
  {
    university: '北見工業大学',
    courseKeyword: '工学部',
    toeicFullScoreCap: 585,
    minToeicForA: 585,
    courseNote: '要項：一般選抜はTOEIC585点以上で英語満点(100/100点)換算',
  },
  {
    university: '帯広畜産大学',
    courseKeyword: '畜産学部',
    toeicFullScoreCap: 650,
    minToeicForA: 650,
    courseNote: '要項：TOEIC650点以上で英語満点(100/100点)換算（スコア÷6.5）',
  },
  {
    university: '静岡大学',
    courseKeyword: '農学部',
    toeicFullScoreCap: 650,
    minToeicForA: 650,
    courseNote: '要項：農学部はTOEIC650点以上で英語満点((スコア-150)÷500×100)',
  },
  {
    university: '宮崎大学',
    courseKeyword: '工学部',
    toeicFullScoreCap: 695,
    minToeicForA: 695,
    courseNote: '要項：一般選抜はTOEIC695点以上で英語満点換算（推薦は口頭試問中心）',
  },
  {
    university: '茨城大学',
    courseKeyword: '工学部',
    toeicFullScoreCap: 700,
    minToeicForA: 680,
    courseNote: '要項：一般選抜はTOEIC700点以上で英語満点(100×スコア÷700・IP可)',
  },
  {
    university: '愛媛大学',
    courseKeyword: '工学部',
    toeicFullScoreCap: 700,
    minToeicForA: 680,
    courseNote: '要項：学力選抜はTOEIC700点以上で英語満点(スコア÷7・IP可)',
  },
  {
    university: '宇都宮大学',
    courseKeyword: '地域デザイン科学部',
    toeicFullScoreCap: 750,
    minToeicForA: 720,
    courseNote: '要項：地域デザイン科学部はTOEIC750点以上で英語満点換算',
  },
  {
    university: '茨城大学',
    courseKeyword: '工学部',
    toeicFullScoreCap: 700,
    minToeicForA: 650,
    courseNote: '要項：工学部一般はTOEIC700点以上で英語満点(100/450点)換算',
  },
  {
    university: '慶應義塾大学',
    courseKeyword: '環境情報学部',
    englishPolicyOverride: 'NEW_ORAL_SCREENING',
    difficultyOffset: 4.0,
    portfolioRequired: true,
    courseNote: '研究計画書・活動実績ポートフォリオ＋面接重視',
  },
  {
    university: '慶應義塾大学',
    courseKeyword: '総合政策学部',
    englishPolicyOverride: 'NEW_ORAL_SCREENING',
    difficultyOffset: 4.0,
    portfolioRequired: true,
    courseNote: '志望理由書・研究計画・英語資格＋面接重視',
  },
];

/** コース名（プログラム名）から系統別の出題傾向を自動推論するフォールバック */
export function resolveCourseAdjustment(
  university: string,
  facultyOrCourse: string
): {
  matchedRule?: CourseExamRule;
  difficultyOffset: number;
  toeicFullScoreCap?: number;
  minToeicForA?: number;
  toeflRequired: boolean;
  portfolioRequired: boolean;
  weightsOverride?: CourseExamRule['weightsOverride'];
  englishPolicyOverride?: EnglishPolicy;
  courseBadgeText: string;
} {
  const course = (facultyOrCourse || '').trim();

  const exactRule =
    COURSE_SPECIFIC_RULES.find(
      (r) =>
        r.university === university &&
        r.courseKeyword !== '' &&
        course.includes(r.courseKeyword)
    ) ??
    COURSE_SPECIFIC_RULES.find(
      (r) => r.university === university && r.courseKeyword === ''
    );

  if (exactRule) {
    return {
      matchedRule: exactRule,
      difficultyOffset: exactRule.difficultyOffset ?? 0,
      toeicFullScoreCap: exactRule.toeicFullScoreCap,
      minToeicForA: exactRule.minToeicForA,
      toeflRequired: Boolean(exactRule.toeflRequired),
      portfolioRequired: Boolean(exactRule.portfolioRequired),
      weightsOverride: exactRule.weightsOverride,
      englishPolicyOverride: exactRule.englishPolicyOverride,
      courseBadgeText: exactRule.courseNote,
    };
  }

  if (!course) {
    return {
      difficultyOffset: 0,
      toeflRequired: false,
      portfolioRequired: false,
      courseBadgeText: '学部・コース未選択（大学標準基準で判定中）',
    };
  }

  if (/機械|電気|電子|航空|宇宙|ロボット/.test(course) && !/情報|電子情報/.test(course)) {
    return {
      difficultyOffset: 1.5,
      toeflRequired: false,
      portfolioRequired: false,
      courseBadgeText: '機電・航空系コース｜専門筆記（数学・物理・専門）重視',
    };
  }

  if (/情報|知能|コンピュータ|データサイエンス|AI|ソフトウェア|メディア/.test(course)) {
    return {
      difficultyOffset: 4.0,
      toeflRequired: false,
      portfolioRequired: false,
      courseBadgeText: '情報系コース｜高倍率傾向を加味し基準厳格化',
    };
  }

  if (/建築|デザイン|都市/.test(course)) {
    return {
      difficultyOffset: 2.0,
      toeflRequired: false,
      portfolioRequired: true,
      courseBadgeText: '建築・デザイン系コース｜ポートフォリオ・実技/製図対策考慮',
    };
  }

  if (/土木|環境|社会基盤|材料|物質|バイオ|農学/.test(course)) {
    return {
      difficultyOffset: -1.0,
      toeflRequired: false,
      portfolioRequired: false,
      courseBadgeText: '環境・土木・物質系コース｜標準基準で判定',
    };
  }

  return {
    difficultyOffset: 0,
    toeflRequired: false,
    portfolioRequired: false,
    courseBadgeText: `${course} 基準で判定`,
  };
}

// === DYNAMIC_ADMISSION_BALANCE_ENGINE ===
export interface AdmissionBalanceInput {
  university: string;
  department?: string;
  toeicScore: number;
  gpaOrRankScore: number;   // 0-100（席次・評定換算スコア）
  academicSkillScore: number; // 0-100（数学・物理・専門の習熟度）
  noEnglishExam?: boolean;
  toeflRequired?: boolean;
  toeicCapScore?: number;
  minToeicForA?: number;
  recommendationFocused?: boolean;
  difficultyOffset?: number;
}

export function calculateBalancedRawScore(input: AdmissionBalanceInput): number {
  const {
    university,
    department = '',
    toeicScore,
    gpaOrRankScore,
    academicSkillScore,
    noEnglishExam = false,
    toeflRequired = false,
    toeicCapScore,
    minToeicForA,
    recommendationFocused = false,
  } = input;

  const targetText = (university || '') + ' ' + (department || '');

  // 1. 英語スコアの正規化（0-100）
  let normalizedEnglish = 0;
  if (noEnglishExam || /岡山大学.*(機械|環境|社会基盤)|広島大学.*第一類|信州大学.*(機械|水環境|土木)|岐阜大学.*応用生物|大阪公立大学.*建築/.test(targetText)) {
    normalizedEnglish = 100; // 英語試験なし（重み0%にするため影響なし）
  } else {
    const inferredCap =
      toeicCapScore ||
      (/室蘭工業大学/.test(university) ? 500 :
       /北見工業大学/.test(university) ? 585 :
       /帯広畜産大学/.test(university) ? 650 :
       /静岡大学.*農学部/.test(targetText) ? 650 :
       /宮崎大学/.test(university) ? 695 :
       /茨城大学|愛媛大学/.test(university) ? 700 :
       /岐阜大学.*工学部/.test(targetText) ? 730 :
       /宇都宮大学.*地域デザイン/.test(targetText) ? 750 :
       /長岡技術科学大学/.test(university) ? 730 :
       /豊橋技術科学大学/.test(university) ? 750 :
       /九州大学.*工学部/.test(targetText) ? 820 :
       /北海道大学.*工学部/.test(targetText) ? 830 : 0);

    if (inferredCap > 0) {
      normalizedEnglish = Math.min(100, (toeicScore / inferredCap) * 100);
    } else if (toeflRequired || /京都大学/.test(university)) {
      normalizedEnglish = Math.min(100, Math.max(0, ((toeicScore - 400) / 520) * 100));
    } else {
      normalizedEnglish = Math.min(100, Math.max(0, ((toeicScore - 350) / 530) * 100));
    }
  }

  // 2. 入試タイプ別の動的ウェイト配分
  const isNoEnglish =
    noEnglishExam ||
    /岡山大学.*(機械|環境|社会基盤)|広島大学.*第一類|信州大学.*(機械|水環境|土木)|岐阜大学.*応用生物|大阪公立大学.*建築/.test(targetText);
  const isRecOrOral =
    recommendationFocused ||
    /千葉大学.*工学部|慶應義塾大学/.test(targetText);

  let wEnglish = 0.30;
  let wRank = 0.25;
  let wAcademic = 0.45;

  if (isNoEnglish) {
    wEnglish = 0.0;
    wRank = 0.35;
    wAcademic = 0.65;
  } else if (isRecOrOral) {
    wEnglish = 0.10;
    wRank = 0.45;
    wAcademic = 0.45;
  }

  let weightedScore =
    normalizedEnglish * wEnglish +
    gpaOrRankScore * wRank +
    academicSkillScore * wAcademic;

  // 3. 安全圏TOEICライン（minToeicForA）未達時の現実的ペナルティ（英語免除校除く）
  if (!isNoEnglish && minToeicForA && toeicScore < minToeicForA) {
    const gap = minToeicForA - toeicScore;
    const toeicPenalty = Math.min(14, (gap / 100) * 6.5);
    weightedScore -= toeicPenalty;
  }

  return Math.max(0, Math.min(100, weightedScore));
}
