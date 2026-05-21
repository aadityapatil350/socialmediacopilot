import type { Plan } from "@/app/generated/prisma";

interface VideoServices {
  voice: "murf_free" | "elevenlabs_starter" | "elevenlabs_creator" | "elevenlabs_agency";
  images: "replicate_sdxl" | "replicate_sdxl_ipadapter";
  compose: "remotion" | "creatomate" | "creatomate_pro";
  avatar: null | "did_basic" | "heygen_basic" | "heygen_agency";
  voiceCloning: boolean;
  customAvatar: boolean;
}

export function getVideoServices(plan: Plan): VideoServices {
  switch (plan) {
    case "FREE":
      return {
        voice: "murf_free",
        images: "replicate_sdxl",
        compose: "remotion",
        avatar: null,
        voiceCloning: false,
        customAvatar: false,
      };
    case "STARTER":
      return {
        voice: "elevenlabs_starter",
        images: "replicate_sdxl",
        compose: "creatomate",
        avatar: "did_basic",
        voiceCloning: false,
        customAvatar: false,
      };
    case "PRO":
      return {
        voice: "elevenlabs_creator",
        images: "replicate_sdxl_ipadapter",
        compose: "creatomate_pro",
        avatar: "heygen_basic",
        voiceCloning: false,
        customAvatar: false,
      };
    case "AGENCY":
      return {
        voice: "elevenlabs_agency",
        images: "replicate_sdxl_ipadapter",
        compose: "creatomate_pro",
        avatar: "heygen_agency",
        voiceCloning: true,
        customAvatar: true,
      };
  }
}
