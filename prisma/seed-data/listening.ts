import type { SeedQuestion } from "./reading";

export interface TranscriptLine {
  start: number;
  end: number;
  speaker: string;
  text: string;
}

const rawLines: { speaker: string; text: string }[] = [
  { speaker: "Receptionist", text: "Good morning, Riverside Sports Centre. How can I help you?" },
  { speaker: "Linh", text: "Hi, I'd like to ask about joining the centre. I've just moved here to start university." },
  { speaker: "Receptionist", text: "Of course. Can I take your name first?" },
  { speaker: "Linh", text: "Yes, it's Linh Tran. That's T-R-A-N." },
  { speaker: "Receptionist", text: "Thank you. And what's your date of birth?" },
  { speaker: "Linh", text: "The fourteenth of March, two thousand and five." },
  {
    speaker: "Receptionist",
    text: "Lovely. Now, we have three types of membership. The standard one is forty-five pounds a month, but as you're a student, you can get the student rate, which is thirty-two pounds a month.",
  },
  { speaker: "Linh", text: "Great, that sounds much more affordable." },
  { speaker: "Receptionist", text: "You'll just need to bring your student card when you come in for your first visit." },
  { speaker: "Linh", text: "No problem. What facilities are included?" },
  {
    speaker: "Receptionist",
    text: "The student membership covers the gym and the swimming pool. Fitness classes like yoga cost extra, three pounds per session, except on Fridays when they're free for members.",
  },
  { speaker: "Linh", text: "Oh, that's good to know. And what are the opening hours?" },
  {
    speaker: "Receptionist",
    text: "We open at six thirty in the morning on weekdays and close at ten at night. At weekends we open a bit later, at eight.",
  },
  { speaker: "Linh", text: "And is there anywhere to park? I sometimes borrow my cousin's car." },
  {
    speaker: "Receptionist",
    text: "There's a car park behind the building, but it's quite small, so most students cycle. We have secure bike racks next to the main entrance.",
  },
  { speaker: "Linh", text: "Perfect, I'll probably cycle then. How do I pay?" },
  {
    speaker: "Receptionist",
    text: "The easiest way is by direct debit from your bank account, and the first payment is taken on the day you join.",
  },
  { speaker: "Linh", text: "OK. And could I have your email in case I have more questions?" },
  { speaker: "Receptionist", text: "Sure, it's enquiries at riverside sports dot co dot uk." },
];

/**
 * Timestamps are derived from a natural speaking pace (~2.6 words/second plus a short pause
 * between turns), matching what the synthesized narration produces at 1.0x speed.
 * If you add a real recording, replace these with the real timings.
 */
function buildTranscript(): TranscriptLine[] {
  const WORDS_PER_SECOND = 2.6;
  const GAP = 0.6;
  let t = 0.5;
  return rawLines.map((line) => {
    const words = line.text.split(/\s+/).filter(Boolean).length;
    const duration = Math.max(1.5, words / WORDS_PER_SECOND);
    const start = Math.round(t * 10) / 10;
    const end = Math.round((t + duration) * 10) / 10;
    t = end + GAP;
    return { start, end, speaker: line.speaker, text: line.text };
  });
}

export const listeningTranscript = buildTranscript();

export const listeningQuestions: SeedQuestion[] = [
  {
    order: 1,
    type: "FILL_BLANK",
    questionText: "Membership application — Name: Linh ________",
    correctAnswer: "Tran",
    evidenceQuote: "it's Linh Tran",
    explanationVi:
      "Linh đánh vần họ của mình: 'T-R-A-N'. Trong IELTS Listening Part 1, tên riêng thường được đánh vần — hãy viết đúng chính tả và chú ý chữ cái dễ nhầm (A/E, N/M).",
    explanationEn: "Linh spells her family name: T-R-A-N. Names in Part 1 are usually spelled out, so copy each letter carefully.",
  },
  {
    order: 2,
    type: "FILL_BLANK",
    questionText: "Student membership fee: £________ per month",
    correctAnswer: "32|thirty-two|thirty two|£32|32 pounds",
    evidenceQuote: "which is thirty-two pounds a month",
    explanationVi:
      "Bẫy số liệu: £45 là phí tiêu chuẩn (standard). Phí sinh viên (student rate) là 32 bảng/tháng. Luôn nghe đến hết câu vì thông tin đầu tiên thường là đáp án gây nhiễu (distractor).",
    explanationEn:
      "Distractor alert: £45 is the standard rate. The student rate is £32 a month. Keep listening after the first number you hear.",
  },
  {
    order: 3,
    type: "FILL_BLANK",
    questionText: "On first visit, bring: student ________",
    correctAnswer: "card",
    evidenceQuote: "bring your student card",
    explanationVi: "Lễ tân nói: 'You'll just need to bring your student card' → đáp án là 'card' (thẻ sinh viên).",
    explanationEn: "The receptionist says you need to bring your student card, so the answer is 'card'.",
  },
  {
    order: 4,
    type: "FILL_BLANK",
    questionText: "Weekend opening time: ________ a.m.",
    correctAnswer: "8|eight|8:00|8.00|8am|8 am",
    evidenceQuote: "At weekends we open a bit later, at eight.",
    explanationVi:
      "Ngày thường mở cửa lúc 6:30 (distractor), cuối tuần mở muộn hơn — lúc 8 giờ. Từ khoá 'weekend' trong câu hỏi giúp bạn bỏ qua thông tin về ngày thường.",
    explanationEn: "6.30 is the weekday time (a distractor). At weekends the centre opens later, at eight.",
  },
  {
    order: 5,
    type: "MCQ",
    questionText: "On which day are fitness classes free for members?",
    options: [
      { key: "A", text: "Monday" },
      { key: "B", text: "Wednesday" },
      { key: "C", text: "Friday" },
    ],
    correctAnswer: "C",
    evidenceQuote: "except on Fridays when they're free for members",
    explanationVi:
      "Các lớp như yoga tốn 3 bảng/buổi, 'except on Fridays when they're free' — ngoại trừ thứ Sáu thì miễn phí. Từ 'except' là tín hiệu quan trọng báo hiệu thông tin trái ngược.",
    explanationEn: "Classes cost £3 a session 'except on Fridays when they're free'. 'Except' signals the key contrast.",
  },
  {
    order: 6,
    type: "MCQ",
    questionText: "How do most students travel to the centre?",
    options: [
      { key: "A", text: "by car" },
      { key: "B", text: "by bicycle" },
      { key: "C", text: "by bus" },
    ],
    correctAnswer: "B",
    evidenceQuote: "most students cycle",
    explanationVi:
      "Linh nhắc đến xe ô tô của anh họ (distractor), nhưng lễ tân nói bãi đỗ xe nhỏ 'so most students cycle' → đa số sinh viên đi xe đạp. 'Cycle' = 'bicycle'.",
    explanationEn: "The car is a distractor: the car park is small, 'so most students cycle'. Cycle = travel by bicycle.",
  },
];
