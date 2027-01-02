// Artificial Analysis highlight charts (Language, Image, Video, Speech)
// Automatically synced via 'npm run sync:leaderboard'

export interface HighlightBar {
  name: string;
  lab: string;
  color: string;
  value: number;
  noApi?: boolean;
  path?: string;
}

export interface HighlightChart {
  title: string;
  subtitle: string;
  bars: HighlightBar[];
  lower?: boolean;
  format?: "usd" | "wer" | "minutes";
}

export type HighlightCategory = "Language Models" | "Image" | "Video" | "Speech";

export const HIGHLIGHT_UPDATED_AT: string = "2027-01-02T11:17:15.911Z";

export const LANGUAGE_HIGHLIGHTS: { highest: HighlightChart[]; default: HighlightChart[] } = {
  "highest": [
    {
      "title": "Intelligence",
      "subtitle": "Artificial Analysis Intelligence Index",
      "bars": [
        {
          "name": "Claude Opus 5.6 (max)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 65.23,
          "path": "/models/claude-opus-5-6"
        },
        {
          "name": "Claude Fable 5.2 (max)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 61.89,
          "path": "/models/claude-fable-5-2"
        },
        {
          "name": "GPT-6.3 Astra (max)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 61.46,
          "path": "/models/gpt-6-3-astra"
        },
        {
          "name": "Grok 5 (max)",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 59.64,
          "noApi": true,
          "path": "/models/grok-5"
        },
        {
          "name": "Gemini 4 Neon (xhigh)",
          "lab": "google",
          "color": "#34A853",
          "value": 59.39,
          "path": "/models/gemini-4-neon"
        },
        {
          "name": "GPT-6.2 Sol (max)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 53.81,
          "path": "/models/gpt-6-2-sol"
        },
        {
          "name": "Muse Wonder Full (max)",
          "lab": "meta",
          "color": "#0089f4",
          "value": 46.49,
          "noApi": true,
          "path": "/models/muse-wonder-full"
        },
        {
          "name": "Kimi K3.1 Pro (max)",
          "lab": "kimi",
          "color": "#047AFE",
          "value": 43.16,
          "path": "/models/kimi-k3-1-pro"
        },
        {
          "name": "DeepSeek V4.1 Flash 1214 (max)",
          "lab": "deepseek",
          "color": "#2243e6",
          "value": 39.57,
          "path": "/models/deepseek-v4-1-flash"
        },
        {
          "name": "Qwen4 Max",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 39.44,
          "path": "/models/qwen4-max"
        },
        {
          "name": "Mistral 5 Flash (max)",
          "lab": "mistral",
          "color": "#f32e02",
          "value": 36.74,
          "path": "/models/mistral-5-0-flash"
        },
        {
          "name": "Amazon Ergo",
          "lab": "amazon",
          "color": "#FF9900",
          "value": 35.07,
          "path": "/models/amazon-ergo"
        }
      ]
    },
    {
      "title": "Time per Task",
      "subtitle": "Inference time per index task (minutes)",
      "lower": true,
      "format": "minutes",
      "bars": [
        {
          "name": "Mistral 5 Flash (max)",
          "lab": "mistral",
          "color": "#f32e02",
          "value": 8.79,
          "path": "/models/mistral-5-0-flash"
        },
        {
          "name": "GPT-6.2 Sol (max)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 9.374,
          "path": "/models/gpt-6-2-sol"
        },
        {
          "name": "Amazon Ergo",
          "lab": "amazon",
          "color": "#FF9900",
          "value": 9.807,
          "path": "/models/amazon-ergo"
        },
        {
          "name": "Grok 5 (max)",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 10.112,
          "noApi": true,
          "path": "/models/grok-5"
        },
        {
          "name": "GPT-6.3 Astra (max)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 18.664,
          "path": "/models/gpt-6-3-astra"
        },
        {
          "name": "DeepSeek V4.1 Flash 1214 (max)",
          "lab": "deepseek",
          "color": "#2243e6",
          "value": 21.071,
          "path": "/models/deepseek-v4-1-flash"
        },
        {
          "name": "Qwen4 Max",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 22.046,
          "path": "/models/qwen4-max"
        },
        {
          "name": "Gemini 4 Neon (xhigh)",
          "lab": "google",
          "color": "#34A853",
          "value": 22.28,
          "path": "/models/gemini-4-neon"
        },
        {
          "name": "Claude Opus 5.6 (max)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 27.874,
          "path": "/models/claude-opus-5-6"
        },
        {
          "name": "Kimi K3.1 Pro (max)",
          "lab": "kimi",
          "color": "#047AFE",
          "value": 34.31,
          "path": "/models/kimi-k3-1-pro"
        },
        {
          "name": "Claude Fable 5.2 (max)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 51.871,
          "path": "/models/claude-fable-5-2"
        }
      ]
    },
    {
      "title": "Cost per Task",
      "subtitle": "Weighted average cost per index task (USD)",
      "lower": true,
      "format": "usd",
      "bars": [
        {
          "name": "Mistral 5 Flash (max)",
          "lab": "mistral",
          "color": "#f32e02",
          "value": 0.966,
          "path": "/models/mistral-5-0-flash"
        },
        {
          "name": "GPT-6.2 Sol (max)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 1.142,
          "path": "/models/gpt-6-2-sol"
        },
        {
          "name": "DeepSeek V4.1 Flash 1214 (max)",
          "lab": "deepseek",
          "color": "#2243e6",
          "value": 1.172,
          "path": "/models/deepseek-v4-1-flash"
        },
        {
          "name": "Amazon Ergo",
          "lab": "amazon",
          "color": "#FF9900",
          "value": 2.154,
          "path": "/models/amazon-ergo"
        },
        {
          "name": "Qwen4 Max",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 2.383,
          "path": "/models/qwen4-max"
        },
        {
          "name": "Kimi K3.1 Pro (max)",
          "lab": "kimi",
          "color": "#047AFE",
          "value": 4.553,
          "path": "/models/kimi-k3-1-pro"
        },
        {
          "name": "Grok 5 (max)",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 6.965,
          "noApi": true,
          "path": "/models/grok-5"
        },
        {
          "name": "GPT-6.3 Astra (max)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 9.327,
          "path": "/models/gpt-6-3-astra"
        },
        {
          "name": "Gemini 4 Neon (xhigh)",
          "lab": "google",
          "color": "#34A853",
          "value": 10.791,
          "path": "/models/gemini-4-neon"
        },
        {
          "name": "Claude Opus 5.6 (max)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 11.536,
          "path": "/models/claude-opus-5-6"
        },
        {
          "name": "Claude Fable 5.2 (max)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 32.671,
          "path": "/models/claude-fable-5-2"
        }
      ]
    }
  ],
  "default": [
    {
      "title": "Intelligence",
      "subtitle": "Artificial Analysis Intelligence Index",
      "bars": [
        {
          "name": "Claude Opus 5.6 (medium)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 58.91,
          "path": "/models/claude-opus-5-6"
        },
        {
          "name": "Claude Fable 5.2 (high)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 58.05,
          "path": "/models/claude-fable-5-2"
        },
        {
          "name": "Gemini 4 Neon (high)",
          "lab": "google",
          "color": "#34A853",
          "value": 56.83,
          "path": "/models/gemini-4-neon"
        },
        {
          "name": "Grok 5 (medium)",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 56.77,
          "noApi": true,
          "path": "/models/grok-5"
        },
        {
          "name": "GPT-6.3 Astra (medium)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 53.68,
          "path": "/models/gpt-6-3-astra"
        },
        {
          "name": "GPT-6.2 Sol (medium)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 47.89,
          "path": "/models/gpt-6-2-sol"
        },
        {
          "name": "Muse Wonder Full (max)",
          "lab": "meta",
          "color": "#0089f4",
          "value": 46.49,
          "noApi": true,
          "path": "/models/muse-wonder-full"
        },
        {
          "name": "Kimi K3.1 Pro (max)",
          "lab": "kimi",
          "color": "#047AFE",
          "value": 43.16,
          "path": "/models/kimi-k3-1-pro"
        },
        {
          "name": "Qwen4 Max",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 39.44,
          "path": "/models/qwen4-max"
        },
        {
          "name": "DeepSeek V4.1 Flash 1214 (high)",
          "lab": "deepseek",
          "color": "#2243e6",
          "value": 37.43,
          "path": "/models/deepseek-v4-1-flash"
        },
        {
          "name": "Mistral 5 Flash (max)",
          "lab": "mistral",
          "color": "#f32e02",
          "value": 36.74,
          "path": "/models/mistral-5-0-flash"
        },
        {
          "name": "Amazon Ergo",
          "lab": "amazon",
          "color": "#FF9900",
          "value": 35.07,
          "path": "/models/amazon-ergo"
        }
      ]
    },
    {
      "title": "Time per Task",
      "subtitle": "Inference time per index task (minutes)",
      "lower": true,
      "format": "minutes",
      "bars": [
        {
          "name": "GPT-6.3 Astra (medium)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 3.252,
          "path": "/models/gpt-6-3-astra"
        },
        {
          "name": "Grok 5 (medium)",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 3.543,
          "noApi": true,
          "path": "/models/grok-5"
        },
        {
          "name": "GPT-6.2 Sol (medium)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 3.866,
          "path": "/models/gpt-6-2-sol"
        },
        {
          "name": "Claude Opus 5.6 (medium)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 4.973,
          "path": "/models/claude-opus-5-6"
        },
        {
          "name": "Mistral 5 Flash (max)",
          "lab": "mistral",
          "color": "#f32e02",
          "value": 8.79,
          "path": "/models/mistral-5-0-flash"
        },
        {
          "name": "Amazon Ergo",
          "lab": "amazon",
          "color": "#FF9900",
          "value": 9.807,
          "path": "/models/amazon-ergo"
        },
        {
          "name": "Gemini 4 Neon (high)",
          "lab": "google",
          "color": "#34A853",
          "value": 14.463,
          "path": "/models/gemini-4-neon"
        },
        {
          "name": "Claude Fable 5.2 (high)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 19.17,
          "path": "/models/claude-fable-5-2"
        },
        {
          "name": "DeepSeek V4.1 Flash 1214 (high)",
          "lab": "deepseek",
          "color": "#2243e6",
          "value": 21.759,
          "path": "/models/deepseek-v4-1-flash"
        },
        {
          "name": "Qwen4 Max",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 22.046,
          "path": "/models/qwen4-max"
        },
        {
          "name": "Kimi K3.1 Pro (max)",
          "lab": "kimi",
          "color": "#047AFE",
          "value": 34.31,
          "path": "/models/kimi-k3-1-pro"
        }
      ]
    },
    {
      "title": "Cost per Task",
      "subtitle": "Weighted average cost per index task (USD)",
      "lower": true,
      "format": "usd",
      "bars": [
        {
          "name": "GPT-6.2 Sol (medium)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 0.474,
          "path": "/models/gpt-6-2-sol"
        },
        {
          "name": "Mistral 5 Flash (max)",
          "lab": "mistral",
          "color": "#f32e02",
          "value": 0.966,
          "path": "/models/mistral-5-0-flash"
        },
        {
          "name": "DeepSeek V4.1 Flash 1214 (high)",
          "lab": "deepseek",
          "color": "#2243e6",
          "value": 1.138,
          "path": "/models/deepseek-v4-1-flash"
        },
        {
          "name": "GPT-6.3 Astra (medium)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 1.205,
          "path": "/models/gpt-6-3-astra"
        },
        {
          "name": "Claude Opus 5.6 (medium)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 1.622,
          "path": "/models/claude-opus-5-6"
        },
        {
          "name": "Grok 5 (medium)",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 1.759,
          "noApi": true,
          "path": "/models/grok-5"
        },
        {
          "name": "Amazon Ergo",
          "lab": "amazon",
          "color": "#FF9900",
          "value": 2.154,
          "path": "/models/amazon-ergo"
        },
        {
          "name": "Qwen4 Max",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 2.383,
          "path": "/models/qwen4-max"
        },
        {
          "name": "Gemini 4 Neon (high)",
          "lab": "google",
          "color": "#34A853",
          "value": 4.361,
          "path": "/models/gemini-4-neon"
        },
        {
          "name": "Kimi K3.1 Pro (max)",
          "lab": "kimi",
          "color": "#047AFE",
          "value": 4.553,
          "path": "/models/kimi-k3-1-pro"
        },
        {
          "name": "Claude Fable 5.2 (high)",
          "lab": "anthropic",
          "color": "#cc785c",
          "value": 11.003,
          "path": "/models/claude-fable-5-2"
        }
      ]
    }
  ]
};

export const MEDIA_HIGHLIGHTS: Record<Exclude<HighlightCategory, "Language Models">, HighlightChart[]> = {
  "Image": [
    {
      "title": "Text to Image",
      "subtitle": "Image Arena Elo",
      "bars": [
        {
          "name": "GPT Image 2.6 Sunburst (max)",
          "lab": "OpenAI",
          "color": "#1f1f1f",
          "value": 1265.42
        },
        {
          "name": "Nano Banana 3",
          "lab": "Google",
          "color": "#34A853",
          "value": 1213.55
        },
        {
          "name": "MAI-Image-2.7",
          "lab": "Microsoft AI",
          "color": "#5F4E41",
          "value": 1205.95
        },
        {
          "name": "Qwen-Image-3.5",
          "lab": "Alibaba",
          "color": "#ff7018",
          "value": 1189.54
        },
        {
          "name": "Muse Image 2",
          "lab": "Meta",
          "color": "#0089f4",
          "value": 1185.73
        },
        {
          "name": "FLUX 3.1 Image (Fast)",
          "lab": "Black Forest Labs",
          "color": "#272727",
          "value": 1185.44
        },
        {
          "name": "Kling Image 4.0",
          "lab": "KlingAI",
          "color": "#ff3417",
          "value": 1178.36
        },
        {
          "name": "Grok Imagine Image 2.0",
          "lab": "SpaceX",
          "color": "#736cd3",
          "value": 1166,
          "path": "/image/model-families/grok-imagine"
        },
        {
          "name": "Canva Craft",
          "lab": "Canva",
          "color": "#00C4CC",
          "value": 1157.1
        },
        {
          "name": "Seedream 5.5",
          "lab": "ByteDance Seed",
          "color": "#3c8bff",
          "value": 1134.1
        }
      ]
    },
    {
      "title": "Text to Image Cost",
      "subtitle": "API price per 1,000 images (USD)",
      "lower": true,
      "format": "usd",
      "bars": [
        {
          "name": "Muse Image 2",
          "lab": "Meta",
          "color": "#0089f4",
          "value": 10
        },
        {
          "name": "Ming-Image-0.2-Design",
          "lab": "InclusionAI",
          "color": "#4fb5ff",
          "value": 14.97
        },
        {
          "name": "FLUX 3.1 Image (Fast)",
          "lab": "Black Forest Labs",
          "color": "#272727",
          "value": 15
        },
        {
          "name": "Seedream 5.5",
          "lab": "ByteDance Seed",
          "color": "#3c8bff",
          "value": 20
        },
        {
          "name": "Canva Craft",
          "lab": "Canva",
          "color": "#00C4CC",
          "value": 30
        },
        {
          "name": "MAI-Image-2.7",
          "lab": "Microsoft AI",
          "color": "#5F4E41",
          "value": 34.82
        },
        {
          "name": "Grok Imagine Image 2.0",
          "lab": "SpaceX",
          "color": "#736cd3",
          "value": 60,
          "path": "/image/model-families/grok-imagine"
        },
        {
          "name": "Kling Image 4.0",
          "lab": "KlingAI",
          "color": "#ff3417",
          "value": 63
        },
        {
          "name": "Nano Banana 3",
          "lab": "Google",
          "color": "#34A853",
          "value": 70.37
        },
        {
          "name": "GPT Image 2.6 Sunburst (max)",
          "lab": "OpenAI",
          "color": "#1f1f1f",
          "value": 210.72
        }
      ]
    },
    {
      "title": "Image Editing",
      "subtitle": "Image Arena Elo",
      "bars": [
        {
          "name": "MAI-Image-2.7",
          "lab": "Microsoft AI",
          "color": "#5F4E41",
          "value": 1219.21
        },
        {
          "name": "GPT Image 2.6 Sunburst (max)",
          "lab": "OpenAI",
          "color": "#1f1f1f",
          "value": 1214.5
        },
        {
          "name": "Qwen-Image-3.5",
          "lab": "Alibaba",
          "color": "#ff7018",
          "value": 1195.9
        },
        {
          "name": "Nano Banana 3",
          "lab": "Google",
          "color": "#34A853",
          "value": 1190.09
        },
        {
          "name": "Kling Image 4.0",
          "lab": "KlingAI",
          "color": "#ff3417",
          "value": 1180.26
        },
        {
          "name": "FLUX 3.1 Image (Quality)",
          "lab": "Black Forest Labs",
          "color": "#272727",
          "value": 1166.53
        },
        {
          "name": "Muse Image 2",
          "lab": "Meta",
          "color": "#0089f4",
          "value": 1160.67
        },
        {
          "name": "Krea 3 (Ultra)",
          "lab": "Krea",
          "color": "#000000",
          "value": 1157.9
        },
        {
          "name": "Seedream 5.5",
          "lab": "ByteDance Seed",
          "color": "#3c8bff",
          "value": 1153.37
        },
        {
          "name": "H3-Image Highspeed",
          "lab": "MiniMax",
          "color": "#EB3568",
          "value": 1131.41
        }
      ]
    }
  ],
  "Video": [
    {
      "title": "Text to Video",
      "subtitle": "Video Arena Elo",
      "bars": [
        {
          "name": "Kling 4.5 Preview",
          "lab": "KlingAI",
          "color": "#ff3417",
          "value": 1270.34
        },
        {
          "name": "Muse Video 2 (720p)",
          "lab": "Meta",
          "color": "#0089f4",
          "value": 1261.58
        },
        {
          "name": "Dreamina Seedance 2.6",
          "lab": "ByteDance Seed",
          "color": "#3c8bff",
          "value": 1236.22
        },
        {
          "name": "PixVerse V7",
          "lab": "PixVerse",
          "color": "#000000",
          "value": 1207.4
        },
        {
          "name": "HappyWan",
          "lab": "Alibaba",
          "color": "#ff7018",
          "value": 1195.37
        },
        {
          "name": "Agnes Video 3.0 Preview",
          "lab": "Sapiens AI",
          "color": "#1521a9",
          "value": 1174.89
        },
        {
          "name": "Utopai X",
          "lab": "Utopai Studios",
          "color": "#111111",
          "value": 1172.85
        },
        {
          "name": "MiniMax H3 (768p)",
          "lab": "MiniMax",
          "color": "#EB3568",
          "value": 1160.94,
          "path": "/video/model-families/minimax-hailuo"
        },
        {
          "name": "Hyperflow H3",
          "lab": "Video Rebirth",
          "color": "#000000",
          "value": 1155.28
        },
        {
          "name": "FLUX 3 Max",
          "lab": "Fal",
          "color": "#FF6B35",
          "value": 1150.51
        }
      ]
    },
    {
      "title": "Image to Video",
      "subtitle": "Video Arena Elo",
      "bars": [
        {
          "name": "Kling 4.5 Preview",
          "lab": "KlingAI",
          "color": "#ff3417",
          "value": 1245.9
        },
        {
          "name": "Dreamina Seedance 2.6",
          "lab": "ByteDance Seed",
          "color": "#3c8bff",
          "value": 1216.72
        },
        {
          "name": "PixVerse V7",
          "lab": "PixVerse",
          "color": "#000000",
          "value": 1186.38
        },
        {
          "name": "Muse Video 2 (720p)",
          "lab": "Meta",
          "color": "#0089f4",
          "value": 1184.71
        },
        {
          "name": "HappyWan",
          "lab": "Alibaba",
          "color": "#ff7018",
          "value": 1183.75
        },
        {
          "name": "MAGI-2",
          "lab": "Sand.ai",
          "color": "#FFBC3E",
          "value": 1155.93
        },
        {
          "name": "Bach 1.0 Pro",
          "lab": "Video Rebirth",
          "color": "#000000",
          "value": 1149.82
        },
        {
          "name": "Utopai X",
          "lab": "Utopai Studios",
          "color": "#111111",
          "value": 1148.91
        },
        {
          "name": "Boreal-H3",
          "lab": "Creatify",
          "color": "#5C50F4",
          "value": 1137.78
        },
        {
          "name": "MiniMax H3 (768p)",
          "lab": "MiniMax",
          "color": "#EB3568",
          "value": 1131.2,
          "path": "/video/model-families/minimax-hailuo"
        }
      ]
    },
    {
      "title": "Video Editing",
      "subtitle": "Video Arena Elo",
      "bars": [
        {
          "name": "Muse Video 2 (720p)",
          "lab": "Meta",
          "color": "#0089f4",
          "value": 1255.78
        },
        {
          "name": "HappyWan",
          "lab": "Alibaba",
          "color": "#ff7018",
          "value": 1244.12
        },
        {
          "name": "Dreamina Seedance 2.6",
          "lab": "ByteDance Seed",
          "color": "#3c8bff",
          "value": 1218.08
        },
        {
          "name": "Bach 1.0 Pro",
          "lab": "Video Rebirth",
          "color": "#000000",
          "value": 1209.34
        },
        {
          "name": "Gemini Omni Flash 1.2",
          "lab": "Google",
          "color": "#34A853",
          "value": 1177.6
        },
        {
          "name": "FLUX 3.1 (Quality)",
          "lab": "Black Forest Labs",
          "color": "#272727",
          "value": 1167.18
        },
        {
          "name": "MiniMax H3 (768p)",
          "lab": "MiniMax",
          "color": "#EB3568",
          "value": 1154.94,
          "path": "/video/model-families/minimax-hailuo"
        },
        {
          "name": "HappyHorse-1.0",
          "lab": "Alibaba-ATH",
          "color": "#ff7018",
          "value": 1098.09
        },
        {
          "name": "Pika H3 Flex",
          "lab": "Pika Art",
          "color": "#feedd1",
          "value": 1075.53
        },
        {
          "name": "Aleph 2.0",
          "lab": "Runway",
          "color": "#000000",
          "value": 1015.19
        }
      ]
    }
  ],
  "Speech": [
    {
      "title": "Speech to Text",
      "subtitle": "AA-WER · Word error rate",
      "format": "wer",
      "lower": true,
      "bars": [
        {
          "name": "Qwen-Audio-4-ASR",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 1.58
        },
        {
          "name": "Seed ASR 2.5",
          "lab": "bytedance",
          "color": "#3c8bff",
          "value": 1.59
        },
        {
          "name": "StepAudio 3 ASR",
          "lab": "stepfun",
          "color": "#00F5E7",
          "value": 1.6
        },
        {
          "name": "Scribe v3",
          "lab": "elevenlabs",
          "color": "#30C695",
          "value": 1.87
        },
        {
          "name": "MAI-Transcribe-2.5",
          "lab": "Microsoft",
          "color": "#5F4E41",
          "value": 1.88
        },
        {
          "name": "Mistral Voxtral Small Transcribe 3.1",
          "lab": "mistral",
          "color": "#f32e02",
          "value": 1.96
        },
        {
          "name": "Zoom Scribe V2.1 Pro",
          "lab": "zoom",
          "color": "#0B5CFF",
          "value": 1.98
        },
        {
          "name": "Gemini Transcribe 1",
          "lab": "google",
          "color": "#34A853",
          "value": 2.14
        },
        {
          "name": "SOV-Transcribe-1",
          "lab": "salesforce",
          "color": "#0E9DDA",
          "value": 2.17
        },
        {
          "name": "Grok Voice Transcribe 2.0",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 2.23
        }
      ]
    },
    {
      "title": "Text to Speech",
      "subtitle": "Controlled Voice Arena preference Elo",
      "bars": [
        {
          "name": "Qwen-Audio-4-TTS",
          "lab": "Alibaba",
          "color": "#ff7018",
          "value": 1274.26,
          "path": "/text-to-speech/model-families/cosyvoice-tts"
        },
        {
          "name": "MOSS-TTS-2.0-Pro-Preview",
          "lab": "MOSS AI",
          "color": "#000000",
          "value": 1245.18,
          "path": "/text-to-speech/model-families/moss-tts"
        },
        {
          "name": "Seed TTS 3.0",
          "lab": "ByteDance Seed",
          "color": "#3c8bff",
          "value": 1234.55,
          "path": "/text-to-speech/model-families/seed-tts"
        },
        {
          "name": "HeyGen Voice",
          "lab": "HeyGen",
          "color": "#00C3FF",
          "value": 1190.45,
          "path": "/text-to-speech/model-families/heygen-speech"
        },
        {
          "name": "Simba 3.5",
          "lab": "SpeechifyAI",
          "color": "#3137fc",
          "value": 1183.56,
          "path": "/text-to-speech/model-families/speechify"
        },
        {
          "name": "Fish Audio S3 Pro",
          "lab": "Fish Audio",
          "color": "#39C5BB",
          "value": 1171.86,
          "path": "/text-to-speech/model-families/fishaudio"
        },
        {
          "name": "Mistral Voxtral 3.1 TTS",
          "lab": "Mistral",
          "color": "#f32e02",
          "value": 1164.4,
          "path": "/text-to-speech/model-families/mistral"
        },
        {
          "name": "Eleven v4 Turbo",
          "lab": "ElevenLabs",
          "color": "#30C695",
          "value": 1159.54,
          "path": "/text-to-speech/model-families/elevenlabs"
        },
        {
          "name": "Sonic 3.6",
          "lab": "Cartesia",
          "color": "#000000",
          "value": 1158.67,
          "path": "/text-to-speech/model-families/cartesia"
        },
        {
          "name": "Realtime TTS-2",
          "lab": "Inworld",
          "color": "#02553f",
          "value": 1146.69,
          "path": "/text-to-speech/model-families/inworld"
        }
      ]
    },
    {
      "title": "Speech to Speech",
      "subtitle": "Reasoning, agent performance, preference and task success",
      "bars": [
        {
          "name": "Gemini Live Duplex 1 (Medium)",
          "lab": "google",
          "color": "#33A652",
          "value": 90.86
        },
        {
          "name": "Phonic 1.1 (High)",
          "lab": "phonic",
          "color": "#C2410C",
          "value": 90.18
        },
        {
          "name": "Gemini Live 1 (High)",
          "lab": "google",
          "color": "#33A652",
          "value": 89.61
        },
        {
          "name": "Qwen Audio 4 Live (alpha)",
          "lab": "alibaba",
          "color": "#ff7018",
          "value": 88.85
        },
        {
          "name": "GPT-Live-1.2 (Astra, high)",
          "lab": "openai",
          "color": "#1f1f1f",
          "value": 88.3
        },
        {
          "name": "Muse Realtime Voice",
          "lab": "meta",
          "color": "#0089f4",
          "value": 86.62
        },
        {
          "name": "Grok Voice 3.0",
          "lab": "xAI",
          "color": "#736cd3",
          "value": 85.5
        },
        {
          "name": "Realtime1-Mini",
          "lab": "Fish Audio",
          "color": "#39C5BB",
          "value": 84.94
        },
        {
          "name": "Eleven Realtime v1 Max",
          "lab": "elevenlabs",
          "color": "#30C695",
          "value": 80.23
        }
      ]
    }
  ]
};
