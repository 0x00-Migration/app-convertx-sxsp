// Save downloads through the app's Downloads folder. The packaged app and the
// acdev dev launcher differ in browser download support, but both give the app
// this shared place.
document.addEventListener('click', async (event) => {
  const link = event.target.closest && event.target.closest('a[download]');
  if (!link) return;
  event.preventDefault();

  let status = document.getElementById('download-status');
  if (!status) {
    status = document.createElement('p');
    status.id = 'download-status';
    status.setAttribute('role', 'status');
    status.className =
      'fixed bottom-4 right-4 rounded-sm bg-neutral-800 px-4 py-2 text-sm text-neutral-200';
    document.body.appendChild(status);
  }

  const name = link.getAttribute('download') || 'download';
  status.textContent = 'Saving ' + name + '…';

  try {
    const { fs } = await import('acde:fs');
    const response = await fetch(link.href);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const bytes = new Uint8Array(await response.arrayBuffer());

    const listing = await fs.list('downloads', '');
    const used = new Set(listing.entries.map((entry) => entry.name));
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : '';
    let finalName = name;
    for (let index = 2; used.has(finalName); index += 1) {
      finalName = base + ' (' + index + ')' + extension;
    }

    // writeFile stops at 64 MiB; larger files go through the chunked writer.
    if (bytes.length > 64 * 1024 * 1024) {
      const chunk = 16 * 1024 * 1024;
      const write = await fs.openWrite('downloads', finalName, { create: 'new' });
      for (let offset = 0; offset < bytes.length; offset += chunk) {
        await fs.writeChunk(write.id, offset, bytes.subarray(offset, offset + chunk));
      }
      await fs.commitWrite(write.id);
    } else {
      await fs.writeFile('downloads', finalName, bytes, { create: 'new' });
    }
    status.textContent = 'Saved ' + finalName + ' to Downloads.';
  } catch (error) {
    console.error('Saving the download failed', error);
    status.textContent =
      'Could not save the file: ' + (error && error.message ? error.message : error);
  }
});
