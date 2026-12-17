function escapeHtml(value) {
    return value.replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function detail(label, value, monospace = false) {
    const font = monospace ? "font-family:Consolas,monospace;font-size:13px" : "font-size:14px";
    return `<tr>
        <td valign="top" style="width:36%;padding:7px 10px 7px 0;color:#586982;font-size:14px;line-height:21px">${label}</td>
        <td valign="top" style="padding:7px 0;color:#192943;font-weight:600;line-height:21px;word-break:break-word;overflow-wrap:anywhere;${font}">${escapeHtml(value)}</td>
    </tr>`;
}

export function renderAlertEmail(view, occurredAt, alertsUrl) {
    const { style, event, title, message, stage, hint, timeLabel, id } = view;
    const date = occurredAt.toLocaleString("en-GB", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
        second: "2-digit", timeZone: "UTC"
    }) + " UTC";
    const subject = `[VaaniTube] ${style.label} · ${title} (${stage})`;
    const text = [
        `${style.label} · ${event}`, title, "", message, "",
        "Environment  " + stage, timeLabel + "  " + date
    ];
    if (id) text.push("Incident ID  " + id);
    if (hint) text.push("", hint);
    text.push("", alertsUrl ? "Open alerts  " + alertsUrl : "VaaniTube Admin Console → Alerts");

    // Inline styles keep the email readable in clients that discard the head.
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(subject)}</title>
  <style>
    @media only screen and (max-width: 520px) {
      .outer { padding: 22px 12px !important }
      .panel { padding: 24px 20px !important }
      .brand { font-size: 19px !important }
      .category { font-size: 12px !important }
      .heading { font-size: 25px !important; line-height: 32px !important }
      .metadata { padding: 10px 14px !important }
      .metadata td { display: block !important; width: auto !important; padding: 0 !important }
      .metadata td:first-child { padding-top: 8px !important; font-size: 12px !important }
      .metadata td:last-child { padding-bottom: 8px !important }
      .action { width: 100% !important }
    }
  </style>
</head>
<body style="margin:0;background:#f1f5fb;color:#14233d;font-family:Arial,Helvetica,sans-serif">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(event + " · " + message.slice(0, 120))}</div>
  <table width="100%" role="presentation" cellpadding="0" cellspacing="0" bgcolor="#f1f5fb">
    <tr><td class="outer" align="center" style="padding:42px 16px">
      <!--[if mso]><table width="600" role="presentation"><tr><td><![endif]-->
      <table width="100%" role="presentation" cellpadding="0" cellspacing="0" style="max-width:600px;table-layout:fixed;font-family:Arial,Helvetica,sans-serif">
        <tr><td style="padding:0 4px 22px">
          <table width="100%" role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td width="34" height="34" align="center" bgcolor="#175de1" style="border-radius:10px;color:#ffffff;font-size:17px;line-height:34px" aria-hidden="true">&#9654;</td>
            <td class="brand" style="padding-left:10px;font-size:22px;font-weight:700;letter-spacing:-.8px;color:#12213a">VaaniTube</td>
            <td class="category" align="right" style="font-size:14px;color:#586982">Platform monitoring</td>
          </tr></table>
        </td></tr>
        <tr><td bgcolor="#ffffff" style="border:1px solid #dfe6f0;border-top:5px solid ${style.accent};border-radius:16px">
          <table width="100%" role="presentation" cellpadding="0" cellspacing="0" style="table-layout:fixed">
            <tr><td class="panel" style="padding:34px 38px 36px;word-break:break-word;overflow-wrap:anywhere">
              <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                <td bgcolor="${style.tint}" style="padding:6px 11px;border-radius:20px;font-size:13px;font-weight:700;color:${style.ink}">&#9679;&nbsp; ${style.label}</td>
                <td style="padding-left:12px;font-size:14px;color:#586982">${event}</td>
              </tr></table>
              <h1 class="heading" style="margin:22px 0 10px;font-size:30px;line-height:38px;letter-spacing:-.9px;font-weight:700;color:#10213d">${escapeHtml(title)}</h1>
              <p style="margin:0 0 24px;font-size:16px;line-height:25px;color:#43546d">${escapeHtml(message).replace(/\r?\n/g, "<br>")}</p>
              <table width="100%" role="presentation" cellpadding="0" cellspacing="0" bgcolor="#f5f8fc" style="border-radius:12px;table-layout:fixed">
                <tr><td class="metadata" style="padding:12px 20px">
                  <table width="100%" role="presentation" cellpadding="0" cellspacing="0" style="table-layout:fixed">
                    ${detail("Environment", stage)}
                    ${detail(timeLabel, date)}
                    ${id ? detail("Incident ID", id, true) : ""}
                  </table>
                </td></tr>
              </table>
              ${hint ? `<p style="margin:22px 0 0;color:#43546d;font-size:14px;line-height:22px">${escapeHtml(hint)}</p>` : ""}
              <div style="height:24px;line-height:24px">&nbsp;</div>
              ${alertsUrl ? `<table role="presentation" class="action" cellpadding="0" cellspacing="0">
                <tr><td align="center" bgcolor="#175de1" style="border-radius:10px;mso-padding-alt:14px 24px">
                  <a href="${escapeHtml(alertsUrl)}" style="display:block;padding:14px 24px;color:#ffffff;font-size:15px;line-height:20px;font-weight:700;text-decoration:none">Open alerts &nbsp;&#8594;</a>
                </td></tr>
              </table>` : '<p style="margin:0;font-size:14px;color:#43546d">VaaniTube Admin Console &rarr; Alerts</p>'}
            </td></tr>
          </table>
        </td></tr>
        <tr><td align="center" style="padding:22px 12px 0;color:#65738a;font-size:12px;line-height:19px">
          VaaniTube &nbsp;&middot;&nbsp; Automated notification for administrators
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;

    return { subject, text: text.join("\n"), html };
}
