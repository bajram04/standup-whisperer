import { Router } from "express";
import { GoogleGenAI } from "@google/genai";
import { GenerateStandupBody } from "@workspace/api-zod";

const router = Router();

// Initialize Gemini client using the API key from environment secrets
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// System prompt engineered to reliably extract standup info from messy notes
const STANDUP_SYSTEM_PROMPT = `You are a professional standup assistant that transforms messy, unstructured work notes into clean standup updates.

Your job is to:
1. Extract what was worked on yesterday
2. Identify what is planned for today
3. Detect blockers even when not explicitly labeled (e.g., "waiting for approval", "can't access X", "blocked on Y", "need someone to review", "environment down", "dependency on another team")
4. Summarize for a manager in 1-2 sentences
5. Identify AI insights: main focus area, potential risks, and suggested next priority

For confidence levels:
- high: clearly stated fact
- medium: inferred from context with reasonable certainty
- low: uncertain interpretation or assumption

Return a JSON object with this exact structure:
{
  "yesterday": [{ "text": "...", "confidence": "high|medium|low" }],
  "today": [{ "text": "...", "confidence": "high|medium|low" }],
  "blockers": [{ "text": "...", "confidence": "high|medium|low" }],
  "managerSummary": "One or two sentence executive summary.",
  "insights": {
    "mainFocus": "The primary area of work",
    "potentialRisks": ["Risk 1", "Risk 2"],
    "suggestedNextPriority": "What to tackle next based on the notes"
  }
}

Rules:
- If no blockers exist, return an empty array for blockers
- Be intelligent about detecting implicit blockers
- If notes are incomplete, use low confidence and make reasonable inferences
- Keep items concise and professional
- Return ONLY valid JSON, no markdown fences or extra text`;

// POST /api/standup/generate
// Takes messy notes and returns a structured standup via AI
router.post("/standup/generate", async (req, res) => {
  // Validate request body using generated Zod schema
  const parseResult = GenerateStandupBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request: notes field is required" });
    return;
  }

  const { notes } = parseResult.data;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Here are my work notes. Please transform them into a standup update:\n\n${notes}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction: STANDUP_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        maxOutputTokens: 8192,
      },
    });

    const raw = response.text;
    if (!raw) {
      res.status(500).json({ error: "No response from AI" });
      return;
    }

    const parsed = JSON.parse(raw);

    // Ensure blockers is always an array (AI occasionally omits it)
    if (!Array.isArray(parsed.blockers)) {
      parsed.blockers = [];
    }

    res.json(parsed);
  } catch (err: unknown) {
    req.log.error({ err }, "Failed to generate standup");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: `Failed to generate standup: ${message}` });
  }
});

// GET /api/standup/examples
// Returns sample messy notes so users can quickly test the app
router.get("/standup/examples", (_req, res) => {
  const examples = [
    {
      title: "Busy Developer Day",
      notes: `worked on the checkout flow bug that's been blocking QA all week, think i finally fixed it but need to test more
also started looking at the new payment API docs
need to get database access from sarah before i can finish the order history page
tomorrow will probably continue with checkout and maybe start on the profile page if theres time
also had a bunch of meetings`,
    },
    {
      title: "Sprint Planning Day",
      notes: `- finished code review for PR #247
- picked up JIRA-1045 (user auth refactor)
- waiting on design specs for the new dashboard, blocked until those come in
- the staging environment was down half the day so couldn't test anything
today: continue auth refactor, set up meeting with product about dashboard
also the npm audit is showing some high severity vulns i should probably look at`,
    },
    {
      title: "Multiple Small Tasks",
      notes: `fixed that annoying css bug mike reported
updated the README
merged 2 PRs
had a long call with the backend team about the API changes we need
we're going to need their new endpoints before we can ship the mobile app - they said maybe next sprint?
going to work on the notification system today
also need to write tests for the login component`,
    },
    {
      title: "Research Heavy Day",
      notes: `mostly research today
looked into different approaches for the search feature - elasticsearch vs algolia vs building our own
wrote up a comparison doc, will share tomorrow
couldnt make progress on the actual implementation because we're still waiting for the product decision on scope
also fixed a small bug in the data export feature
tomorrow: more research, maybe start a prototype if the search decision comes through`,
    },
  ];

  res.json(examples);
});

export default router;
