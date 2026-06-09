import { useState } from 'react'
import { searchApi } from '../services/api'
import toast from 'react-hot-toast'

export function useSearch() {
  const [results, setResults] = useState(null)
  const [isSearching, setIsSearching] = useState(false)
  const [lastQuery, setLastQuery] = useState('')

  const search = async ({ query, topK = 5, documentIds = null, workspaceId = null }) => {
    if (!query.trim()) return
    setIsSearching(true)
    setLastQuery(query.trim())
    try {
      const res = await searchApi.semantic({
        query: query.trim(),
        top_k: topK,
        document_ids: documentIds?.length ? documentIds : null,
        workspace_id: workspaceId || null,
      })
      setResults(res.data)
      return res.data
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Search failed')
      return null
    } finally {
      setIsSearching(false)
    }
  }

  const clear = () => {
    setResults(null)
    setLastQuery('')
  }

  return {
    results,
    isSearching,
    lastQuery,
    search,
    clear,
    hasResults: results !== null,
    resultCount: results?.total ?? 0,
  }
}
