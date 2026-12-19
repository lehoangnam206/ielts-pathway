export const writingTask1 = {
  slug: "writing-task1-device-ownership",
  title: "Task 1 · Bar Chart — Household Device Ownership",
  description: "Academic Task 1: describe and compare data in a grouped bar chart.",
  durationSeconds: 20 * 60,
  difficulty: 6.5,
  section: {
    order: 1,
    taskType: "TASK1",
    title: "Writing Task 1",
    instructions: "You should spend about 20 minutes on this task. Write at least 150 words.",
    minWords: 150,
    chartImageUrl: "/charts/task1-device-ownership.svg",
    chartDescription:
      "Grouped bar chart, percentage of households owning each device. Smartphone: 38% (2014) → 91% (2024). Laptop: 22% → 47%. Smart TV: 9% → 63%. Tablet: 12% → 18%.",
    promptText: [
      "The bar chart below shows the percentage of households in a Southeast Asian country that owned four types of digital device in 2014 and 2024.",
      "",
      "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
    ].join("\n"),
  },
};

export const writingTask2 = {
  slug: "writing-task2-digital-textbooks",
  title: "Task 2 · Opinion Essay — Digital Devices vs Textbooks",
  description: "Academic Task 2: agree/disagree opinion essay on education and technology.",
  durationSeconds: 40 * 60,
  difficulty: 7.0,
  section: {
    order: 1,
    taskType: "TASK2",
    title: "Writing Task 2",
    instructions: "You should spend about 40 minutes on this task. Write at least 250 words.",
    minWords: 250,
    chartImageUrl: null as string | null,
    chartDescription: null as string | null,
    promptText: [
      "Many people believe that schools should replace traditional textbooks with digital devices such as tablets and laptops.",
      "",
      "To what extent do you agree or disagree?",
      "",
      "Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
    ].join("\n"),
  },
};

export const sampleStudentEssay = [
  "Nowadays, technology is developing very fast and many people think that schools should replace traditional textbooks by digital devices such as tablets and laptops. In my opinion, I partly agree with this idea because it has both advantages and disadvantages.",
  "On the one hand, using digital devices in school have many benefits. Firstly, students can access to a lot of informations on the internet, so they can learn more than in the textbook. For example, when I study history, I can watch videos about the war and it make me understand the lesson more easy. Secondly, tablets is lighter than many books, so students do not need to carry a heavy bag every day. This is very good for the health of young children. In addition, digital books can be updated quickly, so students can always learn the newest knowledge.",
  "On the other hand, there are some problems when schools use only digital devices. The first problem is that students can be distracted by games and social media. Many students in my class use their phone to play games during the lesson instead of listening the teacher. Moreover, not every family can afford to buy a laptop, especially in the countryside of Vietnam. If schools replace all textbooks, poor students will be disadvantage.",
  "In conclusion, I believe that digital devices are very useful for learning, but schools should not replace all of textbooks. Schools should use both of them to help students learn better and the government should support poor students to buy devices.",
].join("\n\n");

export const sampleEvaluation = {
  overallBand: 6.0,
  summaryEn:
    "A clear, well-organised essay with a relevant position and supporting examples. To reach Band 7, sharpen your stance in the introduction, extend each idea with more analysis, and eliminate the recurring subject–verb agreement and countability errors.",
  summaryVi:
    "Bài viết rõ ràng, bố cục tốt, có quan điểm và ví dụ phù hợp. Để đạt Band 7, bạn cần nêu quan điểm sắc nét hơn ngay từ mở bài, phát triển mỗi ý sâu hơn và loại bỏ các lỗi lặp lại về hoà hợp chủ–vị và danh từ không đếm được.",
  criteriaScores: [
    {
      key: "TR",
      name: "Task Response",
      band: 6.0,
      feedbackEn:
        "You address both sides and give a position, but 'partly agree … because it has both advantages and disadvantages' is vague. Main ideas are relevant yet under-developed: the health point and the cost point each need one more sentence of explanation or consequence.",
      feedbackVi:
        "Bạn đã bàn cả hai mặt và có nêu quan điểm, nhưng câu 'partly agree… because it has both advantages and disadvantages' còn chung chung. Các ý chính liên quan nhưng chưa được phát triển đủ: ý về sức khoẻ và chi phí mỗi ý cần thêm một câu giải thích hoặc hệ quả.",
    },
    {
      key: "CC",
      name: "Coherence & Cohesion",
      band: 6.0,
      feedbackEn:
        "Paragraphing is logical and there is clear overall progression. However, linking is mechanical ('On the one hand', 'Firstly', 'Secondly', 'Moreover') and referencing is sometimes unclear ('use both of them').",
      feedbackVi:
        "Chia đoạn hợp lý và mạch ý rõ ràng. Tuy nhiên, từ nối còn máy móc ('On the one hand', 'Firstly', 'Secondly', 'Moreover') và phép quy chiếu đôi khi chưa rõ ('use both of them' – 'them' là gì?).",
    },
    {
      key: "LR",
      name: "Lexical Resource",
      band: 5.5,
      feedbackEn:
        "Vocabulary is adequate for the task but mostly general ('very fast', 'very good', 'poor students'). There are word-form and countability errors ('informations', 'more easy', 'disadvantage') that a Band 7 script would avoid.",
      feedbackVi:
        "Từ vựng đủ để hoàn thành bài nhưng phần lớn còn đơn giản ('very fast', 'very good', 'poor students'). Có lỗi dạng từ và danh từ không đếm được ('informations', 'more easy', 'disadvantage') — bài Band 7 cần tránh những lỗi này.",
    },
    {
      key: "GRA",
      name: "Grammatical Range & Accuracy",
      band: 6.0,
      feedbackEn:
        "You use a mix of simple and complex sentences, including conditionals and subordinate clauses. Errors in subject–verb agreement ('using digital devices … have', 'tablets is', 'it make') are frequent but rarely block meaning.",
      feedbackVi:
        "Bạn kết hợp câu đơn và câu phức, có dùng câu điều kiện và mệnh đề phụ. Lỗi hoà hợp chủ ngữ – động từ ('using digital devices … have', 'tablets is', 'it make') xuất hiện khá nhiều nhưng hiếm khi gây khó hiểu.",
    },
  ],
  inlineCorrections: [
    {
      original: "replace traditional textbooks by digital devices",
      corrected: "replace traditional textbooks with digital devices",
      errorType: "Collocation",
      explanationVi: "Cấu trúc đúng là 'replace A with B' (thay A bằng B), không dùng 'by'.",
    },
    {
      original: "In my opinion, I partly agree",
      corrected: "I partly agree",
      errorType: "Redundancy",
      explanationVi: "'In my opinion' và 'I agree' cùng diễn đạt ý kiến cá nhân → bỏ một trong hai để tránh lặp.",
    },
    {
      original: "using digital devices in school have many benefits",
      corrected: "using digital devices in school has many benefits",
      errorType: "Subject–verb agreement",
      explanationVi: "Chủ ngữ là cụm danh động từ (V-ing) 'using digital devices' → luôn chia động từ số ít: 'has'.",
    },
    {
      original: "access to a lot of informations",
      corrected: "access a wealth of information",
      errorType: "Countability / Verb pattern",
      explanationVi:
        "'Information' là danh từ không đếm được, không thêm 's'. Động từ 'access' là ngoại động từ, không cần 'to' (chỉ danh từ 'access to' mới đi với 'to').",
    },
    {
      original: "it make me understand the lesson more easy",
      corrected: "it helps me understand the lesson more easily",
      errorType: "Subject–verb agreement / Adverb",
      explanationVi: "'It' → 'makes/helps' (số ít). Bổ nghĩa cho động từ 'understand' phải dùng trạng từ 'easily', không phải tính từ 'easy'.",
    },
    {
      original: "tablets is lighter",
      corrected: "tablets are lighter",
      errorType: "Subject–verb agreement",
      explanationVi: "'Tablets' là danh từ số nhiều → dùng 'are'.",
    },
    {
      original: "instead of listening the teacher",
      corrected: "instead of listening to the teacher",
      errorType: "Preposition",
      explanationVi: "'Listen' là nội động từ, cần giới từ 'to' trước tân ngữ: listen to somebody.",
    },
    {
      original: "poor students will be disadvantage",
      corrected: "students from low-income families will be disadvantaged",
      errorType: "Word form",
      explanationVi:
        "Sau 'be' cần tính từ 'disadvantaged' (bị thiệt thòi), không phải danh từ 'disadvantage'. 'Poor students' dễ bị hiểu là 'học sinh học kém' → nên dùng 'students from low-income families'.",
    },
    {
      original: "should not replace all of textbooks",
      corrected: "should not replace all textbooks",
      errorType: "Determiner",
      explanationVi: "'All of' phải đi với từ hạn định (all of the textbooks). Không có 'the' thì dùng 'all textbooks'.",
    },
  ],
  vocabularyUpgrades: [
    {
      basicWord: "developing very fast",
      band8Alternative: "advancing at an unprecedented pace",
      contextExample: "Technology is advancing at an unprecedented pace, reshaping how students learn.",
    },
    {
      basicWord: "a lot of information",
      band8Alternative: "a wealth of information",
      contextExample: "Tablets give learners instant access to a wealth of information.",
    },
    {
      basicWord: "poor students",
      band8Alternative: "students from disadvantaged backgrounds",
      contextExample: "A fully digital policy would leave students from disadvantaged backgrounds further behind.",
    },
    {
      basicWord: "very good for the health",
      band8Alternative: "beneficial to children's physical well-being",
      contextExample: "Lighter schoolbags are beneficial to children's physical well-being.",
    },
    {
      basicWord: "distracted by games",
      band8Alternative: "susceptible to digital distractions",
      contextExample: "Internet-connected devices leave pupils highly susceptible to digital distractions.",
    },
    {
      basicWord: "use both of them",
      band8Alternative: "adopt a blended approach",
      contextExample: "Schools should adopt a blended approach that combines printed and digital materials.",
    },
  ],
  band8Rewrite: [
    "Technology is advancing at an unprecedented pace, and many now argue that schools should replace printed textbooks entirely with tablets and laptops. While I accept that digital devices offer considerable educational benefits, I only partly agree with this view, as abandoning textbooks altogether would create new problems of distraction and inequality.",
    "Admittedly, digital devices can enrich learning in ways that printed books cannot. Most notably, they give students instant access to a wealth of information, from interactive simulations to documentary footage. A history lesson about the war, for instance, becomes far more memorable when students can watch archival videos rather than merely read a summary. Furthermore, a single tablet weighs far less than a full set of textbooks, sparing young children the back problems associated with carrying heavy schoolbags every day, and digital materials can be updated instantly to reflect the latest knowledge.",
    "However, relying exclusively on screens carries significant risks. Firstly, internet-connected devices leave pupils highly susceptible to digital distractions; in many classrooms, games and social media already compete with teachers for students' attention. Secondly, and perhaps more importantly, a fully digital model assumes that every household can afford a personal device. In rural areas of Vietnam, where many families struggle to meet basic costs, such a policy would leave students from disadvantaged backgrounds even further behind their urban peers.",
    "In conclusion, although digital devices are an invaluable learning tool, they should supplement rather than replace textbooks. A blended approach, combined with government subsidies to help low-income families purchase devices, would allow schools to harness the benefits of technology without sacrificing focus or fairness.",
  ].join("\n\n"),
};

export const writingTask2b = {
  slug: "writing-task2-public-transport",
  title: "Task 2 · Discussion Essay — Roads vs Public Transport",
  description: "Academic Task 2: discuss both views and give your opinion (a common topic for Vietnamese cities).",
  durationSeconds: 40 * 60,
  difficulty: 6.5,
  section: {
    order: 1,
    taskType: "TASK2",
    title: "Writing Task 2",
    instructions: "You should spend about 40 minutes on this task. Write at least 250 words.",
    minWords: 250,
    chartImageUrl: null as string | null,
    chartDescription: null as string | null,
    promptText: [
      "Some people think that governments should spend money on building more roads to reduce traffic congestion. Others believe that investing in public transport is a better solution.",
      "",
      "Discuss both these views and give your own opinion.",
      "",
      "Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
    ].join("\n"),
  },
};
