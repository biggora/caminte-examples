<script setup lang="ts">
import { ref } from 'vue';
import { api, ApiError } from './api';
import type { Project, Task } from './api';
import ModalDialog from './ModalDialog.vue';

const props = defineProps<{
  kind: 'project' | 'task';
  project?: Project;
  task?: Task;
  projectId: number | null;
}>();
const emit = defineEmits<{ saved: [project?: Project]; close: [] }>();
const existing = props.kind === 'project' ? props.project : props.task;
const name = ref(props.kind === 'project' ? (props.project?.name ?? '') : (props.task?.title ?? ''));
const description = ref(props.project?.description ?? '');
const error = ref<ApiError | null>(null);
const saving = ref(false);
const field = props.kind === 'project' ? 'name' : 'title';

async function submit() {
  saving.value = true;
  error.value = null;
  try {
    if (props.kind === 'project') {
      const project = await api<Project>(
        `/projects${existing ? `/${existing.id}` : ''}`,
        existing ? 'PATCH' : 'POST',
        { name: name.value, description: description.value },
      );
      emit('saved', project);
    } else {
      await api(
        `/projects/${props.projectId}/tasks${existing ? `/${existing.id}` : ''}`,
        existing ? 'PATCH' : 'POST',
        { title: name.value },
      );
      emit('saved');
    }
  } catch (failure) {
    error.value =
      failure instanceof ApiError ? failure : new ApiError('Could not connect to the API. Please try again.');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <ModalDialog :title="`${existing ? 'Edit' : 'New'} ${kind}`" :busy="saving" @close="emit('close')">
    <form novalidate @submit.prevent="submit">
      <label for="editor-name">{{ kind === 'project' ? 'Project name' : 'Task title' }}</label>
      <input
        id="editor-name"
        v-model="name"
        autofocus
        :maxlength="kind === 'project' ? 100 : 200"
        :aria-invalid="Boolean(error?.fields[field])"
        :aria-describedby="error?.fields[field] ? 'field-error' : undefined"
        :placeholder="kind === 'project' ? 'A new beginning…' : 'What is the next small step?'"
      />
      <p v-if="error?.fields[field]" id="field-error" class="field-error">{{ error.fields[field] }}</p>
      <template v-if="kind === 'project'">
        <label for="editor-description">A little context <span class="muted">(optional)</span></label>
        <textarea id="editor-description" v-model="description" maxlength="500" rows="3" />
      </template>
      <p v-if="error" role="alert" class="field-error">{{ error.message }}</p>
      <div class="dialog-actions">
        <button type="button" class="button secondary" :disabled="saving" @click="emit('close')">
          Cancel</button
        ><button class="button primary" :disabled="saving">
          {{ saving ? 'Saving…' : existing ? 'Save changes' : `Create ${kind}` }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>
