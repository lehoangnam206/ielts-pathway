import { clamp } from "../utils";
import { overallFromCriteria, roundToHalf } from "../scoring";
import type { SpeakingAnswerRecord, SpeakingMetrics } from "../types";
import type { SpeakingResult, WritingResult } from "./schemas";
import {
  analyseText,
  applyCorrections,
  detectErrors,
  suggestSpokenUpgrades,
  suggestWrittenUpgrades,
} from "./text-analysis";

/**
 * Demo Mode graders: deterministic, rule-based estimates used when no API key is configured
 * (or the AI provider is unreachable). They measure length, organisation, cohesion, lexical
 * diversity, sentence complexity and common learner errors. Results are clearly labelled as
 * estimates in the UI.
 */

const band = (v: number) => roundToHalf(clamp(v, 3.5, 8.0));

interface WritingInput {
  essay: string;
  taskType: "TASK1" | "TASK2";
  minWords: number;
}

export function demoGradeWriting({ essay, taskType, minWords }: WritingInput): WritingResult {
  const m = analyseText(essay);
  const errors = detectErrors(essay);
  const errorDensity = m.words > 0 ? (errors.length / m.words) * 100 : 0;
  const lower = essay.toLowerCase();
  const isTask1 = taskType === "TASK1";

  // ── Task Achievement / Response
  let tr = 5.5;
  const notesTr: { en: string; vi: string }[] = [];
  if (m.words < minWords * 0.75) {
    tr -= 1.5;
    notesTr.push({ en: `The response is well under the ${minWords}-word minimum (${m.words} words), which seriously limits the score.`, vi: `Bài viết thiếu nhiều so với yêu cầu ${minWords} từ (${m.words} từ) — đây là lỗi bị trừ điểm nặng.` });
  } else if (m.words < minWords) {
    tr -= 1.0;
    notesTr.push({ en: `The response is under ${minWords} words (${m.words}), so Task ${isTask1 ? "Achievement" : "Response"} is penalised.`, vi: `Bài viết chưa đủ ${minWords} từ (${m.words} từ) nên bị trừ điểm tiêu chí này.` });
  } else {
    notesTr.push({ en: `Length is appropriate (${m.words} words).`, vi: `Độ dài phù hợp (${m.words} từ).` });
  }
  if (isTask1) {
    if (/\b(overall|in general|it is clear that|it can be seen that|generally)\b/.test(lower)) {
      tr += 0.5;
      notesTr.push({ en: "You include an overview sentence, which is essential for Task 1.", vi: "Bạn có câu tổng quan (overview) — yếu tố bắt buộc của Task 1." });
    } else {
      tr -= 1.0;
      notesTr.push({ en: "There is no clear overview ('Overall, …'), which caps Task Achievement.", vi: "Thiếu câu tổng quan ('Overall, …') — điểm Task Achievement sẽ bị giới hạn." });
    }
    if ((essay.match(/\d+/g) ?? []).length >= 4) {
      tr += 0.5;
      notesTr.push({ en: "Key figures from the chart are used to support comparisons.", vi: "Có trích dẫn số liệu để so sánh." });
    } else {
      tr -= 0.5;
      notesTr.push({ en: "Support your description with specific figures from the chart.", vi: "Cần dẫn số liệu cụ thể từ biểu đồ." });
    }
  } else {
    if (/\b(i (?:[a-z]+ ){0,2}(agree|disagree|believe)|in my (view|opinion)|this essay will argue|personally)\b/.test(lower)) {
      notesTr.push({ en: "Your position is stated.", vi: "Bạn đã nêu rõ quan điểm." });
    } else {
      tr -= 0.5;
      notesTr.push({ en: "Your position is not stated clearly; make it explicit in the introduction and conclusion.", vi: "Quan điểm chưa rõ ràng — hãy nêu rõ ở mở bài và kết bài." });
    }
    if (/\b(for example|for instance|such as|to illustrate)\b/.test(lower)) {
      tr += 0.5;
      notesTr.push({ en: "Ideas are supported with examples.", vi: "Các ý có ví dụ minh hoạ." });
    } else {
      notesTr.push({ en: "Add specific examples to extend your main ideas.", vi: "Hãy thêm ví dụ cụ thể để phát triển ý." });
    }
  }
  if (m.paragraphs >= (isTask1 ? 3 : 4)) tr += 0.5;

  // ── Coherence & Cohesion
  let cc = 5.0;
  if (m.linkerVariety >= 6) cc += 1;
  else if (m.linkerVariety >= 4) cc += 0.5;
  else cc -= 0.5;
  if (m.paragraphs >= (isTask1 ? 3 : 4)) cc += 0.5;
  else if (m.paragraphs <= 1) cc -= 1;
  if (m.avgSentenceLength >= 14 && m.avgSentenceLength <= 26) cc += 0.5;
  // Over-reliance on sentence-initial linkers ("Firstly,", "Moreover,") reads as mechanical.
  if (m.mechanicalLinkerRatio > 0.25) cc -= 0.5;

  // ── Lexical Resource
  let lr = 5.0;
  if (m.lexicalDiversity >= 7.5) lr += 1.5;
  else if (m.lexicalDiversity >= 6.5) lr += 1;
  else if (m.lexicalDiversity >= 5.5) lr += 0.5;
  if (m.academicCount >= 8) lr += 1;
  else if (m.academicCount >= 4) lr += 0.5;
  const lexicalErrors = errors.filter((e) => /Countability|Word form|Collocation|Comparative/.test(e.errorType)).length;
  if (lexicalErrors >= 2) lr -= 0.5;

  // ── Grammatical Range & Accuracy (rule-based checks catch only part of the errors, so
  //    thresholds are per 100 words of *detected* errors)
  let gra = 6.0;
  if (m.complexCount >= 12) gra += 1;
  else if (m.complexCount >= 6) gra += 0.5;
  else if (m.complexCount < 3) gra -= 0.5;
  if (errorDensity === 0 && m.words >= 120) gra += 0.5;
  else if (errorDensity > 5) gra -= 1;
  else if (errorDensity > 3) gra -= 0.5;

  const scores = { TR: band(tr), CC: band(cc), LR: band(lr), GRA: band(gra) };
  const overall = overallFromCriteria(Object.values(scores));
  const upgrades = suggestWrittenUpgrades(essay);

  const trName = isTask1 ? "Task Achievement" : "Task Response";
  const corrected = applyCorrections(essay, errors);

  return {
    overallBand: overall,
    summaryEn: `Estimated Band ${overall.toFixed(1)} (Demo Mode). Your strongest area is ${strongest(scores)}; focus next on ${weakest(scores)}. Add an API key in .env for full examiner-level feedback and a Band 8 rewrite.`,
    summaryVi: `Ước tính Band ${overall.toFixed(1)} (Chế độ Demo). Điểm mạnh nhất: ${strongest(scores)}; cần ưu tiên cải thiện: ${weakest(scores)}. Thêm API key vào file .env để nhận nhận xét chi tiết như giám khảo và bài viết mẫu Band 8.`,
    criteria: [
      {
        key: "TR",
        name: trName,
        band: scores.TR,
        feedbackEn: notesTr.map((n) => n.en).join(" "),
        feedbackVi: notesTr.map((n) => n.vi).join(" "),
      },
      {
        key: "CC",
        name: "Coherence & Cohesion",
        band: scores.CC,
        feedbackEn: `You used ${m.linkerVariety} different cohesive devices across ${m.paragraphs} paragraph(s). ${m.linkerVariety < 5 ? "Widen your range of linking expressions (e.g. 'Admittedly', 'In contrast', 'As a consequence')." : "Make sure linkers are used naturally rather than at the start of every sentence."} Use referencing ('this trend', 'such policies') to avoid repetition.`,
        feedbackVi: `Bạn dùng ${m.linkerVariety} từ nối khác nhau trong ${m.paragraphs} đoạn. ${m.linkerVariety < 5 ? "Hãy đa dạng hoá từ nối (ví dụ 'Admittedly', 'In contrast', 'As a consequence')." : "Hãy dùng từ nối tự nhiên, tránh đặt ở đầu mọi câu."} Dùng phép quy chiếu ('this trend', 'such policies') để tránh lặp từ.`,
      },
      {
        key: "LR",
        name: "Lexical Resource",
        band: scores.LR,
        feedbackEn: `Lexical diversity index: ${m.lexicalDiversity.toFixed(1)} (Band 7 scripts are typically above 7). ${m.academicCount} less common/academic items detected. ${lexicalErrors ? `There are ${lexicalErrors} word-form or countability error(s) to fix.` : "Word formation is generally accurate."}`,
        feedbackVi: `Chỉ số đa dạng từ vựng: ${m.lexicalDiversity.toFixed(1)} (bài Band 7 thường trên 7). Phát hiện ${m.academicCount} từ học thuật/ít phổ biến. ${lexicalErrors ? `Có ${lexicalErrors} lỗi dạng từ hoặc danh từ đếm được cần sửa.` : "Dạng từ nhìn chung chính xác."}`,
      },
      {
        key: "GRA",
        name: "Grammatical Range & Accuracy",
        band: scores.GRA,
        feedbackEn: `${m.complexCount} complex structures detected (subordinate/relative clauses, conditionals, passives). ${errors.length} grammar issue(s) found by the checker${errors.length ? " — see the inline corrections below" : ""}. Average sentence length: ${m.avgSentenceLength.toFixed(0)} words.`,
        feedbackVi: `Phát hiện ${m.complexCount} cấu trúc phức (mệnh đề phụ, mệnh đề quan hệ, câu điều kiện, bị động). Có ${errors.length} lỗi ngữ pháp được phát hiện${errors.length ? " — xem phần sửa lỗi bên dưới" : ""}. Độ dài câu trung bình: ${m.avgSentenceLength.toFixed(0)} từ.`,
      },
    ],
    inlineCorrections: errors,
    vocabularyUpgrades: upgrades,
    band8Rewrite: `[Demo Mode — auto-corrected version of your essay. Configure API_KEY for a full Band 8 model rewrite.]\n\n${corrected}`,
  };
}

function strongest(scores: Record<string, number>): string {
  return labelFor(Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0]);
}
function weakest(scores: Record<string, number>): string {
  return labelFor(Object.entries(scores).sort((a, b) => a[1] - b[1])[0][0]);
}
function labelFor(key: string): string {
  const map: Record<string, string> = {
    TR: "Task Response",
    CC: "Coherence & Cohesion",
    LR: "Lexical Resource",
    GRA: "Grammatical Range & Accuracy",
    FC: "Fluency & Coherence",
  };
  return map[key] ?? key;
}

interface SpeakingInput {
  answers: SpeakingAnswerRecord[];
  metrics: SpeakingMetrics;
  sampleAnswer: string | null;
}

export function demoGradeSpeaking({ answers, metrics, sampleAnswer }: SpeakingInput): SpeakingResult {
  const allText = answers.map((a) => a.transcript).join(". ");
  const m = analyseText(allText);
  const errors = detectErrors(allText, 10);
  const fillerRate = metrics.totalWords ? (metrics.fillerCount / metrics.totalWords) * 100 : 0;
  const avg = metrics.averageAnswerWords;

  // ── Fluency & Coherence
  let fc = 5.5;
  const fcNotesEn: string[] = [];
  const fcNotesVi: string[] = [];
  const wpm = metrics.wordsPerMinute;
  if (wpm >= 110 && wpm <= 165) {
    fc += 1;
    fcNotesEn.push(`Your pace (${wpm} wpm) is natural.`);
    fcNotesVi.push(`Tốc độ nói (${wpm} từ/phút) tự nhiên.`);
  } else if (wpm >= 85) {
    fc += 0.5;
    fcNotesEn.push(`Your pace (${wpm} wpm) is acceptable; aim for 110–160 wpm.`);
    fcNotesVi.push(`Tốc độ nói (${wpm} từ/phút) chấp nhận được; mục tiêu 110–160 từ/phút.`);
  } else if (wpm > 0) {
    fc -= 0.5;
    fcNotesEn.push(`Your pace (${wpm} wpm) is slow, suggesting frequent pauses.`);
    fcNotesVi.push(`Tốc độ nói (${wpm} từ/phút) khá chậm, cho thấy ngập ngừng nhiều.`);
  }
  if (fillerRate > 8) {
    fc -= 1;
  } else if (fillerRate > 4) {
    fc -= 0.5;
  } else if (metrics.totalWords > 80) {
    fc += 0.5;
  }
  fcNotesEn.push(`Filler words: ${metrics.fillerCount} (${fillerRate.toFixed(1)} per 100 words).`);
  fcNotesVi.push(`Từ đệm: ${metrics.fillerCount} lần (${fillerRate.toFixed(1)} trên 100 từ).`);
  if (avg.PART1 > 0 && avg.PART1 < 15) {
    fc -= 0.5;
    fcNotesEn.push("Part 1 answers are too short — extend with a reason or example.");
    fcNotesVi.push("Câu trả lời Part 1 quá ngắn — hãy thêm lý do hoặc ví dụ.");
  }
  if (avg.PART2 < 100) {
    fc -= 0.5;
    fcNotesEn.push(`Your Part 2 long turn was only ${avg.PART2} words; aim to speak for the full 2 minutes (about 220–280 words).`);
    fcNotesVi.push(`Phần nói Part 2 chỉ có ${avg.PART2} từ; hãy cố gắng nói đủ 2 phút (khoảng 220–280 từ).`);
  }
  if (avg.PART3 >= 50) fc += 0.5;

  // ── Lexical Resource
  let lr = 5.0;
  if (m.lexicalDiversity >= 7.5) lr += 1.5;
  else if (m.lexicalDiversity >= 6.0) lr += 1;
  else if (m.lexicalDiversity >= 5.0) lr += 0.5;
  if (m.academicCount >= 4) lr += 0.5;

  // ── Grammar
  let gra = 5.5;
  if (m.complexCount >= 8) gra += 1;
  else if (m.complexCount >= 4) gra += 0.5;
  const density = metrics.totalWords ? (errors.length / metrics.totalWords) * 100 : 0;
  if (density > 3) gra -= 1;
  else if (density > 1.5) gra -= 0.5;

  if (metrics.totalWords < 60) {
    fc -= 1;
    lr -= 0.5;
    gra -= 0.5;
  }

  const scores = { FC: band(fc), LR: band(lr), GRA: band(gra) };
  const overall = overallFromCriteria(Object.values(scores));

  const tipsVi: string[] = [];
  if (metrics.fillerCount > 0) {
    const top = Object.entries(metrics.fillerBreakdown).sort((a, b) => b[1] - a[1])[0];
    tipsVi.push(`Bạn dùng "${top?.[0] ?? "um"}" nhiều nhất. Thay từ đệm bằng cụm câu giờ tự nhiên: "Well, let me think…", "That's a good question…", "How can I put it…".`);
  }
  if (avg.PART1 < 20) tipsVi.push("Part 1: áp dụng công thức Trả lời + Lý do + Ví dụ (2–4 câu, khoảng 20–30 giây) thay vì trả lời một câu.");
  if (avg.PART2 < 180) tipsVi.push("Part 2: dùng 1 phút chuẩn bị để ghi 4–5 từ khoá theo từng gạch đầu dòng, rồi kể theo trình tự thời gian kèm cảm xúc để nói đủ 2 phút.");
  tipsVi.push("Part 3: mở rộng bằng cấu trúc PEEL — Point (quan điểm), Explain (giải thích), Example (ví dụ), Link (liên hệ lại câu hỏi).");
  tipsVi.push("Phát âm: người Việt hay nuốt âm cuối (/s/, /t/, /d/, /k/). Luyện nói chậm và rõ đuôi 'skills', 'learned', 'helped'.");
  if (wpm > 0 && wpm < 100) tipsVi.push("Luyện shadowing 10 phút mỗi ngày với podcast (BBC 6 Minute English) để tăng tốc độ và độ trôi chảy.");

  const upgrades = suggestSpokenUpgrades(allText);

  return {
    overallBand: overall,
    summaryEn: `Estimated Band ${overall.toFixed(1)} (Demo Mode, pronunciation not assessed). You spoke ${metrics.totalWords} words at ${wpm} wpm with ${metrics.fillerCount} filler words. Focus next on ${labelFor(Object.entries(scores).sort((a, b) => a[1] - b[1])[0][0])}.`,
    summaryVi: `Ước tính Band ${overall.toFixed(1)} (Chế độ Demo, chưa chấm phát âm). Bạn nói ${metrics.totalWords} từ, tốc độ ${wpm} từ/phút, dùng ${metrics.fillerCount} từ đệm. Cần ưu tiên cải thiện: ${labelFor(Object.entries(scores).sort((a, b) => a[1] - b[1])[0][0])}.`,
    criteria: [
      { key: "FC", name: "Fluency & Coherence", band: scores.FC, feedbackEn: fcNotesEn.join(" "), feedbackVi: fcNotesVi.join(" ") },
      {
        key: "LR",
        name: "Lexical Resource",
        band: scores.LR,
        feedbackEn: `Lexical diversity index ${m.lexicalDiversity.toFixed(1)}. ${m.academicCount < 3 ? "Use more topic-specific and idiomatic vocabulary (see the phrasing upgrades)." : "You use some less common vocabulary — keep adding natural collocations."}`,
        feedbackVi: `Chỉ số đa dạng từ vựng ${m.lexicalDiversity.toFixed(1)}. ${m.academicCount < 3 ? "Hãy dùng thêm từ vựng theo chủ đề và thành ngữ tự nhiên (xem gợi ý bên dưới)." : "Bạn đã dùng một số từ ít phổ biến — tiếp tục bổ sung collocation tự nhiên."}`,
      },
      {
        key: "GRA",
        name: "Grammatical Range & Accuracy",
        band: scores.GRA,
        feedbackEn: `${m.complexCount} complex structures detected and ${errors.length} likely error(s). Try conditionals ('If I hadn't learned…'), relative clauses and present perfect ('I've been doing it since…').`,
        feedbackVi: `Phát hiện ${m.complexCount} cấu trúc phức và ${errors.length} lỗi có thể có. Hãy dùng câu điều kiện ('If I hadn't learned…'), mệnh đề quan hệ và thì hiện tại hoàn thành ('I've been doing it since…').`,
      },
    ],
    inlineCorrections: errors,
    phrasingUpgrades: upgrades.map((u) => ({ original: u.basicWord, nativeAlternative: u.band8Alternative, explanationVi: u.contextExample })),
    tipsVi,
    band8SampleAnswer:
      sampleAnswer ??
      "Model answer structure (Demo Mode): 1) Introduce the topic in one sentence. 2) Answer each bullet point with 2–3 sentences, adding a short story or detail. 3) Finish with the 'explain why' bullet using a reason, a result and a feeling. Configure API_KEY to receive a personalised Band 8 sample answer.",
  };
}
