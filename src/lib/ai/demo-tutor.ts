import { formatBand } from "../utils";
import type { EvaluationView } from "../types";

/** Lower-case, strip Vietnamese diacritics so "điểm", "diem" and "Điểm" all match. */
function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9/]+/g, " ");
}

interface FaqEntry {
  keywords: string[];
  answer: string;
}

const FAQ: FaqEntry[] = [
  {
    keywords: ["tinh diem", "cach tinh", "overall", "lam tron", "band score", "calculate", "rounding"],
    answer: `**Cách tính điểm IELTS (overall band):**
- Mỗi kỹ năng (Listening, Reading, Writing, Speaking) được chấm từ 0–9, bước 0.5.
- Overall = trung bình cộng 4 kỹ năng, làm tròn đến 0.5 gần nhất: **.25 → .5**, **.75 → lên band kế tiếp**.
- Ví dụ: L 6.5, R 6.5, W 5.5, S 6.0 → trung bình 6.125 → **6.0**. L 7.0, R 6.5, W 6.0, S 6.5 → 6.5.
- Writing có 4 tiêu chí (TR/TA, CC, LR, GRA), Task 2 chiếm trọng số gấp đôi Task 1.`,
  },
  {
    keywords: ["task 1", "overview", "bieu do", "chart", "graph", "bar chart", "line graph"],
    answer: `**Writing Task 1 — công thức 4 đoạn:**
- **Introduction:** paraphrase đề (không chép nguyên văn).
- **Overview:** 2 đặc điểm nổi bật nhất (xu hướng chính, cao/thấp nhất). Không có overview → Task Achievement khó vượt **5.0**.
- **Body 1 & 2:** nhóm số liệu và **so sánh** có số cụ thể ("rose sharply from 20% to 45%").
- Không đưa ý kiến cá nhân; viết tối thiểu **150 từ**, khoảng 20 phút.`,
  },
  {
    keywords: ["task 2", "essay", "mo bai", "than bai", "ket bai", "introduction", "opinion", "nghi luan"],
    answer: `**Writing Task 2 — bố cục an toàn (250–300 từ):**
- **Mở bài (2 câu):** paraphrase đề + nêu rõ quan điểm (thesis).
- **Thân bài 1 & 2:** mỗi đoạn 1 ý chính → giải thích → ví dụ cụ thể.
- **Kết bài:** nhắc lại quan điểm, không thêm ý mới.
- Trả lời **đủ mọi phần** của đề (ví dụ "discuss both views **and** give your opinion").
- Tránh lạm dụng linking words kiểu "Firstly, Secondly, Moreover" ở mọi câu — giám khảo trừ điểm CC.`,
  },
  {
    keywords: ["speaking", "luyen noi", "ky nang noi", "fluency", "troi chay", "part 2", "cue card", "um", "uh"],
    answer: `**Mẹo Speaking:**
- Part 1: trả lời 2–3 câu (ý chính + lý do/ví dụ), đừng chỉ "Yes, I do."
- Part 2: dùng 1 phút chuẩn bị ghi **từ khoá**, nói đủ 2 phút theo trình tự thời gian hoặc theo các gợi ý trên thẻ.
- Part 3: dùng công thức **Answer → Reason → Example → (Contrast)**.
- Thay "um/ah" bằng cụm câu giờ tự nhiên: *"Well, let me think…"*, *"That's an interesting question…"*.
- Người Việt hay nuốt **âm cuối** (/s/, /t/, /d/, /ks/) — luyện bằng cách thu âm và nghe lại.`,
  },
  {
    keywords: ["listening", "luyen nghe", "ky nang nghe"],
    answer: `**Mẹo Listening:**
- Đọc trước câu hỏi, gạch chân từ khoá và đoán **loại từ** cần điền (số, tên, danh từ số nhiều…).
- Chú ý **bẫy thay đổi đáp án** ("Oh sorry, I mean Tuesday").
- Kiểm tra chính tả và số ít/số nhiều — sai chính tả = sai câu.
- Luyện nghe chép chính tả (dictation) 10–15 phút mỗi ngày với giọng Anh, Úc.`,
  },
  {
    keywords: ["reading", "doc hieu", "true false", "not given", "tfng", "skim", "scan"],
    answer: `**Mẹo Reading:**
- **Skim** đọc lướt ý chính từng đoạn, **scan** tìm tên riêng, số, từ khoá.
- TRUE/FALSE/NOT GIVEN: FALSE = bài nói **ngược lại**; NOT GIVEN = bài **không đề cập** đủ thông tin.
- Câu hỏi thường **paraphrase** bài đọc — tìm từ đồng nghĩa, không tìm từ y hệt.
- Không dành quá 20 phút cho một passage.`,
  },
  {
    keywords: ["tu vung", "vocabulary", "hoc tu", "nho tu", "collocation"],
    answer: `**Học từ vựng hiệu quả:**
- Học theo **cụm (collocation)**: *make a decision*, *pose a threat*, *a significant increase*.
- Ôn bằng **lặp lại ngắt quãng** — dùng mục *Vocabulary* trong app (flashcards SM-2), mỗi ngày 15–20 phút.
- Mỗi từ mới: tự đặt 1 câu liên quan đến chủ đề IELTS (Education, Environment, Technology…).
- Ưu tiên từ chính xác, tự nhiên hơn là từ "khủng" hiếm gặp.`,
  },
  {
    keywords: ["lo trinh", "ke hoach", "study plan", "bao lau", "how long", "plan"],
    answer: `**Gợi ý lộ trình (tăng ~0.5–1.0 band mỗi 2–3 tháng nếu học đều):**
- **Hằng ngày (45–60 phút):** 15' từ vựng, 20' Listening/Reading, 15' Writing hoặc Speaking.
- **Mỗi tuần:** 1 bài Writing Task 2 + 1 bài Task 1 có chấm, 1 lần Speaking full test.
- **Mỗi 2 tuần:** làm 1 bài Reading/Listening tính giờ để theo dõi band.
- Đặt mục tiêu trong *Goal settings* ở Dashboard để app gợi ý kế hoạch mỗi ngày.`,
  },
  {
    keywords: ["a an the", "a/an/the", "mao tu", "article"],
    answer: `**Mạo từ (articles) a / an / the:**
- **a/an**: danh từ đếm được số ít, nhắc lần đầu: *a computer*, *an hour* (theo **âm**, không theo chữ).
- **the**: đã xác định/nhắc trước đó, hoặc duy nhất: *the government*, *the internet*.
- **Không mạo từ**: danh từ số nhiều/không đếm được nói chung: *Children need education.*
- Lỗi hay gặp: ~~the~~ people nowadays…, ~~a~~ information.`,
  },
  {
    keywords: ["hien tai hoan thanh", "present perfect", "past simple", "qua khu don"],
    answer: `**Present perfect vs Past simple:**
- **Past simple**: hành động kết thúc tại thời điểm **xác định** trong quá khứ: *I visited Hue **in 2022**.*
- **Present perfect**: kinh nghiệm hoặc kết quả liên quan hiện tại, **không nêu thời điểm**: *I **have visited** Hue twice.*
- Dấu hiệu: *since, for, already, yet, ever, so far* → thường dùng present perfect.`,
  },
  {
    keywords: ["affect", "effect"],
    answer: `**Affect vs Effect:**
- **affect** (động từ): *Pollution **affects** our health.*
- **effect** (danh từ): *Pollution has a negative **effect on** our health.*
- Mẹo nhớ: **A**ffect = **A**ction (động từ), **E**ffect = **E**nd result (danh từ).`,
  },
];

/** Phrases showing the student asks about their own graded work rather than a general topic. */
const OWN_WORK = [
  "bai cua minh", "bai cua toi", "bai cua em", "bai nay", "bai lam", "cua minh", "cua toi", "cua em", "ket qua",
  "my essay", "my answer", "my result", "my score", "my writing", "my speaking", "my mistakes",
];

/** True when every word of `phrase` appears consecutively as whole words in the normalised question. */
function hasPhrase(normalisedQuestion: string, phrase: string): boolean {
  return ` ${normalisedQuestion} `.includes(` ${phrase} `);
}

function explainEvaluation(evaluation: EvaluationView): string {
  const weakest = [...evaluation.criteria].sort((a, b) => a.band - b.band)[0];
  const corrections = evaluation.inlineCorrections
    .slice(0, 3)
    .map((c) => `- "${c.original}" → **${c.corrected}** (${c.errorType}): ${c.explanationVi}`)
    .join("\n");
  return [
    `**Bài của bạn đạt ${formatBand(evaluation.overallBand)}.** ${evaluation.summaryVi || evaluation.summaryEn}`,
    weakest ? `\nTiêu chí cần cải thiện nhất là **${weakest.name} (${formatBand(weakest.band)})**: ${weakest.feedbackVi || weakest.feedbackEn}` : "",
    corrections ? `\n**Những lỗi nên sửa trước:**\n${corrections}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const DEFAULT_ANSWER = `Mình đang chạy ở **chế độ Demo** (chưa cấu hình API_KEY), nên chỉ trả lời được một số chủ đề có sẵn:
- Cách tính điểm IELTS
- Writing Task 1 / Task 2, mẹo Speaking, Listening, Reading
- Học từ vựng, lộ trình ôn thi
- Mạo từ a/an/the, present perfect vs past simple, affect vs effect

Hãy thử hỏi về một trong các chủ đề trên. Để hỏi bất kỳ câu nào về tiếng Anh, thêm \`API_KEY\` vào file \`.env\`.`;

/** Keyword-matched answers used when no AI provider is configured. */
export function demoTutorReply(question: string, evaluation: EvaluationView | null): string {
  const q = normalise(question).trim();
  if (evaluation && OWN_WORK.some((p) => hasPhrase(q, p))) return explainEvaluation(evaluation);
  const match = FAQ.find((entry) => entry.keywords.some((k) => hasPhrase(q, k)));
  if (match) return match.answer;
  if (evaluation) return explainEvaluation(evaluation);
  return DEFAULT_ANSWER;
}
