<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { api, ApiError } from './api';
import type { Project, Task, TaskPage } from './api';
import EditorDialog from './EditorDialog.vue';
import ModalDialog from './ModalDialog.vue';

type Filter = 'all' | 'open' | 'done';
const projects = ref<Project[]>([]);
const selectedId = ref<number | null>(null);
const project = computed(() => projects.value.find((item) => item.id === selectedId.value));
const tasks = ref<TaskPage | null>(null);
const filter = ref<Filter>('all');
const page = ref(1);
const revision = ref(0);
const loading = ref(true);
const fetching = ref(false);
const pending = ref(false);
const error = ref('');
const navigationOpen = ref(false);
const editor = ref<{ kind: 'project' | 'task'; project?: Project; task?: Task } | null>(null);
const deletion = ref<{ kind: 'project' | 'task'; id: number; name: string } | null>(null);
const pages = computed(() =>
  tasks.value ? Math.max(1, Math.ceil(tasks.value.total / tasks.value.pageSize)) : 1,
);
let initialization: AbortController | undefined;

function showError(failure: unknown) {
  error.value =
    failure instanceof ApiError ? failure.message : 'Could not connect to the API. Please try again.';
}

async function loadNotebook() {
  initialization?.abort();
  const controller = new AbortController();
  initialization = controller;
  loading.value = true;
  try {
    const [items, preferences] = await Promise.all([
      api<Project[]>('/projects', 'GET', undefined, controller.signal),
      api<{ selectedProjectId: number | null }>('/session', 'GET', undefined, controller.signal),
    ]);
    if (controller.signal.aborted) return;
    projects.value = items;
    selectedId.value =
      items.find((item) => item.id === preferences.selectedProjectId)?.id ?? items[0]?.id ?? null;
    error.value = '';
    revision.value++;
  } catch (failure) {
    if (!controller.signal.aborted) showError(failure);
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}

watch([selectedId, filter, page, revision], async ([id, status, pageNumber], previous, onCleanup) => {
  if (id === null) {
    tasks.value = null;
    fetching.value = false;
    return;
  }
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  if (id !== previous[0] || status !== previous[1] || pageNumber !== previous[2]) tasks.value = null;
  fetching.value = true;
  try {
    const result = await api<TaskPage>(
      `/projects/${id}/tasks?status=${status}&page=${pageNumber}`,
      'GET',
      undefined,
      controller.signal,
    );
    if (controller.signal.aborted) return;
    if (pageNumber > 1 && result.items.length === 0) page.value--;
    else tasks.value = result;
  } catch (failure) {
    if (!controller.signal.aborted) showError(failure);
  } finally {
    if (!controller.signal.aborted) fetching.value = false;
  }
});

onMounted(loadNotebook);
onBeforeUnmount(() => initialization?.abort());

async function selectProject(id: number) {
  pending.value = true;
  error.value = '';
  try {
    await api('/session', 'PUT', { selectedProjectId: id });
    selectedId.value = id;
    filter.value = 'all';
    page.value = 1;
    revision.value++;
    navigationOpen.value = false;
  } catch (failure) {
    showError(failure);
  } finally {
    pending.value = false;
  }
}

async function saved(value?: Project) {
  editor.value = null;
  error.value = '';
  if (value) {
    const index = projects.value.findIndex((item) => item.id === value.id);
    if (index < 0) projects.value.push(value);
    else projects.value[index] = value;
    await selectProject(value.id);
  } else {
    filter.value = 'all';
    page.value = 1;
    revision.value++;
  }
}

async function toggleTask(task: Task) {
  const previous = task.completed;
  task.completed = !previous;
  pending.value = true;
  error.value = '';
  try {
    await api(`/projects/${selectedId.value}/tasks/${task.id}`, 'PATCH', { completed: task.completed });
    revision.value++;
  } catch (failure) {
    task.completed = previous;
    showError(failure);
  } finally {
    pending.value = false;
  }
}

async function deleteItem() {
  if (!deletion.value) return;
  pending.value = true;
  error.value = '';
  try {
    const item = deletion.value;
    await api(
      item.kind === 'project' ? `/projects/${item.id}` : `/projects/${selectedId.value}/tasks/${item.id}`,
      'DELETE',
    );
    if (item.kind === 'project') {
      projects.value = projects.value.filter((entry) => entry.id !== item.id);
      selectedId.value = projects.value[0]?.id ?? null;
      filter.value = 'all';
      page.value = 1;
    }
    deletion.value = null;
    revision.value++;
  } catch (failure) {
    showError(failure);
  } finally {
    pending.value = false;
  }
}

async function forgetSelection() {
  pending.value = true;
  try {
    await api('/session', 'DELETE');
    selectedId.value = projects.value[0]?.id ?? null;
    filter.value = 'all';
    page.value = 1;
    revision.value++;
    error.value = '';
  } catch (failure) {
    showError(failure);
  } finally {
    pending.value = false;
  }
}

function changeFilter(value: Filter) {
  filter.value = value;
  page.value = 1;
}
</script>

<template>
  <div class="notebook">
    <aside class="sidebar" :class="{ 'is-open': navigationOpen }">
      <a
        class="brand"
        href="https://github.com/biggora/caminte-examples"
        target="_blank"
        rel="noreferrer"
        aria-label="CaminteJS examples on GitHub"
        ><span class="brand-mark" aria-hidden="true">∨</span
        ><span>caminte<small>A LITTLE PERSPECTIVE</small></span></a
      >
      <button
        class="mobile-toggle button secondary"
        :aria-expanded="navigationOpen"
        aria-controls="project-navigation"
        @click="navigationOpen = !navigationOpen"
      >
        {{ navigationOpen ? 'Close projects' : 'Your projects' }}
        <span aria-hidden="true">{{ navigationOpen ? '×' : '+' }}</span>
      </button>
      <div id="project-navigation" class="sidebar-body">
        <div class="section-label">
          YOUR PROJECTS <span>{{ String(projects.length).padStart(2, '0') }}</span>
        </div>
        <nav aria-label="Projects">
          <button
            v-for="(item, index) in projects"
            :key="item.id"
            class="project-link"
            :class="{ active: item.id === selectedId }"
            :aria-current="item.id === selectedId ? 'page' : undefined"
            :disabled="pending || loading"
            @click="selectProject(item.id)"
          >
            <span class="project-number">{{ String(index + 1).padStart(2, '0') }}</span
            ><span>{{ item.name }}</span
            ><span class="project-dot" />
          </button>
        </nav>
        <button class="new-project" :disabled="pending || loading" @click="editor = { kind: 'project' }">
          <span aria-hidden="true">＋</span> New project
        </button>
        <div class="sidebar-note">
          <span aria-hidden="true">✳</span>
          <p>A place for the work<br />that matters to you.</p>
          <span class="note-line" />
        </div>
        <div class="sidebar-footer">
          <span class="status-dot" /> A local, shared workspace<button
            class="text-button"
            :disabled="pending || loading"
            @click="forgetSelection"
          >
            Forget project selection
          </button>
        </div>
      </div>
    </aside>

    <main>
      <header class="topbar">
        <span>WORKSPACE <span class="slash">/</span> A FRESH VIEW</span
        ><a href="https://github.com/biggora/caminte-examples#readme" target="_blank" rel="noreferrer"
          >The example guide ↗</a
        >
      </header>
      <section class="introduction">
        <div>
          <p class="eyebrow">A LITTLE CLARITY. A LITTLE PROGRESS.</p>
          <h1>A fresh view.<br /><em>A clear next step.</em></h1>
        </div>
        <span class="sun" aria-hidden="true">✳</span>
      </section>
      <div v-if="error" class="error-banner" role="alert">
        <span>{{ error }}</span
        ><button class="text-button" @click="loadNotebook">Try again</button>
      </div>

      <p v-if="loading" class="loading" role="status">Opening your notebook…</p>
      <section v-else-if="project" class="project-section" aria-labelledby="project-heading">
        <div class="project-heading">
          <div>
            <p class="eyebrow">ON YOUR DESK</p>
            <h2 id="project-heading">{{ project.name }}</h2>
            <p class="project-description">
              {{ project.description || 'Every good project begins with a first step.' }}
            </p>
          </div>
          <div class="project-actions">
            <button
              class="icon-button"
              aria-label="Edit project"
              :disabled="pending"
              @click="editor = { kind: 'project', project }"
            >
              ✎</button
            ><button
              class="icon-button"
              aria-label="Delete project"
              :disabled="pending"
              @click="deletion = { kind: 'project', id: project.id, name: project.name }"
            >
              ×
            </button>
          </div>
        </div>
        <div class="task-toolbar">
          <div class="filters" role="group" aria-label="Filter tasks">
            <button
              v-for="value in ['all', 'open', 'done'] as const"
              :key="value"
              :aria-pressed="filter === value"
              :disabled="pending"
              @click="changeFilter(value)"
            >
              <span>{{ value === 'all' ? 'All tasks' : value === 'open' ? 'To do' : 'Done' }}</span
              ><span class="filter-count">{{
                tasks
                  ? value === 'all'
                    ? tasks.all
                    : value === 'open'
                      ? tasks.all - tasks.completed
                      : tasks.completed
                  : '–'
              }}</span>
            </button>
          </div>
          <button class="button primary" :disabled="pending" @click="editor = { kind: 'task' }">
            <span aria-hidden="true">＋</span> New task
          </button>
        </div>
        <div class="task-list" :aria-busy="fetching">
          <p v-if="!tasks" class="loading" role="status">Getting your tasks…</p>
          <ul v-else-if="tasks.items.length">
            <li v-for="task in tasks.items" :key="task.id" :class="{ completed: task.completed }">
              <label class="task-label"
                ><input
                  type="checkbox"
                  :checked="task.completed"
                  :aria-label="`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`"
                  :disabled="pending || fetching"
                  @change="toggleTask(task)"
                /><span>{{ task.title }}</span></label
              >
              <div class="task-actions">
                <span class="task-state">{{ task.completed ? 'DONE' : 'TO DO' }}</span
                ><button
                  class="icon-button"
                  :aria-label="`Edit ${task.title}`"
                  :disabled="pending || fetching"
                  @click="editor = { kind: 'task', task }"
                >
                  ✎</button
                ><button
                  class="icon-button"
                  :aria-label="`Delete ${task.title}`"
                  :disabled="pending || fetching"
                  @click="deletion = { kind: 'task', id: task.id, name: task.title }"
                >
                  ×
                </button>
              </div>
            </li>
          </ul>
          <div v-else class="empty-state">
            <span aria-hidden="true">✳</span>
            <h3>
              {{
                filter === 'all'
                  ? 'A fresh page.'
                  : filter === 'done'
                    ? 'Good things take a first step.'
                    : 'A little breathing room.'
              }}
            </h3>
            <p>
              {{
                filter === 'all'
                  ? 'Add your first task and give this project a direction.'
                  : filter === 'done'
                    ? 'Complete a task to see it here.'
                    : 'No open tasks. Enjoy the progress you have made.'
              }}
            </p>
          </div>
        </div>
        <div class="task-footer">
          <span>{{ tasks ? `${tasks.completed} of ${tasks.all} tasks complete` : 'Loading progress…' }}</span>
          <div class="pagination">
            <button
              aria-label="Previous page"
              :disabled="!tasks || page <= 1 || pending || fetching"
              @click="page--"
            >
              ←</button
            ><span>Page {{ page }} of {{ pages }}</span
            ><button
              aria-label="Next page"
              :disabled="!tasks || page >= pages || pending || fetching"
              @click="page++"
            >
              →
            </button>
          </div>
        </div>
      </section>
      <section v-else class="empty-state no-projects">
        <span aria-hidden="true">✳</span>
        <h2>Your next idea belongs here.</h2>
        <p>Create a project, add a few tasks, and make a little progress.</p>
        <button class="button primary" @click="editor = { kind: 'project' }">
          Create your first project
        </button>
      </section>
      <footer class="page-footer">
        <span>BUILT WITH CAMINTEJS</span><span>Keep it simple. Make it yours.</span>
      </footer>
    </main>

    <EditorDialog
      v-if="editor"
      :kind="editor.kind"
      :project="editor.project"
      :task="editor.task"
      :project-id="selectedId"
      @saved="saved"
      @close="editor = null"
    />
    <ModalDialog v-if="deletion" :title="`Delete ${deletion.kind}?`" :busy="pending" @close="deletion = null">
      <p class="delete-description">
        “{{ deletion.name }}” will be deleted{{
          deletion.kind === 'project' ? ' together with all of its tasks' : ''
        }}. This cannot be undone.
      </p>
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <div class="dialog-actions">
        <button class="button secondary" :disabled="pending" @click="deletion = null">Keep it</button
        ><button class="button danger" :disabled="pending" @click="deleteItem">
          {{ pending ? 'Deleting…' : `Delete ${deletion.kind}` }}
        </button>
      </div>
    </ModalDialog>
  </div>
</template>
