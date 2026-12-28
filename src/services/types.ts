/** Contracts between the UI and whatever supplies its data. */

import type { BoardDoc, Viewport } from "@/lib/board/schema";
import type { CheckResult, HelpLevel, LessonLine, TutorTurn } from "@/lib/lesson/schema";

export type LearningMode = "learn" | "homework" | "exam";

/** "expired" keeps the name, so the person can be asked to sign in again. */
export type Session =
  | { kind: "guest" }
  | { kind: "expired"; displayName: string }
  | { kind: "learner"; id: string; displayName: string };

export interface SuggestedProblem {
  id: string;
  mode: LearningMode;
  topic: string;
  question: string;
  /** The problem as equal groups: each group holds the parts, and together they make the total. */
  picture: { groups: number; parts: string[]; total: string };
}

export interface Course {
  id: string;
  title: string;
  boardIds: string[];
}

/** For added files only the details are kept; their contents are never read or stored. */
export interface Source {
  id: string;
  name: string;
  sizeBytes: number;
  /** Sample text that comes with a demo source. */
  excerpt?: string;
  /** Sample pages that come with a mock source. */
  pages?: string[];
}

export interface Board {
  id: string;
  kind: "question" | "blank";
  question: string;
  mode: LearningMode;
  sources: Source[];
  createdAt: string;
}

export interface QuestionInput {
  question: string;
  mode: LearningMode;
  sources: Source[];
}

export interface TranscriptLine {
  id: string;
  speaker: "learner" | "tutor";
  text: string;
}

/** A lesson with known steps, so nothing has to be recognized or solved. */
export interface LessonScript {
  id: string;
  start: string;
  lines: LessonLine[];
  unclearSample: string;
  source: Source;
  reviewId: string;
}

/** A board without a script only has a preview of the lesson. */
export interface TutoringSession {
  boardId: string;
  lesson: LessonScript | null;
  transcript: TranscriptLine[];
}

export interface TutorRequest {
  lessonId: string;
  help: HelpLevel;
  /** The last line that was compared, or null at the start. */
  lineId: string | null;
  reason: { type: "help" } | { type: "checked" } | { type: "reply"; text: string };
}

export interface StepCheckRequest {
  lessonId: string;
  latex: string;
  /** Known lines already verified. */
  verified: string[];
}

export interface ReviewProblem {
  id: string;
  title: string;
  latex: string;
}

export interface Check {
  id: string;
  boardId: string;
  prompt: string;
  status: "open" | "passed" | "retry";
}

export interface ReviewItem {
  id: string;
  boardId: string;
  prompt: string;
  dueAt: string;
}

export interface Usage {
  /** null when no limit applies to this person. */
  minutesRemaining: number | null;
  isLow: boolean;
}

export interface Plan {
  id: string;
  name: string;
  summary: string;
  /** null until a price has been decided. */
  priceLabel: string | null;
}

export type ServiceErrorCode =
  | "offline"
  | "timeout"
  | "signed-out"
  | "no-minutes"
  | "invalid"
  | "storage"
  | "conflict"
  | "forbidden"
  | "not-found"
  | "unavailable";

export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  readonly retryable: boolean;
  readonly requestId: string | undefined;

  constructor(
    code: ServiceErrorCode,
    message: string,
    extras: { retryable?: boolean; requestId?: string } = {},
  ) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
    this.retryable = extras.retryable ?? false;
    this.requestId = extras.requestId;
  }
}

export interface IdentityService {
  getSession(): Promise<Session>;
  signInDemo(profile: "new" | "returning"): Promise<Session>;
  signOut(): Promise<void>;
  requestSignInCode?(email: string): Promise<{ ok: true; delivery: string }>;
  readLocalSignInCode?(email: string): Promise<string>;
  verifySignIn?(
    email: string,
    code: string,
  ): Promise<{ session: Session; previousKey: string; nextKey: string }>;
}

export interface CourseService {
  getSuggestedProblem(): Promise<SuggestedProblem>;
  list(): Promise<Course[]>;
  create?(title: string): Promise<Course>;
  rename?(id: string, title: string): Promise<Course>;
}

export interface BoardService {
  createFromQuestion(input: QuestionInput): Promise<Board>;
  createBlank(): Promise<Board>;
  get(id: string): Promise<Board | null>;
  /** Every board this person can open, newest first. */
  list(): Promise<Board[]>;
  /** The board a returning learner can pick up again. */
  getResumable(): Promise<Board | null>;
  rename?(id: string, question: string): Promise<Board>;
  remove?(id: string): Promise<void>;
  assignCourse?(id: string, courseId: string | null): Promise<Board>;
  claim?(id: string): Promise<Board>;
}

export interface StoredBoard {
  doc: BoardDoc;
  /** null when this device has no saved copy yet. */
  storedRevision: number | null;
  viewport: Viewport | null;
}

export interface DocumentSnapshot {
  docs: unknown[];
  viewports: unknown[];
}

/** Editable board contents, kept on this device. */
export interface DocumentService {
  load(board: Board): Promise<StoredBoard>;
  /** Fails with "conflict" when the saved copy is not the revision this one started from. */
  save(doc: BoardDoc, storedRevision: number | null): Promise<void>;
  saveViewport(boardId: string, viewport: Viewport): Promise<void>;
  /** Removes everything and returns it so the removal can be undone. */
  takeAll(): Promise<DocumentSnapshot>;
  restoreAll(snapshot: DocumentSnapshot): Promise<void>;
}

export interface SourceService {
  attach(file: Pick<File, "name" | "size">): Promise<Source>;
}

export interface TutoringService {
  open(boardId: string): Promise<TutoringSession>;
  /** What the tutor says and draws next. The caller plays it and can stop it. */
  respond(request: TutorRequest): Promise<TutorTurn>;
}

export interface CheckService {
  listForBoard(boardId: string): Promise<Check[]>;
  checkStep(request: StepCheckRequest): Promise<CheckResult>;
}

export interface ReviewService {
  listDue(): Promise<ReviewItem[]>;
  get(id: string): Promise<ReviewProblem | null>;
  getHint(id: string): Promise<string>;
  /** The answer is only compared here, when it is submitted. */
  submit(id: string, answer: string): Promise<CheckResult>;
}

export interface UsageService {
  get(): Promise<Usage>;
}

export interface BillingService {
  listPlans(): Promise<Plan[]>;
}

export interface ConnectionService {
  get(): Promise<"online" | "offline">;
}

/** Switches the demo state. A real product has no equivalent; remove it with the Demo bar. */
export interface DemoService {
  listStates(): { id: string; label: string }[];
  select(id: string): void;
}

export interface Services {
  identity: IdentityService;
  courses: CourseService;
  boards: BoardService;
  documents: DocumentService;
  sources: SourceService;
  tutoring: TutoringService;
  checks: CheckService;
  review: ReviewService;
  usage: UsageService;
  billing: BillingService;
  connection: ConnectionService;
  demo: DemoService;
}
