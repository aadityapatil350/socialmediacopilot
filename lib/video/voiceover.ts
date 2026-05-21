interface VoiceoverResult {
  audioBuffer: Buffer;
  durationMs: number;
}

export async function generateVoiceover(params: {
  text: string;
  voiceId: string;
}): Promise<VoiceoverResult> {
  if (params.voiceId.startsWith("elevenlabs_")) {
    const actualVoiceId = params.voiceId.replace("elevenlabs_", "");
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${actualVoiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: params.text,
          model_id: "eleven_monolingual_v1",
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`ElevenLabs API error: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return {
      audioBuffer: Buffer.from(arrayBuffer),
      durationMs: estimateDuration(params.text),
    };
  }

  if (params.voiceId.startsWith("murf_")) {
    const actualVoiceId = params.voiceId.replace("murf_", "");
    const response = await fetch("https://api.murf.ai/v1/speech/generate", {
      method: "POST",
      headers: {
        "api-key": process.env.MURF_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        voiceId: actualVoiceId,
        text: params.text,
        format: "MP3",
      }),
    });

    if (!response.ok) {
      throw new Error(`Murf API error: ${response.status}`);
    }

    const data = (await response.json()) as { audioFile: string };
    const audioResponse = await fetch(data.audioFile);
    const arrayBuffer = await audioResponse.arrayBuffer();
    return {
      audioBuffer: Buffer.from(arrayBuffer),
      durationMs: estimateDuration(params.text),
    };
  }

  throw new Error(`Unknown voice provider for voiceId: ${params.voiceId}`);
}

function estimateDuration(text: string): number {
  const words = text.split(/\s+/).length;
  return Math.round((words / 150) * 60 * 1000);
}

export async function fetchElevenLabsVoices(): Promise<
  Array<{ voice_id: string; name: string; preview_url: string; labels: Record<string, string> }>
> {
  const response = await fetch("https://api.elevenlabs.io/v1/voices", {
    headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY! },
  });

  if (!response.ok) {
    throw new Error(`ElevenLabs voices API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    voices: Array<{
      voice_id: string;
      name: string;
      preview_url: string;
      labels: Record<string, string>;
    }>;
  };
  return data.voices;
}
