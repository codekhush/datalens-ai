import { ComingSoon } from '@/components/ui/ComingSoon'
import { PageHeader } from '@/components/ui/PageHeader'
import { NAV_ITEMS } from '@/lib/nav'

const nav = NAV_ITEMS[0]

export function AskPage() {
  return (
    <>
      <PageHeader title={nav.label} description={nav.description} />
      <ComingSoon
        icon={nav.icon}
        features={[
          'Streaming answers rendered as markdown',
          'Numbered citation chips (document + page, or SQL rows)',
          'Collapsible agent trace: tool, input, output, latency',
          'Per-answer metrics: model, latency, cost',
          'Example questions on the empty state',
        ]}
      />
    </>
  )
}
