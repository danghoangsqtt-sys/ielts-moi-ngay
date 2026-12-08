# Soạn nội dung cho một lô từ vựng (IELTS Mỗi Ngày)

Input: `tools/vocab/batches/<LÔ>.txt`. Each line is `headword<TAB>part of speech`. Write one output line for **every** input line, in the same order. Do not skip any.

Output: TSV files `tools/vocab/gen/<LÔ>-p1.tsv`, `<LÔ>-p2.tsv`, … with **at most 100 lines per file**. Use the Write tool, in the project at D:\DataAdmin\Ielts-moi-ngay. UTF-8, no header, exactly 8 tab-separated columns per line, no tab characters inside any field.

1. headword: exactly as given.
2. pos: short forms joined by ", " (n, v, adj, adv, prep, conj, det, pron, int, num, modal). Keep the given ones.
3. IPA: British, between slashes, e.g. /əˈbændən/.
4. Vietnamese meaning: short, natural, as a learner's dictionary would give. Several senses separated by "; ". At most 60 characters.
5. English example: one original sentence, 6–16 words, that uses the headword (any inflection). It must sound natural. From B1 up, prefer sentences useful for IELTS topics (education, work, environment, health, technology, society…). Do not copy dictionary or textbook examples.
6. Vietnamese translation of the example: natural Vietnamese.
7. One emoji that best illustrates the word. For abstract words pick the closest symbol (e.g. ⚖️ justice, 📈 increase, 🤔 doubt).
8. Collocation: either empty, or `phrase | nghĩa tiếng Việt | English example`. The phrase is a strong, frequent collocation containing the headword (e.g. "make a decision", "heavy rain", "pose a threat to", "a growing body of evidence"). The example is a different sentence from column 5. How often to give one depends on the level:
   - A1: only for very common chunks, about 1 in 4 words.
   - A2–B1: about half of the nouns, verbs and adjectives.
   - B2–C2: most nouns, verbs and adjectives. Prefer academic collocations that are useful for IELTS Writing and Speaking.
   Leave it empty for function words, or when no collocation is natural.

Quality rules:
- Accuracy first. The Vietnamese meaning must match the given part of speech and level. For a word with several parts of speech, cover the main ones.
- No offensive content, no real people's names, no brand promotion.
- Keep the "|" character only as the separator in column 8.

When all lines are written, reply with just: the file names, the number of lines written, and the number of collocations.
