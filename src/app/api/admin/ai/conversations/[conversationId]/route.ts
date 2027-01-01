import {
  adminAccessResponse,
  requireAdmin,
} from "@/lib/admin/require-admin";
import {
  getAdminConversationPage,
  parseAdminPage,
} from "@/lib/admin/data-access";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ conversationId: string }> },
) {
  try {
    await requireAdmin();
  } catch (error) {
    const response = adminAccessResponse(error);
    if (response) return response;
    throw error;
  }

  const { conversationId } = await context.params;
  if (!uuidPattern.test(conversationId)) {
    return Response.json({ error: "Conversation ID is invalid." }, { status: 400 });
  }

  const page = parseAdminPage(new URL(request.url).searchParams.get("page"));
  try {
    const result = await getAdminConversationPage(conversationId, page);
    if (!result.found) {
      return Response.json({ error: "Conversation not found." }, { status: 404 });
    }
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const response = adminAccessResponse(error);
    if (response) return response;
    throw error;
  }
}
