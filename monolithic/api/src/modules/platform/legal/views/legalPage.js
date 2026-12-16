const escapeHtml = text => text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

const renderLine = line => {
    const tag = /^\d+\. /.test(line) ? 'h2' : 'p';
    return `<${tag}>${escapeHtml(line)}</${tag}>`;
};

export const renderLegalPage = ({ title, content, version }) => {
    const heading = escapeHtml(title);
    const body = content.split(/\r?\n/).filter(Boolean).map(renderLine).join('\n');

    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${heading}</title>
    <style>
        body { margin: auto; max-width: 44rem; padding: 2rem 1.25rem 5rem; font: 1rem/1.7 system-ui,sans-serif; color: #292524 }
        h1, h2 { line-height: 1.25; color: #171717 }
        h2 { font-size: 1.23rem; margin-top: 2rem }
        small { color: #b91c1c; font-weight: 700 }
    </style>
</head>
<body>
    <main>
        <small>VaaniTube / ${escapeHtml(version)}</small>
        <h1>${heading}</h1>
        ${body}
    </main>
</body>
</html>`;
};
