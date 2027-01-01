import "server-only";

import { io } from "next/cache";
import type { User } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/admin/require-admin";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import type { Json } from "@/lib/supabase/database.types";

export const ADMIN_PAGE_SIZE = 25;
const MAX_PAGE = 10_000;
const signedPhotoLifetimeSeconds = 300;

const projectStatuses = [
  "consultation",
  "submitted",
  "under_review",
  "active",
  "completed",
  "cancelled",
] as const;

const reviewStatuses = ["pending", "approved", "rejected"] as const;

export const AI_USAGE_FIELD_ALLOWLIST = [
  "model",
  "status",
  "created_at",
  "updated_at",
  "latency_ms",
  "processing_time_ms",
  "input_tokens",
  "output_tokens",
  "total_tokens",
  "prompt_tokens",
  "completion_tokens",
] as const;

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

function parseAIMessageRole(value: unknown): "user" | "assistant" {
  if (value === "user" || value === "assistant") {
    return value;
  }
  throw new Error("An AI conversation message has an invalid format.");
}

export type AdminPage<T> = {
  rows: T[];
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
};

export type CustomerRow = {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
  projectCount: number;
  consultationCount: number;
};

export type ConsultationRow = {
  id: string;
  customerId: string;
  customerEmail: string;
  customerName: string | null;
  serviceName: string;
  offerName: string;
  state: string;
  revision: number;
  savedAt: string;
  updatedAt: string;
};

export type ProjectRow = {
  id: string;
  customerId: string;
  customerEmail: string;
  customerName: string | null;
  serviceName: string;
  offerName: string;
  status: string;
  createdAt: string;
  submittedAt: string | null;
  isLegacyConsultation: boolean;
};

export type ProjectHistoryRow = {
  project_id: string;
  from_status: string | null;
  to_status: string;
  actor_type: string;
  changed_at: string;
};

export type ReviewRow = {
  id: string;
  customerId: string;
  customerEmail: string;
  authorName: string;
  body: string;
  links: string[];
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  projectId: string;
  projectLabel: string;
  projectStatus: string;
  photoUrls: string[];
};

export type AIConversationRow = {
  id: string;
  title: string;
  updatedAt: string | null;
};

export type AIUsageRow = Record<string, unknown>;

export type AdminOverview = {
  customers: number;
  activeConsultations: number;
  projectsByStatus: Record<(typeof projectStatuses)[number], number>;
  reviewsByStatus: Record<(typeof reviewStatuses)[number], number>;
  aiConversations: number;
  aiMessages: number;
  aiUsageRecords: number;
  recent: Array<{
    id: string;
    label: string;
    detail: string;
    href: string;
    createdAt: string;
  }>;
};

export function parseAdminPage(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return 1;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return 1;
  }
  return Math.min(parsed, MAX_PAGE);
}

export function getAdminPageRange(page: number): {
  from: number;
  to: number;
} {
  const boundedPage = Number.isSafeInteger(page)
    ? Math.max(1, Math.min(page, MAX_PAGE))
    : 1;
  const from = (boundedPage - 1) * ADMIN_PAGE_SIZE;
  return { from, to: from + ADMIN_PAGE_SIZE - 1 };
}

function boundedPage(page: number): number {
  return Number.isSafeInteger(page) ? Math.max(1, Math.min(page, MAX_PAGE)) : 1;
}

function createPage<T>(
  rows: T[],
  page: number,
  total: number,
): AdminPage<T> {
  return {
    rows,
    page,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    pageSize: ADMIN_PAGE_SIZE,
    total,
  };
}

function assertQuery<T extends { message: string }>(
  error: T | null,
  message: string,
): asserts error is null {
  if (error) {
    throw new Error(message, { cause: error });
  }
}

async function requireServiceClient(): Promise<{
  user: User;
  service: ServiceClient;
}> {
  await io();
  const { user } = await requireAdmin();
  return { user, service: createServiceRoleClient() };
}

type Identity = {
  displayName: string | null;
  email: string;
};

async function getIdentityMap(
  service: ServiceClient,
  userIds: string[],
): Promise<Map<string, Identity>> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) {
    return new Map();
  }

  const [{ data: profiles, error: profileError }, authResults] =
    await Promise.all([
      service.from("profiles").select("id, display_name").in("id", ids),
      Promise.all(ids.map((id) => service.auth.admin.getUserById(id))),
    ]);
  assertQuery(profileError, "Customer profiles could not be loaded.");

  const profileById = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile.display_name]),
  );
  const identityById = new Map<string, Identity>();
  authResults.forEach((result) => {
    assertQuery(result.error, "Customer identities could not be loaded.");
    const user = result.data.user;
    identityById.set(user.id, {
      displayName: profileById.get(user.id) ?? null,
      email: user.email ?? "",
    });
  });
  return identityById;
}

async function countCustomerRows(
  service: ServiceClient,
  table: "projects" | "consultation_drafts",
  customerId: string,
): Promise<number> {
  const result =
    table === "projects"
      ? await service
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("customer_id", customerId)
      : await service
          .from("consultation_drafts")
          .select("id", { count: "exact", head: true })
          .eq("customer_id", customerId);
  assertQuery(result.error, "Related customer records could not be counted.");
  return result.count ?? 0;
}

export async function getAdminCustomers(
  requestedPage: number,
  search: string,
): Promise<AdminPage<CustomerRow>> {
  const { service } = await requireServiceClient();
  const page = boundedPage(requestedPage);
  const { data, error } = await service.auth.admin.listUsers({
    page,
    perPage: ADMIN_PAGE_SIZE,
  });
  assertQuery(error, "Customer accounts could not be loaded.");
  const total = data.total;

  const users = data.users;
  const ids = users.map((user) => user.id);
  const { data: profiles, error: profileError } =
    ids.length > 0
      ? await service.from("profiles").select("id, display_name").in("id", ids)
      : { data: [], error: null };
  assertQuery(profileError, "Customer profiles could not be loaded.");
  const profileById = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile.display_name]),
  );

  const customers = await Promise.all(
    users.map(async (user): Promise<CustomerRow> => {
      const [projectCount, consultationCount] = await Promise.all([
        countCustomerRows(service, "projects", user.id),
        countCustomerRows(service, "consultation_drafts", user.id),
      ]);
      return {
        id: user.id,
        email: user.email ?? "",
        displayName: profileById.get(user.id) ?? null,
        createdAt: user.created_at,
        projectCount,
        consultationCount,
      };
    }),
  );
  const normalizedSearch = search.trim().slice(0, 120).toLocaleLowerCase();
  const rows = normalizedSearch
    ? customers.filter((customer) =>
        `${customer.email} ${customer.displayName ?? ""}`
          .toLocaleLowerCase()
          .includes(normalizedSearch),
      )
    : customers;

  return createPage(rows, page, total);
}

export async function getAdminConsultations(
  requestedPage: number,
): Promise<AdminPage<ConsultationRow>> {
  const { service } = await requireServiceClient();
  const page = boundedPage(requestedPage);
  const { from, to } = getAdminPageRange(page);
  const { data, error, count } = await service
    .from("consultation_drafts")
    .select(
      "id, customer_id, service_name_snapshot, offer_name_snapshot, state, revision, saved_at, updated_at",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .range(from, to);
  assertQuery(error, "Saved consultations could not be loaded.");

  const drafts = data ?? [];
  const identities = await getIdentityMap(
    service,
    drafts.map((draft) => draft.customer_id),
  );
  return createPage(
    drafts.map((draft) => {
      const identity = identities.get(draft.customer_id);
      return {
        id: draft.id,
        customerId: draft.customer_id,
        customerEmail: identity?.email ?? "",
        customerName: identity?.displayName ?? null,
        serviceName: draft.service_name_snapshot,
        offerName: draft.offer_name_snapshot,
        state: draft.state,
        revision: draft.revision,
        savedAt: draft.saved_at,
        updatedAt: draft.updated_at,
      };
    }),
    page,
    count ?? 0,
  );
}

export async function getAdminConsultation(
  draftId: string,
): Promise<ConsultationRow | null> {
  const { service } = await requireServiceClient();
  const { data, error } = await service
    .from("consultation_drafts")
    .select(
      "id, customer_id, service_name_snapshot, offer_name_snapshot, state, revision, saved_at, updated_at",
    )
    .eq("id", draftId)
    .maybeSingle();
  assertQuery(error, "Saved consultation could not be loaded.");
  if (!data) {
    return null;
  }

  const identity = (await getIdentityMap(service, [data.customer_id])).get(
    data.customer_id,
  );
  return {
    id: data.id,
    customerId: data.customer_id,
    customerEmail: identity?.email ?? "",
    customerName: identity?.displayName ?? null,
    serviceName: data.service_name_snapshot,
    offerName: data.offer_name_snapshot,
    state: data.state,
    revision: data.revision,
    savedAt: data.saved_at,
    updatedAt: data.updated_at,
  };
}

function mapProject(
  project: {
    id: string;
    customer_id: string;
    service_name_snapshot: string;
    offer_name_snapshot: string;
    status: string;
    created_at: string;
    submitted_at: string | null;
  },
  identity: Identity | undefined,
): ProjectRow {
  return {
    id: project.id,
    customerId: project.customer_id,
    customerEmail: identity?.email ?? "",
    customerName: identity?.displayName ?? null,
    serviceName: project.service_name_snapshot,
    offerName: project.offer_name_snapshot,
    status: project.status,
    createdAt: project.created_at,
    submittedAt: project.submitted_at,
    isLegacyConsultation: project.status === "consultation",
  };
}

export async function getAdminProjects(
  requestedPage: number,
  statusFilter: string | null = null,
): Promise<AdminPage<ProjectRow>> {
  const { service } = await requireServiceClient();
  const page = boundedPage(requestedPage);
  const { from, to } = getAdminPageRange(page);
  const query = service
    .from("projects")
    .select(
      "id, customer_id, service_name_snapshot, offer_name_snapshot, status, created_at, submitted_at",
      { count: "exact" },
    );
  if (projectStatuses.includes(statusFilter as (typeof projectStatuses)[number])) {
    query.eq("status", statusFilter as (typeof projectStatuses)[number]);
  }
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);
  assertQuery(error, "Projects could not be loaded.");

  const projects = data ?? [];
  const identities = await getIdentityMap(
    service,
    projects.map((project) => project.customer_id),
  );
  return createPage(
    projects.map((project) =>
      mapProject(project, identities.get(project.customer_id)),
    ),
    page,
    count ?? 0,
  );
}

export async function getAdminProject(projectId: string): Promise<{
  project: ProjectRow;
  history: ProjectHistoryRow[];
} | null> {
  const { service } = await requireServiceClient();
  const { data, error } = await service
    .from("projects")
    .select(
      "id, customer_id, service_name_snapshot, offer_name_snapshot, status, created_at, submitted_at",
    )
    .eq("id", projectId)
    .maybeSingle();
  assertQuery(error, "Project could not be loaded.");
  if (!data) {
    return null;
  }

  const [{ data: history, error: historyError }, identities] =
    await Promise.all([
      service
        .from("project_status_history")
        .select("project_id, from_status, to_status, actor_type, changed_at")
        .eq("project_id", projectId)
        .order("changed_at", { ascending: true }),
      getIdentityMap(service, [data.customer_id]),
    ]);
  assertQuery(historyError, "Project status history could not be loaded.");
  return {
    project: mapProject(data, identities.get(data.customer_id)),
    history: history ?? [],
  };
}

export async function getAdminReviewCounts(): Promise<
  Record<(typeof reviewStatuses)[number], number>
> {
  const { service } = await requireServiceClient();
  const counts = await Promise.all(
    reviewStatuses.map(async (status) => {
      const { count, error } = await service
        .from("customer_reviews")
        .select("id", { count: "exact", head: true })
        .eq("status", status);
      assertQuery(error, "Review totals could not be loaded.");
      return [status, count ?? 0] as const;
    }),
  );
  return Object.fromEntries(counts) as Record<
    (typeof reviewStatuses)[number],
    number
  >;
}

export async function getAdminReviews(
  requestedPage: number,
  statusFilter: string | null = null,
): Promise<AdminPage<ReviewRow>> {
  const { service } = await requireServiceClient();
  const page = boundedPage(requestedPage);
  const { from, to } = getAdminPageRange(page);
  const query = service
    .from("customer_reviews")
    .select(
      "id, customer_id, project_id, author_name, body, links, photo_paths, status, created_at",
      { count: "exact" },
    );
  if (reviewStatuses.includes(statusFilter as (typeof reviewStatuses)[number])) {
    query.eq("status", statusFilter as (typeof reviewStatuses)[number]);
  }
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);
  assertQuery(error, "Customer reviews could not be loaded.");

  const reviews = data ?? [];
  const [{ data: projects, error: projectError }, identities] =
    await Promise.all([
      service
        .from("projects")
        .select("id, service_name_snapshot, offer_name_snapshot, status")
        .in(
          "id",
          [...new Set(reviews.map((review) => review.project_id))],
        ),
      getIdentityMap(
        service,
        reviews.map((review) => review.customer_id),
      ),
    ]);
  assertQuery(projectError, "Reviewed project details could not be loaded.");
  const projectById = new Map((projects ?? []).map((project) => [project.id, project]));

  const rows = await Promise.all(
    reviews.map(async (review): Promise<ReviewRow> => {
      const urls = await Promise.all(
        review.photo_paths.map(async (path) => {
          const { data: signed, error: signingError } = await service.storage
            .from("customer-review-photos")
            .createSignedUrl(path, signedPhotoLifetimeSeconds);
          assertQuery(signingError, "Private review photos could not be signed.");
          if (!signed?.signedUrl) {
            throw new Error("Private review photo signing returned no URL.");
          }
          return signed.signedUrl;
        }),
      );
      const project = projectById.get(review.project_id);
      const identity = identities.get(review.customer_id);
      return {
        id: review.id,
        customerId: review.customer_id,
        customerEmail: identity?.email ?? "",
        authorName: review.author_name,
        body: review.body,
        links: review.links,
        status: review.status,
        createdAt: review.created_at,
        projectId: review.project_id,
        projectLabel: project
          ? `${project.service_name_snapshot} / ${project.offer_name_snapshot}`
          : "Project details unavailable",
        projectStatus: project?.status ?? "unknown",
        photoUrls: urls,
      };
    }),
  );
  return createPage(rows, page, count ?? 0);
}

function parseAIUsageRows(value: Json): AIUsageRow[] {
  if (!Array.isArray(value)) {
    throw new Error("AI usage records could not be loaded.");
  }
  return value.map((row) => {
    if (typeof row !== "object" || row === null || Array.isArray(row)) {
      throw new Error("An AI usage record has an invalid format.");
    }
    return row;
  });
}

async function getAIUsagePage(
  service: ServiceClient,
  limit: number,
  offset: number,
): Promise<{ rows: AIUsageRow[]; total: number }> {
  const { data, error } = await service.rpc("admin_ai_usage_page", {
    p_limit: limit,
    p_offset: offset,
  });
  assertQuery(error, "AI usage records could not be loaded.");
  const result = data?.[0];
  if (
    !result ||
    !Number.isSafeInteger(result.total_count) ||
    result.total_count < 0
  ) {
    throw new Error("AI usage totals returned an invalid format.");
  }
  return {
    rows: parseAIUsageRows(result.usage_rows),
    total: result.total_count,
  };
}

async function getAIConversationCounts(service: ServiceClient) {
  const [conversations, messages, usage] = await Promise.all([
    service.from("ai_conversations").select("id", { count: "exact", head: true }),
    service.from("ai_messages").select("id", { count: "exact", head: true }),
    getAIUsagePage(service, 0, 0),
  ]);
  assertQuery(conversations.error, "AI conversation totals could not be loaded.");
  assertQuery(messages.error, "AI message totals could not be loaded.");
  return {
    conversations: conversations.count ?? 0,
    messages: messages.count ?? 0,
    usage: usage.total,
  };
}

export async function getAdminAI(
  requestedPage: number,
): Promise<{
  conversations: AdminPage<AIConversationRow>;
  usage: AdminPage<AIUsageRow>;
  messages: number;
}> {
  const { service } = await requireServiceClient();
  const page = boundedPage(requestedPage);
  const { from, to } = getAdminPageRange(page);
  const [conversationResult, usageResult, messageCount] = await Promise.all([
    service
      .from("ai_conversations")
      .select("id, title, updated_at", { count: "exact" })
      .order("updated_at", { ascending: false })
      .range(from, to),
    getAIUsagePage(service, ADMIN_PAGE_SIZE, from),
    service.from("ai_messages").select("id", { count: "exact", head: true }),
  ]);
  assertQuery(
    conversationResult.error,
    "AI conversations could not be loaded.",
  );
  assertQuery(messageCount.error, "AI message totals could not be loaded.");

  const conversations = (conversationResult.data ?? []).map((value) => {
    return {
      id: value.id,
      title: typeof value.title === "string" ? value.title : "Untitled conversation",
      updatedAt: typeof value.updated_at === "string" ? value.updated_at : null,
    };
  });
  return {
    conversations: createPage(
      conversations,
      page,
      conversationResult.count ?? 0,
    ),
    usage: createPage(
      usageResult.rows,
      page,
      usageResult.total,
    ),
    messages: messageCount.count ?? 0,
  };
}

export async function getAdminConversationPage(
  conversationId: string,
  requestedPage: number,
): Promise<{
  found: boolean;
  title: string;
  updatedAt: string | null;
  messages: Array<{ id: string; role: "user" | "assistant"; content: string }>;
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
}> {
  const { user, service } = await requireServiceClient();
  const page = boundedPage(requestedPage);
  const { from, to } = getAdminPageRange(page);
  const [{ data: conversation, error: conversationError }, messageResult] =
    await Promise.all([
      service
        .from("ai_conversations")
        .select("id, title, updated_at")
        .eq("id", conversationId)
        .maybeSingle(),
      service
        .from("ai_messages")
        .select("id, conversation_id, role, content, created_at", { count: "exact" })
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
        .range(from, to),
    ]);
  assertQuery(conversationError, "AI conversation could not be loaded.");
  assertQuery(messageResult.error, "AI conversation messages could not be loaded.");
  if (!conversation) {
    return {
      found: false,
      title: "Conversation unavailable",
      updatedAt: null,
      messages: [],
      page,
      pageCount: 1,
      pageSize: ADMIN_PAGE_SIZE,
      total: 0,
    };
  }

  const messages = (messageResult.data ?? []).map((value) => {
    const message = value as Record<string, unknown>;
    if (
      typeof message.id !== "string" ||
      (message.role !== "user" && message.role !== "assistant") ||
      typeof message.content !== "string"
    ) {
      throw new Error("An AI conversation message has an invalid format.");
    }
    return {
      id: message.id,
      role: parseAIMessageRole(message.role),
      content: message.content,
    };
  });

  const { error: activityError } = await service
    .from("admin_activity_log")
    .insert({
      actor_user_id: user.id,
      action: "view_transcript",
      resource_type: "ai_conversation",
      resource_id: conversationId,
      metadata: {},
    });
  assertQuery(activityError, "AI transcript access could not be audited.");

  return {
    found: true,
    title:
      typeof conversation.title === "string"
        ? conversation.title
        : "Untitled conversation",
    updatedAt:
      typeof conversation.updated_at === "string"
        ? conversation.updated_at
        : null,
    messages,
    page,
    pageCount: Math.max(
      1,
      Math.ceil((messageResult.count ?? 0) / ADMIN_PAGE_SIZE),
    ),
    pageSize: ADMIN_PAGE_SIZE,
    total: messageResult.count ?? 0,
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const { service } = await requireServiceClient();
  const [customerResult, draftResult, projectCounts, reviewCounts, aiCounts] =
    await Promise.all([
      service.auth.admin.listUsers({ page: 1, perPage: 1 }),
      service
        .from("consultation_drafts")
        .select("id", { count: "exact", head: true })
        .eq("state", "active"),
      Promise.all(
        projectStatuses.map(async (status) => {
          const { count, error } = await service
            .from("projects")
            .select("id", { count: "exact", head: true })
            .eq("status", status);
          assertQuery(error, "Project status totals could not be loaded.");
          return [status, count ?? 0] as const;
        }),
      ),
      getAdminReviewCounts(),
      getAIConversationCounts(service),
    ]);
  assertQuery(customerResult.error, "Customer totals could not be loaded.");
  assertQuery(draftResult.error, "Saved consultation totals could not be loaded.");

  const [recentProjects, recentDrafts, recentReviews] = await Promise.all([
    service
      .from("projects")
      .select(
        "id, customer_id, service_name_snapshot, offer_name_snapshot, status, created_at, submitted_at",
      )
      .order("created_at", { ascending: false })
      .limit(5),
    service
      .from("consultation_drafts")
      .select("id, customer_id, service_name_snapshot, offer_name_snapshot, updated_at")
      .order("updated_at", { ascending: false })
      .limit(5),
    service
      .from("customer_reviews")
      .select("id, author_name, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);
  assertQuery(recentProjects.error, "Recent projects could not be loaded.");
  assertQuery(recentDrafts.error, "Recent consultations could not be loaded.");
  assertQuery(recentReviews.error, "Recent reviews could not be loaded.");

  const projectRows = recentProjects.data ?? [];
  const draftRows = recentDrafts.data ?? [];
  const recent = [
    ...projectRows.map((project) => ({
      id: project.id,
      label:
        project.status === "consultation"
          ? "Legacy consultation project"
          : "Project",
      detail: `${project.service_name_snapshot} / ${project.offer_name_snapshot} · ${project.status}`,
      href: `/admin/projects/${project.id}`,
      createdAt: project.submitted_at ?? project.created_at,
    })),
    ...draftRows.map((draft) => ({
      id: draft.id,
      label: "Saved consultation",
      detail: `${draft.service_name_snapshot} / ${draft.offer_name_snapshot}`,
      href: `/admin/consultations/${draft.id}`,
      createdAt: draft.updated_at,
    })),
    ...(recentReviews.data ?? []).map((review) => ({
      id: review.id,
      label: "Customer review",
      detail: review.author_name,
      href: `/admin/reviews#review-${review.id}`,
      createdAt: review.created_at,
    })),
  ]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 10);

  return {
    customers: customerResult.data.total,
    activeConsultations: draftResult.count ?? 0,
    projectsByStatus: Object.fromEntries(projectCounts) as AdminOverview["projectsByStatus"],
    reviewsByStatus: reviewCounts,
    aiConversations: aiCounts.conversations,
    aiMessages: aiCounts.messages,
    aiUsageRecords: aiCounts.usage,
    recent,
  };
}
