import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { chatApi } from '../services/api'
import toast from 'react-hot-toast'
import { QUERY_KEYS } from '../utils/constants'

export function useChatSessions() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: [QUERY_KEYS.CHAT_SESSIONS],
    queryFn: () => chatApi.listSessions(),
    select: (res) => res.data,
  })

  const createMutation = useMutation({
    mutationFn: (payload) => chatApi.createSession(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_SESSIONS] }),
    onError: () => toast.error('Failed to create session'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => chatApi.deleteSession(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: [QUERY_KEYS.CHAT_SESSIONS] })
      const prev = qc.getQueryData([QUERY_KEYS.CHAT_SESSIONS])
      qc.setQueryData([QUERY_KEYS.CHAT_SESSIONS], (old) => ({
        ...old,
        data: (old?.data || []).filter((s) => s.id !== id),
      }))
      return { prev }
    },
    onError: (_err, _id, ctx) => {
      qc.setQueryData([QUERY_KEYS.CHAT_SESSIONS], ctx.prev)
      toast.error('Failed to delete session')
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_SESSIONS] }),
  })

  return {
    sessions: query.data || [],
    isLoading: query.isLoading,
    createSession: (title = 'New Conversation', workspaceId = null) =>
      createMutation.mutateAsync({ title, workspace_id: workspaceId }),
    deleteSession: deleteMutation.mutate,
    isCreating: createMutation.isPending,
  }
}

export function useChatMessages(sessionId) {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: QUERY_KEYS.CHAT_MESSAGES(sessionId),
    queryFn: () => chatApi.getMessages(sessionId),
    enabled: !!sessionId,
    select: (res) => res.data,
  })

  const sendMutation = useMutation({
    mutationFn: ({ content, documentIds }) =>
      chatApi.sendMessage(sessionId, {
        content,
        document_ids: documentIds?.length ? documentIds : null,
      }),
    onMutate: async ({ content }) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.CHAT_MESSAGES(sessionId) })
      const prev = qc.getQueryData(QUERY_KEYS.CHAT_MESSAGES(sessionId))
      const optimistic = {
        id: `opt-${Date.now()}`,
        role: 'user',
        content,
        sources: null,
        created_at: new Date().toISOString(),
        _optimistic: true,
      }
      qc.setQueryData(QUERY_KEYS.CHAT_MESSAGES(sessionId), (old) => ({
        ...old,
        data: [...(old?.data || []), optimistic],
      }))
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      qc.setQueryData(QUERY_KEYS.CHAT_MESSAGES(sessionId), ctx.prev)
      toast.error('Failed to send message')
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.CHAT_MESSAGES(sessionId) })
      qc.invalidateQueries({ queryKey: [QUERY_KEYS.CHAT_SESSIONS] })
    },
  })

  return {
    messages: query.data || [],
    isLoading: query.isLoading,
    sendMessage: (content, documentIds) =>
      sendMutation.mutateAsync({ content, documentIds }),
    isSending: sendMutation.isPending,
  }
}
