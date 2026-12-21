export type IntakeSeason = "spring" | "autumn";
export type CohortStatus = "active" | "alumni" | "closed";
export type ParticipantRole = "participant" | "admin";
export type ParticipantStatus = "active" | "alumni";
export type SessionStatus = "draft" | "confirmed";

export type SessionType =
  | "lecture_workshop"
  | "co_working"
  | "company_visit"
  | "alumni_day"
  | "hackathon";

export type KnowledgeCategory =
  | "session_materials"
  | "expert_briefs"
  | "program_plan"
  | "session_summaries"
  | "general";

export type QuestionnaireType = "intake" | "feedback" | "site_review" | "custom";

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  lecture_workshop: "Lecture & workshop",
  co_working: "Co-working",
  company_visit: "Company visit",
  alumni_day: "Alumni day",
  hackathon: "Hackathon",
};

export const KNOWLEDGE_CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  session_materials: "Session materials",
  expert_briefs: "Expert briefs",
  program_plan: "Programme plan",
  session_summaries: "Session summaries",
  general: "General",
};

export type AgendaBlock = {
  start_time: string | null;
  end_time: string | null;
  label: string;
  description: string | null;
};

export type Program = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  slack_invite_url: string | null;
};

export type Cohort = {
  id: string;
  program_id: string;
  name: string;
  intake_season: IntakeSeason;
  start_date: string | null;
  expected_end_date: string | null;
  status: CohortStatus;
  slack_channel_url: string | null;
};

export type Participant = {
  id: string;
  auth_user_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  kpi_currency: string | null;
  company_name: string | null;
  company_website: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  facebook_url: string | null;
  photo_url: string | null;
  anonymised_at: string | null;
  home_cohort_id: string | null;
  role: ParticipantRole;
  status: ParticipantStatus;
  what_company_does: string | null;
  why_started: string | null;
  proud_of: string | null;
  biggest_challenge: string | null;
  good_at: string | null;
  hope_to_get_from_group: string | null;
};

export type Session = {
  id: string;
  program_id: string;
  date: string;
  session_type: SessionType;
  title: string;
  speaker_name: string | null;
  speaker_bio: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  slides_url: string | null;
  status: SessionStatus;
  agenda_blocks: AgendaBlock[];
};

export type KnowledgeHubItem = {
  id: string;
  program_id: string;
  cohort_id: string | null;
  session_id: string | null;
  category: KnowledgeCategory;
  title: string;
  drive_url: string;
  item_date: string | null;
  created_at: string;
};

export type NeedTag =
  | "intro"
  | "feedback"
  | "skill"
  | "supplier"
  | "customer"
  | "tool"
  | "decision"
  | "other";

export type NeedState = "open" | "resolved";
export type GoalOutcome = "hit" | "partly" | "missed";

export const NEED_TAG_LABELS: Record<NeedTag, string> = {
  intro: "An introduction",
  feedback: "Feedback",
  skill: "A skill",
  supplier: "A supplier",
  customer: "A customer",
  tool: "A tool",
  decision: "Help deciding",
  other: "Something else",
};

export const GOAL_OUTCOME_LABELS: Record<GoalOutcome, string> = {
  hit: "Hit it",
  partly: "Partly",
  missed: "Missed",
};

export type FocusCircleCheckin = {
  id: string;
  participant_id: string;
  session_id: string;
  look_back_notes: string | null;
  win: string | null;
  focus_next_two_weeks: string | null;
  need: string | null;
  need_tag: NeedTag | null;
  need_state: NeedState;
  committed_goal: string | null;
  previous_outcome: GoalOutcome | null;
  previous_outcome_note: string | null;
  submitted_at: string;
};

export type QuestionnaireQuestion = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "select";
  options?: string[];
};

export type Questionnaire = {
  id: string;
  program_id: string;
  title: string;
  type: QuestionnaireType;
  questions: QuestionnaireQuestion[];
  is_open: boolean;
};

export type QuestionnaireResponse = {
  id: string;
  questionnaire_id: string;
  participant_id: string;
  answers: Record<string, string>;
  submitted_at: string;
};

export type BenefitKind = "partner" | "peer";

export type Benefit = {
  id: string;
  program_id: string;
  cohort_id: string | null;
  offered_by_participant_id: string | null;
  kind: BenefitKind;
  partner_name: string;
  partner_url: string | null;
  logo_url: string | null;
  title: string;
  description: string | null;
  discount_code: string | null;
  redeem_url: string | null;
  valid_from: string | null;
  valid_until: string | null;
  is_published: boolean;
};

export type AttendanceState = "present" | "excused" | "missed";

export type SessionAttendance = {
  session_id: string;
  participant_id: string;
  state: AttendanceState;
  note: string | null;
  recorded_at: string;
  recorded_by: string | null;
};
