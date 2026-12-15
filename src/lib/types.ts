export type Domain =
  | "audio"
  | "laptop_pc"
  | "camera"
  | "peripherals"
  | "mobile_handheld"
  | "display"
  | "general_gear";

export type Channel = "naver" | "youtube" | "hn" | "lemmy" | "discourse";
export type Region = "kr" | "global";
export type Medium = "video" | "text";
export type Polarity = 1 | -1;

export interface AxisDef {
  key: string;
  label: string;
  /** keyword stems (ko + en, lowercase) that put a sentence on this axis */
  keys: string[];
  /** concrete parts / situations: [koLabel, ...matchers] */
  parts: [string, ...string[]][];
}

export interface ResolvedDevice {
  canonicalNameKo: string;
  canonicalNameEn: string;
  queryKo: string;
  queryEn: string;
  slug: string;
  domain: Domain;
  /** AND of OR-groups over normalized text; a document must satisfy all to count */
  matchGroups: string[][];
  fromCatalog: boolean;
}

/** One extracted fact. No source wording is kept — only lexicon labels, numbers and a URL. */
export interface Mention {
  axis: string;
  polarity: Polarity;
  weight: number;
  /** lexicon label for the issue (neg) or the praised quality (pos) */
  term: string;
  part?: string;
  duration?: string;
  hours?: number;
  tSec?: number;
}

export interface HarvestDoc {
  id: string;
  channel: Channel;
  region: Region;
  medium: Medium;
  url: string;
  sourceLabel: string;
  longTerm: boolean;
  mentions: Mention[];
}

export interface ChapterMark {
  sec: number;
  kind: "cons" | "verdict" | "axis";
  axis?: string;
}

export interface VideoMeta {
  videoId: string;
  channelName: string;
  lengthSec: number;
  viewCount: number;
  region: Region;
  sponsored: boolean;
  chapters: ChapterMark[];
  subtitleFacts: boolean;
}

export interface ChannelRun {
  channel: Channel;
  ok: boolean;
  ms: number;
  docs: number;
  note?: string;
}

export interface HarvestBundle {
  device: ResolvedDevice;
  docs: HarvestDoc[];
  videos: VideoMeta[];
  runs: ChannelRun[];
}

export interface AxisScore {
  key: string;
  label: string;
  videoScore: number;
  textScore: number;
  delta: number;
  videoN: number;
  textN: number;
}

export type Badge = "HYPE_GAP" | "VERIFIED_GEM" | "SLEEPER_HIT" | "KR_PENALTY";

export interface Testimony {
  id: string;
  axis: string;
  axisLabel: string;
  polarity: Polarity;
  medium: Medium;
  region: Region;
  context: string[];
  text: string;
  mentionCount: number;
  sources: { url: string; label: string }[];
}

export interface PlatformShare {
  channel: Channel;
  label: string;
  docs: number;
  share: number;
  pos: number;
  neu: number;
  neg: number;
}

export interface TimestampLink {
  videoId: string;
  channelName: string;
  sec: number;
  label: string;
  url: string;
}

export interface Snapshot {
  schemaVersion: 1;
  slug: string;
  device: ResolvedDevice;
  axes: { key: string; label: string }[];
  harvestedAt: string;
  durationMs: number;
  counts: {
    videos: number;
    textDocs: number;
    totalMentions: number;
    byChannel: Partial<Record<Channel, number>>;
  };
  axisScores: AxisScore[];
  videoComposite: number;
  textComposite: number;
  compositeGapScore: number;
  maxGapAxis: AxisScore;
  badges: Badge[];
  verdict: string;
  regional: {
    krScore: number;
    globalScore: number;
    diff: number;
    krN: number;
    globalN: number;
    cause: string;
    krComplaints: string[];
    globalComplaints: string[];
  };
  platforms: PlatformShare[];
  timestamps: TimestampLink[];
  testimonies: Testimony[];
  runs: ChannelRun[];
}

export interface InsufficientResult {
  device: ResolvedDevice;
  reason: string;
  validDocs: number;
  validVideos: number;
  validTexts: number;
  byChannel: Partial<Record<Channel, number>>;
  runs: ChannelRun[];
}

export interface ManifestEntry {
  slug: string;
  nameKo: string;
  nameEn: string;
  domain: Domain;
  harvestedAt: string;
  videos: number;
  textDocs: number;
  totalMentions: number;
  videoComposite: number;
  textComposite: number;
  compositeGapScore: number;
  regionalDiff: number;
  maxGapAxis: { label: string; videoScore: number; textScore: number; delta: number };
  badges: Badge[];
  verdict: string;
  mini: { label: string; video: number; text: number }[];
}

export interface Manifest {
  updatedAt: string;
  devices: ManifestEntry[];
}

export type StreamEvent =
  | { type: "resolving"; device: ResolvedDevice; ms: number }
  | { type: "kr_web_ready"; docs: number; ms: number; ok: boolean }
  | { type: "youtube_ready"; videos: number; ms: number; ok: boolean }
  | { type: "global_ready"; docs: number; ms: number; ok: boolean; channels: ChannelRun[] }
  | { type: "complete"; cached: boolean; ms: number; snapshot?: Snapshot; insufficient?: InsufficientResult; saved: boolean }
  | { type: "error"; message: string };
