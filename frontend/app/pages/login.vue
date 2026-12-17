<template>
  <div class="flex min-h-dvh flex-col items-center justify-center gap-6 p-4">
    <div class="text-center">
      <div class="text-4xl">📚</div>
      <h1 class="mt-2 text-2xl font-bold tracking-tight">Archie</h1>
      <p class="text-muted mt-1 text-sm">Your links, right where you left them.</p>
    </div>
    <UAuthForm
      :schema="schema"
      title="Welcome back"
      :fields="fields"
      :loading-auto="true"
      :submit="{ size: 'lg', label: 'Log in' }"
      class="w-full max-w-sm"
      icon="i-lucide-book-marked"
      :loading="loading"
      @submit="onSubmit"
    >
      <template #footer>
        Don't have an account?
        <ULink to="/register" class="text-primary font-medium">Sign up</ULink>.
      </template>
    </UAuthForm>
  </div>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const { login } = useAuth()

const fields = [
  {
    name: 'email',
    type: 'email' as const,
    label: 'Email',
    autocomplete: 'email',
    size: 'lg' as const
  },
  {
    name: 'password',
    type: 'password' as const,
    label: 'Password',
    autocomplete: 'current-password',
    size: 'lg' as const
  }
]

const schema = z.object({
  email: z.email('Invalid email'),
  password: z.string('Password is required').min(8, 'Must be at least 8 characters')
})
type Schema = z.output<typeof schema>

const loading = ref(false)

async function onSubmit(payload: FormSubmitEvent<Schema>) {
  loading.value = true
  const success = await login(payload.data.email, payload.data.password)
  if (!success) loading.value = false
}
</script>