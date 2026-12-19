/**
 * Đề luyện thi tốt nghiệp THPT môn Tiếng Anh theo cấu trúc áp dụng từ năm 2025 (Chương trình GDPT 2018):
 * 40 câu trắc nghiệm · 50 phút · 0,25 điểm/câu.
 *   Câu 1–6   đọc điền: thông báo / quảng cáo
 *   Câu 7–12  đọc điền: tờ rơi / thông tin
 *   Câu 13–17 sắp xếp câu thành hội thoại / thư / đoạn văn
 *   Câu 18–22 điền câu, mệnh đề vào đoạn văn
 *   Câu 23–30 đọc hiểu 1 (8 câu)
 *   Câu 31–40 đọc hiểu 2 (10 câu)
 * Nội dung do IELTS Pathway biên soạn mới theo đúng định dạng, không sao chép đề chính thức.
 */
import type { SeedQuestion } from "./reading";

export interface ThptSection {
  title: string;
  instructions: string;
  passage: string;
  questions: SeedQuestion[];
}

export interface ThptTest {
  slug: string;
  title: string;
  description: string;
  sections: ThptSection[];
}

const KEYS = ["A", "B", "C", "D"] as const;

/** Builds an MCQ: options are given in A–D order, `answer` is the correct letter. */
function q(
  order: number,
  questionText: string,
  options: [string, string, string, string],
  answer: (typeof KEYS)[number],
  explanationVi: string,
  evidenceQuote?: string,
  explanationEn = "",
): SeedQuestion {
  return {
    order,
    type: "MCQ",
    // The room numbers questions itself, so "Question 7: …" is shown as "…".
    questionText: questionText.replace(/^Question \d+:?\s*/, "") || "Choose the best option.",
    options: options.map((text, i) => ({ key: KEYS[i], text })),
    correctAnswer: answer,
    evidenceQuote,
    explanationVi,
    explanationEn: explanationEn || `Correct answer: ${answer}. ${options[KEYS.indexOf(answer)]}`,
  };
}

const MARK_BLANK = "Read the following text and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks.";
const MARK_ORDER = "Mark the letter A, B, C or D on your answer sheet to indicate the best arrangement of utterances or sentences to make a meaningful exchange or text.";
const MARK_READ = "Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the best answer to each of the following questions.";

// ─────────────────────────────────────────────────────────────────────────────
// ĐỀ SỐ 1
// ─────────────────────────────────────────────────────────────────────────────

const t1Part1 = `GREEN SATURDAY AT RIVERSIDE PARK

Are you looking for a meaningful way to spend your weekend? Join our community clean-up and help us make Riverside Park a (1) _______ place for everyone!

• Volunteers (2) _______ before 8 a.m. will receive a free reusable water bottle.
• Gloves, bags and snacks are provided, so you don't need to (3) _______ anything except your enthusiasm.
• Our team leaders will (4) _______ you through every step, from sorting rubbish to planting young trees.
• Families are welcome! Children under 12 must be accompanied (5) _______ an adult.

Don't miss this chance to (6) _______ a difference. Register now at greensaturday.org!`;

const t1Part2 = `HEALTHY SCREEN HABITS FOR TEENAGERS

Spending hours on phones and computers can affect your sleep, your eyesight and your mood. Here are some simple ways to take back control.

Facts and figures
• (7) _______ teenagers spend more than seven hours a day looking at screens, not including schoolwork.
• Blue light from devices can make it harder to fall asleep, (8) _______ reduces concentration the next day.

What you can do
• Turn (9) _______ notifications for apps you don't need, so you are not constantly distracted.
• Keep your phone out of the bedroom and use a traditional alarm clock (10) _______.
• Follow the 20-20-20 rule: every 20 minutes, look at something 20 feet away for 20 seconds to (11) _______ eye strain.
• Replace one hour of scrolling with a hobby, a sport or a (12) _______ conversation with your family.`;

const t1Part3 = `Question 13
a. Lan: Really? I thought it was only for final-year students.
b. Minh: Have you heard that the school is organising a career fair next week?
c. Minh: No, everyone can go. You should come and ask about university courses.

Question 14
a. Customer: Great. Could I pay by card?
b. Shop assistant: Good morning. How can I help you?
c. Shop assistant: Of course. We accept all major cards.
d. Customer: I'm looking for a birthday present for my grandmother, maybe a warm scarf.
e. Shop assistant: These wool scarves are very popular, and they're on sale this week.

Question 15
Dear Mr Hoang,
a. During my stay, I had the opportunity to practise English every day with students from five different countries.
b. I am writing to thank you for recommending me for the summer exchange programme in Singapore.
c. I would be delighted to share my experience with younger students at our school if you think it would be useful.
d. Most importantly, the programme helped me become more confident and independent.
e. Once again, thank you for your support and encouragement.
Yours sincerely,
Thu Ha

Question 16
a. As a result, many young people now see recycling as part of their daily routine rather than a duty.
b. In recent years, schools across Viet Nam have introduced programmes that teach students to sort waste at source.
c. However, experts warn that recycling alone is not enough unless we also consume less.
d. These programmes often include competitions in which classes collect plastic bottles and paper.
e. Reducing the amount we buy, therefore, should be the first step in protecting the environment.

Question 17
a. First, it allows learners to study at their own pace and review difficult lessons as many times as they need.
b. Online learning has become a popular choice for students of all ages.
c. Despite these drawbacks, online learning is likely to remain an important part of modern education.
d. On the other hand, it requires strong self-discipline, and some students feel isolated without classmates.
e. Second, it saves time and money that would otherwise be spent on travelling.`;

const t1Part4 = `THE MEKONG DELTA'S FLOATING MARKETS

For more than a century, floating markets have been at the heart of life in the Mekong Delta. Each morning before sunrise, hundreds of boats gather at places such as Cai Rang in Can Tho, (18) _______. Instead of shouting, sellers hang samples of their products from a tall pole called a "cây bẹo", so that customers can see from a distance what is on offer.

In recent decades, however, the markets have faced serious challenges. As new roads and bridges have been built across the delta, (19) _______. Many young people have also left their home villages to look for jobs in factories and cities, which means fewer families are willing to continue the trade.

Local authorities and tourism companies are now trying to protect this unique tradition. Some have created tours (20) _______, while others offer training to help traders sell to international visitors. Critics worry that the markets may become performances for tourists rather than real places of business. (21) _______ a market that exists only for visitors would lose the very character that makes it attractive.

Ultimately, the future of the floating markets depends on finding a balance between preservation and change. If this balance can be achieved, (22) _______.`;

const t1Part5 = `WHY TEENAGERS NEED MORE SLEEP

[I] Most adults need around seven to eight hours of sleep a night, but scientists say teenagers need between eight and ten. Yet surveys in many countries show that the majority of secondary school students get far less than this, especially on school nights. Lack of sleep is not simply a matter of feeling tired; it can affect almost every aspect of a young person's life.

[II] One reason teenagers struggle to sleep early is biological. During puberty, the body starts releasing melatonin, the hormone that makes us feel sleepy, about two hours later than it does in children. As a result, many teenagers do not feel tired until eleven o'clock or even midnight. When they have to wake up at six for school, they are left with a serious "sleep debt" that builds up over the week.

[III] Modern habits make the problem worse. Smartphones, tablets and laptops give off blue light, which tricks the brain into thinking it is still daytime. Social media and online games are also designed to keep users engaged for as long as possible, so a quick look at a phone before bed can easily turn into an hour of scrolling.

[IV] The consequences can be serious. Studies have linked insufficient sleep among teenagers to poor concentration, lower exam results and a greater risk of accidents. Sleep-deprived students are also more likely to suffer from anxiety and low mood, and they tend to make unhealthy food choices.

[V] Some schools have responded by starting lessons later in the morning. In places where this has been tried, attendance has improved and students report feeling more alert in class. Experts also recommend that families agree on simple rules, such as switching off screens an hour before bedtime and keeping a regular sleep schedule, even at weekends.`;

const t1Part6 = `AI IN THE CLASSROOM: FRIEND OR FOE?

[I] When ChatGPT and similar tools became widely available, many teachers reacted with alarm. (A) Some schools banned them outright, fearing that students would simply ask a machine to write their essays. (B) A few years later, the conversation has shifted. (C) Rather than asking whether artificial intelligence (AI) belongs in education, educators are increasingly asking how it can be used responsibly. (D)

[II] Supporters argue that AI can offer something that overcrowded classrooms rarely provide: personalised attention. An AI tutor can explain a difficult maths problem in several different ways, adjusting its explanations to the learner's level, and it never runs out of patience. For students in rural areas, where qualified teachers are often in short supply, such tools could help to narrow the gap with their peers in big cities. AI can also reduce teachers' workload by marking multiple-choice tests and drafting lesson materials, giving them more time to focus on the human side of teaching.

[III] Nevertheless, the risks are real. AI systems sometimes produce answers that sound convincing but are factually wrong, a problem researchers call "hallucination". Students who rely on these tools without checking their output may absorb errors without realising it. There are also concerns about privacy, since many AI services collect large amounts of data about their users. Perhaps the most serious worry is that over-reliance on AI could weaken students' ability to think independently. If a machine can summarise a novel in seconds, why would anyone read it?

[IV] Many experts believe the answer lies not in banning AI but in teaching AI literacy. This means helping students understand how these tools work, what their limitations are, and when it is appropriate to use them. Some teachers now design assignments that require students to critique an AI-generated answer, identifying its mistakes and improving it. Others ask learners to submit the prompts they used along with their final work, making the process as visible as the product.

[V] Ultimately, technology has always changed the way people learn, from the printing press to the calculator to the internet. Each time, there were fears that the new tool would make people lazy, and each time, education adapted. AI is likely to follow the same pattern, provided that schools, families and policymakers work together to ensure that it supports rather than replaces human thinking.`;

const test1: ThptTest = {
  slug: "thpt-de-luyen-so-1",
  title: "Đề luyện thi tốt nghiệp THPT · Tiếng Anh · Đề số 1",
  description: "Đủ 40 câu theo cấu trúc mới: quảng cáo, tờ rơi, sắp xếp câu, điền câu và 2 bài đọc hiểu (giấc ngủ tuổi teen, AI trong lớp học).",
  sections: [
    {
      title: "Advertisement · Green Saturday",
      instructions: MARK_BLANK,
      passage: t1Part1,
      questions: [
        q(1, "Question 1: help us make Riverside Park a (1) _______ place", ["clean", "cleaner", "cleanly", "cleanliness"], "B",
          "Cấu trúc make + O + adj: 'make Riverside Park a cleaner place' (làm cho công viên trở thành nơi sạch hơn). Trước danh từ 'place' cần tính từ; so sánh hơn 'cleaner' hợp nghĩa vì công viên sẽ sạch hơn hiện tại. 'cleanly' là trạng từ, 'cleanliness' là danh từ.",
          "a (1) _______ place for everyone"),
        q(2, "Question 2: Volunteers (2) _______ before 8 a.m. will receive a free reusable water bottle.", ["arrive", "arrived", "arriving", "are arriving"], "C",
          "Rút gọn mệnh đề quan hệ chủ động: 'Volunteers who arrive before 8 a.m.' → 'Volunteers arriving before 8 a.m.'. Câu đã có động từ chính 'will receive' nên không dùng 'arrive' hay 'are arriving'; 'arrived' (V3) mang nghĩa bị động, sai.",
          "Volunteers (2) _______ before 8 a.m."),
        q(3, "Question 3: you don't need to (3) _______ anything except your enthusiasm", ["bring", "take", "carry", "hold"], "A",
          "'bring' = mang đến nơi người nói đang ở / nơi diễn ra sự kiện. Người tổ chức nói với tình nguyện viên: không cần mang gì đến ngoài sự nhiệt tình. 'take' = mang đi khỏi chỗ người nói; 'carry/hold' = cầm, xách, không hợp ngữ cảnh.",
          "you don't need to (3) _______ anything except your enthusiasm"),
        q(4, "Question 4: Our team leaders will (4) _______ you through every step", ["guide", "look", "keep", "turn"], "A",
          "Cụm 'guide somebody through something' = hướng dẫn ai từng bước. 'look through' = xem lướt; 'keep/turn somebody through' không tồn tại với nghĩa này.",
          "will (4) _______ you through every step"),
        q(5, "Question 5: Children under 12 must be accompanied (5) _______ an adult.", ["with", "by", "from", "of"], "B",
          "Câu bị động 'be accompanied by somebody' = được ai đi cùng. Giới từ chỉ tác nhân trong câu bị động là 'by'.",
          "must be accompanied (5) _______ an adult"),
        q(6, "Question 6: Don't miss this chance to (6) _______ a difference.", ["do", "make", "take", "have"], "B",
          "Collocation cố định: 'make a difference' = tạo nên sự khác biệt, có ảnh hưởng tích cực.",
          "Don't miss this chance to (6) _______ a difference."),
      ],
    },
    {
      title: "Leaflet · Healthy Screen Habits",
      instructions: MARK_BLANK,
      passage: t1Part2,
      questions: [
        q(7, "Question 7: (7) _______ teenagers spend more than seven hours a day looking at screens", ["Much", "Every", "Many", "Each"], "C",
          "'teenagers' là danh từ đếm được số nhiều → dùng 'Many'. 'Much' đi với danh từ không đếm được; 'Every/Each' đi với danh từ số ít.",
          "(7) _______ teenagers spend more than seven hours a day"),
        q(8, "Question 8: can make it harder to fall asleep, (8) _______ reduces concentration the next day", ["that", "which", "what", "who"], "B",
          "Đại từ quan hệ 'which' sau dấu phẩy thay cho cả mệnh đề phía trước (việc khó ngủ làm giảm khả năng tập trung). 'that' không dùng sau dấu phẩy; 'what' không làm đại từ quan hệ thay cho mệnh đề; 'who' chỉ người.",
          "harder to fall asleep, (8) _______ reduces concentration"),
        q(9, "Question 9: Turn (9) _______ notifications for apps you don't need", ["off", "up", "over", "into"], "A",
          "'turn off' = tắt. Tắt thông báo để không bị xao nhãng. 'turn up' = tăng âm lượng / xuất hiện; 'turn over' = lật; 'turn into' = biến thành.",
          "Turn (9) _______ notifications"),
        q(10, "Question 10: use a traditional alarm clock (10) _______.", ["alternatively", "moreover", "instead", "otherwise"], "C",
          "'instead' đứng cuối câu = thay vào đó (dùng đồng hồ báo thức thay vì điện thoại). 'moreover' = hơn nữa (đứng đầu mệnh đề); 'otherwise' = nếu không thì; 'alternatively' thường đứng đầu câu để đưa phương án khác.",
          "use a traditional alarm clock (10) _______."),
        q(11, "Question 11: look at something 20 feet away for 20 seconds to (11) _______ eye strain", ["reduce", "raise", "remove", "reject"], "A",
          "'reduce eye strain' = giảm mỏi mắt, collocation tự nhiên. 'raise' = tăng (trái nghĩa); 'remove' = loại bỏ hoàn toàn (quá tuyệt đối); 'reject' = từ chối.",
          "to (11) _______ eye strain"),
        q(12, "Question 12: a hobby, a sport or a (12) _______ conversation with your family", ["meaning", "meaningful", "meaningless", "meaningfully"], "B",
          "Trước danh từ 'conversation' cần tính từ. 'meaningful' = có ý nghĩa, hợp ngữ cảnh khuyến khích. 'meaningless' = vô nghĩa (trái ý); 'meaning' là danh từ; 'meaningfully' là trạng từ.",
          "a (12) _______ conversation with your family"),
      ],
    },
    {
      title: "Arrangement · Dialogues, letter and paragraphs",
      instructions: MARK_ORDER,
      passage: t1Part3,
      questions: [
        q(13, "Question 13: Choose the best order for the exchange.", ["b – a – c", "a – c – b", "c – a – b", "b – c – a"], "A",
          "Minh mở đầu bằng câu hỏi về hội chợ việc làm (b) → Lan ngạc nhiên vì tưởng chỉ dành cho học sinh cuối cấp (a) → Minh đáp 'No, everyone can go' (c).",
          "b. Minh: Have you heard that the school is organising a career fair next week?"),
        q(14, "Question 14: Choose the best order for the conversation.", ["b – e – d – c – a", "d – b – e – c – a", "b – d – e – a – c", "b – d – a – e – c"], "C",
          "Nhân viên chào (b) → khách nói cần mua khăn tặng bà (d) → nhân viên giới thiệu khăn len đang giảm giá (e) → khách 'Great. Could I pay by card?' (a) → nhân viên 'Of course…' (c).",
          "b. Shop assistant: Good morning. How can I help you?"),
        q(15, "Question 15: Choose the best order for the letter.", ["b – d – a – c – e", "b – a – d – c – e", "a – b – d – e – c", "b – a – c – d – e"], "B",
          "Thư cảm ơn: nêu mục đích (b: I am writing to thank you…) → kể trải nghiệm (a: During my stay…) → điều quan trọng nhất (d: Most importantly…) → đề nghị chia sẻ (c) → lời cảm ơn kết thư (e: Once again…).",
          "b. I am writing to thank you for recommending me"),
        q(16, "Question 16: Choose the best order for the paragraph.", ["b – a – d – c – e", "d – b – a – e – c", "b – d – c – a – e", "b – d – a – c – e"], "D",
          "Giới thiệu chương trình phân loại rác (b) → 'These programmes' bổ sung chi tiết (d) → 'As a result' nêu kết quả (a) → 'However' chuyển ý cảnh báo (c) → 'therefore' kết luận (e).",
          "b. In recent years, schools across Viet Nam have introduced programmes"),
        q(17, "Question 17: Choose the best order for the paragraph.", ["b – a – e – d – c", "b – e – a – c – d", "a – e – b – d – c", "b – d – a – e – c"], "A",
          "Câu chủ đề (b) → First (a) → Second (e) → On the other hand nêu nhược điểm (d) → 'Despite these drawbacks' kết luận (c).",
          "b. Online learning has become a popular choice for students of all ages."),
      ],
    },
    {
      title: "Text completion · The Mekong Delta's Floating Markets",
      instructions: MARK_BLANK,
      passage: t1Part4,
      questions: [
        q(18, "Question 18", [
          "which buyers and sellers trade fruit, vegetables and other goods directly on the water",
          "where buyers and sellers trade fruit, vegetables and other goods directly on the water",
          "that buyers and sellers trading fruit, vegetables and other goods directly on the water",
          "buyers and sellers who trade fruit, vegetables and other goods directly on the water",
        ], "B",
          "Sau danh từ chỉ nơi chốn 'places such as Cai Rang' và dấu phẩy, mệnh đề quan hệ chỉ nơi chốn dùng 'where' (= at which). A thiếu giới từ ('at which'); C thiếu động từ chia; D không nối được vào câu.",
          "at places such as Cai Rang in Can Tho, (18) _______."),
        q(19, "Question 19", [
          "more and more farmers prefer to transport their goods by truck",
          "farmers who preferring to transport goods by truck",
          "transporting goods by truck has been preferred to it",
          "the preferred way of farmers is transported by truck",
        ], "A",
          "Mệnh đề 'As new roads and bridges have been built…' cần một mệnh đề chính hoàn chỉnh, hợp nghĩa: ngày càng nhiều nông dân chọn chở hàng bằng xe tải (nên chợ nổi suy giảm). B sai ngữ pháp (who preferring); C, D tối nghĩa.",
          "As new roads and bridges have been built across the delta, (19) _______."),
        q(20, "Question 20", [
          "that visitors can buy breakfast from a boat and learning about local life",
          "in which visitors can buy breakfast from a boat and learn about local life",
          "which visitors buying breakfast from a boat and learn about local life",
          "where visitors who can buy breakfast from a boat to learn about local life",
        ], "B",
          "'tours in which visitors can buy… and learn…': giới từ + which, hai động từ song song 'buy… and learn'. A sai song song (buy… learning); C thiếu động từ chia; D thừa 'who' khiến mệnh đề không có động từ chính.",
          "Some have created tours (20) _______"),
        q(21, "Question 21", ["In addition to this,", "After all,", "As a result of", "In spite of this,"], "B",
          "'After all' = suy cho cùng, dùng để đưa ra lý do củng cố cho ý trước: các nhà phê bình lo ngại chợ thành 'sân khấu' cho du khách, vì suy cho cùng một khu chợ chỉ phục vụ du khách sẽ mất đi bản sắc. 'As a result of' phải theo sau bởi danh từ; 'In spite of this' mang nghĩa đối lập, không hợp.",
          "(21) _______ a market that exists only for visitors"),
        q(22, "Question 22", [
          "future generations will still be able to experience this living part of Vietnamese culture",
          "this living part of Vietnamese culture would have been experienced by future generations",
          "future generations still experiencing this living part of Vietnamese culture",
          "which future generations will still be able to experience this living part of Vietnamese culture",
        ], "A",
          "Câu điều kiện loại 1: If + hiện tại đơn (can be achieved), S + will + V. A đúng cấu trúc và nghĩa. B dùng 'would have been' (loại 3) sai thì; C thiếu động từ chính; D bắt đầu bằng 'which' không tạo được mệnh đề chính.",
          "If this balance can be achieved, (22) _______."),
      ],
    },
    {
      title: "Reading 1 · Why Teenagers Need More Sleep",
      instructions: MARK_READ,
      passage: t1Part5,
      questions: [
        q(23, "Question 23: Which of the following is NOT mentioned as a consequence of lack of sleep among teenagers?", ["poor concentration", "lower exam results", "weight loss", "anxiety"], "C",
          "Đoạn IV liệt kê: poor concentration, lower exam results, greater risk of accidents, anxiety and low mood, unhealthy food choices. Không hề nhắc tới 'weight loss' (giảm cân).",
          "poor concentration, lower exam results and a greater risk of accidents"),
        q(24, "Question 24: The word \"majority\" in paragraph I is OPPOSITE in meaning to _______.", ["minority", "maximum", "priority", "variety"], "A",
          "majority (đa số) >< minority (thiểu số).",
          "the majority of secondary school students"),
        q(25, "Question 25: The word \"it\" in paragraph II refers to _______.", ["the body", "melatonin", "puberty", "sleep"], "A",
          "'the body starts releasing melatonin… later than it does in children' → 'it does' = the body releases (melatonin) ở trẻ em. 'it' thay cho 'the body'.",
          "about two hours later than it does in children"),
        q(26, "Question 26: The word \"engaged\" in paragraph III is closest in meaning to _______.", ["interested and involved", "promised to marry", "busy working", "confused"], "A",
          "'keep users engaged' = giữ người dùng bị cuốn hút, tham gia liên tục → interested and involved. 'engaged' còn nghĩa 'đã đính hôn' nhưng không hợp ngữ cảnh.",
          "keep users engaged for as long as possible"),
        q(27, "Question 27: Which of the following best paraphrases the sentence in paragraph II: \"When they have to wake up at six for school, they are left with a serious 'sleep debt' that builds up over the week.\"?", [
          "Getting up early for school causes teenagers to lose more and more sleep as the week goes on.",
          "Teenagers who wake up at six in the morning usually sleep well during the week.",
          "Teenagers have to pay money if they do not wake up early for school.",
          "Waking up at six helps teenagers make up for the sleep they lost at the weekend.",
        ], "A",
          "'sleep debt that builds up over the week' = lượng ngủ thiếu tích tụ dần trong tuần → A. C hiểu 'debt' theo nghĩa đen (nợ tiền); B, D trái nghĩa.",
          "they are left with a serious \"sleep debt\" that builds up over the week"),
        q(28, "Question 28: Which of the following is TRUE according to the passage?", [
          "Teenagers need less sleep than adults.",
          "Melatonin is released earlier in teenagers than in children.",
          "Blue light from devices makes the brain think it is still daytime.",
          "Schools that start later have seen attendance fall.",
        ], "C",
          "Đoạn III: blue light 'tricks the brain into thinking it is still daytime' → C đúng. A sai (teen cần 8–10 giờ, nhiều hơn người lớn); B sai (muộn hơn khoảng 2 giờ); D sai (attendance has improved).",
          "tricks the brain into thinking it is still daytime"),
        q(29, "Question 29: In which paragraph does the writer mention possible solutions to the problem?", ["Paragraph II", "Paragraph III", "Paragraph IV", "Paragraph V"], "D",
          "Đoạn V nêu giải pháp: trường học vào lớp muộn hơn, gia đình tắt màn hình 1 giờ trước khi ngủ, giữ lịch ngủ đều đặn.",
          "Some schools have responded by starting lessons later in the morning."),
        q(30, "Question 30: It can be inferred from the passage that _______.", [
          "teenagers stay up late mainly because they are lazy",
          "both biology and lifestyle contribute to teenagers' lack of sleep",
          "starting school later has no effect on students",
          "weekend sleep schedules are not important",
        ], "B",
          "Đoạn II nêu nguyên nhân sinh học (melatonin), đoạn III nêu thói quen hiện đại (thiết bị điện tử) → cả hai yếu tố cùng góp phần. A không có căn cứ; C, D trái với đoạn V.",
          "One reason teenagers struggle to sleep early is biological."),
      ],
    },
    {
      title: "Reading 2 · AI in the Classroom: Friend or Foe?",
      instructions: MARK_READ,
      passage: t1Part6,
      questions: [
        q(31, "Question 31: The word \"alarm\" in paragraph I is closest in meaning to _______.", ["fear", "delight", "interest", "relief"], "A",
          "'reacted with alarm' = phản ứng với sự lo sợ → fear. Câu sau 'Some schools banned them outright' củng cố nghĩa tiêu cực.",
          "many teachers reacted with alarm"),
        q(32, "Question 32: Where in paragraph I does the following sentence best fit?\n\"In other words, the focus has moved from prevention to guidance.\"", ["(A)", "(B)", "(C)", "(D)"], "D",
          "'In other words' tóm lại ý ngay trước: từ hỏi 'có nên cho AI vào trường không' (ngăn chặn) sang 'dùng thế nào cho có trách nhiệm' (hướng dẫn). Vì vậy câu đứng sau 'used responsibly', tức vị trí (D).",
          "educators are increasingly asking how it can be used responsibly. (D)"),
        q(33, "Question 33: According to paragraph II, AI tutors could be particularly helpful for students in rural areas because _______.", [
          "rural students are better at using technology",
          "there are often not enough qualified teachers there",
          "rural schools have smaller classes",
          "AI tools are cheaper in the countryside",
        ], "B",
          "'where qualified teachers are often in short supply' = giáo viên giỏi thường thiếu → B.",
          "where qualified teachers are often in short supply"),
        q(34, "Question 34: The word \"it\" in paragraph II refers to _______.", ["a difficult maths problem", "the learner's level", "an AI tutor", "attention"], "C",
          "'An AI tutor can explain… and it never runs out of patience' → người không bao giờ hết kiên nhẫn là gia sư AI.",
          "and it never runs out of patience"),
        q(35, "Question 35: The phrase \"in short supply\" in paragraph II is OPPOSITE in meaning to _______.", ["scarce", "plentiful", "expensive", "limited"], "B",
          "in short supply (khan hiếm) >< plentiful (dồi dào). 'scarce' và 'limited' là từ đồng nghĩa.",
          "in short supply"),
        q(36, "Question 36: Which of the following is NOT mentioned in paragraph III as a risk of AI in education?", ["incorrect information", "privacy concerns", "weaker independent thinking", "high costs for schools"], "D",
          "Đoạn III nêu: câu trả lời sai (hallucination), quyền riêng tư, giảm khả năng tư duy độc lập. Không nhắc đến chi phí cao.",
          "There are also concerns about privacy"),
        q(37, "Question 37: Which of the following best summarises paragraph IV?", [
          "Teachers should ban AI tools to protect students' creativity.",
          "Teaching students to use AI critically and transparently is a better approach than banning it.",
          "Students should only submit their prompts instead of their final work.",
          "AI-generated answers are always better than students' own work.",
        ], "B",
          "Đoạn IV: giải pháp 'not in banning AI but in teaching AI literacy', kèm ví dụ bài tập phê bình câu trả lời của AI và nộp kèm prompt → B.",
          "the answer lies not in banning AI but in teaching AI literacy"),
        q(38, "Question 38: Which of the following best paraphrases the sentence \"Others ask learners to submit the prompts they used along with their final work, making the process as visible as the product.\"?", [
          "Some teachers want to see how students used AI, not only the finished result.",
          "Some teachers only mark the prompts and ignore the final work.",
          "Students are asked to make their products more visible online.",
          "Students must avoid using prompts when doing their homework.",
        ], "A",
          "'making the process as visible as the product' = giáo viên thấy được quá trình (cách dùng AI) chứ không chỉ sản phẩm cuối → A.",
          "making the process as visible as the product"),
        q(39, "Question 39: Which of the following can be inferred from paragraph V?", [
          "The writer believes AI will make students permanently lazy.",
          "The writer thinks earlier technologies also caused fears that turned out to be exaggerated.",
          "The writer argues that calculators should be banned in schools.",
          "The writer believes policymakers should not be involved in education.",
        ], "B",
          "'Each time, there were fears that the new tool would make people lazy, and each time, education adapted' → nỗi lo trước đây đã bị thổi phồng. A, C, D trái với đoạn V.",
          "Each time, there were fears that the new tool would make people lazy, and each time, education adapted."),
        q(40, "Question 40: Which of the following best summarises the passage?", [
          "AI is too dangerous to be used in schools and should be banned.",
          "AI will soon replace teachers in most classrooms.",
          "AI offers personalised support but also carries risks, so schools should teach students to use it wisely.",
          "Students in big cities benefit from AI more than those in rural areas.",
        ], "C",
          "Bài đọc: lợi ích (đoạn II) + rủi ro (đoạn III) + giải pháp dạy AI literacy (đoạn IV) + AI hỗ trợ chứ không thay thế (đoạn V) → C.",
          "it supports rather than replaces human thinking"),
      ],
    },
  ],
};

export const thptTests: ThptTest[] = [test1];
