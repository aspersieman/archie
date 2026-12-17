<template>
  <NuxtLoadingIndicator color="#000" />
  <NuxtRouteAnnouncer />
  <UApp
    :toaster="{
      position: 'top-center',
      progress: false
    }"
  >
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <InstallPrompt />
  </UApp>
</template>

<script setup lang="ts">
const colorMode = useColorMode()
const { seo } = useAppConfig()

useSeoMeta({
  title: seo.title,
  description: seo.description,
  ogTitle: seo.title,
  ogDescription: seo.description,
  ogImage: seo.image,
  ogUrl: seo.url,
  twitterTitle: seo.title,
  twitterDescription: seo.description,
  twitterImage: seo.image,
  twitterCard: 'summary_large_image'
})

useHead({
  meta: [
    {
      name: 'viewport',
      content:
        'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
    },
    { name: 'theme-color', content: computed(() => (colorMode.value === 'dark' ? '#171717' : '#ffffff')) },
    { name: 'background-color', content: computed(() => (colorMode.value === 'dark' ? '#171717' : '#ffffff')) },
    { name: 'mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-title', content: 'Archie' },
    { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }
  ],
  link: [
    { rel: 'manifest', href: '/manifest.webmanifest' },
    { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
    { rel: 'icon', href: '/favicon.ico', sizes: '48x48' }
  ],
  htmlAttrs: {
    lang: 'en'
  }
})
</script>
