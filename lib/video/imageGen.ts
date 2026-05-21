interface GeneratedImage {
  url: string;
  buffer: Buffer;
}

export async function generateImage(params: {
  prompt: string;
  referenceImageUrl?: string;
}): Promise<GeneratedImage> {
  const input: Record<string, unknown> = {
    prompt: `cinematic ${params.prompt}, professional, 16:9, high quality`,
    negative_prompt: "blurry, low quality, text, watermark",
    width: 1280,
    height: 720,
    num_outputs: 1,
  };

  if (params.referenceImageUrl) {
    input.image = params.referenceImageUrl;
    input.ip_adapter_scale = 0.6;
  }

  const response = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.REPLICATE_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version:
        "39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
      input,
    }),
  });

  if (!response.ok) {
    throw new Error(`Replicate API error: ${response.status}`);
  }

  const prediction = (await response.json()) as { id: string; urls: { get: string } };

  // Poll for completion
  let result = prediction;
  while (true) {
    const pollResponse = await fetch(result.urls.get, {
      headers: {
        Authorization: `Bearer ${process.env.REPLICATE_API_KEY!}`,
      },
    });
    const pollData = (await pollResponse.json()) as {
      status: string;
      output?: string[];
      error?: string;
      urls: { get: string };
    };

    if (pollData.status === "succeeded" && pollData.output) {
      const imageUrl = pollData.output[0];
      const imageResponse = await fetch(imageUrl);
      const buffer = Buffer.from(await imageResponse.arrayBuffer());
      return { url: imageUrl, buffer };
    }

    if (pollData.status === "failed") {
      throw new Error(`Image generation failed: ${pollData.error}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
    result = { ...result, urls: pollData.urls };
  }
}
