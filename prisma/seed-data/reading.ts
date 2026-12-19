export interface SeedQuestion {
  order: number;
  type: "MCQ" | "TRUE_FALSE_NOT_GIVEN" | "FILL_BLANK" | "MATCHING" | "SPEAKING";
  questionText: string;
  options?: { key: string; text: string }[];
  correctAnswer: string;
  evidenceQuote?: string;
  explanationVi: string;
  explanationEn: string;
}

export const readingPassageTitle = "The Rise of Vertical Farming";

export const readingPassage = [
  "A. By 2050, the world's population is expected to approach ten billion, and roughly two-thirds of those people will live in cities. Feeding them with conventional agriculture would require clearing vast areas of forest and grassland, at a time when fertile soil is already being lost to erosion and urban sprawl. It is against this background that vertical farming, the practice of growing crops in stacked layers inside controlled indoor environments, has attracted the attention of investors, engineers and city planners.",
  "B. The idea itself is not entirely new. Greenhouses have allowed growers to manipulate light and temperature for centuries, and soil-free cultivation was studied by plant scientists long before it became commercially viable. The modern concept, however, is usually credited to Dickson Despommier, a professor at Columbia University, who in 1999 asked his graduate students to imagine a high-rise building that could feed an entire neighbourhood. What began as a classroom exercise soon developed into a serious proposal, and the first commercial vertical farms appeared in Japan, the United States and Europe during the following decade.",
  "C. Most vertical farms rely on hydroponics, in which plant roots are suspended in a nutrient-rich solution rather than soil, or on aeroponics, where roots hang in the air and are misted at regular intervals. Light is supplied by LED panels that can be tuned to the precise wavelengths plants use for photosynthesis, chiefly red and blue. Because temperature, humidity and carbon dioxide levels are all monitored by sensors, growers can harvest lettuce, herbs and microgreens every few weeks throughout the year, regardless of the weather outside. Some operators have even begun to use robotic arms and machine-learning software to monitor the health of individual plants and adjust conditions automatically.",
  "D. Supporters point to several advantages. A well-run vertical farm can use up to 95 per cent less water than a field of the same crop, since water is recirculated rather than lost to evaporation and run-off. Pesticides are rarely needed in a sealed environment, and because farms can be built inside cities, produce can reach supermarkets within hours of being picked, reducing both transport emissions and food waste. Yields per square metre can also be many times higher than those of an open field, simply because crops are grown on ten or more levels. Supporters also argue that indoor farms are protected from extreme weather events such as floods and droughts, which are becoming more frequent as the climate changes.",
  "E. Critics, however, argue that these benefits come at a considerable cost. The most serious problem is energy. Sunlight is free, whereas artificial lighting and climate control are not, and electricity can account for between a quarter and a third of a vertical farm's operating expenses. Unless that power comes from renewable sources, the carbon savings from shorter supply chains may be cancelled out. In addition, the range of crops that can be grown profitably remains narrow. Staple foods such as wheat, rice and maize need too much space and light to make indoor cultivation economically realistic.",
  "F. Financial difficulties have already forced a number of high-profile companies to close or scale back their operations, particularly after energy prices rose sharply in 2022. Investors who had poured billions of dollars into the sector began to demand evidence of profit rather than promises of rapid growth. Some analysts conclude that the industry expanded too quickly, attracted by optimistic forecasts rather than proven business models. Others believe that the failures are a normal stage in the development of any new technology, and that costs will fall as LED efficiency improves and automation reduces the need for manual labour.",
  "G. What seems increasingly clear is that vertical farming will complement rather than replace traditional agriculture. In land-scarce, import-dependent places such as Singapore, where the government has set a goal of producing 30 per cent of the country's nutritional needs locally by 2030, indoor farms offer a practical way to strengthen food security. For most of the world, however, open fields will continue to provide the bulk of our calories, while vertical farms supply fresh, high-value greens to urban consumers who are willing to pay a little more for them.",
].join("\n\n");

export const readingQuestions: SeedQuestion[] = [
  {
    order: 1,
    type: "TRUE_FALSE_NOT_GIVEN",
    questionText: "The majority of the world's population in 2050 is expected to live in urban areas.",
    correctAnswer: "TRUE",
    evidenceQuote: "roughly two-thirds of those people will live in cities",
    explanationVi:
      "Đoạn A nói khoảng hai phần ba (two-thirds) dân số sẽ sống ở thành phố. 'Two-thirds' > 50% nên tương đương với 'the majority' (đa số); 'cities' được paraphrase thành 'urban areas'. Vì vậy đáp án là TRUE.",
    explanationEn:
      "Paragraph A states that roughly two-thirds of people will live in cities. Two-thirds is more than half, so it matches 'the majority', and 'cities' is paraphrased as 'urban areas'. The answer is TRUE.",
  },
  {
    order: 2,
    type: "TRUE_FALSE_NOT_GIVEN",
    questionText: "Vertical farms generally consume more water than conventional fields growing the same crop.",
    correctAnswer: "FALSE",
    evidenceQuote: "can use up to 95 per cent less water than a field of the same crop",
    explanationVi:
      "Đoạn D khẳng định trang trại thẳng đứng có thể dùng ÍT hơn tới 95% lượng nước so với cánh đồng cùng loại cây. Câu hỏi nói 'more water' (nhiều nước hơn) — trái ngược hoàn toàn với thông tin trong bài, nên đáp án là FALSE (không phải NOT GIVEN).",
    explanationEn:
      "Paragraph D says vertical farms can use up to 95 per cent LESS water. The statement claims they use MORE, which directly contradicts the passage, so the answer is FALSE.",
  },
  {
    order: 3,
    type: "TRUE_FALSE_NOT_GIVEN",
    questionText: "The Singaporean government provides direct funding to vertical farming companies.",
    correctAnswer: "NOT GIVEN",
    evidenceQuote:
      "where the government has set a goal of producing 30 per cent of the country's nutritional needs locally by 2030",
    explanationVi:
      "Đoạn G chỉ nói chính phủ Singapore đặt MỤC TIÊU tự sản xuất 30% nhu cầu dinh dưỡng vào năm 2030. Bài không hề đề cập việc chính phủ cấp tiền (funding) trực tiếp cho các công ty. Đây là bẫy quen thuộc: có nhắc đến 'government' nhưng không có thông tin về 'funding' → NOT GIVEN.",
    explanationEn:
      "Paragraph G only mentions Singapore's goal of producing 30 per cent of its nutritional needs locally by 2030. Nothing is said about direct funding for companies, so the answer is NOT GIVEN.",
  },
  {
    order: 4,
    type: "MCQ",
    questionText: "According to paragraph C, LED panels are particularly useful in vertical farms because they",
    options: [
      { key: "A", text: "are cheaper to run than natural sunlight." },
      { key: "B", text: "can provide the specific types of light that plants need." },
      { key: "C", text: "produce enough heat to replace climate control systems." },
      { key: "D", text: "allow crops to be harvested without the use of sensors." },
    ],
    correctAnswer: "B",
    evidenceQuote: "tuned to the precise wavelengths plants use for photosynthesis",
    explanationVi:
      "Đoạn C: đèn LED có thể 'tuned to the precise wavelengths plants use for photosynthesis' = điều chỉnh đúng bước sóng ánh sáng mà cây dùng để quang hợp → khớp với B (the specific types of light). A sai vì đoạn E nói ánh sáng mặt trời miễn phí còn đèn thì tốn điện. C và D không được nhắc đến.",
    explanationEn:
      "Paragraph C says LEDs can be tuned to the precise wavelengths plants use for photosynthesis, which matches option B. Option A is contradicted in paragraph E (sunlight is free), and C and D are not supported.",
  },
  {
    order: 5,
    type: "MCQ",
    questionText: "What do critics consider to be the greatest weakness of vertical farming?",
    options: [
      { key: "A", text: "a shortage of skilled workers" },
      { key: "B", text: "the limited variety of crops that can be grown" },
      { key: "C", text: "the high cost of energy" },
      { key: "D", text: "the risk of pest outbreaks indoors" },
    ],
    correctAnswer: "C",
    evidenceQuote: "The most serious problem is energy.",
    explanationVi:
      "Đoạn E nói rõ 'The most serious problem is energy' (vấn đề nghiêm trọng nhất là năng lượng). 'Greatest weakness' là paraphrase của 'most serious problem'. Đáp án B (ít loại cây) cũng được nhắc tới nhưng chỉ là vấn đề phụ ('In addition'), không phải lớn nhất → chọn C.",
    explanationEn:
      "Paragraph E explicitly calls energy 'the most serious problem'. The narrow range of crops (B) is mentioned only as an additional issue, so C is correct.",
  },
  {
    order: 6,
    type: "MCQ",
    questionText: "Which of the following best summarises the writer's conclusion?",
    options: [
      { key: "A", text: "Vertical farms will eventually replace most traditional farms." },
      { key: "B", text: "The vertical farming industry has largely failed." },
      { key: "C", text: "Vertical farming will play a supporting role alongside field agriculture." },
      { key: "D", text: "Vertical farming is only suitable for wealthy countries such as Singapore." },
    ],
    correctAnswer: "C",
    evidenceQuote: "vertical farming will complement rather than replace traditional agriculture",
    explanationVi:
      "Câu kết của tác giả (đoạn G): vertical farming sẽ 'complement rather than replace' (bổ sung chứ không thay thế) nông nghiệp truyền thống → tương ứng với 'supporting role' ở đáp án C. A ngược nghĩa; B quá cực đoan (đoạn F chỉ nói một số công ty gặp khó); D sai vì Singapore chỉ là một ví dụ.",
    explanationEn:
      "In paragraph G the writer says vertical farming will 'complement rather than replace' traditional agriculture, i.e. a supporting role (C). A contradicts this, B overstates paragraph F, and D treats an example as the only case.",
  },
  {
    order: 7,
    type: "FILL_BLANK",
    questionText: "Complete the sentence. Write ONE WORD ONLY.\nIn aeroponic systems, plant roots hang in the air and are ________ at regular intervals.",
    correctAnswer: "misted",
    evidenceQuote: "roots hang in the air and are misted at regular intervals",
    explanationVi:
      "Đoạn C: 'aeroponics, where roots hang in the air and are misted at regular intervals'. Từ cần điền là 'misted' (được phun sương). Chú ý giữ đúng dạng quá khứ phân từ vì đứng sau 'are' (bị động).",
    explanationEn:
      "Paragraph C: in aeroponics, roots 'are misted at regular intervals'. Keep the past participle form 'misted' because it follows the passive 'are'.",
  },
  {
    order: 8,
    type: "FILL_BLANK",
    questionText:
      "Complete the sentence. Write ONE WORD ONLY.\nStaple crops such as wheat and rice require too much space and ________ to be grown indoors profitably.",
    correctAnswer: "light",
    evidenceQuote: "need too much space and light to make indoor cultivation economically realistic",
    explanationVi:
      "Đoạn E: 'Staple foods such as wheat, rice and maize need too much space and light...'. 'Require' là paraphrase của 'need', 'profitably' tương ứng với 'economically realistic'. Đáp án: light (ánh sáng).",
    explanationEn:
      "Paragraph E says staple foods 'need too much space and light'. 'Require' paraphrases 'need' and 'profitably' paraphrases 'economically realistic'. The answer is 'light'.",
  },
];
