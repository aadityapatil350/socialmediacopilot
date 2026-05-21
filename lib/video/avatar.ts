interface AvatarVideoResult {
  videoUrl: string;
  buffer: Buffer;
}

export async function generateAvatarVideo(params: {
  avatarId: string;
  scriptText: string;
  audioUrl?: string;
  voiceId?: string;
}): Promise<AvatarVideoResult> {
  if (params.avatarId.startsWith("heygen_")) {
    return generateHeyGenVideo(params);
  }

  if (params.avatarId.startsWith("did_")) {
    return generateDIDVideo(params);
  }

  throw new Error(`Unknown avatar provider: ${params.avatarId}`);
}

async function generateHeyGenVideo(params: {
  avatarId: string;
  scriptText: string;
  voiceId?: string;
}): Promise<AvatarVideoResult> {
  const actualAvatarId = params.avatarId.replace("heygen_", "");

  const response = await fetch("https://api.heygen.com/v2/video/generate", {
    method: "POST",
    headers: {
      "X-Api-Key": process.env.HEYGEN_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      video_inputs: [
        {
          character: { type: "avatar", avatar_id: actualAvatarId },
          voice: {
            type: "text",
            input_text: params.scriptText,
            voice_id: params.voiceId?.replace("elevenlabs_", ""),
          },
        },
      ],
      dimension: { width: 1080, height: 1920 },
      aspect_ratio: "9:16",
    }),
  });

  if (!response.ok) {
    throw new Error(`HeyGen API error: ${response.status}`);
  }

  const data = (await response.json()) as { data: { video_id: string } };
  const videoId = data.data.video_id;

  // Poll for completion
  while (true) {
    const statusResponse = await fetch(
      `https://api.heygen.com/v1/video_status.get?video_id=${videoId}`,
      {
        headers: { "X-Api-Key": process.env.HEYGEN_API_KEY! },
      }
    );
    const statusData = (await statusResponse.json()) as {
      data: { status: string; video_url?: string; error?: string };
    };

    if (statusData.data.status === "completed" && statusData.data.video_url) {
      const videoResponse = await fetch(statusData.data.video_url);
      const buffer = Buffer.from(await videoResponse.arrayBuffer());
      return { videoUrl: statusData.data.video_url, buffer };
    }

    if (statusData.data.status === "failed") {
      throw new Error(`HeyGen video failed: ${statusData.data.error}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}

async function generateDIDVideo(params: {
  avatarId: string;
  audioUrl?: string;
  scriptText: string;
}): Promise<AvatarVideoResult> {
  const sourceUrl = params.avatarId.replace("did_", "");

  const body: Record<string, unknown> = {
    source_url: sourceUrl,
    script: params.audioUrl
      ? { type: "audio", audio_url: params.audioUrl }
      : { type: "text", input: params.scriptText },
  };

  const response = await fetch("https://api.d-id.com/talks", {
    method: "POST",
    headers: {
      Authorization: `Basic ${process.env.DID_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`D-ID API error: ${response.status}`);
  }

  const data = (await response.json()) as { id: string };

  // Poll for completion
  while (true) {
    const statusResponse = await fetch(
      `https://api.d-id.com/talks/${data.id}`,
      {
        headers: { Authorization: `Basic ${process.env.DID_API_KEY!}` },
      }
    );
    const statusData = (await statusResponse.json()) as {
      status: string;
      result_url?: string;
      error?: { description: string };
    };

    if (statusData.status === "done" && statusData.result_url) {
      const videoResponse = await fetch(statusData.result_url);
      const buffer = Buffer.from(await videoResponse.arrayBuffer());
      return { videoUrl: statusData.result_url, buffer };
    }

    if (statusData.status === "error") {
      throw new Error(`D-ID video failed: ${statusData.error?.description}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}
