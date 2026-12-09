export interface ExtraStageQuestion {
  stage: number;
  chapter: number;
  title: string;
  field: string;
  difficulty: string;
  universityTag: string;
  question: string;
  choices: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  referenceUrl: string;
}

export const EXTRA_MATH_STAGES: ExtraStageQuestion[] = [
  {
    "stage": 301,
    "chapter": 15,
    "title": "正則性とコーシー・リーマン",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "東北大・阪大 頻出テーマ（オリジナル演習）",
    "question": "複素関数 f(z) = x^2 - y^2 + i(axy) （z = x + iy）が全複素平面で正則となる実数定数 a の値はどれか。",
    "choices": [
      "a = 1",
      "a = 2",
      "a = -2",
      "a = 0"
    ],
    "correctIndex": 1,
    "hint": "実部 u(x,y)=x^2-y^2、虚部 v(x,y)=axy として u_x = v_y, u_y = -v_x を適用する。",
    "explanation": "u_x = 2x, v_y = ay より a = 2。このとき u_y = -2y, -v_x = -2y も一致し、全平面で正則（f(z) = z^2）となる。",
    "referenceUrl": "https://www.google.com/search?q=コーシー・リーマンの方程式+正則関数"
  },
  {
    "stage": 302,
    "chapter": 15,
    "title": "コーシーの積分公式",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "東工大・名古屋大 頻出テーマ（オリジナル演習）",
    "question": "単位円 |z| = 1 を正の向きに1周する積分 ∮_{|z|=1} e^{2z} / z dz の値はどれか。",
    "choices": [
      "0",
      "πi",
      "2πi",
      "4πi"
    ],
    "correctIndex": 2,
    "hint": "f(z) = e^{2z} は |z| <= 1 で正則。コーシーの積分公式 f(a) = (1/2πi) ∮ f(z)/(z-a) dz を用いる。",
    "explanation": "コーシーの積分公式より、∮_{|z|=1} e^{2z}/z dz = 2πi ・ e^{2・0} = 2πi となる。",
    "referenceUrl": "https://www.google.com/search?q=コーシーの積分公式+例題"
  },
  {
    "stage": 303,
    "chapter": 15,
    "title": "高階微分の積分公式",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・九州大 頻出テーマ（オリジナル演習）",
    "question": "正の向きの円周 |z - 1| = 2 上の周回積分 ∮_{|z-1|=2} sin(πz) / (z - 1)^3 dz の値はどれか。",
    "choices": [
      "0",
      "π^2 i",
      "-π^3 i",
      "2πi"
    ],
    "correctIndex": 0,
    "hint": "f^{(n)}(a) = (n! / 2πi) ∮ f(z)/(z-a)^{n+1} dz を n=2, a=1 で適用する。",
    "explanation": "f(z) = sin(πz) とすると f''(z) = -π^2 sin(πz) より f''(1) = -π^2 sin(π) = 0。よって積分値も 0 となる。",
    "referenceUrl": "https://www.google.com/search?q=コーシーの積分公式+高階微分"
  },
  {
    "stage": 304,
    "chapter": 15,
    "title": "ローラン展開と主要部",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "筑波大・神戸大 頻出テーマ（オリジナル演習）",
    "question": "関数 f(z) = 1 / (z(z - 1)) を 0 < |z| < 1 の領域でローラン展開したときの z^{-1} の係数（留数）はどれか。",
    "choices": [
      "1",
      "-1",
      "0",
      "2"
    ],
    "correctIndex": 1,
    "hint": "1/(z(z-1)) = -1/z ・ 1/(1-z) と変形し、|z|<1 で等比級数展開する。",
    "explanation": "f(z) = -(1/z)(1 + z + z^2 + ...) = -1/z - 1 - z - ... となり、z^{-1} の係数は -1 である。",
    "referenceUrl": "https://www.google.com/search?q=ローラン展開+留数+求め方"
  },
  {
    "stage": 305,
    "chapter": 15,
    "title": "2位の極における留数",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "東北大・北海道大 頻出テーマ（オリジナル演習）",
    "question": "関数 f(z) = e^z / (z - 2)^2 の z = 2 における留数 Res(f, 2) はどれか。",
    "choices": [
      "e^2",
      "2e^2",
      "e^2 / 2",
      "0"
    ],
    "correctIndex": 0,
    "hint": "m位の極 z=a の留数は 1/(m-1)! lim_{z->a} d^{m-1}/dz^{m-1} [(z-a)^m f(z)]。",
    "explanation": "m = 2 より、lim_{z->2} d/dz [e^z] = e^2 となる。",
    "referenceUrl": "https://www.google.com/search?q=極の留数+公式+2位"
  },
  {
    "stage": 306,
    "chapter": 15,
    "title": "留数定理による周回積分",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・東工大 頻出テーマ（オリジナル演習）",
    "question": "正の向きの円周 |z| = 3 に沿った積分 ∮_{|z|=3} 1 / (z^2 - 1) dz の値はどれか。",
    "choices": [
      "2πi",
      "πi",
      "0",
      "-πi"
    ],
    "correctIndex": 2,
    "hint": "特異点 z = 1 と z = -1 がともに |z| < 3 の内部にある。それぞれの留数を足し合わせる。",
    "explanation": "Res(1) = 1/2, Res(-1) = -1/2。留数定理より 2πi(1/2 - 1/2) = 0。",
    "referenceUrl": "https://www.google.com/search?q=留数定理+周回積分+例題"
  },
  {
    "stage": 307,
    "chapter": 15,
    "title": "実定積分への留数定理応用",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "編入数学 頻出テーマ（オリジナル演習）",
    "question": "広義実積分 ∫_{-∞}^{∞} 1 / (x^2 + 4) dx の値を留数定理を用いて求めたものはどれか。",
    "choices": [
      "π / 4",
      "π / 2",
      "π",
      "2π"
    ],
    "correctIndex": 1,
    "hint": "上半平面の極 z = 2i における 1/(z^2+4) の留数に 2πi を掛ける。",
    "explanation": "z = 2i での留数は 1/(2・2i) = 1/(4i)。よって ∫ = 2πi ・ (1/4i) = π/2。",
    "referenceUrl": "https://www.google.com/search?q=留数定理+実積分+応用"
  },
  {
    "stage": 308,
    "chapter": 15,
    "title": "三角関数を含む定積分",
    "field": "複素関数論",
    "difficulty": "EXTRA",
    "universityTag": "名古屋大・東北大 頻出テーマ（オリジナル演習）",
    "question": "定積分 ∫_0^{2π} 1 / (2 + cos θ) dθ の値はどれか。",
    "choices": [
      "2π / √3",
      "π / √3",
      "2π",
      "√3 π"
    ],
    "correctIndex": 0,
    "hint": "z = e^{iθ} とおくと cos θ = (z + z^{-1})/2, dθ = dz/(iz) となり単位円上の積分になる。",
    "explanation": "∮_{|z|=1} 2 / (i(z^2 + 4z + 1)) dz に帰着し、円内の極 z = -2 + √3 の留数から 2π/√3 を得る。",
    "referenceUrl": "https://www.google.com/search?q=三角関数の定積分+複素積分+単位円"
  },
  {
    "stage": 309,
    "chapter": 15,
    "title": "第15章-1：留数定理による複素積分 (1)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "東京農工大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "円周 C: |z| = 3（正の向き）に沿う積分 \\oint_C \\frac{2}{z - 2} dz を求めよ。",
    "choices": [
      "2\\pi i",
      "0",
      "8",
      "4\\pi i"
    ],
    "correctIndex": 3,
    "hint": "z = 2 における留数は 2 である。",
    "explanation": "2\\pi i \\times 2 = 4\\pi i。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 310,
    "chapter": 15,
    "title": "第15章-2：留数定理による複素積分 (2)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "金沢大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "円周 C: |z| = 4（正の向き）に沿う積分 \\oint_C \\frac{3}{z - 3} dz を求めよ。",
    "choices": [
      "0",
      "3\\pi i",
      "6\\pi i",
      "2\\pi i"
    ],
    "correctIndex": 2,
    "hint": "z = 3 における留数は 3 である。",
    "explanation": "2\\pi i \\times 3 = 6\\pi i。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 311,
    "chapter": 15,
    "title": "第15章-3：留数定理による複素積分 (3)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "電気通信大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "円周 C: |z| = 5（正の向き）に沿う積分 \\oint_C \\frac{4}{z - 4} dz を求めよ。",
    "choices": [
      "4\\pi i",
      "8\\pi i",
      "2\\pi i",
      "0"
    ],
    "correctIndex": 1,
    "hint": "z = 4 における留数は 4 である。",
    "explanation": "2\\pi i \\times 4 = 8\\pi i。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 312,
    "chapter": 15,
    "title": "第15章-4：留数定理による複素積分 (4)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "横浜国立大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "円周 C: |z| = 6（正の向き）に沿う積分 \\oint_C \\frac{5}{z - 5} dz を求めよ。",
    "choices": [
      "10\\pi i",
      "2\\pi i",
      "0",
      "5\\pi i"
    ],
    "correctIndex": 0,
    "hint": "z = 5 における留数は 5 である。",
    "explanation": "2\\pi i \\times 5 = 10\\pi i。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 313,
    "chapter": 15,
    "title": "第15章-5：留数定理による複素積分 (5)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "円周 C: |z| = 7（正の向き）に沿う積分 \\oint_C \\frac{6}{z - 6} dz を求めよ。",
    "choices": [
      "2\\pi i",
      "0",
      "6\\pi i",
      "12\\pi i"
    ],
    "correctIndex": 3,
    "hint": "z = 6 における留数は 6 である。",
    "explanation": "2\\pi i \\times 6 = 12\\pi i。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 314,
    "chapter": 15,
    "title": "第15章-6：留数定理による複素積分 (6)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "円周 C: |z| = 8（正の向き）に沿う積分 \\oint_C \\frac{7}{z - 7} dz を求めよ。",
    "choices": [
      "0",
      "7\\pi i",
      "14\\pi i",
      "2\\pi i"
    ],
    "correctIndex": 2,
    "hint": "z = 7 における留数は 7 である。",
    "explanation": "2\\pi i \\times 7 = 14\\pi i。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 315,
    "chapter": 15,
    "title": "第15章-7：ド・モアブルの定理 (7)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "神戸大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "z = e^{i\\pi/3} に対して z^{6} の値を求めよ。",
    "choices": [
      "-i",
      "1",
      "-1",
      "i"
    ],
    "correctIndex": 1,
    "hint": "e^{i\\cdot 2\\pi} = \\cos(2\\pi) + i\\sin(2\\pi) を計算しよう。",
    "explanation": "値は 1 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 316,
    "chapter": 15,
    "title": "第15章-8：ド・モアブルの定理 (8)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "名古屋工業大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "z = e^{i\\pi/3} に対して z^{9} の値を求めよ。",
    "choices": [
      "-1",
      "1",
      "i",
      "-i"
    ],
    "correctIndex": 0,
    "hint": "e^{i\\cdot 3\\pi} = \\cos(3\\pi) + i\\sin(3\\pi) を計算しよう。",
    "explanation": "値は -1 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 317,
    "chapter": 15,
    "title": "第15章-9：ド・モアブルの定理 (9)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "千葉大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "z = e^{i\\pi/3} に対して z^{12} の値を求めよ。",
    "choices": [
      "-1",
      "i",
      "-i",
      "1"
    ],
    "correctIndex": 3,
    "hint": "e^{i\\cdot 4\\pi} = \\cos(4\\pi) + i\\sin(4\\pi) を計算しよう。",
    "explanation": "値は 1 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 318,
    "chapter": 15,
    "title": "第15章-10：ド・モアブルの定理 (10)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "筑波大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "z = e^{i\\pi/3} に対して z^{15} の値を求めよ。",
    "choices": [
      "i",
      "-i",
      "-1",
      "1"
    ],
    "correctIndex": 2,
    "hint": "e^{i\\cdot 5\\pi} = \\cos(5\\pi) + i\\sin(5\\pi) を計算しよう。",
    "explanation": "値は -1 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 319,
    "chapter": 15,
    "title": "第15章-11：ド・モアブルの定理 (11)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "東京農工大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "z = e^{i\\pi/3} に対して z^{18} の値を求めよ。",
    "choices": [
      "-i",
      "1",
      "-1",
      "i"
    ],
    "correctIndex": 1,
    "hint": "e^{i\\cdot 6\\pi} = \\cos(6\\pi) + i\\sin(6\\pi) を計算しよう。",
    "explanation": "値は 1 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 320,
    "chapter": 15,
    "title": "第15章-12：コーシー・リーマンの関係式 (12)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "金沢大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "正則関数 f(z) = u + iv で u(x, y) = 2x^2 - 2y^2 のとき、v_y を求めよ。",
    "choices": [
      "4x",
      "-4y",
      "4y",
      "-4x"
    ],
    "correctIndex": 0,
    "hint": "v_y = u_x を使おう。",
    "explanation": "v_y = u_x = 4x。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 321,
    "chapter": 15,
    "title": "第15章-13：コーシー・リーマンの関係式 (13)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "電気通信大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "正則関数 f(z) = u + iv で u(x, y) = 3x^2 - 3y^2 のとき、v_y を求めよ。",
    "choices": [
      "-6y",
      "6y",
      "-6x",
      "6x"
    ],
    "correctIndex": 3,
    "hint": "v_y = u_x を使おう。",
    "explanation": "v_y = u_x = 6x。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 322,
    "chapter": 15,
    "title": "第15章-14：コーシー・リーマンの関係式 (14)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "横浜国立大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "正則関数 f(z) = u + iv で u(x, y) = 4x^2 - 4y^2 のとき、v_y を求めよ。",
    "choices": [
      "8y",
      "-8x",
      "8x",
      "-8y"
    ],
    "correctIndex": 2,
    "hint": "v_y = u_x を使おう。",
    "explanation": "v_y = u_x = 8x。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 323,
    "chapter": 15,
    "title": "第15章-15：コーシー・リーマンの関係式 (15)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "正則関数 f(z) = u + iv で u(x, y) = 5x^2 - 5y^2 のとき、v_y を求めよ。",
    "choices": [
      "-10x",
      "10x",
      "-10y",
      "10y"
    ],
    "correctIndex": 1,
    "hint": "v_y = u_x を使おう。",
    "explanation": "v_y = u_x = 10x。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 324,
    "chapter": 15,
    "title": "第15章-16：コーシー・リーマンの関係式 (16)",
    "field": "第15章 複素解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "正則関数 f(z) = u + iv で u(x, y) = 6x^2 - 6y^2 のとき、v_y を求めよ。",
    "choices": [
      "12x",
      "-12y",
      "12y",
      "-12x"
    ],
    "correctIndex": 0,
    "hint": "v_y = u_x を使おう。",
    "explanation": "v_y = u_x = 12x。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 325,
    "chapter": 16,
    "title": "三角関数系の直交性",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "高専編入 頻出テーマ（オリジナル演習）",
    "question": "自然数 m, n に対して定積分 ∫_{-π}^{π} cos(mx) cos(nx) dx の値（m = n のとき）はどれか。",
    "choices": [
      "0",
      "π / 2",
      "π",
      "2π"
    ],
    "correctIndex": 2,
    "hint": "半角の公式 cos^2(nx) = (1 + cos(2nx)) / 2 を用いて [-π, π] で積分する。",
    "explanation": "∫_{-π}^{π} (1 + cos(2nx))/2 dx = [x/2 + sin(2nx)/(4n)]_{-π}^{π} = π となる。",
    "referenceUrl": "https://www.google.com/search?q=三角関数+直交性+フーリエ級数"
  },
  {
    "stage": 326,
    "chapter": 16,
    "title": "奇関数のフーリエ級数",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "電通大・農工大 頻出テーマ（オリジナル演習）",
    "question": "周期 2π の関数 f(x) = x （-π < x < π）をフーリエ級数展開したとき、a_n （n >= 0）の値はすべてどうなるか。",
    "choices": [
      "すべて 0",
      "すべて 1/n",
      "(-1)^n / n",
      "2/n"
    ],
    "correctIndex": 0,
    "hint": "f(x) = x は奇関数（f(-x) = -f(x)）であることに注目する。",
    "explanation": "f(x) は奇関数なので偶関数成分である cos 項の係数 a_n はすべて 0 となり、sin 級数のみで展開される。",
    "referenceUrl": "https://www.google.com/search?q=奇関数+フーリエ級数展開+f(x)=x"
  },
  {
    "stage": 327,
    "chapter": 16,
    "title": "不連続点における収束値",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大・筑波大 頻出テーマ（オリジナル演習）",
    "question": "区分的に滑らかな周期関数のフーリエ級数は、不連続点 x = x_0 においてどの値に収束するか。",
    "choices": [
      "f(x_0 + 0)",
      "f(x_0 - 0)",
      "{f(x_0 + 0) + f(x_0 - 0)} / 2",
      "0"
    ],
    "correctIndex": 2,
    "hint": "ディリクレの収束定理を思い出す。右側極限と左側極限の平均値になる。",
    "explanation": "フーリエ級数は不連続点において左右の片側極限の相加平均 {f(x_0+0) + f(x_0-0)} / 2 に収束する。",
    "referenceUrl": "https://www.google.com/search?q=フーリエ級数+不連続点+収束+ディリクレ"
  },
  {
    "stage": 328,
    "chapter": 16,
    "title": "パーセバルの等式と級数の和",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・神戸大 頻出テーマ（オリジナル演習）",
    "question": "f(x) = x （-π < x < π）のフーリエ展開 2 Σ (-1)^{n-1}/n sin(nx) にパーセバルの等式を適用して導かれる Σ_{n=1}^∞ 1/n^2 の値はどれか。",
    "choices": [
      "π^2 / 4",
      "π^2 / 6",
      "π^2 / 8",
      "π^2 / 12"
    ],
    "correctIndex": 1,
    "hint": "(1/π) ∫_{-π}^{π} x^2 dx = Σ_{n=1}^∞ b_n^2 において b_n = 2(-1)^{n-1}/n を代入する。",
    "explanation": "左辺 = (1/π)(2π^3/3) = 2π^2/3。右辺 = 4 Σ 1/n^2 より、Σ 1/n^2 = π^2/6（バーゼル問題）が得られる。",
    "referenceUrl": "https://www.google.com/search?q=パーセバルの等式+バーゼル問題"
  },
  {
    "stage": 329,
    "chapter": 16,
    "title": "矩形パルスのフーリエ変換",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "情報・電気系 頻出テーマ（オリジナル演習）",
    "question": "|t| <= a で f(t) = 1、|t| > a で f(t) = 0 となる矩形関数のフーリエ変換 F(ω) = ∫_{-∞}^{∞} f(t) e^{-iωt} dt はどれか。",
    "choices": [
      "2 sin(ωa) / ω",
      "sin(ωa) / (ωa)",
      "2 cos(ωa) / ω",
      "e^{-ωa} / ω"
    ],
    "correctIndex": 0,
    "hint": "∫_{-a}^{a} e^{-iωt} dt をオイラーの公式 e^{iθ} - e^{-iθ} = 2i sin θ で整理する。",
    "explanation": "[e^{-iωt}/(-iω)]_{-a}^{a} = (e^{iωa} - e^{-iωa})/(iω) = 2 sin(ωa)/ω となる。",
    "referenceUrl": "https://www.google.com/search?q=矩形波+フーリエ変換+sinc関数"
  },
  {
    "stage": 330,
    "chapter": 16,
    "title": "指数減衰関数のフーリエ変換",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "東工大・名古屋大 頻出テーマ（オリジナル演習）",
    "question": "a > 0 のとき、関数 f(t) = e^{-a|t|} のフーリエ変換 ∫_{-∞}^{∞} e^{-a|t|} e^{-iωt} dt はどれか。",
    "choices": [
      "1 / (a + iω)",
      "2a / (a^2 + ω^2)",
      "2ω / (a^2 + ω^2)",
      "a / (a^2 - ω^2)"
    ],
    "correctIndex": 1,
    "hint": "t < 0 と t >= 0 に区間を分けて積分し、複素分数を実数化する。",
    "explanation": "∫_{-∞}^0 e^{(a-iω)t} dt + ∫_0^∞ e^{-(a+iω)t} dt = 1/(a-iω) + 1/(a+iω) = 2a/(a^2+ω^2)。",
    "referenceUrl": "https://www.google.com/search?q=両側指数関数+フーリエ変換"
  },
  {
    "stage": 331,
    "chapter": 16,
    "title": "ガウス関数のフーリエ変換",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "編入数学 頻出テーマ（オリジナル演習）",
    "question": "ガウス関数 f(t) = e^{-t^2 / 2} をフーリエ変換 ∫_{-∞}^{∞} e^{-t^2/2} e^{-iωt} dt した結果はどれか。",
    "choices": [
      "√(2π) e^{-ω^2 / 2}",
      "√π e^{-ω^2}",
      "2π e^{-ω^2 / 2}",
      "e^{-ω^2 / 2}"
    ],
    "correctIndex": 0,
    "hint": "指数部分を -(t + iω)^2 / 2 - ω^2 / 2 と平方完成し、ガウス積分 ∫ e^{-u^2/2} du = √(2π) を使う。",
    "explanation": "平方完成により e^{-ω^2/2} ∫_{-∞}^{∞} e^{-(t+iω)^2/2} dt = √(2π) e^{-ω^2/2} となり、形が不変に保たれる。",
    "referenceUrl": "https://www.google.com/search?q=ガウス関数+フーリエ変換+導出"
  },
  {
    "stage": 332,
    "chapter": 16,
    "title": "畳み込み定理とフーリエ変換",
    "field": "フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・九州大 頻出テーマ（オリジナル演習）",
    "question": "f(t) と g(t) のフーリエ変換をそれぞれ F(ω), G(ω) とするとき、畳み込み積分 (f * g)(t) のフーリエ変換はどれか。",
    "choices": [
      "F(ω) + G(ω)",
      "F(ω) G(ω)",
      "F(ω) / G(ω)",
      "2π F(ω) G(ω)"
    ],
    "correctIndex": 1,
    "hint": "時間領域での畳み込み積分は、周波数領域では単純な積に変換される。",
    "explanation": "フーリエ変換の定義式 F(ω) = ∫ f(t)e^{-iωt}dt の下では、畳み込みのフーリエ変換は積 F(ω)G(ω) になる。",
    "referenceUrl": "https://www.google.com/search?q=フーリエ変換+畳み込み定理"
  },
  {
    "stage": 333,
    "chapter": 16,
    "title": "第16章-1：フーリエ変換の計算 (1)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "名古屋工業大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{-2|t|} のフーリエ変換 F(\\omega) を求めよ。",
    "choices": [
      "\\frac{2}{4 + \\omega^2}",
      "\\frac{1}{2 + i\\omega}",
      "\\frac{2}{2 + \\omega^2}",
      "\\frac{4}{4 + \\omega^2}"
    ],
    "correctIndex": 3,
    "hint": "t < 0 と t \\ge 0 に分けて広義積分しよう。",
    "explanation": "\\frac{4}{4 + \\omega^2} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 334,
    "chapter": 16,
    "title": "第16章-2：フーリエ変換の計算 (2)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "千葉大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{-3|t|} のフーリエ変換 F(\\omega) を求めよ。",
    "choices": [
      "\\frac{1}{3 + i\\omega}",
      "\\frac{2}{3 + \\omega^2}",
      "\\frac{6}{9 + \\omega^2}",
      "\\frac{3}{9 + \\omega^2}"
    ],
    "correctIndex": 2,
    "hint": "t < 0 と t \\ge 0 に分けて広義積分しよう。",
    "explanation": "\\frac{6}{9 + \\omega^2} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 335,
    "chapter": 16,
    "title": "第16章-3：フーリエ変換の計算 (3)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "筑波大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{-4|t|} のフーリエ変換 F(\\omega) を求めよ。",
    "choices": [
      "\\frac{2}{4 + \\omega^2}",
      "\\frac{8}{16 + \\omega^2}",
      "\\frac{4}{16 + \\omega^2}",
      "\\frac{1}{4 + i\\omega}"
    ],
    "correctIndex": 1,
    "hint": "t < 0 と t \\ge 0 に分けて広義積分しよう。",
    "explanation": "\\frac{8}{16 + \\omega^2} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 336,
    "chapter": 16,
    "title": "第16章-4：フーリエ変換の計算 (4)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "東京農工大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{-5|t|} のフーリエ変換 F(\\omega) を求めよ。",
    "choices": [
      "\\frac{10}{25 + \\omega^2}",
      "\\frac{5}{25 + \\omega^2}",
      "\\frac{1}{5 + i\\omega}",
      "\\frac{2}{5 + \\omega^2}"
    ],
    "correctIndex": 0,
    "hint": "t < 0 と t \\ge 0 に分けて広義積分しよう。",
    "explanation": "\\frac{10}{25 + \\omega^2} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 337,
    "chapter": 16,
    "title": "第16章-5：フーリエ変換の計算 (5)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "金沢大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{-6|t|} のフーリエ変換 F(\\omega) を求めよ。",
    "choices": [
      "\\frac{6}{36 + \\omega^2}",
      "\\frac{1}{6 + i\\omega}",
      "\\frac{2}{6 + \\omega^2}",
      "\\frac{12}{36 + \\omega^2}"
    ],
    "correctIndex": 3,
    "hint": "t < 0 と t \\ge 0 に分けて広義積分しよう。",
    "explanation": "\\frac{12}{36 + \\omega^2} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 338,
    "chapter": 16,
    "title": "第16章-6：フーリエ変換の計算 (6)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "電気通信大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{-7|t|} のフーリエ変換 F(\\omega) を求めよ。",
    "choices": [
      "\\frac{1}{7 + i\\omega}",
      "\\frac{2}{7 + \\omega^2}",
      "\\frac{14}{49 + \\omega^2}",
      "\\frac{7}{49 + \\omega^2}"
    ],
    "correctIndex": 2,
    "hint": "t < 0 と t \\ge 0 に分けて広義積分しよう。",
    "explanation": "\\frac{14}{49 + \\omega^2} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 339,
    "chapter": 16,
    "title": "第16章-7：フーリエ級数の偶奇性 (7)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "横浜国立大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "奇関数 f(x) = 2x（-\\pi < x < \\pi）のフーリエ余弦係数 a_n を求めよ。",
    "choices": [
      "2\\pi",
      "0",
      "4",
      "\\frac{(-1)^n}{n}"
    ],
    "correctIndex": 1,
    "hint": "奇関数の余弦係数はすべて0になる。",
    "explanation": "a_n = 0 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 340,
    "chapter": 16,
    "title": "第16章-8：フーリエ級数の偶奇性 (8)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "奇関数 f(x) = 3x（-\\pi < x < \\pi）のフーリエ余弦係数 a_n を求めよ。",
    "choices": [
      "0",
      "6",
      "\\frac{(-1)^n}{n}",
      "3\\pi"
    ],
    "correctIndex": 0,
    "hint": "奇関数の余弦係数はすべて0になる。",
    "explanation": "a_n = 0 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 341,
    "chapter": 16,
    "title": "第16章-9：フーリエ級数の偶奇性 (9)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "奇関数 f(x) = 4x（-\\pi < x < \\pi）のフーリエ余弦係数 a_n を求めよ。",
    "choices": [
      "8",
      "\\frac{(-1)^n}{n}",
      "4\\pi",
      "0"
    ],
    "correctIndex": 3,
    "hint": "奇関数の余弦係数はすべて0になる。",
    "explanation": "a_n = 0 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 342,
    "chapter": 16,
    "title": "第16章-10：フーリエ級数の偶奇性 (10)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "神戸大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "奇関数 f(x) = 5x（-\\pi < x < \\pi）のフーリエ余弦係数 a_n を求めよ。",
    "choices": [
      "\\frac{(-1)^n}{n}",
      "5\\pi",
      "0",
      "10"
    ],
    "correctIndex": 2,
    "hint": "奇関数の余弦係数はすべて0になる。",
    "explanation": "a_n = 0 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 343,
    "chapter": 16,
    "title": "第16章-11：フーリエ級数の偶奇性 (11)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "名古屋工業大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "奇関数 f(x) = 6x（-\\pi < x < \\pi）のフーリエ余弦係数 a_n を求めよ。",
    "choices": [
      "6\\pi",
      "0",
      "12",
      "\\frac{(-1)^n}{n}"
    ],
    "correctIndex": 1,
    "hint": "奇関数の余弦係数はすべて0になる。",
    "explanation": "a_n = 0 である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 344,
    "chapter": 16,
    "title": "第16章-12：パーセバルの等式 (12)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "千葉大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "フーリエ係数が a_0 = 4,\\ a_1 = 1,\\ b_1 = 1（他は0）のとき、\\frac{1}{\\pi}\\int_{-\\pi}^{\\pi} |f(x)|^2 dx を求めよ。",
    "choices": [
      "10",
      "6",
      "18",
      "8"
    ],
    "correctIndex": 0,
    "hint": "\\frac{a_0^2}{2} + a_1^2 + b_1^2 を計算しよう。",
    "explanation": "8 + 2 = 10。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 345,
    "chapter": 16,
    "title": "第16章-13：パーセバルの等式 (13)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "筑波大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "フーリエ係数が a_0 = 6,\\ a_1 = 1,\\ b_1 = 1（他は0）のとき、\\frac{1}{\\pi}\\int_{-\\pi}^{\\pi} |f(x)|^2 dx を求めよ。",
    "choices": [
      "11",
      "38",
      "8",
      "20"
    ],
    "correctIndex": 3,
    "hint": "\\frac{a_0^2}{2} + a_1^2 + b_1^2 を計算しよう。",
    "explanation": "18 + 2 = 20。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 346,
    "chapter": 16,
    "title": "第16章-14：パーセバルの等式 (14)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "東京農工大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "フーリエ係数が a_0 = 8,\\ a_1 = 1,\\ b_1 = 1（他は0）のとき、\\frac{1}{\\pi}\\int_{-\\pi}^{\\pi} |f(x)|^2 dx を求めよ。",
    "choices": [
      "66",
      "10",
      "34",
      "18"
    ],
    "correctIndex": 2,
    "hint": "\\frac{a_0^2}{2} + a_1^2 + b_1^2 を計算しよう。",
    "explanation": "32 + 2 = 34。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 347,
    "chapter": 16,
    "title": "第16章-15：パーセバルの等式 (15)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "金沢大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "フーリエ係数が a_0 = 10,\\ a_1 = 1,\\ b_1 = 1（他は0）のとき、\\frac{1}{\\pi}\\int_{-\\pi}^{\\pi} |f(x)|^2 dx を求めよ。",
    "choices": [
      "12",
      "52",
      "27",
      "102"
    ],
    "correctIndex": 1,
    "hint": "\\frac{a_0^2}{2} + a_1^2 + b_1^2 を計算しよう。",
    "explanation": "50 + 2 = 52。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 348,
    "chapter": 16,
    "title": "第16章-16：パーセバルの等式 (16)",
    "field": "第16章 フーリエ解析",
    "difficulty": "EXTRA",
    "universityTag": "電気通信大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "フーリエ係数が a_0 = 12,\\ a_1 = 1,\\ b_1 = 1（他は0）のとき、\\frac{1}{\\pi}\\int_{-\\pi}^{\\pi} |f(x)|^2 dx を求めよ。",
    "choices": [
      "74",
      "38",
      "146",
      "14"
    ],
    "correctIndex": 0,
    "hint": "\\frac{a_0^2}{2} + a_1^2 + b_1^2 を計算しよう。",
    "explanation": "72 + 2 = 74。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 349,
    "chapter": 17,
    "title": "べき乗関数のラプラス変換",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "高専編入 頻出テーマ（オリジナル演習）",
    "question": "自然数 n に対して、f(t) = t^n のラプラス変換 L[t^n] （s > 0）はどれか。",
    "choices": [
      "n! / s^n",
      "n! / s^{n+1}",
      "(n-1)! / s^n",
      "1 / s^{n+1}"
    ],
    "correctIndex": 1,
    "hint": "部分積分を n 回繰り返すか、ガンマ関数 Γ(n+1) = n! を利用する。",
    "explanation": "∫_0^∞ t^n e^{-st} dt = n! / s^{n+1}。例えば L[1] = 1/s, L[t] = 1/s^2, L[t^2] = 2/s^3 となる。",
    "referenceUrl": "https://www.google.com/search?q=ラプラス変換+t^n+公式"
  },
  {
    "stage": 350,
    "chapter": 17,
    "title": "s領域の推移定理（第1移動定理）",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "東北大・千葉大 頻出テーマ（オリジナル演習）",
    "question": "関数 f(t) = e^{-2t} sin(3t) のラプラス変換 L[e^{-2t} sin(3t)] はどれか。",
    "choices": [
      "3 / ((s + 2)^2 + 9)",
      "(s + 2) / ((s + 2)^2 + 9)",
      "3 / ((s - 2)^2 + 9)",
      "2 / ((s + 3)^2 + 4)"
    ],
    "correctIndex": 0,
    "hint": "L[sin(3t)] = 3/(s^2 + 9) において、e^{-2t} が掛かることで s が s + 2 に平行移動する。",
    "explanation": "第1移動定理 L[e^{at}f(t)] = F(s - a) に a = -2, F(s) = 3/(s^2 + 9) を適用し、3/((s+2)^2 + 9) を得る。",
    "referenceUrl": "https://www.google.com/search?q=ラプラス変換+第1移動定理+減衰振動"
  },
  {
    "stage": 351,
    "chapter": 17,
    "title": "導関数のラプラス変換",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "制御・機械系 頻出テーマ（オリジナル演習）",
    "question": "L[f(t)] = F(s) とするとき、2階導関数 f''(t) のラプラス変換 L[f''(t)] はどれか。",
    "choices": [
      "s^2 F(s) - f(0) - f'(0)",
      "s^2 F(s) - s f(0) - f'(0)",
      "s^2 F(s) + s f(0) + f'(0)",
      "s F(s) - f(0)"
    ],
    "correctIndex": 1,
    "hint": "L[f'(t)] = sF(s) - f(0) を2回適用する。",
    "explanation": "L[f''(t)] = s L[f'(t)] - f'(0) = s(sF(s) - f(0)) - f'(0) = s^2 F(s) - s f(0) - f'(0)。",
    "referenceUrl": "https://www.google.com/search?q=導関数のラプラス変換+2階微分"
  },
  {
    "stage": 352,
    "chapter": 17,
    "title": "単位ステップ関数と時間推移",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・神戸大 頻出テーマ（オリジナル演習）",
    "question": "単位ステップ関数 u(t - a) （a > 0）に対して、遅れ関数 f(t - a) u(t - a) のラプラス変換はどれか。",
    "choices": [
      "e^{as} F(s)",
      "e^{-as} F(s)",
      "F(s - a)",
      "F(s + a)"
    ],
    "correctIndex": 1,
    "hint": "第2移動定理（時間領域での遅れ a は s 領域での指数因子 e^{-as} に対応する）。",
    "explanation": "L[f(t - a)u(t - a)] = e^{-as} F(s)。特に L[u(t - a)] = e^{-as}/s である。",
    "referenceUrl": "https://www.google.com/search?q=ラプラス変換+単位ステップ関数+第2移動定理"
  },
  {
    "stage": 353,
    "chapter": 17,
    "title": "初期値定理と最終値定理",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "電通大・横国大 頻出テーマ（オリジナル演習）",
    "question": "F(s) = (3s + 5) / (s(s + 2)) に対応する時間関数 f(t) の t → ∞ における最終値 lim_{t→∞} f(t) はどれか。",
    "choices": [
      "0",
      "3",
      "5 / 2",
      "∞"
    ],
    "correctIndex": 2,
    "hint": "最終値定理 lim_{t→∞} f(t) = lim_{s→0} s F(s) を用いる（極が左半平面にあることを確認）。",
    "explanation": "s F(s) = (3s + 5)/(s + 2) で s → 0 とすると 5/2 になる。",
    "referenceUrl": "https://www.google.com/search?q=ラプラス変換+最終値定理+例題"
  },
  {
    "stage": 354,
    "chapter": 17,
    "title": "部分分数分解による逆ラプラス変換",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "東北大・北海道大 頻出テーマ（オリジナル演習）",
    "question": "F(s) = 1 / ((s + 1)(s + 3)) の逆ラプラス変換 L^{-1}[F(s)] はどれか。",
    "choices": [
      "(e^{-t} - e^{-3t}) / 2",
      "(e^{-t} + e^{-3t}) / 2",
      "e^{-t} - e^{-3t}",
      "(e^{t} - e^{3t}) / 2"
    ],
    "correctIndex": 0,
    "hint": "1/((s+1)(s+3)) = (1/2) { 1/(s+1) - 1/(s+3) } と部分分数分解する。",
    "explanation": "L^{-1}[1/(s+a)] = e^{-at} より、(1/2)(e^{-t} - e^{-3t}) となる。",
    "referenceUrl": "https://www.google.com/search?q=逆ラプラス変換+部分分数分解"
  },
  {
    "stage": 355,
    "chapter": 17,
    "title": "初期値問題のラプラス解法",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・名古屋大 頻出テーマ（オリジナル演習）",
    "question": "微分方程式 y' + 2y = 4, y(0) = 1 の解 y(t) をラプラス変換で求めたものはどれか。",
    "choices": [
      "2 - e^{-2t}",
      "2 + e^{-2t}",
      "1 + 2e^{-2t}",
      "2 - 2e^{-2t}"
    ],
    "correctIndex": 0,
    "hint": "両辺をラプラス変換すると (s + 2)Y(s) - 1 = 4/s となる。Y(s) を部分分数分解して逆変換する。",
    "explanation": "Y(s) = (s + 4)/(s(s + 2)) = 2/s - 1/(s + 2)。逆変換すると y(t) = 2 - e^{-2t}。",
    "referenceUrl": "https://www.google.com/search?q=微分方程式+ラプラス変換+初期値問題"
  },
  {
    "stage": 356,
    "chapter": 17,
    "title": "ディラックのデルタ関数",
    "field": "ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "東工大・東北大 頻出テーマ（オリジナル演習）",
    "question": "単位インパルス関数（ディラックのデルタ関数）δ(t) のラプラス変換 L[δ(t)] の値はどれか。",
    "choices": [
      "0",
      "1",
      "1 / s",
      "s"
    ],
    "correctIndex": 1,
    "hint": "∫_0^∞ δ(t) e^{-st} dt = e^{-s・0} となる性質を用いる。",
    "explanation": "デルタ関数の選別性質より L[δ(t)] = 1、また時刻 a のインパルス L[δ(t - a)] = e^{-as} となる。",
    "referenceUrl": "https://www.google.com/search?q=デルタ関数+ラプラス変換"
  },
  {
    "stage": 357,
    "chapter": 17,
    "title": "第17章-1：ラプラス変換の基本公式 (1)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "東北大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{2t} のラプラス変換 \\mathcal{L}[e^{2t}]（s > 2）を求めよ。",
    "choices": [
      "\\frac{1}{s + 2}",
      "\\frac{2}{s^2 + 4}",
      "\\frac{s}{s^2 - 4}",
      "\\frac{1}{s - 2}"
    ],
    "correctIndex": 3,
    "hint": "\\int_0^\\infty e^{-(s - 2)t} dt を計算しよう。",
    "explanation": "\\frac{1}{s - 2} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 358,
    "chapter": 17,
    "title": "第17章-2：ラプラス変換の基本公式 (2)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "大阪大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{3t} のラプラス変換 \\mathcal{L}[e^{3t}]（s > 3）を求めよ。",
    "choices": [
      "\\frac{3}{s^2 + 9}",
      "\\frac{s}{s^2 - 9}",
      "\\frac{1}{s - 3}",
      "\\frac{1}{s + 3}"
    ],
    "correctIndex": 2,
    "hint": "\\int_0^\\infty e^{-(s - 3)t} dt を計算しよう。",
    "explanation": "\\frac{1}{s - 3} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 359,
    "chapter": 17,
    "title": "第17章-3：ラプラス変換の基本公式 (3)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "神戸大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{4t} のラプラス変換 \\mathcal{L}[e^{4t}]（s > 4）を求めよ。",
    "choices": [
      "\\frac{s}{s^2 - 16}",
      "\\frac{1}{s - 4}",
      "\\frac{1}{s + 4}",
      "\\frac{4}{s^2 + 16}"
    ],
    "correctIndex": 1,
    "hint": "\\int_0^\\infty e^{-(s - 4)t} dt を計算しよう。",
    "explanation": "\\frac{1}{s - 4} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 360,
    "chapter": 17,
    "title": "第17章-4：ラプラス変換の基本公式 (4)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "名古屋工業大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{5t} のラプラス変換 \\mathcal{L}[e^{5t}]（s > 5）を求めよ。",
    "choices": [
      "\\frac{1}{s - 5}",
      "\\frac{1}{s + 5}",
      "\\frac{5}{s^2 + 25}",
      "\\frac{s}{s^2 - 25}"
    ],
    "correctIndex": 0,
    "hint": "\\int_0^\\infty e^{-(s - 5)t} dt を計算しよう。",
    "explanation": "\\frac{1}{s - 5} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 361,
    "chapter": 17,
    "title": "第17章-5：ラプラス変換の基本公式 (5)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "千葉大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{6t} のラプラス変換 \\mathcal{L}[e^{6t}]（s > 6）を求めよ。",
    "choices": [
      "\\frac{1}{s + 6}",
      "\\frac{6}{s^2 + 36}",
      "\\frac{s}{s^2 - 36}",
      "\\frac{1}{s - 6}"
    ],
    "correctIndex": 3,
    "hint": "\\int_0^\\infty e^{-(s - 6)t} dt を計算しよう。",
    "explanation": "\\frac{1}{s - 6} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 362,
    "chapter": 17,
    "title": "第17章-6：ラプラス変換の基本公式 (6)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "筑波大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "f(t) = e^{7t} のラプラス変換 \\mathcal{L}[e^{7t}]（s > 7）を求めよ。",
    "choices": [
      "\\frac{7}{s^2 + 49}",
      "\\frac{s}{s^2 - 49}",
      "\\frac{1}{s - 7}",
      "\\frac{1}{s + 7}"
    ],
    "correctIndex": 2,
    "hint": "\\int_0^\\infty e^{-(s - 7)t} dt を計算しよう。",
    "explanation": "\\frac{1}{s - 7} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 363,
    "chapter": 17,
    "title": "第17章-7：三角関数のラプラス変換 (7)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "東京農工大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[\\sin(2t)] を求めよ。",
    "choices": [
      "\\frac{1}{s - 2}",
      "\\frac{2}{s^2 + 4}",
      "\\frac{s}{s^2 + 4}",
      "\\frac{2}{s^2 - 4}"
    ],
    "correctIndex": 1,
    "hint": "\\frac{\\omega}{s^2 + \\omega^2} に \\omega = 2 を代入しよう。",
    "explanation": "\\frac{2}{s^2 + 4} である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 364,
    "chapter": 17,
    "title": "第17章-8：三角関数のラプラス変換 (8)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "金沢大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[\\sin(3t)] を求めよ。",
    "choices": [
      "\\frac{3}{s^2 + 9}",
      "\\frac{s}{s^2 + 9}",
      "\\frac{3}{s^2 - 9}",
      "\\frac{1}{s - 3}"
    ],
    "correctIndex": 0,
    "hint": "\\frac{\\omega}{s^2 + \\omega^2} に \\omega = 3 を代入しよう。",
    "explanation": "\\frac{3}{s^2 + 9} である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 365,
    "chapter": 17,
    "title": "第17章-9：三角関数のラプラス変換 (9)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "電気通信大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[\\sin(4t)] を求めよ。",
    "choices": [
      "\\frac{s}{s^2 + 16}",
      "\\frac{4}{s^2 - 16}",
      "\\frac{1}{s - 4}",
      "\\frac{4}{s^2 + 16}"
    ],
    "correctIndex": 3,
    "hint": "\\frac{\\omega}{s^2 + \\omega^2} に \\omega = 4 を代入しよう。",
    "explanation": "\\frac{4}{s^2 + 16} である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 366,
    "chapter": 17,
    "title": "第17章-10：三角関数のラプラス変換 (10)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "横浜国立大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[\\sin(5t)] を求めよ。",
    "choices": [
      "\\frac{5}{s^2 - 25}",
      "\\frac{1}{s - 5}",
      "\\frac{5}{s^2 + 25}",
      "\\frac{s}{s^2 + 25}"
    ],
    "correctIndex": 2,
    "hint": "\\frac{\\omega}{s^2 + \\omega^2} に \\omega = 5 を代入しよう。",
    "explanation": "\\frac{5}{s^2 + 25} である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 367,
    "chapter": 17,
    "title": "第17章-11：三角関数のラプラス変換 (11)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "東北大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[\\sin(6t)] を求めよ。",
    "choices": [
      "\\frac{1}{s - 6}",
      "\\frac{6}{s^2 + 36}",
      "\\frac{s}{s^2 + 36}",
      "\\frac{6}{s^2 - 36}"
    ],
    "correctIndex": 1,
    "hint": "\\frac{\\omega}{s^2 + \\omega^2} に \\omega = 6 を代入しよう。",
    "explanation": "\\frac{6}{s^2 + 36} である。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 368,
    "chapter": 17,
    "title": "第17章-12：べき乗関数のラプラス変換 (12)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "大阪大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[t^{2}] を求めよ。",
    "choices": [
      "\\frac{2}{s^{3}}",
      "\\frac{2}{s^{2}}",
      "\\frac{1}{s^{3}}",
      "8"
    ],
    "correctIndex": 0,
    "hint": "\\frac{n!}{s^{n+1}} を使おう。",
    "explanation": "\\frac{2}{s^{3}} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 369,
    "chapter": 17,
    "title": "第17章-13：べき乗関数のラプラス変換 (13)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "神戸大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[t^{3}] を求めよ。",
    "choices": [
      "\\frac{3}{s^{4}}",
      "\\frac{6}{s^{3}}",
      "\\frac{1}{s^{4}}",
      "\\frac{6}{s^{4}}"
    ],
    "correctIndex": 3,
    "hint": "\\frac{n!}{s^{n+1}} を使おう。",
    "explanation": "\\frac{6}{s^{4}} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 370,
    "chapter": 17,
    "title": "第17章-14：べき乗関数のラプラス変換 (14)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "名古屋工業大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[t^{4}] を求めよ。",
    "choices": [
      "\\frac{24}{s^{4}}",
      "\\frac{1}{s^{5}}",
      "\\frac{24}{s^{5}}",
      "\\frac{4}{s^{5}}"
    ],
    "correctIndex": 2,
    "hint": "\\frac{n!}{s^{n+1}} を使おう。",
    "explanation": "\\frac{24}{s^{5}} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 371,
    "chapter": 17,
    "title": "第17章-15：べき乗関数のラプラス変換 (15)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "千葉大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[t^{5}] を求めよ。",
    "choices": [
      "\\frac{1}{s^{6}}",
      "\\frac{120}{s^{6}}",
      "\\frac{5}{s^{6}}",
      "\\frac{120}{s^{5}}"
    ],
    "correctIndex": 1,
    "hint": "\\frac{n!}{s^{n+1}} を使おう。",
    "explanation": "\\frac{120}{s^{6}} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 372,
    "chapter": 17,
    "title": "第17章-16：べき乗関数のラプラス変換 (16)",
    "field": "第17章 ラプラス変換",
    "difficulty": "EXTRA",
    "universityTag": "筑波大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathcal{L}[t^{6}] を求めよ。",
    "choices": [
      "\\frac{720}{s^{7}}",
      "\\frac{6}{s^{7}}",
      "\\frac{720}{s^{6}}",
      "\\frac{1}{s^{7}}"
    ],
    "correctIndex": 0,
    "hint": "\\frac{n!}{s^{n+1}} を使おう。",
    "explanation": "\\frac{720}{s^{7}} となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 373,
    "chapter": 18,
    "title": "スカラー場の勾配（grad）",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "高専編入 頻出テーマ（オリジナル演習）",
    "question": "スカラー場 φ(x, y, z) = x^2 y + y z^3 の点 (1, 2, 1) における勾配 grad φ はどれか。",
    "choices": [
      "(4, 2, 6)",
      "(2, 1, 3)",
      "(4, 1, 6)",
      "(2, 2, 6)"
    ],
    "correctIndex": 0,
    "hint": "grad φ = (∂φ/∂x, ∂φ/∂y, ∂φ/∂z) をそれぞれ偏微分して (1, 2, 1) を代入する。",
    "explanation": "∂φ/∂x = 2xy = 4, ∂φ/∂y = x^2 + z^3 = 2, ∂φ/∂z = 3yz^2 = 6 より (4, 2, 6)。",
    "referenceUrl": "https://www.google.com/search?q=スカラー場+勾配+grad+計算"
  },
  {
    "stage": 374,
    "chapter": 18,
    "title": "ベクトル場の発散（div）",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大・筑波大 頻出テーマ（オリジナル演習）",
    "question": "位置ベクトル r = (x, y, z) に対して、発散 div r = ∇・r の値は常にいくらか。",
    "choices": [
      "0",
      "1",
      "3",
      "x + y + z"
    ],
    "correctIndex": 2,
    "hint": "div F = ∂F_x/∂x + ∂F_y/∂y + ∂F_z/∂z を計算する。",
    "explanation": "∂x/∂x + ∂y/∂y + ∂z/∂z = 1 + 1 + 1 = 3 となる。",
    "referenceUrl": "https://www.google.com/search?q=ベクトル場+発散+div+位置ベクトル"
  },
  {
    "stage": 375,
    "chapter": 18,
    "title": "ベクトル場の回転（rot）と保存場",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・神戸大 頻出テーマ（オリジナル演習）",
    "question": "任意のスカラー場 φ に対して、回転 rot(grad φ) = ∇ × (∇φ) の結果は常にどうなるか。",
    "choices": [
      "0（零ベクトル）",
      "Δφ（ラプラシアン）",
      "grad φ",
      "div φ"
    ],
    "correctIndex": 0,
    "hint": "2階偏微分の順序交換可能性（φ_{xy} = φ_{yx} など）を利用する。",
    "explanation": "勾配場の回転は常に零ベクトル（rot grad φ = 0）であり、渦なし場・保存場の基本恒等式である。",
    "referenceUrl": "https://www.google.com/search?q=rot+grad+恒等式+証明"
  },
  {
    "stage": 376,
    "chapter": 18,
    "title": "空間曲線の線積分",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "名古屋大・九州大 頻出テーマ（オリジナル演習）",
    "question": "ベクトル場 F = (y, x, 0) に沿って、点 (0,0,0) から (2,3,0) まで直線移動するときの線積分 ∫_C F・dr の値はどれか。",
    "choices": [
      "5",
      "6",
      "12",
      "0"
    ],
    "correctIndex": 1,
    "hint": "F = grad(xy) であることに気づくと、始点と終点のポテンシャル差だけで計算できる。",
    "explanation": "φ(x,y,z) = xy とすると F = grad φ。よって ∫_C F・dr = φ(2,3,0) - φ(0,0,0) = 6 - 0 = 6。",
    "referenceUrl": "https://www.google.com/search?q=ベクトル場+線積分+スカラーポテンシャル"
  },
  {
    "stage": 377,
    "chapter": 18,
    "title": "グリーンの定理",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大・北海道大 頻出テーマ（オリジナル演習）",
    "question": "xy平面の単位円周 C: x^2 + y^2 = 1（正の向き）に沿った線積分 ∮_C (-y dx + x dy) の値はどれか。",
    "choices": [
      "0",
      "π",
      "2π",
      "4π"
    ],
    "correctIndex": 2,
    "hint": "グリーンの定理 ∮_C (P dx + Q dy) = ∬_D (∂Q/∂x - ∂P/∂y) dxdy を適用する。",
    "explanation": "∂Q/∂x - ∂P/∂y = 1 - (-1) = 2。単位円の面積は π なので、∬_D 2 dxdy = 2π。",
    "referenceUrl": "https://www.google.com/search?q=グリーンの定理+面積+例題"
  },
  {
    "stage": 378,
    "chapter": 18,
    "title": "ガウスの発散定理",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大・東工大 頻出テーマ（オリジナル演習）",
    "question": "半径 R の球面 S: x^2 + y^2 + z^2 = R^2 の外向き法線ベクトル n に対する面積分 ∬_S (r・n) dS の値はどれか。",
    "choices": [
      "4π R^2",
      "4π R^3",
      "(4/3)π R^3",
      "2π R^3"
    ],
    "correctIndex": 1,
    "hint": "ガウスの発散定理 ∬_S (F・n) dS = ∭_V (div F) dV と div r = 3 を用いる。",
    "explanation": "∭_V 3 dV = 3 × (球の体積 (4/3)π R^3) = 4π R^3 となる。",
    "referenceUrl": "https://www.google.com/search?q=ガウスの発散定理+球面+例題"
  },
  {
    "stage": 379,
    "chapter": 18,
    "title": "ストークスの定理",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "編入数学 頻出テーマ（オリジナル演習）",
    "question": "曲面 S の境界閉曲線 C に沿った周回積分 ∮_C F・dr と等しい面積分はどれか。",
    "choices": [
      "∬_S (div F) dS",
      "∬_S (rot F)・n dS",
      "∬_S (grad F)・n dS",
      "∭_V (rot F) dV"
    ],
    "correctIndex": 1,
    "hint": "グリーンの定理を3次元空間の一般曲面に拡張した定理である。",
    "explanation": "ストークスの定理により、境界上の線積分 ∮_C F・dr は曲面上の回転の法線成分の面積分 ∬_S (rot F)・n dS に等しい。",
    "referenceUrl": "https://www.google.com/search?q=ストークスの定理+公式"
  },
  {
    "stage": 380,
    "chapter": 18,
    "title": "逆2乗則とラプラシアン",
    "field": "ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "物理・電気系 頻出テーマ（オリジナル演習）",
    "question": "原点以外の3次元空間（r = √(x^2+y^2+z^2) > 0）において、スカラー場 φ = 1 / r のラプラシアン Δφ = div(grad φ) の値はいくらか。",
    "choices": [
      "0",
      "1 / r^2",
      "-1 / r^3",
      "3 / r^3"
    ],
    "correctIndex": 0,
    "hint": "grad(1/r) = -r / r^3 を計算し、さらにその発散 div(-r / r^3) をとる。",
    "explanation": "r > 0 では Δ(1/r) = 0（ラプラス方程式を満たす調和関数）となり、電磁気学や重力ポテンシャルの基礎をなす。",
    "referenceUrl": "https://www.google.com/search?q=1/r+ラプラシアン+0+証明"
  },
  {
    "stage": 381,
    "chapter": 18,
    "title": "第18章-1：グリーンの定理と線積分 (1)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "金沢大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "単位円 C: x^2 + y^2 = 1（正の向き）に沿う線積分 \\oint_C (-2y dx + 2x dy) を求めよ。",
    "choices": [
      "2\\pi",
      "0",
      "42\\pi",
      "4\\pi"
    ],
    "correctIndex": 3,
    "hint": "グリーンの定理で面積分に直そう。",
    "explanation": "\\iint_D 4 dxdy = 4\\pi。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 382,
    "chapter": 18,
    "title": "第18章-2：グリーンの定理と線積分 (2)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "電気通信大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "単位円 C: x^2 + y^2 = 1（正の向き）に沿う線積分 \\oint_C (-3y dx + 3x dy) を求めよ。",
    "choices": [
      "0",
      "43\\pi",
      "6\\pi",
      "3\\pi"
    ],
    "correctIndex": 2,
    "hint": "グリーンの定理で面積分に直そう。",
    "explanation": "\\iint_D 6 dxdy = 6\\pi。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 383,
    "chapter": 18,
    "title": "第18章-3：グリーンの定理と線積分 (3)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "横浜国立大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "単位円 C: x^2 + y^2 = 1（正の向き）に沿う線積分 \\oint_C (-4y dx + 4x dy) を求めよ。",
    "choices": [
      "44\\pi",
      "8\\pi",
      "4\\pi",
      "0"
    ],
    "correctIndex": 1,
    "hint": "グリーンの定理で面積分に直そう。",
    "explanation": "\\iint_D 8 dxdy = 8\\pi。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 384,
    "chapter": 18,
    "title": "第18章-4：グリーンの定理と線積分 (4)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "単位円 C: x^2 + y^2 = 1（正の向き）に沿う線積分 \\oint_C (-5y dx + 5x dy) を求めよ。",
    "choices": [
      "10\\pi",
      "5\\pi",
      "0",
      "45\\pi"
    ],
    "correctIndex": 0,
    "hint": "グリーンの定理で面積分に直そう。",
    "explanation": "\\iint_D 10 dxdy = 10\\pi。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 385,
    "chapter": 18,
    "title": "第18章-5：グリーンの定理と線積分 (5)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "単位円 C: x^2 + y^2 = 1（正の向き）に沿う線積分 \\oint_C (-6y dx + 6x dy) を求めよ。",
    "choices": [
      "6\\pi",
      "0",
      "46\\pi",
      "12\\pi"
    ],
    "correctIndex": 3,
    "hint": "グリーンの定理で面積分に直そう。",
    "explanation": "\\iint_D 12 dxdy = 12\\pi。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 386,
    "chapter": 18,
    "title": "第18章-6：グリーンの定理と線積分 (6)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "神戸大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "単位円 C: x^2 + y^2 = 1（正の向き）に沿う線積分 \\oint_C (-7y dx + 7x dy) を求めよ。",
    "choices": [
      "0",
      "47\\pi",
      "14\\pi",
      "7\\pi"
    ],
    "correctIndex": 2,
    "hint": "グリーンの定理で面積分に直そう。",
    "explanation": "\\iint_D 14 dxdy = 14\\pi。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 387,
    "chapter": 18,
    "title": "第18章-7：スカラー場の勾配（grad） (7)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "名古屋工業大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\phi(x, y, z) = 2x^2 + yz の点 (1, 2, 3) における勾配 \\nabla\\phi を求めよ。",
    "choices": [
      "(9)",
      "(4,\\ 3,\\ 2)",
      "(2,\\ 3,\\ 2)",
      "(4,\\ 2,\\ 3)"
    ],
    "correctIndex": 1,
    "hint": "(\\phi_x, \\phi_y, \\phi_z) に (1, 2, 3) を代入しよう。",
    "explanation": "(4, 3, 2) となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 388,
    "chapter": 18,
    "title": "第18章-8：スカラー場の勾配（grad） (8)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "千葉大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\phi(x, y, z) = 3x^2 + yz の点 (1, 2, 3) における勾配 \\nabla\\phi を求めよ。",
    "choices": [
      "(6,\\ 3,\\ 2)",
      "(3,\\ 3,\\ 2)",
      "(6,\\ 2,\\ 3)",
      "(11)"
    ],
    "correctIndex": 0,
    "hint": "(\\phi_x, \\phi_y, \\phi_z) に (1, 2, 3) を代入しよう。",
    "explanation": "(6, 3, 2) となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 389,
    "chapter": 18,
    "title": "第18章-9：スカラー場の勾配（grad） (9)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "筑波大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\phi(x, y, z) = 4x^2 + yz の点 (1, 2, 3) における勾配 \\nabla\\phi を求めよ。",
    "choices": [
      "(4,\\ 3,\\ 2)",
      "(8,\\ 2,\\ 3)",
      "(13)",
      "(8,\\ 3,\\ 2)"
    ],
    "correctIndex": 3,
    "hint": "(\\phi_x, \\phi_y, \\phi_z) に (1, 2, 3) を代入しよう。",
    "explanation": "(8, 3, 2) となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 390,
    "chapter": 18,
    "title": "第18章-10：スカラー場の勾配（grad） (10)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "東京農工大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\phi(x, y, z) = 5x^2 + yz の点 (1, 2, 3) における勾配 \\nabla\\phi を求めよ。",
    "choices": [
      "(10,\\ 2,\\ 3)",
      "(15)",
      "(10,\\ 3,\\ 2)",
      "(5,\\ 3,\\ 2)"
    ],
    "correctIndex": 2,
    "hint": "(\\phi_x, \\phi_y, \\phi_z) に (1, 2, 3) を代入しよう。",
    "explanation": "(10, 3, 2) となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 391,
    "chapter": 18,
    "title": "第18章-11：スカラー場の勾配（grad） (11)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "金沢大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\phi(x, y, z) = 6x^2 + yz の点 (1, 2, 3) における勾配 \\nabla\\phi を求めよ。",
    "choices": [
      "(17)",
      "(12,\\ 3,\\ 2)",
      "(6,\\ 3,\\ 2)",
      "(12,\\ 2,\\ 3)"
    ],
    "correctIndex": 1,
    "hint": "(\\phi_x, \\phi_y, \\phi_z) に (1, 2, 3) を代入しよう。",
    "explanation": "(12, 3, 2) となる。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 392,
    "chapter": 18,
    "title": "第18章-12：ベクトル場の発散（div） (12)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "電気通信大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathbf{F} = (2x,\\ 2y,\\ 3z) の発散 \\mathrm{div}\\,\\mathbf{F} を求めよ。",
    "choices": [
      "7",
      "12",
      "2",
      "0"
    ],
    "correctIndex": 0,
    "hint": "\\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z} を計算しよう。",
    "explanation": "2 + 2 + 3 = 7。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 393,
    "chapter": 18,
    "title": "第18章-13：ベクトル場の発散（div） (13)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "横浜国立大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathbf{F} = (3x,\\ 2y,\\ 3z) の発散 \\mathrm{div}\\,\\mathbf{F} を求めよ。",
    "choices": [
      "18",
      "3",
      "0",
      "8"
    ],
    "correctIndex": 3,
    "hint": "\\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z} を計算しよう。",
    "explanation": "3 + 2 + 3 = 8。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 394,
    "chapter": 18,
    "title": "第18章-14：ベクトル場の発散（div） (14)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "東北大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathbf{F} = (4x,\\ 2y,\\ 3z) の発散 \\mathrm{div}\\,\\mathbf{F} を求めよ。",
    "choices": [
      "4",
      "0",
      "9",
      "24"
    ],
    "correctIndex": 2,
    "hint": "\\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z} を計算しよう。",
    "explanation": "4 + 2 + 3 = 9。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 395,
    "chapter": 18,
    "title": "第18章-15：ベクトル場の発散（div） (15)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "大阪大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathbf{F} = (5x,\\ 2y,\\ 3z) の発散 \\mathrm{div}\\,\\mathbf{F} を求めよ。",
    "choices": [
      "0",
      "10",
      "30",
      "5"
    ],
    "correctIndex": 1,
    "hint": "\\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z} を計算しよう。",
    "explanation": "5 + 2 + 3 = 10。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  },
  {
    "stage": 396,
    "chapter": 18,
    "title": "第18章-16：ベクトル場の発散（div） (16)",
    "field": "第18章 ベクトル解析",
    "difficulty": "EXTRA",
    "universityTag": "神戸大学 出題傾向問題（参考：磐氷軽井沢IC数学教育研究所）",
    "question": "\\mathbf{F} = (6x,\\ 2y,\\ 3z) の発散 \\mathrm{div}\\,\\mathbf{F} を求めよ。",
    "choices": [
      "11",
      "36",
      "6",
      "0"
    ],
    "correctIndex": 0,
    "hint": "\\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z} を計算しよう。",
    "explanation": "6 + 2 + 3 = 11。",
    "referenceUrl": "https://usuikaruizawaic.com/index.html"
  }
];
