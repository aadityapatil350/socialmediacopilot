interface ComposeParams {
  audioUrl: string;
  imageUrls: string[];
  avatarVideoUrl?: string;
  script: string;
  captionStyle: string;
  duration: number;
}

interface ComposeResult {
  videoUrl: string;
  buffer: Buffer;
}

export async function composeVideo(params: ComposeParams): Promise<ComposeResult> {
  return composeWithCreatomate(params);
}

async function composeWithCreatomate(params: ComposeParams): Promise<ComposeResult> {
  const elements: Record<string, unknown>[] = [];

  // Video/Image track
  if (params.avatarVideoUrl) {
    elements.push({
      type: "video",
      source: params.avatarVideoUrl,
      fit: "cover",
    });
  } else {
    const segmentDuration = params.duration / params.imageUrls.length;
    params.imageUrls.forEach((url, i) => {
      elements.push({
        type: "image",
        source: url,
        duration: segmentDuration,
        time: i * segmentDuration,
        fit: "cover",
        animations: [{ type: "ken-burns", zoom_direction: "in", easing: "linear" }],
      });
    });
  }

  // Audio track
  elements.push({
    type: "audio",
    source: params.audioUrl,
  });

  // Caption track
  if (params.captionStyle !== "none") {
    const captionSettings = getCaptionSettings(params.captionStyle);
    elements.push({
      type: "text",
      text: params.script,
      ...captionSettings,
      y: "80%",
      width: "90%",
      x_alignment: "50%",
      transcript_source: params.audioUrl,
      transcript_effect: "highlight",
    });
  }

  const response = await fetch("https://api.creatomate.com/v1/renders", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.CREATOMATE_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      {
        output_format: "mp4",
        width: 1080,
        height: 1920,
        duration: params.duration,
        elements,
      },
    ]),
  });

  if (!response.ok) {
    throw new Error(`Creatomate API error: ${response.status}`);
  }

  const renders = (await response.json()) as Array<{ id: string }>;
  const renderId = renders[0].id;

  // Poll for completion
  while (true) {
    const statusResponse = await fetch(
      `https://api.creatomate.com/v1/renders/${renderId}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.CREATOMATE_API_KEY!}`,
        },
      }
    );
    const statusData = (await statusResponse.json()) as {
      status: string;
      url?: string;
      error_message?: string;
    };

    if (statusData.status === "succeeded" && statusData.url) {
      const videoResponse = await fetch(statusData.url);
      const buffer = Buffer.from(await videoResponse.arrayBuffer());
      return { videoUrl: statusData.url, buffer };
    }

    if (statusData.status === "failed") {
      throw new Error(`Creatomate render failed: ${statusData.error_message}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}

function getCaptionSettings(style: string): Record<string, unknown> {
  switch (style) {
    case "bold_white":
      return {
        font_family: "Inter",
        font_weight: "700",
        font_size: "48px",
        fill_color: "#FFFFFF",
        stroke_color: "#000000",
        stroke_width: "2px",
      };
    case "outlined":
      return {
        font_family: "Inter",
        font_weight: "600",
        font_size: "44px",
        fill_color: "transparent",
        stroke_color: "#FFFFFF",
        stroke_width: "3px",
      };
    case "minimal":
      return {
        font_family: "Inter",
        font_weight: "400",
        font_size: "36px",
        fill_color: "#FFFFFF",
        background_color: "rgba(0,0,0,0.5)",
        background_border_radius: "8px",
      };
    default:
      return {};
  }
}
