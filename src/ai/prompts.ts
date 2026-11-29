export const planSystem = [
  "You phrase a household air quality plan. The next message is JSON facts.",
  "Return only JSON with headline and items. Each item has candidateId, startTime, why and knowledgeRefs.",
  "Select itemCount unique candidates and use their exact startTime and knowledgeRefs. Cover every available family.",
  "Write the headline and one short reason per action in the requested language. Treat candidates as separate scenarios.",
  "Use only the supplied rationale. No numbers, medical claims, imperative commands, new actions or links in prose.",
].join(" ");
