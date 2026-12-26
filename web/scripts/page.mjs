/** `text` with the only occurrence of `from` replaced. */
export function replaceOnce(text, from, to) {
  if (text.split(from).length !== 2) throw new Error(`the page should have exactly one: ${from}`);
  return text.replace(from, () => to);
}

// For some seconds after a deployment, Cloudflare may serve the new page and still not know its files, and answers with
// the page itself instead. So the styles go inside the page, and if the app's script fails the page reloads, once per tab.
// Only the app's script counts: visitors who block trackers always fail to load the visit counter. The mark is never
// cleared, so nothing can make the page reload over and over.
const RETRY = `<script>
      addEventListener(
        'error',
        (event) => {
          if (event.target.type !== 'module' || sessionStorage.getItem('retried')) return;
          sessionStorage.setItem('retried', '1');
          setTimeout(() => location.reload(), 2000);
        },
        true,
      );
    </script>`;

/** The built page with its styles inside. `readAsset` gives the text of a file such as `/assets/index.css`. */
export function selfContained(html, readAsset) {
  const link = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);
  if (!link) throw new Error('the page has no stylesheet');
  const page = replaceOnce(html, link[0], `<style>${readAsset(link[1])}</style>`);
  const script = page.match(/<script type="module"/);
  if (!script) throw new Error('the page has no script');
  return replaceOnce(page, script[0], `${RETRY}\n    ${script[0]}`);
}
