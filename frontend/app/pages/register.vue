<template>
  <div class="flex min-h-dvh">
    <div
      class="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#10213f] p-10 text-white lg:flex"
    >
      <div class="absolute inset-0 opacity-20">
        <div class="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-orange-400/40 blur-3xl" />
        <div class="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />
      </div>
      <div class="relative z-10">
        <img src="/logo.png" alt="Archie" class="h-14 w-auto" />
      </div>
      <div class="relative z-10 flex flex-1 items-center justify-center py-8">
        <img
          src="/splash.png"
          alt="Archie"
          class="max-h-[70vh] w-full max-w-xl object-contain drop-shadow-2xl"
        />
      </div>
      <div class="relative z-10 max-w-md">
        <p class="text-lg font-semibold tracking-tight">Your links, always within reach.</p>
        <p class="mt-2 text-sm text-white/70">A cozy home screen for the sites you use every day.</p>
      </div>
    </div>

    <div
      class="flex w-full flex-col items-center justify-center bg-neutral-50 px-6 py-10 dark:bg-neutral-950 lg:w-1/2"
    >
      <div class="w-full max-w-md">
        <div class="mb-8 text-center lg:text-left">
          <img src="/logo.png" alt="Archie" class="mx-auto h-16 w-auto lg:hidden" />
          <h1 class="mt-6 text-3xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            Create your account
          </h1>
          <p class="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            Set up Archie to keep your favorite links close.
          </p>
        </div>

        <UAuthForm
          :schema="schema"
          title=" "
          description=" "
          :fields="fields"
          :loading-auto="true"
          :submit="{ size: 'lg', label: 'Create account' }"
          class="w-full"
          @submit="onSubmit"
        >
          <template #footer>
            Already have an account?
            <ULink to="/login" class="text-primary font-semibold">Log in</ULink>.
          </template>
        </UAuthForm>
      </div>
    </div>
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