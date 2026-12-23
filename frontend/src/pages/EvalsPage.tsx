import { ComingSoon } from '@/components/ui/ComingSoon'
import { PageHeader } from '@/components/ui/PageHeader'
import { NAV_ITEMS } from '@/lib/nav'

const nav = NAV_ITEMS[3]

export function EvalsPage() {
  return (
    <>
      <PageHeader title={nav.label} description={nav.description} />
      <ComingSoon
        icon={nav.icon}
        features={[
          'Golden question set (create / edit / delete)',
          'Run an evaluation against the current config',
          'Compare two runs side by side',
        ]}
      />
    </>
  )
}
