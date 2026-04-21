import { Router } from "express";
import { AnalyzeEarthquakesBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.post("/ai/analyze", async (req, res) => {
  const parseResult = AnalyzeEarthquakesBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { earthquakes, userLat, userLng, timeframeDays = 7, language } = parseResult.data;

  if (earthquakes.length === 0) {
    res.json({
      summary: "No earthquake data available for analysis.",
      riskLevel: "low",
      keyFindings: ["No significant seismic activity detected in the selected timeframe."],
      recommendations: ["Continue monitoring. No action required at this time."],
      trend: "stable",
    });
    return;
  }

  const magnitudes = earthquakes.map((e) => e.magnitude);
  const maxMag = Math.max(...magnitudes);
  const avgMag = magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length;
  const major = earthquakes.filter((e) => e.magnitude >= 7.0).length;
  const moderate = earthquakes.filter((e) => e.magnitude >= 5.0 && e.magnitude < 7.0).length;
  const tsunamiWarnings = earthquakes.filter((e) => e.tsunami === 1).length;

  const recentEqs = earthquakes.slice(0, 10).map((e) => ({
    magnitude: e.magnitude,
    place: e.place,
    depth: e.depth,
    time: new Date(e.time).toISOString(),
    tsunami: e.tsunami === 1,
  }));

  const languageMap: Record<string, string> = {
    en: "English", es: "Spanish", fr: "French", ar: "Arabic",
    zh: "Chinese (Simplified)", pt: "Portuguese", ru: "Russian",
    ja: "Japanese", de: "German", hi: "Hindi",
  };
  const responseLang = language && languageMap[language] ? languageMap[language] : "English";

  const systemPrompt = `You are a seismic analyst providing clear, factual analysis of earthquake activity.
IMPORTANT: You MUST respond entirely in ${responseLang}. All text in summary, keyFindings, and recommendations must be written in ${responseLang}.
Respond with a JSON object containing exactly these fields:
- summary: string (2-3 sentences describing overall activity, in ${responseLang})
- riskLevel: one of "low" | "moderate" | "high" | "critical" (keep these values in English as-is)
- keyFindings: array of 3-5 strings (specific observations, in ${responseLang})
- recommendations: array of 2-4 strings (actionable safety advice, in ${responseLang})
- trend: one of "increasing" | "stable" | "decreasing" (keep these values in English as-is)

Base your analysis on actual seismic data patterns. Be concise and scientifically accurate.`;

  const userPrompt = `Analyze the following earthquake activity over the past ${timeframeDays} days:

Statistics:
- Total earthquakes: ${earthquakes.length}
- Maximum magnitude: ${maxMag.toFixed(1)}
- Average magnitude: ${avgMag.toFixed(2)}
- Major earthquakes (M7+): ${major}
- Moderate earthquakes (M5-7): ${moderate}
- Tsunami warnings: ${tsunamiWarnings}
${userLat != null && userLng != null ? `- User location: ${userLat.toFixed(2)}, ${userLng.toFixed(2)}` : ""}

Most recent/significant events:
${recentEqs.map((e) => `- M${e.magnitude.toFixed(1)} at ${e.place} (depth: ${e.depth}km)${e.tsunami ? " [TSUNAMI WARNING]" : ""}`).join("\n")}

Respond only with a valid JSON object.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 1024,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI response did not contain valid JSON");
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      summary: string;
      riskLevel: string;
      keyFindings: string[];
      recommendations: string[];
      trend: string;
    };

    const validRiskLevels = ["low", "moderate", "high", "critical"];
    const validTrends = ["increasing", "stable", "decreasing"];

    res.json({
      summary: parsed.summary ?? "Analysis complete.",
      riskLevel: validRiskLevels.includes(parsed.riskLevel) ? parsed.riskLevel : "moderate",
      keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      trend: validTrends.includes(parsed.trend) ? parsed.trend : "stable",
    });
  } catch (err) {
    req.log.error({ err }, "AI analysis failed");
    res.status(500).json({ error: "Failed to generate AI analysis" });
  }
});

export default router;
