import "server-only";
import { sendEmail } from "./mailer";
import { adminInvitationEmail } from "./templates/admin-invitation";
import { adminJoinedEmail } from "./templates/admin-joined";
import { newResponseEmail } from "./templates/new-response";

export function sendAdminInvitation(to: string, data: Parameters<typeof adminInvitationEmail>[0]) {
  return sendEmail(to, adminInvitationEmail(data));
}

export function sendAdminJoined(to: string, data: Parameters<typeof adminJoinedEmail>[0]) {
  return sendEmail(to, adminJoinedEmail(data));
}

export function sendNewResponse(to: string, data: Parameters<typeof newResponseEmail>[0]) {
  return sendEmail(to, newResponseEmail(data));
}
