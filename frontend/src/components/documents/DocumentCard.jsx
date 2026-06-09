import { useState } from 'react'
import { FileText, Trash2, Eye, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'
import { formatBytes, formatRelative } from '../../utils/formatters'
import { DOCUMENT_STATUS } from '../../utils/constants'
import { Badge } from '../ui'
import clsx from 'clsx'

const STATUS_CONFIG = {
  [DOCUMENT_STATUS.READY]:      { label: 'Ready',      variant: 'success', pulse: false },
  [DOCUMENT_STATUS.PROCESSING]: { label: 'Processing', variant: 'info',    pulse: true  },
  [DOCUMENT_STATUS.PENDING]:    { label: 'Pending',    variant: 'warning', pulse: true  },
  [DOCUMENT_STATUS.FAILED]:     { label: 'Failed',     variant: 'danger',  pulse: false },
}

export default function DocumentCard({ doc, onDelete, compact = false }) {
  const [expanded, setExpanded] = useState(false)
  const cfg = STATUS_CONFIG[doc.status] || STATUS_CONFIG[DOCUMENT_STATUS.PENDING]

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-800/50 transition-colors group">
        <div className="w-8 h-8 rounded-lg bg-surface-800 flex items-center justify-center flex-shrink-0">
          <FileText className="w-4 h-4 text-brand-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{doc.title}</p>
          <p className="text-xs text-surface-200">{formatRelative(doc.created_at)}</p>
        </div>
        <Badge variant={cfg.variant}>{cfg.label}</Badge>
      </div>
    )
  }

  return (
    <div className={clsx(
      'card transition-all duration-200',
      doc.status === DOCUMENT_STATUS.FAILED && 'border-red-500/30'
    )}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className="w-10 h-10 rounded-xl bg-surface-800 flex items-center justify-center flex-shrink-0 mt-0.5">
            <FileText className="w-5 h-5 text-brand-400" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-white text-sm leading-snug truncate">{doc.title}</h3>
              <Badge variant={cfg.variant} className={clsx('flex-shrink-0', cfg.pulse && 'animate-pulse-soft')}>
                {cfg.label}
              </Badge>
            </div>

            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
              <span className="text-xs text-surface-200">{formatBytes(doc.file_size)}</span>
              {doc.page_count > 0 && (
                <span className="text-xs text-surface-200">{doc.page_count} pages</span>
              )}
              {doc.chunk_count > 0 && (
                <span className="text-xs text-surface-200">{doc.chunk_count} chunks</span>
              )}
              <span className="text-xs text-surface-200">{formatRelative(doc.created_at)}</span>
            </div>

            {/* Error message */}
            {doc.status === DOCUMENT_STATUS.FAILED && doc.error_message && (
              <p className="text-xs text-red-400 mt-1.5 line-clamp-2">{doc.error_message}</p>
            )}

            {/* Processing progress bar */}
            {(doc.status === DOCUMENT_STATUS.PROCESSING || doc.status === DOCUMENT_STATUS.PENDING) && (
              <div className="mt-2 h-1 bg-surface-800 rounded-full overflow-hidden">
                <div className="h-full bg-brand-500 rounded-full animate-pulse-soft w-2/3" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actions footer */}
      <div className="px-4 pb-3 flex items-center gap-2">
        {doc.s3_url && (
          <a
            href={doc.s3_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost text-xs py-1.5 px-2"
          >
            <Eye className="w-3.5 h-3.5" />
            View PDF
          </a>
        )}
        <button
          onClick={() => onDelete(doc.id)}
          className="btn-ghost text-xs py-1.5 px-2 hover:text-red-400 ml-auto"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>
    </div>
  )
}
