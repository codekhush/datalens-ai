import { ComingSoon } from '@/components/ui/ComingSoon'
import { PageHeader } from '@/components/ui/PageHeader'
import { NAV_ITEMS } from '@/lib/nav'

const nav = NAV_ITEMS[5]

export function SettingsPage() {
  return (
    <>
      <PageHeader title={nav.label} description={nav.description} />
      <ComingSoon
        icon={nav.icon}
        features={[
          'Default / strong model, top-k, grounding check',
          'LLM provider: OpenAI or Anthropic',
          'Admin login — demo visitors are read-only',
        ]}
      />
    </>
  )
}
