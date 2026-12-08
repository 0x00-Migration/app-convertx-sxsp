import { Elysia } from "elysia";

import { BaseHtml } from "../components/base";
import { Header } from "../components/header";
import db from "../db/db";
import { Filename, Jobs } from "../db/types";
import {
  ALLOW_UNAUTHENTICATED,
  BRANDING,
  HIDE_HISTORY,
  LANGUAGE,
  TIMEZONE,
  WEBROOT,
} from "../helpers/env";
import { DeleteIcon } from "../icons/delete";
import { EyeIcon } from "../icons/eye";
import { userService } from "./user";

export const history = new Elysia().use(userService).get(
  "/history",
  async ({ redirect, user }) => {
    if (HIDE_HISTORY) {
      return redirect(`${WEBROOT}/`, 302);
    }

    if (!user) {
      return redirect(`${WEBROOT}/login`, 302);
    }

    let userJobs = db.query("SELECT * FROM jobs WHERE user_id = ?").as(Jobs).all(user.id).reverse();

    for (const job of userJobs) {
      const files = db.query("SELECT * FROM file_names WHERE job_id = ?").as(Filename).all(job.id);

      job.finished_files = files.length;
      job.files_detailed = files;
    }

    // Filter out jobs with no files
    userJobs = userJobs.filter((job) => job.num_files > 0);

    return (
      <BaseHtml webroot={WEBROOT} title="ConvertX | Results">
        <>
          <Header
            webroot={WEBROOT}
            branding={BRANDING}
            allowUnauthenticated={ALLOW_UNAUTHENTICATED}
            hideHistory={HIDE_HISTORY}
            loggedIn
          />
          <main
            class={`
              w-full flex-1 px-2
              sm:px-4
            `}
          >
            <article class="article">
              <div class="mb-4 flex items-center justify-between">
                <h1 class="text-xl">Results</h1>
                <div id="delete-selected-container">
                  <button
                    id="delete-selected-btn"
                    class={`
                      flex btn-secondary flex-row gap-2 text-contrast
                      disabled:cursor-not-allowed disabled:opacity-50
                    `}
                    disabled
                  >
                    <DeleteIcon />{" "}
                    <span>
                      Delete Selected (<span id="selected-count">0</span>)
                    </span>
                  </button>
                </div>
              </div>
              <table
                class={`
                  w-full table-auto overflow-y-auto rounded-sm bg-neutral-900 text-left
                  [&_td]:p-4
                  [&_tr]:rounded-sm [&_tr]:border-b [&_tr]:border-neutral-800
                `}
              >
                <thead>
                  <tr>
                    <th
                      class={`
                        p-2
                        sm:px-4
                      `}
                    >
                      <input
                        type="checkbox"
                        id="select-all"
                        class="size-4 cursor-pointer"
                        title="Select all"
                      />
                    </th>
                    <th
                      class={`
                        p-2
                        sm:px-4
                      `}
                    >
                      <span class="sr-only">Expand details</span>
                    </th>
                    <th
                      class={`
                        p-2
                        sm:px-4
                      `}
                    >
                      Time
                    </th>
                    <th
                      class={`
                        p-2
                        sm:px-4
                      `}
                    >
                      Files
                    </th>
                    <th
                      class={`
                        p-2
                        max-sm:hidden
                        sm:px-4
                      `}
                    >
                      Files Done
                    </th>
                    <th
                      class={`
                        p-2
                        sm:px-4
                      `}
                    >
                      Status
                    </th>
                    <th
                      class={`
                        p-2
                        sm:px-4
                      `}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {userJobs.map((job) => (
                    <>
                      <tr id={`job-row-${job.id}`}>
                        <td>
                          <label class="inline-flex cursor-pointer items-center">
                            <input
                              type="checkbox"
                              class="size-4 cursor-pointer"
                              data-checkbox-type="job"
                              data-job-id={job.id}
                              aria-label={`Select job ${job.id}`}
                            />
                          </label>
                        </td>
                        <td class="job-details-toggle cursor-pointer" data-job-id={job.id}>
                          <svg
                            id={`arrow-${job.id}`}
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke-width="1.5"
                            stroke="currentColor"
                            class="inline-block size-4"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              d="M8.25 4.5l7.5 7.5-7.5 7.5"
                            />
                          </svg>
                        </td>
                        <td safe>
                          {new Date(job.date_created).toLocaleTimeString(LANGUAGE, {
                            timeZone: TIMEZONE,
                          })}
                        </td>
                        <td>{job.num_files}</td>
                        <td class="max-sm:hidden">{job.finished_files}</td>
                        <td safe>{job.status}</td>
                        <td>
                          <div class="flex flex-row gap-4">
                          <a
                            class={`
                              text-accent-500 underline
                              hover:text-accent-400
                            `}
                            href={`${WEBROOT}/results/${job.id}`}
                            aria-label={`View results of job ${job.id}`}
                          >
                            <EyeIcon />
                          </a>
                          <form action={`${WEBROOT}/delete/${job.id}`} method="POST" class="inline">
                            <button
                              type="submit"
                              aria-label={`Delete job ${job.id}`}
                              class={`
                                text-accent-500 underline
                                hover:text-accent-400
                              `}
                            >
                              <DeleteIcon />
                            </button>
                          </form>
                          </div>
                        </td>
                      </tr>
                      <tr id={`details-${job.id}`} class="hidden">
                        <td colspan="7">
                          <div class="p-2 text-sm text-neutral-500">
                            <div class="mb-1 font-semibold">Detailed File Information:</div>
                            {job.files_detailed.map((file: Filename) => (
                              <div class="flex items-center">
                                <span class="w-5/12 truncate" title={file.file_name} safe>
                                  {file.file_name}
                                </span>
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  viewBox="0 0 20 20"
                                  fill="currentColor"
                                  class={`mx-2 inline-block size-4 text-neutral-500`}
                                >
                                  <path
                                    fill-rule="evenodd"
                                    d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z"
                                    clip-rule="evenodd"
                                  />
                                </svg>
                                <span class="w-5/12 truncate" title={file.output_file_name} safe>
                                  {file.output_file_name}
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    </>
                  ))}
                </tbody>
              </table>
              <p id="delete-status" role="status" class="mt-2 text-sm text-neutral-400"></p>
            </article>
            <dialog
              id="delete-dialog"
              aria-labelledby="delete-dialog-title"
              class="rounded-sm bg-neutral-800 p-6 text-neutral-200"
            >
              <h2 id="delete-dialog-title" class="mb-2 text-lg">
                Delete selected jobs?
              </h2>
              <p id="delete-dialog-message" class="mb-4 text-sm text-neutral-400"></p>
              <div class="flex flex-row justify-end gap-4">
                <button type="button" id="delete-cancel" class="btn-secondary">
                  Cancel
                </button>
                <button type="button" id="delete-confirm" class="btn-primary">
                  Delete
                </button>
              </div>
            </dialog>
          </main>
          <script>
            {`
              document.addEventListener('DOMContentLoaded', () => {
                // Expand/collapse job details
                const toggles = document.querySelectorAll('.job-details-toggle');
                toggles.forEach(toggle => {
                  toggle.addEventListener('click', function() {
                    const jobId = this.dataset.jobId;
                    const detailsRow = document.getElementById(\`details-\${jobId}\`);
                    const arrow = document.getElementById(\`arrow-\${jobId}\`);

                    if (detailsRow && arrow) {
                      detailsRow.classList.toggle("hidden");
                      if (detailsRow.classList.contains("hidden")) {
                        arrow.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />';
                      } else {
                        arrow.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />';
                      }
                    }
                  });
                });

                // Checkbox management
                const selectAllCheckbox = document.getElementById('select-all');
                const jobCheckboxes = document.querySelectorAll('[data-checkbox-type="job"]');
                const deleteSelectedBtn = document.getElementById('delete-selected-btn');
                const deleteSelectedContainer = document.getElementById('delete-selected-container');
                const selectedCountSpan = document.getElementById('selected-count');

                function updateDeleteButton() {
                  const checkedBoxes = Array.from(jobCheckboxes).filter(cb => cb.checked);
                  if (checkedBoxes.length > 0) {
                    deleteSelectedBtn.disabled = false;
                    selectedCountSpan.textContent = checkedBoxes.length;
                  } else {
                    deleteSelectedBtn.disabled = true;
                    selectedCountSpan.textContent = '0';
                  }
                }

                selectAllCheckbox?.addEventListener('change', function() {
                  jobCheckboxes.forEach(checkbox => {
                    checkbox.checked = this.checked;
                  });
                  updateDeleteButton();
                });

                jobCheckboxes.forEach(checkbox => {
                  checkbox.addEventListener('change', function() {
                    const allChecked = Array.from(jobCheckboxes).every(cb => cb.checked);
                    const someChecked = Array.from(jobCheckboxes).some(cb => cb.checked);
                    if (selectAllCheckbox) {
                      selectAllCheckbox.checked = allChecked;
                      selectAllCheckbox.indeterminate = someChecked && !allChecked;
                    }
                    updateDeleteButton();
                  });
                });

                const deleteDialog = document.getElementById('delete-dialog');
                const deleteDialogMessage = document.getElementById('delete-dialog-message');
                const deleteConfirmButton = document.getElementById('delete-confirm');
                const deleteCancelButton = document.getElementById('delete-cancel');
                const deleteStatus = document.getElementById('delete-status');

                function askDeleteConfirmation(message) {
                  if (!deleteDialog || typeof deleteDialog.showModal !== 'function') {
                    return Promise.resolve(false);
                  }
                  return new Promise((resolve) => {
                    deleteDialogMessage.textContent = message;
                    const finish = (answer) => {
                      deleteConfirmButton.removeEventListener('click', onConfirm);
                      deleteCancelButton.removeEventListener('click', onCancel);
                      deleteDialog.removeEventListener('cancel', onCancel);
                      if (deleteDialog.open) deleteDialog.close();
                      resolve(answer);
                    };
                    const onConfirm = () => finish(true);
                    const onCancel = (event) => {
                      event.preventDefault();
                      finish(false);
                    };
                    deleteConfirmButton.addEventListener('click', onConfirm);
                    deleteCancelButton.addEventListener('click', onCancel);
                    deleteDialog.addEventListener('cancel', onCancel);
                    deleteDialog.showModal();
                  });
                }

                deleteSelectedBtn?.addEventListener('click', async function() {
                  const checkedBoxes = Array.from(jobCheckboxes).filter(cb => cb.checked);
                  const jobIds = checkedBoxes.map(cb => cb.dataset.jobId);

                  if (jobIds.length === 0) return;

                  const confirmed = await askDeleteConfirmation(
                    'Delete ' + jobIds.length + ' selected job(s)? This cannot be undone.'
                  );
                  if (!confirmed) return;

                  deleteStatus.textContent = 'Deleting ' + jobIds.length + ' job(s)…';

                  try {
                    const response = await fetch('${WEBROOT}/delete-multiple', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({ jobIds }),
                    });

                    if (!response.ok) {
                      throw new Error('HTTP error! status: ' + response.status);
                    }

                    const result = await response.json();

                    if (result.success || result.deleted > 0) {
                      checkedBoxes.forEach((cb) => {
                        document.getElementById('job-row-' + cb.dataset.jobId)?.remove();
                        document.getElementById('details-' + cb.dataset.jobId)?.remove();
                      });
                      if (selectAllCheckbox) {
                        selectAllCheckbox.checked = false;
                        selectAllCheckbox.indeterminate = false;
                      }
                      updateDeleteButton();
                      deleteStatus.textContent =
                        'Deleted ' + result.deleted + ' job(s).' +
                        (result.failed > 0 ? ' ' + result.failed + ' job(s) could not be deleted.' : '');
                    } else {
                      deleteStatus.textContent = 'No jobs were deleted. Please try again.';
                    }
                  } catch (error) {
                    console.error('Error deleting jobs:', error);
                    deleteStatus.textContent = 'Could not delete the selected jobs. Please try again.';
                  }
                });
              });
            `}
          </script>
        </>
      </BaseHtml>
    );
  },
  {
    auth: true,
  },
);
