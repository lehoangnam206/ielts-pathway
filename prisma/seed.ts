import { PrismaClient } from "@prisma/client";
import { vocabDecks } from "./seed-data/vocabulary";
import { readingPassage, readingPassageTitle, readingQuestions } from "./seed-data/reading";
import { listeningQuestions, listeningTranscript } from "./seed-data/listening";
import { sampleEvaluation, sampleStudentEssay, writingTask1, writingTask2, writingTask2b } from "./seed-data/writing";
import { speakingParts, speakingParts2, type SpeakingSeedPart } from "./seed-data/speaking";
import { thptTests } from "./seed-data/thpt";
import { isAnswerCorrect, overallFromCriteria, rawToBand } from "../src/lib/scoring";
import { hashPassword } from "../src/lib/auth/password";
import { dayKeyOffset } from "../src/lib/dates";

const prisma = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;

function assertEvidence() {
  const transcriptText = listeningTranscript.map((l) => l.text).join("\n");
  for (const q of readingQuestions) {
    if (q.evidenceQuote && !readingPassage.includes(q.evidenceQuote)) {
      throw new Error(`Reading Q${q.order}: evidence quote not found in passage: "${q.evidenceQuote}"`);
    }
  }
  for (const q of listeningQuestions) {
    if (q.evidenceQuote && !transcriptText.includes(q.evidenceQuote)) {
      throw new Error(`Listening Q${q.order}: evidence quote not found in transcript: "${q.evidenceQuote}"`);
    }
  }
  for (const t of thptTests) {
    const count = t.sections.reduce((n, s) => n + s.questions.length, 0);
    if (count !== 40) throw new Error(`${t.slug}: expected 40 questions, found ${count}`);
    for (const s of t.sections) {
      for (const q of s.questions) {
        if (q.evidenceQuote && !s.passage.includes(q.evidenceQuote)) {
          throw new Error(`${t.slug} Q${q.order}: evidence quote not found in its passage: "${q.evidenceQuote}"`);
        }
        if (!q.options?.some((o) => o.key === q.correctAnswer)) throw new Error(`${t.slug} Q${q.order}: answer is not an option`);
      }
    }
  }
  for (const c of sampleEvaluation.inlineCorrections) {
    if (!sampleStudentEssay.includes(c.original)) {
      throw new Error(`Sample correction not found in essay: "${c.original}"`);
    }
  }
}

async function main() {
  assertEvidence();
  // The seed wipes every table. Refuse when real students have registered, unless forced.
  const realUsers = await prisma.user.count({ where: { email: { not: "demo@ieltspathway.vn" } } });
  if (realUsers > 0 && process.env.SEED_FORCE !== "true") {
    throw new Error(
      `Refusing to seed: ${realUsers} registered account(s) would be deleted. Set SEED_FORCE=true to wipe everything anyway.`,
    );
  }
  console.log("🧹  Clearing existing data…");
  await prisma.aiEvaluation.deleteMany();
  await prisma.userAttempt.deleteMany();
  await prisma.userCardProgress.deleteMany();
  await prisma.flashcard.deleteMany();
  await prisma.vocabDeck.deleteMany();
  await prisma.question.deleteMany();
  await prisma.testSection.deleteMany();
  await prisma.mockTest.deleteMany();
  await prisma.dailyActivity.deleteMany();
  await prisma.user.deleteMany();

  const now = new Date();

  // ── Demo student ──────────────────────────────────────────────────────────
  console.log("👩‍🎓  Creating demo student…");
  const yesterdayNoon = new Date(now.getTime() - DAY);
  const user = await prisma.user.create({
    data: {
      name: "Minh Anh",
      email: "demo@ieltspathway.vn",
      phone: "+84900000001",
      // Demo login: demo@ieltspathway.vn (or 0900000001) / Demo1234
      passwordHash: await hashPassword("Demo1234"),
      targetBand: 7.5,
      currentBand: 0,
      streakCount: 5,
      lastStudyDate: yesterdayNoon,
      dailyGoalMins: 45,
    },
  });

  const pastMinutes = [32, 48, 25, 51, 40];
  const pastCards = [12, 20, 8, 18, 15];
  for (let i = 0; i < 5; i++) {
    await prisma.dailyActivity.create({
      data: {
        userId: user.id,
        date: dayKeyOffset(-(5 - i), now),
        minutesStudied: pastMinutes[i],
        cardsReviewed: pastCards[i],
      },
    });
  }

  // ── Vocabulary ────────────────────────────────────────────────────────────
  console.log("📚  Creating vocabulary decks…");
  for (const [deckIndex, deck] of vocabDecks.entries()) {
    const created = await prisma.vocabDeck.create({
      data: {
        slug: deck.slug,
        title: deck.title,
        titleVi: deck.titleVi,
        description: deck.description,
        category: deck.category,
        color: deck.color,
      },
    });
    for (const [cardIndex, card] of deck.cards.entries()) {
      const flashcard = await prisma.flashcard.create({
        data: {
          deckId: created.id,
          word: card.word,
          ipa: card.ipa,
          partOfSpeech: card.partOfSpeech,
          definitionEn: card.definitionEn,
          meaningVi: card.meaningVi,
          exampleSentence: card.exampleSentence,
          collocations: JSON.stringify(card.collocations),
          bandLevel: card.bandLevel,
        },
      });

      // Pre-existing study history so the dashboard shows due cards and mastered words.
      const masteredCount = deckIndex === 0 ? 3 : 1;
      const dueCount = deckIndex === 0 ? 6 : 3;
      if (cardIndex < masteredCount) {
        await prisma.userCardProgress.create({
          data: {
            userId: user.id,
            flashcardId: flashcard.id,
            easeFactor: 2.6,
            interval: 24,
            repetitions: 4,
            status: "MASTERED",
            lastReviewedAt: new Date(now.getTime() - 3 * DAY),
            nextReviewDate: new Date(now.getTime() + 21 * DAY),
          },
        });
      } else if (cardIndex < masteredCount + dueCount) {
        await prisma.userCardProgress.create({
          data: {
            userId: user.id,
            flashcardId: flashcard.id,
            easeFactor: 2.36,
            interval: 1,
            repetitions: 1,
            status: "LEARNING",
            lastReviewedAt: new Date(now.getTime() - DAY - 2 * 60 * 60 * 1000),
            nextReviewDate: new Date(now.getTime() - 2 * 60 * 60 * 1000),
          },
        });
      }
    }
  }

  // ── Reading ───────────────────────────────────────────────────────────────
  console.log("📖  Creating Reading passage…");
  await prisma.mockTest.create({
    data: {
      slug: "reading-vertical-farming",
      title: "Academic Reading · The Rise of Vertical Farming",
      description: "Single passage practice: True/False/Not Given, multiple choice and sentence completion.",
      skill: "READING",
      difficulty: 6.5,
      durationSeconds: 20 * 60,
      isFullTest: false,
      sections: {
        create: {
          order: 1,
          title: readingPassageTitle,
          instructions:
            "You should spend about 20 minutes on Questions 1–8, which are based on the Reading Passage below.",
          passageContent: readingPassage,
          questions: {
            create: readingQuestions.map((q) => ({
              order: q.order,
              type: q.type,
              questionText: q.questionText,
              options: q.options ? JSON.stringify(q.options) : null,
              correctAnswer: q.correctAnswer,
              evidenceQuote: q.evidenceQuote ?? null,
              explanationVi: q.explanationVi,
              explanationEn: q.explanationEn,
            })),
          },
        },
      },
    },
  });

  // ── Listening ─────────────────────────────────────────────────────────────
  console.log("🎧  Creating Listening section…");
  const listeningTest = await prisma.mockTest.create({
    data: {
      slug: "listening-sports-centre",
      title: "Listening Part 1 · Joining a Sports Centre",
      description: "Form completion and multiple choice — a phone call between a student and a receptionist.",
      skill: "LISTENING",
      difficulty: 5.5,
      durationSeconds: 10 * 60,
      isFullTest: false,
      sections: {
        create: {
          order: 1,
          title: "Part 1 — Riverside Sports Centre",
          instructions:
            "You will hear a student phoning a sports centre. Complete the form using ONE WORD AND/OR A NUMBER, then answer the multiple-choice questions.",
          audioUrl: null,
          transcript: JSON.stringify(listeningTranscript),
          questions: {
            create: listeningQuestions.map((q) => ({
              order: q.order,
              type: q.type,
              questionText: q.questionText,
              options: q.options ? JSON.stringify(q.options) : null,
              correctAnswer: q.correctAnswer,
              evidenceQuote: q.evidenceQuote ?? null,
              explanationVi: q.explanationVi,
              explanationEn: q.explanationEn,
            })),
          },
        },
      },
    },
    include: { sections: { include: { questions: { orderBy: { order: "asc" } } } } },
  });

  // ── Writing ───────────────────────────────────────────────────────────────
  console.log("✍️   Creating Writing tasks…");
  for (const task of [writingTask1, writingTask2, writingTask2b]) {
    await prisma.mockTest.create({
      data: {
        slug: task.slug,
        title: task.title,
        description: task.description,
        skill: "WRITING",
        difficulty: task.difficulty,
        durationSeconds: task.durationSeconds,
        isFullTest: false,
        sections: { create: { ...task.section } },
      },
    });
  }

  // ── Speaking ──────────────────────────────────────────────────────────────
  console.log("🎙️   Creating Speaking test…");
  const speakingTests: { slug: string; title: string; description: string; parts: SpeakingSeedPart[] }[] = [
    {
      slug: "speaking-skills-hometown",
      title: "Full Speaking Test · Hometown, Skills & Learning",
      description: "Part 1 interview, Part 2 cue card with 1-minute preparation, Part 3 discussion.",
      parts: speakingParts,
    },
    {
      slug: "speaking-environment-technology",
      title: "Full Speaking Test · Phones, Weekends & the Environment",
      description: "Part 1 phones & weekends, Part 2 protecting the environment, Part 3 individuals vs governments.",
      parts: speakingParts2,
    },
  ];
  for (const st of speakingTests) {
    await prisma.mockTest.create({
      data: {
        slug: st.slug,
        title: st.title,
        description: st.description,
        skill: "SPEAKING",
        difficulty: 6.5,
        durationSeconds: 14 * 60,
        isFullTest: true,
        sections: {
          create: st.parts.map((part) => ({
            order: part.order,
            title: part.title,
            instructions: part.instructions,
            promptText: part.promptText,
            taskType: part.taskType,
            questions: {
              create: part.questions.map((q, i) => ({
                order: i + 1,
                type: "SPEAKING",
                questionText: q.text,
                explanationVi: q.tipVi,
                explanationEn: q.sampleAnswer,
              })),
            },
          })),
        },
      },
    });
  }

  // ── THPT (Vietnamese national exam, English) ─────────────────────────────
  console.log("🏫  Creating THPT practice tests…");
  for (const t of thptTests) {
    await prisma.mockTest.create({
      data: {
        slug: t.slug,
        title: t.title,
        description: t.description,
        skill: "THPT",
        difficulty: 6.0,
        durationSeconds: 50 * 60,
        isFullTest: true,
        sections: {
          create: t.sections.map((sec, i) => ({
            order: i + 1,
            title: sec.title,
            instructions: sec.instructions,
            passageContent: sec.passage,
            questions: {
              create: sec.questions.map((q) => ({
                order: q.order,
                type: q.type,
                questionText: q.questionText,
                options: q.options ? JSON.stringify(q.options) : null,
                correctAnswer: q.correctAnswer,
                evidenceQuote: q.evidenceQuote ?? null,
                explanationVi: q.explanationVi,
                explanationEn: q.explanationEn,
              })),
            },
          })),
        },
      },
    });
  }

  // ── Sample history: a Listening attempt and a graded Writing Task 2 essay ──
  console.log("📝  Creating sample attempts and graded essay…");
  const listeningQs = listeningTest.sections[0].questions;
  const sampleListeningAnswers: Record<string, string> = {};
  const studentAnswers = ["Tran", "45", "card", "8", "C", "B"]; // Q2 falls for the £45 distractor
  listeningQs.forEach((q, i) => {
    sampleListeningAnswers[q.id] = studentAnswers[i] ?? "";
  });
  const listeningScore = listeningQs.filter((q) => isAnswerCorrect(q.type, sampleListeningAnswers[q.id], q.correctAnswer)).length;
  const listeningBand = rawToBand("LISTENING", listeningScore, listeningQs.length);
  await prisma.userAttempt.create({
    data: {
      userId: user.id,
      testId: listeningTest.id,
      skill: "LISTENING",
      score: listeningScore,
      maxScore: listeningQs.length,
      bandScore: listeningBand,
      timeSpentSeconds: 412,
      userAnswers: JSON.stringify(sampleListeningAnswers),
      completedAt: new Date(now.getTime() - 2 * DAY),
    },
  });

  const task2 = await prisma.mockTest.findUniqueOrThrow({
    where: { slug: writingTask2.slug },
    include: { sections: true },
  });
  const writingAttempt = await prisma.userAttempt.create({
    data: {
      userId: user.id,
      testId: task2.id,
      skill: "WRITING",
      score: 0,
      maxScore: 0,
      bandScore: sampleEvaluation.overallBand,
      timeSpentSeconds: 36 * 60,
      userAnswers: JSON.stringify({ [task2.sections[0].id]: sampleStudentEssay }),
      completedAt: yesterdayNoon,
    },
  });
  await prisma.aiEvaluation.create({
    data: {
      attemptId: writingAttempt.id,
      skill: "WRITING",
      sectionId: task2.sections[0].id,
      userSubmissionText: sampleStudentEssay,
      overallBand: sampleEvaluation.overallBand,
      criteriaScores: JSON.stringify(sampleEvaluation.criteriaScores),
      inlineCorrections: JSON.stringify(sampleEvaluation.inlineCorrections),
      upgradedVocab: JSON.stringify(sampleEvaluation.vocabularyUpgrades),
      band8SampleRewrite: sampleEvaluation.band8Rewrite,
      summaryEn: sampleEvaluation.summaryEn,
      summaryVi: sampleEvaluation.summaryVi,
      isDemo: false,
      model: "sample-preloaded",
      createdAt: yesterdayNoon,
    },
  });

  const currentBand = overallFromCriteria([listeningBand, sampleEvaluation.overallBand]);
  await prisma.user.update({ where: { id: user.id }, data: { currentBand } });

  console.log(`✅  Seed complete. Demo student: ${user.name} · estimated band ${currentBand.toFixed(1)} · target 7.5`);
}

main()
  .catch((error) => {
    console.error("❌  Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
