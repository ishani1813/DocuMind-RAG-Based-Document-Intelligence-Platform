import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { documentsApi } from '../services/api'
import toast from 'react-hot-toast'
import { QUERY_KEYS, REFETCH_INTERVAL_PROCESSING, DOCUMENT_STATUS } from '../utils/constants'

export function useDocuments(workspaceId = null) {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: [QUERY_KEYS.DOCUMENTS, workspaceId],
    queryFn: () => documentsApi.list(workspaceId),
    refetchInterval: (query) => {
      const docs = query.state.data?.data || []
      const hasPending = docs.some(
        (d) => d.status === DOCUMENT_STATUS.PROCESSING || d.status === DOCUMENT_STATUS.PENDING
      )
      return hasPending ? REFETCH_INTERVAL_PROCESSING : false
    },
    select: (res) => res.data,
  })

  const uploadMutation = useMutation({
    mutationFn: (formData) => documentsApi.upload(formData),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.DOCUMENTS] })
      toast.success('Document uploaded — processing started')
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Upload failed')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => documentsApi.delete(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: [QUERY_KEYS.DOCUMENTS] })
      const prev = qc.getQueryData([QUERY_KEYS.DOCUMENTS])
      qc.setQueryData([QUERY_KEYS.DOCUMENTS], (old) => ({
        ...old,
        data: (old?.data || []).filter((d) => d.id !== id),
      }))
      return { prev }
    },
    onError: (err, _id, ctx) => {
      qc.setQueryData([QUERY_KEYS.DOCUMENTS], ctx.prev)
      toast.error(err.response?.data?.detail || 'Delete failed')
    },
    onSuccess: () => toast.success('Document deleted'),
    onSettled: () => qc.invalidateQueries({ queryKey: [QUERY_KEYS.DOCUMENTS] }),
  })

  const upload = async (file, title, workspaceId) => {
    const form = new FormData()
    form.append('file', file)
    if (title) form.append('title', title)
    if (workspaceId) form.append('workspace_id', workspaceId)
    return uploadMutation.mutateAsync(form)
  }

  const readyDocs = (query.data || []).filter((d) => d.status === DOCUMENT_STATUS.READY)
  const pendingCount = (query.data || []).filter(
    (d) => d.status === DOCUMENT_STATUS.PROCESSING || d.status === DOCUMENT_STATUS.PENDING
  ).length

  return {
    documents: query.data || [],
    readyDocs,
    pendingCount,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    upload,
    deleteDoc: deleteMutation.mutate,
    isUploading: uploadMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
