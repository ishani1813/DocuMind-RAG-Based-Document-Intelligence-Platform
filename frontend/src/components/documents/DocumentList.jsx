import { FileText, RefreshCw } from 'lucide-react'
import DocumentCard from './DocumentCard'
import { Spinner, EmptyState } from '../ui'
import { Link } from 'react-router-dom'

export default function DocumentList({
  documents = [],
  isLoading = false,
  onDelete,
  compact = false,
  emptyMessage = 'No documents yet',
  emptyAction = null,
  onRefresh,
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner size="lg" />
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title={emptyMessage}
        description="Upload a PDF to get started with AI-powered document chat and search."
        action={
          emptyAction || (
            <Link to="/documents" className="btn-primary mx-auto">
              <FileText className="w-4 h-4" />
              Upload Documents
            </Link>
          )
        }
      />
    )
  }

  return (
    <div className="space-y-3">
      {onRefresh && (
        <div className="flex justify-end">
          <button onClick={onRefresh} className="btn-ghost text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      )}
      {compact ? (
        <div className="space-y-1">
          {documents.map((doc) => (
            <DocumentCard key={doc.id} doc={doc} onDelete={onDelete} compact />
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          {documents.map((doc) => (
            <DocumentCard key={doc.id} doc={doc} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  )
}
