export default defineAppConfig({
  ui: {
    button: {
      slots: {
        base: 'cursor-pointer active:scale-[0.99] transition-transform duration-150'
      },
      defaultVariants: {
        color: 'neutral'
      }
    },
    badge: {
      defaultVariants: {
        color: 'neutral'
      }
    },
    colors: {
      neutral: 'neutral',
      primary: 'blue'
    },
    avatar: {
      slots: {
        root: 'outline -outline-offset-1 outline-black/10 dark:outline-white/10'
      }
    },
    modal: {
      variants: {
        fullscreen: {
          false: {
            content: 'rounded-xl'
          }
        }
      }
    }
  },
  seo: {
    title: 'Archie',
    description: 'Your simple home page bookmark manager.',
    image: '/logo.png',
    url: '/'
  }
})
