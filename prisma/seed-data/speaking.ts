export interface SpeakingSeedQuestion {
  text: string;
  /** Vietnamese strategy tip shown during practice (stored in Question.explanationVi). */
  tipVi: string;
  /** Band 8 sample answer shown after grading (stored in Question.explanationEn). */
  sampleAnswer: string;
}

export interface SpeakingSeedPart {
  order: number;
  taskType: "PART1" | "PART2" | "PART3";
  title: string;
  instructions: string;
  promptText: string;
  questions: SpeakingSeedQuestion[];
}

export const speakingParts: SpeakingSeedPart[] = [
  {
    order: 1,
    taskType: "PART1",
    title: "Part 1 — Introduction & Interview",
    instructions:
      "The examiner asks general questions about familiar topics. Answer each question in 2–4 sentences (about 20–30 seconds).",
    promptText: "Topic: Your hometown and your studies",
    questions: [
      {
        text: "Let's talk about your hometown. Where is your hometown?",
        tipVi: "Đừng chỉ nói tên thành phố. Thêm vị trí + một đặc điểm nổi bật (Answer + Extend).",
        sampleAnswer:
          "I'm originally from Đà Nẵng, a coastal city right in the middle of Vietnam. It's probably best known for its long sandy beaches and the Dragon Bridge, which actually breathes fire at weekends.",
      },
      {
        text: "What do you like most about living there?",
        tipVi: "Chọn MỘT điều bạn thích và giải thích bằng một ví dụ cá nhân.",
        sampleAnswer:
          "What I love most is the pace of life. It's far more laid-back than Hà Nội or Hồ Chí Minh City, so after class I can just ride down to the beach and unwind with a coconut while watching the sunset.",
      },
      {
        text: "Has your hometown changed much in recent years?",
        tipVi: "Dùng thì hiện tại hoàn thành (has changed, have been built) và so sánh quá khứ – hiện tại.",
        sampleAnswer:
          "Yes, it's changed almost beyond recognition. Dozens of high-rise hotels have sprung up along the seafront, and the roads have been widened, although the downside is that traffic has become noticeably heavier.",
      },
      {
        text: "Do you work, or are you a student?",
        tipVi: "Trả lời thẳng, sau đó thêm ngành học/năm học và cảm nhận của bạn.",
        sampleAnswer:
          "I'm a student at the moment. I'm in my second year at university, majoring in international business, and to be honest, I'm really enjoying it so far.",
      },
      {
        text: "What subject do you enjoy studying the most, and why?",
        tipVi: "Nêu môn học + lý do + ví dụ cụ thể. Tránh lặp lại 'I like… because I like…'.",
        sampleAnswer:
          "I'd have to say marketing. I find it fascinating to see how companies shape people's buying decisions, and we often work on real case studies, like how Vietnamese coffee brands compete with international chains.",
      },
    ],
  },
  {
    order: 2,
    taskType: "PART2",
    title: "Part 2 — Individual Long Turn (Cue Card)",
    instructions:
      "You will have 1 minute to prepare and make notes. Then speak for 1–2 minutes on the topic. The timer stops you automatically at 2 minutes.",
    promptText: [
      "Describe a skill you learned that you think is useful.",
      "You should say:",
      "• what the skill is",
      "• when and how you learned it",
      "• how often you use it",
      "and explain why you think it is useful.",
    ].join("\n"),
    questions: [
      {
        text: "Describe a skill you learned that you think is useful.",
        tipVi:
          "Ghi chú theo 4 gạch đầu dòng (mỗi ý 3–5 từ khoá). Kể theo trình tự thời gian, thêm chi tiết cảm xúc, và dành 30 giây cuối cho phần 'explain why'.",
        sampleAnswer: [
          "I'd like to talk about touch typing, which is basically the ability to type quickly without looking at the keyboard. It might sound like a fairly ordinary skill, but it's honestly made a huge difference to my studies.",
          "I picked it up during the summer after I finished high school. I had a lot of free time, and a friend recommended a free typing website where you practise for about twenty minutes a day. At first it was incredibly frustrating, because I was much slower than when I used two fingers, but after around three weeks things suddenly clicked, and by the end of the summer I could type about sixty words a minute.",
          "These days I use it constantly — pretty much every single day. Whether I'm taking notes in lectures, writing assignments or chatting with classmates, I'm typing for several hours a day.",
          "As for why it's so useful, the main reason is that it saves me an enormous amount of time. I can keep up with lecturers who speak really fast, so my notes are far more complete than they used to be. On top of that, because I don't have to think about where the keys are, I can focus entirely on my ideas, which I think has genuinely improved the quality of my writing. Looking back, it was probably the most valuable thing I did that summer.",
        ].join(" "),
      },
    ],
  },
  {
    order: 3,
    taskType: "PART3",
    title: "Part 3 — Two-way Discussion",
    instructions:
      "The examiner asks more abstract questions linked to Part 2. Give extended answers (40–60 seconds) with reasons and examples.",
    promptText: "Topic: Learning skills in the modern world",
    questions: [
      {
        text: "Which skills do you think young people in Vietnam need most for the future?",
        tipVi: "Nói về xu hướng chung của xã hội (không chỉ bản thân). Đưa 2 kỹ năng và giải thích kỹ một kỹ năng.",
        sampleAnswer:
          "I'd say the two most important are English and digital literacy. As Vietnam becomes more integrated into the global economy, a lot of the best-paid jobs are with foreign companies, so being able to communicate confidently in English opens up far more opportunities. Digital skills matter for a similar reason — even traditional sectors like agriculture are starting to rely on data and online marketplaces.",
      },
      {
        text: "Should schools focus more on practical skills or on academic knowledge?",
        tipVi: "Câu hỏi so sánh: trình bày cả hai mặt rồi đưa ra quan điểm cân bằng (balanced view).",
        sampleAnswer:
          "I think there needs to be a better balance than there is at the moment. Academic subjects are essential because they train you to think logically, but in many Vietnamese schools the focus is almost entirely on exams. If students also learned things like managing money or working in a team, they'd be much better prepared for adult life.",
      },
      {
        text: "How has technology changed the way people learn new skills?",
        tipVi: "Dùng so sánh quá khứ – hiện tại (used to… / these days…) và ví dụ cụ thể như YouTube, app học.",
        sampleAnswer:
          "It's completely transformed it. People used to need a teacher or a class to learn almost anything, whereas these days you can pick up cooking, coding or a language from YouTube tutorials and apps for free. The downside is that it requires a lot of self-discipline, because nobody is checking whether you actually practise.",
      },
      {
        text: "Do you think older people find it harder to learn new skills? Why?",
        tipVi: "Tránh trả lời tuyệt đối. Dùng 'to some extent', 'it depends on' và đưa ví dụ ông bà/bố mẹ.",
        sampleAnswer:
          "To some extent, yes. Older people often have less free time and may lack confidence with technology. That said, I don't think age itself is the main barrier — my grandmother learned to use video calls during the pandemic because she was so motivated to see her grandchildren. So I'd say motivation matters far more than age.",
      },
    ],
  },
];

/** Second full test: technology, the environment and city life (common 2025–2026 topics). */
export const speakingParts2: SpeakingSeedPart[] = [
  {
    order: 1,
    taskType: "PART1",
    title: "Part 1 — Introduction & Interview",
    instructions:
      "The examiner asks general questions about familiar topics. Answer each question in 2–4 sentences (about 20–30 seconds).",
    promptText: "Topic: Mobile phones and weekends",
    questions: [
      {
        text: "How often do you use your mobile phone?",
        tipVi: "Tránh chỉ nói 'every day'. Nêu tần suất + mục đích chính + một chi tiết thật (VD: thời gian dùng màn hình).",
        sampleAnswer:
          "Honestly, far more than I'd like to admit. My screen-time report says around five hours a day, mostly for messaging classmates and reading the news, although I try to keep it in my bag when I'm studying.",
      },
      {
        text: "What do you usually use your phone for?",
        tipVi: "Liệt kê 2 mục đích, dùng cấu trúc 'mainly… but also…' và một ví dụ cụ thể.",
        sampleAnswer:
          "Mainly for keeping in touch, but also for learning. For instance, I use a flashcard app on the bus every morning, so those twenty minutes don't go to waste.",
      },
      {
        text: "Do you think you spend too much time on your phone?",
        tipVi: "Câu hỏi ý kiến: trả lời thẳng (Yes/No/To some extent) rồi đưa lý do và một thay đổi bạn muốn làm.",
        sampleAnswer:
          "To some extent, yes. It's very easy to open social media for a minute and suddenly realise half an hour has passed, so I've recently started turning off notifications in the evening.",
      },
      {
        text: "What do you usually do at weekends?",
        tipVi: "Dùng thì hiện tại đơn cho thói quen + 'tend to', 'usually', và kể một hoạt động cụ thể kèm cảm xúc.",
        sampleAnswer:
          "I tend to keep Saturdays for catching up on schoolwork, but Sundays are my time to recharge. I often go for a bike ride with my cousins along the river and then have phở at a little stall near my house.",
      },
    ],
  },
  {
    order: 2,
    taskType: "PART2",
    title: "Part 2 — Individual Long Turn (Cue Card)",
    instructions:
      "You will have 1 minute to prepare and make notes. Then speak for 1–2 minutes on the topic. The timer stops you automatically at 2 minutes.",
    promptText: [
      "Describe something you did to help protect the environment.",
      "You should say:",
      "• what you did",
      "• when and where you did it",
      "• who you did it with",
      "and explain how you felt about doing it.",
    ].join("\n"),
    questions: [
      {
        text: "Describe something you did to help protect the environment.",
        tipVi:
          "Chọn MỘT hoạt động cụ thể (dọn rác, trồng cây, giảm nhựa). Dùng thì quá khứ đơn để kể, chèn số liệu nhỏ (bao nhiêu túi rác, bao nhiêu cây) và kết bằng cảm xúc + bài học.",
        sampleAnswer: [
          "I'd like to talk about a beach clean-up I joined last summer in my hometown, Quy Nhơn. A local youth group had posted on Facebook that they needed volunteers, so my best friend and I signed up on a whim.",
          "We met at six in the morning, before it got too hot, and the organisers handed out gloves and huge sacks. I was genuinely shocked by how much plastic there was. In just three hours, about forty of us collected over two hundred kilograms of rubbish, mostly bottles, food packaging and old fishing nets.",
          "What struck me most was talking to an elderly fisherman who stopped to thank us. He told us the beach had been spotless when he was a child, which really put things into perspective.",
          "I felt exhausted but incredibly proud afterwards. More importantly, it changed my habits: I now carry a refillable bottle everywhere and I've persuaded my family to stop buying bottled water altogether.",
        ].join("\n\n"),
      },
    ],
  },
  {
    order: 3,
    taskType: "PART3",
    title: "Part 3 — Two-way Discussion",
    instructions:
      "The examiner asks more abstract questions linked to the Part 2 topic. Give extended answers: state your view, explain why, and add an example (about 40–60 seconds).",
    promptText: "Topic: Individuals, governments and the environment",
    questions: [
      {
        text: "Do you think individuals or governments should be more responsible for protecting the environment?",
        tipVi: "Trả lời cân bằng: 'Both, but…'. Đưa lý do cho từng bên, rồi nêu quan điểm nghiêng về bên nào và vì sao.",
        sampleAnswer:
          "I'd say both have a role, but governments carry the greater responsibility. Individuals can certainly cut down on plastic or take public transport, but only governments can pass laws on industrial pollution or invest in renewable energy on a large scale. Personal choices matter, but they're only effective when the system makes the green option the easy option.",
      },
      {
        text: "Why do some people not care about environmental problems?",
        tipVi: "Đưa 2 nguyên nhân (tâm lý xa vời, chi phí/tiện lợi) với từ nối 'One reason is… Another factor is…'.",
        sampleAnswer:
          "One reason is that the effects often feel distant. If you live in a city with air conditioning, rising sea levels seem like someone else's problem. Another factor is convenience and cost: plastic bags and motorbikes are cheap and easy, so changing habits requires effort that many people simply don't want to make.",
      },
      {
        text: "How can schools encourage young people to live in a more environmentally friendly way?",
        tipVi: "Gợi ý giải pháp cụ thể + ví dụ từ trường học ở Việt Nam. Dùng cấu trúc 'Schools could…', 'For example…'.",
        sampleAnswer:
          "Schools could make sustainability part of everyday life rather than just a lesson. For example, my old school banned single-use plastic in the canteen and ran a competition where classes collected recyclable paper. Practical activities like that build habits far more effectively than lectures.",
      },
      {
        text: "Will technology solve environmental problems in the future?",
        tipVi: "Câu dự đoán: dùng 'It's likely that…', 'might', 'will probably'. Nêu mặt tích cực rồi giới hạn của công nghệ.",
        sampleAnswer:
          "It will probably play a major part. Solar panels and electric vehicles are already becoming cheaper every year. However, I don't think technology alone is enough, because if we keep consuming more and more, efficiency gains will simply be cancelled out. We'll need changes in behaviour as well.",
      },
    ],
  },
];
