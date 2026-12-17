<template>
  <div class="flex min-h-dvh flex-col items-center justify-center gap-6 p-4">
    <div class="text-center">
      <div class="text-4xl">📚</div>
      <h1 class="mt-2 text-2xl font-bold tracking-tight">Archie</h1>
      <p class="text-muted mt-1 text-sm">Your links, right where you left them.</p>
    </div>
    <UAuthForm
      :schema="schema"
      title="Create an account"
      :fields="fields"
      :loading-auto="true"
      :submit="{ size: 'lg', label: 'Create account' }"
      class="w-full max-w-sm"
      icon="i-lucide-book-marked"
      @submit="onSubmit"
    >
      <template #footer>
        Already have an account?
        <ULink to="/login" class="text-primary font-medium">Log in</ULink>.
      </template>
    </UAuthForm>
  </div>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const { register } = useAuth()

const fields = [
  {
    name: 'name',
    type: 'text' as const,
    label: 'Name',
    autocomplete: 'name',
    size: 'lg' as const
  },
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
    autocomplete: 'new-password',
    size: 'lg' as const
  },
  {
    name: 'confirmPassword',
    type: 'password' as const,
    label: 'Confirm password',
    autocomplete: 'new-password',
    size: 'lg' as const
  }
]

const schema = z
  .object({
    name: z.string('Name is required').min(1, 'Name is required'),
    email: z.email('Invalid email'),
    password: z.string('Password is required').min(8, 'Must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Must be at least 8 characters')
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Passwords don't match",
        path: ['confirmPassword']
      })
    }
  })
type Schema = z.output<typeof schema>

async function onSubmit(payload: FormSubmitEvent<Schema>) {
  await register(payload.data.email, payload.data.password, payload.data.name)
}
</script>