<script setup lang="ts">
import { onMounted, onBeforeUnmount, useTemplateRef } from 'vue';

const props = defineProps<{ title: string; busy?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());

function close() {
  if (!props.busy) emit('close');
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="dialog-title"
    @cancel.prevent="close"
    @click="$event.target === $event.currentTarget && close()"
  >
    <div class="dialog-heading">
      <h2 id="dialog-title">{{ title }}</h2>
      <button class="icon-button" type="button" aria-label="Close dialog" :disabled="busy" @click="close">
        ×
      </button>
    </div>
    <slot />
  </dialog>
</template>
