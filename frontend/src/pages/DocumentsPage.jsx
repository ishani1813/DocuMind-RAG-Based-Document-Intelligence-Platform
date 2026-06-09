import { useState } from 'react'
import { RefreshCw, FileText } from 'lucide-react'
import { useDocuments } from '../hooks/useDocuments'
import UploadZone from '../components/documents/UploadZone'
import DocumentList from '../components/documents/DocumentList'

export default function DocumentsPage() {
  const { documents, isLoading, isUploading, upload, deleteDoc, refetch, pendingCount } = useDocuments()
  const [confirmId, setConfirmId] = useState(null)

  const handleDelete = (id) => {
    if (window.confirm('Delete this document? All associated vectors will be removed.')) {
      deleteDoc(id)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Documents</h1>
          <p className="text-surface-200 text-sm mt-0.5">
            {documents.length} document{documents.length !== 1 ? 's' : ''}
            {pendingCount > 0 && (
              <span className="ml-2 text-brand-400">
                · {pendingCount} processing…
              </span>
            )}
          </p>
        </div>
        <button onClick={() => refetch()} className="btn-ghost">
          <RefreshCw className="w-4 h-4" />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Upload zone */}
      <UploadZone onUpload={upload} disabled={isUploading} />

      {/* Processing notice */}
      {pendingCount > 0 && (
        <div className="flex items-center gap-3 p-4 bg-brand-600/10 border border-brand-500/20 rounded-xl">
          <div className="w-2 h-2 rounded-full bg-brand-400 animate-pulse flex-shrink-0" />
          <p className="text-sm text-brand-300">
            {pendingCount} document{pendingCount !== 1 ? 's are' : ' is'} being processed —
            text is being extracted, chunked, and embedded into the vector store.
          </p>
        </div>
      )}

      {/* Document list */}
      <DocumentList
        documents={documents}
        isLoading={isLoading}
        onDelete={handleDelete}
        onRefresh={refetch}
      />
    </div>
  )
}
