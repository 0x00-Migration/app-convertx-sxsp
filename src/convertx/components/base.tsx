import { version } from "../../../package.json";

export const BaseHtml = ({
  children,
  title = "ConvertX",
  webroot = "",
}: {
  children: JSX.Element;
  title?: string;
  webroot?: string;
}) => (
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="webroot" content={webroot} />
      <title safe>{title}</title>
      <link rel="stylesheet" href={`${webroot}/generated.css`} />
      <link rel="apple-touch-icon" sizes="180x180" href={`${webroot}/apple-touch-icon.png`} />
      <link rel="icon" type="image/png" sizes="32x32" href={`${webroot}/favicon-32x32.png`} />
      <link rel="icon" type="image/png" sizes="16x16" href={`${webroot}/favicon-16x16.png`} />
      <link rel="manifest" href={`${webroot}/site.webmanifest`} />
      <script>
        {`
          // The runtime does not perform top-level POST navigations, so submit
          // POST forms with fetch and continue with the server's redirect.
          document.addEventListener('submit', async (event) => {
            const form = event.target;
            if (!(form instanceof HTMLFormElement)) return;
            if ((form.method || 'get').toLowerCase() !== 'post') return;
            event.preventDefault();

            const body = new URLSearchParams();
            for (const [key, value] of new FormData(form)) {
              if (typeof value === 'string') body.append(key, value);
            }

            const submitButton = form.querySelector('button[type=submit], input[type=submit]');
            const setSubmitting = (text) => {
              if (!submitButton) return;
              submitButton.disabled = true;
              if ('value' in submitButton && submitButton.tagName === 'INPUT') {
                submitButton.value = text;
              } else {
                submitButton.textContent = text;
              }
            };

            try {
              const response = await fetch(form.action || location.href, {
                method: 'POST',
                body,
                headers: { 'content-type': 'application/x-www-form-urlencoded' },
                credentials: 'same-origin',
              });

              // The inline script is a JS template literal, so no regex
              // backslashes here: split the URL instead.
              const resultsPath = response.url.includes('/results/')
                ? response.url.split('/results/')[1]
                : '';
              const jobId = /^[0-9]+$/.test(resultsPath) ? resultsPath : '';
              if (response.redirected && jobId) {
                // Navigate only once the background conversion has finished;
                // the dev runtime restarts the backend on navigation.
                const status = document.createElement('p');
                status.setAttribute('role', 'status');
                status.className = 'mt-2 text-sm text-neutral-400';
                status.textContent = 'Converting…';
                form.appendChild(status);
                setSubmitting('Converting…');

                for (let attempt = 0; attempt < 900; attempt += 1) {
                  const progressResponse = await fetch('/progress/' + jobId, { method: 'POST' });
                  if (progressResponse.ok) {
                    const fragment = await progressResponse.text();
                    if (!fragment.includes('aria-busy="true"')) {
                      location.replace(response.url);
                      return;
                    }
                  }
                  await new Promise((resolve) => setTimeout(resolve, 1000));
                }
                location.replace(response.url);
                return;
              }

              if (response.redirected) {
                location.replace(response.url);
                return;
              }

              const html = await response.text();
              document.open();
              document.write(html);
              document.close();
            } catch (error) {
              console.error('Form submission failed', error);
              alert('Could not submit the form. Please try again.');
            }
          });
        `}
      </script>
      <script type="module" src={`${webroot}/download.js`}></script>
    </head>
    <body class={`flex min-h-screen w-full flex-col bg-neutral-900 text-neutral-200`}>
      {children}
      <footer class="w-full">
        <div class="p-4 text-center text-sm text-neutral-500">
          <span>Powered by </span>
          <a
            href="https://github.com/C4illin/ConvertX"
            class={`
              text-neutral-400
              hover:text-accent-500
            `}
          >
            ConvertX{" "}
          </a>
          <span safe>v{version || ""}</span>
        </div>
      </footer>
    </body>
  </html>
);
