import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

interface ScriptSection {
  text: string;
  visualPrompt: string;
  durationSeconds: number;
}

interface VideoScript {
  title: string;
  hook: string;
  sections: ScriptSection[];
  cta: string;
}

export async function generateScript(params: {
  niche: string;
  seriesName: string;
  duration: number;
  style: string;
  episodeNumber: number;
  previousTitles: string[];
}): Promise<VideoScript> {
  const wordCount = Math.round((params.duration / 60) * 150);

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: `You are a scriptwriter for ${params.niche} vertical short videos. Target duration: ${params.duration} seconds (~${wordCount} words spoken at 150wpm). Style: ${params.style}. Return ONLY valid JSON, no markdown.`,
    messages: [
      {
        role: "user",
        content: `Write episode ${params.episodeNumber} of series '${params.seriesName}'. ${
          params.previousTitles.length > 0
            ? `Previous episodes: ${params.previousTitles.join(", ")}. Avoid repeating topics.`
            : ""
        } Return JSON: { "title": string, "hook": string (first 3 seconds), "sections": [{"text": string, "visualPrompt": string, "durationSeconds": number}], "cta": string }`,
      },
    ],
  });

  const text =
    message.content[0].type === "text" ? message.content[0].text : "";
  return JSON.parse(text) as VideoScript;
}
