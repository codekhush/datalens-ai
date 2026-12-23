import { ComingSoon } from '@/components/ui/ComingSoon'
import { PageHeader } from '@/components/ui/PageHeader'
import { NAV_ITEMS } from '@/lib/nav'

const nav = NAV_ITEMS[1]

export function LibraryPage() {
  return (
    <>
      <PageHeader title={nav.label} description={nav.description} />
      <ComingSoon
        icon={nav.icon}
        features={[
          'Upload annual report PDFs (company + fiscal year)',
          'Indexing status: queued → parsing → indexed / failed',
          'Document detail: pages, chunks, chunk preview',
          'Re-index and delete documents',
        ]}
      />
    </>
  )
}
