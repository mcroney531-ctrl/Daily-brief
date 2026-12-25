import type { InFlightItem } from "../inFlight.js";
import type { QuicksumPick } from "../mcp/quicksum.js";
import type { MenuSlice } from "../food.js";
import { getTodaysChores, getChoreNudgeText, DAILY_MAINTENANCE } from "../chores.js";

export interface BriefData {
  date: Date;
  inFlight: InFlightItem[];
  quicksumPicks: QuicksumPick[];
  menu: MenuSlice;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function inFlightRow(item: InFlightItem): string {
  const titleHtml = item.url
    ? `<a href="${escapeHtml(item.url)}" style="color:#090f1f; text-decoration:underline; font-weight:600;">${escapeHtml(item.title)}</a>`
    : `<span style="font-weight:600; color:#090f1f;">${escapeHtml(item.title)}</span>`;

  return `
    <tr>
      <td style="padding:10px 0; border-bottom:1px solid #e5e5e5;">
        <div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:15px; line-height:1.4;">${titleHtml}</div>
        ${item.repo ? `<div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:11px; letter-spacing:0.03em; text-transform:uppercase; color:#808080; margin-top:3px;">${escapeHtml(item.repo)}</div>` : ""}
        <div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:14px; color:#333333; line-height:1.5; margin-top:6px;">${escapeHtml(item.status)}</div>
      </td>
    </tr>`;
}

// Sourced from Claude Code's own session activity (see inFlight.ts) rather
// than a separately maintained tracker — whatever's shown here is current
// by construction, since it's built from what was actually touched, not
// from a status field someone has to remember to update.
function inFlightBody(items: InFlightItem[]): string {
  if (items.length === 0) {
    return `<div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:14px; color:#808080;">Nothing in flight — no sessions touched recently.</div>`;
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${items.map(inFlightRow).join("")}</table>`;
}

function quicksumCard(pick: QuicksumPick): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; background:#d3d9de; border-radius:12px; margin-top:12px;">
      <tr>
        <td style="padding:16px 18px;">
          <div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:15px; font-weight:700; color:#090f1f; line-height:1.35;">${escapeHtml(pick.title)}</div>
          <div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:11px; letter-spacing:0.03em; text-transform:uppercase; color:#808080; margin-top:4px;">${escapeHtml(pick.author)}</div>
          ${pick.hook ? `<div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:14px; color:#333333; line-height:1.5; margin-top:8px;">${escapeHtml(pick.hook)}</div>` : ""}
        </td>
      </tr>
    </table>`;
}

// The week's menu, as decided in Your Dietitian chat. Leads the brief, so it
// gets the full-width card treatment rather than a one-line callout.
export const MENU_UNAVAILABLE_TEXT = "Menu unavailable today — couldn't reach Food planning.";
export const MENU_EMPTY_TEXT = "Nothing planned yet this week.";

function menuBody(menu: MenuSlice): string {
  if (menu.status === "unavailable") {
    return `<div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:14px; color:#b45309;">${escapeHtml(MENU_UNAVAILABLE_TEXT)}</div>`;
  }
  if (menu.categories.length === 0) {
    return `<div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:14px; color:#808080;">${escapeHtml(MENU_EMPTY_TEXT)}</div>`;
  }

  const groups = menu.categories
    .map(
      (group) => `
    <div style="margin-top:14px;">
      <div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:11px; letter-spacing:0.08em; text-transform:uppercase; color:#090f1f; font-weight:700; margin-bottom:6px;">${escapeHtml(group.category)}</div>
      ${group.items
        .map(
          (item) =>
            `<div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:15px; color:#090f1f; line-height:1.45; padding:3px 0;">${escapeHtml(item)}</div>`
        )
        .join("")}
    </div>`
    )
    .join("");

  // Without this the list just quietly shrinks as the week gets handled,
  // which reads as things going missing rather than progress.
  const covered = menu.coveredCount
    ? `<div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:10px; letter-spacing:0.05em; color:#999999; margin-top:16px;">${menu.coveredCount} already covered</div>`
    : "";

  return `${groups}${covered}`;
}

function sectionCard(eyebrow: string, innerHtml: string): string {
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; margin-top:16px;">
    <tr>
      <td style="background:#ffffff; border:1px solid #e2e2e2; border-radius:16px; padding:20px;">
        <div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:11px; letter-spacing:0.1em; text-transform:uppercase; color:#808080; margin-bottom:8px;">${escapeHtml(eyebrow)}</div>
        ${innerHtml}
      </td>
    </tr>
  </table>`;
}

// The day's zone name plus its specific task list, matching the Weekly
// Reset grid: "One zone per day, same tasks, same day, every week."
function choreTaskList(tasks: string[]): string {
  return tasks
    .map(
      (task) =>
        `<div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:13px; color:#090f1f; line-height:1.6;">– ${escapeHtml(task)}</div>`
    )
    .join("");
}

function choreNudgeBody(zone: string, tasks: string[], dailyMaintenance: string[]): string {
  return `
    <div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:14px; color:#090f1f; line-height:1.5;">
      Don't forget, today you're cleaning the <strong>${escapeHtml(zone)}</strong>:
    </div>
    <div style="margin-top:6px;">${choreTaskList(tasks)}</div>
    <div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:10px; letter-spacing:0.08em; text-transform:uppercase; color:#666666; margin-top:12px;">Daily Maintenance</div>
    <div style="margin-top:4px;">${choreTaskList(dailyMaintenance)}</div>`;
}

const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g;

// Plain-text capture, so the only markup this needs to add back is turning
// bare URLs into clickable links and line breaks into <br> — no other
// formatting is inferred.
function linkifyAndBreak(text: string): string {
  return escapeHtml(text)
    .split("\n")
    .map((line) => line.replace(URL_PATTERN, (url) => `<a href="${url}" style="color:#090f1f; text-decoration:underline;">${url}</a>`))
    .join("<br>");
}

// A stripped-down alternate send: same header/branding as the normal brief,
// but the body is just the plain-text capture from the "This Week" artifact
// experiment — no menu, chores, or quicksum sections. Swapped in via
// getThisWeekSnapshot().active rather than replacing the normal template.
export function renderThisWeekOnlyHtml(date: Date, text: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>This Week</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alata&display=swap">
</head>
<body style="margin:0; padding:0; background:#d3d9de; font-family:'Alata',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; background:#d3d9de;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; max-width:480px; width:100%;">

          <tr>
            <td style="background:#090f1f; border-radius:16px; padding:24px 22px;">
              <div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:11px; letter-spacing:0.12em; text-transform:uppercase; color:#cccccc;">This Week</div>
              <div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:20px; font-weight:700; color:#ffffff; margin-top:6px;">${escapeHtml(formatDate(date))}</div>
            </td>
          </tr>

          <tr><td style="height:16px; line-height:16px; font-size:0;">&nbsp;</td></tr>

          <tr>
            <td style="background:#ffffff; border:1px solid #e2e2e2; border-radius:16px; padding:22px;">
              <div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:15px; color:#090f1f; line-height:1.6; white-space:normal;">${linkifyAndBreak(text)}</div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderThisWeekOnlyText(date: Date, text: string): string {
  return `This Week — ${formatDate(date)}\n\n${text}`;
}

export function renderBriefHtml(data: BriefData): string {
  const { zone, tasks } = getTodaysChores(data.date);
  const inFlightBodyHtml = inFlightBody(data.inFlight);

  const quicksumBody = data.quicksumPicks.length
    ? data.quicksumPicks.map(quicksumCard).join("")
    : `<div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:14px; color:#808080;">Reading queue is empty — add something to QuickSum.</div>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Daily Briefing</title>
<!-- Best-effort only — clients that strip <head> stylesheets (Gmail,
     mostly) fall back to the Helvetica/Arial stack declared inline on
     every element; this only helps clients that actually honor it
     (Apple Mail and a few others). -->
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alata&display=swap">
</head>
<body style="margin:0; padding:0; background:#d3d9de; font-family:'Alata',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; background:#d3d9de;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; max-width:480px; width:100%;">

          <tr>
            <td style="background:#090f1f; border-radius:16px; padding:24px 22px;">
              <div style="font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:11px; letter-spacing:0.12em; text-transform:uppercase; color:#cccccc;">Daily Briefing</div>
              <div style="font-family:'Alata',Helvetica,Arial,sans-serif; font-size:20px; font-weight:700; color:#ffffff; margin-top:6px;">${escapeHtml(formatDate(data.date))}</div>
            </td>
          </tr>

          <tr>
            <td style="padding:0 22px;">
              ${sectionCard("This Week's Menu", menuBody(data.menu))}
            </td>
          </tr>

          <tr><td style="height:16px; line-height:16px; font-size:0;">&nbsp;</td></tr>

          <tr>
            <td style="background:#ffffff; border-radius:16px 16px 0 0; padding:16px 22px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                <tr>
                  <td style="background:#d3d9de; border-radius:12px; padding:14px 16px;">
                    ${choreNudgeBody(zone, tasks, DAILY_MAINTENANCE)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Closes the white "today" block so it ends on a rounded edge
               rather than a hard seam against the gray below. -->
          <tr><td style="background:#ffffff; border-radius:0 0 16px 16px; height:16px; line-height:16px; font-size:0;">&nbsp;</td></tr>

          <tr>
            <td style="background:#d3d9de; padding:0 22px 22px;">
              ${sectionCard("Currently in Flight", inFlightBodyHtml)}
              ${sectionCard("QuickSum Picks", quicksumBody)}

              <div style="text-align:center; font-family:'DM Mono',SFMono-Regular,Consolas,monospace; font-size:10px; letter-spacing:0.05em; color:#999999; margin-top:20px;">
                One glance, then get on with the day.
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderBriefText(data: BriefData): string {
  const lines: string[] = [];
  lines.push(`Daily Briefing — ${formatDate(data.date)}`);
  lines.push("");

  lines.push("This Week's Menu");
  if (data.menu.status === "unavailable") {
    lines.push(`  ${MENU_UNAVAILABLE_TEXT}`);
  } else if (data.menu.categories.length === 0) {
    lines.push(`  ${MENU_EMPTY_TEXT}`);
  } else {
    for (const group of data.menu.categories) {
      lines.push(`  ${group.category}:`);
      for (const item of group.items) lines.push(`    - ${item}`);
    }
    if (data.menu.coveredCount) lines.push(`  (${data.menu.coveredCount} already covered)`);
  }
  lines.push("");

  lines.push(getChoreNudgeText(data.date));
  lines.push("");

  lines.push("Currently in Flight");
  if (data.inFlight.length === 0) {
    lines.push("  Nothing in flight — no sessions touched recently.");
  } else {
    for (const item of data.inFlight) {
      lines.push(`  - ${item.title}${item.repo ? ` (${item.repo})` : ""}`);
      lines.push(`    ${item.status}`);
    }
  }
  lines.push("");

  lines.push("QuickSum Picks");
  if (data.quicksumPicks.length === 0) {
    lines.push("  Reading queue is empty — add something to QuickSum.");
  } else {
    for (const pick of data.quicksumPicks) {
      lines.push(`  - ${pick.title} — ${pick.author}`);
      if (pick.hook) lines.push(`    ${pick.hook}`);
    }
  }

  return lines.join("\n");
}
