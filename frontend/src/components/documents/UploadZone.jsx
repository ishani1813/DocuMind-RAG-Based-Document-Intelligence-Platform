import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { CloudUpload, FileText, X, Loader2, CheckCircle } from 'lucide-react'
import { formatBytes } from '../../utils/formatters'
import { ACCEPTED_MIME, MAX_FILE_SIZE_MB } from '../../utils/constants'
import clsx from 'clsx'

function FilePreview({ file, status, onRemove }) {
  return (
    <div className="flex items-center gap-3 p-3 bg-surface-800 rounded-lg border border-surface-700">
      <div className="w-8 h-8 rounded-md bg-brand-600/20 flex items-center justify-center flex-shrink-0">
        <FileText className="w-4 h-4 text-brand-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{file.name}</p>
        <p className="text-xs text-surface-200">{formatBytes(file.size)}</p>
      </div>
      {status === 'uploading' && <Loader2 className="w-4 h-4 text-brand-400 animate-spin flex-shrink-0" />}
      {status === 'done'      && <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
      {status === 'pending'   && (
        <button onClick={() => onRemove(file)} className="text-surface-200 hover:text-red-400 transition-colors">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

export default function UploadZone({ onUpload, disabled = false, workspaceId = null }) {
  const [queue, setQueue] = useState([])  // [{file, status:'pending'|'uploading'|'done'|'error'}]

  const processQueue = useCallback(async (files) => {
    const entries = files.map((f) => ({ file: f, status: 'pending' }))
    setQueue((q) => [...q, ...entries])

    for (const entry of entries) {
      setQueue((q) => q.map((e) => e.file === entry.file ? { ...e, status: 'uploading' } : e))
      try {
        const form = new FormData()
        form.append('file', entry.file)
        form.append('title', entry.file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim())
        if (workspaceId) form.append('workspace_id', workspaceId)
        await onUpload(form)
        setQueue((q) => q.map((e) => e.file === entry.file ? { ...e, status: 'done' } : e))
      } catch {
        setQueue((q) => q.map((e) => e.file === entry.file ? { ...e, status: 'error' } : e))
      }
    }
    setTimeout(() => setQueue((q) => q.filter((e) => e.status !== 'done')), 2000)
  }, [onUpload, workspaceId])

  const onDrop = useCallback((accepted, rejected) => {
    if (rejected.length > 0) {
      rejected.forEach((r) => {
        r.errors.forEach((e) => {
          if (e.code === 'file-too-large') alert(`${r.file.name} exceeds ${MAX_FILE_SIZE_MB}MB limit`)
          if (e.code === 'file-invalid-type') alert(`${r.file.name} is not a PDF`)
        })
      })
    }
    if (accepted.length > 0) processQueue(accepted)
  }, [processQueue])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: ACCEPTED_MIME,
    multiple: true,
    disabled,
    maxSize: MAX_FILE_SIZE_MB * 1024 * 1024,
  })

  const removeFromQueue = (file) =>
    setQueue((q) => q.filter((e) => e.file !== file))

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={clsx(
          'relative border-2 border-dashed rounded-xl p-10 text-center transition-all duration-200 cursor-pointer',
          isDragActive && !isDragReject && 'border-brand-500 bg-brand-500/10 scale-[1.01]',
          isDragReject                  && 'border-red-500 bg-red-500/10',
          !isDragActive && !disabled    && 'border-surface-700 hover:border-surface-500 hover:bg-surface-800/40',
          disabled                      && 'opacity-50 cursor-not-allowed border-surface-700',
        )}
      >
        <input {...getInputProps()} />

        <div className={clsx(
          'w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center transition-colors',
          isDragActive ? 'bg-brand-600' : 'bg-surface-800'
        )}>
          <CloudUpload className={clsx('w-7 h-7', isDragActive ? 'text-white' : 'text-surface-200')} />
        </div>

        {isDragReject ? (
          <p className="text-red-400 font-medium">Only PDF files are accepted</p>
        ) : isDragActive ? (
          <p className="text-brand-300 font-semibold text-lg">Release to upload</p>
        ) : (
          <>
            <p className="text-white font-semibold text-base mb-1">
              Drag &amp; drop PDF files here
            </p>
            <p className="text-surface-200 text-sm">
              or <span className="text-brand-400 hover:text-brand-300">browse files</span>
              {' '}— PDF only, up to {MAX_FILE_SIZE_MB}MB each
            </p>
          </>
        )}
      </div>

      {queue.length > 0 && (
        <div className="space-y-2">
          {queue.map((entry, i) => (
            <FilePreview
              key={`${entry.file.name}-${i}`}
              file={entry.file}
              status={entry.status}
              onRemove={removeFromQueue}
            />
          ))}
        </div>
      )}
    </div>
  )
}
