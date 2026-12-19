import type { InlineCorrection, VocabUpgrade } from "../types";
import { countWords } from "../utils";

/** Rule-based checks for the errors Vietnamese learners make most often. */
interface ErrorRule {
  pattern: RegExp;
  errorType: string;
  explanationVi: string;
  fix: (match: RegExpExecArray, text: string) => string | null; // null = skip this match
}

const MODAL_OR_DO = new Set([
  "can", "could", "will", "would", "should", "may", "might", "must", "does", "did", "do", "to", "let",
  "help", "helps", "make", "makes", "made", "not", "don't", "doesn't", "didn't", "shall", "won't", "can't",
]);

/** Words before "of" that make the whole subject plural: "most of the students are". */
const PLURAL_OF_HEADS = new Set(["most", "many", "some", "all", "both", "few", "several", "lots", "plenty", "two", "three"]);

/**
 * In "<head> of (the) <plural>", the verb agrees with the head, not the plural noun:
 * "the popularity of phones is", "the number of students is" and "one of the devices is" are
 * correct. Skip those subjects unless the head itself is plural ("most of the students has").
 */
function isQuantifiedSubject(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 40), index);
  const head = before.match(/\b([a-z]+) of (?:the |these |those |our |their |my |his |her |its |your |)$/i);
  return head !== null && !PLURAL_OF_HEADS.has(head[1].toLowerCase());
}

function previousWord(text: string, index: number): string {
  const before = text.slice(0, index).trimEnd();
  const m = before.match(/([A-Za-z']+)$/);
  return m ? m[1].toLowerCase() : "";
}

function keepCase(source: string, replacement: string): string {
  if (source[0] && source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

const COMPARATIVES: Record<string, string> = {
  easy: "easier", cheap: "cheaper", big: "bigger", fast: "faster", happy: "happier", busy: "busier",
  large: "larger", small: "smaller", high: "higher", low: "lower", young: "younger", old: "older",
  hard: "harder", long: "longer", short: "shorter", near: "nearer", safe: "safer", healthy: "healthier",
};

const THIRD_PERSON: Record<string, string> = {
  make: "makes", have: "has", do: "does", go: "goes", want: "wants", need: "needs", help: "helps",
  think: "thinks", give: "gives", take: "takes", become: "becomes", cause: "causes", allow: "allows",
};

const RULES: ErrorRule[] = [
  {
    pattern: /\b(informations|advices|equipments|knowledges|homeworks|furnitures|researches show|evidences|luggages|traffics)\b/gi,
    errorType: "Countability",
    explanationVi: "Đây là danh từ không đếm được trong tiếng Anh, không thêm 's'. Muốn đếm, dùng 'a piece of…'.",
    fix: (m) => {
      const word = m[1].toLowerCase();
      const map: Record<string, string> = {
        informations: "information", advices: "advice", equipments: "equipment", knowledges: "knowledge",
        homeworks: "homework", furnitures: "furniture", "researches show": "research shows",
        evidences: "evidence", luggages: "luggage", traffics: "traffic",
      };
      return keepCase(m[1], map[word] ?? word);
    },
  },
  {
    pattern: /\b(people|children|students|they|we|tablets|devices|parents|teachers|families|governments|computers|phones)\s+(is|was|has|does)\b/gi,
    errorType: "Subject–verb agreement",
    explanationVi: "Chủ ngữ số nhiều phải đi với động từ số nhiều: are / were / have / do.",
    fix: (m, text) => {
      if (isQuantifiedSubject(text, m.index)) return null;
      const verb: Record<string, string> = { is: "are", was: "were", has: "have", does: "do" };
      return `${m[1]} ${verb[m[2].toLowerCase()] ?? m[2]}`;
    },
  },
  {
    pattern: /\b(he|she|it|this)\s+(make|have|do|go|want|need|help|think|give|take|become|cause|allow)\b/gi,
    errorType: "Subject–verb agreement",
    explanationVi: "Chủ ngữ ngôi thứ ba số ít (he/she/it/this/that) ở thì hiện tại đơn → động từ thêm -s/-es. Người Việt hay quên vì tiếng Việt không chia động từ.",
    fix: (m, text) => {
      const prev = previousWord(text, m.index);
      if (MODAL_OR_DO.has(prev)) return null;
      return `${m[1]} ${THIRD_PERSON[m[2].toLowerCase()] ?? m[2]}`;
    },
  },
  {
    pattern: /\bmore (easier|cheaper|bigger|faster|happier|better|worse)\b/gi,
    errorType: "Comparative",
    explanationVi: "Không dùng 'more' cùng với tính từ đã có đuôi -er (so sánh kép sai).",
    fix: (m) => m[1],
  },
  {
    // Only when used as a comparison ("more easy than", "more easy."), not "more young people".
    pattern: /\bmore (easy|cheap|big|fast|happy|busy|large|small|high|low|young|old|hard|long|short|near|safe|healthy)(?=\s+(?:than|to|for|and|when|if|because)\b|\s*[.,;!?]|\s*$)/gi,
    errorType: "Comparative",
    explanationVi: "Tính từ ngắn (1 âm tiết hoặc 2 âm tiết tận cùng -y) so sánh hơn bằng đuôi -er, không dùng 'more'.",
    fix: (m) => COMPARATIVES[m[1].toLowerCase()] ?? null,
  },
  {
    pattern: /\blisten(ing|s|ed)?\s+(the|my|his|her|their|a|an|music|teachers?|parents?)\b/gi,
    errorType: "Preposition",
    explanationVi: "'Listen' là nội động từ → cần 'to' trước tân ngữ: listen to music, listen to the teacher.",
    fix: (m) => `listen${m[1] ?? ""} to ${m[2]}`,
  },
  {
    pattern: /\b(discuss(?:ed|es|ing)? about|emphasi[sz](?:e|es|ed|ing) on|mention(?:ed|s|ing)? about|resembl(?:e|es|ed|ing) (?:to|with)|marri(?:ed) with)\b/gi,
    errorType: "Verb pattern",
    explanationVi: "Đây là ngoại động từ, tân ngữ đứng ngay sau động từ, không cần giới từ (discuss the issue, emphasise the need…).",
    fix: (m) => m[0].replace(/\s+\w+$/, ""),
  },
  {
    pattern: /\b(can|could|to|will|would|should)\s+access to\b/gi,
    errorType: "Verb pattern",
    explanationVi: "Động từ 'access' không cần 'to' (access the internet). Chỉ danh từ mới dùng 'have access to'.",
    fix: (m) => `${m[1]} access`,
  },
  {
    pattern: /\bdespite of\b/gi,
    errorType: "Preposition",
    explanationVi: "'Despite' không đi với 'of'. Dùng 'despite' hoặc 'in spite of'.",
    fix: (m) => keepCase(m[0], "despite"),
  },
  {
    pattern: /\bIn my opinion,?\s+I\s+(think|believe|agree|disagree|partly agree|totally agree|completely agree)\b/g,
    errorType: "Redundancy",
    explanationVi: "'In my opinion' và 'I think/believe/agree' cùng diễn đạt ý kiến → thừa. Giữ một trong hai.",
    fix: (m) => `I ${m[1]}`,
  },
  {
    pattern: /\b(a|an)\s+(information|advice|equipment|knowledge|homework|furniture)\b/gi,
    errorType: "Article",
    explanationVi: "Danh từ không đếm được không dùng 'a/an'. Dùng 'a piece of …' hoặc bỏ mạo từ.",
    fix: (m) => `a piece of ${m[2]}`,
  },
  {
    // Only when the word ends the phrase ("is interest in", "were disappoint."): in "is interest
    // rates" or "is worry-free" it is part of a correct noun phrase.
    pattern:
      /\b(be|am|is|are|was|were|been)\s+(disadvantage|interest|bore|worry|confuse|excite|disappoint|satisfy)(?=\s+(?:in|on|about|with|by|at|of|that|to|because|when|and)\b|\s*[.,;!?]|\s*$)/gi,
    errorType: "Word form",
    explanationVi: "Sau động từ 'to be' cần tính từ (V-ed/V-ing), không dùng danh từ/động từ nguyên mẫu: be disadvantaged, be interested…",
    fix: (m) => {
      const map: Record<string, string> = {
        disadvantage: "disadvantaged", interest: "interested", bore: "bored", worry: "worried",
        confuse: "confused", excite: "excited", disappoint: "disappointed", satisfy: "satisfied",
      };
      return `${m[1]} ${map[m[2].toLowerCase()] ?? m[2]}`;
    },
  },
  {
    pattern: /\ball of (?!the\b|my\b|our\b|their\b|them\b|us\b|these\b|those\b|his\b|her\b|its\b|it\b|your\b|you\b|which\b|whom\b|this\b|that\b|a\b|an\b)([a-z]+)\b/gi,
    errorType: "Determiner",
    explanationVi: "'All of' phải đi với từ hạn định (all of the…, all of my…) hoặc đại từ (all of them). Không có từ hạn định thì dùng 'all + danh từ'.",
    // A capitalised word is a proper noun ("all of Vietnam"), which needs no determiner.
    fix: (m) => (/^[A-Z]/.test(m[1]) ? null : keepCase(m[0], `all ${m[1]}`)),
  },
  {
    pattern: /\bmake (me|him|her|them|us|people|students|children) to\b/gi,
    errorType: "Verb pattern",
    explanationVi: "Cấu trúc 'make somebody do something' — không có 'to'.",
    fix: (m) => `make ${m[1]}`,
  },
  {
    pattern: /\b(very|so|really) (enjoy|like|love|want|agree)\b/gi,
    errorType: "Adverb placement",
    explanationVi: "'Very' không bổ nghĩa trực tiếp cho động từ. Dùng 'really enjoy', 'like … very much', 'strongly agree'.",
    fix: (m) => {
      const verb = m[2].toLowerCase();
      if (m[1].toLowerCase() === "really") return null;
      return verb === "agree" ? "strongly agree" : `really ${m[2]}`;
    },
  },
  {
    pattern: /\b(\w+) is depend on\b/gi,
    errorType: "Verb form",
    explanationVi: "'Depend' là động từ thường, không đi sau 'is': It depends on…",
    fix: (m) => `${m[1]} depends on`,
  },
];

export function detectErrors(text: string, limit = 12): InlineCorrection[] {
  const found: InlineCorrection[] = [];
  const seen = new Set<string>();
  for (const rule of RULES) {
    const re = new RegExp(rule.pattern.source, rule.pattern.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const fixed = rule.fix(m, text);
      if (fixed && fixed !== m[0] && !seen.has(m[0].toLowerCase())) {
        seen.add(m[0].toLowerCase());
        found.push({ original: m[0], corrected: fixed, errorType: rule.errorType, explanationVi: rule.explanationVi });
      }
      if (m[0].length === 0) re.lastIndex++;
    }
  }
  // Keep the order in which errors appear in the text.
  return found.sort((a, b) => text.indexOf(a.original) - text.indexOf(b.original)).slice(0, limit);
}

/** Written-register upgrades (Writing) and spoken-register upgrades (Speaking). */
const WRITTEN_UPGRADES: { pattern: RegExp; alternative: string; example: string }[] = [
  { pattern: /\bvery important\b/i, alternative: "crucial / of paramount importance", example: "Access to clean water is of paramount importance for rural communities." },
  { pattern: /\bvery good for\b/i, alternative: "highly beneficial to", example: "Regular exercise is highly beneficial to students' mental health." },
  { pattern: /\bvery bad for\b/i, alternative: "detrimental to", example: "Excessive screen time can be detrimental to children's eyesight." },
  { pattern: /\b(a lot of|lots of) information\b/i, alternative: "a wealth of information", example: "The internet offers a wealth of information on almost any subject." },
  { pattern: /\b(a lot of|lots of)\b/i, alternative: "a considerable number of / a great deal of", example: "A considerable number of graduates now choose to work abroad." },
  { pattern: /\bbig problem\b/i, alternative: "pressing issue", example: "Traffic congestion has become a pressing issue in Ho Chi Minh City." },
  { pattern: /\bvery fast\b/i, alternative: "at an unprecedented pace / rapidly", example: "Technology is advancing at an unprecedented pace." },
  { pattern: /\bpoor (students|people|families)\b/i, alternative: "low-income / disadvantaged $1", example: "Scholarships can help students from disadvantaged backgrounds." },
  { pattern: /\bmany people\b/i, alternative: "a significant proportion of the population", example: "A significant proportion of the population now shops online." },
  { pattern: /\bnowadays\b/i, alternative: "in the contemporary era / in recent years", example: "In recent years, remote learning has become far more common." },
  { pattern: /\bgood effect\b/i, alternative: "positive impact", example: "The policy has had a positive impact on air quality." },
  { pattern: /\bbad effects?\b/i, alternative: "adverse effects", example: "Fast food can have adverse effects on long-term health." },
  { pattern: /\bincrease(d)? a lot\b/i, alternative: "rose sharply / surged", example: "Smartphone ownership rose sharply between 2014 and 2024." },
  { pattern: /\bkids\b/i, alternative: "children / young people", example: "Young people should be taught financial literacy at school." },
  { pattern: /\bthings\b/i, alternative: "aspects / factors / issues", example: "Several factors contribute to rising house prices." },
  { pattern: /\bget (a )?job\b/i, alternative: "secure employment", example: "Graduates with practical skills secure employment more easily." },
  { pattern: /\bdistracted by\b/i, alternative: "susceptible to distractions from", example: "Pupils with phones are highly susceptible to distractions from social media." },
];

const SPOKEN_UPGRADES: { pattern: RegExp; alternative: string; why: string }[] = [
  { pattern: /\bI think\b/i, alternative: "I'd say… / If you ask me…", why: "Đa dạng cách nêu ý kiến; lặp 'I think' nhiều lần khiến câu trả lời đơn điệu." },
  { pattern: /\bvery like\b|\blike very much\b/i, alternative: "I'm really into… / I'm a big fan of…", why: "Cách nói tự nhiên, thân mật hơn trong văn nói." },
  { pattern: /\bI like\b/i, alternative: "I'm quite keen on… / I'm really into…", why: "Từ vựng đa dạng hơn giúp tăng điểm Lexical Resource." },
  { pattern: /\bvery good\b/i, alternative: "brilliant / fantastic / really worthwhile", why: "Tránh 'very + tính từ cơ bản'; dùng tính từ mạnh (extreme adjectives)." },
  { pattern: /\bvery interesting\b/i, alternative: "absolutely fascinating", why: "Tính từ mạnh đi với 'absolutely' nghe tự nhiên như người bản xứ." },
  { pattern: /\bvery important\b/i, alternative: "crucial / a big deal", why: "'Crucial' trang trọng vừa phải; 'a big deal' thân mật, hợp văn nói." },
  { pattern: /\bin my opinion\b/i, alternative: "Personally, I reckon…", why: "'In my opinion' hơi giống văn viết; 'I reckon' tự nhiên hơn khi nói." },
  { pattern: /\b(a lot of|lots of)\b/i, alternative: "loads of / plenty of / a whole range of", why: "Văn nói chấp nhận 'loads of', 'plenty of' – đa dạng hơn 'a lot of'." },
  { pattern: /\bnowadays\b/i, alternative: "these days", why: "'These days' phổ biến hơn trong giao tiếp hằng ngày." },
  { pattern: /\bI don'?t know\b/i, alternative: "That's an interesting question — I've never really thought about it, but…", why: "Câu giờ khéo léo thay vì dừng lại, giữ điểm Fluency." },
  { pattern: /\bbecause\b/i, alternative: "mainly because… / the main reason is that…", why: "Giúp câu trả lời có cấu trúc rõ ràng hơn khi giải thích lý do." },
  { pattern: /\bso so\b/i, alternative: "nothing special / pretty average", why: "'So so' nghe khá 'sách vở'; người bản xứ hay dùng 'nothing special'." },
  { pattern: /\bmy hometown is\b/i, alternative: "I'm originally from… / I grew up in…", why: "Mở đầu tự nhiên, tránh lặp lại nguyên văn câu hỏi." },
  { pattern: /\bhelp me (to )?improve\b/i, alternative: "really boosted my…", why: "Collocation sinh động hơn khi kể về sự tiến bộ." },
];

export function suggestWrittenUpgrades(text: string, limit = 6): VocabUpgrade[] {
  const result: VocabUpgrade[] = [];
  for (const u of WRITTEN_UPGRADES) {
    const m = text.match(u.pattern);
    if (m && !result.some((r) => r.basicWord.toLowerCase() === m[0].toLowerCase())) {
      result.push({ basicWord: m[0], band8Alternative: u.alternative.replace("$1", m[1] ?? ""), contextExample: u.example });
    }
    if (result.length >= limit) break;
  }
  return result;
}

export function suggestSpokenUpgrades(text: string, limit = 6): VocabUpgrade[] {
  const result: VocabUpgrade[] = [];
  for (const u of SPOKEN_UPGRADES) {
    const m = text.match(u.pattern);
    if (m) result.push({ basicWord: m[0], band8Alternative: u.alternative, contextExample: u.why });
    if (result.length >= limit) break;
  }
  return result;
}

const LINKERS = [
  "however", "moreover", "furthermore", "in addition", "additionally", "therefore", "consequently",
  "as a result", "for example", "for instance", "such as", "on the other hand", "in contrast",
  "whereas", "nevertheless", "nonetheless", "although", "even though", "firstly", "secondly",
  "finally", "in conclusion", "to sum up", "overall", "admittedly", "similarly", "likewise",
  "in particular", "notably", "meanwhile", "hence", "thus", "while",
];

const COMPLEX_MARKERS = [
  /\b(although|though|even though|whereas|while|unless|provided that|because|since|when|so that)\b/gi,
  /\b(which|who|whom|whose)\b/gi,
  /\bif\b/gi,
  /\b(would|could|might) have\b/gi,
  /\b(is|are|was|were|be|been|being) [a-z]+ed\b/gi,
  /\bnot only\b/gi,
  /\b(having|being) [a-z]+(ed|en)\b/gi,
];

const ACADEMIC = [
  "significant", "substantial", "comprehensive", "inevitable", "mitigate", "undermine", "allocate",
  "advocate", "implement", "prevalent", "derive", "fluctuate", "hypothesis", "paradigm", "analyse",
  "analyze", "consequently", "sustainable", "considerable", "crucial", "facilitate", "enhance",
  "detrimental", "beneficial", "approximately", "proportion", "whereas", "furthermore", "nevertheless",
  "subsequently", "predominantly", "integral", "disproportionate", "accessible", "equitable", "notably",
];

export const FILLERS = ["um", "uh", "er", "erm", "ah", "like", "you know", "i mean", "actually", "basically", "kind of", "sort of"];

export interface TextMetrics {
  words: number;
  sentences: number;
  paragraphs: number;
  avgSentenceLength: number;
  lexicalDiversity: number; // Carroll's corrected type-token ratio
  linkerVariety: number;
  complexCount: number;
  academicCount: number;
  longWordRatio: number;
  mechanicalLinkerRatio: number; // share of sentences that open with a stock linker
}

export function analyseText(text: string): TextMetrics {
  const words = countWords(text);
  const tokens = (text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? []) as string[];
  const types = new Set(tokens);
  const sentences = Math.max(1, (text.match(/[^.!?]+[.!?]+/g) ?? [text]).filter((s) => s.trim().length > 3).length);
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
  const lower = text.toLowerCase();
  const linkerVariety = LINKERS.filter((l) => new RegExp(`\\b${l}\\b`).test(lower)).length;
  const complexCount = COMPLEX_MARKERS.reduce((sum, re) => sum + (text.match(re)?.length ?? 0), 0);
  const academicCount = ACADEMIC.filter((w) => new RegExp(`\\b${w}`).test(lower)).length;
  const longWordRatio = tokens.length ? tokens.filter((t) => t.length >= 8).length / tokens.length : 0;
  const sentenceList = text.split(/(?<=[.!?])\s+/).filter((x) => x.trim().length > 3);
  const mechanical = sentenceList.filter((x) =>
    /^(firstly|secondly|thirdly|moreover|furthermore|in addition|additionally|on the one hand|on the other hand|in conclusion|besides|finally)\b/i.test(x.trim()),
  ).length;
  return {
    words,
    sentences,
    paragraphs,
    avgSentenceLength: words / sentences,
    lexicalDiversity: tokens.length ? types.size / Math.sqrt(2 * tokens.length) : 0,
    linkerVariety,
    complexCount,
    academicCount,
    longWordRatio,
    mechanicalLinkerRatio: sentenceList.length ? mechanical / sentenceList.length : 0,
  };
}

/** "like" is only a filler when it is not a verb or preposition ("I like", "looks like", "just like"). */
const LIKE_NOT_FILLER_BEFORE = new Set([
  "i", "you", "we", "they", "would", "i'd", "you'd", "really", "also", "not", "don't", "didn't", "do", "does",
  "people", "students", "to", "just", "feel", "feels", "look", "looks", "looked", "something", "things",
  "sounds", "seems", "much", "more", "most", "children", "kids", "who", "and", "always", "still",
]);

export function countFillers(text: string): { total: number; breakdown: Record<string, number> } {
  const tokens = text.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean);
  const breakdown: Record<string, number> = {};
  let total = 0;
  const add = (key: string) => {
    breakdown[key] = (breakdown[key] ?? 0) + 1;
    total += 1;
  };
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const pair = `${word} ${tokens[i + 1] ?? ""}`;
    if (FILLERS.includes(pair) && pair.includes(" ")) {
      add(pair);
      i += 1;
      continue;
    }
    if (word === "like") {
      if (!LIKE_NOT_FILLER_BEFORE.has(tokens[i - 1] ?? "")) add("like");
      continue;
    }
    if (FILLERS.includes(word)) add(word);
  }
  return { total, breakdown };
}

/** Applies corrections and upgrades to produce an improved version (used in demo mode). */
export function applyCorrections(text: string, corrections: InlineCorrection[]): string {
  let output = text;
  for (const c of corrections) {
    const idx = output.indexOf(c.original);
    if (idx >= 0) output = output.slice(0, idx) + c.corrected + output.slice(idx + c.original.length);
  }
  return output;
}

/**
 * Keeps only corrections the student can actually see: "original" must be an exact substring of
 * their text (AI models sometimes paraphrase the quote, which can't be highlighted), must differ
 * from the correction, and must not repeat an earlier one.
 */
export function groundCorrections<T extends InlineCorrection>(text: string, corrections: T[]): T[] {
  const seen = new Set<string>();
  const grounded: T[] = [];
  for (const c of corrections) {
    const original = c.original.trim();
    if (!original || original === c.corrected.trim() || !text.includes(original) || seen.has(original)) continue;
    seen.add(original);
    grounded.push({ ...c, original });
  }
  return grounded;
}
