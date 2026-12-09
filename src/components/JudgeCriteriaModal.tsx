import { createAutoDarkStyleSheet } from '../hooks/createAutoDarkStyleSheet';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface JudgeCriteriaModalProps {
  visible: boolean;
  onClose: () => void;
}

const GRADE_ITEMS = [
  {
    grade: 'S',
    range: '95pt〜100pt',
    title: '合格最有力',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#93C5FD',
    desc: '過去合格者データ（4件以上）と最難関・難関大向けの厳格化補正（最大-15pt）を差し引いた上でも基準を大きく上回る最上位水準です。過去問の仕上げとケアレスミス防止で盤石にできます。',
  },
  {
    grade: 'A',
    range: '81pt〜94pt',
    title: '合格有力',
    color: '#059669',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    desc: '志望学部・コースの合格水準を安定して満たしており、本命校として十分戦える水準です。専門科目の過去問演習で取りこぼしを防ぐ段階です。',
  },
  {
    grade: 'B',
    range: '67pt〜80pt',
    title: '合格圏',
    color: '#0284C7',
    bg: '#F0F9FF',
    border: '#BAE6FD',
    desc: '合格ラインに到達していますが、当日の専門試験や面接・口頭試問の出来次第で合否が分かれる水準です。弱点分野の補強が有効です。',
  },
  {
    grade: 'C',
    range: '53pt〜66pt',
    title: '合格まであと一歩',
    color: '#D97706',
    bg: '#FFFBEB',
    border: '#FDE68A',
    desc: '合格基準まであと1段階の差がある水準です。TOEICのスコアアップ（頭打ち校を除く）や直前期の専門対策でB〜A判定への引き上げが狙えます。',
  },
  {
    grade: 'D',
    range: '39pt〜52pt',
    title: '要対策',
    color: '#EA580C',
    bg: '#FFF7ED',
    border: '#FED7AA',
    desc: '現在の数値では志望コースの合格水準に対して不足がある水準です。基礎学力の底上げと併願校の確保を並行して進める必要があります。',
  },
  {
    grade: 'E',
    range: '0pt〜38pt',
    title: '大幅な強化が必要',
    color: '#DC2626',
    bg: '#FEF2F2',
    border: '#FECACA',
    desc: '現時点ではデータ不足、または合格基準との乖離が大きい水準です。まずは目標スコア・学習時間の入力と基礎固めから始めましょう。',
  },
];

export const JudgeCriteriaModal: React.FC<JudgeCriteriaModalProps> = ({
  visible,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>合否判定の算出ロジックと基準</Text>
            <Text style={styles.headerSub}>
              募集要項・学部コース別倍率・厳格化補正の詳細
            </Text>
          </View>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>閉じる</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. ランク基準 */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>1. 100点満点換算と S〜E ランク基準</Text>
            <Text style={styles.sectionLead}>
              各志望校の過去合格統計・募集要項の配点比率・学部コース別難易度をもとに現在のプロフィールを100点満点でスコア化し、6段階で厳格に判定します。
            </Text>

            <View style={styles.gradeList}>
              {GRADE_ITEMS.map((item) => (
                <View key={item.grade} style={styles.gradeItem}>
                  <View
                    style={[
                      styles.gradeBadge,
                      { backgroundColor: item.bg, borderColor: item.border },
                    ]}
                  >
                    <Text style={[styles.gradeLetter, { color: item.color }]}>
                      {item.grade}
                    </Text>
                    <Text style={[styles.gradeRange, { color: item.color }]}>
                      {item.range}
                    </Text>
                  </View>
                  <View style={styles.gradeBody}>
                    <Text style={styles.gradeTitle}>{item.title}</Text>
                    <Text style={styles.gradeDesc}>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* 2. 選抜方式別ウェイト */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>2. 募集要項の選抜方式別ウェイト調整</Text>
            <Text style={styles.sectionLead}>
              高専編入では大学・学部ごとに英語や調査書の扱いが大きく異なるため、3つの選抜タイプ別に評価配分を切り替えています。
            </Text>

            <View style={styles.policyBox}>
              <Text style={styles.policyTitle}>
                ① TOEIC必須・スコア提出型
              </Text>
              <Text style={styles.policyText}>
                ・配点比重：TOEIC 34% / 席次・平均点 32〜40% / 学習量・専門準備 26〜34%{'\n'}
                ・外部英語スコアが合否に直結するため、合格者中央値およびコース基準点との差を重視して算出します。
              </Text>
            </View>

            <View style={styles.policyBox}>
              <Text style={styles.policyTitle}>
                ② 独自英語筆記試験型
              </Text>
              <Text style={styles.policyText}>
                ・配点比重：TOEIC（基礎英語力指標）14% / 席次・平均点 36〜48% / 学習量・専門準備 38〜50%{'\n'}
                ・TOEIC提出が不要または参考扱いのため、高専での席次・専門科目の完成度をより重視します。
              </Text>
            </View>

            <View style={styles.policyBox}>
              <Text style={styles.policyTitle}>
                ③ 新設枠・書類・口頭試問重視型
              </Text>
              <Text style={styles.policyText}>
                ・配点比重：英語資格 30% / 席次・平均点 46% / 学習量・書類準備 24%{'\n'}
                ・書類審査・面接・口頭試問の比重が高く、高専での成績（席次・個人平均点）と志望理由・研究計画が強く評価されます。
              </Text>
            </View>
          </View>

          {/* 3. 厳格化ルールとコース別補正 */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>3. 厳格化ルールと学部・コース別補正</Text>

            <View style={styles.ruleBlock}>
              <Text style={styles.ruleHeading}>・大学階層別の厳格減点と併願バイアス補正</Text>
              <Text style={styles.ruleBody}>
                体験記データは難関大併願者の高スコアに引っ張られる傾向があるため、大学難易度に応じた基礎厳格減点（最難関校 -15pt / 上位国立・早稲田 -12pt）を適用し、甘い判定を排除しています。
              </Text>
            </View>

            <View style={styles.ruleBlock}>
              <Text style={styles.ruleHeading}>・学部・コース別の倍率＆出題特性オーバーライド</Text>
              <Text style={styles.ruleBody}>
                同じ大学でも倍率や出題形式が異なるため、コース別に個別補正を行います。{'\n'}
                - 情報・知能・データサイエンス系：全国的な高倍率（3.5〜4.5倍超）を加味し基準を厳格化{'\n'}
                - 建築・デザイン系：ポートフォリオ・実技/製図対策の必要性を明示{'\n'}
                - 機電・航空・化学バイオ系：専門筆記（数学・物理・専門科目）の比重を反映
              </Text>
            </View>

            <View style={styles.ruleBlock}>
              <Text style={styles.ruleHeading}>・TOEIC頭打ち上限・TOEFL必須枠の反映</Text>
              <Text style={styles.ruleBody}>
                室蘭工業大（500点上限）・茨城大（700点上限）・岐阜大（730点上限）など英語換算に満点上限がある大学は上限値で頭打ち計算します。また京都大学工学部情報学科などTOEFL iBT提出が必須のコースは判定上限をB（79pt）に制限し警告を表示します。
              </Text>
            </View>

            <View style={[styles.ruleBlock, { marginBottom: 0 }]}>
              <Text style={styles.ruleHeading}>・S判定の付与条件と少サンプル校の上限</Text>
              <Text style={styles.ruleBody}>
                過去合格サンプルが4件以上蓄積され、かつ厳格化補正後のスコアが95pt以上の場合のみS判定を付与します。データ3件以下の大学・新設枠は過大評価を防ぐため判定上限を92pt以下に制限しています。
              </Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = createAutoDarkStyleSheet(StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSub: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 36,
    gap: 12,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  sectionLead: {
    fontSize: 12,
    lineHeight: 18,
    color: '#475569',
    marginBottom: 12,
  },
  gradeList: {
    gap: 8,
  },
  gradeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    gap: 10,
  },
  gradeBadge: {
    width: 68,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeLetter: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
  },
  gradeRange: {
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
  },
  gradeBody: {
    flex: 1,
  },
  gradeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  gradeDesc: {
    fontSize: 11,
    lineHeight: 16,
    color: '#475569',
  },
  policyBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 8,
  },
  policyTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  policyText: {
    fontSize: 11,
    lineHeight: 17,
    color: '#475569',
  },
  ruleBlock: {
    marginBottom: 12,
  },
  ruleHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  ruleBody: {
    fontSize: 11,
    lineHeight: 17,
    color: '#475569',
  },
}));

export default JudgeCriteriaModal;
