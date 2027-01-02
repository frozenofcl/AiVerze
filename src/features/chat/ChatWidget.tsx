import { chatRequest } from "./chatRequest";
import { VoxLogo, VoxLauncherLabel } from "./VoxLogo";
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  Plus,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Brain,
  Scale,
  Code,
  ChevronDown,
  ChevronUp,
  PanelLeftClose,
  PanelLeft,
  ArrowUp,
  Square,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  ArrowLeft,
  Share2,
  Search,
  Maximize2,
  Minimize2,
  Send,
  Zap,
  Cloud,
  Database,
} from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuth } from '../account/AuthContext';
import type { Entry } from '../../types';
import { EntryLogo } from '../../shared/ui/EcosystemLogo';
import {
  type ChatMode,
  type Message,
  type ChatSession,
  loadUserChats,
  saveUserChat,
  deleteUserChat,
  clearAllUserChats,
  getLocalSessions,
  saveLocalSessions,
  clearLocalSessions,
} from './chats';
import {
  IDLE_SPEECH_STATE,
  RealtimeSpeechPlayer,
  isSpeechSynthesisSupported,
  loadSpeechPreferences,
  rankVoices,
  saveSpeechPreferences,
  type SpeechPlaybackState,
  type SpeechPreferences,
} from '../../shared/lib/tts';
import { LiveReadingBar, SpeechSettingsPopover } from '../../shared/ui/SpeechControls';

export type { ChatMode, Message, ChatSession };

interface ChatModeConfig {
  id: ChatMode;
  name: string;
  badge: string;
  tagline: string;
  icon: React.FC<{ size?: number; className?: string }>;
  model: string;
}

const CHAT_MODES: ChatModeConfig[] = [
  {
    id: 'flagship',
    name: 'Qwen 3.8 (27B)',
    badge: 'Groq Flagship',
    tagline: 'High-speed technical reasoning & architecture intelligence on Groq LPU',
    icon: Zap,
    model: 'qwen/qwen3.8-27b',
  },
  {
    id: 'reasoning',
    name: 'GPT-OSS (120B)',
    badge: 'Groq Frontier',
    tagline: 'Frontier 120B open reasoning architecture running on Groq LPU',
    icon: Brain,
    model: 'openai/gpt-oss-120b',
  },
  {
    id: 'compare',
    name: 'GPT-OSS (20B)',
    badge: 'Groq Fast',
    tagline: 'Ultra-low latency sub-50ms inference for rapid comparisons',
    icon: Scale,
    model: 'openai/gpt-oss-20b',
  },
  {
    id: 'code',
    name: 'Allam 2 (7B)',
    badge: 'Groq Open',
    tagline: 'Lightweight multilingual & technical foundation model',
    icon: Code,
    model: 'allam-2-7b',
  },
];

const getChildrenText = (node: React.ReactNode): string => {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getChildrenText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getChildrenText(node.props.children);
  }
  return '';
};

const parseContentAndReasoning = (content?: string, reasoning?: string) => {
  let finalContent = content || '';
  let finalReasoning = reasoning || '';

  // 1. Fully closed think tags: <think>...</think>
  const closedMatches = finalContent.matchAll(/<think>([\s\S]*?)<\/think>/gi);
  for (const match of closedMatches) {
    const extracted = match[1].trim();
    if (extracted) {
      finalReasoning = finalReasoning ? `${finalReasoning}\n${extracted}` : extracted;
    }
  }
  finalContent = finalContent.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  // 2. In-progress think tag (streaming): <think>...
  const openMatch = finalContent.match(/<think>([\s\S]*)$/i);
  if (openMatch) {
    const inProgress = openMatch[1].trim();
    if (inProgress) {
      finalReasoning = finalReasoning ? `${finalReasoning}\n${inProgress}` : inProgress;
    }
    finalContent = finalContent.slice(0, openMatch.index).trim();
  }

  // 3. Clean any stray unclosed or leftover think tags
  finalContent = finalContent.replace(/<\/?think>/gi, '').trim();

  return {
    content: finalContent,
    reasoning: finalReasoning || undefined,
  };
};

const PREBUILT_PROMPTS = [
  {
    icon: Scale,
    title: "Compare two models",
    subtitle: "Quality, cost, and speed",
    prompt: "Compare two models for a customer support chatbot. Ask about my requirements first.",
    mode: "compare" as ChatMode,
  },
  {
    icon: Code,
    title: "Find a coding assistant",
    subtitle: "Local models that fit my hardware",
    prompt: "Help me choose a local coding model. Ask about my hardware and coding tasks first.",
    mode: "code" as ChatMode,
  },
  {
    icon: Brain,
    title: "Explain reasoning models",
    subtitle: "When extra thinking time helps",
    prompt: "Explain reasoning models with a short example and show when extra thinking time helps.",
    mode: "reasoning" as ChatMode,
  },
  {
    icon: Zap,
    title: "Understand inference",
    subtitle: "How GPUs and LPUs differ",
    prompt: "Compare GPU and LPU inference in terms of throughput, latency, and flexibility.",
    mode: "flagship" as ChatMode,
  },
];

interface SpeechRecognizer {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: () => void;
  onend: () => void;
  onerror: () => void;
  onresult: (event: { resultIndex: number; results: SpeechRecognitionResultList }) => void;
  start(): void;
  stop(): void;
}

interface ChatWidgetProps {
  entryNames?: string[];
  onEntrySelect?: (name: string) => void;
  entries?: Entry[];
  initialOpen?: boolean;
  isChatRoute?: boolean;
  onNavigateToChat?: () => void;
  onExitChatRoute?: () => void;
}

export const ChatWidget: React.FC<ChatWidgetProps> = ({
  onEntrySelect,
  entries = [],
  initialOpen = false,
  isChatRoute = false,
  onNavigateToChat,
  onExitChatRoute,
}) => {
  const { user } = useAuth();
  const userName = (user?.user_metadata?.firstName as string) || user?.email?.split('@')[0] || null;
  const currentUserKey = user ? (user.id.startsWith('supabase_') ? user.id : `supabase_${user.id}`) : null;

  // Mini floating popup open state (when not in full /chat route)
  const [isMiniOpen, setIsMiniOpen] = useState(initialOpen);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('aiverse-chat-state', { detail: { open: isMiniOpen } }));
  }, [isMiniOpen]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentMode, setCurrentMode] = useState<ChatMode>('flagship');
  const [showModeDropdown, setShowModeDropdown] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [speechPrefs, setSpeechPrefs] = useState<SpeechPreferences>(() => loadSpeechPreferences());
  const [speechState, setSpeechState] = useState<SpeechPlaybackState>(IDLE_SPEECH_STATE);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [showSpeechSettings, setShowSpeechSettings] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedCodeText, setCopiedCodeText] = useState<string | null>(null);
  const [expandedReasoning, setExpandedReasoning] = useState<Record<number, boolean>>({});
  const [feedbackState, setFeedbackState] = useState<Record<number, 'up' | 'down'>>({});
  const [searchHistoryQuery, setSearchHistoryQuery] = useState('');
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);
  const [isLoadingAccountChats, setIsLoadingAccountChats] = useState(false);

  // Multi-session chat history
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = getLocalSessions();
      if (saved && saved.length > 0) {
        return saved;
      }
    } catch { /* Start a fresh session if the cache is unreadable. */ }

    const defaultSessionId = 'session_' + Date.now();
    return [
      {
        id: defaultSessionId,
        title: 'New conversation',
        createdAt: Date.now(),
        mode: 'flagship',
        messages: [
          {
            role: 'assistant',
            content: userName
              ? `Hello **${userName}**! I'm **Vox**, your guide to the AI catalog. What would you like to explore?`
              : `Hello! I'm **Vox**, your guide to the AI catalog. What would you like to explore?`,
          },
        ],
      },
    ];
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    if (isChatRoute || initialOpen) {
      const empty = sessions.find((s) => !s.messages.some((m) => m.role === 'user'));
      if (empty) return empty.id;
    }
    return sessions[0]?.id || 'session_' + Date.now();
  });

  const activeSession = useMemo(() => {
    return sessions.find((s) => s.id === currentSessionId) || sessions[0];
  }, [sessions, currentSessionId]);

  const messages = useMemo(() => activeSession?.messages ?? [], [activeSession]);

  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const miniTextareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognizer | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const speechPlayerRef = useRef<RealtimeSpeechPlayer | null>(null);
  const rankedVoices = useMemo(() => rankVoices(voices), [voices]);
  const currentlySpeakingIdx = speechState.status !== 'idle' ? speechState.messageIdx : null;

  const stopSpeaking = useCallback(() => {
    speechPlayerRef.current?.stop();
  }, []);

  const handleUpdateSpeechPrefs = useCallback((patch: Partial<SpeechPreferences>) => {
    setSpeechPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveSpeechPreferences(next);
      speechPlayerRef.current?.updatePreferences(
        next,
        patch.voiceURI !== undefined || patch.rate !== undefined
      );
      return next;
    });
  }, []);

  // Initialize real-time streaming speech player & load available browser voices
  useEffect(() => {
    if (!isSpeechSynthesisSupported()) {
      setTtsSupported(false);
      return;
    }
    setTtsSupported(true);

    const player = new RealtimeSpeechPlayer(loadSpeechPreferences());
    speechPlayerRef.current = player;
    const unsubscribe = player.subscribe(setSpeechState);

    const syncVoices = () => {
      const loaded = window.speechSynthesis.getVoices() || [];
      setVoices(loaded);
      player.setVoices(loaded);
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);

    return () => {
      unsubscribe();
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
      player.stop();
      speechPlayerRef.current = null;
    };
  }, []);

  // Transition tracking refs so opening chat starts fresh, while expanding/minimizing preserves state
  const isExpandingFromMiniRef = useRef(false);
  const isMinimizingFromStudioRef = useRef(false);
  const prevIsMiniOpenRef = useRef(isMiniOpen);
  const prevIsChatRouteRef = useRef(isChatRoute);

  // Create a new chat session
  const createNewSession = useCallback(() => {
    if (isStreaming && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const newId = 'session_' + Date.now();
    const newSession: ChatSession = {
      id: newId,
      title: 'New conversation',
      createdAt: Date.now(),
      mode: currentMode,
      messages: [
        {
          role: 'assistant',
          content: userName
            ? `Hello **${userName}**! I'm **Vox**, your guide to the AI catalog. What would you like to explore?`
            : `Hello! I'm **Vox**, your guide to the AI catalog. What would you like to explore?`,
        },
      ],
    };
    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newId);
    setInput('');
    stopSpeaking();
    if (currentUserKey) {
      saveUserChat(currentUserKey, newSession);
    }
    return newId;
  }, [currentMode, currentUserKey, isStreaming, stopSpeaking, userName]);

  // Ensure fresh new session whenever opening chat
  const ensureNewSessionOnOpen = useCallback(() => {
    if (isStreaming && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setInput('');
    stopSpeaking();

    setSessions((prev) => {
      // 1. If active session is already fresh and empty (no user messages), keep it
      const current = prev.find((s) => s.id === currentSessionId);
      if (current && !current.messages.some((m) => m.role === 'user')) {
        return prev;
      }

      // 2. If another session in history is empty, switch to it
      const existingEmpty = prev.find((s) => !s.messages.some((m) => m.role === 'user'));
      if (existingEmpty) {
        setCurrentSessionId(existingEmpty.id);
        return prev;
      }

      // 3. Otherwise, initialize a fresh session with Vox's welcome greeting
      const newId = 'session_' + Date.now();
      const newSession: ChatSession = {
        id: newId,
        title: 'New conversation',
        createdAt: Date.now(),
        mode: currentMode,
        messages: [
          {
            role: 'assistant',
            content: userName
              ? `Hello **${userName}**! I'm **Vox**, your guide to the AI catalog. What would you like to explore?`
              : `Hello! I'm **Vox**, your guide to the AI catalog. What would you like to explore?`,
          },
        ],
      };
      setCurrentSessionId(newId);
      if (currentUserKey) {
        saveUserChat(currentUserKey, newSession);
      }
      return [newSession, ...prev];
    });
  }, [currentMode, currentSessionId, currentUserKey, isStreaming, stopSpeaking, userName]);

  // Stop speech when switching sessions or closing both chat views
  useEffect(() => {
    stopSpeaking();
  }, [currentSessionId, stopSpeaking]);

  useEffect(() => {
    if (!isChatRoute && !isMiniOpen) {
      stopSpeaking();
      setShowSpeechSettings(false);
    }
  }, [isChatRoute, isMiniOpen, stopSpeaking]);

  // Keep live speech player fed as tokens stream into the active message
  useEffect(() => {
    const idx = speechState.messageIdx;
    if (idx === null || speechState.status === 'idle') return;
    const target = activeSession?.messages[idx];
    if (!target || target.role === 'error') {
      speechPlayerRef.current?.stop();
      return;
    }
    const { content } = parseContentAndReasoning(target.content, target.reasoning);
    speechPlayerRef.current?.feed(idx, content, !target.isStreaming);
  }, [activeSession?.messages, speechState.messageIdx, speechState.status]);

  // Check speech recognition support
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setSpeechSupported('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);
    }
  }, []);

  // Keyboard shortcut: Cmd+K / Ctrl+K toggles the chat interface, Escape closes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isChatRoute) {
          onExitChatRoute?.();
        } else {
          setIsMiniOpen((prev) => {
            const next = !prev;
            if (next) {
              ensureNewSessionOnOpen();
            }
            return next;
          });
        }
      } else if (e.key === 'Escape') {
        if (isChatRoute) {
          onExitChatRoute?.();
        } else if (isMiniOpen) {
          setIsMiniOpen(false);
        }
      }
    };

    const handleCustomOpen = () => {
      ensureNewSessionOnOpen();
      if (onNavigateToChat) {
        onNavigateToChat();
      } else {
        setIsMiniOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-aiverse-chat', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-aiverse-chat', handleCustomOpen);
    };
  }, [isMiniOpen, isChatRoute, onNavigateToChat, onExitChatRoute, ensureNewSessionOnOpen]);

  // Load account chats from Supabase when user logs in or switches accounts
  useEffect(() => {
    let isMounted = true;
    const fetchAccountChats = async () => {
      if (!currentUserKey) return;
      setIsLoadingAccountChats(true);
      try {
        const remote = await loadUserChats(currentUserKey);
        if (!isMounted) return;
        if (remote && remote.length > 0) {
          setSessions(remote);
          setCurrentSessionId((prev) => (remote.some((s) => s.id === prev) ? prev : remote[0].id));
        } else {
          // If the user has local sessions with user messages, sync them to account
          const local = getLocalSessions();
          const hasUserMsgs = local.some((s) => s.messages.some((m) => m.role === 'user'));
          if (hasUserMsgs) {
            for (const s of local) {
              await saveUserChat(currentUserKey, s);
            }
            if (isMounted) {
              setSessions(local);
              setCurrentSessionId(local[0].id);
            }
          } else {
            // Seed a fresh account conversation
            const newId = 'session_' + Date.now();
            const welcomeSession: ChatSession = {
              id: newId,
              title: 'New conversation',
              createdAt: Date.now(),
              mode: 'flagship',
              messages: [
                {
                  role: 'assistant',
                  content: userName
                    ? `Hello **${userName}**! Your conversations are now securely saved to your account in the cloud. Ask me to compare models, analyze architectures, or test benchmark performance.`
                    : `Hello! Your conversations are securely saved to your account. Ask me to compare models, analyze architectures, or test benchmarks.`,
                },
              ],
            };
            await saveUserChat(currentUserKey, welcomeSession);
            if (isMounted) {
              setSessions([welcomeSession]);
              setCurrentSessionId(newId);
            }
          }
        }
      } catch (err) {
        console.warn('Failed to load user chats from account:', err);
      } finally {
        if (isMounted) setIsLoadingAccountChats(false);
      }
    };

    fetchAccountChats();
    return () => {
      isMounted = false;
    };
  }, [currentUserKey, userName]);

  // Persist sessions locally
  useEffect(() => {
    try {
      saveLocalSessions(sessions);
    } catch { /* Keep the session in memory when storage is blocked. */ }
  }, [sessions]);

  // Auto-scroll on new message content
  useEffect(() => {
    if (messagesEndRef.current && (isChatRoute || isMiniOpen)) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isChatRoute, isMiniOpen]);

  // Focus textarea when chat opened
  useEffect(() => {
    if (isChatRoute) {
      setTimeout(() => textareaRef.current?.focus(), 150);
    } else if (isMiniOpen) {
      setTimeout(() => miniTextareaRef.current?.focus(), 150);
    }
  }, [isChatRoute, isMiniOpen]);

  // Ensure fresh new session when mini floating widget opens
  useEffect(() => {
    if (!prevIsMiniOpenRef.current && isMiniOpen) {
      if (isMinimizingFromStudioRef.current) {
        isMinimizingFromStudioRef.current = false;
      } else {
        ensureNewSessionOnOpen();
      }
    }
    prevIsMiniOpenRef.current = isMiniOpen;
  }, [isMiniOpen, ensureNewSessionOnOpen]);

  // Ensure fresh new session when entering /chat route
  useEffect(() => {
    if (isChatRoute) {
      if (isExpandingFromMiniRef.current) {
        isExpandingFromMiniRef.current = false;
      } else if (!prevIsChatRouteRef.current) {
        ensureNewSessionOnOpen();
      }
    }
    prevIsChatRouteRef.current = isChatRoute;
  }, [isChatRoute, ensureNewSessionOnOpen]);

  // Delete session
  const deleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentUserKey) {
      deleteUserChat(currentUserKey, sessionId);
    }
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== sessionId);
      if (filtered.length === 0) {
        const fallbackId = 'session_' + Date.now();
        const fallback: ChatSession = {
          id: fallbackId,
          title: 'New conversation',
          createdAt: Date.now(),
          mode: 'flagship',
          messages: [
            {
              role: 'assistant',
              content: `How can I help you with AI research today?`,
            },
          ],
        };
        if (currentUserKey) {
          saveUserChat(currentUserKey, fallback);
        }
        setCurrentSessionId(fallbackId);
        return [fallback];
      }
      if (sessionId === currentSessionId) {
        setCurrentSessionId(filtered[0].id);
      }
      return filtered;
    });
  };

  // Clear all chats from account and locally
  const handleClearAllUserChats = async () => {
    setConfirmClearAllOpen(false);
    if (currentUserKey) {
      await clearAllUserChats(currentUserKey);
    }
    clearLocalSessions();
    const fallbackId = 'session_' + Date.now();
    const fallback: ChatSession = {
      id: fallbackId,
      title: 'New conversation',
      createdAt: Date.now(),
      mode: currentMode,
      messages: [
        {
          role: 'assistant',
          content: `Chat history cleared. How can I help you with AI research today?`,
        },
      ],
    };
    setSessions([fallback]);
    setCurrentSessionId(fallbackId);
    if (currentUserKey) {
      await saveUserChat(currentUserKey, fallback);
    }
  };

  // Abort active streaming
  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== currentSessionId) return s;
          const next = [...s.messages];
          const lastIdx = next.length - 1;
          if (lastIdx >= 0 && next[lastIdx].role === 'assistant' && next[lastIdx].isStreaming) {
            next[lastIdx] = { ...next[lastIdx], isStreaming: false };
          }
          return { ...s, messages: next };
        })
      );
    }
  };

  // Speech Recognition (Dictation)
  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const browser = window as Window & {
      SpeechRecognition?: new () => SpeechRecognizer;
      webkitSpeechRecognition?: new () => SpeechRecognizer;
    };
    const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  // Real-time streaming text-to-speech
  const speakMessage = useCallback(
    (content: string, index: number, isStreamingMsg = false) => {
      if (!ttsSupported) return;
      const player = speechPlayerRef.current;
      if (!player) return;

      if (speechState.messageIdx === index && speechState.status !== 'idle') {
        player.stop();
        return;
      }

      player.start(index, content, !isStreamingMsg);
    },
    [speechState.messageIdx, speechState.status, ttsSupported]
  );

  // Export current chat
  const handleExport = () => {
    const text = messages
      .filter((m) => m.role !== 'system')
      .map((m) => `[${m.role.toUpperCase()}]\n${m.content}\n`)
      .join('\n---\n\n');
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ChatGPT-AiVerze-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Accurate entity match: only tools actually referenced in markdown
  const getReferencedEntries = useCallback(
    (content: string): Entry[] => {
      if (!entries.length || !content) return [];
      const found: Entry[] = [];
      const contentLower = content.toLowerCase();

      for (const entry of entries) {
        if (!entry.name || entry.name.length < 3) continue;
        const nameLower = entry.name.toLowerCase();

        if (
          contentLower.includes(`**${nameLower}**`) ||
          contentLower.includes(`\`${nameLower}\``) ||
          contentLower.includes(` ${nameLower} `) ||
          contentLower.includes(`\n${nameLower} `)
        ) {
          if (!found.some((f) => f.name.toLowerCase() === nameLower)) {
            found.push(entry);
          }
          if (found.length >= 4) break;
        }
      }
      return found;
    },
    [entries]
  );

  // Markdown renderer with syntax-highlighted code blocks and full GFM support
  const customMarkdownComponents = useMemo<Components>(() => {
    return {
      h1: (props) => (
        <h1 className="font-bold text-lg sm:text-xl mt-5 mb-2.5 text-neutral-900 dark:text-neutral-100 tracking-tight" {...props} />
      ),
      h2: (props) => (
        <h2 className="font-bold text-base sm:text-lg mt-4 mb-2 text-neutral-900 dark:text-neutral-100 tracking-tight" {...props} />
      ),
      h3: (props) => (
        <h3 className="font-semibold text-sm sm:text-base mt-3.5 mb-1.5 text-neutral-900 dark:text-neutral-200 tracking-tight" {...props} />
      ),
      h4: (props) => (
        <h4 className="font-semibold text-xs sm:text-sm mt-3 mb-1 text-neutral-900 dark:text-neutral-200" {...props} />
      ),
      h5: (props) => (
        <h5 className="font-semibold text-xs sm:text-[13px] mt-2 mb-1 text-neutral-900 dark:text-neutral-200" {...props} />
      ),
      h6: (props) => (
        <h6 className="font-medium text-xs mt-2 mb-1 text-neutral-800 dark:text-neutral-300" {...props} />
      ),
      p: (props) => (
        <p className="mb-3.5 last:mb-0 leading-relaxed text-neutral-800 dark:text-[#d1d5db] text-xs sm:text-[14.5px]" {...props} />
      ),
      ul: (props) => (
        <ul className="list-disc pl-5 mb-3.5 space-y-1.5 marker:text-neutral-500/70 dark:marker:text-neutral-400/70 text-xs sm:text-[14.5px] text-neutral-800 dark:text-[#d1d5db]" {...props} />
      ),
      ol: (props) => (
        <ol className="list-decimal pl-5 mb-3.5 space-y-1.5 marker:text-neutral-500 font-normal text-xs sm:text-[14.5px] text-neutral-800 dark:text-[#d1d5db]" {...props} />
      ),
      li: (props) => (
        <li className="leading-relaxed [&>p]:mb-1.5 [&>p:last-child]:mb-0" {...props} />
      ),
      blockquote: ({ children }) => (
        <blockquote className="my-3.5 border-l-3 border-neutral-500 dark:border-neutral-400 pl-3.5 py-1.5 italic text-neutral-600 dark:text-neutral-400 bg-neutral-100/50 dark:bg-white/[0.02] rounded-r-lg text-xs sm:text-[14px]">
          {children}
        </blockquote>
      ),
      hr: () => (
        <hr className="my-4 border-t border-neutral-200 dark:border-white/[0.08]" />
      ),
      del: ({ children }) => (
        <del className="line-through text-neutral-400 dark:text-neutral-500">{children}</del>
      ),
      em: ({ children }) => (
        <em className="italic text-neutral-800 dark:text-neutral-200">{children}</em>
      ),
      strong: ({ children }) => {
        const text = getChildrenText(children).trim();
        const match = entries.find(
          (e) => e.name.toLowerCase() === text.toLowerCase()
        );
        if (match && onEntrySelect) {
          return (
            <button
              type="button"
              onClick={() => onEntrySelect(match.name)}
              className="inline-flex items-center gap-0.5 font-semibold text-neutral-600 dark:text-neutral-400 hover:underline underline-offset-2 decoration-neutral-500/50 cursor-pointer"
              title={`Inspect ${match.name} in AiVerze`}
            >
              <span>{children}</span>
              <span className="text-[10px] opacity-60">↗</span>
            </button>
          );
        }
        return <strong className="font-semibold text-neutral-950 dark:text-white">{children}</strong>;
      },
      pre: ({ children }) => {
        const codeElement = React.isValidElement<React.ComponentProps<"code">>(children) ? children : null;
        const className = codeElement?.props?.className || '';
        const rawCode = codeElement?.props?.children ?? children;
        const codeString = getChildrenText(rawCode).replace(/\n$/, '');
        const lang = (className || '').replace(/^language-/, '') || 'code';

        return (
          <div className="my-3.5 rounded-xl overflow-hidden border border-neutral-800 dark:border-white/[0.08] bg-[#0a0a0a] text-neutral-100 shadow-sm not-prose">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.08] bg-[#191919] text-[11px] font-mono text-neutral-400">
              <span className="uppercase font-semibold tracking-wider text-neutral-300 flex items-center gap-1.5">
                <Code size={12} className="text-neutral-400" />
                <span>{lang}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(codeString);
                  setCopiedCodeText(codeString);
                  setTimeout(() => setCopiedCodeText(null), 2000);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-neutral-300 hover:text-white transition-all cursor-pointer text-xs"
              >
                {copiedCodeText === codeString ? (
                  <>
                    <Check size={12} className="text-neutral-400" />
                    <span className="text-neutral-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-neutral-200 no-scrollbar selection:bg-neutral-500/30">
              <code>{codeString}</code>
            </pre>
          </div>
        );
      },
      code: ({ className, children, ...props }) => {
        if (className && className.startsWith('language-')) {
          const codeString = getChildrenText(children).replace(/\n$/, '');
          const lang = className.replace(/^language-/, '');
          return (
            <div className="my-3.5 rounded-xl overflow-hidden border border-neutral-800 dark:border-white/[0.08] bg-[#0a0a0a] text-neutral-100 shadow-sm not-prose">
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.08] bg-[#191919] text-[11px] font-mono text-neutral-400">
                <span className="uppercase font-semibold tracking-wider text-neutral-300 flex items-center gap-1.5">
                  <Code size={12} className="text-neutral-400" />
                  <span>{lang}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(codeString);
                    setCopiedCodeText(codeString);
                    setTimeout(() => setCopiedCodeText(null), 2000);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-neutral-300 hover:text-white transition-all cursor-pointer text-xs"
                >
                  {copiedCodeText === codeString ? (
                    <>
                      <Check size={12} className="text-neutral-400" />
                      <span className="text-neutral-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-neutral-200 no-scrollbar">
                <code>{codeString}</code>
              </pre>
            </div>
          );
        }

        return (
          <code
            className="bg-neutral-100 dark:bg-white/[0.08] text-neutral-600 dark:text-neutral-300 px-1.5 py-0.5 rounded-md font-mono text-[12px] sm:text-[12.5px] border border-neutral-200/60 dark:border-white/[0.08] font-medium"
            {...props}
          >
            {children}
          </code>
        );
      },
      table: ({ children }) => (
        <div className="my-4 overflow-x-auto rounded-xl border border-neutral-200/80 dark:border-white/[0.08] bg-white/40 dark:bg-[#121212] shadow-xs no-scrollbar not-prose">
          <table className="w-full text-xs sm:text-[13.5px] text-left border-collapse min-w-full">
            {children}
          </table>
        </div>
      ),
      thead: ({ children }) => (
        <thead className="border-b border-neutral-200 dark:border-white/[0.08] bg-neutral-100/90 dark:bg-[#191919]">
          {children}
        </thead>
      ),
      tbody: ({ children }) => (
        <tbody className="divide-y divide-neutral-200/60 dark:divide-white/[0.06]">
          {children}
        </tbody>
      ),
      tr: ({ children }) => (
        <tr className="hover:bg-neutral-500/[0.04] transition-colors">
          {children}
        </tr>
      ),
      th: ({ children }) => (
        <th className="px-3.5 py-2.5 font-semibold text-neutral-900 dark:text-neutral-100 text-xs sm:text-[13px] tracking-wide whitespace-nowrap">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="px-3.5 py-2.5 text-neutral-700 dark:text-[#d1d5db] text-xs sm:text-[13px] leading-relaxed align-top">
          {children}
        </td>
      ),
      a: ({ children, href, ...props }) => (
        <a
          href={href}
          className="inline-flex items-center gap-0.5 text-neutral-600 dark:text-neutral-400 underline underline-offset-2 hover:opacity-80 font-medium"
          target="_blank"
          rel="noopener noreferrer"
          {...props}
        >
          <span>{children}</span>
          <ExternalLink size={11} className="shrink-0 opacity-70 ml-0.5" />
        </a>
      ),
      input: ({ type, checked, ...props }) => {
        if (type === 'checkbox') {
          return (
            <input
              type="checkbox"
              checked={Boolean(checked)}
              readOnly
              className="mr-2 rounded border-neutral-300 dark:border-neutral-700 text-neutral-600 focus:ring-0 cursor-default align-middle"
              {...props}
            />
          );
        }
        return <input type={type} {...props} />;
      },
    };
  }, [entries, onEntrySelect, copiedCodeText]);

  // Main Streaming Send Handler
  const handleSend = async (textToSend?: string, mode = currentMode) => {
    const text = textToSend && typeof textToSend === 'string' ? textToSend : input;
    if (!text.trim() || isStreaming) return;

    const userMessage: Message = { role: 'user', content: text.trim() };
    const initialAssistantMessage: Message = { role: 'assistant', content: '', isStreaming: true };
    const assistantMsgIdx = messages.length + 1;

    const newMessages = [...messages, userMessage, initialAssistantMessage];

    // Auto-update session title based on first query
    const sessionTitle =
      activeSession.title === 'New conversation'
        ? text.trim().slice(0, 36) + (text.trim().length > 36 ? '...' : '')
        : activeSession.title;

    const initialSession: ChatSession = {
      ...activeSession,
      title: sessionTitle,
      messages: newMessages,
      updatedAt: Date.now(),
    };

    setSessions((prev) =>
      prev.map((s) => (s.id === currentSessionId ? initialSession : s))
    );

    if (currentUserKey) {
      saveUserChat(currentUserKey, {
        ...initialSession,
        messages: [...messages, userMessage],
      });
    }

    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    if (miniTextareaRef.current) {
      miniTextareaRef.current.style.height = 'auto';
    }
    setIsStreaming(true);
    if (speechPrefs.autoRead && ttsSupported) {
      speechPlayerRef.current?.start(assistantMsgIdx, '', false);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const modeConfig = CHAT_MODES.find((m) => m.id === mode) || CHAT_MODES[0];
      const requestMessages = messages.filter((m) => m.role !== 'error');

      const response = await chatRequest({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [...requestMessages, userMessage],
          userName: userName || undefined,
          model: modeConfig.model,
          stream: true,
        }),
      });

      if (!response.ok) {
        let errMessage = `HTTP error ${response.status}`;
        try {
          const errData = await response.json();
          if (errData?.error) errMessage = errData.error;
        } catch { /* Keep the default error for non-JSON responses. */ }
        throw new Error(errMessage);
      }

      const contentType = response.headers.get('content-type') || '';

      // SSE Stream reader
      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedRawContent = '';
        let accumulatedReasoning = '';
        let modelUsed = modeConfig.model;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            const payload = trimmed.slice(6).trim();
            if (!payload || payload === '[DONE]') continue;

            try {
              const parsed = JSON.parse(payload);
              if (parsed.error) {
                accumulatedRawContent = parsed.error;
              }
              if (parsed.meta?.model) {
                modelUsed = parsed.meta.model;
              }
              if (parsed.reasoning) {
                accumulatedReasoning += parsed.reasoning;
              }
              if (parsed.text) {
                accumulatedRawContent += parsed.text;
              }

              const { content: cleanContent, reasoning: cleanReasoning } = parseContentAndReasoning(
                accumulatedRawContent,
                accumulatedReasoning
              );

              setSessions((prev) =>
                prev.map((s) => {
                  if (s.id !== currentSessionId) return s;
                  const next = [...s.messages];
                  const lastIdx = next.length - 1;
                  if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
                    next[lastIdx] = {
                      role: 'assistant',
                      content: cleanContent,
                      reasoning: cleanReasoning || undefined,
                      modelUsed,
                      isStreaming: true,
                    };
                  }
                  return { ...s, messages: next };
                })
              );
            } catch { /* Skip malformed stream events. */ }
          }
        }

        // Finalize assistant message and save to account database
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== currentSessionId) return s;
            const next = [...s.messages];
            const lastIdx = next.length - 1;
            if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
              const { content: finalCleanContent, reasoning: finalCleanReasoning } = parseContentAndReasoning(
                next[lastIdx].content,
                next[lastIdx].reasoning
              );
              next[lastIdx] = {
                ...next[lastIdx],
                content: finalCleanContent,
                reasoning: finalCleanReasoning,
                isStreaming: false,
              };
            }
            const finalized: ChatSession = { ...s, messages: next, updatedAt: Date.now() };
            if (currentUserKey) {
              saveUserChat(currentUserKey, finalized);
            }
            return finalized;
          })
        );
      } else {
        // Fallback for standard JSON
        const data = await response.json();
        const { content: cleanContent, reasoning: cleanReasoning } = parseContentAndReasoning(
          data.content || '',
          data.reasoning
        );
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== currentSessionId) return s;
            const next = [...s.messages];
            const lastIdx = next.length - 1;
            if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
              next[lastIdx] = {
                role: 'assistant',
                content: cleanContent,
                reasoning: cleanReasoning,
                modelUsed: data.modelUsed,
                isStreaming: false,
              };
            }
            const finalized: ChatSession = { ...s, messages: next, updatedAt: Date.now() };
            if (currentUserKey) {
              saveUserChat(currentUserKey, finalized);
            }
            return finalized;
          })
        );
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Chat error:', error);
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== currentSessionId) return s;
          const next = [...s.messages];
          const lastIdx = next.length - 1;
          if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
            next[lastIdx] = {
              role: 'error',
              content: error instanceof Error && error.message ? error.message : 'Unable to reach AI services. Please try again.',
              isStreaming: false,
            };
          }
          return { ...s, messages: next };
        })
      );
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const currentModeConfig = CHAT_MODES.find((m) => m.id === currentMode) || CHAT_MODES[0];

  // Filtered session list for sidebar
  const filteredSessions = useMemo(() => {
    if (!searchHistoryQuery.trim()) return sessions;
    return sessions.filter((s) =>
      s.title.toLowerCase().includes(searchHistoryQuery.toLowerCase())
    );
  }, [sessions, searchHistoryQuery]);

  const isInitialEmpty = !messages.some((message) => message.role === 'user');

  // ══════════════════════════════════════════════════════════════════════
  // MODE 1: FULLSCREEN CHATGPT STUDIO (/chat route)
  // ══════════════════════════════════════════════════════════════════════
  if (isChatRoute) {
    return (
      <div className="fixed inset-0 z-50 flex overflow-hidden bg-neutral-50 dark:bg-[#0a0a0a] text-neutral-900 dark:text-white font-sans animate-[fadeIn_0.2s_ease-out]">
        {/* Mobile Backdrop when sidebar is open */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs z-30 md:hidden animate-[fadeIn_0.15s_ease-out]"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* ──── LEFT SIDEBAR ──── */}
        <aside
          className={`fixed md:relative inset-y-0 left-0 flex flex-col h-full bg-white dark:bg-[#0a0a0a] border-r border-neutral-200/80 dark:border-white/[0.08] transition-all duration-300 ease-out z-40 md:z-20 ${
            sidebarOpen ? 'w-[270px] max-w-[85vw] translate-x-0 shadow-2xl md:shadow-none' : 'w-0 -translate-x-full overflow-hidden'
          }`}
        >
          {/* Sidebar Top: Logo + Collapse Sidebar */}
          <div className="p-3 flex items-center justify-between border-b border-neutral-200/70 dark:border-white/[0.06]">
            <div className="flex items-center gap-2 px-2">
              <VoxLogo size={22} variant="current" />
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight">Vox</span>

              </div>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              title="Close sidebar"
            >
              <PanelLeftClose size={16} />
            </button>
          </div>

          {/* New Chat Button */}
          <div className="p-3">
            <button
              onClick={() => {
                createNewSession();
                if (window.innerWidth < 768) setSidebarOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-white/[0.1] bg-neutral-50 dark:bg-[#191919] hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-xs font-semibold text-neutral-800 dark:text-neutral-200 shadow-xs transition-all cursor-pointer"
            >
              <Plus size={15} className="text-neutral-600 dark:text-neutral-400" />
              <span>New chat</span>
            </button>
          </div>

          {/* Search chats */}
          <div className="px-3 pb-2">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-[#191919] border border-neutral-200/70 dark:border-white/[0.06] text-xs text-neutral-400">
              <Search size={13} />
              <input
                type="text"
                placeholder="Search chats..."
                value={searchHistoryQuery}
                onChange={(e) => setSearchHistoryQuery(e.target.value)}
                className="w-full bg-transparent outline-none text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400"
              />
            </div>
          </div>

          {/* Chat Sessions History List */}
          <div className="flex-1 overflow-y-auto px-3 py-1 flex flex-col gap-1 no-scrollbar">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                Recent Conversations
              </span>
              {sessions.length > 0 && (
                <button
                  onClick={() => setConfirmClearAllOpen(true)}
                  className="text-[10px] font-medium text-neutral-400 hover:text-rose-500 transition-colors cursor-pointer"
                  title="Clear all conversations"
                >
                  Clear all
                </button>
              )}
            </div>
            {filteredSessions.map((session) => {
              const isActive = session.id === currentSessionId;
              return (
                <div
                  key={session.id}
                  onClick={() => {
                    setCurrentSessionId(session.id);
                    if (window.innerWidth < 768) setSidebarOpen(false);
                  }}
                  className={`group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all cursor-pointer border ${
                    isActive
                      ? 'bg-neutral-50 dark:bg-neutral-500/15 border-neutral-200/80 dark:border-neutral-500/30 text-neutral-700 dark:text-neutral-200 font-semibold shadow-2xs'
                      : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.04] hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <span className="truncate pr-2">{session.title}</span>
                  <button
                    onClick={(e) => deleteSession(session.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-500 rounded transition-opacity"
                    title="Delete chat"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Sidebar Bottom: Back to Directory & User Info */}
          <div className="p-3 border-t border-neutral-200/70 dark:border-white/[0.06] flex flex-col gap-1.5">
            <button
              onClick={() => onExitChatRoute?.()}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Back to Directory</span>
            </button>

            <div className="flex items-center justify-between px-3 py-2 text-xs text-neutral-500 dark:text-neutral-400">
              <div className="flex items-center gap-1.5 truncate">
                {currentUserKey ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    <Cloud size={12} className={isLoadingAccountChats ? "animate-pulse" : ""} />
                    <span>{isLoadingAccountChats ? "Syncing..." : "Account Synced"}</span>
                  </span>
                ) : (
                  <span className="text-[11px] text-neutral-400">Device storage</span>
                )}
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 font-semibold border border-neutral-500/20">
                PRO
              </span>
            </div>
          </div>
        </aside>

        {/* ──── MAIN CHAT WORKSPACE ──── */}
        <main className="flex-1 flex flex-col h-full overflow-hidden bg-neutral-50 dark:bg-[#0a0a0a] relative">
          {/* Top Navigation Bar */}
          <header className="relative h-14 px-4 flex items-center justify-between border-b border-neutral-200/80 dark:border-white/[0.08] shrink-0 bg-white/95 dark:bg-[#0a0a0a]/95 backdrop-blur-xl z-30">
            <div className="flex items-center gap-3">
              {!sidebarOpen && (
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                  title="Open sidebar"
                >
                  <PanelLeft size={18} />
                </button>
              )}

              {/* Model Selector Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowModeDropdown(!showModeDropdown)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer font-bold text-base text-neutral-900 dark:text-white tracking-tight"
                >
                  <VoxLogo size={23} variant="current" />
                  <span>{currentModeConfig.name}</span>

                  <ChevronDown size={14} className="text-neutral-400 mt-0.5" />
                </button>

                {showModeDropdown && (
                  <div className="absolute left-0 top-10 w-72 rounded-2xl border border-neutral-200/90 dark:border-white/[0.1] bg-white dark:bg-[#121212] shadow-2xl p-2 z-50 animate-[fadeUp_0.15s_ease-out]">
                    <div className="px-2 py-1 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                      Select Model
                    </div>
                    {CHAT_MODES.map((mode) => {
                      const Icon = mode.icon;
                      const isSelected = mode.id === currentMode;
                      return (
                        <button
                          key={mode.id}
                          onClick={() => {
                            setCurrentMode(mode.id);
                            setShowModeDropdown(false);
                          }}
                          className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-neutral-50 dark:bg-neutral-500/15 text-neutral-700 dark:text-white font-semibold'
                              : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-[#191919] flex items-center justify-center shrink-0">
                            <Icon size={14} className={isSelected ? 'text-neutral-600 dark:text-neutral-400' : 'opacity-70'} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold leading-tight">{mode.name}</p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-0.5">{mode.tagline}</p>
                          </div>
                          {isSelected && <Check size={14} className="text-neutral-600 dark:text-neutral-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Top Right Controls */}
            <div className="flex items-center gap-1.5 text-neutral-400">
              {/* Cloud Account Sync Indicator */}
              {currentUserKey ? (
                <div
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-medium mr-1"
                  title="Conversations are securely saved to your account in the cloud database"
                >
                  <Cloud size={13} className={`shrink-0 ${isLoadingAccountChats ? "animate-pulse" : ""}`} />
                  <span>{isLoadingAccountChats ? "Syncing..." : "Account Synced"}</span>
                </div>
              ) : (
                <div
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-200/50 dark:bg-white/[0.05] text-neutral-500 dark:text-neutral-400 text-xs font-medium mr-1"
                  title="Guest mode: Chats stored on this device. Sign in to save to your account."
                >
                  <Database size={12} className="shrink-0" />
                  <span>Device Only</span>
                </div>
              )}

              <div className="relative">
                <button
                  type="button"
                  data-speech-settings-trigger="true"
                  onClick={() => setShowSpeechSettings((prev) => !prev)}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    speechPrefs.autoRead || speechState.status === 'speaking'
                      ? 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-400'
                      : 'hover:bg-neutral-100 dark:hover:bg-white/[0.08] hover:text-neutral-900 dark:hover:text-white'
                  }`}
                  title={speechPrefs.autoRead ? 'Voice reading (Auto-read on)' : 'Voice reading settings'}
                  aria-label="Voice reading settings"
                  aria-expanded={showSpeechSettings}
                >
                  <Volume2 size={16} className={speechState.status === 'speaking' ? 'animate-pulse' : ''} />
                </button>
                <SpeechSettingsPopover
                  open={showSpeechSettings}
                  onClose={() => setShowSpeechSettings(false)}
                  prefs={speechPrefs}
                  rankedVoices={rankedVoices}
                  supported={ttsSupported}
                  onUpdatePrefs={handleUpdateSpeechPrefs}
                  onPreview={() => speechPlayerRef.current?.previewVoice(speechPrefs.voiceURI, speechPrefs.rate)}
                />
              </div>

              <button
                onClick={handleExport}
                className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Share or Export Chat"
              >
                <Share2 size={16} />
              </button>

              <button
                onClick={createNewSession}
                className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                title="New chat"
              >
                <RotateCcw size={15} />
              </button>

              {/* Minimize back to mini right bottom widget */}
              <button
                onClick={() => {
                  isMinimizingFromStudioRef.current = true;
                  onExitChatRoute?.();
                  setIsMiniOpen(true);
                }}
                className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Minimize to bottom right"
              >
                <Minimize2 size={16} />
              </button>

              {/* Close back to directory */}
              <button
                onClick={() => onExitChatRoute?.()}
                className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ml-1"
                title="Back to Directory (Esc)"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {/* Centered Conversation Area */}
          <div className="vox-thread relative z-0 flex-1 overflow-y-auto px-4 sm:px-6 py-6 no-scrollbar flex flex-col justify-between">
            {/* Empty / Welcome State ("What would you like to explore?") */}
            {isInitialEmpty ? (
              <div className="max-w-2xl mx-auto w-full my-auto flex flex-col items-center text-center animate-[fadeUp_0.25s_ease-out]">
                <VoxLogo size={46} variant="current" className="mb-4" />

                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white mb-2">
                  What would you like to explore?
                </h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-md mb-8 leading-relaxed">
                  Compare models, understand benchmarks, or find a tool for your next project.
                </p>

                {/* Suggestion prompt cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                  {PREBUILT_PROMPTS.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setCurrentMode(item.mode);
                        handleSend(item.prompt, item.mode);
                      }}
                      className="vox-prompt rounded-lg border border-neutral-200 p-4 hover:bg-neutral-100 dark:border-white/10 dark:hover:bg-white/5"
                    >
                      <item.icon size={19} className="vox-topic" />
                      <ChevronRight size={15} className="vox-next" />
                      <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-200 group-hover:text-neutral-600 dark:group-hover:text-neutral-400 transition-colors">
                        {item.title}
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-1">
                        {item.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Chat Messages List */
              <div className="max-w-3xl mx-auto w-full flex flex-col gap-6">
                {messages.map((msg, idx) => {
                  if (msg.role === 'system') return null;

                  const isUser = msg.role === 'user';
                  const isError = msg.role === 'error';
                  const { content: displayContent, reasoning: displayReasoning } = parseContentAndReasoning(msg.content, msg.reasoning);
                  const referenced = !isUser && !isError ? getReferencedEntries(displayContent) : [];
                  const isReasoningThinking = msg.isStreaming && !displayContent && Boolean(displayReasoning);
                  const isReasoningExpanded = expandedReasoning[idx] !== undefined ? expandedReasoning[idx] : isReasoningThinking;

                  return (
                    <div
                      key={idx}
                      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start items-start gap-4'}`}
                    >
                      {!isUser && (
                        <div className="w-8 h-8 rounded-xl bg-neutral-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
                          <VoxLogo size="85%" variant="current" />
                        </div>
                      )}

                      <div
                        className={`group relative text-[15px] leading-relaxed ${
                          isUser
                            ? 'max-w-[80%] bg-white dark:bg-[#191919] border border-neutral-200/80 dark:border-white/[0.08] text-neutral-900 dark:text-white rounded-2xl px-5 py-3.5 shadow-2xs font-normal'
                            : isError
                            ? 'w-full border border-rose-200 dark:border-rose-500/25 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 rounded-2xl p-4'
                            : 'flex-1 min-w-0 text-neutral-800 dark:text-[#ececec]'
                        }`}
                      >
                        {isUser ? (
                          <div className="whitespace-pre-wrap">{msg.content}</div>
                        ) : isError ? (
                          <div className="flex items-start gap-2.5 text-sm">
                            <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-500" />
                            <span>{msg.content}</span>
                          </div>
                        ) : (
                          <div>
                            {/* Collapsible Chain-of-Thought Reasoning Trace */}
                            {displayReasoning && (
                              <div className="mb-3 rounded-xl border border-neutral-200/80 dark:border-white/[0.08] overflow-hidden bg-white dark:bg-[#121212]">
                                <button
                                  type="button"
                                  onClick={() => setExpandedReasoning((p) => ({ ...p, [idx]: !isReasoningExpanded }))}
                                  className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                >
                                  <span className="flex items-center gap-1.5">
                                    <Brain size={13} className={`text-neutral-500 ${isReasoningThinking ? 'animate-pulse' : ''}`} />
                                    <span>{isReasoningThinking ? 'Thinking in progress...' : 'Thought for a few seconds'}</span>
                                  </span>
                                  {isReasoningExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                </button>
                                {isReasoningExpanded && (
                                  <div className="px-4 py-3 text-xs font-mono leading-relaxed text-neutral-600 dark:text-neutral-400 border-t border-neutral-200/80 dark:border-white/[0.06] bg-neutral-50/70 dark:bg-[#0a0a0a] max-h-56 overflow-y-auto whitespace-pre-wrap no-scrollbar">
                                    {displayReasoning}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Markdown Response Body */}
                            <div className="prose prose-neutral dark:prose-invert max-w-none text-[15px]">
                              <ReactMarkdown remarkPlugins={[remarkGfm]} components={customMarkdownComponents}>
                                {displayContent || (msg.isStreaming ? (displayReasoning ? '' : 'Thinking...') : '')}
                              </ReactMarkdown>
                              {msg.isStreaming && (!displayReasoning || displayContent) && (
                                <span className="inline-block w-2 h-4 bg-neutral-600 dark:bg-neutral-400 ml-1 animate-pulse align-middle" />
                              )}
                            </div>

                            {currentlySpeakingIdx === idx && (
                              <LiveReadingBar
                                state={speechState}
                                onPause={() => speechPlayerRef.current?.pause()}
                                onResume={() => speechPlayerRef.current?.resume()}
                                onStop={stopSpeaking}
                              />
                            )}

                            {msg.isStreaming && ttsSupported && displayContent && currentlySpeakingIdx !== idx && (
                              <div className="mt-2.5 flex items-center gap-2 text-neutral-400">
                                <button
                                  type="button"
                                  onClick={() => speakMessage(displayContent, idx, true)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121212] hover:text-neutral-600 dark:hover:text-neutral-400 hover:border-neutral-400/50 transition-colors cursor-pointer"
                                  title="Read aloud live while streaming"
                                >
                                  <Volume2 size={13} />
                                  <span>Read live</span>
                                </button>
                              </div>
                            )}

                            {/* Referenced AiVerze Tool Cards */}
                            {referenced.length > 0 && !msg.isStreaming && (
                              <div className="mt-4 pt-3 border-t border-neutral-200/60 dark:border-white/[0.06] flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-neutral-400 mr-1">
                                  AiVerze Specs:
                                </span>
                                {referenced.map((item) => (
                                  <button
                                    key={item.name}
                                    onClick={() => onEntrySelect?.(item.name)}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121212] text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-500/40 hover:text-neutral-600 dark:hover:text-neutral-400 transition-all cursor-pointer shadow-xs"
                                  >
                                    <EntryLogo entry={item} size={18} />
                                    <span>{item.name}</span>
                                    <span className="opacity-50 text-[10px]">↗</span>
                                  </button>
                                ))}
                              </div>
                            )}

                            {/* Bottom Action Row */}
                            {!msg.isStreaming && (displayContent || msg.content) && (
                              <div className="mt-3 flex items-center gap-2 text-neutral-400">
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(displayContent || msg.content);
                                    setCopiedIndex(idx);
                                    setTimeout(() => setCopiedIndex(null), 2000);
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                                  title="Copy response"
                                >
                                  {copiedIndex === idx ? <Check size={14} className="text-neutral-600 dark:text-neutral-400" /> : <Copy size={14} />}
                                </button>

                                <button
                                  onClick={() => speakMessage(displayContent || msg.content, idx, false)}
                                  className={`p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer ${
                                    currentlySpeakingIdx === idx ? 'text-neutral-600 dark:text-neutral-400' : 'hover:text-neutral-900 dark:hover:text-white'
                                  }`}
                                  title={currentlySpeakingIdx === idx ? 'Stop reading' : 'Read aloud'}
                                >
                                  {currentlySpeakingIdx === idx ? <VolumeX size={14} /> : <Volume2 size={14} />}
                                </button>

                                <button
                                  onClick={() => setFeedbackState((p) => ({ ...p, [idx]: 'up' }))}
                                  className={`p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer ${
                                    feedbackState[idx] === 'up' ? 'text-neutral-600 dark:text-neutral-400' : 'hover:text-neutral-900 dark:hover:text-white'
                                  }`}
                                  title="Good response"
                                >
                                  <ThumbsUp size={14} />
                                </button>

                                <button
                                  onClick={() => setFeedbackState((p) => ({ ...p, [idx]: 'down' }))}
                                  className={`p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer ${
                                    feedbackState[idx] === 'down' ? 'text-rose-500' : 'hover:text-neutral-900 dark:hover:text-white'
                                  }`}
                                  title="Bad response"
                                >
                                  <ThumbsDown size={14} />
                                </button>

                                {msg.modelUsed && (
                                  <span className="font-mono text-[11px] opacity-40 ml-2">
                                    {msg.modelUsed.split('/').pop()}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} className="h-4 shrink-0" />
              </div>
            )}
          </div>

          {/* ──── FLOATING BOTTOM INPUT CAPSULE ──── */}
          <footer className="p-4 shrink-0 bg-gradient-to-t from-neutral-50 via-neutral-50/90 to-transparent dark:from-[#0a0a0a] dark:via-[#0a0a0a]/90 dark:to-transparent">
            <div className="max-w-3xl mx-auto w-full">
              <div className="rounded-2xl border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#121212] shadow-lg p-3 flex flex-col focus-within:border-neutral-500 dark:focus-within:border-neutral-400 transition-colors">
                <textarea aria-label="Message Vox"
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 180) + 'px';
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={isListening ? 'Listening to your voice...' : 'Message Vox...'}
                  className="w-full bg-transparent outline-none text-[15px] text-neutral-900 dark:text-white placeholder:text-neutral-500 resize-none max-h-44 px-3 py-1.5 leading-relaxed no-scrollbar"
                  disabled={isStreaming}
                />

                <div className="flex items-center justify-between pt-1 px-1">
                  <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={toggleListening}
                        className={`p-2 rounded-xl transition-all cursor-pointer ${
                          isListening
                            ? 'bg-rose-500 text-white animate-pulse'
                            : 'hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.08]'
                        }`}
                        title={isListening ? 'Stop recording' : 'Voice dictation'}
                      >
                        {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                      </button>
                    )}

                    <span className="text-xs text-neutral-400 hidden sm:inline ml-1 font-medium">
                      Shift + Enter for a new line
                    </span>
                  </div>

                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={handleStopStreaming}
                      className="w-8 h-8 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 flex items-center justify-center hover:opacity-80 transition-all cursor-pointer shadow-sm"
                      title="Stop generating"
                    >
                      <Square size={13} fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSend()}
                      disabled={!input.trim()}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                        input.trim()
                          ? 'bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
                          : 'bg-neutral-200 dark:bg-white/[0.06] text-neutral-400 cursor-not-allowed opacity-40'
                      }`}
                      title="Send message"
                    >
                      <ArrowUp size={16} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-center text-neutral-400 dark:text-neutral-500 mt-2.5">
                Vox can make mistakes. Check important details against the original sources.
              </p>
            </div>
          </footer>
        </main>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════
  // MODE 2: MINI RIGHT-BOTTOM FLOATING WIDGET (Default experience)
  // ══════════════════════════════════════════════════════════════════════
  return (
    <>
      {/* ── Sleek Collapsed Trigger Button in Right Bottom ── */}
      {!isMiniOpen && (
        <button
          onClick={() => {
            ensureNewSessionOnOpen();
            setIsMiniOpen(true);
          }}
          className="vox-launcher"
          aria-label="Open Vox AI Assistant"
        >
          <VoxLauncherLabel />
        </button>
      )}

      {/* ── Compact Mini Floating Card in Right Bottom Corner ── */}
      {isMiniOpen && (
        <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-24px)] sm:w-[400px] h-[560px] max-h-[calc(100dvh-24px)] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.25)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.75)] bg-white dark:bg-[#0a0a0a] border border-neutral-200/90 dark:border-white/[0.08] flex flex-col overflow-hidden backdrop-blur-2xl animate-[fadeUp_0.2s_ease-out]">
          {/* Mini Header */}
          <div className="relative z-30 px-3.5 py-2.5 border-b border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/95 dark:bg-[#0a0a0a]/95 backdrop-blur-xl flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative">
                <VoxLogo size={22} variant="current" />

              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-neutral-950 dark:text-white">Vox</span>

                {currentUserKey ? (
                  <span className="inline-flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400" title="Conversations saved to account">
                    <Cloud size={9} />
                    Account
                  </span>
                ) : null}
              </div>
            </div>

            {/* Header controls: Voice, Open in /chat, New Chat, Close */}
            <div className="flex items-center gap-0.5 text-neutral-400">
              <button
                type="button"
                data-speech-settings-trigger="true"
                onClick={() => setShowSpeechSettings((prev) => !prev)}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  speechPrefs.autoRead || speechState.status === 'speaking'
                    ? 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-400'
                    : 'hover:bg-neutral-200/60 dark:hover:bg-white/10 hover:text-neutral-900 dark:hover:text-white'
                }`}
                title={speechPrefs.autoRead ? 'Voice reading (Auto-read on)' : 'Voice reading settings'}
                aria-label="Voice reading settings"
                aria-expanded={showSpeechSettings}
              >
                <Volume2 size={13} className={speechState.status === 'speaking' ? 'animate-pulse' : ''} />
              </button>

              {/* Expand to Fullscreen /chat Studio */}
              <button
                onClick={() => {
                  isExpandingFromMiniRef.current = true;
                  setIsMiniOpen(false);
                  onNavigateToChat?.();
                }}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10"
                title="Open full chat"
              >
                <span>Expand</span>
                <Maximize2 size={11} />
              </button>

              <button
                onClick={createNewSession}
                className="p-1 rounded-md hover:bg-neutral-200/60 dark:hover:bg-white/10 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                title="New conversation"
              >
                <RotateCcw size={13} />
              </button>

              <button
                onClick={() => setIsMiniOpen(false)}
                className="p-1 rounded-md hover:bg-neutral-200/60 dark:hover:bg-white/10 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Minimize"
              >
                <X size={15} />
              </button>
            </div>

            <SpeechSettingsPopover
              open={showSpeechSettings}
              onClose={() => setShowSpeechSettings(false)}
              prefs={speechPrefs}
              rankedVoices={rankedVoices}
              supported={ttsSupported}
              onUpdatePrefs={handleUpdateSpeechPrefs}
              onPreview={() => speechPlayerRef.current?.previewVoice(speechPrefs.voiceURI, speechPrefs.rate)}
              compact
            />
          </div>

          {/* Mini Message Thread */}
          <div className="vox-thread relative z-0 flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4 text-sm no-scrollbar bg-white dark:bg-[#0a0a0a]">
            {isInitialEmpty && (
              <div className="my-auto py-2 flex flex-col gap-5 animate-[fadeUp_0.15s_ease-out]">
                <div>
                  <h3 className="text-xl tracking-tight font-semibold text-neutral-900 dark:text-white">
                    What would you like to explore?
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                    Choose a topic or ask a question.
                  </p>
                </div>

                <div className="flex flex-col divide-y divide-neutral-200 dark:divide-white/10">
                  {PREBUILT_PROMPTS.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => { setCurrentMode(item.mode); handleSend(item.prompt, item.mode); }}
                      className="vox-prompt px-2 py-3 hover:bg-neutral-100 dark:hover:bg-white/5"
                    >
                      <item.icon size={19} className="vox-topic" />
                      <ChevronRight size={15} className="vox-next" />
                      <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200 line-clamp-1">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {item.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!isInitialEmpty && messages.map((msg, idx) => {
              if (msg.role === 'system') return null;

              const isUser = msg.role === 'user';
              const isError = msg.role === 'error';
              const { content: displayContent, reasoning: displayReasoning } = parseContentAndReasoning(msg.content, msg.reasoning);
              const referenced = !isUser && !isError ? getReferencedEntries(displayContent) : [];
              const isReasoningThinking = msg.isStreaming && !displayContent && Boolean(displayReasoning);
              const isReasoningExpanded = expandedReasoning[idx] !== undefined ? expandedReasoning[idx] : isReasoningThinking;

              return (
                <div
                  key={idx}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start items-start gap-2'}`}
                >
                  {!isUser && (
                    <div className="w-5 h-5 rounded-md bg-neutral-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                      <VoxLogo size="85%" variant="current" />
                    </div>
                  )}

                  <div
                    className={`group relative text-[12.5px] leading-relaxed ${
                      isUser
                        ? 'max-w-[85%] bg-neutral-600 text-white rounded-2xl rounded-tr-xs px-3.5 py-2 font-medium shadow-xs'
                        : isError
                        ? 'w-full border border-rose-200 dark:border-rose-500/25 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 rounded-xl p-2.5'
                        : 'flex-1 min-w-0 text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    {isUser ? (
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    ) : isError ? (
                      <div className="flex items-start gap-1.5 text-xs">
                        <AlertCircle size={13} className="mt-0.5 shrink-0 text-rose-500" />
                        <span>{msg.content}</span>
                      </div>
                    ) : (
                      <div>
                        {displayReasoning && (
                          <div className="mb-2 rounded-lg border border-neutral-200/80 dark:border-white/[0.08] overflow-hidden bg-neutral-50 dark:bg-[#121212]">
                            <button
                              type="button"
                              onClick={() => setExpandedReasoning((p) => ({ ...p, [idx]: !isReasoningExpanded }))}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 text-[10.5px] font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                            >
                              <span className="flex items-center gap-1.5">
                                <Brain size={11} className={`text-neutral-500 ${isReasoningThinking ? 'animate-pulse' : ''}`} />
                                <span>{isReasoningThinking ? 'Thinking...' : 'Reasoning thought trace'}</span>
                              </span>
                              {isReasoningExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                            </button>
                            {isReasoningExpanded && (
                              <div className="p-2 text-[10px] font-mono leading-relaxed text-neutral-500 border-t border-neutral-200/80 dark:border-white/[0.06] max-h-32 overflow-y-auto whitespace-pre-wrap no-scrollbar">
                                {displayReasoning}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="prose prose-sm dark:prose-invert max-w-none text-[12.5px]">
                          <ReactMarkdown remarkPlugins={[remarkGfm]} components={customMarkdownComponents}>
                            {displayContent || (msg.isStreaming ? (displayReasoning ? '' : 'Thinking...') : '')}
                          </ReactMarkdown>
                          {msg.isStreaming && (!displayReasoning || displayContent) && (
                            <span className="inline-block w-1.5 h-3.5 bg-neutral-600 dark:bg-neutral-400 ml-0.5 animate-pulse align-middle" />
                          )}
                        </div>

                        {currentlySpeakingIdx === idx && (
                          <LiveReadingBar
                            state={speechState}
                            onPause={() => speechPlayerRef.current?.pause()}
                            onResume={() => speechPlayerRef.current?.resume()}
                            onStop={stopSpeaking}
                            compact
                          />
                        )}

                        {msg.isStreaming && ttsSupported && displayContent && currentlySpeakingIdx !== idx && (
                          <div className="mt-2 flex items-center gap-1 text-[10px] text-neutral-400">
                            <button
                              type="button"
                              onClick={() => speakMessage(displayContent, idx, true)}
                              className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-1 hover:text-neutral-600 dark:hover:text-neutral-400"
                              title="Read aloud live while streaming"
                            >
                              <Volume2 size={10} />
                              <span>Read live</span>
                            </button>
                          </div>
                        )}

                        {/* Interactive AiVerze Specs Tags */}
                        {referenced.length > 0 && !msg.isStreaming && (
                          <div className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-white/[0.06] flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                              Specs:
                            </span>
                            {referenced.map((item) => (
                              <button
                                key={item.name}
                                onClick={() => onEntrySelect?.(item.name)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50 dark:bg-[#121212] text-[10.5px] font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-500/40 hover:text-neutral-600 dark:hover:text-neutral-400 transition-colors cursor-pointer"
                              >
                                <EntryLogo entry={item} size={18} />
                                <span>{item.name}</span>
                                <span className="opacity-50 text-[9px]">↗</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Copy / Speak actions */}
                        {!msg.isStreaming && (displayContent || msg.content) && (
                          <div className="mt-2 flex items-center justify-between text-[10px] text-neutral-400">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(displayContent || msg.content);
                                  setCopiedIndex(idx);
                                  setTimeout(() => setCopiedIndex(null), 2000);
                                }}
                                className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-0.5"
                                title="Copy"
                              >
                                {copiedIndex === idx ? <Check size={10} className="text-neutral-600 dark:text-neutral-400" /> : <Copy size={10} />}
                                <span>{copiedIndex === idx ? 'Copied' : 'Copy'}</span>
                              </button>

                              <button
                                onClick={() => speakMessage(displayContent || msg.content, idx, false)}
                                className={`p-1 rounded transition-colors cursor-pointer flex items-center gap-0.5 ${
                                  currentlySpeakingIdx === idx ? 'text-neutral-600 dark:text-neutral-400' : 'hover:bg-neutral-100 dark:hover:bg-white/10'
                                }`}
                              >
                                {currentlySpeakingIdx === idx ? <VolumeX size={10} /> : <Volume2 size={10} />}
                                <span>{currentlySpeakingIdx === idx ? 'Stop' : 'Listen'}</span>
                              </button>
                            </div>

                            {msg.modelUsed && (
                              <span className="font-mono text-[9px] opacity-40">
                                {msg.modelUsed.split('/').pop()}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} className="h-1 shrink-0" />
          </div>

          {/* Mini Input Box */}
          <div className="p-2.5 border-t border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/90 dark:bg-[#0a0a0a]/90 backdrop-blur-xl shrink-0">
            <div className="relative flex items-end gap-1.5 rounded-xl border border-neutral-200 dark:border-white/[0.1] px-2.5 py-1.5 bg-white dark:bg-[#191919] focus-within:border-neutral-500 dark:focus-within:border-neutral-400 transition-colors">
              <textarea aria-label="Message Vox"
                ref={miniTextareaRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 90) + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={isListening ? 'Listening...' : 'Message Vox…'}
                className="flex-1 bg-transparent outline-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 resize-none max-h-24 py-1 leading-relaxed no-scrollbar"
                disabled={isStreaming}
              />

              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-white'
                  }`}
                  title="Voice dictation"
                >
                  {isListening ? <MicOff size={13} /> : <Mic size={13} />}
                </button>
              )}

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="p-1.5 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
                >
                  <Square size={11} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!input.trim()}
                  className={`p-1.5 rounded-lg flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    input.trim()
                      ? 'bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200'
                      : 'text-neutral-400 bg-neutral-100 dark:bg-white/5 opacity-40 cursor-not-allowed'
                  }`}
                  title="Send"
                >
                  <Send size={13} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Dialog: Confirm Clear All Conversations ─────────────────────── */}
      {confirmClearAllOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-[fadeIn_0.15s_ease-out]">
          <div className="relative w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200/90 dark:border-white/[0.08] shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-500 dark:text-rose-400 shrink-0 border border-rose-500/20">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                  Clear All Conversations?
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {currentUserKey
                    ? 'This will permanently delete all your stored chat history from your account database.'
                    : 'This will permanently remove all chat sessions stored on this device.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setConfirmClearAllOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium border border-neutral-200 dark:border-white/[0.1] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearAllUserChats}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-xs"
              >
                Clear all chats
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
