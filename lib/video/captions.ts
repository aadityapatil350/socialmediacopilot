interface CaptionSegment {
  text: string;
  startMs: number;
  endMs: number;
}

export function generateCaptionSegments(
  script: string,
  totalDurationMs: number
): CaptionSegment[] {
  const sentences = script.match(/[^.!?]+[.!?]+/g) ?? [script];
  const totalWords = script.split(/\s+/).length;
  const segments: CaptionSegment[] = [];
  let currentMs = 0;

  for (const sentence of sentences) {
    const words = sentence.trim().split(/\s+/).length;
    const duration = Math.round((words / totalWords) * totalDurationMs);

    segments.push({
      text: sentence.trim(),
      startMs: currentMs,
      endMs: currentMs + duration,
    });

    currentMs += duration;
  }

  return segments;
}

export function captionsToSRT(segments: CaptionSegment[]): string {
  return segments
    .map((seg, i) => {
      const start = formatSRTTime(seg.startMs);
      const end = formatSRTTime(seg.endMs);
      return `${i + 1}\n${start} --> ${end}\n${seg.text}\n`;
    })
    .join("\n");
}

function formatSRTTime(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
}

function pad(n: number, len = 2): string {
  return n.toString().padStart(len, "0");
}
